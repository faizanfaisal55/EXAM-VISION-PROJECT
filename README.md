<div align="center">

# ExamVision v4.0

### Board Examination Assessment System
**Computer Vision-Based Automated Answer Sheet Evaluation**

`version 4.0.0` · `Python + OpenCV` · `Browser OpenCV.js edition` · `100% offline / local` · `No cloud API` · `No GPU required`

*From classroom quiz to board gazette — OMR marking, grades, merit positions and
official-style result publication in one local application.*

**▶ Live app (v4.0): https://faizanfaisal55.github.io/EXAM-VISION-PROJECT/**
— runs entirely in your browser (OpenCV.js), no install needed.
The earlier v1 demo remains at
https://examvision-assessment-studio.heapeddate8.chatgpt.site/ (owner access).

</div>

---

ExamVision is an examination-board grade Optical Mark Recognition (OMR) system. An
examiner configures the board, session, class, subject and centre; uploads the official
answer key; and drops in up to **100 student answer sheets**. Classical computer vision
(OpenCV) registers each sheet, reads every bubble, and produces board-style results:
obtained marks, percentage, letter grade, Pass/Fail status, merit position, a printable
result card, a ranked **gazette / merit list**, and full class analytics — without any
image ever leaving the device.

![ExamVision v4.0 dashboard](docs/ExamVision_Dashboard_v4.png)
![ExamVision v4.0 DMC](docs/ExamVision_DMC_v4.png)

## Highlights

**New in v4.0 — camera, QR identity, Urdu UI and DMC**
- **Camera live scan**: scan sheets with a phone/laptop camera — live preview,
  alignment guide, marker-detection **auto-capture**, manual capture, torch,
  retake, and graceful permission/no-camera guidance. Captured sheets join the
  normal grading queue.
- **QR student auto-identification**: per-student sheets carry a QR code
  (roll number + name + exam). Generate a full class set as one PDF from the
  roster; uploading or scanning a QR sheet fills the student's identity
  automatically (OpenCV QR detector in both engines). Plain sheets without QR
  grade exactly as before.
- **Urdu / English interface**: full UI toggle with proper Urdu translations
  and right-to-left layout, persisted across visits.
- **Multi-subject DMC**: Detailed Marks Certificate combining every subject per
  student (matched by roll number) with grand total, overall percentage/grade,
  per-subject Pass/Fail, class position, printable board-style DMC per student
  or whole class, and CSV export. Includes sample multi-subject data for demos.

**v3.0 — animated, fully functional tool**
- **Dashboard home** with animated hero stats, quick actions, recent results and system status.
- **Student roster** with add/edit/delete, CSV import/export and automatic matching of
  sheet filenames to roll numbers.
- **Exam profiles**: save and switch complete board/exam setups in one click.
- **Answer-key editor**: click-to-edit uploaded keys, create a key manually without
  uploading, validation summary and key CSV export.
- **Results management**: search, Pass/Fail/grade filters, sorting, multi-select delete,
  per-student detail view with manual override, print single/all result cards,
  Excel-friendly CSV and copy-summary.
- **Batch tools**: queue reorder, per-file status, retry-failed-only.
- **Analytics upgrades**: animated grade distribution, score histogram, pass/fail donut,
  top-3 position-holder podium and analytics export.
- **Animated premium UI**: page transitions, staggered cards, animated counters and
  charts, toasts, modals, loading states, confetti (all optional), **dark/light theme**,
  mobile bottom navigation, keyboard shortcuts and first-visit onboarding.
- **Settings & data**: theme/animation/confetti preferences, default pass mark, full
  JSON backup export/import, storage meter and clear-all.
- **PWA**: installable, offline app shell via service worker (GitHub Pages subpath safe).

**Board examination workflow**
- Board / institution name, exam session & year, class/grade level, subject and exam
  centre code captured once, persisted locally, and printed on result cards, the
  gazette and every CSV export.
- Official answer-key upload — a filled ExamVision sheet (JPG/PNG/WebP) read by OMR, or
  a numbered CSV/TXT key. Blank, multiple or ambiguous key entries are rejected and
  evaluation stays locked until a valid key is loaded.
- Batches of up to **100 sheets**, 5–50 questions, 4–5 options, configurable marks per
  question and negative marking.

**Board-style results**
- Percentage, letter grade (**A+** ≥90%, **A** ≥80%, **B** ≥70%, **C** ≥60%, **D** ≥50%,
  **E** ≥33%, **F** below 33%) and **Pass/Fail** against a configurable pass percentage
  (default **33%**, BISE-style).
- **Merit positions** within a batch (equal marks share a position), a printable
  **gazette / merit-list** page, merit-list CSV export, and board-headed printable
  result cards.
- Manual review overrides for ambiguous responses; grade, status and merit position
  recalculate instantly.

**Analytics**
- Highest, lowest, average and median percentage; overall pass percentage.
- Grade-distribution chart (A+ → F) rendered with pure CSS — no chart library.
- Question-wise difficulty analysis: percentage of students correct per question,
  flagging **hard** (<40%), **moderate** and **easy** (>85%) questions.

**Computer vision core**
- Grayscale → Gaussian smoothing → adaptive thresholding → contour detection →
  four-marker registration → homography perspective correction → layout-code and
  bubble-ring verification → local fill-density OMR → comparison with the uploaded key.
- Blank, multiple and borderline responses are detected and flagged, never guessed.
- Visual inspection for every sheet: graded overlay, detected markers, aligned sheet
  and thresholded image.
- Printable PDF/PNG answer-sheet templates with registration markers.

**Two identical editions**
- **Python edition** — `server.py` + `vision.py` (OpenCV) serving the web UI locally.
- **Browser edition** — the `web/` folder runs standalone with bundled OpenCV.js;
  all processing happens in the browser. Both editions return identical result fields
  (`score`, `maximum`, `percentage`, `grade`, `passed`, `status`, `pass_percentage`).

## Quick start

Requirements: Python 3.10+ (3.12 recommended) and a modern browser. No GPU, dataset
or internet connection required at runtime.

### Windows (PowerShell)

```powershell
git clone https://github.com/faizanfaisal55/EXAM-VISION-PROJECT.git
cd EXAM-VISION-PROJECT
python -m venv .venv
.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
python server.py
```

Or simply double-click `start_windows.bat`.

### Linux / macOS

```bash
git clone https://github.com/faizanfaisal55/EXAM-VISION-PROJECT.git
cd EXAM-VISION-PROJECT
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
python server.py
```

Or run `bash start.sh`. Then open **http://127.0.0.1:8000**
(use `python server.py --port 8080` if the port is busy).

### Browser-only edition

```bash
python -m http.server 8000 --directory web
```

Open http://127.0.0.1:8000 — OpenCV.js is bundled in `web/vendor/` (stored as three
gzip parts for repository transfer limits and decompressed locally by the browser;
no CDN is contacted). To reconstruct it for inspection:
`cat web/vendor/opencv.js.gz.part{1,2,3} | gzip -d > opencv.js`.

## Board / teacher workflow

1. **Board & exam setup** — enter board name, session, year, class, subject, centre
   code and pass percentage (default 33%). Settings persist on the device.
2. **Sheet designer** — generate and print the answer-sheet template; preserve all
   four black corner markers.
3. **Official key** — fill one key sheet with exactly one dark mark per question and
   upload it, or upload a CSV (`question,answer`) / TXT key.
4. **Upload or scan sheets** — add up to 100 student sheet photos/scans (PNG/JPG/WebP,
   ≤20 MB each) or use **Scan with camera**; QR sheets identify students automatically.
5. **Evaluate** — inspect the graded overlay and question breakdown; override any
   uncertain response. Grade, Pass/Fail and merit position update immediately.
6. **Publish** — print result cards, open **Gazette / Merit list** to print or export
   the ranked list, and use **Results & analytics** for grade distribution and
   question difficulty. Export batch or merit CSV for records.

**Try it in one click:** *Run sample demo* — expected result **16/20, 80%, Grade A, Pass**.
For a full batch, extract
[`samples/ExamVision_50_Student_Test_Batch.zip`](samples/ExamVision_50_Student_Test_Batch.zip),
upload `Answer_Key.png`, select all 50 student sheets (20 questions, 4 options,
1 mark, 0 penalty) and evaluate; expected grades are included in the archive.
Set the wrong-answer penalty to `0.25` to test negative marking.

## Architecture

```
┌──────────────────────────── ExamVision v4.0 ────────────────────────────┐
│  web/  Board UI (navy/gold, offline, no CDN)                            │
│    index.html · app.js · app-v3.js · app-v4.js · vision-web.js        │
│         │  identical result contract                                    │
│  server.py  Local HTTP API ── grade · template · meta · identity      │
│  vision.py  Python/OpenCV OMR engine + board grading rules              │
│    grade bands · pass mark · percentage · Pass/Fail                     │
└──────────────────────────────────────────────────────────────────────────┘
   Image → grayscale → Gaussian blur → adaptive threshold → contours
        → marker registration → homography → layout verification
        → bubble fill density → key comparison → board result + gazette
```

Fill density compares a bubble's dark interior with nearby paper brightness, so
lighting variation is handled locally. Scoring =
`correct × marks − incorrect × penalty`; blank or ambiguous responses score zero and
are flagged for examiner review.

### Repository structure

```
EXAM-VISION-PROJECT/
├── vision.py               # Python/OpenCV OMR engine + board grading rules
├── server.py               # Local HTTP server and grading API
├── requirements.txt
├── start_windows.bat / start.sh
├── web/                    # Board UI + browser-only edition
│   ├── index.html          #   setup, grading, analytics, gazette pages
│   ├── app.js              #   workflow, merit, analytics, exports
│   ├── app-v3.js           #   dashboard, roster, profiles, settings
│   ├── app-v4.js           #   camera scan, QR identity, Urdu RTL, DMC
│   ├── vision-web.js       #   OpenCV.js engine (field-identical results)
│   ├── style.css           #   navy/gold theme + print stylesheet
│   ├── runtime.js
│   ├── vendor/             #   OpenCV.js + jsPDF + QR encoder (bundled, MIT licenses)
│   └── samples/
├── demo/                   # Example templates, processed images, outputs
├── samples/                # Test-sheet packs with expected results
├── docs/                   # UI screenshots
├── tests/                  # Python unit/HTTP tests + browser harnesses
├── CV_Demonstration.ipynb  # Colab / Jupyter walkthrough
├── PROJECT_REPORT.md       # Academic report & viva notes
└── CHANGELOG.md
```

## Validation

```bash
python -m unittest discover -s tests -v
```

28 automated tests cover exact demo grading (16/20), rotation, perspective warp,
50-question/five-option sheets, blank sheets, negative marking, invalid-input
rejection, board grade bands, Pass/Fail at default and custom pass marks, QR
identity round-trip (and no-QR regression), DMC aggregation, the HTTP API
(`/api/grade`, `/api/template`, `/api/meta`, `/api/demo`, `/api/identity`) and
v4 UI presence.
Browser harnesses in `tests/browser/` cover static browser processing, uploaded-key
verification and a 50-student batch. Tests use synthetic sheets and must not be read
as measured real-world exam accuracy — validate on printed, hand-filled,
photographed sheets before official use.

## Limitations & privacy

- ExamVision-generated templates only; arbitrary layouts and descriptive answers are
  not supported. Identity comes from the QR code, roster matching or manual entry
  (no handwriting OCR). Camera scan needs a secure context (HTTPS or localhost)
  and camera permission; auto-capture quality depends on lighting and framing.
- Cropped markers, severe blur, shadow or faint marks may need a rescan or manual
  review; ambiguous responses are always flagged rather than guessed.
- Results are stored in the browser on the local device — export CSV/gazette for
  official records. No image or result is sent to any external service.
- Academic/board prototype: verify ambiguous results before publishing real grades.

## Roadmap

- Roll-number bubble-grid OCR for automatic candidate identification.
- Multi-subject result compilation and consolidated board gazette.
- PDF scan ingestion and centre-wise result segregation.
- Optional secure multi-user deployment with role-based examiner access.
- Large printed-sheet validation study with published accuracy metrics.

## Dependencies & credits

Python: OpenCV, NumPy, Pillow. Browser: OpenCV.js and jsPDF (bundled upstream license
notices in `web/vendor/`). Project design, code and documentation by the ExamVision
project team. See [CHANGELOG.md](CHANGELOG.md) for release history.
