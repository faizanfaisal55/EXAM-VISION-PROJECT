# ExamVision

**Computer Vision-Based Automated Answer Sheet Evaluation System**

ExamVision is a university Computer Vision project that automatically evaluates multiple-choice answer sheets through Optical Mark Recognition (OMR). Teachers upload an official answer key and student answer-sheet images; the application detects marked bubbles, calculates scores and produces visual inspection outputs, analytics and downloadable results. The application uses classical image processing instead of neural-network training or a cloud AI API.

[Live application (owner access)](https://examvision-assessment-studio.heapeddate8.chatgpt.site/)

## Main features

- Upload a filled ExamVision answer key (JPG, PNG, WebP) or a numbered CSV / TXT key; no manual option selection.
- Validate answer-key completeness and reject blank, multiple or ambiguous marks in the key.
- Process up to 100 student answer sheets per batch (50-sheet browser integration test passed).
- Support 5–50 questions and 4–5 choices, configurable marks and negative marking.
- Detect blank, multiple and ambiguous responses. Correct orientation and perspective using four registration markers.
- Inspect graded overlays, markers, aligned images and thresholded images; manually review uncertain responses.
- Generate printable PDF and PNG templates; save results locally, view analytics and export CSV reports.

## Run the complete local project (Python + OpenCV)

Requirements: Python 3.10 or newer (3.12 recommended), modern web browser. No GPU or dataset required.

```bash
git clone https://github.com/faizanfaisal55/EXAM-VISION-PROJECT.git
cd EXAM-VISION-PROJECT
python -m venv .venv
```

Activate the virtual environment:
- Windows PowerShell: `.venv\Scripts\Activate.ps1`
- macOS / Linux: `source .venv/bin/activate`

Then install and launch:

```bash
python -m pip install -r requirements.txt
python server.py
```

Open **http://127.0.0.1:8000**. Use `python server.py --port 8080` if the port is occupied. The local server uses the real Python/OpenCV engine in `vision.py`, with the updated web interface. Alternatively, launch `start_windows.bat` on Windows or `bash start.sh` on macOS/Linux.

### Browser-only edition

The `web/` directory is a standalone static web application with its own bundled OpenCV.js and jsPDF dependencies. It can be hosted using any static HTTP server. Run:

```bash
python -m http.server 8000 --directory web
```

Open http://127.0.0.1:8000. In the static edition all image processing runs in the browser through OpenCV.js; no Python grading service is required. The first evaluation may take longer while OpenCV.js loads. The identical upstream OpenCV.js is stored as three gzip parts in `web/vendor/` to accommodate repository transfer limits; a modern browser decompresses them locally. No CDN is required. To reconstruct the original dependency for inspection: `cat web/vendor/opencv.js.gz.part{1,2,3} | gzip -d > opencv.js` (Bash).

## Teacher workflow

1. Set the exam name, question count, options, points per correct answer and penalty.
2. Generate a blank template using Sheet designer and print it; preserve the four black corner markers.
3. Fill an official key sheet with exactly one dark mark per question, then upload it. Alternatively upload a CSV with columns `question,answer`, or a TXT sequence of letters.
4. Upload student-sheet photographs or scans (PNG/JPG/WebP), up to 100 per batch, each up to 20 MB. Names and IDs can be entered manually.
5. Evaluate. Inspect visual outputs and question breakdown. Correct any uncertain responses after reviewing their marks.
6. Save a single evaluation or let batch results save automatically. Use Results & Analytics or Export batch CSV.

**Try immediately:** click Run sample demo; the expected score is 16/20 (80%). For actual file uploads, extract [the 50-student test batch](samples/ExamVision_50_Student_Test_Batch.zip), upload `Answer_Key.png`, then select all 50 student sheets in the Students folder. The archive includes the expected grades. Set 20 questions, 4 options, 1 mark per correct, 0 penalty.

## Computer vision pipeline

```
Image → grayscale → Gaussian smoothing → adaptive thresholding
      → contour detection → marker validation → homography and perspective correction
      → template-code and bubble ring verification → local fill density
      → answer classification → comparison with uploaded key → graded overlay
```

The fill density compares a bubble's dark interior with the nearby paper brightness. The engine marks clear single selections, blanks, multiple marks and borderline responses. Scoring = correct × marks − incorrect × penalty; blank or ambiguous responses receive zero. Manual review updates marks, while preserving the original visual reading.

## Repository structure

```
EXAM-VISION-PROJECT/
├── server.py                 # Local HTTP server and Python grading API
├── vision.py                 # Python/OpenCV OMR engine
├── requirements.txt
├── start_windows.bat
├── start.sh
├── web/                     # Latest upload-key / 100-sheet web interface
│   ├── index.html
│   ├── app.js
│   ├── vision-web.js         # OpenCV.js implementation and local API adapter
│   ├── runtime.js
│   ├── style.css
│   ├── vendor/              # OpenCV.js and jsPDF + third-party license notices
│   └── samples/
├── demo/                    # Example template, processed images, and outputs
├── samples/                 # Sample test packs and expected results
├── tests/                   # Python and browser validation
├── docs/                    # Earlier UI screenshots
├── CV_Demonstration.ipynb     # Google Colab / Jupyter walkthrough
└── PROJECT_REPORT.md          # Academic documentation and viva notes
```

## Validation

Run the Python tests at the repository root:

```bash
python -m unittest discover -s tests -v
```

The original Python tests cover valid/invalid samples, grayscale processing, rotation, perspective and grading, and the local HTTP interface. The browser validation harnesses in `tests/browser/` cover static browser processing, uploaded-key verification, a 50-student batch, score accuracy and result persistence. For browser QA, serve `web/` and temporarily copy the wanted harness into `web/qa.html`, open it, then remove the copied file. The tests use synthetic sheets and should not be treated as measured real-world exam accuracy.

## Limitations and privacy

- Uses ExamVision-generated templates only; arbitrary form layouts and descriptive answers are not supported.
- Names and student IDs are entered manually; the system does not perform handwriting OCR.
- Cropped markers, severe blur, shadow or faint marks may require recapture or teacher verification.
- Results are stored in the browser rather than in a central database. Export CSV to keep a backup.
- Browser-only processing does not send images to an external service; Python mode processes them on your local machine.
- This is an academic prototype. Verify real printed-and-scanned sheets and all ambiguous results before relying on it for real grades.

## Dependencies and credits

Python: OpenCV, NumPy, Pillow. Browser: OpenCV.js and jsPDF (bundled upstream license notices in `web/vendor/`). Original project-specific code and documentation by the ExamVision project team.
