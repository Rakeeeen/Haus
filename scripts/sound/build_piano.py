#!/usr/bin/env python3
"""
Makes Haus's notification for money and subscriptions from a real grand piano.    python3 scripts/sound/build_piano.py [out_dir]

Two keys of a Yamaha C5 played very softly in the recorded echo of a shipyard's covered slip: two soft hits, 0.62 s apart,
a half step up and left to ring (hall.py).
"""
import os, sys, tempfile

import hall

LATER = 0.62
HITS = (('piano-F-sharp-3', 0, 0.0, 0.6), ('piano-F-sharp-4', 0, 0.0, 0.8),
        ('piano-F-sharp-3', 1, LATER, 0.65), ('piano-F-sharp-4', 1, LATER, 0.95))

if __name__ == '__main__':
    out = sys.argv[1] if len(sys.argv) > 1 else os.path.join(hall.HERE, '..', '..', 'src', 'assets', 'sounds')
    with tempfile.TemporaryDirectory() as scratch:
        hall.encode(hall.render(scratch, HITS, 3.8, 0.36), out, 'money', scratch)
