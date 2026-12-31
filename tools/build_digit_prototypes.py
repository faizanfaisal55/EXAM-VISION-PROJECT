"""Build the embedded k-NN digit prototypes for handwritten roll OCR.

Generates synthetic handwritten-style digits (tools/digit_synth.py: stroke
templates + system fonts, augmented), extracts the same 20x20 feature the
runtime OCR uses (vision._digit_feature), keeps the 40 most diverse
prototypes per digit (greedy farthest-point selection), quantizes to
4 bits/pixel, packs and base64-encodes them into vision.py and
web/vision-web.js between the __DIGIT_PROTOTYPES__ markers.

Run:  python tools/build_digit_prototypes.py
"""
import base64, re, sys
from pathlib import Path

import cv2
import numpy as np

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT)); sys.path.insert(0, str(ROOT / "tools"))
import vision                      # noqa: E402
from digit_synth import render_digit  # noqa: E402

POOL_PER_DIGIT = 500
SEED = 20261231


def build():
    rng = np.random.default_rng(SEED)
    prototypes = []
    for digit in range(10):
        pool = []
        while len(pool) < POOL_PER_DIGIT:
            img = render_digit(digit, rng)
            # Photo-like augmentation so prototypes cover blurry/downscaled
            # camera digits, not only clean renderings.
            roll = rng.random()
            if roll < 0.25:
                img = cv2.GaussianBlur(img, (5, 5), float(rng.uniform(0.6, 1.4)))
            elif roll < 0.45:
                small = cv2.resize(img, (36, 36), interpolation=cv2.INTER_AREA)
                img = cv2.resize(small, (72, 72), interpolation=cv2.INTER_LINEAR)
            elif roll < 0.55:
                ok, buf = cv2.imencode(".jpg", img,
                                       [int(cv2.IMWRITE_JPEG_QUALITY), 45])
                if ok:
                    img = cv2.imdecode(buf, cv2.IMREAD_GRAYSCALE)
            feature, _ = vision._digit_feature(img)
            if feature is not None:
                pool.append(feature)
        pool = np.array(pool)
        # Greedy farthest-point selection keeps diverse writing styles.
        chosen = [int(np.argmin(((pool - pool.mean(0)) ** 2).sum(1)))]
        dist = ((pool - pool[chosen[0]]) ** 2).sum(1)
        while len(chosen) < vision.DIGIT_PROTOTYPES_PER_CLASS:
            nxt = int(np.argmax(dist)); chosen.append(nxt)
            dist = np.minimum(dist, ((pool - pool[nxt]) ** 2).sum(1))
        prototypes.append(pool[chosen])
        print(f"digit {digit}: pool {len(pool)} -> {len(chosen)} prototypes")
    matrix = np.vstack(prototypes)
    nibbles = np.round(np.clip(matrix, 0, 1) * 15).astype(np.uint8).flatten()
    packed = (nibbles[0::2] << 4) | nibbles[1::2]
    encoded = base64.b64encode(packed.tobytes()).decode()
    print(f"prototypes {matrix.shape}, packed {len(packed)} bytes, base64 {len(encoded)} chars")
    return encoded


def inject(path, encoded, quote):
    text = path.read_text()
    chunks = [f'"{encoded[i:i+100]}"' for i in range(0, len(encoded), 100)]
    # Python concatenates adjacent literals; JS needs explicit + operators.
    wrapped = ("\n".join(chunks) if path.suffix == ".py"
               else "+\n".join(chunks))
    pattern = re.compile(r"([ \t]*(?://|#) __DIGIT_PROTOTYPES_START__)\n.*?\n"
                         r"([ \t]*(?://|#) __DIGIT_PROTOTYPES_END__)", re.S)
    if not pattern.search(text):
        print(f"skip {path}: markers not found"); return
    text = pattern.sub(lambda m: f"{m.group(1)}\n{wrapped}\n{m.group(2)}", text, count=1)
    path.write_text(text)
    print(f"injected into {path.relative_to(ROOT)}")


if __name__ == "__main__":
    encoded = build()
    inject(ROOT / "vision.py", encoded, '"')
    inject(ROOT / "web" / "vision-web.js", encoded, '"')
