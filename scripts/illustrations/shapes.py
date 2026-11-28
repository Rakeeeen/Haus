"""Haus's hand-drawn illustrations, in the spirit of Anthropic's: an ink line about 23/1000
thick with a hand's tremor, over a flat paper shape set a little off it. A hand only where a
person is part of the act. Run build.py after changing anything here."""
import math
from draw import Pen

def disc(c,r,n=10,sq=1):
    return [(c[0]+r*math.cos(i/n*6.283),c[1]+r*sq*math.sin(i/n*6.283)) for i in range(n)]


# ── Small icons ──────────────────────────────────────────────────────────────────────
# The same hand at icon size (20 and 36 px): a thick line, no hands, no small detail. Each
# returns its still parts per seed, so the build can make a few slightly different redraws
# for the line boil, and the parts that move are drawn on their own, at rest.
ICON_W = 84

def water_icon(seed):
    p = Pen(seed, w=ICON_W, wob=1.6)
    p.line([(210, 90), (500, 84), (790, 92)])
    p.line([(226, 96), (270, 500), (320, 900)])
    p.line([(774, 100), (730, 500), (680, 896)])
    p.line([(318, 902), (500, 912), (684, 900)])
    return p

# The glass's inside: the water fills this, set a little off the glass like the paper shapes.
WATER_INSIDE = [(262, 136), (740, 140), (664, 866), (338, 866)]

def focus_icon(seed):
    p = Pen(seed, w=ICON_W, wob=1.6)
    p.blob(disc((560, 590), 350, 12), rough=12, corner=.32)
    p.circle((480, 540), 340, 336)
    p.line([(400, 96), (480, 84), (566, 96)])
    p.circle((480, 540), 36, w=50)
    return p

def focus_hand(seed=3):
    p = Pen(seed, w=66, wob=1.2)
    p.line([(480, 540), (482, 420), (480, 300)])
    return p

def finance_icon(seed):
    p = Pen(seed, w=ICON_W, wob=1.6)
    for x, y, w_ in [(120, 800, 720), (170, 640, 680)]:
        p.line([(x+50, y), (x+w_/2, y-8), (x+w_-46, y+4), (x+w_, y+62), (x+w_-46, y+120), (x+w_/2, y+126), (x+50, y+118), (x, y+62)], closed=True)
    return p

def finance_coin(seed):
    p = Pen(seed, w=ICON_W, wob=1.6)
    p.blob(disc((560, 330), 250, 12), rough=11, corner=.32)
    p.circle((500, 290), 220, 224)
    return p

def time_icon(seed):
    p = Pen(seed, w=ICON_W, wob=1.6)
    p.blob(disc((560, 560), 400, 12), rough=12, corner=.32)
    p.circle((500, 500), 400, 396)
    for a in range(0, 360, 90):
        t = math.radians(a)
        p.line([(500 + 300 * math.sin(t), 500 - 300 * math.cos(t)), (500 + 352 * math.sin(t), 500 - 352 * math.cos(t))], w=56)
    p.circle((500, 500), 30, w=46)
    return p

def time_hour(seed=5):
    p = Pen(seed, w=70, wob=1.2)
    p.line([(500, 500), (502, 380), (500, 290)])
    return p

def time_minute(seed=6):
    p = Pen(seed, w=56, wob=1.2)
    p.line([(500, 500), (498, 330), (500, 180)])
    return p

ICONS = {
    'water': {'still': water_icon, 'parts': {}},
    'focus': {'still': focus_icon, 'parts': {'hand': focus_hand}},
    'finance': {'still': finance_icon, 'parts': {'coin': finance_coin}},
    'time': {'still': time_icon, 'parts': {'hour': time_hour, 'minute': time_minute}},
}
BOIL_SEEDS = (5, 9, 13)


# ── Identity icons: the dock's pointer, sign-in, and Finance's banks and buckets ─────────
def _poly(p, pts, w=None):
    p.line(pts, closed=True, w=w)

def arrow_icon(seed):
    p = Pen(seed, w=96, wob=1.4)
    p.blob([(560, 250), (930, 510), (560, 770)], rough=10, corner=.2)
    p.line([(100, 500), (480, 492), (820, 500)])
    p.line([(560, 230), (700, 380), (860, 500), (700, 620), (560, 770)])
    return p

def lock_icon(seed):
    p = Pen(seed, w=70, wob=1.5)
    p.blob([(270, 500), (850, 490), (840, 930), (260, 930)], rough=12, corner=.14)
    p.line([(320, 470), (310, 300), (390, 170), (500, 130), (610, 170), (690, 300), (680, 470)])
    _poly(p, [(250, 460), (500, 452), (750, 460), (770, 660), (754, 880), (500, 888), (246, 880), (230, 660)])
    p.circle((500, 620), 46, w=50)
    p.line([(500, 660), (502, 760)], w=56)
    return p

def fingerprint_icon(seed):
    """Nested loops, open at the bottom like a finger's whorl, each starting a little later."""
    p = Pen(seed, w=50, wob=1.3)
    p.blob(disc((550, 540), 400, 14), rough=12, corner=.32)
    cx, cy = 500, 520
    for i, r in enumerate((70, 170, 270, 370)):
        a0 = math.radians(150 - 10 * i)
        a1 = math.radians(395 - 6 * i)
        n = 12
        pts = [(cx + r * .78 * math.cos(a0 + (a1 - a0) * k / n), cy + r * math.sin(a0 + (a1 - a0) * k / n)) for k in range(n + 1)]
        p.line(pts)
    p.line([(500, 560), (500, 640)], w=46)
    return p

def cib_icon(seed):
    p = Pen(seed, w=74, wob=1.6)
    p.blob([(540, 170), (900, 540), (540, 910), (180, 540)], rough=10, corner=.12)
    _poly(p, [(500, 110), (700, 300), (890, 500), (700, 700), (500, 890), (300, 700), (110, 500), (300, 300)])
    p.line([(500, 330), (500, 670)], w=60); p.line([(330, 500), (670, 500)], w=60)
    return p

def ahly_main_icon(seed):
    p = Pen(seed, w=74, wob=1.6)
    p.blob(disc((540, 330), 200, 10, sq=1.15), rough=9, corner=.3)
    p.circle((500, 290), 170, 210, )
    p.line([(170, 580), (500, 572), (830, 580)])
    p.line([(500, 500), (498, 720), (500, 920)])
    return p

def ahly_meeza_icon(seed):
    p = Pen(seed, w=70, wob=1.6)
    p.blob([(170, 290), (920, 280), (910, 820), (180, 830)], rough=11, corner=.1)
    _poly(p, [(140, 230), (500, 222), (860, 230), (880, 500), (860, 770), (500, 778), (140, 770), (122, 500)])
    p.line([(130, 420), (500, 412), (870, 420)], w=90)
    p.line([(260, 620), (420, 616)], w=60)
    return p

def banque_misr_icon(seed):
    p = Pen(seed, w=74, wob=1.6)
    p.blob([(540, 200), (920, 900), (160, 900)], rough=10, corner=.12)
    _poly(p, [(500, 110), (700, 480), (900, 860), (500, 870), (100, 860), (300, 480)])
    p.line([(310, 560), (500, 552), (690, 560)], w=60)
    return p

def mustaqbal_icon(seed):
    p = Pen(seed, w=70, wob=1.6)
    p.blob([(540, 170), (870, 280), (830, 600), (540, 930), (240, 600), (210, 280)], rough=10, corner=.16)
    _poly(p, [(500, 90), (840, 210), (810, 540), (500, 900), (190, 540), (160, 210)])
    p.line([(370, 480), (470, 590), (650, 380)], w=64)
    return p

def tawarr2_icon(seed):
    p = Pen(seed, w=66, wob=1.6)
    p.blob([(640, 140), (330, 600), (540, 600), (460, 960), (820, 460), (600, 460), (700, 140)], rough=8, corner=.1)
    _poly(p, [(600, 80), (280, 560), (480, 560), (400, 920), (780, 400), (560, 400), (660, 80)])
    return p

def basmala_icon(seed):
    p = Pen(seed, w=70, wob=1.6)
    p.blob(disc((540, 540), 360, 12), rough=10, corner=.3)
    outer = [(500 + 380 * math.cos(math.radians(a)), 500 + 380 * math.sin(math.radians(a))) for a in range(60, 320, 20)]
    inner = [(610 + 300 * math.cos(math.radians(a)), 470 + 300 * math.sin(math.radians(a))) for a in range(300, 70, -20)]
    _poly(p, outer + inner)
    return p

def sadaqa_icon(seed):
    p = Pen(seed, w=70, wob=1.6)
    p.blob([(200, 820), (860, 800), (840, 960), (220, 970)], rough=9, corner=.2)
    p.line([(500, 900), (494, 640), (500, 380)])
    _poly(p, [(496, 520), (380, 470), (230, 330), (360, 300), (470, 400)], w=60)
    _poly(p, [(504, 400), (600, 270), (790, 160), (770, 320), (640, 410)], w=60)
    p.line([(250, 900), (500, 892), (750, 900)])
    return p

ICONS.update({
    'arrow': {'still': arrow_icon, 'parts': {}},
    'lock': {'still': lock_icon, 'parts': {}},
    'fingerprint': {'still': fingerprint_icon, 'parts': {}},
    'cib': {'still': cib_icon, 'parts': {}},
    'ahly_main': {'still': ahly_main_icon, 'parts': {}},
    'ahly_meeza': {'still': ahly_meeza_icon, 'parts': {}},
    'banque_misr': {'still': banque_misr_icon, 'parts': {}},
    'mustaqbal': {'still': mustaqbal_icon, 'parts': {}},
    'tawarr2': {'still': tawarr2_icon, 'parts': {}},
    'basmala': {'still': basmala_icon, 'parts': {}},
    'sadaqa': {'still': sadaqa_icon, 'parts': {}},
})


# ── Focus's hourglass face: the glass is drawn here; the sand is drawn by the app from the
#    session's progress, inside these two chambers.
HOURGLASS_TOP = [(318, 130), (682, 130), (672, 290), (512, 470), (488, 470), (328, 290)]
HOURGLASS_BOTTOM = [(328, 710), (488, 530), (512, 530), (672, 710), (682, 870), (318, 870)]

def hourglass_icon(seed):
    p = Pen(seed, w=34, wob=1.3)
    p.line([(230, 92), (500, 84), (770, 92)], w=44)
    p.line([(230, 908), (500, 916), (770, 908)], w=44)
    p.line([(292, 100), (300, 300), (470, 500), (300, 700), (292, 900)])
    p.line([(708, 100), (700, 300), (530, 500), (700, 700), (708, 900)])
    return p

ICONS.update({
    'hourglass': {'still': hourglass_icon, 'parts': {}},
})


# ── Tasks: a clipboard with a clip and three ticked lines ────────────────────────────────
def tasks_icon(seed):
    p = Pen(seed, w=ICON_W, wob=1.6)
    p.blob([(240, 190), (850, 180), (860, 920), (250, 930)], rough=11, corner=.14)
    _poly(p, [(190, 150), (500, 142), (810, 150), (826, 500), (810, 850), (500, 858), (190, 850), (174, 500)])
    p.line([(360, 100), (500, 86), (640, 100)], w=62)
    for y in (360, 540, 720):
        p.line([(300, y), (350, y + 56), (440, y - 50)], w=58)
        p.line([(520, y), (610, y - 4), (700, y)], w=58)
    return p

ICONS.update({
    'tasks': {'still': tasks_icon, 'parts': {}},
})


# An apple for good news (the Tasks card when everything is done): an apple a day.
APPLE = [(500, 290), (640, 235), (790, 290), (860, 440), (840, 630), (740, 820), (620, 900),
         (500, 872), (380, 900), (260, 820), (160, 630), (140, 440), (210, 290), (360, 235)]

def cheer_icon(seed):
    p = Pen(seed, w=ICON_W, wob=1.6)
    p.blob([(x + 50, y + 50) for x, y in APPLE], rough=10, corner=.2)
    _poly(p, APPLE)
    p.line([(500, 270), (520, 170), (566, 92)], w=64)          # stem
    _poly(p, [(590, 200), (690, 110), (810, 96), (800, 186), (700, 232)], w=58)  # leaf
    p.line([(262, 450), (268, 540), (306, 622)], w=50)          # shine
    return p

ICONS.update({
    'cheer': {'still': cheer_icon, 'parts': {}},
})


# Undo and redo: a circular arrow (a turn back, and its mirror) for the little notice that says what ⌘Z just did. The arc is a true
# circle, and the head sits exactly on its tangent, so it reads as one clean gesture.
def _undo_parts(flip=False):
    cx, cy, r = 572, 557, 270
    # From just below the right side, over the top, down the left: counter-clockwise on screen (the angle runs back from 25° to -205°).
    start, end = math.radians(35), math.radians(-195)
    n = 14
    arc = []
    for i in range(n + 1):
        a = start + (end - start) * i / n
        arc.append((cx + r * math.cos(a), cy + r * math.sin(a)))
    # The way the arc is heading at its end: along decreasing angle.
    dx, dy = math.sin(end), -math.cos(end)
    tip = arc[-1]
    # The head's wings lie behind the tip, 50° either side of the line it travels along.
    wing, spread = 200, math.radians(42)
    def back(sign):
        ang = math.atan2(-dy, -dx) + sign * spread
        return (tip[0] + wing * math.cos(ang), tip[1] + wing * math.sin(ang))
    head = [back(-1), tip, back(1)]
    # The arc stops a little short of the tip, so the head's point isn't swallowed by the line.
    arc[-1] = (tip[0] - dx * 30, tip[1] - dy * 30)
    f = (lambda x: 1000 - x) if flip else (lambda x: x)
    mirror = lambda pts: [(f(x), y) for x, y in pts]
    disc_ = [(cx + 38 + (r - 20) * math.cos(t / 12 * 6.283), cy + 38 + (r - 20) * math.sin(t / 12 * 6.283)) for t in range(12)]
    return mirror(arc), mirror(head), mirror(disc_)

def undo_icon(seed, flip=False):
    # A finer line than the section icons': the arrowhead has to stay open at 30 px.
    p = Pen(seed, w=62, wob=1.1)
    arc, head, disc_ = _undo_parts(flip)
    p.blob(disc_, rough=8, corner=.32)
    p.line(arc)
    p.line(head)
    return p

def redo_icon(seed):
    return undo_icon(seed, flip=True)

ICONS.update({
    'undo': {'still': undo_icon, 'parts': {}},
    'redo': {'still': redo_icon, 'parts': {}},
})


# Water's plant, drawn like the glass: a pot, one stem, two leaves and what tops it. The pot is still; the app grows the rest
# (ui/PlantVector): the stem is stretched from the soil, the top rides up with it, and the leaves and flower pop out of
# their places. Soil is at y=640, the full stem's top at y=220.
def plant_icon(seed):
    p = Pen(seed, w=ICON_W, wob=1.4)
    p.blob([(320, 700), (760, 700), (710, 950), (370, 950)], rough=9, corner=.14)
    p.line([(250, 650), (500, 644), (750, 650)])
    p.line([(300, 662), (340, 906), (500, 914), (660, 904), (700, 662)])
    return p

def plant_stem(seed):
    p = Pen(seed, w=72, wob=1.1)
    p.line([(500, 636), (502, 430), (500, 224)])
    return p

def _leaf(p, base, side, size=1.0):
    """One round leaf growing out of the stem at `base`, to the left (-1) or right (1)."""
    x, y = base
    outline = [(x + side * dx * size, y + dy * size) for dx, dy in ((0, 0), (80, -104), (250, -124), (206, 6), (90, 40))]
    p.blob([(px + 30, py + 30) for px, py in outline], rough=6, corner=.3)
    p.line(outline, closed=True, w=60)

def plant_leaf_low(seed):
    p = Pen(seed, w=60, wob=1.1)
    _leaf(p, (500, 540), -1)
    return p

def plant_leaf_high(seed):
    p = Pen(seed, w=60, wob=1.1)
    _leaf(p, (500, 440), 1)
    return p

def plant_sprout(seed):
    p = Pen(seed, w=60, wob=1.1)
    _leaf(p, (500, 236), -1, .66)
    _leaf(p, (500, 236), 1, .66)
    return p

def plant_bud(seed):
    p = Pen(seed, w=64, wob=1.1)
    p.blob(disc((500, 170), 92, 10), rough=4, corner=.32)
    p.circle((500, 170), 92, 108)
    return p

def plant_bloom(seed):
    p = Pen(seed, w=60, wob=1.1)
    petals = []
    for i in range(5):
        a = i / 5 * 6.283 - 1.571
        for da, r in ((-.5, 150), (0, 215), (.5, 150)):
            petals.append((500 + r * math.cos(a + da), 200 + r * math.sin(a + da)))
    p.blob(petals, rough=4, corner=.32)
    p.line(petals, closed=True)
    p.circle((500, 200), 50, w=56)
    return p

ICONS.update({
    'plant': {'still': plant_icon, 'parts': {'stem': plant_stem, 'low': plant_leaf_low, 'high': plant_leaf_high,
                                            'sprout': plant_sprout, 'bud': plant_bud, 'bloom': plant_bloom}},
})
