#!/usr/bin/env python3
"""Arabic digits for the Arabic page: `python3 scripts/fonts/arabic_digits.py`.

Thmanyah has ٠-٩ and ٪ of its own. This writes copies of each weight in which the characters 0-9 and % are drawn with
them, and nothing else is changed; the original files stay as they are. On the Arabic page the copies come first in the
list (global.css), so every number — text, inputs, charts — reads in Arabic while what is stored, typed and copied stays
0-9. Changing the font is covered by Hamed's license from Thmanyah.
"""
import struct
import zlib
from pathlib import Path

FONTS = Path(__file__).parent.parent.parent / 'src' / 'assets' / 'fonts'
WEIGHTS = (300, 400, 500, 700, 900)
# What is typed → whose shape it takes.
SHAPES = {0x25: 0x066A, **{0x30 + d: 0x0660 + d for d in range(10)}}


def read_woff(data):
    """The flavour and tables of a WOFF file."""
    count = struct.unpack('>H', data[12:14])[0]
    found = {}
    for i in range(count):
        tag, offset, packed, length, _ = struct.unpack('>4sIIII', data[44 + i * 20:64 + i * 20])
        table = data[offset:offset + packed]
        found[tag.decode()] = zlib.decompress(table) if packed < length else table
    return data[4:8], found


def glyph_ids(cmap):
    """The glyph of each wanted shape, from the Windows Unicode (format 4) subtable."""
    for i in range(struct.unpack('>H', cmap[2:4])[0]):
        platform, encoding, offset = struct.unpack('>HHI', cmap[4 + i * 8:12 + i * 8])
        sub = cmap[offset:]
        if (platform, encoding) == (3, 1) and struct.unpack('>H', sub[:2])[0] == 4:
            break
    segments = struct.unpack('>H', sub[6:8])[0] // 2
    words = lambda at, n: struct.unpack(f'>{n}H', sub[at:at + n * 2])
    ends, starts = words(14, segments), words(16 + segments * 2, segments)
    deltas, range_at = words(16 + segments * 4, segments), 16 + segments * 6
    ranges = words(range_at, segments)
    found = {}
    for typed, wanted in SHAPES.items():
        for i in range(segments):
            if starts[i] <= wanted <= ends[i]:
                if ranges[i] == 0:
                    found[typed] = (wanted + deltas[i]) & 0xFFFF
                else:
                    at = range_at + i * 2 + ranges[i] + (wanted - starts[i]) * 2
                    found[typed] = (words(at, 1)[0] + deltas[i]) & 0xFFFF
                break
    return found


def new_cmap(mapping):
    codes = sorted(mapping)
    segments = [(c, c, (mapping[c] - c) & 0xFFFF) for c in codes] + [(0xFFFF, 0xFFFF, 1)]
    n = len(segments)
    search = 2 * 2 ** (n.bit_length() - 1)
    pack = lambda values: struct.pack(f'>{n}H', *values)
    body = (pack([s[1] for s in segments]) + b'\0\0' + pack([s[0] for s in segments])
            + pack([s[2] for s in segments]) + pack([0] * n))
    sub = struct.pack('>7H', 4, 14 + len(body), 0, n * 2, search, (search // 2).bit_length() - 1, n * 2 - search) + body
    return struct.pack('>HHHHI', 0, 1, 3, 1, 12) + sub


def write_woff(flavour, font):
    tags = sorted(font)
    offset = 44 + len(tags) * 20
    directory, body, total = b'', b'', 12 + len(tags) * 16
    for tag in tags:
        data = font[tag]
        packed = zlib.compress(data, 9)
        if len(packed) >= len(data):
            packed = data
        padded = data + b'\0' * (-len(data) % 4)
        checksum = sum(struct.unpack(f'>{len(padded) // 4}I', padded)) & 0xFFFFFFFF
        directory += struct.pack('>4sIIII', tag.encode(), offset + len(body), len(packed), len(data), checksum)
        body += packed + b'\0' * (-len(packed) % 4)
        total += len(padded)
    header = struct.pack('>4s4sIHHIHHIIIII', b'wOFF', flavour, offset + len(body), len(tags), 0, total, 1, 0, 0, 0, 0, 0, 0)
    return header + directory + body


for weight in WEIGHTS:
    flavour, font = read_woff((FONTS / f'thmanyah-serif-{weight}.woff').read_bytes())
    mapping = glyph_ids(font['cmap'])
    assert len(mapping) == len(SHAPES), f'{weight}: a shape is missing'
    font['cmap'] = new_cmap(mapping)
    out = FONTS / f'thmanyah-digits-{weight}.woff'
    out.write_bytes(write_woff(flavour, font))
    print(out.name, out.stat().st_size, 'bytes')
