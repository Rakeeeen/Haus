"""The Health page's heart: an anatomical heart seen from the front, large, so it is drawn with a finer pen than the icons.
Two drawings: `under` (the great vessels behind it, then its body) and `over` (its outline, the vessels in front and the
ones that run on its surface). The app pours the day's fill between them, clipped to VENTRICLES. 1000x1000 canvas."""

# The body of the heart: the two ventricles, the apex low and toward the viewer's right.
VENTRICLES = [(304, 432), (384, 368), (500, 348), (640, 352), (746, 408), (808, 512), (812, 636), (772, 746), (700, 844),
              (628, 912), (548, 910), (448, 858), (356, 778), (290, 668), (276, 548)]
# The viewer's left atrium (the heart's right) and the small ear of the other one.
ATRIUM = [(230, 352), (296, 300), (380, 318), (396, 398), (340, 470), (280, 520), (222, 494), (206, 422)]
AURICLE = [(668, 318), (752, 296), (818, 350), (806, 428), (762, 446), (716, 396), (662, 372)]

AORTA_OUT = [(424, 380), (418, 240), (452, 148), (528, 106), (622, 108), (700, 146), (738, 216), (742, 336)]
AORTA_IN = [(540, 372), (536, 270), (556, 216), (598, 198), (636, 218), (648, 262), (648, 340)]
# The three branches off the arch: (left foot, left top, right top, right foot).
BRANCHES = [((462, 140), (444, 48), (492, 40), (504, 116)), ((540, 106), (542, 28), (590, 28), (592, 106)),
            ((628, 110), (656, 40), (702, 56), (682, 136))]
SUPERIOR = [(250, 366), (246, 96), (340, 92), (348, 320)]
INFERIOR = [(300, 690), (270, 912), (356, 924), (384, 800)]
# The pulmonary trunk rises in front of the aorta and branches to the viewer's right.
TRUNK = [(452, 452), (462, 356), (512, 296), (596, 268), (700, 258), (868, 232), (880, 316), (724, 332), (640, 348),
         (606, 388), (586, 446)]
# Two of the lung's veins coming in at the side, each a short cut tube.
VEIN_STUBS = [[(784, 438), (880, 420), (884, 462), (796, 478)], [(800, 500), (892, 504), (884, 546), (804, 540)]]


def _mouth(h, a, b, ry=14):
    """A cut vessel's open end."""
    cx, cy = (a[0] + b[0]) / 2, (a[1] + b[1]) / 2
    h.stroke(h.oval(cx, cy, abs(b[0] - a[0]) / 2, ry, n=12), closed=True)


def under(h):
    h.tremor = .7
    for tube in (SUPERIOR, INFERIOR):
        h.block(tube, lit=True, bow=3)
        h.stroke(tube[:2])
        h.stroke(tube[2:])
    _mouth(h, SUPERIOR[1], SUPERIOR[2], 16)
    _mouth(h, INFERIOR[1], INFERIOR[2], 16)
    for tube in VEIN_STUBS:
        h.block(tube, lit=True, bow=2)
        h.stroke(tube[:2], straight=True)
        h.stroke(tube[2:], straight=True)
        h.stroke(h.oval((tube[1][0] + tube[2][0]) / 2, (tube[1][1] + tube[2][1]) / 2, 10, 21, n=10), closed=True)
    for foot, top, right, root in BRANCHES:
        h.block([foot, top, right, root], lit=True, bow=2)
        h.stroke([foot, top], straight=True)
        h.stroke([right, root], straight=True)
        _mouth(h, top, right, 10)
    h.block(AORTA_OUT + AORTA_IN[::-1], lit=True, bow=2)
    h.stroke(AORTA_OUT)
    h.stroke(AORTA_IN)
    h.layer()
    h.block(AURICLE, bow=8)
    h.block(ATRIUM, bow=8)
    h.stroke(ATRIUM, closed=True)
    h.stroke(AURICLE, closed=True)
    h.layer()
    h.block(VENTRICLES, bow=8)


def over(h):
    h.tremor = .7
    h.stroke(VENTRICLES, closed=True, width=h.width * 1.25)
    h.block(TRUNK, lit=True, bow=2)
    h.stroke(TRUNK[:6])
    h.stroke(TRUNK[6:])
    h.stroke(h.oval(874, 274, 14, 42, n=12), closed=True)
    h.layer()
    fine, finer = h.width * .62, h.width * .42
    # The front coronary artery, down the wall between the ventricles to the apex, with its twigs.
    h.stroke([(520, 448), (502, 530), (540, 606), (532, 690), (590, 760), (598, 830), (618, 876)], width=fine)
    for twig in ([(504, 522), (440, 560), (420, 618)], [(538, 602), (608, 626), (650, 684), (706, 700)],
                 [(534, 688), (470, 722), (452, 772)], [(590, 758), (646, 778), (672, 820)], [(650, 684), (664, 736)]):
        h.stroke(twig, width=finer)
    # The one that rounds the right side, between atrium and ventricle.
    h.stroke([(440, 456), (376, 478), (332, 532), (312, 604), (330, 672), (372, 724)], width=fine)
    for twig in ([(332, 532), (392, 570), (404, 628)], [(316, 620), (368, 646)], [(376, 478), (388, 534)]):
        h.stroke(twig, width=finer)
    # And the branch out to the left wall.
    h.stroke([(586, 446), (662, 462), (716, 520), (764, 556), (776, 620)], width=fine)
    for twig in ([(662, 462), (698, 440), (752, 462)], [(716, 520), (692, 586), (712, 636)]):
        h.stroke(twig, width=finer)
