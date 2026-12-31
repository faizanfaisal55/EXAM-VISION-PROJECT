"""Synthetic handwritten-digit generation for ExamVision roll-number OCR.

Classical-CV training data, generated programmatically (no external dataset
or ML API): digits are rendered from (a) handwriting-style stroke templates
with per-point jitter, varying thickness/slant/scale, and (b) several system
fonts with augmentation. The same renderer builds the k-NN prototypes that
are embedded in vision.py / web/vision-web.js and the held-out validation
sheets in tests/ocr_validation.py.
"""
import math, os
import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont

FONT_DIRS = ["/usr/share/fonts/truetype/dejavu", "/usr/share/fonts/truetype/liberation",
             "/usr/share/fonts/truetype/noto"]
TRAIN_FONTS = ["DejaVuSans.ttf", "DejaVuSans-Bold.ttf", "DejaVuSerif.ttf",
               "LiberationSans-Regular.ttf", "LiberationSans-Bold.ttf",
               "LiberationSerif-Regular.ttf", "LiberationMono-Regular.ttf",
               "NotoSans-Regular.ttf", "NotoSans-Bold.ttf"]
# Held out of prototype training; used only for honest validation.
HOLDOUT_FONTS = ["LiberationSans-Italic.ttf", "LiberationSerif-Italic.ttf",
                 "LiberationMono-Italic.ttf", "DejaVuSansMono.ttf",
                 "NotoSerif-Regular.ttf", "NotoSans-Italic.ttf"]


def _arc(cx, cy, rx, ry, a0, a1, n=24):
    return [(cx + rx * math.cos(math.radians(a)), cy + ry * math.sin(math.radians(a)))
            for a in np.linspace(a0, a1, n)]


def _line(*pts):
    out = []
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
        out += [(float(x), float(y)) for x, y in
                zip(np.linspace(x0, x1, 14), np.linspace(y0, y1, 14))]
    return out


def stroke_variants(digit):
    """Handwriting-style stroke paths per digit, unit box (x right, y down)."""
    d = str(digit)
    if d == "0":
        return [[_arc(.5, .5, .34, .46, -90, 270)],
                [_arc(.5, .5, .27, .47, -80, 280)],
                [_arc(.52, .5, .36, .44, -100, 260)]]
    if d == "1":
        return [[_line((.32, .28), (.55, .06), (.55, .94))],
                [_line((.5, .05), (.5, .95))],
                [_line((.3, .3), (.52, .08), (.52, .93)), _line((.3, .93), (.74, .93))],
                [_line((.38, .22), (.58, .05), (.5, .95))]]
    if d == "2":
        return [[_arc(.5, .3, .32, .26, 180, 395) + _line((.78, .42), (.22, .9), (.82, .9))],
                [_arc(.48, .3, .3, .27, 190, 380) + _line((.72, .45), (.3, .82))
                 + _arc(.5, .82, .3, .12, 180, 360) + _line((.8, .82), (.82, .92))],
                [_line((.25, .25), (.45, .07), (.72, .12), (.8, .35), (.25, .9), (.82, .9))]]
    if d == "3":
        return [[_arc(.48, .27, .3, .23, 160, 430) + _arc(.48, .7, .33, .26, -70, 200)],
                [_line((.22, .1), (.72, .08), (.45, .42)) + _arc(.5, .68, .32, .27, -80, 190)],
                [_arc(.5, .26, .28, .22, 180, 420) + _arc(.5, .69, .3, .27, -60, 210)]]
    if d == "4":
        return [[_line((.62, .95), (.62, .05), (.15, .68), (.88, .68))],
                [_line((.6, .05), (.18, .66), (.88, .66)), _line((.6, .05), (.6, .95))],
                [_line((.66, .95), (.66, .18), (.2, .7), (.9, .7)), _line((.66, .18), (.66, .7))]]
    if d == "5":
        return [[_line((.78, .08), (.3, .08), (.28, .42)) + _arc(.5, .66, .31, .28, -110, 190)],
                [_line((.8, .1), (.32, .1), (.3, .4), (.55, .38)) + _arc(.52, .67, .3, .27, -90, 180)],
                [_line((.75, .07), (.28, .1), (.26, .45)) + _arc(.48, .68, .33, .26, -120, 200)]]
    if d == "6":
        return [[_arc(.55, .42, .3, .4, -60, 160) + _arc(.5, .7, .32, .27, 180, 540)],
                [_line((.72, .1), (.4, .3), (.24, .62)) + _arc(.5, .7, .3, .26, 190, 530)],
                [_arc(.58, .4, .26, .38, -50, 170) + _arc(.5, .71, .29, .25, 170, 550)]]
    if d == "7":
        return [[_line((.18, .08), (.84, .08), (.42, .95))],
                [_line((.2, .1), (.82, .1), (.5, .95)), _line((.38, .52), (.68, .52))],
                [_line((.16, .12), (.8, .06)) + _arc(.62, .5, .24, .45, -70, 95)]]
    if d == "8":
        return [[_arc(.5, .27, .27, .23, -90, 270), _arc(.5, .71, .33, .26, -90, 270)],
                [_arc(.5, .28, .24, .22, -80, 280), _arc(.5, .7, .3, .27, -100, 260)],
                [_line((.68, .12), (.35, .3), (.68, .52), (.32, .78), (.62, .93))
                 + _arc(.5, .5, .34, .45, 60, 300)]]
    if d == "9":
        return [[_arc(.5, .3, .32, .27, -90, 270) + _arc(.45, .58, .3, .4, -20, 130)],
                [_arc(.5, .3, .3, .26, -80, 280), _line((.8, .3), (.55, .95))],
                [_arc(.5, .31, .28, .25, -100, 260) + _line((.78, .35), (.42, .9))]]
    raise ValueError(digit)


def render_stroke_digit(digit, rng, size=72, variant=None, jitter=0.02):
    """Render one handwritten-style digit (white bg, black ink) as uint8."""
    variants = stroke_variants(digit)
    paths = variants[rng.integers(len(variants))] if variant is None else variants[variant % len(variants)]
    img = np.full((size, size), 255, np.uint8)
    thickness = int(rng.integers(3, 7))
    slant = rng.uniform(-0.16, 0.16)
    scale = rng.uniform(0.82, 1.0)
    ox, oy = rng.uniform(-0.03, 0.03), rng.uniform(-0.03, 0.03)
    ink = int(rng.integers(0, 90))
    for path in paths:
        pts = []
        for x, y in path:
            x = 0.5 + (x - 0.5) * scale + slant * (0.5 - y) + ox + rng.normal(0, jitter)
            y = 0.5 + (y - 0.5) * scale + oy + rng.normal(0, jitter)
            pts.append([x * size, y * size])
        cv2.polylines(img, [np.array(pts, np.int32)], False, ink, thickness, cv2.LINE_AA)
    return img


def _font_path(name):
    for d in FONT_DIRS:
        p = os.path.join(d, name)
        if os.path.exists(p):
            return p
    return None


def render_font_digit(digit, rng, size=72, fonts=TRAIN_FONTS):
    """Render one printed-font digit with augmentation (uint8, white bg)."""
    paths = [p for p in (_font_path(f) for f in fonts) if p]
    if not paths:
        return render_stroke_digit(digit, rng, size)
    path = paths[rng.integers(len(paths))]
    font = ImageFont.truetype(path, int(size * rng.uniform(0.72, 0.92)))
    im = Image.new("L", (size, size), 255)
    d = ImageDraw.Draw(im)
    bbox = d.textbbox((0, 0), str(digit), font=font)
    x = (size - (bbox[2] - bbox[0])) / 2 - bbox[0] + rng.uniform(-3, 3)
    y = (size - (bbox[3] - bbox[1])) / 2 - bbox[1] + rng.uniform(-3, 3)
    d.text((x, y), str(digit), font=font, fill=int(rng.integers(0, 90)))
    img = np.asarray(im)
    angle = rng.uniform(-11, 11)
    shear = rng.uniform(-0.14, 0.14)
    M = np.float32([[1, shear, -shear * size / 2], [0, 1, 0]])
    img = cv2.warpAffine(img, M, (size, size), borderValue=255)
    M = cv2.getRotationMatrix2D((size / 2, size / 2), angle, rng.uniform(0.9, 1.05))
    img = cv2.warpAffine(img, M, (size, size), borderValue=255)
    roll = rng.random()
    if roll < 0.3:
        img = cv2.dilate(255 - img, np.ones((2, 2), np.uint8)); img = 255 - img
    elif roll < 0.5:
        img = cv2.erode(255 - img, np.ones((2, 2), np.uint8)); img = 255 - img
    if rng.random() < 0.4:
        img = cv2.GaussianBlur(img, (3, 3), 0)
    return img


def render_digit(digit, rng, size=72, holdout=False):
    """Mixed stroke/font digit; holdout uses unseen fonts + stronger jitter."""
    if rng.random() < 0.55:
        return render_stroke_digit(digit, rng, size, jitter=0.032 if holdout else 0.02)
    return render_font_digit(digit, rng, size, HOLDOUT_FONTS if holdout else TRAIN_FONTS)
