"""The sections, the dock's pointer, sign-in, the hourglass, tasks, good news and undo. Each takes a Hand."""
import math


def focus(h):
    """A stopwatch, the part of the turn already done filled in."""
    h.disc(500, 560, 278)
    h.block([(500, 560)] + h.arc(500, 560, 270, -90, 30, 10), lit=True, bow=0)
    h.circle(500, 560, 330)
    h.line((500, 228), (502, 130))
    h.stroke([(414, 112), (500, 102), (590, 114)])
    h.line((742, 326), (800, 262))
    for a in (90, 180):
        x, y = math.cos(math.radians(a)), math.sin(math.radians(a))
        h.line((500 + 236 * x, 560 + 236 * y), (500 + 280 * x, 560 + 280 * y), width=h.width * .8)


def focus_hand(h):
    h.stroke([(500, 560), (500, 440), (502, 340)])
    h.dot(500, 560, 44)


def finance(h):
    """A wallet with its flap."""
    h.block([(165, 420), (835, 415), (838, 845), (168, 850)])
    h.stroke([(130, 372), (500, 362), (840, 370), (880, 420), (884, 620), (880, 860), (840, 896), (500, 902), (165, 896), (124, 858), (118, 620), (122, 414), (150, 376)])
    h.block([(640, 535), (850, 532), (850, 718), (640, 720)], lit=True, bow=3)
    h.stroke([(880, 505), (660, 502), (615, 560), (612, 690), (660, 748), (880, 746)])
    h.dot(702, 625, 40)


def finance_note(h):
    """The note standing out of it; it slips up and down."""
    h.block([(262, 196), (690, 154), (712, 330), (280, 352)], lit=True)
    h.stroke([(232, 364), (214, 190), (700, 130), (732, 356)], straight=True)
    h.line((330, 250), (480, 236), width=h.width * .8)


def time(h):
    """A round wall clock with its four quarters marked: no bells or button, so it is neither an alarm nor the stopwatch."""
    h.disc(500, 545, 372)
    h.disc(500, 545, 290, lit=True)
    h.circle(500, 545, 418)
    for a, b in (((500, 262), (500, 312)), ((500, 778), (500, 828)), ((217, 545), (267, 545)), ((733, 545), (783, 545))):
        h.line(a, b)


def time_hour(h):
    h.stroke([(500, 545), (500, 455), (502, 385)], width=h.width * 1.15)


def time_minute(h):
    h.stroke([(500, 545), (498, 430), (500, 320)])


def health(h):
    """A heart with its beat running across it."""
    heart = [(500, 330), (600, 228), (725, 214), (838, 282), (874, 405), (840, 535), (744, 655), (625, 768), (502, 868),
             (378, 770), (258, 658), (160, 535), (126, 405), (162, 282), (275, 214), (400, 228)]
    h.block([(230, 310), (380, 270), (500, 390), (625, 268), (775, 315), (800, 450), (700, 620), (500, 790), (300, 622), (200, 450)], bow=22)
    h.stroke(heart, closed=True)
    h.line((200, 520), (350, 520), (420, 400), (525, 665), (605, 455), (655, 520), (800, 520))
    h.stroke([(226, 390), (240, 332), (292, 290)], width=h.width * .8)


def sleep(h):
    """A crescent moon with two small stars."""
    # The two arcs share their ends: where the circles of the moon and of its shadow cross.
    outer = h.arc(470, 540, 340, 20, 274, 24)
    inner = h.arc(640, 430, 270, 238, 56, 18)
    h.block(h.arc(476, 536, 312, 30, 262, 18) + h.arc(628, 440, 298, 230, 70, 12), bow=4)
    h.stroke(outer)
    h.stroke(inner)
    h.stroke([(214, 520), (232, 640), (306, 736)], width=h.width * .8)
    for x, y, r in ((780, 256, 56), (872, 452, 32)):
        h.stroke([(x, y - r), (x, y + r)])
        h.stroke([(x - r, y), (x + r, y)])


def walk(h):
    """A running shoe seen from the side, toe to the left, with the lines of its going."""
    upper = [(236, 590), (330, 548), (430, 452), (520, 372), (560, 420), (622, 452), (650, 392), (740, 396), (812, 430),
             (826, 540), (830, 668), (240, 672), (190, 650), (186, 612)]
    h.block([(250, 604), (420, 506), (520, 420), (640, 480), (690, 420), (790, 446), (806, 650), (240, 652)], bow=10)
    h.stroke(upper, closed=True)
    h.block([(186, 672), (834, 668), (826, 738), (240, 752), (190, 724)], lit=True, bow=6)
    h.stroke([(180, 668), (182, 718), (230, 754), (500, 758), (790, 752), (836, 722), (840, 668)])
    for x in (330, 450, 570, 690):
        h.line((x, 712), (x - 18, 752), width=h.width * .7)
    h.line((442, 468), (500, 520), width=h.width * .8)
    h.line((486, 424), (548, 478), width=h.width * .8)
    for y, x0, x1 in ((420, 118, 250), (500, 92, 196)):
        h.line((x0, y), (x1, y - 4), width=h.width * .8)


def tasks(h):
    """A sheet with its corner turned, the first line ticked."""
    h.block([(215, 160), (625, 150), (785, 310), (790, 855), (220, 865)])
    h.stroke([(175, 118), (400, 112), (650, 110), (830, 290), (836, 600), (832, 896), (500, 904), (170, 898), (162, 500), (172, 130)])
    h.block([(652, 130), (660, 282), (812, 288)], lit=True, bow=2)
    h.stroke([(646, 114), (650, 250), (690, 292), (826, 292)])
    for i, y in enumerate((390, 560, 730)):
        h.block([(268, y - 46), (350, y - 48), (352, y + 38), (270, y + 40)], lit=i == 0, bow=2)
        if i == 0:
            h.line((276, y - 6), (318, y + 36), (424, y - 92))
        else:
            h.box(262, y - 52, 356, y + 42, r=26, width=h.width * .8)
        h.stroke([(450, y), (580, y - 5), (720 - i * 40, y)])


def cheer(h):
    """An apple, for good news."""
    apple = [(500, 300), (640, 245), (790, 300), (860, 450), (840, 630), (740, 820), (620, 896), (500, 868), (380, 896), (260, 820), (160, 630), (140, 450), (210, 300), (360, 245)]
    h.block([(230, 340), (500, 330), (780, 345), (800, 620), (690, 810), (500, 800), (300, 815), (200, 620)], bow=22)
    h.stroke(apple, closed=True)
    h.stroke([(500, 286), (520, 180), (566, 96)])
    h.block([(612, 196), (696, 124), (790, 116), (778, 178), (696, 218)], lit=True, bow=12)
    h.stroke([(588, 204), (690, 110), (812, 94), (800, 188), (700, 234), (590, 206)])
    h.stroke([(264, 450), (270, 540), (308, 622)], width=h.width * .8)


def lock(h):
    h.block([(272, 500), (730, 494), (726, 852), (276, 858)])
    h.box(218, 448, 786, 912, r=90)
    h.stroke([(318, 440), (312, 290), (380, 160), (500, 118), (622, 158), (690, 290), (684, 440)])
    h.disc(500, 628, 66, lit=True)
    h.dot(500, 624, 46)
    h.line((500, 640), (502, 760), width=h.width * 1.1)


def fingerprint(h):
    """Nested loops, open at the foot like a finger's whorl."""
    h.disc(500, 520, 220)
    h.disc(500, 520, 100, lit=True)
    for i, r in enumerate((80, 180, 280, 380)):
        a0, a1 = 148 - 9 * i, 396 - 6 * i
        h.stroke([(500 + r * .8 * math.cos(math.radians(a0 + (a1 - a0) * k / 12)), 520 + r * math.sin(math.radians(a0 + (a1 - a0) * k / 12))) for k in range(13)])
    h.line((500, 520), (502, 640))


def face_id(h):
    """What an iPhone shows for Face ID, in the same hand: four corners round a face."""
    h.disc(500, 500, 280)
    h.disc(500, 520, 130, lit=True)
    corner = [(132, 340), (134, 232), (164, 166), (232, 134), (340, 132)]
    for flip_x in (False, True):
        for flip_y in (False, True):
            h.stroke([(1000 - x if flip_x else x, 1000 - y if flip_y else y) for x, y in corner])
    for x in (356, 644):
        h.line((x, 362), (x + 2, 446), width=h.width * 1.15)
    h.stroke([(516, 372), (514, 500), (506, 556), (452, 564)])
    h.stroke([(368, 668), (424, 716), (500, 734), (576, 716), (632, 668)])


def hourglass(h):
    """The focus face: a standing hourglass in its frame. The app draws the sand inside the two chambers."""
    h.tremor = 0.4
    for y in (128, 872):
        h.line((250, y), (750, y), width=h.width * 2.4)
    for x in (282, 718):
        h.line((x, 160), (x, 840), width=h.width * .65)
    left = [(334, 156), (336, 250), (356, 320), (462, 470), (478, 500), (462, 530), (356, 680), (336, 750), (334, 844)]
    h.stroke(left)
    h.stroke([(1000 - x, y) for x, y in left])


def oops(h):
    """Something came unplugged: the plug, its lead, and the socket it left."""
    h.block([(150, 420), (400, 418), (402, 640), (152, 642)], lit=True, bow=10)
    h.stroke([(410, 390), (240, 388), (150, 430), (120, 530), (150, 630), (240, 672), (410, 670)])
    h.line((410, 370), (412, 694), width=h.width * 1.3)
    h.line((414, 462), (516, 460))
    h.line((414, 602), (516, 600))
    h.stroke([(122, 530), (64, 560), (60, 700), (130, 790), (330, 800), (480, 872)])
    h.block([(690, 360), (850, 358), (854, 706), (692, 708)], bow=8)
    h.box(660, 320, 900, 746, r=80)
    h.dot(760, 466, 30)
    h.dot(760, 602, 30)
    for a, b in (((560, 372), (600, 300)), ((590, 532), (640, 530)), ((560, 690), (598, 764))):
        h.line(a, b, width=h.width * .8)


def home(h):
    """A house with its door lit."""
    h.block([(232, 450), (500, 226), (768, 450), (772, 848), (230, 850)], bow=6)
    h.block([(418, 610), (582, 608), (584, 850), (418, 852)], lit=True, bow=3)
    h.line((108, 486), (500, 142), (892, 482))
    h.line((214, 424), (216, 858), (500, 866), (786, 858), (784, 424))
    h.line((418, 858), (418, 610), (582, 606), (584, 858))


def page(h):
    """A sheet with its corner turned, written on."""
    h.block([(215, 160), (625, 150), (785, 310), (790, 855), (220, 865)])
    h.stroke([(175, 118), (400, 112), (650, 110), (830, 290), (836, 600), (832, 896), (500, 904), (170, 898), (162, 500), (172, 130)])
    h.block([(652, 130), (660, 282), (812, 288)], lit=True, bow=2)
    h.stroke([(646, 114), (650, 250), (690, 292), (826, 292)])
    for y, end in ((452, 700), (594, 690), (736, 530)):
        h.stroke([(300, y), ((300 + end) / 2, y - 6), (end, y)])


def _turn_back(h, flip):
    cx, cy, r = 572, 557, 270
    start, end = 35, -195
    arc = h.arc(cx, cy, r, start, end, 14)
    a = math.radians(end)
    dx, dy = math.sin(a), -math.cos(a)
    tip = arc[-1]
    wing = lambda sign: (tip[0] + 200 * math.cos(math.atan2(-dy, -dx) + sign * math.radians(42)), tip[1] + 200 * math.sin(math.atan2(-dy, -dx) + sign * math.radians(42)))
    head = [wing(-1), tip, wing(1)]
    arc[-1] = (tip[0] - dx * 30, tip[1] - dy * 30)
    mirror = lambda pts: [((1000 - x) if flip else x, y) for x, y in pts]
    h.stroke(mirror(arc))
    h.stroke(mirror(head), straight=True)


def undo(h):
    _turn_back(h, False)


def redo(h):
    _turn_back(h, True)
