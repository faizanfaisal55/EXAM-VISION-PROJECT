# ExamVision v4.3 — Project Report
**Board Examination Assessment System — Computer Vision-Based Automated Answer Sheet Evaluation**  
Course: Computer Vision | Capital University of Science and Technology (CUST)  
Student: Muhammad Faizan | Registration: BAI241026

## 1. Abstract
ExamVision is a local, board-grade computer vision application that evaluates standardized MCQ answer sheets using Optical Mark Recognition (OMR). The examiner configures the board, session, class, subject and centre, uploads a filled answer-key image or a structured CSV/TXT key, and prints a generated template. The application registers each photographed sheet, measures the darkness of every answer bubble, compares detected answers with the official key, and applies board result rules — percentage, letter grade, Pass/Fail and merit position — producing printable result cards, a ranked gazette/merit list and class analytics. The approach uses traditional image processing rather than a trained deep learning model, reducing manual counting while preserving examiner review for uncertain marks.

## 2. Problem and objectives
Manually checking MCQ sheets can take time and cause counting errors. Camera images add perspective distortion, uneven lighting and rotation. Objectives:
- Generate configurable answer sheets (5–50 questions, 4 or 5 choices).
- Normalize camera images using four printed registration markers.
- Detect marked, blank, multiple and uncertain bubbles with explainable rules.
- Calculate correct/incorrect responses, marks and percentage, then apply board rules: letter grade, Pass/Fail and merit position.
- Provide review controls, batch processing (up to 100 sheets), printable result cards, a gazette/merit list, analytics and CSV export.

## 3. Scope
Only ExamVision-generated templates are supported. The system evaluates objective MCQs, not descriptive answers or free-form papers. Student metadata is entered manually. This design deliberately keeps the project feasible and directly aligned with a CV course.

## 4. Architecture
```
Teacher → Uploaded answer key + sheet designer → Printed OMR template
                                              ↓
                                         Captured image
                                              ↓
                                 Local Python HTTP service
                                              ↓
                Grayscale → Blur → Threshold → Contour detection
                                              ↓
                       Marker registration → Homography correction
                                              ↓
                     Template validation → Bubble fill measurement
                                              ↓
                     Answer comparison → Score and visual overlays
                                              ↓
               Review interface → Browser-local history → CSV/print
```

## 5. Computer vision methodology
### Grayscale and filtering
Convert BGR pixels to a single-channel luminance image. Apply a 5×5 Gaussian kernel to suppress noise and stabilize contours.

### Adaptive thresholding
A local Gaussian-weighted neighborhood threshold separates dark printed features from surrounding paper. Inverse binary threshold represents dark features as white foreground.

### Contour detection and marker filtering
Find external contours. Filter by bounding-box aspect ratio, area, contour fill ratio and interior darkness. Among the surviving candidates select a convex quadrilateral with a large area and reasonably similar marker sizes.

### Perspective transformation
Order the four detected marker centers around their centroid and calculate a 3×3 homography H with OpenCV. Pixel coordinates satisfy [x',y',w']ᵀ = H[x,y,1]ᵀ; normalized coordinates = (x'/w', y'/w'). Warp into the 1000×1400 canonical sheet. Try four rotations and use a printed binary layout code plus expected bubble-ring contrast to validate orientation and configuration.

### Optical mark recognition
Each question has a known position on the registered sheet. Let P be paper brightness estimated from a surrounding annulus and I be the mean grayscale value inside the bubble disk. The local fill density is:
```
density = clip((P - I) / P, 0, 1)
```
A default threshold T=0.44 separates strong marks from empty bubbles. Values in [T−0.12,T) are borderline. One strong mark without competing borderline marks is an answer; two or more strong marks are multiple selections; borderline marks trigger review; no marks indicate a blank response. The teacher can adjust the threshold before grading and override ambiguous responses afterward.

### Evaluation
Score = correct × marks_per_correct − incorrect × wrong_penalty.
Percentage = 100 × score / maximum_possible_marks.
Blank, multiple and uncertain responses default to zero. A teacher can review individual results.

### Board result rules (v2.0)
Letter grades follow board bands: A+ ≥90%, A ≥80%, B ≥70%, C ≥60%, D ≥50%, E ≥33%, F below 33%.
Pass/Fail is decided against a configurable pass percentage, defaulting to 33% (BISE-style).
Within a batch, candidates are ranked by obtained marks into merit positions; equal marks share
the same position (competition ranking). These rules live in `vision.py`
(`grade_for_percentage`, `result_summary`) and are mirrored exactly in the browser engine
(`web/vision-web.js`), so the Python and browser editions return identical result fields.
Class analytics report highest/lowest/average/median percentage, overall pass percentage,
grade distribution, and per-question difficulty (% correct; hard <40%, easy >85%).

## 6. Requirements
Python 3.10+, OpenCV, NumPy, Pillow and a browser. Standard laptop CPU; no GPU or external API. Camera or scanner needed for physical answer sheets.

## 7. Testing
The automated suite (22 tests) includes exact demo grading, a 90-degree rotation, simulated perspective warp and blur, a 50-question five-option sheet, blank sheet, negative marking, rejection of invalid inputs and a mismatched layout, plus v2.0 board-rule tests: every grade-band boundary, Pass/Fail at the default 33% and at a custom pass mark, and board fields returned by `evaluate()`. The HTTP tests verify dashboard routing, demo grading, template generation, invalid input rejection, the `/api/meta` endpoint and board UI presence. The demo produces 16 correct, 2 incorrect, 1 blank, 1 multiple, score 16/20 = 80%, grade A, Pass. Synthetic tests demonstrate correctness under the tested conditions only, not real-world accuracy.

Simulated robustness validation (2026-12-31, `tests/robustness_check.py`, full table in `demo/robustness_results.txt`): nine synthetic sheets with known expected scores — the demo sheet (16/20), test-pack sheets 01/02/03 and the five-option sheet 08, and four sheets from the 50-student batch (expected scores from the packs' `Expected_Results` files; the batch key was extracted from `Answer_Key.png` by OMR and verified by a 20/20 self-grade) — were each subjected to 24 conditions: baseline, mild/strong perspective warp onto a darker simulated desk, rotation (+3°, −7°, 90°), Gaussian blur (5×5/9×9/15×15), JPEG compression (quality 70/40/15), dark/bright exposure, shadow illumination gradients, Gaussian noise (σ=12/30), scaling (0.6×/1.5×), a 35 px crop keeping all four markers, low contrast, and two combined degradations. A case passed only on an exact score match, with engine rejections counted as failures. The first run scored 207/216 (95.8%): every failure was the mild-perspective case (0/9, all rejected as "markers not found"), because `locate()` used `RETR_EXTERNAL` contour retrieval and the sheet-edge loop against the darker desk enclosed and hid the interior markers. Switching `locate()` to `RETR_LIST` fixed this; the post-fix run scored 216/216 (100%) exact-score accuracy with no rejections, and all 21 unit tests still pass. The weakest condition before the fix was therefore mild perspective on a contrasting background; no other simulated degradation caused a score error. This is a simulation on synthetic sheets only — it is explicitly NOT a physical print-and-photograph test, and real pencil marks, paper texture, printer variation and camera optics remain unvalidated.

Suggested physical evaluation: print several sheet configurations, capture with two different phones, vary angles and lighting, manually label all answers, and compare predicted states with ground truth. Calculate bubble classification accuracy = correctly recognized responses / total responses. Record false positives, false negatives, rejected sheets and manual-review rate.

## 8. Future improvements
Roll-number bubble-grid recognition, multi-subject result compilation with a consolidated board gazette, PDF scan ingestion, centre-wise result segregation, secure multi-user deployment with examiner roles, randomized answer versions, improved shadow handling and calibrated confidence, and validation against a large printed-sheet dataset.

## 9. Viva guide (Roman Urdu)
- OMR kya hai? Optical Mark Recognition — filled bubbles ko image se identify karna.
- Grayscale kyun? Color information remove karke intensity par focus karna.
- Gaussian blur kyun? Noise kam karna takay contour detection stable ho.
- Adaptive threshold kyun? Different lighting mein local threshold se dark aur light regions separate karna.
- Contour kya hai? Connected shape ki boundary; black corner markers locate karte hain.
- Homography kya hai? Chaar points ki correspondence se tilted sheet ko seedha karna.
- Bubble ka answer kesay detect hota hai? Bubble ke andar aur bahar ki intensity compare karke fill density nikalte hain.
- Multiple marks? Do ya zyada strong marks hon to zero aur review flag.
- Training kyun nahi? Template geometry aur classical CV rules known hain; learned model ki zaroorat nahi.
- Limitation? Template-specific hai, cut-off corners aur severe blur mein rescan karna hota hai.

## 10. Conclusion
ExamVision integrates a clear classical-CV pipeline with a usable assessment workflow. The interactive output makes the project suitable for a live demonstration while keeping limitations and manual verification explicit.


## Update: official key upload and classroom batch evaluation
The current interface reads a marked answer key via OMR or a structured CSV/TXT key, rejects ambiguous entries, and locks evaluation until a valid key is uploaded. Up to 100 student sheets can be queued; images are processed sequentially, with progress, per-student review, local result storage and batch CSV export. Browser validation of 50 generated sheets matched every expected score. The hosted edition uses OpenCV.js, while the localhost Python server runs the equivalent Python/OpenCV algorithm.


## Update v2.0: board examination system
Version 2.0 upgrades ExamVision from a classroom grader to an examination-board
(BISE-style) system: board/session/class/subject/centre setup persisted on the
device; percentage, letter grade and Pass/Fail (configurable pass mark, default
33%) computed identically by the Python and browser engines; merit positions per
batch; printable board-headed result cards; a gazette/merit-list page with CSV
export; and richer analytics (highest/lowest/average/median, pass percentage,
grade distribution, question difficulty). The interface was redesigned in a deep
navy + gold board theme with a print stylesheet, remaining fully offline with no
new dependencies. All v1 workflows (key upload, 100-sheet batch, sheet designer,
history, CV pipeline, 16/20 demo) are preserved.


## Update v3.0: animated fully functional tool

Version 3.0 turns the board system into a complete examiner's tool without
changing the computer-vision grading core. A dashboard home (animated stats,
quick actions, recent results, system status) fronts new modules: a student
roster with CSV import/export and filename-to-roll auto-matching; reusable
exam profiles; a click-to-edit answer-key editor with manual key creation and
validation; results management (search/filter/sort/multi-select, per-student
detail with override, print single/all cards, Excel CSV, copy summary);
batch queue reordering and retry-failed; analytics upgrades (score histogram,
pass/fail donut, top-3 podium, analytics export); a settings page with
dark/light theme, animation/confetti preferences, storage meter and full JSON
backup/restore; an in-app teacher guide with keyboard shortcuts; and PWA
offline support via a service worker. The UI is animated throughout (page
transitions, staggered cards, animated counters/charts, toasts, modals,
loading states, confetti) with `prefers-reduced-motion` respected and a mobile
bottom navigation bar. Automated tests: 22 passing, including v3 asset and
UI-marker checks; headless-Chrome visual verification covers dashboard
(light/dark), grading, gazette, analytics, roster/settings and mobile layouts,
with the demo still grading 16/20 = 80%, Grade A, Pass.

## Update v4.0: camera scan, QR identity, Urdu UI, multi-subject DMC

Version 4.0 adds four board-workflow capabilities on top of the v3 tool.
(1) **Camera live scan**: `getUserMedia` capture (rear camera preferred) with
an alignment-guide overlay; the existing OpenCV marker `locate()` runs on
downscaled preview frames and auto-captures after consecutive stable
detections, with manual capture, torch control where the device supports it,
retake/accept flow, and explicit permission-denied/no-camera guidance.
(2) **QR student auto-identification**: generated sheets can embed a QR code
(roll number, name, exam) in the header, clear of markers, layout bits and
bubbles; a whole roster's personal sheets export as one PDF. OpenCV
`QRCodeDetector` in both the Python and browser engines decodes identity on
upload, camera scan and grading (`/api/identity` in Python mode), auto-filling
name and roll number; the QR encoder is vendored locally (MIT). Sheets without
QR grade identically to before (regression-tested).
(3) **Urdu/English toggle**: full main-interface Urdu translation with RTL
layout, persisted, for local board/school staff.
(4) **Multi-subject DMC**: saved results aggregate per student across subjects
(matched by roll number, latest result per subject) into a board-style
Detailed Marks Certificate with grand total, overall percentage/grade,
per-subject pass flags, class position, print (single/all) and CSV export;
aggregation is implemented identically in Python and JavaScript and unit
tested. Automated tests: 28 passing, including QR round-trip identity,
no-QR regression and DMC aggregation. Real-camera behaviour and physical
print-and-photograph validation remain the final manual checks.

## Update v4.1: handwritten roll-number OCR

Version 4.1 reads the student's roll number from handwriting, closing the
identity loop for plain (non-QR) sheets. Generated templates print a row of
digit boxes (4–8, default 6) in the header; the student writes one digit per
box. After the usual marker registration and perspective warp, each box is
cropped at fixed sheet coordinates and processed by a classical pipeline:
(1) Otsu thresholding, capped relative to paper brightness so faint pencil
still registers while blank boxes (low contrast / low ink ratio) are
detected as empty; (2) connected-component cleanup removing specks and
box-border remnants; (3) ink bounding-box extraction, square padding,
resize to 20×20 and centroid centering — making the feature invariant to
digit position and size inside the box; (4) distance-weighted k-nearest
neighbours (k=5) over 400 prototype feature vectors (40 per digit). The
prototypes are synthetic: handwriting-style stroke templates (multiple
variants per digit, e.g. crossed 7, open/closed 4) plus several system
fonts, augmented with rotation, slant, thickness, jitter, blur, downscale
and JPEG artifacts, reduced by greedy farthest-point selection and embedded
4-bit-packed (~107 KB) in both the Python and browser engines — no external
dataset, ML API or network call. Confidence is the winning digit's share of
the distance-weighted vote; digits under 60% are flagged for teacher review
with cropped thumbnails, so the system never silently trusts a doubtful
reading. Identity resolution is QR code first, then handwritten OCR
(matched against the roster to auto-fill the name), then filename/manual
entry; sheets without digit boxes return no OCR result and grade exactly as
before (regression-tested).

Validation (`tests/ocr_validation.py`): 72 synthetic sheets whose digits use
fonts/styles held out of prototype training, degraded by perspective warp,
blur, shadow gradient, noise+JPEG and a simulated desk photo, read through
the full grading pipeline: 97.7% digit accuracy and 93.1%
full 6-digit roll accuracy (per-condition table in
`demo/ocr_validation_results.txt`). This is a synthetic proxy: real
handwriting varies more than the generator, so a physical
print/hand-fill/phone-photo test remains required, and low-confidence
flagging plus manual override are the safety net until then. Automated
tests: 33 passing, including OCR known-roll, blank-box, old-sheet and
QR-priority cases.

## Update v4.2: dashboard control room

Version 4.2 rebuilds the dashboard into an examination control room: a
greeting header with date and current exam profile, a review queue that
surfaces ambiguous/multiple bubbles and low-confidence handwritten OCR
rolls for teacher verification, class performance trend and subject-wise
comparison charts, top-student and needs-attention lists, a recent
activity timeline and a system-health card (engine, QR/OCR/manual
identity counts, average OCR confidence, storage). It also fixes
recent-result ordering (now newest first), dashboard empty states
(sample-data action) and mobile crowding. All figures derive from the
same locally saved results; no data leaves the device.

## Update v4.3: notifications centre

Version 4.3 replaces the dashboard Review Queue card with a Notifications
centre in the same slot. Events generated by the real workflow — grading or
batch completion, a sheet needing teacher review (ambiguous/multiple
bubbles or low-confidence handwritten OCR roll), QR/OCR identity detection,
sample-data loading, backup export/import, settings changes and a
welcome/update notice on version change — are stored locally (capped at 50,
de-duplicated per result) and shown newest-first with type icons, relative
times and unread markers; the unread count also badges a header bell.
Clicking a review/identity notification opens that student's detail view,
so no review information is lost (result flags and the Review-items KPI
remain). Mark-all-read and clear-all are provided. An optional browser
notifications toggle (panel and Settings) requests Notification permission
only when switched on and fires system alerts for grading-complete and
review-needed events, with denied/unsupported states explained in English
and Urdu; all notification templates and relative times are translated for
the Urdu RTL interface. No data leaves the device.
