"""Finance's banks and the buckets: the four Haus starts with, and the ones Hamed can pick for his own."""
import math


def cib(h):
    """A diamond with a smaller one inside."""
    h.block([(500, 190), (810, 500), (500, 810), (190, 500)])
    h.block([(500, 360), (640, 500), (500, 640), (360, 500)], lit=True, bow=3)
    h.line((500, 100), (900, 500), (500, 900), (100, 500), (500, 100), (560, 160))
    h.line((500, 330), (670, 500), (500, 670), (330, 500), (500, 330), (540, 370), width=h.width * .85)


def ahly_main(h):
    """The main account: a bank's front, a roof on columns."""
    h.block([(500, 180), (810, 340), (190, 340)], lit=True, bow=2)
    h.line((100, 372), (500, 130), (900, 368), (100, 376))
    for x in (238, 412, 586, 762):
        h.block([(x - 34, 440), (x + 34, 438), (x + 34, 760), (x - 34, 762)], bow=3)
        h.line((x, 444), (x + 2, 760))
    h.line((150, 790), (850, 786))
    h.line((96, 890), (904, 888))


def ahly_meeza(h):
    """A payment card with its chip."""
    h.block([(160, 270), (840, 262), (842, 730), (158, 736)])
    h.box(108, 214, 892, 786, r=90)
    h.line((112, 372), (888, 366), width=h.width * 1.6)
    h.block([(200, 480), (340, 478), (340, 590), (202, 592)], lit=True, bow=3)
    h.box(196, 474, 346, 598, r=30, width=h.width * .8)
    h.line((200, 690), (470, 686))
    h.line((570, 690), (760, 688), width=h.width * .8)


def banque_misr(h):
    """A pyramid and the sun."""
    h.disc(760, 250, 92, lit=True)
    h.circle(760, 250, 110)
    h.block([(420, 290), (740, 830), (420, 832)], lit=True, bow=3)
    h.block([(420, 290), (420, 832), (110, 834)], bow=3)
    h.line((420, 220), (800, 870), (60, 872), (420, 220), (450, 270))
    h.line((420, 220), (422, 866), width=h.width * .8)


def mustaqbal(h):
    """The future: a young plant growing out of a pile of coins."""
    h.block([(272, 690), (728, 686), (724, 880), (276, 884)])
    h.circle(500, 686, 250, 62)
    h.stroke([(250, 686), (252, 790), (276, 872), (500, 912), (724, 872), (748, 790), (750, 686)])
    h.stroke([(252, 786), (500, 852), (748, 786)], width=h.width * .8)
    h.stroke([(500, 686), (494, 520), (506, 360)])
    h.block([(470, 460), (330, 420), (262, 300), (400, 320)], lit=True, bow=16)
    h.stroke([(496, 480), (340, 446), (226, 270), (420, 296), (496, 480)])
    h.block([(540, 370), (620, 240), (770, 190), (710, 330)], lit=True, bow=16)
    h.stroke([(510, 392), (590, 220), (804, 156), (738, 360), (510, 392)])


def tawarr2(h):
    """Emergencies: a bolt."""
    h.block([(610, 150), (340, 550), (520, 548), (450, 850), (750, 440), (565, 442), (650, 150)], lit=True, bow=2)
    h.line((612, 78), (262, 570), (480, 566), (384, 924), (808, 388), (580, 392), (690, 78), (612, 78), (580, 124))


def basmala(h):
    """Basmala's: a crescent and a small star."""
    outer = h.arc(470, 510, 390, 62, 312, 16)
    inner = h.arc(628, 468, 300, 278, 100, 12)
    h.block([(x * .9 + 47, y * .9 + 51) for x, y in outer] + [(x * 1.06 - 58, y * 1.03 - 15) for x, y in inner[1:-1]], bow=2)
    h.stroke(outer)
    h.stroke(inner)
    star = [(770 + (112 if i % 2 == 0 else 46) * math.cos(math.radians(-90 + i * 36)), 300 + (112 if i % 2 == 0 else 46) * math.sin(math.radians(-90 + i * 36))) for i in range(10)]
    h.block(star, lit=True, bow=1)
    h.line(*star, star[0], star[1], width=h.width * .75)


def _heart(cx, cy, k, n=18):
    return [(cx + k * 16 * math.sin(t) ** 3, cy - k * (13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t))) for t in [i / n * 6.283 for i in range(n)]]


def sadaqa(h):
    """Charity: a heart held up in an open hand (a person is part of the act)."""
    h.block(_heart(500, 320, 13), lit=True, bow=2)
    h.stroke(_heart(500, 320, 16.5), closed=True)
    h.block([(300, 680), (520, 700), (760, 610), (800, 640), (600, 820), (320, 800)], bow=8)
    h.stroke([(250, 672), (380, 610), (500, 628), (590, 674), (540, 722), (400, 708)])
    h.stroke([(580, 690), (756, 590), (842, 588), (856, 636), (640, 828), (520, 862), (250, 800)])
    h.line((250, 640), (250, 860))
    h.line((130, 634), (132, 866))
    h.line((130, 640), (250, 646), width=h.width * .8)
    h.line((132, 860), (250, 854), width=h.width * .8)


def bucket_home(h):
    h.block([(220, 470), (500, 250), (780, 470), (782, 850), (218, 852)])
    h.line((90, 470), (500, 118), (910, 466))
    h.stroke([(184, 420), (182, 870), (500, 888), (818, 870), (816, 420)], straight=True)
    h.block([(430, 610), (570, 608), (572, 850), (428, 852)], lit=True, bow=2)
    h.stroke([(420, 866), (418, 640), (450, 596), (550, 594), (582, 638), (584, 866)])
    h.dot(536, 744, 26)


def bucket_car(h):
    h.block([(150, 540), (850, 532), (852, 690), (148, 696)])
    h.block([(300, 340), (690, 332), (780, 480), (222, 486)], lit=True, bow=3)
    h.stroke([(100, 690), (96, 540), (190, 490), (280, 290), (500, 276), (710, 290), (830, 490), (906, 540), (900, 690), (860, 726), (140, 728), (100, 690)])
    h.line((196, 500), (820, 492), width=h.width * .8)
    h.line((500, 286), (502, 496), width=h.width * .8)
    for x in (290, 710):
        h.disc(x, 740, 100)
        h.circle(x, 740, 100)
        h.dot(x, 740, 34)


def bucket_plane(h):
    h.block([(150, 478), (850, 150), (470, 562)], lit=True, bow=3)
    h.block([(480, 578), (850, 160), (606, 830)], bow=3)
    h.line((90, 478), (910, 100), (620, 884), (462, 586), (90, 478), (150, 452))
    h.line((462, 586), (906, 106))
    h.stroke([(462, 586), (470, 790), (566, 700)], straight=True)


def bucket_gift(h):
    h.block([(176, 420), (470, 418), (470, 608), (178, 612)], lit=True)
    h.block([(528, 418), (824, 420), (822, 612), (530, 610)])
    h.block([(178, 672), (470, 674), (470, 862), (182, 860)])
    h.block([(530, 674), (822, 672), (818, 860), (528, 862)], lit=True)
    h.stroke([(132, 372), (866, 366), (870, 906), (136, 910), (132, 372)], straight=True)
    h.stroke([(500, 372), (503, 640), (498, 904)])
    h.stroke([(134, 642), (500, 636), (866, 644)])
    h.stroke([(494, 362), (390, 330), (290, 250), (300, 150), (385, 135), (455, 225), (498, 350)])
    h.stroke([(506, 360), (548, 220), (625, 130), (710, 150), (712, 245), (615, 325), (512, 362)])


def bucket_book(h):
    h.block([(170, 260), (330, 250), (462, 296), (460, 790), (320, 750), (172, 766)])
    h.block([(540, 298), (680, 252), (830, 262), (828, 764), (680, 752), (540, 792)])
    h.stroke([(116, 210), (330, 192), (500, 258), (500, 862), (330, 806), (116, 822), (116, 210), (170, 205)], straight=True)
    h.stroke([(500, 258), (670, 192), (884, 210), (884, 822), (670, 806), (500, 862)], straight=True)
    h.block([(640, 204), (740, 202), (742, 470), (690, 420), (642, 474)], lit=True, bow=2)
    h.line((638, 204), (640, 486), (690, 432), (744, 482), (742, 200), width=h.width * .8)
    for y in (420, 540):
        h.stroke([(212, y), (300, y - 6), (404, y + 22)], width=h.width * .8)


def bucket_laptop(h):
    h.block([(250, 260), (750, 254), (752, 590), (248, 596)], lit=True)
    h.box(188, 190, 812, 660, r=60)
    h.block([(150, 750), (850, 744), (810, 820), (190, 824)])
    h.stroke([(96, 730), (904, 724), (850, 838), (500, 846), (150, 840), (96, 730), (160, 728)], straight=True)
    h.line((430, 744), (570, 742), width=h.width * .8)


def bucket_ring(h):
    h.circle(500, 640, 270)
    h.circle(500, 640, 180, width=h.width * .8)
    h.block([(420, 190), (580, 188), (634, 262), (500, 380), (366, 264)], lit=True, bow=2)
    h.line((400, 130), (600, 128), (690, 250), (500, 420), (310, 252), (400, 130), (450, 130))
    h.line((310, 254), (690, 248), width=h.width * .7)


def bucket_health(h):
    """A first-aid case."""
    h.block([(180, 370), (820, 362), (822, 830), (178, 836)])
    h.box(128, 314, 872, 888, r=90)
    h.stroke([(350, 308), (352, 190), (400, 140), (600, 138), (648, 190), (650, 308)])
    h.block([(440, 440), (560, 438), (560, 540), (660, 540), (660, 660), (560, 662), (562, 760), (442, 762), (440, 660), (340, 660), (340, 542), (440, 540)], lit=True, bow=1)
    h.line((436, 436), (564, 434), (564, 536), (664, 536), (664, 664), (564, 666), (564, 764), (438, 766), (436, 664), (336, 664), (336, 538), (436, 536), (436, 436), (480, 436), width=h.width * .8)


def bucket_jar(h):
    """A jar with coins stacking up in it."""
    h.block([(262, 395), (738, 392), (746, 850), (256, 854)])

    def coin(cx, cy, lit):
        h.block([(cx - 108, cy), (cx + 108, cy), (cx + 104, cy + 52), (cx - 104, cy + 52)], lit=lit, bow=2)
        h.circle(cx, cy, 108, 34, width=h.width * .75)
        h.stroke([(cx - 108, cy), (cx - 104, cy + 50), (cx, cy + 68), (cx + 104, cy + 50), (cx + 108, cy)], width=h.width * .75)

    for cy, lit in ((780, False), (700, True)):
        coin(392, cy, lit)
    coin(612, 780, True)
    h.stroke([(300, 300), (210, 390), (200, 640), (222, 860), (300, 910), (500, 914), (700, 908), (778, 858), (800, 640), (790, 388), (700, 300)])
    h.stroke([(258, 170), (500, 160), (742, 168), (746, 282), (500, 290), (254, 284), (258, 170)], straight=True)


def bucket_star(h):
    pts = [(500 + (420 if i % 2 == 0 else 188) * math.cos(math.radians(-90 + i * 36)), 530 + (420 if i % 2 == 0 else 188) * math.sin(math.radians(-90 + i * 36))) for i in range(10)]
    h.block([(500 + (x - 500) * .78, 530 + (y - 530) * .78) for x, y in pts], bow=2)
    h.block([(500 + (x - 500) * .34, 530 + (y - 530) * .34) for x, y in pts], lit=True, bow=1)
    h.line(*pts, pts[0], pts[1])


def bucket_heart(h):
    h.block(_heart(500, 470, 19), bow=2)
    h.stroke(_heart(500, 475, 24.5), closed=True)
    h.stroke([(250, 330), (290, 270), (366, 262)], width=h.width * .85)


BUCKETS = ['home', 'car', 'plane', 'gift', 'book', 'laptop', 'ring', 'health', 'jar', 'star', 'heart']
