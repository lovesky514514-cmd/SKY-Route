# v0.6.0 · StudyPlanner 完整底座融合

2026-12-04. Local baseline `436b34a` imported all 52 files from user-supplied StudyPlanner-main.zip (archive comment `0bdfeef38335a8e0affd63ba4c52d2723aeb43aa`). Local integration commit `12cfbfd95be48782de762d6f2885c277908f9ec7`, tag v0.6.0.

- Native study workspace retains timetable grid, week/period/room rules, XLSX/HTML/CSV/JSON import, adjustable school times, recurring and long-term tasks, scheduling, focus timer, ledger, backup, profile and onboarding. OCR and desktop modules retained, not revalidated.
- Growth route added as native navigation module. Local model suggests goals; explicit route preview/confirmation, protected achievements, and native task-editor handoff. No automatic task completion or bidirectional sync.
- Tests: StudyPlanner Node 20/20, SKY Route Python 449/449, existing JS 67/67; three upstream browser suites plus route integration's seven groups passed. Local HTTP static resources returned 200. Browser tests used inline production assets with storage/API doubles; actual native-origin navigation blocked by environment. Real OCR, Windows, and model provider tests NOT RUN.
- Hexust original concept attribution and original Apache-2.0 license retained. Upstream repository unchanged.
- Start locally with Node.js 20+ from apps/studyplanner via npm start, port 4186. Source ZIP and Git Bundle delivered in chat. This remote commit records the milestone only; full integrated source and local history not yet pushed. Remote standalone preview remains v0.5.1.
