"""Simulated real-sheet robustness validation for ExamVision v2.0 (standalone).

This is NOT a unit test (the filename deliberately avoids the ``test_*.py``
pattern so ``unittest discover`` does not pick it up) and NOT a physical
print-and-photograph test.  It takes synthetic sheets whose expected scores
are known from the repository's own sample packs, applies realistic
simulated capture degradations (perspective, rotation, blur, JPEG
compression, brightness, shadow/illumination gradient, Gaussian noise,
scaling, cropping, low contrast, and combined degradations), grades each
degraded copy with ``vision.evaluate`` and records whether the returned
score exactly matches the expected score.  An exception (the engine
rejecting the sheet) counts as a failure for that case.

Ground truth sources:
  * Demo sheet ``web/samples/sample-marked-sheet.png`` -- expected score read
    from ``demo/expected_result.json`` (16/20), key ``server.DEMO_KEY``.
  * ``samples/ExamVision_Test_Sheets.zip`` -- expected scores and keys parsed
    from ``samples/Expected_Results.txt`` (sheets 01, 02, 03 and the
    five-option sheet 08 are used).
  * ``samples/ExamVision_50_Student_Test_Batch.zip`` -- expected scores parsed
    from the bundled ``Expected_Results.csv`` (Students 06, 11, 16, 21).
    The batch answer key is extracted from ``Answer_Key.png`` by grading it
    against a dummy all-"A" key and reading back the detected answer for
    each question (the same information the app reads via OMR when a key
    sheet is uploaded); the extraction is verified by re-grading the key
    sheet against the extracted key, which must score 20/20.

Run from the repository root with the project venv, e.g.:
    ~/workspace/projects/examvision/.venv/bin/python tests/robustness_check.py

Full results are written to ``demo/robustness_results.txt``.
"""
import csv
import io
import json
import re
import sys
import zipfile
from collections import defaultdict
from datetime import date
from pathlib import Path

import cv2
import numpy as np

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

import server  # noqa: E402  (for DEMO_KEY)
import vision  # noqa: E402


# --------------------------------------------------------------------------
# Loading sheets with known expected scores
# --------------------------------------------------------------------------

def _decode(data):
    img = cv2.imdecode(np.frombuffer(data, np.uint8), cv2.IMREAD_COLOR)
    if img is None:
        raise ValueError("Could not decode sample image")
    return img


def load_sheets():
    """Return list of dicts: name, image (BGR), key, choices, expected, source."""
    sheets = []

    # Demo sheet.
    demo_img = cv2.imread(str(ROOT / "web" / "samples" / "sample-marked-sheet.png"))
    demo_expected = json.loads((ROOT / "demo" / "expected_result.json").read_text())["score"]
    sheets.append(dict(name="demo/sample-marked-sheet", image=demo_img,
                       key=list(server.DEMO_KEY), choices=4,
                       expected=float(demo_expected),
                       source="demo/expected_result.json + server.DEMO_KEY"))

    # Test-sheet pack: parse expected scores/keys from Expected_Results.txt.
    txt = (ROOT / "samples" / "Expected_Results.txt").read_text()
    key20 = re.search(r"Answer key: ((?:[A-E] )*[A-E])", txt).group(1).split()
    key08 = re.search(r"Sheet 08:.*?key ((?:[A-E] )*[A-E])\.", txt).group(1).split()
    expected_by_file = {}
    for fname, score in re.findall(r"^(\S+\.(?:png|jpg)): ([\d.]+)/", txt, re.M):
        expected_by_file[fname] = float(score)
    wanted = ["01_Perfect_20_of_20.png", "02_High_18_of_20.png",
              "03_Mixed_15_of_20.png", "08_Five_Options_8_of_10.png"]
    with zipfile.ZipFile(ROOT / "samples" / "ExamVision_Test_Sheets.zip") as zf:
        for fname in wanted:
            is_five = fname.startswith("08_")
            sheets.append(dict(name=f"test-sheets/{fname}", image=_decode(zf.read(fname)),
                               key=list(key08 if is_five else key20),
                               choices=5 if is_five else 4,
                               expected=expected_by_file[fname],
                               source="samples/Expected_Results.txt"))

    # 50-student batch: extract key from Answer_Key.png, scores from CSV.
    with zipfile.ZipFile(ROOT / "samples" / "ExamVision_50_Student_Test_Batch.zip") as zf:
        key_img = _decode(zf.read("Answer_Key.png"))
        probe = vision.evaluate(key_img, ["A"] * 20)
        batch_key = [row["answer"] for row in probe["rows"]]
        if any(len(a) != 1 for a in batch_key):
            raise ValueError(f"Answer-key extraction ambiguous: {batch_key}")
        self_score = vision.evaluate(key_img, batch_key)["score"]
        if self_score != 20:
            raise ValueError(f"Extracted key self-grade is {self_score}, expected 20")
        rows = list(csv.DictReader(io.StringIO(zf.read("Expected_Results.csv").decode())))
        expected_by_student = {r["Student"]: float(r["Expected Score"]) for r in rows}
        for num in (6, 11, 16, 21):
            fname = f"Students/Student_{num:02d}.png"
            sheets.append(dict(name=f"batch/{fname}", image=_decode(zf.read(fname)),
                               key=list(batch_key), choices=4,
                               expected=expected_by_student[f"Student {num:02d}"],
                               source="Expected_Results.csv in batch zip; key extracted "
                                      "from Answer_Key.png (see module docstring)"))
    return sheets, batch_key


# --------------------------------------------------------------------------
# Simulated capture degradations (all operate on a copy)
# --------------------------------------------------------------------------

def perspective(img, strength):
    h, w = img.shape[:2]
    s = strength  # fraction of width/height the corners are pulled in/skewed
    src = np.float32([[0, 0], [w - 1, 0], [w - 1, h - 1], [0, h - 1]])
    dst = np.float32([[w * s, h * s * 0.6],
                      [w * (1 - s * 0.4), h * s * 1.4],
                      [w * (1 - s * 1.1), h * (1 - s * 0.5)],
                      [w * s * 0.3, h * (1 - s * 1.2)]])
    m = cv2.getPerspectiveTransform(src, dst)
    # Grey "desk" background, like a photo of a sheet on a table.
    return cv2.warpPerspective(img, m, (w, h), borderValue=(200, 200, 200))


def rotate(img, angle):
    h, w = img.shape[:2]
    center = (w / 2, h / 2)
    m = cv2.getRotationMatrix2D(center, angle, 1.0)
    cos, sin = abs(m[0, 0]), abs(m[0, 1])
    new_w, new_h = int(h * sin + w * cos), int(h * cos + w * sin)
    m[0, 2] += new_w / 2 - center[0]
    m[1, 2] += new_h / 2 - center[1]
    return cv2.warpAffine(img, m, (new_w, new_h), borderValue=(255, 255, 255))


def jpeg(img, quality):
    ok, buf = cv2.imencode(".jpg", img, [int(cv2.IMWRITE_JPEG_QUALITY), quality])
    if not ok:
        raise ValueError("JPEG encode failed")
    return cv2.imdecode(buf, cv2.IMREAD_COLOR)


def shadow(img, darkest):
    """Left-to-right illumination gradient: darkest at left edge -> 1.0 right."""
    h, w = img.shape[:2]
    gradient = np.linspace(darkest, 1.0, w, dtype=np.float32)[None, :, None]
    return np.clip(img.astype(np.float32) * gradient, 0, 255).astype(np.uint8)


def noise(img, sigma):
    rng = np.random.default_rng(12345)  # fixed seed: reproducible results
    n = rng.normal(0, sigma, img.shape[:2])[..., None]
    return np.clip(img.astype(np.float32) + n, 0, 255).astype(np.uint8)


def scale(img, factor):
    interp = cv2.INTER_AREA if factor < 1 else cv2.INTER_LINEAR
    return cv2.resize(img, None, fx=factor, fy=factor, interpolation=interp)


def crop(img):
    # 35 px per side on the canonical 1000x1400 sheet: markers span roughly
    # 43..87 px from each edge, so all four markers stay fully visible.
    h, w = img.shape[:2]
    cx, cy = int(0.035 * w), int(0.025 * h)
    return img[cy:h - cy, cx:w - cx].copy()


def combined_moderate(img):
    out = perspective(img, 0.05)
    out = cv2.GaussianBlur(out, (5, 5), 0)
    out = shadow(out, 0.65)
    out = cv2.convertScaleAbs(out, alpha=0.9, beta=0)
    return jpeg(out, 60)


def combined_hard(img):
    out = perspective(img, 0.11)
    out = cv2.GaussianBlur(out, (9, 9), 0)
    out = shadow(out, 0.4)
    out = noise(out, 15)
    return jpeg(out, 35)


# (name, category, function)
DEGRADATIONS = [
    ("baseline_none", "baseline", lambda im: im.copy()),
    ("perspective_mild", "perspective", lambda im: perspective(im, 0.05)),
    ("perspective_strong", "perspective", lambda im: perspective(im, 0.11)),
    ("rotation_+3deg", "rotation", lambda im: rotate(im, 3)),
    ("rotation_-7deg", "rotation", lambda im: rotate(im, -7)),
    ("rotation_90cw", "rotation", lambda im: cv2.rotate(im, cv2.ROTATE_90_CLOCKWISE)),
    ("blur_5x5", "blur", lambda im: cv2.GaussianBlur(im, (5, 5), 0)),
    ("blur_9x9", "blur", lambda im: cv2.GaussianBlur(im, (9, 9), 0)),
    ("blur_15x15", "blur", lambda im: cv2.GaussianBlur(im, (15, 15), 0)),
    ("jpeg_q70", "jpeg", lambda im: jpeg(im, 70)),
    ("jpeg_q40", "jpeg", lambda im: jpeg(im, 40)),
    ("jpeg_q15", "jpeg", lambda im: jpeg(im, 15)),
    ("brightness_dark_0.65", "brightness", lambda im: cv2.convertScaleAbs(im, alpha=0.65, beta=0)),
    ("brightness_bright_1.35", "brightness", lambda im: cv2.convertScaleAbs(im, alpha=1.35, beta=0)),
    ("shadow_gradient_0.65to1", "shadow", lambda im: shadow(im, 0.65)),
    ("shadow_gradient_0.40to1", "shadow", lambda im: shadow(im, 0.40)),
    ("noise_sigma12", "noise", lambda im: noise(im, 12)),
    ("noise_sigma30", "noise", lambda im: noise(im, 30)),
    ("scale_0.6x", "scale", lambda im: scale(im, 0.6)),
    ("scale_1.5x", "scale", lambda im: scale(im, 1.5)),
    ("crop_35px_markers_kept", "crop", crop),
    ("low_contrast_a0.55_b115", "low_contrast",
     lambda im: cv2.convertScaleAbs(im, alpha=0.55, beta=115)),
    ("combined_moderate", "combined", combined_moderate),
    ("combined_hard", "combined", combined_hard),
]


# --------------------------------------------------------------------------
# Runner
# --------------------------------------------------------------------------

def main():
    sheets, batch_key = load_sheets()
    results = []  # dicts: sheet, degradation, category, expected, got, ok, error
    for sheet in sheets:
        for name, category, fn in DEGRADATIONS:
            case = dict(sheet=sheet["name"], degradation=name, category=category,
                        expected=sheet["expected"], got=None, ok=False, error="")
            try:
                degraded = fn(sheet["image"].copy())
                result = vision.evaluate(degraded, sheet["key"], sheet["choices"])
                case["got"] = float(result["score"])
                case["ok"] = case["got"] == sheet["expected"]
            except Exception as exc:  # engine rejection = failure for this case
                case["error"] = f"{type(exc).__name__}: {exc}"
            results.append(case)
            print(f"{'PASS' if case['ok'] else 'FAIL'}  {case['sheet']:<42} "
                  f"{name:<26} expected={case['expected']:g} "
                  f"got={case['got'] if case['got'] is not None else 'ERROR'}"
                  f"{'  ' + case['error'] if case['error'] else ''}", flush=True)

    total = len(results)
    passed = sum(r["ok"] for r in results)
    errors = sum(1 for r in results if r["error"])
    accuracy = 100.0 * passed / total if total else 0.0

    def breakdown(keyfn):
        groups = defaultdict(lambda: [0, 0])
        for r in results:
            g = groups[keyfn(r)]
            g[1] += 1
            g[0] += int(r["ok"])
        return groups

    by_degradation = breakdown(lambda r: r["degradation"])
    by_category = breakdown(lambda r: r["category"])
    by_sheet = breakdown(lambda r: r["sheet"])

    lines = []
    lines.append("ExamVision v2.0 -- simulated real-sheet robustness validation")
    lines.append(f"Date: {date.today().isoformat()}")
    lines.append("Engine: vision.py evaluate() (Python/OpenCV), default threshold 0.44, "
                 "1 point per correct answer, 0 penalty")
    lines.append("")
    lines.append("METHOD")
    lines.append("Synthetic sheets with known expected scores were degraded with simulated")
    lines.append("capture conditions and re-graded. A case passes only on an exact score")
    lines.append("match; an engine exception/rejection counts as a failure. This is a")
    lines.append("simulation on synthetic sheets, NOT a physical print-and-photograph test.")
    lines.append("Sheets used (expected score / source):")
    for s in sheets:
        lines.append(f"  - {s['name']}: expected {s['expected']:g}, "
                     f"{len(s['key'])} questions, {s['choices']} choices [{s['source']}]")
    lines.append(f"Batch answer key extracted from Answer_Key.png by grading it against a")
    lines.append(f"dummy all-A key and reading back detected answers, verified by self-grade")
    lines.append(f"20/20. Extracted key: {''.join(batch_key)}")
    lines.append("Degradations: " + ", ".join(name for name, _, _ in DEGRADATIONS))
    lines.append("Noise uses a fixed RNG seed (12345) for reproducibility.")
    lines.append("Note: the first run of this check (2026-12-31) scored 207/216 (95.8%);")
    lines.append("all 9 failures were perspective_mild rejections. Root cause: locate()")
    lines.append("used RETR_EXTERNAL, so the sheet-edge loop against the darker simulated")
    lines.append("desk hid the interior markers. Fixed by switching locate() to RETR_LIST")
    lines.append("in vision.py; the table below is the post-fix run.")
    lines.append("")
    lines.append(f"OVERALL: {passed}/{total} exact-score matches = {accuracy:.1f}% "
                 f"({errors} engine rejections/errors)")
    lines.append("")
    lines.append("PER-DEGRADATION (exact matches / cases):")
    for name, _, _ in DEGRADATIONS:
        p, t = by_degradation[name]
        lines.append(f"  {name:<28} {p}/{t}  ({100.0 * p / t:.0f}%)")
    lines.append("")
    lines.append("PER-CATEGORY:")
    for category in sorted(by_category):
        p, t = by_category[category]
        lines.append(f"  {category:<28} {p}/{t}  ({100.0 * p / t:.0f}%)")
    lines.append("")
    lines.append("PER-SHEET:")
    for s in sheets:
        p, t = by_sheet[s["name"]]
        lines.append(f"  {s['name']:<42} {p}/{t}  ({100.0 * p / t:.0f}%)")
    lines.append("")
    lines.append("PER-CASE TABLE:")
    lines.append(f"{'sheet':<42} {'degradation':<28} {'expected':>8} {'got':>8}  result")
    for r in results:
        got = f"{r['got']:g}" if r["got"] is not None else "ERROR"
        note = f"  {r['error']}" if r["error"] else ""
        lines.append(f"{r['sheet']:<42} {r['degradation']:<28} {r['expected']:>8g} "
                     f"{got:>8}  {'PASS' if r['ok'] else 'FAIL'}{note}")
    lines.append("")
    failures = [r for r in results if not r["ok"]]
    lines.append(f"FAILURES ({len(failures)}):")
    if failures:
        for r in failures:
            got = f"{r['got']:g}" if r["got"] is not None else f"ERROR ({r['error']})"
            lines.append(f"  {r['sheet']} + {r['degradation']}: expected {r['expected']:g}, got {got}")
    else:
        lines.append("  none")

    out_path = ROOT / "demo" / "robustness_results.txt"
    out_path.write_text("\n".join(lines) + "\n")
    print(f"\nOVERALL: {passed}/{total} exact-score matches = {accuracy:.1f}% "
          f"({errors} engine rejections/errors)")
    print(f"Results written to {out_path}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
