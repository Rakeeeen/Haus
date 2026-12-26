"""The hand behind Haus's icons: a confident ink line that swells and thins a little like a felt pen, over clean flat
blocks that sit inside the lines with a sliver of space, in two tones (paper and a lit one). 1000x1000 canvas."""
import math
import random

from draw import N, cr, path_from


class Hand:
    def __init__(self, seed, width):
        self.r = random.Random(seed)
        self.width = width
        self.ink, self.paper, self.lit = [], [], []
        # Finished layers under the one being drawn: a shape drawn after `layer()` hides the lines before it.
        self.below = []
        # How much the line strays from where it was aimed: 1 for an icon, less for a large drawing whose lines must meet.
        self.tremor = 1.0

    def layer(self):
        """What is drawn from here on lies over everything drawn so far, lines included."""
        self.below.append((self.paper, self.ink, self.lit))
        self.ink, self.paper, self.lit = [], [], []

    def stroke(self, pts, width=None, closed=False, straight=False):
        """One pen stroke through `pts`. A closed shape overshoots its start a little, as a hand does. `straight` keeps
        the corners sharp."""
        w = width or self.width
        if closed:
            pts = list(pts) + [pts[0], pts[1]]
        line = self._poly(pts) if straight else cr(pts, False, 5)
        drift, swell = N(self.r, 260), N(self.r, 210)
        left, right, run, prev = [], [], 0.0, line[0]
        total = sum(math.dist(a, b) for a, b in zip(line, line[1:])) or 1
        for i, p in enumerate(line):
            run += math.dist(prev, p)
            prev = p
            a, b = line[max(0, i - 3)], line[min(len(line) - 1, i + 3)]
            dx, dy = b[0] - a[0], b[1] - a[1]
            m = math.hypot(dx, dy) or 1
            nx, ny = -dy / m, dx / m
            x, y = p[0] + nx * drift(run) * 4.5 * self.tremor, p[1] + ny * drift(run) * 4.5 * self.tremor
            ends = min(1, 0.86 + 0.14 * min(run, total - run) / 70)
            half = w / 2 * ends * (1 + 0.11 * swell(run))
            left.append((x + nx * half, y + ny * half))
            right.append((x - nx * half, y - ny * half))

        def cap(a, b):
            mx, my = (a[0] + b[0]) / 2, (a[1] + b[1]) / 2
            rad, a0 = math.dist(a, b) / 2, math.atan2(a[1] - my, a[0] - mx)
            return [(mx + math.cos(a0 - math.pi * k / 8) * rad, my + math.sin(a0 - math.pi * k / 8) * rad) for k in range(1, 8)]

        self.ink.append(path_from(left + cap(left[-1], right[-1]) + right[::-1] + cap(right[0], left[0])))

    def solid(self, pts):
        """A shape filled with ink, its edge following `pts` smoothly."""
        self.ink.append(path_from(cr(list(pts) + [pts[0]], False, 5)))

    def line(self, *pts, width=None):
        """A straight stroke through these points."""
        self.stroke(list(pts), width=width, straight=True)

    @staticmethod
    def _poly(pts, step=5):
        out = []
        for a, b in zip(pts, pts[1:]):
            m = max(2, int(math.dist(a, b) / step))
            out += [(a[0] + (b[0] - a[0]) * j / m, a[1] + (b[1] - a[1]) * j / m) for j in range(m)]
        return out + [pts[-1]]

    def block(self, pts, lit=False, bow=6):
        """A flat shape with straight-ish sides that belly out a touch, and nothing ragged about its edge."""
        out = []
        for i, a in enumerate(pts):
            b = pts[(i + 1) % len(pts)]
            dx, dy = b[0] - a[0], b[1] - a[1]
            m = math.hypot(dx, dy) or 1
            k = self.r.uniform(-bow, bow)
            for j in range(12):
                t = j / 12
                s = math.sin(math.pi * t) * k
                out.append((a[0] + dx * t - dy / m * s, a[1] + dy * t + dx / m * s))
        (self.lit if lit else self.paper).append(path_from(out))

    @staticmethod
    def oval(cx, cy, rx, ry=None, n=16, start=-100):
        ry = ry or rx
        return [(cx + rx * math.cos(math.radians(start + 360 * i / n)), cy + ry * math.sin(math.radians(start + 360 * i / n))) for i in range(n)]

    @staticmethod
    def arc(cx, cy, r, a0, a1, n=12):
        return [(cx + r * math.cos(math.radians(a0 + (a1 - a0) * i / n)), cy + r * math.sin(math.radians(a0 + (a1 - a0) * i / n))) for i in range(n + 1)]

    def circle(self, cx, cy, r, ry=None, width=None):
        self.stroke(self.oval(cx, cy, r, ry, n=max(8, min(16, int(r / 18)))), width=width, closed=True)

    def disc(self, cx, cy, r, lit=False):
        (self.lit if lit else self.paper).append(path_from(self.oval(cx, cy, r, n=28)))

    def box(self, x0, y0, x1, y1, r=60, width=None):
        """A rounded rectangle drawn in one go."""
        pts = [(x0 + r, y0), (x1 - r, y0), (x1 - r * .25, y0 + r * .25), (x1, y0 + r), (x1, y1 - r), (x1 - r * .25, y1 - r * .25),
               (x1 - r, y1), (x0 + r, y1), (x0 + r * .25, y1 - r * .25), (x0, y1 - r), (x0, y0 + r), (x0 + r * .25, y0 + r * .25)]
        self.stroke(pts + [pts[0], pts[1]], width=width)

    def dot(self, x, y, r=40):
        """A full round of ink."""
        self.ink.append(path_from(self.oval(x, y, r, n=14)))
