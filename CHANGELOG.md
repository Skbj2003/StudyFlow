# Changelog

## [1.0.0] - 2026-12-14

### Added
- **Offline-First SQLite Engine**: Native Tauri SQLite (`studyflow.db`) + WASM SQLite (`sql.js`) fallback with versioned schema migrations (`v1`, `v2`) and modular repositories.
- **Dashboard**: Real-time statistics, circular daily target ring, weekly Recharts bar chart, subject distribution donut chart, today's schedule, quick actions, and exam countdowns.
- **Day Planner**: Vertical `06:00–23:00` schedule, drag-and-drop hour rescheduling, 5 task statuses, Planned vs Actual recorded hours, and automatic carryover of unfinished tasks.
- **Study Tracker**: Drift-free wall-clock Stopwatch, Countdown timer with desktop notifications and audio chime, Manual session entry, crash-safe `active_timer_state` recovery, and `client_token` deduplication.
- **Subject & Examination Management**: Course progress cards, dedicated subject detail views with topic checklists, exam countdowns, readiness tracking, and linked revision tasks.
- **Productivity Analytics**: Daily/weekly/monthly trends, Planned vs Actual chart, 52-week GitHub-style consistency heatmap, and transparent 5-factor Productivity Index.
- **Desktop Sticky Note**: Native frameless always-on-top Windows sticky widget with 6 stationery/dark-glass themes, circular task checklist, lined scratchpad, mini timer, and live cross-window sync.
- **Cloud Backup & Local Export**: Optional Google Drive versioned SHA-256 backup/restore, offline pending queue, local JSON snapshot export/restore, and CSV session export.
