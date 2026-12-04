# v0.8.0 · 任务关联与证据回流

2026-12-04. Local commit `bd8c2b0`, tag `v0.8.0`. Web/PWA architecture and StudyPlanner UI retained.

- Stable routeNodeId links native study tasks and actual recorded sessions. Explicit save, cancellation without mutation, repeated opening edits existing linked task. No automatic matching of old notes, no automatic milestone completion. Deduplicate session IDs and exclude conflicting records. Archived directions preserve linked task records.
- Original Intent Lite weights unchanged; deterministic profile hints extract explicit semester, week and weekly hours. Ambiguous or negative direction requires confirmation. No new accuracy claim.
- Tests: Python 449/449, JS/Web 103/103 (31 new), StudyPlanner Node 20/20; total 572. Web inline browser eight groups passed, including virtual clock evidence, archived direction and 390px width. Storage/API substitutes; real HTTPS, IndexedDB, installed PWA, OCR and native WeChat NOT RUN. An initial test locator matched prerequisite text; exact title selector fixed the test.
- School-specific curriculum and real student language data still needed. Source and static deployment ZIP delivered in chat. This remote commit is a milestone record, not a full source sync. Hexust attribution retained.