# Changelog

All notable changes to ExamVision are documented here.
Format follows [Keep a Changelog](https://keepachangelog.com/); versions follow
[Semantic Versioning](https://semver.org/).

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
