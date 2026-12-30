#!/usr/bin/env python3
"""
Makes the focus timer's notification: a clock's ding-dong on a real vibraphone.    python3 scripts/sound/build_clock.py [out_dir]

One soft-mallet G3 struck, then struck a major third lower, in the same hall as the money sound (hall.py). A hand is laid
on each bar a moment after, so it rings and dies rather than sounding on.
"""
import math, os, sys, tempfile

import hall

# The recording is at 44.1 kHz and was first heard, and chosen, played at 48: this much higher.
CHOSEN = 12 * math.log2(48000 / 44100)
HITS = (('vibraphone-G3', CHOSEN, 0.0, 1.0), ('vibraphone-G3', CHOSEN - 4, 0.95, 1.0))
HOLD, FALL = 0.45, 0.8


def damped(ears):
    hold, fall = int(HOLD * hall.RATE), FALL * hall.RATE
    return [[v if i < hold else v * math.exp(-(i - hold) / fall) for i, v in enumerate(ear)] for ear in ears]


if __name__ == '__main__':
    out = sys.argv[1] if len(sys.argv) > 1 else os.path.join(hall.HERE, '..', '..', 'src', 'assets', 'sounds')
    with tempfile.TemporaryDirectory() as scratch:
        hall.encode(hall.render(scratch, HITS, 4.2, 0.28, damped), out, 'clock', scratch)
