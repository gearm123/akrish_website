"""
Draws the demo kit images, offline:  python scripts/demo-kits/render.py
Needs: pip install numpy opencv-python-headless pillow

One photo of a tan Maverick X3 (see TEMP_IMAGES.md), put on white, with two original
designs warped onto its body panels. Files are named <designCode>_<colour>_<full|partial>.webp,
as scripts/import-kits.mjs expects, and all share one size, angle and position.

cutout.png is the vehicle's outline, made once with rembg (model birefnet-general).
Coordinates below are measured on the photo scaled to 1400 pixels wide.
"""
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
fabric = np.maximum.reduce([
    area([(1012, 420), (1150, 336), (1162, 356), (1155, 450), (1040, 492), (1012, 468)]),  # door bag
    area([(572, 318), (712, 308), (712, 372), (610, 378), (570, 362)]),  # far door
])
wheels = np.maximum(oval((828, 833), (150, 230)), oval((1205, 512), (65, 113)))
paint = tan * body * (1 - fabric) * (1 - wheels) * alpha
paint = cv2.GaussianBlur(paint, (3, 3), 0)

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


def sheet(width, height):
    """A transparent drawing in panel units (0..1), at twice the resolution of the photo."""
    image = Image.new("RGBA", (width, height), (0, 0, 0, 0))
    draw = ImageDraw.Draw(image)
    poly = lambda points, colour: draw.polygon([(u * width, v * height) for u, v in points], fill=colour + (255,))

    def word(text, u, v, size, colour, slant=0.22):
        font = ImageFont.truetype(FONT, int(size * height)) if FONT else ImageFont.load_default(int(size * height))
        box = font.getbbox(text)
        layer = Image.new("RGBA", (box[2] + int(height * 0.2), box[3] + 4), (0, 0, 0, 0))
        ImageDraw.Draw(layer).text((int(height * 0.05), 0), text, font=font, fill=colour + (255,))
        layer = layer.transform(layer.size, Image.AFFINE, (1, slant, -slant * layer.height * 0.6, 0, 1, 0), Image.BICUBIC)
        fit = min(1, width * 0.92 / layer.width)
        layer = layer.resize((int(layer.width * fit), int(layer.height * fit)), Image.LANCZOS)
        image.alpha_composite(layer, (int(u * width - layer.width / 2), int(v * height - layer.height / 2)))

    return image, draw, poly, word


def blade(panel, art, accent, trim):
    """Hard slashes that rise from the front toward the back."""
    poly, word = art[2], art[3]
    if panel == "fender":
        # The bands stay under the lettering.
        poly([(0, 1), (0, .94), (1, .24), (1, .52), (.34, 1)], accent)
        poly([(.34, 1), (1, .52), (1, .57), (.41, 1)], trim)
        poly([(.50, 1), (1, .63), (1, .76), (.68, 1)], accent)
        poly([(.76, 1), (1, .82), (1, .88), (.84, 1)], trim)
        word("AKRISH", .69, .27, .085, trim)
    elif panel == "quarter":
        poly([(0, 1), (0, .66), (1, 0), (1, .34), (.3, 1)], accent)
        poly([(0, .56), (.85, 0), (.95, 0), (0, .63)], trim)
    elif panel == "hood":
        poly([(.08, 0), (.34, 0), (.56, 1), (.40, 1)], accent)
        poly([(.42, 0), (.50, 0), (.68, 1), (.62, 1)], trim)
    elif panel == "nose":
        poly([(0, .62), (1, .10), (1, .34), (0, .90)], accent)
        poly([(0, .94), (1, .39), (1, .45), (0, 1)], trim)
    elif panel == "rail":
        poly([(0, 0), (.20, 0), (.10, 1), (0, 1)], accent)
        word("AKRISH", .57, .52, .74, trim)


def canyon(panel, art, accent, trim):
    """Layered ridge lines with a dotted fade above them."""
    draw, poly, word = art[1], art[2], art[3]
    width, height = art[0].size

    def ridge(line, colour):
        poly(line + [(1, 1), (0, 1)], colour)

    def dots(line):
        step = max(14, width // 26)
        for row, y in enumerate(range(0, height, step)):
            for x in range((row % 2) * step // 2, width, step):
                top = np.interp(x / width, *zip(*line)) * height
                radius = step * 0.34 * max(0, 1 - (top - y) / (height * 0.3))
                if y < top and radius > 1.5:
                    draw.ellipse([x - radius, y - radius, x + radius, y + radius], fill=accent + (255,))

    if panel in ("fender", "quarter", "nose"):
        high = [(0, .66), (.14, .54), (.24, .62), (.42, .40), (.52, .52), (.68, .34), (.80, .46), (1, .24)]
        low = [(0, .86), (.18, .72), (.30, .82), (.50, .62), (.62, .76), (.78, .60), (.90, .68), (1, .52)]
        dots(high)
        ridge(high, accent)
        ridge([(u, v + .08) for u, v in high], trim)
        ridge(low, accent)
        if panel == "fender":
            word("AKRISH", .63, .22, .08, accent)
    elif panel == "hood":
        ridge([(0, .80), (.22, .42), (.40, .66), (.64, .22), (.80, .52), (1, .34)], accent)
        ridge([(0, .96), (.24, .66), (.44, .86), (.66, .48), (.82, .74), (1, .60)], trim)
    elif panel == "rail":
        ridge([(0, .7), (.08, .3), (.13, .6), (.2, 0), (.24, 1)], accent)
        word("AKRISH", .60, .52, .74, accent if sum(accent) > 0 else trim)


def artwork(design, accent, trim):
    """All panels' drawings, each warped into its own plane and cut to its outline."""
    colour = np.zeros((H, W, 3), np.float32)
    cover = np.zeros((H, W), np.float32)
    for name, (outline, quad) in PANELS.items():
        q = np.array(quad, np.float32) * S
        width = int((np.linalg.norm(q[1] - q[0]) + np.linalg.norm(q[2] - q[3])) / 2) * 2
        height = int((np.linalg.norm(q[3] - q[0]) + np.linalg.norm(q[2] - q[1])) / 2) * 2
        art = sheet(width, height)
        design(name, art, accent, trim)
        flat = np.array(art[0], np.float32) / 255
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
box = (int((CENTER[0] - SPAN / 2) * S), int((CENTER[1] - SPAN * 3 / 8) * S), int(SPAN * S), int(SPAN * 3 / 4 * S))


def save(body_colour, name):
    vehicle = photo.astype(np.float32) / 255
    vehicle = vehicle * (1 - paint[:, :, None]) + np.clip(body_colour, 0, 1) * paint[:, :, None]
    canvas = vehicle * alpha[:, :, None] + ground[:, :, None] * (1 - alpha[:, :, None])
    x, y, w, h = box
    pad = max(0, -x, -y, x + w - W, y + h - H)
    canvas = cv2.copyMakeBorder(canvas, pad, pad, pad, pad, cv2.BORDER_CONSTANT, value=(1, 1, 1))
    crop = canvas[y + pad:y + pad + h, x + pad:x + pad + w]
    out = cv2.resize(crop, SIZE, interpolation=cv2.INTER_AREA)
    Image.fromarray((np.clip(out, 0, 1) * 255 + 0.5).astype(np.uint8)[:, :, ::-1]).save(OUT / f"{name}.webp", quality=88, method=6)


ACCENTS = {"red": "#d7261e", "blue": "#1e6fd9", "green": "#4cbb2f", "orange": "#f5701b"}
# design code -> (drawing, body colour under a full set, trim on a full set, trim on a partial set)
DESIGNS = {
    "SAMPLE-001": (blade, "#18191c", "#f2f2f2", "#17181a"),
    "SAMPLE-002": (canyon, "#e9e9e6", "#1b1c1f", "#17181a"),
}

OUT.mkdir(parents=True, exist_ok=True)
for code, (design, base, full_trim, partial_trim) in DESIGNS.items():
    for colour_id, accent in ACCENTS.items():
        for coverage in ("full", "partial"):
            art, cover = artwork(design, rgb(accent), rgb(full_trim if coverage == "full" else partial_trim))
            # A full set wraps every painted part; a partial one leaves the vehicle's own paint around the artwork.
            if coverage == "full":
                under = np.array(rgb(base)[::-1], np.float32) / 255
                flat = under * (1 - cover[:, :, None]) + art * cover[:, :, None]
                result = painted(flat)
            else:
                original = photo.astype(np.float32) / 255
                result = original * (1 - cover[:, :, None]) + painted(art) * cover[:, :, None]
            save(result, f"{code}_{colour_id}_{coverage}")
    print(code, "done")
