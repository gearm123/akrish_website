"""
The demo kit images of the other vehicles, drawn offline like render.py's X3:
    python scripts/demo-kits/vehicles.py [contact-sheet-folder] [name ...]
Needs: pip install numpy opencv-python-headless pillow

One photo per vehicle (see TEMP_IMAGES.md), put on white, with one original design in four
two-colour versions, warped onto its painted panels. Nothing else on the vehicle changes, except
that the Raptor's warm indoor cast is taken off.
Files are named <designCode>_<body>-<accent>_full.webp, sized and placed like the X3's. A vehicle
with "doors" has them plain black there, and a second set, ..._doors_full.webp, with artwork.

cutout-<name>.png is each vehicle's outline, made once with rembg (model birefnet-general).
Coordinates are measured on the photo cut to the vehicle's `crop`.
"""
import sys
import urllib.request
from pathlib import Path

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageOps

ROOT = Path(__file__).resolve().parents[2]
SOURCES = ROOT / "media-source" / "demo"
OUT = ROOT / "public" / "images" / "demo"
SIZE = (1600, 1200)
# Where the X3 sits in its frame: the left, right and bottom edges of its outline.
LEFT, RIGHT, TOP, BOTTOM = 0.062, 0.938, 0.025, 0.978

BODIES = {"black": "#1a1b1e", "white": "#e2e2df", "sand": "#b89a6a", "gray": "#767b82", "blue": "#1b4e9e",
          "green": "#2b6b35", "red": "#b3211c", "orange": "#e2621a", "yellow": "#eab800"}
ACCENTS = {"red": "#d7261e", "blue": "#1e6fd9", "green": "#58c42c", "orange": "#f5701b", "yellow": "#f4c300",
           "white": "#f2f2f0", "black": "#151517"}
INK, CHALK = (20, 20, 22), (244, 244, 242)
FONT = next((f for f in ["C:/Windows/Fonts/ariblk.ttf", "/System/Library/Fonts/Supplemental/Arial Black.ttf"] if Path(f).exists()), None)

ramp = lambda x, a, b: np.clip((x - a) / (b - a), 0, 1)


def box(u0, v0, u1, v1):
    return [(u0, v0), (u1, v0), (u1, v1), (u0, v1)]


def dune(start, end):
    """Everything under a ridge that sweeps from height `start` at the front to `end` at the back."""
    edge = [(u, start + (end - start) * u * u * (3 - 2 * u)) for u in np.linspace(-0.05, 1.05, 40)]
    return [*edge, (1.05, 1.2), (-0.05, 1.2)]


def ribbon(start, end, width):
    """A band that follows such a ridge, thinner toward the back."""
    edge = dune(start, end)[:-2]
    return [*edge, *[(u, v - width * (1 - 0.6 * max(0, min(1, u)))) for u, v in reversed(edge)]]


def wave(level, height, cycles):
    """Everything under a swell: its mean height, how far it rises and falls, and how often."""
    edge = [(u, level - height * np.sin(2 * np.pi * cycles * u)) for u in np.linspace(-0.05, 1.05, 60)]
    return [*edge, (1.05, 1.2), (-0.05, 1.2)]


def band(level, height, cycles, width):
    """A line that rides above such a swell."""
    edge = wave(level, height, cycles)[:-2]
    return [*edge, *[(u, v - width) for u, v in reversed(edge)]]


def zoomed(x, y, z):
    """Coordinates read off an enlarged part of the photo that starts at (x, y)."""
    return lambda points: [(x + px / z, y + py / z) for px, py in points]


g1, g2, g3 = zoomed(120, 380, 2), zoomed(860, 340, 2), zoomed(1340, 320, 3)
# The same for the RZR XP Turbo: hood, front side panel, door and rear quarter.
t1, t2, t3 = zoomed(260, 500, 2.5), zoomed(780, 560, 3), zoomed(1220, 380, 2.2)
# And for the R7: exhaust and rear tyre, number plate, front wheel.
r1, r2, r3 = zoomed(0, 600, 1.5), zoomed(140, 370, 3.5), zoomed(1250, 800, 1.8)


# ---- Vehicles. ----
# "erase": the maker's lettering and stickers. "panels": outline on the photo, the four corners of
# the flat plane the artwork lies in, and the artwork in that plane ("a" accent, "t" thin line).
# "word": the panel that carries AKRISH, then its place and size.
VEHICLES = {
    # Yamaha Raptor 700: blue plastics.
    "raptor": {
        "code": "SAMPLE-040",
        "file": "2007_Yamaha_Raptor.JPG",
        "crop": (450, 330, 2250, 1660),
        "hue": (100, 108, 134, 142), "sat": (80, 140), "val": (14, 30),
        "zone": [[(360, 150), (1700, 140), (1700, 560), (1300, 610), (1000, 640), (600, 650), (480, 690), (440, 660), (370, 430)]],
        "erase": [
            [(419, 386), (447, 380), (471, 472), (441, 480)],
            [(637, 340), (652, 326), (708, 309), (716, 323), (690, 340), (646, 356)],
            [(712, 484), (800, 431), (814, 452), (724, 502)],
            [(845, 368), (880, 332), (893, 308), (915, 278), (936, 292), (968, 244), (978, 262), (955, 338), (870, 374), (850, 378)],
            [(1304, 366), (1356, 303), (1411, 308), (1364, 376)],
            [(1390, 364), (1420, 318), (1502, 236), (1546, 250), (1446, 372), (1402, 384)],
        ],
        "panels": {
            "rear": ([(1246, 470), (1262, 410), (1300, 355), (1330, 305), (1380, 248), (1430, 213), (1520, 185), (1672, 155), (1664, 184), (1600, 262),
                      (1520, 334), (1480, 392), (1462, 442), (1422, 502), (1340, 560), (1268, 575), (1248, 540)],
                     [(1255, 345), (1670, 140), (1610, 370), (1255, 575)],
                     [("a", [(0, 1), (0, .80), (.40, .66), (1, .10), (1, .42), (.56, .80), (.30, 1)]),
                      ("t", [(0, .70), (.38, .57), (1, -.02), (1, .04), (.40, .63), (0, .76)])]),
            "fender": ([(462, 660), (455, 630), (590, 560), (700, 480), (790, 420), (872, 370), (950, 340), (1030, 322), (1064, 324), (1088, 350),
                        (1092, 376), (1020, 388), (940, 422), (880, 466), (830, 482), (760, 492), (700, 522), (640, 562), (560, 612)],
                       [(520, 540), (1050, 290), (1100, 385), (570, 660)],
                       [("a", [(0, 1), (0, .70), (.45, .52), (1, .05), (1, .42), (.62, .74), (.36, 1)]),
                        ("t", [(0, .56), (.42, .40), (.94, -.02), (1, .00), (.45, .47), (0, .63)])]),
            "side": ([(902, 432), (940, 404), (1000, 384), (1076, 370), (1096, 420), (1098, 522), (1064, 564), (992, 614), (954, 604), (908, 540)],
                     [(912, 415), (1095, 372), (1100, 575), (920, 620)],
                     [("a", [(.04, .94), (.74, .08), (.34, .94)]), ("a", [(.40, .94), (.96, .20), (.64, .94)]), ("a", [(.70, .94), (1, .56), (.90, .94)])]),
            "left": ([(382, 416), (394, 348), (420, 288), (456, 264), (520, 272), (568, 300), (546, 362), (520, 422), (500, 482), (462, 542), (456, 596), (428, 532), (412, 452)],
                     [(420, 260), (580, 300), (490, 610), (375, 500)],
                     [("a", [(0, .62), (1, .22), (1, .46), (0, .86)]), ("t", [(0, .52), (1, .12), (1, .17), (0, .57)])]),
            "nose": ([(560, 300), (610, 260), (700, 272), (780, 276), (848, 282), (874, 300), (852, 372), (780, 420), (700, 482), (590, 558), (545, 600), (470, 652),
                      (456, 620), (466, 540), (500, 470), (540, 390)],
                     [(590, 250), (880, 300), (610, 650), (430, 560)],
                     [("a", [(.20, 0), (.38, 0), (.38, 1), (.20, 1)]), ("a", [(.62, 0), (.80, 0), (.80, 1), (.62, 1)])]),
            "tank": ([(866, 300), (904, 238), (966, 188), (1006, 162), (1062, 168), (1098, 238), (1132, 308), (1182, 348), (1264, 378), (1248, 452),
                      (1180, 424), (1096, 382), (1062, 324), (950, 342), (868, 392), (846, 380)],
                     [(880, 190), (1270, 260), (1250, 460), (840, 390)],
                     [("a", [(0, 1), (.30, .30), (.50, .25), (.18, 1)]), ("a", [(.55, .60), (1, .62), (1, .82), (.48, .80)])]),
        },
        # The photo is warm from indoor light and the tyres are caked in mud. Each tyre's outline,
        # then the ellipse of its rim (centre, radii), which is metal.
        "neutral": {
            "tyres": [
                ([(75, 850), (90, 770), (135, 690), (200, 635), (270, 615), (340, 625), (400, 655), (430, 720), (440, 920), (430, 1000), (370, 1050), (280, 1070), (180, 1052), (115, 990), (82, 920)], (318, 862, 90, 122)),
                ([(710, 1050), (722, 945), (758, 855), (805, 805), (860, 765), (935, 750), (1005, 762), (1065, 795), (1112, 860), (1135, 940), (1138, 1025), (1120, 1105), (1082, 1185), (1030, 1245), (960, 1282), (880, 1282), (800, 1245), (745, 1180), (715, 1120)], (990, 1045, 88, 140)),
                ([(1362, 800), (1385, 715), (1420, 635), (1440, 585), (1485, 548), (1545, 542), (1605, 560), (1665, 600), (1695, 665), (1698, 750), (1672, 845), (1622, 925), (1550, 940), (1465, 920), (1398, 885), (1365, 840)], (1612, 760, 48, 100)),
                ([(1462, 420), (1500, 335), (1555, 330), (1562, 465), (1520, 505), (1468, 485)], (1506, 420, 36, 58)),
            ],
            "seat": [(992, 252), (1062, 260), (1140, 228), (1205, 218), (1302, 226), (1350, 262), (1338, 288), (1300, 304), (1252, 352), (1202, 390), (1150, 390), (1108, 352), (1055, 312), (1008, 280)],
        },
        "word": ("rear", .37, .27, .16, .50),
        "versions": ["black-red", "white-blue", "orange-black", "green-white"],
        # Soft contact shadows: the shade under the body, then one ellipse under each tyre.
        "shade": [(130, 1020), (330, 1062), (900, 1270), (1100, 1180), (1500, 940), (1610, 890), (1300, 820), (620, 930)],
        "tyres": [(245, 1052, 120, 18), (935, 1272, 135, 20), (1520, 932, 100, 16)],
    },
    # Polaris RZR XP 900: the panels carry large graphics, so they are outlined by hand ("flat").
    "rzr": {
        "code": "SAMPLE-041",
        "file": "Polaris_RZR_XP_900.jpg",
        "crop": (1120, 340, 4320, 2740),
        "width": 1800,
        "flat": True,
        # Lettering outside the painted panels: seats, door bar, bumper.
        "erase": [
            [(968, 297), (1034, 296), (1032, 320), (966, 321)],
            [(1200, 303), (1274, 303), (1272, 325), (1198, 325)],
            [(1102, 416), (1216, 414), (1217, 434), (1103, 436)],
            [(236, 532), (334, 552), (330, 578), (234, 556)],
        ],
        # Vents, lamps, openings and struts that stay as they are.
        "holes": [
            g1([(330, 215), (470, 142), (610, 102), (720, 98), (862, 122), (778, 158), (640, 152), (545, 170), (420, 205)]),
            g3([(255, 188), (356, 176), (425, 262), (388, 348), (256, 368)]),
            g3([(688, 244), (728, 242), (722, 380), (686, 382)]),
            g3([(832, 292), (880, 274), (930, 408), (874, 408)]),
            g2([(246, 262), (322, 262), (390, 368), (318, 364)]),
            g2([(378, 258), (434, 254), (480, 364), (424, 364)]),
            g2([(476, 254), (548, 253), (564, 362), (508, 362)]),
            g2([(576, 244), (638, 244), (648, 358), (594, 358)]),
            g2([(670, 238), (722, 238), (708, 345), (676, 350)]),
            g2([(958, 186), (998, 180), (992, 278), (964, 282)]),
            g2([(1010, 170), (1052, 164), (1032, 262), (1006, 268)]),
        ],
        "bolts": [g2([p])[0] for p in [(258, 325), (388, 224), (527, 222), (665, 217), (797, 215), (330, 512), (308, 680), (284, 848), (372, 922),
                                        (487, 889), (598, 862), (846, 282), (824, 437), (797, 595), (769, 741), (709, 835), (918, 303),
                                        (890, 490), (866, 666), (1052, 215), (1004, 410), (964, 547)]],
        "panels": {
            "hood": ([g1([(146, 296), (150, 262), (200, 225), (300, 180), (420, 137), (540, 108), (600, 88), (642, 26), (680, 8), (724, 70), (742, 74), (1040, 62), (1345, 92), (1362, 160), (900, 250), (532, 318), (466, 348), (414, 368), (420, 326), (340, 314), (260, 300), (190, 306), (142, 310)])],
                     [(200, 470), (760, 395), (800, 465), (260, 560)],
                     [("a", ribbon(.62, .30, .26)), ("t", ribbon(.50, .18, .05))]),
            "fender": ([g1([(520, 318), (900, 250), (1362, 160), (1440, 90), (1500, 150), (1572, 240), (1380, 292), (1330, 310), (1160, 375), (898, 422), (880, 428), (868, 290), (830, 287), (700, 312)])],
                       [(375, 540), (895, 420), (905, 520), (385, 645)],
                       [("a", dune(.86, .44)), ("t", ribbon(.76, .34, .045))]),
            "cheek": ([g1([(1380, 292), (1572, 238), (1655, 345), (1708, 422), (1714, 520), (1698, 640), (1532, 428), (1452, 340)])],
                      [(805, 490), (915, 478), (985, 705), (870, 700)],
                      [("a", dune(.62, .30)), ("t", ribbon(.50, .18, .045))]),
            "door": ([g2([(182, 222), (842, 193), (860, 200), (838, 430), (802, 700), (762, 842), (362, 938), (288, 948), (278, 860), (330, 505), (322, 420), (268, 368)])],
                     [(945, 450), (1295, 435), (1245, 795), (995, 820)],
                     [("a", dune(.90, .34)), ("t", ribbon(.80, .24, .035)), ("a", ribbon(.68, .12, .06))]),
            "half": ([g2([(903, 166), (1082, 116), (1062, 252), (1004, 522), (962, 562), (862, 668), (890, 470), (902, 300)])],
                     [(1305, 425), (1405, 395), (1350, 620), (1285, 675)],
                     [("a", dune(.72, .34)), ("t", ribbon(.60, .22, .04))]),
            "rear": ([g3([(150, 420), (245, 388), (380, 345), (470, 300), (690, 244), (862, 204), (952, 405), (884, 428), (1012, 420), (1122, 448), (1118, 492), (890, 592), (762, 692), (524, 748), (180, 758), (128, 722), (170, 600)]),
                      g3([(218, 104), (372, 98), (478, 296), (380, 347), (244, 388)]),
                      g3([(514, 90), (566, 88), (628, 232), (520, 282)]),
                      g3([(676, 78), (732, 80), (782, 204), (674, 236)])],
                     [(1385, 440), (1630, 375), (1650, 495), (1385, 580)],
                     [("a", dune(.80, .22)), ("t", ribbon(.68, .10, .045))]),
        },
        "word": ("fender", .54, .24, .29, .46),
        "doors": ("door", "half"),
        "rim": g1([(330, 215), (470, 142), (610, 102), (720, 98), (862, 122), (778, 158), (640, 152), (545, 170), (420, 205)]),
        "versions": ["black-orange", "white-red", "blue-white", "green-black"],
        "shade": [(60, 990), (300, 1050), (700, 1300), (960, 1140), (1500, 990), (1760, 930), (1450, 870), (500, 880)],
        "tyres": [(180, 1036, 130, 18), (712, 1312, 170, 24), (1630, 996, 120, 18)],
    },
    # Polaris RZR XP Turbo, 2 seats. The factory graphics are too large to fill in, so the panels are
    # repainted and lit by hand ("facets", "creases"). Mud guards, steps and front are the paid
    # extension (product 14), so they stay plain black ("black").
    "turbo": {
        "code": "SAMPLE-043",
        "file": "7324Polaris_RZR_XP_Turbo_ProStar_Engines_DOHC_14.jpg",
        "crop": (860, 0, 4100, 3456),
        "width": 1800,
        "repaint": True,
        # A bystander's vest behind the cage.
        "cut": [[(1553, 240), (1600, 240), (1600, 397), (1548, 397), (1558, 330)]],
        # The corner of the front tyre that the kerb hides. "rim": the wheel's ellipse (centre, radii,
        # tilt). The corner is filled with the tread a "turn" further round, inside one smooth "edge"
        # (a cubic curve), wherever it is right of the "kerb" line.
        "tyre": {"rim": ((1250, 1428), (91, 188), 12), "turn": 62, "edge": [(1369, 1500), (1341, 1645), (1260, 1773), (1135, 1766)],
                 "kerb": ((1362, 1530), (1180, 1790))},
        # Lettering, by outline: the whole of it ("erase"), or only its red letters ("red").
        "erase": [
            [(390, 786), (566, 806), (556, 836), (378, 812)],
            t3([(335, 1330), (520, 1135), (556, 1160), (548, 1215), (362, 1382)]),
            [(1264, 1214), (1288, 1193), (1326, 1188), (1354, 1212), (1376, 1262), (1368, 1290), (1342, 1272), (1328, 1236), (1302, 1226), (1270, 1242)],
        ],
        "red": [
            [(960, 322), (1040, 322), (1040, 360), (960, 360)],
            [(1248, 318), (1346, 318), (1346, 356), (1248, 356)],
            [(1184, 212), (1220, 226), (1184, 372), (1136, 366)],
            [(312, 1160), (440, 1175), (436, 1225), (322, 1220)],
            [(736, 1245), (955, 1340), (948, 1410), (728, 1300)],
        ],
        # Clips, the hood's grille and the cage's foot, which stay as they are.
        "holes": [
            t1([(384, 544), (560, 572), (700, 586), (902, 601), (893, 661), (700, 657), (522, 636), (402, 598)]),
            t1([(716, 212), (786, 204), (790, 258), (724, 262)]),
            t1([(1042, 292), (1088, 272), (1136, 280), (1100, 330), (1048, 334)]),
            t1([(1438, 270), (1494, 246), (1512, 300), (1446, 316)]),
            t2([(935, 0), (1050, 0), (1040, 150), (985, 215), (890, 222), (915, 120)]),
        ],
        # The hood's grille, washed out in the photo.
        "darken": ([t1([(384, 544), (560, 572), (700, 586), (902, 601), (893, 661), (700, 657), (522, 636), (402, 598)])], 0.55),
        "panels": {
            "hood": ([t1([(690, 256), (870, 260), (878, 268), (1400, 300), (1424, 288), (1596, 266), (1582, 340), (1420, 432), (1340, 496), (1190, 590),
                          (1612, 570), (1575, 656), (1300, 716), (1000, 772), (912, 778), (600, 748), (274, 694), (302, 636), (378, 522), (452, 408), (560, 318)]),
                      t1([(72, 478), (128, 404), (300, 280), (486, 228), (524, 262), (694, 258), (564, 322), (452, 412), (380, 524), (298, 646), (248, 722), (228, 736), (78, 556)])],
                     [(470, 585), (905, 600), (725, 815), (300, 775)],
                     [("a", [(1, .02), (1, .34), (.74, .62), (.60, 1), (.44, 1), (.66, .52)]),
                      ("a", [(0, .02), (0, .34), (.20, .62), (.28, 1), (.40, 1), (.26, .50)]),
                      ("t", [(1, .42), (1, .48), (.78, .72), (.67, 1), (.63, 1), (.74, .68)])]),
            "side": ([t2([(0, 432), (140, 330), (340, 224), (700, 104), (905, 124), (890, 222), (985, 215), (1040, 100), (1100, 92), (1332, 98), (1402, 138),
                          (1446, 298), (1320, 372), (1150, 448), (960, 590), (790, 686), (640, 782), (480, 848), (420, 664), (0, 718)])],
                     [(790, 700), (1250, 575), (1265, 700), (805, 850)],
                     [("a", [(0, 1), (.16, .66), (1, 0), (1, .46), (.52, .72), (.34, 1)]),
                      ("t", [(.02, .80), (.16, .52), (.92, -.02), (.98, -.02), (.18, .58), (.06, .80)]),
                      ("a", [(.56, 1), (.70, .76), (1, .58), (1, .74), (.76, .88), (.68, 1)])]),
            "door": ([t3([(150, 570), (262, 545), (498, 416), (600, 310), (604, 470), (582, 700), (560, 772), (538, 855), (470, 995), (340, 1185),
                          (232, 1310), (196, 1190), (150, 900), (176, 835), (196, 775)])],
                     [(1270, 650), (1500, 505), (1470, 800), (1300, 930)],
                     [("a", [(0, 1), (0, .80), (1, .12), (1, .50), (.34, 1)]),
                      ("t", [(0, .72), (1, .03), (1, .08), (0, .77)]),
                      ("a", [(.52, 1), (1, .66), (1, .82), (.74, 1)])]),
            "rear": ([t3([(592, 300), (604, 196), (700, 82), (716, 58), (862, 48), (926, 102), (916, 392), (862, 436), (780, 420), (742, 482),
                          (690, 722), (642, 852), (562, 902), (474, 995), (542, 852), (584, 700), (604, 470)])],
                     [(1485, 470), (1645, 395), (1640, 545), (1490, 690)],
                     [("a", [(0, 1), (0, .66), (1, .04), (1, .36), (.36, .82)]),
                      ("t", [(0, .56), (1, -.04), (1, .00), (0, .61)])]),
        },
        "black": [
            # Front mud guard flare and its tab.
            t2([(636, 784), (790, 686), (960, 590), (1150, 448), (1320, 372), (1446, 298), (1500, 390), (1512, 470), (1532, 485), (1522, 500), (1498, 520), (1440, 548),
                (1280, 650), (1100, 762), (950, 772)]),
            t2([(1462, 352), (1520, 362), (1530, 484), (1488, 494)]),
            t2([(575, 852), (665, 790), (682, 796), (600, 862)]),
            # Door strip under the rear quarter, and the rear mud guard's tabs.
            t3([(770, 430), (862, 436), (916, 392), (924, 330), (924, 420), (870, 442), (786, 442)]),
        ],
        # Faces turned from the sky, and the moulded edges.
        "facets": [
            (t1([(274, 694), (302, 636), (380, 524), (700, 580), (918, 596), (912, 778), (600, 748)]), 0.86),
            (t1([(912, 778), (984, 562), (1240, 470), (1340, 496), (1190, 590), (1060, 692)]), 0.80),
            (t1([(912, 778), (1060, 692), (1190, 590), (1612, 570), (1575, 656), (1300, 716), (1000, 772)]), 0.74),
            (t1([(72, 478), (128, 404), (248, 560), (298, 646), (248, 722), (228, 736), (78, 556)]), 0.78),
            (t2([(420, 664), (960, 400), (1400, 138), (1446, 298), (1150, 448), (640, 782), (480, 848)]), 0.82),
            (t3([(176, 835), (530, 790), (538, 855), (470, 995), (340, 1185), (232, 1310), (196, 1190), (150, 900)]), 0.74),
            (t3([(584, 700), (604, 470), (700, 300), (740, 480), (690, 722), (642, 852), (542, 852)]), 0.80),
        ],
        "creases": [
            (t1([(302, 640), (380, 524), (452, 410), (562, 320), (690, 258)]), 0.20),
            (t1([(918, 772), (986, 562), (1240, 470), (1420, 410)]), 0.22),
            (t1([(274, 692), (600, 744), (912, 772)]), -0.20),
            (t2([(0, 640), (420, 640), (960, 396), (1400, 140)]), 0.18),
            (t2([(590, 470), (700, 540), (790, 686)]), -0.18),
            (t3([(196, 778), (380, 748), (560, 730)]), -0.35),
            (t3([(176, 832), (530, 788)]), 0.22),
            (t3([(196, 590), (500, 440), (592, 335)]), 0.25),
            (t3([(232, 1300), (470, 990), (560, 890), (642, 850)]), 0.16),
            (t3([(640, 470), (700, 300), (862, 60)]), -0.20),
        ],
        "word": ("door", .35, .21, .13, .50),
        "versions": ["black-yellow", "white-orange", "blue-white", "red-black"],
        "shade": [(80, 1290), (260, 1385), (900, 1650), (1200, 1735), (1720, 1085), (1600, 960), (600, 1180)],
        "tyres": [(215, 1362, 150, 24), (1165, 1766, 190, 30), (1665, 1074, 90, 14)],
    },
    # Yamaha YZF-R7: green carbon-look plastics, found by colour like the Raptor's blue.
    "r7": {
        "code": "SAMPLE-044",
        "file": "Yamaha_YZF-R7_(55048319395).jpg",
        "crop": (400, 450, 2500, 2150),
        "hue": (36, 48, 92, 102), "sat": (18, 40), "val": (16, 32),
        # The weave of the carbon look is wider than grain, and would show through the new colour.
        "smooth": 15,
        # The colour mask is ragged in glare and shadow: its edges are snapped to the photo's.
        "snap": True,
        # The glossy weave's deep reflections would blotch a pale colour, so the shade is eased.
        "ease": 0.65,
        # Black parts in front of the plastics, and the openings in them.
        "holes": [
            [(912, 775), (1000, 718), (1048, 722), (1118, 668), (1142, 650), (1062, 760), (1008, 816), (912, 802)],
            [(1172, 724), (1192, 718), (1264, 736), (1296, 748), (1294, 778), (1268, 780), (1240, 764), (1174, 746)],
            [(848, 1135), (880, 1104), (940, 1070), (1030, 1048), (1092, 1040), (1128, 1072), (1110, 1140), (1112, 1168), (1090, 1250), (1068, 1246), (1040, 1192),
             (960, 1160), (900, 1150), (854, 1146)],
            [(890, 1230), (922, 1228), (1002, 1264), (996, 1282), (894, 1250)],
            [(1014, 1278), (1064, 1290), (1056, 1306), (1014, 1296)],
            [(1322, 632), (1420, 590), (1500, 574), (1542, 578), (1642, 640), (1732, 660), (1738, 682), (1640, 694), (1560, 682), (1498, 702), (1388, 686)],
            [(1502, 540), (1530, 520), (1614, 546), (1682, 600), (1652, 612), (1560, 566), (1508, 558)],
            [(1352, 456), (1362, 438), (1440, 404), (1446, 342), (1490, 306), (1542, 322), (1546, 448), (1582, 470), (1724, 590), (1738, 614), (1698, 608),
             (1540, 500), (1468, 470), (1378, 460)],
            [(1200, 268), (1240, 260), (1352, 248), (1402, 232), (1474, 228), (1474, 302), (1442, 334), (1338, 348), (1334, 322), (1392, 302), (1240, 302), (1202, 296)],
            [(1446, 148), (1472, 148), (1584, 214), (1580, 270), (1448, 202)],
            [(1596, 266), (1614, 262), (1668, 298), (1670, 328), (1640, 328), (1598, 296)],
            [(1774, 522), (1806, 516), (1868, 548), (1902, 542), (1924, 560), (1908, 662), (1880, 674), (1812, 658), (1798, 600)],
            [(1260, 905), (1300, 868), (1342, 858), (1420, 818), (1502, 798), (1500, 900), (1260, 1005)],
            [(778, 515), (860, 538), (996, 515), (956, 580), (880, 644), (846, 700), (802, 756), (778, 742)],
            [(1340, 346), (1442, 334), (1450, 398), (1398, 422), (1340, 432)],
        ],
        "zone": [
            [(780, 480), (832, 460), (915, 280), (1000, 228), (1080, 212), (1240, 258), (1330, 318), (1385, 250), (1332, 70), (1420, 55), (1600, 200), (1865, 390),
             (1975, 600), (1955, 725), (1870, 785), (1750, 805), (1500, 825), (1265, 900), (1238, 1000), (1232, 1180), (1262, 1442), (1100, 1432), (700, 1255),
             (660, 1178), (690, 1138), (762, 1040), (838, 912), (782, 760)],
            [(248, 188), (470, 198), (702, 308), (686, 398), (520, 472), (430, 455), (330, 320)],
        ],
        # Maker names on the tank, engine, exhaust, tyres, winglets and mudguard, and the owner's
        # account name on the screen.
        "erase": [
            [(1020, 300), (1028, 276), (1050, 264), (1078, 268), (1094, 292), (1090, 314), (1064, 334), (1034, 328)],
            [(734, 898), (796, 900), (794, 934), (734, 932)],
            [(110, 750), (152, 746), (162, 800), (140, 864), (94, 860), (102, 828), (112, 800)],
            [(1522, 524), (1606, 544), (1602, 566), (1518, 546)],
            [(1396, 632), (1434, 640), (1430, 668), (1394, 660)],
            [(1604, 842), (1698, 844), (1696, 870), (1604, 868)],
        ],
        "pale": [
            [(1508, 142), (1546, 122), (1648, 222), (1634, 250), (1608, 246)],
            r1([(60, 1040), (108, 1035), (150, 1130), (240, 1200), (222, 1238), (140, 1185), (84, 1110)]),
            [(354, 780), (376, 770), (446, 842), (430, 862), (396, 828), (358, 802)],
            r3([(188, 488), (232, 418), (300, 356), (378, 316), (394, 362), (322, 404), (264, 468), (216, 510)]),
            r3([(968, 1272), (1038, 1208), (1122, 1096), (1172, 1118), (1096, 1224), (996, 1296)]),
            r3([(806, 1340), (968, 1268), (984, 1310), (822, 1380)]),
            r3([(186, 690), (214, 602), (252, 610), (216, 698)]),
        ],
        # Parts of the plastics that are all paint, where glare hides the green.
        "solid": [
            [(852, 462), (922, 292), (1002, 234), (1228, 252), (1196, 300), (1338, 342), (1368, 420), (1100, 492)],
            [(1548, 262), (1642, 312), (1856, 400), (1912, 512), (1782, 500), (1602, 420), (1546, 378)],
            [(705, 1192), (848, 1182), (1236, 1250), (1250, 1425), (1100, 1415)],
        ],
        # Green left at a panel's edge is darkened to grey.
        "leftover": True,
        # The number plate, without the bracket that carried it.
        "cut": [r2([(20, 528), (386, 46), (668, 124), (640, 232), (760, 240), (890, 186), (1022, 364), (740, 738), (440, 658), (352, 628)])],
        "except": [r2([(372, 128), (590, 168), (600, 30), (740, 60), (880, 130), (900, 240), (1000, 320), (945, 396), (792, 356), (600, 448), (440, 668), (344, 640),
                       (346, 588), (464, 428), (496, 290), (376, 246)])],
        "panels": {
            "side": ([(780, 760), (900, 610), (1080, 495), (1330, 450), (1540, 520), (1520, 600), (1360, 650), (1320, 760), (1262, 820), (1245, 960), (840, 905)],
                     [(830, 610), (1530, 470), (1430, 830), (840, 900)],
                     [("a", [(0, 1), (0, .76), (.42, .56), (1, .02), (1, .30), (.56, .72), (.26, 1)]),
                      ("t", [(0, .66), (.40, .47), (.90, .02), (.95, .02), (.43, .52), (0, .72)])]),
            "belly": ([(650, 1170), (842, 905), (1245, 960), (1265, 1445), (1100, 1435), (700, 1255)],
                      [(700, 960), (1240, 940), (1250, 1390), (690, 1240)],
                      [("a", [(0, 1), (.34, .62), (1, .34), (1, .60), (.52, .76), (.26, 1)]),
                       ("t", [(0, .88), (.30, .54), (1, .24), (1, .28), (.33, .59), (.02, .93)])]),
            "tank": ([(828, 470), (915, 280), (1000, 228), (1240, 255), (1385, 330), (1375, 425), (1100, 495)],
                     [(890, 290), (1350, 300), (1340, 490), (850, 470)],
                     [("a", [(0, 1), (.26, .72), (1, .58), (1, .76), (.34, .86), (.18, 1)])]),
            "nose": ([(1500, 250), (1640, 280), (1870, 390), (1980, 600), (1900, 700), (1740, 610), (1500, 450)],
                     [(1540, 300), (1900, 390), (1920, 680), (1520, 470)],
                     [("a", [(0, .40), (.55, .46), (1, .86), (1, 1), (.46, .66), (0, .60)]),
                      ("t", [(0, .28), (.60, .35), (1, .68), (1, .72), (.58, .40), (0, .33)])]),
            "tail": ([(248, 188), (470, 198), (702, 308), (686, 398), (520, 472), (430, 455), (330, 320)],
                     [(260, 190), (700, 290), (660, 450), (300, 290)],
                     [("a", [(0, .10), (.40, .30), (1, .50), (1, .72), (.34, .50), (0, .30)])]),
        },
        "word": ("side", .32, .31, .13, .38),
        "versions": ["black-red", "white-blue", "red-white", "blue-yellow"],
        "shade": [(90, 1440), (340, 1535), (1200, 1585), (1650, 1690), (2020, 1480), (1400, 1390), (500, 1330)],
        "tyres": [(365, 1520, 170, 14), (1650, 1668, 210, 18), (1215, 1566, 45, 8)],
    },
    # Sea-Doo Spark: plain panels in three colours, on a trailer that is cut away.
    "spark": {
        "code": "SAMPLE-042",
        "file": "Sea-Doo_Spark.jpg",
        "crop": (988, 1097, 3731, 2157),
        "width": 1800,
        "plain": True,
        # What is left of the outline: above the trailer's rail and bow roller, without the tube and rope behind.
        "keep": [[(0, 0), (1420, 0), (1420, 130), (1352, 232), (1352, 262), (1500, 312), (1600, 338), (1748, 374), (1724, 418), (1662, 496), (1628, 522),
                  (1500, 532), (1400, 548), (1300, 557), (1250, 569), (1050, 587), (850, 603), (735, 640), (600, 643), (450, 630), (350, 609),
                  (250, 568), (150, 518), (108, 468), (40, 455), (0, 420)]],
        # Lettering: only the pale pixels inside each outline.
        "erase": [
            [(476, 188), (572, 186), (570, 226), (476, 228)],
            [(136, 346), (190, 346), (190, 378), (136, 378)],
            [(1036, 356), (1290, 280), (1310, 320), (1340, 326), (1332, 350), (1290, 362), (1050, 432)],
            [(1470, 345), (1548, 345), (1548, 372), (1470, 372)],
        ],
        # Removed whole: the emissions badge and the rope lying on the deck.
        "patch": [
            [(748, 396), (806, 396), (806, 444), (748, 444)],
            [(1340, 225), (1372, 228), (1420, 270), (1478, 302), (1480, 328), (1440, 328), (1385, 292), (1348, 255)],
        ],
        # The seat: blackened, like the X3's fabric, with no artwork.
        "seat": [(826, 196), (862, 166), (1092, 164), (1342, 86), (1388, 98), (1390, 140), (1300, 194), (1150, 256), (1052, 312), (990, 300), (900, 236)],
        "panels": {
            "cowl": ([(412, 243), (540, 145), (598, 123), (638, 130), (597, 201), (566, 226), (416, 244)],
                     [(420, 200), (650, 120), (610, 230), (415, 250)],
                     [("a", wave(.66, .10, 1.0))]),
            "bow": ([(106, 372), (130, 346), (235, 298), (372, 248), (298, 292), (345, 320), (400, 345), (570, 326), (620, 340), (665, 360), (700, 400),
                     (750, 445), (790, 494), (600, 452), (500, 440), (350, 449), (290, 423), (286, 411), (190, 395), (108, 376)],
                    [(100, 300), (780, 320), (800, 495), (110, 440)],
                    [("a", wave(.70, .09, 1.0)), ("t", band(.56, .09, 1.0, .05))]),
            "glove": ([(682, 289), (774, 206), (802, 203), (924, 272), (804, 332), (688, 315)],
                      [(680, 200), (925, 205), (925, 335), (680, 320)],
                      [("a", wave(.62, .10, 1.0))]),
            "mid": ([(655, 347), (700, 330), (800, 338), (940, 334), (1000, 300), (1052, 310), (1152, 252), (1228, 226), (1290, 232), (1348, 268),
                     (1440, 330), (1472, 356), (1440, 357), (1352, 400), (1322, 438), (1298, 448), (1150, 478), (950, 530), (862, 522), (788, 494), (705, 405)],
                    [(660, 290), (1450, 215), (1420, 470), (700, 530)],
                    [("a", wave(.74, .13, 1.0)), ("t", band(.57, .13, 1.0, .05)), ("a", band(.46, .13, 1.0, .03))]),
            "rear": ([[(1327, 437), (1350, 405), (1442, 355), (1475, 352), (1550, 342), (1578, 355), (1520, 374), (1502, 378), (1482, 416)],
                      [(1442, 316), (1515, 325), (1570, 345), (1475, 352)]],
                     [(1325, 340), (1590, 320), (1575, 415), (1325, 445)],
                     [("a", wave(.60, .12, 1.0))]),
        },
        "word": ("mid", .59, .22, .22, .40),
        "versions": ["white-blue", "black-orange", "red-white", "blue-yellow"],
        "shade": [(80, 505), (300, 615), (700, 668), (1100, 640), (1600, 545), (1780, 450), (1500, 430), (300, 440)],
        "tyres": [(580, 636, 400, 12)],
    },
}


def load(name, v):
    path = SOURCES / v["file"]
    if not path.exists():
        path.parent.mkdir(parents=True, exist_ok=True)
        url = f"https://commons.wikimedia.org/wiki/Special:FilePath/{v['file']}"
        request = urllib.request.Request(url, headers={"User-Agent": "demo-images/1.0"})
        path.write_bytes(urllib.request.urlopen(request, timeout=120).read())
    image = ImageOps.exif_transpose(Image.open(path)).convert("RGB").crop(v["crop"])
    if "width" in v:
        image = image.resize((v["width"], round(image.height * v["width"] / image.width)), Image.LANCZOS)
    alpha = np.array(Image.open(Path(__file__).with_name(f"cutout-{name}.png")).convert("L"), np.float32) / 255
    return cv2.cvtColor(np.array(image), cv2.COLOR_RGB2BGR), alpha


def area(shape, *polygons):
    mask = np.zeros(shape, np.uint8)
    for polygon in polygons:
        cv2.fillPoly(mask, [np.array(polygon, np.int32)], 255, cv2.LINE_AA)
    return mask.astype(np.float32) / 255


def prepare_flat(photo, alpha, v):
    """
    Panels whose graphics are covered whole. Their light is read from the plain pale pixels,
    which keep creases, and continued as an even slope under the graphics.
    """
    shape = photo.shape[:2]
    hsv = cv2.cvtColor(photo, cv2.COLOR_BGR2HSV)
    light = cv2.cvtColor(photo, cv2.COLOR_BGR2GRAY).astype(np.float32) / 255
    # The hood's red paint shows as a rim around its vent, which is otherwise left as it is.
    if "rim" in v:
        near = cv2.dilate(area(shape, v["rim"]), np.ones((11, 11), np.uint8))
        red = np.maximum(1 - ramp(hsv[:, :, 0].astype(np.float32), 10, 18), ramp(hsv[:, :, 0].astype(np.float32), 150, 165))
        mask = (near * red * ramp(hsv[:, :, 1].astype(np.float32), 40, 90))[:, :, None]
        photo = (photo * (1 - mask) + light[:, :, None] * 255 * 0.7 * mask).astype(np.uint8)
    pale = ((hsv[:, :, 1] < 70) & (hsv[:, :, 2] > 140)).astype(np.uint8)
    pale = cv2.erode(pale, np.ones((5, 5), np.uint8)) > 0
    holes = area(shape, *v["holes"])
    for x, y in v["bolts"]:
        cv2.circle(holes, (int(x), int(y)), 6, 1.0, -1, cv2.LINE_AA)
    zones = [area(shape, *outlines) * (1 - holes) for outlines, _, _ in v["panels"].values()]
    paint = np.clip(np.sum(zones, axis=0), 0, 1) * alpha
    reference = float(np.median(light[pale & (paint > 0.9)]))
    shade = np.ones(shape, np.float32)
    for zone in zones:
        inside = zone > 0.5
        ys, xs = np.where(inside & pale)
        terms = np.stack([xs, ys, np.ones_like(xs)], axis=1).astype(np.float32)
        slope = np.linalg.lstsq(terms, light[ys, xs], rcond=None)[0]
        yy, xx = np.mgrid[0:shape[0], 0:shape[1]]
        even = np.clip(slope[0] * xx + slope[1] * yy + slope[2], reference * 0.72, reference * 1.1).astype(np.float32)
        detail = np.where(inside & pale, np.clip(light - even, -0.2, 0.15), 0).astype(np.float32)
        shade[inside] = ((even + cv2.GaussianBlur(detail, (0, 0), 1.5) * 0.8) / reference)[inside]
    return photo, alpha, cv2.GaussianBlur(paint.astype(np.float32), (3, 3), 0), shade, np.zeros(shape, np.float32)


def prepare_plain(photo, alpha, v):
    """Outlined panels, each one colour once its lettering is gone, so its own light is the shade."""
    shape = photo.shape[:2]
    light = cv2.cvtColor(photo, cv2.COLOR_BGR2GRAY)
    light = cv2.bilateralFilter(cv2.medianBlur(light, 11), 15, 30, 11).astype(np.float32) / 255
    paint = np.zeros(shape, np.float32)
    shade = np.ones(shape, np.float32)
    for outline, _, _ in v["panels"].values():
        zone = area(shape, *(outline if isinstance(outline[0], list) else [outline]))
        inside = zone > 0.5
        # Creases show less on a dark panel's small numbers, so they are not blown up.
        relative = light / max(float(np.median(light[inside])), 0.2)
        shade[inside] = np.clip(1 + (relative - 1) * 0.5, 0.65, 1.2)[inside]
        paint = np.maximum(paint, zone)
    # With the seat black, any green left is a sliver of a panel between two outlines.
    # Single noisy pixels are dropped first.
    slivers = cv2.morphologyEx(greenness(photo), cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
    paint = np.maximum(paint, cv2.dilate(slivers, np.ones((3, 3), np.uint8)))
    return photo, alpha, cv2.GaussianBlur(paint * alpha, (3, 3), 0), shade, np.zeros(shape, np.float32)


def prepare_repaint(photo, alpha, v):
    """
    Panels painted over whole, stickers and all. None of the photo's light is kept under them:
    it is drawn, from a slope down each panel, its turned faces and its moulded edges.
    The plain parts are painted here, in the plastic's own grey.
    """
    shape = photo.shape[:2]
    holes = area(shape, *v["holes"])
    zones = [area(shape, *outlines) * (1 - holes) for outlines, _, _ in v["panels"].values()]
    plain = area(shape, *v["black"]) * (1 - holes)
    shade = np.ones(shape, np.float32)
    yy = np.arange(shape[0], dtype=np.float32)[:, None] * np.ones((1, shape[1]), np.float32)
    for zone in [*zones, plain]:
        ys = np.where(zone > 0.5)[0]
        if len(ys):
            shade = np.where(zone > 0, 1.1 - 0.26 * ramp(yy, ys.min(), ys.max()), shade)
    for polygon, factor in v["facets"]:
        shade *= 1 + (factor - 1) * cv2.GaussianBlur(area(shape, polygon), (0, 0), 1.2)
    for line, strength in v["creases"]:
        stroke = np.zeros(shape, np.uint8)
        cv2.polylines(stroke, [np.array(line, np.int32)], False, 255, 3, cv2.LINE_AA)
        shade += strength * cv2.GaussianBlur(stroke.astype(np.float32) / 255, (0, 0), 1.3)
    # The grain of the photo, so the paint is not smoother than the rest.
    grain = np.random.default_rng(1).normal(0, 0.012, shape).astype(np.float32)
    shade = (shade + cv2.GaussianBlur(grain, (0, 0), 0.7)).astype(np.float32)
    black = painted(np.broadcast_to(np.array((56, 52, 50), np.float32) / 255, (*shape, 3)), shade, np.zeros(shape, np.float32))
    mask = cv2.GaussianBlur(plain.astype(np.float32), (3, 3), 0)[:, :, None]
    photo = (photo * (1 - mask) + np.clip(black, 0, 1) * 255 * mask + 0.5).astype(np.uint8)
    paint = np.clip(np.sum(zones, axis=0), 0, 1) * alpha
    return photo, alpha, cv2.GaussianBlur(paint.astype(np.float32), (3, 3), 0), shade, np.zeros(shape, np.float32)


def greenness(photo):
    """How much each pixel is of the Spark's green, pale highlights included."""
    hsv = cv2.cvtColor(photo, cv2.COLOR_BGR2HSV).astype(np.float32)
    hue, sat, val = hsv[:, :, 0], hsv[:, :, 1], hsv[:, :, 2]
    return ramp(hue, 32, 40) * (1 - ramp(hue, 85, 95)) * ramp(sat, 22, 55) * ramp(val, 40, 70)


def black_seat(photo, seat):
    """The seat keeps its folds and stitching, and loses its colour."""
    mask = cv2.dilate(area(photo.shape[:2], seat), np.ones((11, 11), np.uint8))
    mask = cv2.GaussianBlur(mask * greenness(photo), (3, 3), 0)
    light = cv2.cvtColor(photo, cv2.COLOR_BGR2GRAY).astype(np.float32)
    black = (light * 0.27 + 4)[:, :, None]
    return (photo * (1 - mask[:, :, None]) + black * mask[:, :, None]).astype(np.uint8)


def neutralise(photo, paint, v):
    """Unpainted parts lose the warm cast, the tyres most of their mud, and the seat turns black."""
    shape = photo.shape[:2]
    hsv = cv2.cvtColor(photo, cv2.COLOR_BGR2HSV).astype(np.float32)
    light = cv2.cvtColor(photo, cv2.COLOR_BGR2GRAY).astype(np.float32)
    # Blue suspension and the green coolant keep their colour.
    warm = np.maximum(1 - ramp(hsv[:, :, 0], 36, 48), ramp(hsv[:, :, 0], 140, 165))
    out = photo + (light[:, :, None] - photo) * (warm * 0.94)[:, :, None]
    # The same light left the blue looking violet: its red is taken down to its green.
    blue = ramp(hsv[:, :, 0], 96, 108) * (1 - ramp(hsv[:, :, 0], 140, 165)) * ramp(hsv[:, :, 1], 60, 120)
    out[:, :, 2] -= np.maximum(out[:, :, 2] - out[:, :, 1], 0) * blue

    def blend(mask, tone):
        nonlocal out
        mask = cv2.GaussianBlur(mask * (1 - paint), (0, 0), 1.5)[:, :, None]
        out = out * (1 - mask) + tone[:, :, None] * mask

    tyres = np.zeros(shape, np.float32)
    for outline, (x, y, rx, ry) in v["neutral"]["tyres"]:
        tyre = area(shape, outline)
        cv2.ellipse(tyre, (x, y), (rx, ry), 0, 0, 360, 0.0, -1, cv2.LINE_AA)
        tyres = np.maximum(tyres, tyre)
    # Mud is the pale part of a tyre: its broad patches are pressed down toward the rubber,
    # while the fine detail, which draws the tread, is kept and sharpened a little.
    broad = cv2.GaussianBlur(light, (0, 0), 7)
    calm = np.where(broad > 45, 45 + (broad - 45) * 0.3, broad)
    blend(tyres, np.clip(calm + (light - broad) * 1.15, 8, 200))
    blend(area(shape, v["neutral"]["seat"]), light * 0.24 + 6)
    return np.clip(out + 0.5, 0, 255).astype(np.uint8)


def round_tyre(photo, alpha, tyre):
    """Turning about the wheel keeps the rim's lines and the tread's rows where they belong."""
    shape = photo.shape[:2]
    t = np.linspace(0, 1, 80)[:, None]
    p0, p1, p2, p3 = (np.array(p, np.float32) for p in tyre["edge"])
    curve = (1 - t) ** 3 * p0 + 3 * (1 - t) ** 2 * t * p1 + 3 * (1 - t) * t ** 2 * p2 + t ** 3 * p3
    hub = np.array(tyre["rim"][0], np.float32)
    # The corner between the hub and the curve, and everything beyond the curve.
    corner = area(shape, [hub, *curve]) > 0.5
    beyond = area(shape, [*curve, (curve[-1][0], shape[0]), (shape[1], shape[0]), (shape[1], curve[0][1])]) > 0.5
    yy, xx = np.mgrid[0:shape[0], 0:shape[1]].astype(np.float32)
    (cx, cy), (rx, ry), tilt = tyre["rim"]
    c, s = np.cos(np.radians(tilt)), np.sin(np.radians(tilt))
    u = ((xx - cx) * c + (yy - cy) * s) / rx
    w = (-(xx - cx) * s + (yy - cy) * c) / ry
    turn = np.radians(tyre["turn"])
    u2, w2 = u * np.cos(turn) - w * np.sin(turn), u * np.sin(turn) + w * np.cos(turn)
    map_x = (cx + u2 * rx * c - w2 * ry * s).astype(np.float32)
    map_y = (cy + u2 * rx * s + w2 * ry * c).astype(np.float32)
    turned = cv2.remap(photo, map_x, map_y, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)
    (ax, ay), (bx, by) = tyre["kerb"]
    past = (xx - (ax + (yy - ay) * (bx - ax) / (by - ay))).astype(np.float32)
    hidden = (corner & (past > -16)).astype(np.float32)
    # Brought to the darkness of the rubber it joins.
    seam = corner & (past > -50) & (past <= -16)
    gain = np.median(photo[seam], axis=0) / np.maximum(np.median(turned[hidden > 0], axis=0), 1)
    soft = cv2.GaussianBlur(hidden, (0, 0), 4)
    soft = np.maximum(soft, (past > -8) * hidden)[:, :, None]
    photo = (photo * (1 - soft) + np.clip(turned * gain, 0, 255) * soft).astype(np.uint8)
    alpha = np.maximum(alpha, area(shape, [hub, *curve]))
    alpha[beyond & ~corner] = 0
    return photo, alpha.astype(np.float32)


def snap(photo, paint, holes):
    """GrabCut, unsure only in a band along the mask's edge, then the outline is smoothed."""
    disc = lambda size: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (size, size))
    rough = cv2.morphologyEx((paint > 0.5).astype(np.uint8), cv2.MORPH_OPEN, disc(9))
    labels = np.where(cv2.dilate(rough, disc(25)) > 0, cv2.GC_PR_BGD, cv2.GC_BGD).astype(np.uint8)
    labels[rough > 0] = cv2.GC_PR_FGD
    labels[cv2.erode(rough, disc(19)) > 0] = cv2.GC_FGD
    labels[holes > 0.5] = cv2.GC_BGD
    cv2.setRNGSeed(1)
    cv2.grabCut(photo, labels, None, np.zeros((1, 65)), np.zeros((1, 65)), 5, cv2.GC_INIT_WITH_MASK)
    found = np.isin(labels, (cv2.GC_FGD, cv2.GC_PR_FGD)).astype(np.uint8)
    found = cv2.morphologyEx(cv2.morphologyEx(found, cv2.MORPH_OPEN, disc(5)), cv2.MORPH_CLOSE, disc(7))
    return ramp(cv2.GaussianBlur(found.astype(np.float32), (0, 0), 2.0), 0.3, 0.7).astype(np.float32)


def prepare(name, v):
    """The cleaned photo, what on it is painted, and how the light falls on the paint."""
    photo, alpha = load(name, v)
    shape = photo.shape[:2]
    if "keep" in v:
        alpha = alpha * area(shape, *v["keep"])
    if "tyre" in v:
        photo, alpha = round_tyre(photo, alpha, v["tyre"])
    if "darken" in v:
        polygons, factor = v["darken"]
        grille = cv2.GaussianBlur(area(shape, *polygons), (3, 3), 0)[:, :, None]
        photo = (photo * (1 - grille * (1 - factor))).astype(np.uint8)
    if "cut" in v:
        kept = area(shape, *v["except"]) if "except" in v else 0
        alpha = alpha * (1 - area(shape, *v["cut"]) * (1 - kept))
    lettering = area(shape, *v["erase"])
    if "pale" in v:
        low = cv2.cvtColor(photo, cv2.COLOR_BGR2HSV)
        white = ((low[:, :, 1] < 60) & (low[:, :, 2] > 110)).astype(np.uint8)
        white = cv2.dilate(white * (area(shape, *v["pale"]) > 0).astype(np.uint8), np.ones((5, 5), np.uint8))
        lettering = np.maximum(lettering, white.astype(np.float32))
    if "red" in v:
        hsv = cv2.cvtColor(photo, cv2.COLOR_BGR2HSV)
        red = (((hsv[:, :, 0] < 14) | (hsv[:, :, 0] > 160)) & (hsv[:, :, 1] > 70)).astype(np.uint8)
        red = cv2.dilate(red * (area(shape, *v["red"]) > 0).astype(np.uint8), np.ones((7, 7), np.uint8))
        lettering = np.maximum(lettering, red.astype(np.float32))
    if v.get("plain"):
        pale = (photo.min(axis=2) > 95).astype(np.uint8)
        letters = cv2.dilate(pale * (lettering > 0).astype(np.uint8), np.ones((7, 7), np.uint8))
        lettering = np.maximum(letters, (area(shape, *v["patch"]) > 0).astype(np.uint8)).astype(np.float32)
    photo = cv2.inpaint(photo, (lettering > 0).astype(np.uint8) * 255, 9, cv2.INPAINT_TELEA)
    if v.get("repaint"):
        return prepare_repaint(photo, alpha, v)
    if v.get("flat"):
        return prepare_flat(photo, alpha, v)
    if v.get("plain"):
        return prepare_plain(black_seat(photo, v["seat"]), alpha, v)

    hsv = cv2.cvtColor(photo, cv2.COLOR_BGR2HSV).astype(np.float32)
    hue, sat, val = hsv[:, :, 0], hsv[:, :, 1], hsv[:, :, 2]
    h0, h1, h2, h3 = v["hue"]
    coloured = ramp(hue, h0, h1) * (1 - ramp(hue, h2, h3)) * ramp(sat, *v["sat"]) * ramp(val, *v["val"])
    # Where painted parts are: colour alone would also take, say, painted suspension.
    zone = area(shape, *v["zone"])
    paint = np.maximum(coloured, lettering) * zone
    # Glare and blur along an edge keep a trace of the hue.
    near = cv2.dilate(paint, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (15, 15)))
    trace = ramp(hue, h0 - 4, h0 + 4) * (1 - ramp(hue, h3 + 12, h3 + 26)) * ramp(sat, v["sat"][0] * 0.25, v["sat"][0] * 0.6)
    paint = np.maximum(paint, np.minimum(near, trace) * zone)
    # Glints and grain are part of the paint.
    paint = np.maximum(paint, cv2.morphologyEx(paint, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (15, 15))))
    if "solid" in v:
        paint = np.maximum(paint, area(shape, *v["solid"]))
    if "holes" in v:
        paint = paint * (1 - area(shape, *v["holes"]))
    if "snap" in v:
        paint = snap(photo, paint, area(shape, *v["holes"]))
    paint = cv2.GaussianBlur(paint * alpha, (3, 3), 0)

    # The paint's own colour channel carries the light; the other end of the spectrum only glints.
    solid = paint > 0.9
    channels = photo.astype(np.float32) / 255
    means = [float(np.median(channels[:, :, i][solid])) for i in range(3)]
    strong, weak = int(np.argmax(means)), int(np.argmin(means))
    shade = cv2.bilateralFilter(cv2.medianBlur(photo[:, :, strong], v.get("smooth", 5)).astype(np.float32) / 255, 11, 0.16, 7) / means[strong]
    if "smooth" in v:
        channels[:, :, weak] = cv2.medianBlur(photo[:, :, weak], v["smooth"]).astype(np.float32) / 255
    if "ease" in v:
        # Smoothed within the paint only, keeping the moulded edges.
        eased = cv2.bilateralFilter(np.maximum(shade, 0.12).astype(np.float32) ** v["ease"], 31, 0.12, 9)
        shade = cv2.GaussianBlur(eased, (0, 0), 1.2)
    glint = np.clip((channels[:, :, weak] - means[weak] - 0.12) / (0.95 - means[weak] - 0.12), 0, 1)
    if "neutral" in v:
        photo = neutralise(photo, paint, v)
    if "leftover" in v:
        now = cv2.cvtColor(photo, cv2.COLOR_BGR2HSV).astype(np.float32)
        green = (ramp(now[:, :, 0], 34, 44) * (1 - ramp(now[:, :, 0], 95, 105)) * ramp(now[:, :, 1], 14, 30) * (1 - paint))[:, :, None]
        grey = cv2.cvtColor(photo, cv2.COLOR_BGR2GRAY).astype(np.float32)[:, :, None] * 0.6
        photo = (photo * (1 - green) + grey * green).astype(np.uint8)
    return photo, alpha, paint, shade, glint


def painted(colour, shade, glint):
    """A flat colour under the photo's own light: shadows, highlights and gaps stay."""
    shade, glint = shade[:, :, None], glint[:, :, None]
    # Pale paint keeps less of the shade's depth, or it turns grubby.
    depth = 0.95 - 0.3 * colour.mean(axis=2, keepdims=True)
    lit = colour * np.minimum(shade, 1.0) ** depth * (1 + 0.18 * np.clip(shade - 1, 0, 1))
    lit = np.clip(lit, 0, 1)
    lit = lit + (1 - lit) * (np.clip(shade - 0.45, 0, 0.9) * 0.06)
    return lit + (1 - lit) * glint * 0.85


def rgb(hex_colour):
    return tuple(int(hex_colour[i:i + 2], 16) for i in (1, 3, 5))


def lum(colour):
    return (0.299 * colour[0] + 0.587 * colour[1] + 0.114 * colour[2]) / 255


def lettering(image, u, v, size, fit_width, under, where):
    """AKRISH, black or white by what lies under it. Refuses to sit across a shape's edge."""
    width, height = image.size
    font = ImageFont.truetype(FONT, int(size * height)) if FONT else ImageFont.load_default(int(size * height))
    bounds = font.getbbox("AKRISH")
    layer = Image.new("RGBA", (bounds[2] + int(height * 0.2), bounds[3] + 4), (0, 0, 0, 0))
    ImageDraw.Draw(layer).text((int(height * 0.05), 0), "AKRISH", font=font, fill=(255, 255, 255, 255))
    fit = min(1, width * fit_width / layer.width)
    layer = layer.resize((int(layer.width * fit), int(layer.height * fit)), Image.LANCZOS)
    # Slanted up toward the back, as the panel's own lines run.
    left, top = int(u * width - layer.width / 2), int(v * height - layer.height / 2)
    ink = layer.getbbox()
    behind = image.crop((left + ink[0], top + ink[1], left + ink[2], top + ink[3]))
    main = max(behind.getcolors(behind.width * behind.height))
    if main[0] < behind.width * behind.height * 0.97:
        raise SystemExit(f"{where}: a shape runs under the lettering")
    background = main[1][:3] if main[1][3] else under
    tint = Image.new("RGBA", layer.size, (CHALK if lum(background) < 0.5 else INK) + (0,))
    tint.putalpha(layer.getchannel("A"))
    image.alpha_composite(tint, (left, top))


def artwork(v, panels, shape, main, accent, trim, where):
    """All panels' drawings, each warped into its own plane and cut to its outline."""
    H, W = shape
    colour = np.zeros((H, W, 3), np.float32)
    cover = np.zeros((H, W), np.float32)
    for name, (outline, quad, shapes) in panels.items():
        # A panel is one outline, or a list of them for its separate pieces.
        outlines = outline if isinstance(outline[0], list) else [outline]
        q = np.array(quad, np.float32)
        width = int((np.linalg.norm(q[1] - q[0]) + np.linalg.norm(q[2] - q[3])) / 2) * 3
        height = int((np.linalg.norm(q[3] - q[0]) + np.linalg.norm(q[2] - q[1])) / 2) * 3
        image = Image.new("RGBA", (width, height), (0, 0, 0, 0))
        draw = ImageDraw.Draw(image)
        for role, points in shapes:
            draw.polygon([(float(u) * width, float(t) * height) for u, t in points], fill=(accent if role == "a" else trim) + (255,))
        if v["word"][0] == name:
            lettering(image, *v["word"][1:], main, f"{where} {name}")
        flat = np.array(image, np.float32) / 255
        flat[:, :, :3] *= flat[:, :, 3:]
        # Softened before shrinking, so the edges do not step.
        flat = cv2.GaussianBlur(flat, (0, 0), 1.0)
        matrix = cv2.getPerspectiveTransform(np.array([(0, 0), (width, 0), (width, height), (0, height)], np.float32), q)
        warped = cv2.warpPerspective(flat, matrix, (W, H), flags=cv2.INTER_LINEAR)
        mask = area(shape, *outlines) * warped[:, :, 3]
        rgb_ = warped[:, :, :3] / np.maximum(warped[:, :, 3:], 1e-4)
        colour = colour * (1 - mask[:, :, None]) + rgb_[:, :, ::-1] * mask[:, :, None]
        cover = cover * (1 - mask) + mask
    return colour, cover


def place(v, alpha):
    """The matrix that puts the outline where the X3's is."""
    ys, xs = np.where(alpha > 0.5)
    W, H = SIZE
    scale = min((RIGHT - LEFT) * W / (xs.max() - xs.min()), (BOTTOM - TOP) * H / (ys.max() - ys.min()))
    height = (ys.max() - ys.min()) * scale
    # A low vehicle sits in the middle, a tall one on the X3's floor line.
    bottom = min(BOTTOM * H, H / 2 + height / 2)
    return np.array([[scale, 0, W / 2 - scale * (xs.min() + xs.max()) / 2], [0, scale, bottom - scale * ys.max()]], np.float32)


def floor(v, matrix):
    """A soft shadow on a white floor."""
    W, H = SIZE
    scale = matrix[0, 0]
    move = lambda points: (np.array(points, np.float32) * scale + matrix[:, 2]).astype(np.int32)
    under = np.zeros((H, W), np.float32)
    cv2.fillPoly(under, [move(v["shade"])], 1.0)
    shade = cv2.GaussianBlur(under, (0, 0), 30) * 0.22
    for x, y, rx, ry in v["tyres"]:
        contact = np.zeros((H, W), np.float32)
        centre = move([(x, y)])[0]
        cv2.ellipse(contact, tuple(int(c) for c in centre), (int(rx * scale), int(ry * scale)), 0, 0, 360, 1.0, -1)
        shade = 1 - (1 - shade) * (1 - cv2.GaussianBlur(contact, (0, 0), 9) * 0.55)
    return 1 - shade


def render(v, parts, colours, doors=True):
    photo, alpha, paint, shade, glint = parts
    body_id, accent_id = colours.split("-")
    main, accent = rgb(BODIES[body_id]), rgb(ACCENTS[accent_id])
    # The thin line reads against both: white on a dark body, black on a light one.
    trim = INK if lum(main) > 0.5 else CHALK
    if trim == CHALK and accent_id == "white":
        trim = (150, 154, 160)
    panels = v["panels"] if doors else {k: p for k, p in v["panels"].items() if k not in v.get("doors", ())}
    art, cover = artwork(v, panels, photo.shape[:2], main, accent, trim, f"{v['code']} {colours}")
    base = np.array(main[::-1], np.float32) / 255
    base = np.broadcast_to(base, art.shape)
    if not doors:
        black = area(photo.shape[:2], *[v["panels"][k][0][0] for k in v["doors"]])[:, :, None]
        base = base * (1 - black) + np.array(rgb(BODIES["black"])[::-1], np.float32) / 255 * black
    flat = painted(base * (1 - cover[:, :, None]) + art * cover[:, :, None], shade, glint)
    original = photo.astype(np.float32) / 255
    vehicle = original * (1 - paint[:, :, None]) + np.clip(flat, 0, 1) * paint[:, :, None]
    # The outline is pulled in a touch, so no rim of the old background shows on white.
    edge = cv2.GaussianBlur(cv2.erode(alpha, np.ones((3, 3), np.uint8)), (3, 3), 0)
    matrix = place(v, alpha)
    # Shrunk with its alpha, so edges stay clean.
    shrink = 0.6 / matrix[0, 0] if matrix[0, 0] < 1 else 0
    layers = np.dstack([vehicle * edge[:, :, None], edge]).astype(np.float32)
    if shrink > 0.5:
        layers = cv2.GaussianBlur(layers, (0, 0), shrink * 0.6)
    placed = cv2.warpAffine(layers, matrix, SIZE, flags=cv2.INTER_CUBIC)
    a = np.clip(placed[:, :, 3:], 0, 1)
    out = placed[:, :, :3] + floor(v, matrix)[:, :, None] * (1 - a)
    return Image.fromarray((np.clip(out, 0, 1) * 255 + 0.5).astype(np.uint8)[:, :, ::-1])


OUT.mkdir(parents=True, exist_ok=True)
sheets = Path(sys.argv[1]) if len(sys.argv) > 1 else None
for name, vehicle in VEHICLES.items():
    if len(sys.argv) > 2 and name not in sys.argv[2:]:
        continue
    parts = prepare(name, vehicle)
    board = Image.new("RGB", (2 * 1600, 2 * 1200), "white")
    for i, colours in enumerate(vehicle["versions"]):
        image = render(vehicle, parts, colours, "doors" not in vehicle)
        image.save(OUT / f"{vehicle['code']}_{colours}_full.webp", quality=88, method=6)
        board.paste(image, ((i % 2) * 1600, (i // 2) * 1200))
        if "doors" in vehicle:
            render(vehicle, parts, colours).save(OUT / f"{vehicle['code']}_{colours}_doors_full.webp", quality=88, method=6)
    if sheets:
        board.resize((1600, 1200), Image.LANCZOS).save(sheets / f"{name}.png")
        board.save(sheets / f"{name}-full.png")
    print(name, "done")
