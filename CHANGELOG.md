# Changelog

All notable changes to ExamVision are documented here.
Format follows [Keep a Changelog](https://keepachangelog.com/); versions follow
[Semantic Versioning](https://semver.org/).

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
