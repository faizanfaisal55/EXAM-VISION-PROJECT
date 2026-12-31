"""Handwritten roll OCR validation on synthetic held-out sheets.

Generates answer sheets whose roll digits come from fonts/styles NOT used
for the k-NN prototypes (tools/digit_synth.HOLDOUT_FONTS + stronger stroke
jitter), applies photo-like degradations, and measures digit accuracy and
full-roll accuracy through the complete vision.evaluate pipeline.

Run:  python tests/ocr_validation.py [sheets]
Writes demo/ocr_validation_results.txt. Synthetic digits are a proxy:
real handwriting on printed sheets still needs a physical test.
"""
import sys
from pathlib import Path

import cv2
import numpy as np

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT)); sys.path.insert(0, str(ROOT / "tools"))
import vision, server                       # noqa: E402
from digit_synth import render_digit        # noqa: E402

DEGRADATIONS = ["clean", "perspective", "blur", "shadow", "noise+jpeg", "desk-photo"]


def make_sheet(roll, rng):
    im = cv2.cvtColor(np.asarray(vision.sheet(20, 4, answers=server.DEMO_ANS)),
                      cv2.COLOR_RGB2BGR)
    for i, ch in enumerate(roll):
        x, y, w, h = vision.roll_box_rect(i)
        digit = cv2.resize(render_digit(int(ch), rng, holdout=True), (w - 10, h - 10))
        patch = im[y + 5:y + h - 5, x + 5:x + w - 5]
        im[y + 5:y + h - 5, x + 5:x + w - 5] = np.minimum(
            patch, cv2.cvtColor(digit, cv2.COLOR_GRAY2BGR))
    return im


def degrade(im, kind, rng):
    if kind == "clean":
        return im
    if kind == "perspective":
        src = np.float32([[0, 0], [999, 0], [999, 1399], [0, 1399]])
        dst = np.float32([[110, 80], [985, 130], [1070, 1480], [35, 1390]])
        return cv2.warpPerspective(im, cv2.getPerspectiveTransform(src, dst),
                                   (1120, 1540), borderValue=(230, 230, 230))
    if kind == "blur":
        return cv2.GaussianBlur(im, (5, 5), 1.1)
    if kind == "shadow":
        h, w = im.shape[:2]
        grad = np.linspace(1.0, 0.55, w, dtype=np.float32)[None, :, None]
        grad = grad * np.linspace(1.0, 0.8, h, dtype=np.float32)[:, None, None]
        return np.clip(im.astype(np.float32) * grad, 0, 255).astype(np.uint8)
    if kind == "noise+jpeg":
        noisy = np.clip(im.astype(np.float32) + rng.normal(0, 9, im.shape), 0, 255)
        ok, buf = cv2.imencode(".jpg", noisy.astype(np.uint8),
                               [int(cv2.IMWRITE_JPEG_QUALITY), 55])
        return cv2.imdecode(buf, cv2.IMREAD_COLOR)
    if kind == "desk-photo":
        canvas = np.full((1650, 1250, 3), (105, 95, 85), np.uint8)
        small = cv2.resize(im, (950, 1330))
        M = cv2.getRotationMatrix2D((475, 665), float(rng.uniform(-4, 4)), 1.0)
        small = cv2.warpAffine(small, M, (950, 1330), borderValue=(105, 95, 85))
        canvas[140:1470, 150:1100] = small
        return cv2.GaussianBlur(canvas, (3, 3), 0.6)
    raise ValueError(kind)


def main(count=72):
    rng = np.random.default_rng(4242)
    stats = {k: [0, 0, 0, 0] for k in DEGRADATIONS}   # digits ok/total, rolls ok/total
    confusions = {}
    review_flags = flagged_wrong = wrong_total = 0
    confidences = []
    for i in range(count):
        roll = "".join(str(d) for d in rng.integers(0, 10, 6))
        kind = DEGRADATIONS[i % len(DEGRADATIONS)]
        im = degrade(make_sheet(roll, rng), kind, rng)
        try:
            result = vision.evaluate(im, server.DEMO_KEY)
            read = (result["roll_ocr"] or {}).get("roll", "")
            if result["roll_ocr"]:
                confidences.append(result["roll_ocr"]["confidence"])
                if result["roll_ocr"]["needs_review"]:
                    review_flags += 1
                    flagged_wrong += read != roll
        except ValueError:
            read = ""
        wrong_total += read != roll
        s = stats[kind]
        s[3] += 1; s[2] += read == roll
        for expected, got in zip(roll, read.ljust(6, "?")):
            s[1] += 1; s[0] += expected == got
            if expected != got:
                confusions[(expected, got)] = confusions.get((expected, got), 0) + 1
    lines = ["ExamVision handwritten roll OCR — synthetic held-out validation",
             f"Sheets: {count} (6-digit rolls, held-out fonts/styles, full evaluate pipeline)",
             ""]
    tot = [0, 0, 0, 0]
    for kind in DEGRADATIONS:
        s = stats[kind]; tot = [a + b for a, b in zip(tot, s)]
        lines.append(f"{kind:12s} digit {s[0]}/{s[1]} = {100*s[0]/max(s[1],1):.1f}%   "
                     f"full-roll {s[2]}/{s[3]} = {100*s[2]/max(s[3],1):.1f}%")
    lines += ["",
              f"OVERALL      digit {tot[0]}/{tot[1]} = {100*tot[0]/tot[1]:.2f}%   "
              f"full-roll {tot[2]}/{tot[3]} = {100*tot[2]/tot[3]:.1f}%",
              f"Sheets flagged needs_review: {review_flags}/{count} "
              f"(of {wrong_total} wrong rolls, {flagged_wrong} were flagged)",
              f"Mean roll confidence: {np.mean(confidences):.3f}" if confidences else "",
              "Top confusions (expected->read): " +
              (", ".join(f"{a}->{b} x{n}" for (a, b), n in
                         sorted(confusions.items(), key=lambda kv: -kv[1])[:8]) or "none"),
              "",
              "Note: synthetic held-out digits are a proxy for real handwriting.",
              "A physical print + hand-fill + phone-photo test is still required."]
    text = "\n".join(lines)
    print(text)
    (ROOT / "demo" / "ocr_validation_results.txt").write_text(text + "\n")
    return tot


if __name__ == "__main__":
    main(int(sys.argv[1]) if len(sys.argv) > 1 else 72)
