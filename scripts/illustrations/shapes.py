"""Every drawing build.py writes, all by the hand in hand.py: the icons (sections.py, money.py) and, here, water's bowls,
which have insides the app fills. Run build.py after changing anything here."""
import math

import heart
import money
import sections
from hand import Hand

BOIL_SEEDS = (5, 9, 13)
# The hourglass's two chambers: the glass is drawn in sections.py, the sand inside these by the app.
def _edges(points, per=10):
    """The same shape with points along its sides, so the path keeps its corners instead of rounding into an oval."""
    out = []
    for (x0, y0), (x1, y1) in zip(points, points[1:] + points[:1]):
        out += [(x0 + (x1 - x0) * i / per, y0 + (y1 - y0) * i / per) for i in range(per)]
    return out


HOURGLASS_TOP = _edges([(362, 184), (638, 184), (632, 296), (508, 462), (492, 462), (368, 296)])
HOURGLASS_BOTTOM = _edges([(368, 704), (492, 538), (508, 538), (632, 704), (638, 816), (362, 816)])



def disc(c, r, n=10, sq=1):
    return [(c[0] + r * math.cos(i / n * 6.283), c[1] + r * sq * math.sin(i / n * 6.283)) for i in range(n)]


def drawn(draw, width):
    """A drawing as build.py wants it: a function of the redraw's seed."""
    def make(seed):
        h = Hand(seed, width)
        draw(h)
        return h
    return make


def icon(draw, width, **parts):
    return {'still': drawn(draw, width), 'parts': {name: drawn(part, width) for name, part in parts.items()}}


CANDLE_PARTS = ('wax', 'top', 'drip_a', 'drip_b', 'flame', 'rays', 'smoke', 'drop')

ICONS = {
    'focus': icon(sections.focus, 54, hand=sections.focus_hand),
    'finance': icon(sections.finance, 54, note=sections.finance_note),
    'time': icon(sections.time, 54, hour=sections.time_hour, minute=sections.time_minute),
    'tasks': icon(sections.tasks, 50),
    'sleep': icon(sections.sleep, 54),
    'walk': icon(sections.walk, 46),
    'health': icon(sections.health, 52),
    'anatomy': icon(heart.under, 15, over=heart.over),
    'cheer': icon(sections.cheer, 54),
    'lock': icon(sections.lock, 46),
    'fingerprint': icon(sections.fingerprint, 40),
    'hourglass': icon(sections.hourglass, 24),
    'candle': icon(sections.candle, 24, **{name: getattr(sections, f'candle_{name}') for name in CANDLE_PARTS}),
    'undo': icon(sections.undo, 66),
    'redo': icon(sections.redo, 66),
    'oops': icon(sections.oops, 40),
    'home': icon(sections.home, 58),
    'page': icon(sections.page, 54),
}
BANKS = ['cib', 'ahly_main', 'ahly_meeza', 'banque_misr', 'mustaqbal', 'tawarr2', 'basmala', 'sadaqa']
ICONS.update({name: icon(getattr(money, name), 52) for name in BANKS})
ICONS.update({f'bucket_{n}': icon(getattr(money, f'bucket_{n}'), 52) for n in money.BUCKETS})


# Water's vessel: an old drinking bowl, the kind milk and water were drunk from: a wide mouth, a round belly on a small
# foot, two lug handles and a band of zigzag. `bowlwide` and `bowlart` are the big one (a computer's, a phone's); `bowl` is
# the same bowl as an icon. The water inside is drawn by the app (shared/water/WaterBowl), cut to *_INSIDE.
def _arc(cx, cy, rx, ry, a0, a1, n=16):
    return [(cx + rx * math.cos(math.radians(a0 + (a1 - a0) * i / n)), cy + ry * math.sin(math.radians(a0 + (a1 - a0) * i / n))) for i in range(n + 1)]

def _mirror(pts):
    return [(1000 - x, y) for x, y in pts]

# The big bowl in two shapes: wide and open across a computer's card, deeper on a phone. Each gives the right side from the
# rim down (mirrored for the left), the mouth (centre height and radii), the right handle, the foot's heights and the band
# of zigzag (each rail's ends and sag, and how many teeth), and its line weights.
_TALL = dict(side=[(890, 150), (912, 240), (898, 350), (846, 462), (756, 552), (668, 608), (636, 622)],
             cx_top=150, rx=390, ry=62, foot=(696, 712, 722), line=22, band=13)
_WIDE = dict(side=[(950, 90), (954, 132), (930, 190), (866, 250), (770, 296), (690, 320), (636, 330)],
             cx_top=90, rx=450, ry=50, foot=(372, 384, 392), line=12, band=8)

def _inside(b):
    side, y = b['side'], b['cx_top']
    return _arc(500, y, b['rx'], b['ry'], 180, 0, 20) + side[1:] + [(500, side[-1][1] + 21)] + _mirror(side[1:])[::-1]

BOWL_ART_INSIDE, BOWL_WIDE_INSIDE = _inside(_TALL), _inside(_WIDE)

def _bowl(b, h):
    """The big bowl: one rim, two sides, a foot, each ending exactly where the next begins."""
    h.tremor = 0.25
    side, y, w = b['side'], b['cx_top'], b['line']
    foot_y, base_y, base_low = b['foot']
    floor = side[-1][1]
    foot = [(side[-1][0], floor), (650, foot_y), (636, base_y), (500, base_low), (364, base_y), (350, foot_y), (1000 - side[-1][0], floor)]
    inset = [(500 + (x - 500) * .97, v) for x, v in side]
    h.block(_arc(500, y, b['rx'] * .97, b['ry'], 180, 0, 14) + inset[1:] + [(500, floor + 10)] + _mirror(inset[1:])[::-1], bow=1)
    h.block(_arc(500, y, b['rx'] * .9, b['ry'] * .66, 0, 360, 28)[:-1], lit=True, bow=1)
    h.stroke(side)
    h.stroke(_mirror(side))
    h.stroke(foot)
    h.stroke([(1000 - side[-1][0], floor), (500, floor + 16), (side[-1][0], floor)])
    h.circle(500, y, b['rx'], b['ry'], width=w)


def _side_at(side, y):
    """How far right the bowl's side stands at height `y`."""
    for (x0, y0), (x1, y1) in zip(side, side[1:]):
        if y0 <= y <= y1:
            return x0 + (x1 - x0) * (y - y0) / (y1 - y0)
    return side[-1][0]


def _band(b, h):
    """One line round the belly, from one side to the other."""
    h.tremor = 0.25
    y = b['cx_top'] + (b['side'][-1][1] - b['cx_top']) * .42
    right = _side_at(b['side'], y)
    h.stroke([(500 + (right - 500) * u, y + b['ry'] * .95 * math.sqrt(1 - u * u)) for u in [i / 12 - 1 for i in range(25)]])


def _big(shape):
    """A big bowl's body and its band (drawn apart: the water goes between them)."""
    return {
        'still': drawn(lambda h: _bowl(shape, h), shape['line']),
        'parts': {'band': drawn(lambda h: _band(shape, h), shape['band'])},
    }

_SMALL = [(900, 380), (866, 560), (752, 696), (630, 752)]
BOWL_INSIDE = _arc(500, 380, 362, 84, 180, 0, 16) + [(830, 550), (728, 670), (610, 722), (390, 722), (272, 670), (170, 550)]

def bowl_icon(h):
    h.block([(x, v) for x, v in [(160, 420), (500, 470), (840, 420), (806, 560), (700, 680), (600, 724), (400, 724), (300, 680), (194, 560)]], bow=3)
    h.block(_arc(500, 380, 350, 84, 0, 360, 24)[:-1], lit=True, bow=1)
    h.stroke(_SMALL)
    h.stroke(_mirror(_SMALL))
    h.circle(500, 380, 400, 116)
    h.stroke([(370, 756), (344, 868), (500, 882), (656, 868), (630, 756)])


ICONS.update({
    'bowlart': _big(_TALL),
    'bowlwide': _big(_WIDE),
    'bowl': icon(bowl_icon, 50),
})
