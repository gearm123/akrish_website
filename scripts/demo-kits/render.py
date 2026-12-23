"""
Draws the demo kit images, offline:  python scripts/demo-kits/render.py [contact-sheet-folder]
Needs: pip install numpy opencv-python-headless pillow

One photo of a tan Maverick X3 (see TEMP_IMAGES.md), put on white, with two original
designs, eight versions each, warped onto its body panels. A version has its own body colour,
accent and placement. The fabric is made black, and springs, arms, wheels and cage can be
tinted. Files are named <designCode>_<body>-<accent>_<full|partial>.webp, and all share one
size, angle and position.

cutout.png is the vehicle's outline, made once with rembg (model birefnet-general).
Coordinates below are measured on the photo scaled to 1400 pixels wide.
"""
import sys
import urllib.request
from pathlib import Path

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[2]
SOURCE = ROOT / "media-source" / "demo" / "maverick-x3.jpg"
SOURCE_URL = "https://upload.wikimedia.org/wikipedia/commons/5/50/Can-Am_Maverick_X3_Turbo_Talos_T2S.jpg"
OUT = ROOT / "public" / "images" / "demo"
SIZE = (1600, 1200)

if not SOURCE.exists():
    SOURCE.parent.mkdir(parents=True, exist_ok=True)
    request = urllib.request.Request(SOURCE_URL, headers={"User-Agent": "demo-images/1.0"})
    SOURCE.write_bytes(urllib.request.urlopen(request, timeout=120).read())

photo = cv2.imread(str(SOURCE))
H, W = photo.shape[:2]
S = W / 1400


def pts(points):
    return (np.array(points, np.float32) * S).astype(np.int32)


def area(*polygons):
    mask = np.zeros((H, W), np.uint8)
    for polygon in polygons:
        cv2.fillPoly(mask, [pts(polygon)], 255, cv2.LINE_AA)
    return mask.astype(np.float32) / 255


def oval(center, axes):
    mask = np.zeros((H, W), np.uint8)
    cv2.ellipse(mask, tuple(int(v * S) for v in center), tuple(int(v * S) for v in axes), 0, 0, 360, 255, -1)
    return mask.astype(np.float32) / 255


# ---- Clean the photo: the maker's lettering and stickers come off. ----
def erase(image, polygon, bright):
    """Paints over light lettering inside `polygon`."""
    inside = area(polygon) > 0.5
    value = cv2.cvtColor(image, cv2.COLOR_BGR2HSV)[:, :, 2]
    mask = (inside & (value > bright)).astype(np.uint8) * 255
    mask = cv2.dilate(mask, np.ones((9, 9), np.uint8))
    return cv2.inpaint(image, mask, 7, cv2.INPAINT_TELEA)


photo = erase(photo, [(803, 383), (896, 342), (918, 340), (915, 357), (812, 397)], 212)  # lettering on the rail
photo = cv2.inpaint(photo, (area([(453, 431), (512, 420), (536, 428), (500, 449), (455, 443)]) > 0).astype(np.uint8), 9, cv2.INPAINT_TELEA)  # code sticker
photo = cv2.inpaint(photo, (area([(1206, 293), (1219, 291), (1217, 334), (1205, 335)]) > 0).astype(np.uint8), 7, cv2.INPAINT_TELEA)  # label

# ---- The outline, without a bystander's head above the roof. ----
alpha = cv2.imread(str(Path(__file__).with_name("cutout.png")), cv2.IMREAD_GRAYSCALE).astype(np.float32) / 255
alpha *= 1 - area([(898, 80), (952, 80), (952, 103), (930, 105), (898, 108)])

# ---- What is painted: tan, inside the body, and not the fabric. ----
hsv = cv2.cvtColor(photo, cv2.COLOR_BGR2HSV).astype(np.float32)
hue, sat, val = hsv[:, :, 0], hsv[:, :, 1], hsv[:, :, 2]
ramp = lambda x, a, b: np.clip((x - a) / (b - a), 0, 1)
tone = ramp(val, 62, 95) * ramp(hue, 7, 11) * (1 - ramp(hue, 28, 34))
tan = ramp(sat, 24, 40) * tone
# The rear quarter faces the sun and is paler than the rest.
quarter = area([(1143, 300), (1200, 245), (1272, 238), (1270, 320), (1200, 420), (1146, 455)])
tan = np.maximum(tan, ramp(sat, 6, 16) * ramp(val, 80, 110) * quarter)
tan = cv2.morphologyEx(tan, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8))

body = area([(270, 600), (285, 420), (350, 330), (480, 270), (560, 300), (600, 380), (760, 395), (950, 305), (1000, 330),
             (1025, 355), (1130, 300), (1190, 248), (1270, 240), (1268, 320), (1200, 420), (1150, 500), (1040, 500),
             (1000, 640), (940, 700), (700, 720), (560, 690), (505, 800), (380, 800), (290, 700)])

# ---- Fabric: the roof canvas, its netting and the door bags, all made neutral black. ----
DOOR_BAG = area([(1012, 420), (1150, 338), (1160, 366), (1153, 452), (1130, 472), (1036, 493), (1019, 464)])
FAR_BAG = area([(572, 316), (704, 307), (712, 368), (610, 380), (574, 364)])
canvas_like = ramp(sat, 16, 32) * ramp(hue, 6, 10) * (1 - ramp(hue, 30, 36)) * ramp(val, 30, 55)
ROOF = area([(578, 172), (600, 150), (668, 134), (720, 118), (830, 104), (960, 101), (1060, 114), (1148, 121), (1192, 133),
             (1218, 168), (1252, 212), (1252, 250), (1165, 252), (1150, 262), (1100, 262), (960, 300), (850, 272), (700, 262), (600, 215)])
FAR_STRAP = area([(578, 172), (625, 165), (622, 250), (590, 262), (570, 230)])
roof = cv2.morphologyEx(np.maximum(ROOF, FAR_STRAP) * canvas_like, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8))
fabric = np.maximum.reduce([DOOR_BAG, FAR_BAG * ramp(sat, 16, 32), roof])

wheels = np.maximum(oval((828, 833), (150, 230)), oval((1205, 512), (65, 113)))
paint = tan * body * (1 - np.maximum(DOOR_BAG, FAR_BAG)) * (1 - roof) * (1 - wheels) * alpha
paint = cv2.GaussianBlur(paint, (3, 3), 0)

# ---- Parts that may be tinted for illustration: they are not part of a kit. ----
def lines(strands, width):
    mask = np.zeros((H, W), np.uint8)
    for strand in strands:
        cv2.polylines(mask, [pts(strand)], False, 255, int(width * S), cv2.LINE_AA)
    return mask.astype(np.float32) / 255


FRONT_TYRE = area([(757, 634), (728, 670), (712, 715), (696, 744), (682, 795), (720, 900), (900, 900), (900, 600)])
SPRING = lines([[(679, 563), (696, 557)], [(668, 592), (685, 584), (705, 576)], [(662, 626), (668, 616), (690, 606), (711, 596)],
                [(668, 647), (675, 637), (697, 626), (719, 615)], [(675, 668), (682, 657), (706, 645), (727, 635)],
                [(683, 688), (690, 678), (712, 666), (734, 654)], [(694, 703), (710, 691), (727, 683)]], 6.5)
ARMS = area([(586, 630), (617, 636), (662, 664), (703, 710), (698, 723), (674, 711), (634, 686), (598, 653)],
            [(569, 669), (592, 673), (702, 726), (697, 743), (634, 718), (568, 688)],
            [(604, 708), (618, 709), (694, 748), (690, 762), (604, 721)],
            [(551, 747), (688, 778), (678, 813), (536, 782)])
SUSPENSION = np.maximum(SPRING, ARMS) * (1 - FRONT_TYRE) * (1 - paint)
RIMS = area([(839, 892), (846, 838), (862, 786), (877, 753), (895, 731), (917, 720), (934, 728), (945, 757), (948, 795),
             (944, 838), (935, 874), (919, 913), (899, 942), (880, 960), (864, 960), (848, 935), (840, 915)],
            [(1229, 532), (1230, 505), (1237, 471), (1246, 456), (1255, 461), (1259, 490), (1253, 535), (1240, 573), (1231, 577), (1228, 560)])
CAGE = area(
    [(1002, 177), (1031, 172), (1051, 180), (986, 315), (960, 308)],  # front pillar
    [(1036, 176), (1078, 142), (1132, 133), (1146, 143), (1118, 157), (1070, 165), (1048, 188)],  # top rail
    [(1134, 136), (1184, 137), (1184, 162), (1168, 193), (1150, 180), (1136, 150)],  # corner plate
    [(1140, 170), (1160, 170), (1160, 232), (1141, 232)],  # rear pillar
    [(578, 174), (604, 184), (531, 293), (506, 283)],  # far pillar
) * (1 - roof) * alpha
CAGE = np.maximum(CAGE, lines([[(1185, 146), (1212, 167), (1246, 204)]], 9) * (1 - roof))

light = cv2.cvtColor(photo, cv2.COLOR_BGR2GRAY).astype(np.float32) / 255
reference = float(np.median(light[paint > 0.9]))


def painted(colour):
    """A flat colour (an image or one value) under the photo's own light: shadows, highlights and gaps stay."""
    shade = (light / reference)[:, :, None]
    lit = colour * np.minimum(shade, 1.0) ** 1.05
    gloss = np.clip(shade - 1.0, 0, None)
    # Highlights go toward white; a little sheen keeps black panels readable.
    lit = lit + (1 - lit) * gloss * 0.75
    return lit + (1 - lit) * (np.clip(shade - 0.55, 0, 0.6) * 0.09)


# ---- Panels: the outline, and the four corners of the flat plane the artwork lies in. ----
GRILLES = area(
    [(304, 512), (356, 543), (402, 547), (446, 538), (436, 563), (405, 640), (331, 621), (304, 588)],
    [(414, 688), (443, 655), (477, 649), (502, 672), (485, 728), (427, 724)],
    [(277, 601), (306, 634), (310, 676), (285, 638)],
)
SHACKLES = np.maximum(oval((321, 684), (24, 32)), oval((384, 700), (24, 32)))
BADGE = oval((456, 455), (22, 14))
PANELS = {
    "fender": ([(770, 420), (847, 398), (930, 375), (943, 369), (1005, 354), (1026, 381), (1020, 400), (1022, 408), (991, 436),
                (1013, 480), (1001, 508), (989, 571), (980, 621), (968, 642), (955, 642), (930, 630), (897, 600), (886, 550),
                (876, 517), (863, 488), (849, 463), (841, 446), (806, 438), (776, 444)],
               [(792, 392), (1032, 338), (1010, 655), (862, 668)]),
    "quarter": ([(1150, 307), (1168, 303), (1200, 250), (1263, 243), (1266, 269), (1262, 309), (1206, 348), (1187, 398),
                 (1150, 448), (1143, 407), (1158, 357), (1156, 336), (1143, 334)],
                [(1143, 300), (1270, 232), (1262, 330), (1142, 448)]),
    "hood": ([(430, 432), (490, 414), (548, 410), (603, 427), (608, 450), (567, 476), (505, 497), (447, 481), (426, 455)],
             [(470, 398), (622, 432), (520, 512), (392, 462)]),
    "nose": ([(302, 484), (443, 517), (464, 519), (500, 505), (527, 526), (506, 563), (494, 588), (552, 580), (620, 576),
              (577, 605), (575, 638), (562, 713), (527, 730), (500, 766), (477, 790), (402, 790), (352, 772), (302, 705),
              (271, 597), (298, 526)],
             [(296, 488), (548, 520), (520, 800), (292, 726)]),
    "rail": ([(752, 401), (946, 313), (961, 315), (926, 346), (771, 419), (749, 415)],
             [(765, 388), (948, 309), (953, 340), (773, 420)]),
}

FONT = next((f for f in ["C:/Windows/Fonts/ariblk.ttf", "/System/Library/Fonts/Supplemental/Arial Black.ttf"] if Path(f).exists()), None)


def rgb(hex_colour):
    return tuple(int(hex_colour[i:i + 2], 16) for i in (1, 3, 5))


def lum(colour):
    return (0.299 * colour[0] + 0.587 * colour[1] + 0.114 * colour[2]) / 255


TAN = (190, 166, 126)
INK, CHALK = (20, 20, 22), (244, 244, 242)


def sheet(width, height):
    """A transparent drawing in panel units (0..1), at twice the resolution of the photo."""
    image = Image.new("RGBA", (width, height), (0, 0, 0, 0))
    return image, ImageDraw.Draw(image)


def word(image, text, u, v, size, fit_width, under, where):
    """Lettering, black or white by what lies under it. Refuses to sit across a shape's edge."""
    width, height = image.size
    font = ImageFont.truetype(FONT, int(size * height)) if FONT else ImageFont.load_default(int(size * height))
    box = font.getbbox(text)
    layer = Image.new("RGBA", (box[2] + int(height * 0.2), box[3] + 4), (0, 0, 0, 0))
    ImageDraw.Draw(layer).text((int(height * 0.05), 0), text, font=font, fill=(255, 255, 255, 255))
    layer = layer.transform(layer.size, Image.AFFINE, (1, 0.22, -0.22 * layer.height * 0.6, 0, 1, 0), Image.BICUBIC)
    fit = min(1, width * fit_width / layer.width)
    layer = layer.resize((int(layer.width * fit), int(layer.height * fit)), Image.LANCZOS)
    left, top = int(u * width - layer.width / 2), int(v * height - layer.height / 2)
    ink = layer.getbbox()
    behind = image.crop((left + ink[0], top + ink[1], left + ink[2], top + ink[3]))
    found = behind.getcolors(behind.width * behind.height)
    main = max(found)
    if main[0] < behind.width * behind.height * 0.995:
        raise SystemExit(f"{where}: a shape runs under the lettering")
    background = main[1][:3] if main[1][3] else under
    tint = Image.new("RGBA", layer.size, (CHALK if lum(background) < 0.5 else INK) + (0,))
    tint.putalpha(layer.getchannel("A"))
    image.alpha_composite(tint, (left, top))


# ---- Eight placements. "a" is the accent, "t" a thin second line; panel units, u toward the back. ----
# The lettering's place, the top right of the fender and the right of the rail, is left clear.
def box(u0, v0, u1, v1):
    return [(u0, v0), (u1, v0), (u1, v1), (u0, v1)]


FULL = box(0, 0, 1, 1)
PLACEMENTS = {
    "slash": {
        "fender": [("a", [(0, 1), (0, .92), (1, .46), (1, .74), (.34, 1)]), ("a", [(.55, 1), (1, .80), (1, .91), (.72, 1)])],
        "quarter": [("a", [(0, 1), (0, .66), (1, 0), (1, .40), (.3, 1)]), ("t", [(0, .50), (.75, 0), (.90, 0), (0, .60)])],
        "hood": [("a", [(.08, 0), (.36, 0), (.60, 1), (.40, 1)]), ("t", [(.46, 0), (.54, 0), (.76, 1), (.68, 1)])],
        "nose": [("a", [(0, .62), (1, .08), (1, .36), (0, .92)])],
        "rail": [("a", [(0, 0), (.22, 0), (.12, 1), (0, 1)])],
    },
    "front": {
        "nose": [("a", FULL)],
        "hood": [("a", FULL)],
        "fender": [("a", [(0, .46), (.20, .46), (.55, 1), (0, 1)]), ("t", [(.26, .46), (.32, .46), (.68, 1), (.61, 1)])],
        "quarter": [("t", [(0, .86), (1, .42), (1, .52), (0, .96)])],
    },
    "rear": {
        "quarter": [("a", FULL)],
        "fender": [("a", [(1, .46), (1, 1), (.26, 1), (.66, .66)]), ("t", [(1, .41), (1, .46), (.66, .66), (.26, 1), (.18, 1), (.62, .62)])],
        "rail": [("a", FULL)],
        "nose": [("t", box(0, .80, 1, .88))],
    },
    "low": {
        "fender": [("a", [(0, .76), (1, .56), (1, 1), (0, 1)]), ("t", [(0, .68), (1, .48), (1, .52), (0, .72)])],
        "nose": [("a", box(0, .58, 1, 1)), ("t", box(0, .48, 1, .52))],
        "quarter": [("a", [(0, .62), (1, .36), (1, 1), (0, 1)])],
    },
    "high": {
        "hood": [("a", FULL)],
        "rail": [("a", FULL)],
        "quarter": [("a", [(0, 0), (1, 0), (1, .30), (0, .62)])],
        "nose": [("a", box(0, 0, 1, .30))],
        "fender": [("a", [(0, .48), (1, .44), (1, .54), (0, .62)])],
    },
    "twin": {
        "hood": [("a", [(.24, 0), (.40, 0), (.50, 1), (.34, 1)]), ("a", [(.56, 0), (.72, 0), (.82, 1), (.66, 1)])],
        "nose": [("a", box(.20, 0, .34, 1)), ("a", box(.46, 0, .60, 1))],
        "fender": [("a", [(.34, .46), (.52, .46), (.34, 1), (.16, 1)]), ("a", [(.66, .46), (.84, .46), (.66, 1), (.48, 1)])],
        "quarter": [("a", [(.24, 0), (.44, 0), (.24, 1), (.04, 1)]), ("a", [(.64, 0), (.84, 0), (.64, 1), (.44, 1)])],
    },
    "block": {
        "fender": [("a", [(.26, .46), (1, .46), (1, 1), (.52, 1)]), ("t", [(.14, .46), (.21, .46), (.47, 1), (.40, 1)])],
        "nose": [("a", [(0, 0), (.60, 0), (0, .80)])],
        "quarter": [("a", [(0, 1), (1, .35), (1, 1)])],
        "rail": [("a", [(0, 0), (.22, 0), (.12, 1), (0, 1)])],
        "hood": [("t", box(0, .60, 1, .76))],
    },
    "arrow": {
        "fender": [("a", [(0, .46), (.22, .46), (.52, .73), (.22, 1), (0, 1), (.30, .73)]),
                   ("a", [(.40, .46), (.62, .46), (.92, .73), (.62, 1), (.40, 1), (.70, .73)])],
        "nose": [("a", [(0, .10), (.30, .10), (.90, .50), (.30, .90), (0, .90), (.60, .50)])],
        "quarter": [("a", [(0, 0), (.45, 0), (1, .5), (.45, 1), (0, 1), (.55, .5)])],
        "hood": [("a", [(0, .30), (.50, .75), (1, .30), (1, .70), (.50, 1), (0, .70)])],
    },
}


def ridged(points, step=0.16, depth=0.035):
    """Breaks each edge that lies inside the panel into a ridge line."""
    out = []
    for (u0, v0), (u1, v1) in zip(points, points[1:] + points[:1]):
        out.append((u0, v0))
        edge = (u0 == u1 and u0 in (0, 1)) or (v0 == v1 and v0 in (0, 1))
        length = float(np.hypot(u1 - u0, v1 - v0))
        count = 0 if edge else int(length / step)
        for i in range(1, count + 1):
            t = i / (count + 1)
            push = depth * (1 if i % 2 else -0.4) / length
            out.append((u0 + (u1 - u0) * t + (v1 - v0) * push, v0 + (v1 - v0) * t - (u1 - u0) * push))
    return out


# Where a band stops short of the lettering (from u, down to v), and how wide it is where not .26.
LETTERS = {"fender": (.36, .43), "rail": (.26, 1)}
BAND = {"rail": .5, "hood": .34}


def drawing(panel, size, shapes, ridge, partial, main, accent, trim, under, where):
    image, draw = sheet(*size)
    width, height = size
    px = lambda points: [(u * width, v * height) for u, v in points]
    outlines = [px(ridged(points) if ridge else points) for _, points in shapes]
    # A partial set has no body colour around it, so its shapes sit on a wide band of that colour.
    if partial:
        for outline in outlines:
            draw.polygon(outline, fill=main + (255,))
            draw.line(outline + outline[:1], fill=main + (255,), width=int(min(width, height) * BAND.get(panel, .26)), joint="curve")
        if panel in LETTERS:
            image.paste((0, 0, 0, 0), tuple(int(v) for v in (LETTERS[panel][0] * width, 0, width, LETTERS[panel][1] * height)))
    for (role, points), outline in zip(shapes, outlines):
        # On a partial set a whole panel would hide the body colour, so the accent crosses it instead.
        if partial and points == FULL and panel != "rail":
            outline = px([(0, .60), (1, .18), (1, .72), (0, 1)])
        draw.polygon(outline, fill=(accent if role == "a" else trim) + (255,))
    if ridge and panel in ("fender", "quarter"):
        # A dotted fade above the first shape, away from the lettering.
        points = shapes[0][1]
        cover = image.getchannel("A").load()
        step = max(14, width // 24)
        for row, y in enumerate(range(int(height * 0.46), height, step)):
            for x in range((row % 2) * step // 2, width, step):
                below = next((d for d in range(step // 2, step * 4, 4) if y + d < height and cover[x, y + d]), None)
                if below and not cover[x, y] and len(points) < 40:
                    radius = step * 0.34 * (1 - below / (step * 4))
                    if radius > 2:
                        draw.ellipse([x - radius, y - radius, x + radius, y + radius], fill=accent + (255,))
    if panel == "fender":
        word(image, "AKRISH", .69, .27, .085, .60, under, where)
    elif panel == "rail":
        word(image, "AKRISH", .58, .52, .74, .58, under, where)
    return image


def artwork(placement, ridge, partial, main, accent, trim, where):
    """All panels' drawings, each warped into its own plane and cut to its outline."""
    colour = np.zeros((H, W, 3), np.float32)
    cover = np.zeros((H, W), np.float32)
    for name, (outline, quad) in PANELS.items():
        q = np.array(quad, np.float32) * S
        width = int((np.linalg.norm(q[1] - q[0]) + np.linalg.norm(q[2] - q[3])) / 2) * 2
        height = int((np.linalg.norm(q[3] - q[0]) + np.linalg.norm(q[2] - q[1])) / 2) * 2
        image = drawing(name, (width, height), PLACEMENTS[placement].get(name, []), ridge, partial, main, accent, trim,
                        TAN if partial else main, f"{where} {name}")
        flat = np.array(image, np.float32) / 255
        flat[:, :, :3] *= flat[:, :, 3:]
        matrix = cv2.getPerspectiveTransform(np.array([(0, 0), (width, 0), (width, height), (0, height)], np.float32), q)
        warped = cv2.warpPerspective(flat, matrix, (W, H), flags=cv2.INTER_LINEAR)
        mask = area(outline)
        if name == "nose":
            mask *= (1 - GRILLES) * (1 - SHACKLES)
        if name == "hood":
            mask *= 1 - BADGE
        mask *= warped[:, :, 3]
        rgb_ = warped[:, :, :3] / np.maximum(warped[:, :, 3:], 1e-4)
        colour = colour * (1 - mask[:, :, None]) + rgb_[:, :, ::-1] * mask[:, :, None]
        cover = cover * (1 - mask) + mask
    return colour, cover


# ---- A white studio floor with a soft shadow under the tyres. ----
def floor():
    def soft(mask, blur, strength):
        return cv2.GaussianBlur(mask, (0, 0), blur * S) * strength

    under = area([(150, 790), (330, 850), (690, 960), (850, 1055), (990, 940), (1200, 630), (1262, 590), (1150, 545), (760, 640), (330, 720)])
    shade = soft(under, 34, 0.20)
    for center, axes in [((262, 822), (105, 16)), ((850, 1048), (125, 17)), ((1208, 622), (58, 10))]:
        shade = 1 - (1 - shade) * (1 - soft(oval(center, axes), 9, 0.55))
    return 1 - shade


ground = floor()
# The frame: the same crop for every image, centred on the vehicle.
CENTER, SPAN = (690, 582), 1330
frame = (int((CENTER[0] - SPAN / 2) * S), int((CENTER[1] - SPAN * 3 / 8) * S), int(SPAN * S), int(SPAN * 3 / 4 * S))


def bgr(colour):
    return np.array(colour[::-1], np.float32) / 255


def blacken(vehicle):
    """The fabric keeps its folds and weave, and loses its tan."""
    black = (light * 0.27 + 0.015)[:, :, None]
    return vehicle * (1 - fabric[:, :, None]) + black * fabric[:, :, None]


def tint(vehicle, mask, colour, gain):
    """Colours a dark part, keeping its own light, shine and depth; the mud speckle is smoothed out."""
    smooth = cv2.medianBlur((light * 255).astype(np.uint8), 7).astype(np.float32) / 255
    middle = float(np.median(smooth[mask > 0.5]))
    shade = (smooth / middle)[:, :, None]
    lit = bgr(colour) * np.clip(0.12 + 0.56 * shade, 0.08, 0.98) * gain
    shine = np.clip((smooth[:, :, None] - 0.32) * 1.2, 0, 0.8)
    lit = lit + (1 - lit) * shine
    soft = cv2.GaussianBlur(mask, (3, 3), 0)[:, :, None]
    return vehicle * (1 - soft) + np.clip(lit, 0, 1) * soft


def render(design, version, coverage):
    ridge = design["ridge"]
    colours, placement, parts = version
    body_id, accent_id = colours.split("-")
    main, accent = rgb(BODIES[body_id]), rgb(ACCENTS[accent_id])
    partial = coverage == "partial"
    trim = CHALK if lum(main) < 0.5 and lum(accent) < 0.75 else INK
    if partial:
        trim = INK if accent_id != "black" else rgb(ACCENTS["white"])
    art, cover = artwork(placement, ridge, partial, main, accent, trim, f"{design['code']} {colours} {coverage}")
    original = photo.astype(np.float32) / 255
    # A full set wraps every painted part; a partial one leaves the vehicle's own paint around the artwork.
    if partial:
        vehicle = original * (1 - cover[:, :, None]) + painted(art) * cover[:, :, None]
    else:
        flat = painted(bgr(main) * (1 - cover[:, :, None]) + art * cover[:, :, None])
        vehicle = original * (1 - paint[:, :, None]) + np.clip(flat, 0, 1) * paint[:, :, None]
    vehicle = blacken(vehicle)
    # Springs and arms take the accent, or the body colour under a black accent.
    match = accent if accent_id != "black" else main
    if "springs" in parts:
        vehicle = tint(vehicle, SUSPENSION, match, 1.0)
    if "wheels" in parts:
        vehicle = tint(vehicle, RIMS, match, 0.85)
    if "cage" in parts:
        vehicle = tint(vehicle, CAGE, match, 0.9)
    canvas = vehicle * alpha[:, :, None] + ground[:, :, None] * (1 - alpha[:, :, None])
    x, y, w, h = frame
    pad = max(0, -x, -y, x + w - W, y + h - H)
    canvas = cv2.copyMakeBorder(canvas, pad, pad, pad, pad, cv2.BORDER_CONSTANT, value=(1, 1, 1))
    crop = canvas[y + pad:y + pad + h, x + pad:x + pad + w]
    out = cv2.resize(crop, SIZE, interpolation=cv2.INTER_AREA)
    return Image.fromarray((np.clip(out, 0, 1) * 255 + 0.5).astype(np.uint8)[:, :, ::-1])


BODIES = {"black": "#1a1b1e", "white": "#ecece9", "sand": "#b89a6a", "gray": "#767b82", "blue": "#1b4e9e",
          "green": "#2b6b35", "red": "#b3211c", "orange": "#e2621a"}
ACCENTS = {"red": "#d7261e", "blue": "#1e6fd9", "green": "#58c42c", "orange": "#f5701b", "yellow": "#f4c300",
           "white": "#f2f2f0", "black": "#151517"}
SPRINGS = {"springs"}
# Listed in the order of their thumbnails (data/kits.ts has the same colours): neighbours differ in body colour.
DESIGNS = [
    {"code": "SAMPLE-001", "ridge": False, "versions": [
        ("black-red", "slash", SPRINGS), ("white-blue", "front", {"springs", "cage"}), ("black-green", "low", {"springs", "wheels"}),
        ("sand-black", "block", set()), ("gray-orange", "twin", SPRINGS), ("blue-white", "rear", SPRINGS),
        ("green-yellow", "arrow", SPRINGS), ("red-black", "high", set())]},
    {"code": "SAMPLE-002", "ridge": True, "versions": [
        ("white-blue", "low", SPRINGS), ("black-yellow", "rear", {"springs", "wheels"}), ("sand-red", "front", {"springs", "cage"}),
        ("blue-white", "arrow", set()), ("gray-orange", "high", SPRINGS), ("green-black", "slash", set()),
        ("white-red", "block", SPRINGS), ("black-green", "twin", SPRINGS)]},
]

OUT.mkdir(parents=True, exist_ok=True)
sheets = Path(sys.argv[1]) if len(sys.argv) > 1 else None
for design in DESIGNS:
    for coverage in ("full", "partial"):
        board = Image.new("RGB", (4 * 640, 2 * 480), "white")
        for i, version in enumerate(design["versions"]):
            image = render(design, version, coverage)
            image.save(OUT / f"{design['code']}_{version[0]}_{coverage}.webp", quality=88, method=6)
            board.paste(image.resize((640, 480), Image.LANCZOS), ((i % 4) * 640, (i // 4) * 480))
        if sheets:
            board.save(sheets / f"{design['code']}_{coverage}.png")
        print(design["code"], coverage, "done")
