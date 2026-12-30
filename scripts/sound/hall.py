"""Haus's struck notifications: recorded notes played in a recorded hall (samples/readme.txt names whose recordings they
are). build_piano.py and build_clock.py say which notes, when and how loud. Needs ffmpeg besides macOS's afconvert."""
import array, math, os, struct, subprocess

HERE = os.path.dirname(os.path.abspath(__file__))
RATE = 48000
PEAK = 0.55


def ears_of(path):
    """The two channels of a 32-bit float WAV."""
    with open(path, 'rb') as f:
        data = f.read()
    at = 12
    while data[at:at + 4] != b'data':
        size = int.from_bytes(data[at + 4:at + 8], 'little')
        at += 8 + size + size % 2
    both = array.array('f', data[at + 8:at + 8 + int.from_bytes(data[at + 4:at + 8], 'little')])
    return [list(both[side::2]) for side in (0, 1)]


def write_wav(path, ears):
    body = array.array('f', [v for pair in zip(*ears) for v in pair]).tobytes()
    with open(path, 'wb') as f:
        f.write(b'RIFF' + struct.pack('<I', 36 + len(body)) + b'WAVEfmt '
                + struct.pack('<IHHIIHH', 16, 3, 2, RATE, RATE * 8, 8, 32) + b'data' + struct.pack('<I', len(body)) + body)


def ffmpeg(*args):
    subprocess.run(['ffmpeg', '-v', 'error', '-y', *args], check=True, timeout=120)


def key(name, semitones, scratch):
    """A recorded note from just before it is struck, moved by `semitones`, at a level of one."""
    wav = os.path.join(scratch, 'key.wav')
    ratio = 2 ** (semitones / 12)
    ffmpeg('-i', os.path.join(HERE, 'samples', f'{name}.flac'), '-af',
           f'aresample={RATE},asetrate={RATE * ratio:.3f},aresample={RATE}:filter_size=256:phase_shift=16:cutoff=0.97',
           '-c:a', 'pcm_f32le', wav)
    ears = ears_of(wav)
    top = max(max(map(abs, ear)) for ear in ears)
    start = next(i for i in range(len(ears[0])) if max(abs(ears[0][i]), abs(ears[1][i])) > top * 0.02)
    return [[v / top for v in ear[max(0, start - 240):][:int(4.5 * RATE)]] for ear in ears]


def echo(scratch):
    """The place's recorded burst as an impulse: from just after its own crack, at a level of one."""
    wav = os.path.join(scratch, 'room.wav')
    subprocess.run(['afconvert', '-f', 'WAVE', '-d', f'LEF32@{RATE}',
                    os.path.join(HERE, 'samples', 'hall-covered-slip.flac'), wav], check=True)
    ears = ears_of(wav)
    top = max(max(map(abs, ear)) for ear in ears)
    start = next(i for i in range(len(ears[0])) if max(abs(ears[0][i]), abs(ears[1][i])) > top * 0.3)
    ears = [ear[start + int(0.012 * RATE):][:int(3.5 * RATE)] for ear in ears]
    norm = math.sqrt(sum(v * v for ear in ears for v in ear) / 2)
    tail = int(0.8 * RATE)
    for ear in ears:
        for i in range(min(tail, len(ear))):
            ear[-1 - i] *= i / tail
    return [[v / norm for v in ear] for ear in ears]


def render(scratch, hits, length, hall, shape=lambda ears: ears):
    """`hits` are (recorded note, semitones, start in seconds, loudness), `hall` the echo's level beside the note's own,
    and `shape` what is done to each note before it is laid down."""
    total = int(length * RATE)
    dry = [[0.0] * total, [0.0] * total]
    for name, semitones, start, loud in hits:
        first = int(start * RATE)
        for side, ear in enumerate(shape(key(name, semitones, scratch))):
            for i, v in enumerate(ear[:total - first]):
                dry[side][first + i] += loud * v
    paths = [os.path.join(scratch, f'{name}.wav') for name in ('dry', 'echo', 'wet')]
    write_wav(paths[0], dry)
    write_wav(paths[1], echo(scratch))
    ffmpeg('-i', paths[0], '-i', paths[1], '-lavfi', 'afir=dry=1:wet=1:gtype=none:irnorm=-1,lowpass=f=5500',
           '-c:a', 'pcm_f32le', paths[2])
    wet = [(ear + [0.0] * total)[:total] for ear in ears_of(paths[2])]

    def level(ears):
        return math.sqrt(sum(v * v for ear in ears for v in ear) / (2 * total))

    share = hall * level(dry) / level(wet)
    mix = [[d + share * w for d, w in zip(dry[side], wet[side])] for side in (0, 1)]
    fade = int(1.7 * RATE)
    for ear in mix:
        for i in range(fade):
            ear[-1 - i] *= math.sin(math.pi / 2 * i / fade) ** 2
    gain = PEAK / max(max(map(abs, ear)) for ear in mix)
    return [[v * gain for v in ear] for ear in mix]


def encode(ears, out_dir, name, scratch):
    os.makedirs(out_dir, exist_ok=True)
    wav = os.path.join(scratch, 'mix.wav')
    write_wav(wav, ears)
    path = os.path.join(out_dir, f'{name}.m4a')
    subprocess.run(['afconvert', '-f', 'm4af', '-d', 'aac', '-b', '256000', '-q', '127', wav, path], check=True)
    print('wrote', path)
