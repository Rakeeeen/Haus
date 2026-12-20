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

# ── Buckets Hamed makes himself: one of these is picked from the name he gives it (domain/finance/buckets.ts), and he can
#    choose another. Drawn like the four above: a paper shape set a little off, a thick ink line over it.
def bucket_home_icon(seed):
    p = Pen(seed, w=70, wob=1.6)
    p.blob([(540, 170), (900, 470), (860, 920), (220, 920), (180, 470)], rough=10, corner=.12)
    _poly(p, [(500, 110), (700, 280), (880, 440), (840, 470), (840, 880), (500, 886), (160, 880), (160, 470), (120, 440), (300, 280)])
    p.line([(420, 880), (418, 640), (582, 636), (584, 880)], w=60)
    return p

def bucket_car_icon(seed):
    p = Pen(seed, w=70, wob=1.6)
    p.blob([(150, 520), (320, 330), (720, 320), (900, 520), (900, 740), (150, 750)], rough=10, corner=.14)
    _poly(p, [(110, 480), (280, 290), (700, 280), (870, 480), (890, 700), (500, 708), (100, 700)])
    p.line([(110, 480), (500, 472), (870, 480)], w=56)
    p.circle((290, 720), 90, w=60)
    p.circle((710, 720), 90, w=60)
    return p

def bucket_plane_icon(seed):
    p = Pen(seed, w=66, wob=1.6)
    p.blob([(150, 520), (900, 170), (640, 900), (500, 620)], rough=9, corner=.1)
    _poly(p, [(100, 480), (880, 120), (600, 860), (460, 580)])
    p.line([(460, 580), (700, 380), (880, 120)], w=56)
    p.line([(460, 580), (470, 760), (560, 680)], w=56)
    return p

def bucket_gift_icon(seed):
    p = Pen(seed, w=70, wob=1.6)
    p.blob([(200, 440), (880, 430), (870, 930), (210, 930)], rough=11, corner=.12)
    _poly(p, [(140, 380), (500, 372), (860, 380), (850, 520), (500, 526), (150, 520)])
    _poly(p, [(190, 520), (500, 526), (810, 520), (800, 880), (500, 888), (200, 880)])
    p.line([(500, 380), (502, 640), (500, 886)], w=56)
    _poly(p, [(500, 370), (380, 200), (270, 250), (330, 360)], w=54)
    _poly(p, [(500, 370), (620, 200), (730, 250), (670, 360)], w=54)
    return p

def bucket_book_icon(seed):
    p = Pen(seed, w=66, wob=1.6)
    p.blob([(160, 260), (540, 300), (900, 250), (900, 860), (540, 900), (160, 860)], rough=10, corner=.12)
    _poly(p, [(110, 220), (320, 200), (500, 260), (500, 860), (320, 800), (110, 820)])
    _poly(p, [(500, 260), (680, 200), (890, 220), (890, 820), (680, 800), (500, 860)])
    p.line([(220, 420), (400, 440)], w=46); p.line([(600, 440), (780, 420)], w=46)
    return p

def bucket_laptop_icon(seed):
    p = Pen(seed, w=66, wob=1.6)
    p.blob([(240, 250), (840, 240), (830, 660), (250, 670)], rough=11, corner=.1)
    _poly(p, [(200, 200), (500, 194), (800, 200), (810, 420), (800, 630), (500, 636), (200, 630), (190, 420)])
    _poly(p, [(120, 740), (500, 732), (880, 740), (840, 830), (500, 836), (160, 830)])
    p.line([(200, 630), (140, 740)], w=50); p.line([(800, 630), (860, 740)], w=50)
    return p

def bucket_ring_icon(seed):
    p = Pen(seed, w=66, wob=1.6)
    p.blob(disc((540, 640), 300, 12), rough=10, corner=.3)
    p.circle((500, 620), 290, w=66)
    _poly(p, [(500, 120), (620, 220), (500, 330), (380, 220)], w=56)
    p.line([(380, 220), (620, 220)], w=44)
    return p

def bucket_health_icon(seed):
    p = Pen(seed, w=70, wob=1.6)
    p.blob([(420, 170), (650, 160), (660, 380), (880, 390), (870, 630), (650, 640), (640, 900), (410, 910), (400, 650), (170, 640), (180, 400), (400, 390)], rough=9, corner=.1)
    _poly(p, [(380, 120), (620, 112), (630, 360), (880, 368), (872, 620), (624, 628), (616, 880), (372, 888), (364, 632), (120, 624), (128, 372), (372, 364)])
    return p

def bucket_jar_icon(seed):
    p = Pen(seed, w=70, wob=1.6)
    p.blob([(330, 300), (760, 290), (880, 520), (840, 920), (260, 930), (200, 520)], rough=10, corner=.2)
    _poly(p, [(300, 260), (700, 252), (720, 330), (840, 480), (820, 880), (500, 890), (180, 880), (160, 480), (280, 330)])
    p.line([(270, 170), (500, 162), (730, 170)], w=60)
    p.line([(420, 560), (580, 556)], w=60)
    return p

def bucket_star_icon(seed):
    p = Pen(seed, w=66, wob=1.6)
    pts = []
    for i in range(10):
        a = math.radians(-90 + i * 36)
        r = 410 if i % 2 == 0 else 180
        pts.append((500 + r * math.cos(a), 520 + r * math.sin(a)))
    p.blob([(x + 40, y + 40) for x, y in pts], rough=8, corner=.1)
    _poly(p, pts)
    return p

def bucket_heart_icon(seed):
    p = Pen(seed, w=70, wob=1.6)
    def heart(dx, dy, k):
        return [(500 + dx + k * 16 * math.sin(t) ** 3, 470 + dy - k * (13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t)))
                for t in [i / 16 * 6.283 for i in range(16)]]
    p.blob(heart(40, 50, 23), rough=9, corner=.25)
    _poly(p, heart(0, 0, 24))
    return p

BUCKET_ICONS = ['home', 'car', 'plane', 'gift', 'book', 'laptop', 'ring', 'health', 'jar', 'star', 'heart']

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
ICONS.update({f'bucket_{n}': {'still': globals()[f'bucket_{n}_icon'], 'parts': {}} for n in BUCKET_ICONS})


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


# Water's vessel: an old drinking bowl, the kind milk and water were drunk from: a wide mouth, a round belly on a small
# foot, two lug handles and a band of zigzag. `bowlwide` and `bowlart` are the big one (a computer's, a phone's); `bowl` is
# the same bowl as an icon. The water inside is drawn by the app (shared/water/WaterBowl), cut to *_INSIDE; `moon` is for the night.
def _arc(cx, cy, rx, ry, a0, a1, n=16):
    return [(cx + rx * math.cos(math.radians(a0 + (a1 - a0) * i / n)), cy + ry * math.sin(math.radians(a0 + (a1 - a0) * i / n))) for i in range(n + 1)]

def _mirror(pts):
    return [(1000 - x, y) for x, y in pts]

# The big bowl in two shapes: wide and open across a computer's card, deeper on a phone. Each gives the right side from the
# rim down (mirrored for the left), the mouth (centre height and radii), the right handle, the foot's heights and the band
# of zigzag (each rail's ends and sag, and how many teeth), and its line weights.
_TALL = dict(side=[(890, 150), (912, 240), (898, 350), (846, 462), (756, 552), (668, 608), (636, 622)],
             cx_top=150, rx=390, ry=62, lip=28, handle=[(906, 226), (960, 236), (970, 290), (938, 326), (892, 322)],
             foot=(696, 708, 718), top_rail=(288, 66, 96, 904), low_rail=(374, 66, 108, 892), teeth=22, line=21, band=13, zig=11)
_WIDE = dict(side=[(950, 90), (954, 132), (930, 190), (866, 250), (770, 296), (690, 320), (636, 330)],
             cx_top=90, rx=450, ry=50, lip=18, handle=[(956, 122), (992, 130), (996, 166), (972, 190), (932, 194)],
             foot=(374, 382, 390), top_rail=(160, 44, 58, 942), low_rail=(204, 46, 84, 916), teeth=34, line=11, band=7, zig=6)

def _inside(b):
    side, y = b['side'], b['cx_top']
    return _arc(500, y, b['rx'], b['ry'], 180, 0, 20) + side[1:] + [(500, side[-1][1] + 21)] + _mirror(side[1:])[::-1]

BOWL_ART_INSIDE, BOWL_WIDE_INSIDE = _inside(_TALL), _inside(_WIDE)

def _bowl(b, seed):
    side, y, w = b['side'], b['cx_top'], b['line']
    foot_y, base_y, base_low = b['foot']
    floor = side[-1][1]
    p = Pen(seed, w=w, wob=1.5 if w > 15 else .8)
    p.blob([(x + w * .8, v + w) for x, v in side + [(500, floor + 24)] + _mirror(side)[::-1]], rough=w / 4, corner=.3)
    p.blob([(382, floor + 18), (654, floor + 18), (668, base_y + 16), (368, base_y + 16)], rough=4, corner=.12)
    p.line(side)
    p.line(_mirror(side))
    p.circle((500, y), b['rx'], b['ry'], w=w + 2)
    p.line(_arc(500, y + b['lip'], b['rx'] - 2, b['ry'] + 4, 172, 8), w=w * .7)
    p.line(b['handle']); p.line(_mirror(b['handle']))
    p.line([(364, floor), (500, floor + 20), (636, floor)])
    leg = [(362, floor + 4), (350, foot_y), (366, base_y)]
    p.line(leg); p.line(_mirror(leg))
    p.line([(362, base_y), (500, base_low), (638, base_y)])
    return p

def _sag(t, y0, sag, x0, x1):
    u = 2 * t - 1
    return (x0 + (x1 - x0) * t, y0 + sag * math.sqrt(max(0, 1 - u * u)))

def _band(b, seed):
    p = Pen(seed, w=b['band'], wob=1.3 if b['line'] > 15 else .7)
    p.line([_sag(i / 18, *b['top_rail']) for i in range(19)])
    p.line([_sag(i / 18, *b['low_rail']) for i in range(19)])
    n, pad = b['teeth'], b['line']
    zig = []
    for i in range(1, n):
        x, top = _sag(i / n, *b['top_rail'])
        _, low = _sag(i / n, *b['low_rail'])
        zig.append((x, top + pad if i % 2 else low - pad * .85))
    for a, z in zip(zig, zig[1:]):
        p.line([a, ((a[0] + z[0]) / 2, (a[1] + z[1]) / 2), z], w=b['zig'])
    return p

def bowlart_icon(seed): return _bowl(_TALL, seed)
def bowlart_band(seed): return _band(_TALL, seed)
def bowlwide_icon(seed): return _bowl(_WIDE, seed)
def bowlwide_band(seed): return _band(_WIDE, seed)

_SMALL = [(900, 380), (866, 560), (752, 696), (630, 752)]
BOWL_INSIDE = _arc(500, 380, 362, 84, 180, 0, 16) + [(830, 550), (728, 670), (610, 722), (390, 722), (272, 670), (170, 550)]

def bowl_icon(seed):
    p = Pen(seed, w=74, wob=1.4)
    p.blob([(x + 26, y + 26) for x, y in _SMALL + [(500, 764)] + _mirror(_SMALL)[::-1]], rough=8, corner=.3)
    p.line(_SMALL)
    p.line(_mirror(_SMALL))
    p.circle((500, 380), 400, 116)
    p.line([(370, 756), (344, 868), (500, 882), (656, 868), (630, 756)])
    return p

def moon_icon(seed):
    p = Pen(seed, w=44, wob=1.4)
    crescent = _arc(500, 500, 330, 330, 40, 320, 18) + _arc(668, 500, 250, 236, 296, 64, 14)[1:-1]
    p.blob([(x + 22, y + 22) for x, y in crescent], rough=6, corner=.2)
    p.line(crescent, closed=True)
    return p

ICONS.update({
    'bowlart': {'still': bowlart_icon, 'parts': {'band': bowlart_band}},
    'bowlwide': {'still': bowlwide_icon, 'parts': {'band': bowlwide_band}},
    'bowl': {'still': bowl_icon, 'parts': {}},
    'moon': {'still': moon_icon, 'parts': {}},
})
