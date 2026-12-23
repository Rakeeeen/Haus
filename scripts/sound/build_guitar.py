#!/usr/bin/env python3
"""
Makes Haus's notification from a real Spanish classical guitar.      python3 -I scripts/sound/build_guitar.py [out_dir] [name…]

The notes in samples/ are recordings from the FreePats project (samples/readme.txt), dedicated to the public domain (CC0).
This only places a few of them in time, gives them a small dark room, and fades the tail. macOS only (afconvert reads the
FLAC and writes the .m4a Haus ships). The brief: calm and close, the quiet guitar of a film — not anyone's melody.
"""
import array, os, subprocess, sys, tempfile, wave

HERE = os.path.dirname(os.path.abspath(__file__))
RATE = 44100


def note(name, scratch):
    """A recorded note as floats from -1 to 1, starting where the string is struck."""
    wav = os.path.join(scratch, f'{name}.wav')
    subprocess.run(['afconvert', '-f', 'WAVE', '-d', 'LEI16', os.path.join(HERE, 'samples', f'{name}.flac'), wav], check=True)
    # afconvert writes the "extensible" kind of WAV, which `wave` can't open: read the sound chunk ourselves.
    with open(wav, 'rb') as f:
        data = f.read()
    at = 12
    while data[at:at + 4] != b'data':
        size = int.from_bytes(data[at + 4:at + 8], 'little')
        at += 8 + size + size % 2
    length = int.from_bytes(data[at + 4:at + 8], 'little')
    samples = [v / 32768 for v in array.array('h', data[at + 8:at + 8 + length])]
    loudest = max(map(abs, samples))
    start = next(i for i, v in enumerate(samples) if abs(v) > loudest * 0.04)
    return [v / loudest for v in samples[max(0, start - 90):]]


def room(signal, combs, decay=1.1, damp=0.5):
    """A small room (Schroeder): a few damped echoes side by side. Each ear gets its own lengths."""
    wet = [0.0] * len(signal)
    for ms in combs:
        size = int(ms * RATE / 1000)
        feedback = 10 ** (-3 * ms / 1000 / decay)
        buf, store, i = [0.0] * size, 0.0, 0
        for t, x in enumerate(signal):
            y = buf[i]
            store = y * (1 - damp) + store * damp
            buf[i] = x + store * feedback
            wet[t] += y / len(combs)
            i = (i + 1) % size
    return wet


def render(notes, length, scratch):
    """`notes` is (name, start in seconds, loudness, place from -1 left to 1 right)."""
    total = int(length * RATE)
    left, right = [0.0] * total, [0.0] * total
    for name, start, loud, place in notes:
        first = int(start * RATE)
        for i, v in enumerate(note(name, scratch)[:total - first]):
            left[first + i] += loud * v * (1 - max(0, place) * 0.5)
            right[first + i] += loud * v * (1 + min(0, place) * 0.5)
    ears = [[d * 0.9 + w * 0.22 for d, w in zip(side, room(side, combs))]
            for side, combs in ((left, (29.7, 37.1, 41.1, 43.7)), (right, (31.3, 35.3, 40.3, 45.1)))]
    fade = int(0.8 * RATE)
    for ear in ears:
        for i in range(fade):
            ear[-1 - i] *= (i / fade) ** 1.6
    peak = max(max(map(abs, ear)) for ear in ears)
    return [[v / peak * 0.55 for v in ear] for ear in ears]


def save(path, ears, scratch):
    wav = os.path.join(scratch, 'mix.wav')
    with wave.open(wav, 'wb') as f:
        f.setnchannels(2)
        f.setsampwidth(2)
        f.setframerate(RATE)
        f.writeframes(array.array('h', [int(v * 32767) for pair in zip(*ears) for v in pair]).tobytes())
    subprocess.run(['afconvert', '-f', 'm4af', '-d', 'aac', '-b', '192000', wav, path], check=True)


VOICES = {
    # Two quiet notes, a fifth apart: a question and its answer.
    'guitar-1': ((('E3', 0.0, 1.0, -0.2), ('B3', 0.26, 0.75, 0.2)), 2.6),
    # A minor chord rolled gently upwards.
    'guitar-2': ((('A2', 0.0, 0.8, 0.0), ('E3', 0.11, 0.6, -0.25), ('A3', 0.23, 0.55, 0.25), ('C4', 0.37, 0.5, 0.1)), 3.0),
    # One low note and, late, one answer.
    'guitar-3': ((('D3', 0.0, 1.0, -0.1), ('A3', 0.55, 0.55, 0.2)), 2.8),
}

if __name__ == '__main__':
    out = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, '..', '..', 'src', 'assets', 'sounds')
    os.makedirs(out, exist_ok=True)
    with tempfile.TemporaryDirectory() as scratch:
        for name, (notes, length) in VOICES.items():
            if len(sys.argv) <= 2 or name in sys.argv[2:]:
                save(os.path.join(out, f'{name}.m4a'), render(notes, length, scratch), scratch)
                print('wrote', name)
