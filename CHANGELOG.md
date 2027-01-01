# Changelog

All notable changes to ExamVision are documented here.
Format follows [Keep a Changelog](https://keepachangelog.com/); versions follow
[Semantic Versioning](https://semver.org/).

## [4.3.0] — 2027-01-01

Notifications centre replaces the dashboard Review Queue.

### Added
- **Notifications panel** in the former Review Queue slot: newest-first
  list with type icon, title, detail, relative time and unread dot; unread
  count badge on the card and a 🔔 bell with badge in the header.
- Notifications generated from real events: grading/batch complete, sheet
  needs review (ambiguous/multiple bubbles, low-confidence OCR — click opens
  the student detail), QR/OCR identity detected, sample data loaded, backup
  exported/imported, settings change, welcome/update on version change.
  Persisted in localStorage (cap 50, de-duplicated per result), mark-all-read
  and clear-all; clicking marks read and navigates/opens the result.
- **Browser notifications** option (dashboard panel + Settings): requests
  Notification permission only when enabled; system alerts for grading
  complete / review needed; denied and unsupported states handled with
  English/Urdu guidance. Settings also gains a Notifications on/off switch.
- Sample dashboard data seeds sample/review/OCR notifications; Urdu
  translations (including notification templates and relative times) with
  RTL, dark and mobile layouts verified.

### Changed
- Review-needed sheets now surface as notifications (result flags and the
  Review-items KPI remain); version bumped to 4.3.0 everywhere, PWA cache
  `examvision-v4.3.0`.

## [4.2.0] — 2027-01-01

Dashboard overhaul ("dashboard ko sahi kro").

### Added
- Greeting header (Assalam-o-Alaikum, date, current exam profile) with a
  one-click sample dashboard data loader.
- Review queue card: ambiguous/multiple bubbles and low-confidence OCR
  rolls, click-through to the student detail view, "all clear" state.
- Class performance trend and subject-wise comparison charts.
- Top students, needs-attention list, recent activity timeline and a
  system health card (engine, identity sources, OCR confidence, storage).
- Urdu translations for all new dashboard strings.

### Fixed
- Recent results now sort newest-first by date (previously storage order).
- Dashboard empty states are no longer dead ends; they offer sample data.
- Mobile dashboard: compact two-column quick actions, wrapping recent
  items and full-width hero buttons; sidebar subtitle no longer wraps.

## [4.1.0] — 2026-12-31

Handwritten roll-number OCR.

### Added
- **Digit boxes on generated sheets** (4–8, default 6, Sheet-designer toggle
  + length selector, Urdu labels): header row clear of markers, layout bits,
  QR block and bubbles; geometry shared by Python/JS templates.
- **Handwritten roll OCR in both engines** (`vision.read_roll_number`,
  browser `readRollNumber`): box-border detection (older sheets without
  boxes return no OCR and grade identically), per-box crop, Otsu threshold
  capped vs paper brightness, connected-component cleanup, blank-box
  detection by ink ratio/contrast, 20×20 normalization with centroid
  centering, distance-weighted k-NN (k=5) over 400 embedded synthetic
  handwritten prototypes (40/digit, 4-bit packed, ~107 KB base64 per engine;
  `tools/digit_synth.py` + `tools/build_digit_prototypes.py`). Per-digit
  confidence + cropped thumbnails; <60% confidence flagged needs-review.
- **Identity priority QR > OCR > filename/manual**; OCR roll matched to the
  roster for name auto-fill; result detail and queue show identity source
  (QR/OCR/manual) with confidence badge. QR payload exam field truncated so
  long titles cannot make the code too dense to decode.
- **Validation**: `tests/ocr_validation.py` — 72 synthetic sheets with
  held-out fonts/styles and perspective/blur/shadow/noise+JPEG/desk-photo
  degradations through the full pipeline: 97.7% digit accuracy,
  93.1% full-roll accuracy (see `demo/ocr_validation_results.txt`).
  Tests: 33 total (5 new OCR tests).

### Changed
- Version bumped to 4.1.0 across engines, API, UI, PWA cache and docs.

## [4.0.0] — 2026-12-31

Camera scanning, QR identity, Urdu interface and multi-subject DMC.

### Added
- **Camera live scan** (`getUserMedia`, rear camera preferred): live preview
  with alignment-guide overlay, OpenCV marker-detection auto-capture with
  stability check, manual capture, torch toggle where supported,
  retake/accept/scan-another flow, and clear permission-denied / no-camera /
  insecure-context guidance. Tracks stop on close.
- **QR student auto-identification**: optional QR block on generated sheets
  encoding roll number, name and exam; per-student QR sheet PDF for the whole
  roster; QR decoding on upload, camera scan and grading (OpenCV
  `QRCodeDetector` in Python and browser engines; `/api/identity` endpoint);
  identity auto-fills queue/result name and roll number. QR encoder vendored
  locally (qrcode-generator, MIT — see `web/vendor/qrcode-license.txt`).
  Sheets without QR are unaffected.
- **Urdu/English language toggle**: full main-UI Urdu translation with RTL
  layout, persisted preference, settings-page selector.
- **Multi-subject DMC page**: per-student aggregation across subjects by roll
  number, grand total, overall grade/status, per-subject pass flags, class
  position, printable board-style DMC (single/all), CSV export and sample
  multi-subject data. Aggregation logic shared by Python
  (`vision.dmc_aggregate`) and browser (`ExamVision.dmcAggregate`) with tests.
- Tests: QR round-trip/identity, no-QR regression, DMC aggregation, v4 UI
  markers, identity endpoint (28 tests total).

### Changed
- Version bumped to 4.0.0 across engines, API, UI, PWA cache and docs.

## [3.0.0] — 2026-12-31

ExamVision becomes an animated, fully functional examination tool.

### Added
- **Dashboard home**: animated hero statistics, quick actions, recent results,
  system status (engine mode, storage) and dismissible onboarding tips.
- **Student roster**: add/edit/delete, search, CSV import/export, sample roster,
  and automatic matching of uploaded sheet filenames to roll numbers.
- **Exam profiles**: save/load/delete multiple complete exam setups.
- **Answer-key editor**: click-to-edit key grid, manual key creation without
  upload, missing-answer validation with distribution summary, key CSV export.
- **Results management**: search, status/grade filters, sorting, multi-select
  delete, per-student detail modal with question breakdown and manual override,
  print single/all result cards, Excel-friendly CSV, copy summary to clipboard.
- **Batch tools**: queue reordering, status chips, retry-failed-only.
- **Analytics**: animated grade bars, score histogram, pass/fail donut,
  top-3 podium, analytics CSV export and print.
- **Settings page**: dark/light theme (persisted), animations and confetti
  toggles, default pass percentage, storage meter, full JSON backup
  export/import and clear-all-data with confirmation modal.
- **Animated UI**: page transitions, staggered entrances, animated counters,
  shimmer progress, drag-and-drop pulse, toasts, modals (replacing
  alert/confirm), loading bar/chip, batch-completion confetti,
  `prefers-reduced-motion` support, mobile bottom navigation.
- **Help**: step-by-step teacher guide, keyboard shortcuts (1–8, D, T, ?, Esc).
- **PWA**: favicon, web app manifest and offline service worker
  (relative paths; GitHub Pages subpath and localhost safe).
- Template designer: live preview on setup change and print-N-blank-sheets.

### Changed
- Version bumped to 3.0.0 across Python engine, `/api/meta`, browser engine,
  UI and documentation. Grading behaviour and result fields unchanged.

## [2.0.0] — 2026-12-31

ExamVision grows from a classroom OMR grader into a board-examination
(BISE-style) assessment system.

### Added
- **Board & exam setup**: board/institution name, exam session & year,
  class/grade level, subject and exam centre code — persisted locally and
  printed on result cards, the gazette and all CSV exports.
- **Board-style results**: percentage, letter grade (A+ ≥90%, A ≥80%, B ≥70%,
  C ≥60%, D ≥50%, E ≥33%, F <33%) and Pass/Fail status against a configurable
  pass percentage (default 33%, BISE-style).
- **Merit positions** within a batch (ties share a position), a printable
  **gazette / merit-list** page with summary statistics, and merit-list CSV
  export.
- **Printable result cards** with board header, session, class, subject,
  centre code, roll number and merit position.
- **Richer analytics**: highest/lowest/average/median percentage, overall pass
  percentage, grade-distribution chart (pure CSS bars) and question-wise
  difficulty analysis flagging hard/moderate/easy questions.
- **Backend parity**: `vision.evaluate()` and the browser engine now return
  `percentage`, `grade`, `passed`, `status` and `pass_percentage`; new
  `GET /api/meta` endpoint exposes version, grade bands and defaults.
- `CHANGELOG.md`; professional README rewrite.

### Changed
- **Premium UI redesign**: deep navy + gold board/enterprise theme, stat-card
  dashboard, responsive layout and a dedicated print stylesheet for result
  cards and the gazette. Still fully offline — no CDNs or new dependencies.
- CSV exports now include board identity, position, grade, status and pass
  percentage columns.
- Manual review overrides now recalculate grade, Pass/Fail and merit position
  immediately.
- Version bumped to **v2.0.0** across UI, API and documentation.

### Preserved
- All v1 workflows and element IDs: answer-key upload, 100-sheet queue with
  progress, batch CSV export, sheet designer, history/analytics, CV pipeline
  page and the 16/20 sample demo.

## [1.0.0] — 2026-12-31

### Added
- Initial release: OpenCV OMR engine (`vision.py`), local HTTP server
  (`server.py`), browser OpenCV.js edition, official answer-key upload
  (image/CSV/TXT), up to 100 sheets per batch, negative marking,
  blank/multiple/ambiguous detection, perspective correction, analytics,
  CSV export, printable templates and sample test packs.
