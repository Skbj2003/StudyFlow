# StudyFlow

**StudyFlow** is an offline-first personal study planner, focus session tracker, productivity analytics suite, and desktop sticky-note companion built for university students preparing for examinations.

Built with **Tauri 2**, **React 19**, **TypeScript**, **Tailwind CSS**, **Recharts**, **Zustand**, and **SQLite**.

---

## Key Highlights

- **100% Offline-First SQLite Architecture**: Every subject, topic, task, study session, daily target, examination, and preference is persisted locally in SQLite (`studyflow.db`). Internet access is never required for core operations.
- **Desktop Sticky Note Widget**: Pop out a frameless, always-on-top Windows 11 rounded sticky note with 6 curated stationery & dark-glass palettes (**Honey Cream**, **Matcha Sage**, **Lavender Mist**, **Rose Quartz**, **Sky Breeze**, **Midnight Glass**), live mini timer controls, circular task checkboxes, and a lined study scratchpad—synced in real time with the main dashboard.
- **Time-Blocked Day Planner**: Plan `06:00–23:00` schedules with drag-and-drop rescheduling, 5 task statuses, side-by-side Planned vs Actual recorded hours, and automatic carryover for unfinished tasks from earlier days.
- **Crash-Safe Study Tracker**: Timestamp-accurate Stopwatch, Countdown Timer (with desktop notifications & triad chime), and Manual Entry. Active sessions persist to `active_timer_state` in SQLite and recover automatically after restarts without drift or duplicate commits.
- **Transparent Productivity Analytics**: Daily, weekly, and 30-day study trends, Planned vs Actual comparison charts, subject breakdown, a 52-week GitHub-style consistency heatmap, and a transparent 5-factor **Productivity Index**.
- **Examination Readiness**: Live day countdowns, preparation progress sliders, and linked revision tasks.
- **Safe Cloud & Local Backups**: Optional Google Drive versioned backups (extensible to OneDrive), offline pending backup queueing, SHA-256 checksum verification prior to atomic SQLite restoration, plus offline `.json` and `.csv` exports.

---

## Project Structure

```text
src/
  components/
    analytics/       # 52-week heatmap & 5-factor productivity gauge
    common/          # Card, Button, Badge, Modal, ProgressIndicators, EmptyState
    dashboard/       # Welcome header, stat cards, Recharts widgets, today's schedule
    examinations/    # Exam & revision task modals
    layout/          # AppShell, collapsible Sidebar, TopBar
    planner/         # TaskEditorModal & UnfinishedTasksBanner
    settings/        # Safe backup restore confirmation modal
    sticky/          # Native Windows DesktopStickyNote, themes & scratchpad
    subjects/        # SubjectCard & SubjectDetailView
    tracker/         # ManualSessionForm & SessionHistoryList
  hooks/             # Wall-clock ticker, theme sync, online backup reconnection
  pages/             # Dashboard, DayPlanner, StudyTracker, Subjects, Analytics, Examinations, Settings
  services/
    analytics/       # Dashboard metrics, streak calculator, heatmap builder, productivity engine
    backup/          # SHA-256 checksum validator, CSV exporter, Google Drive provider
    database/        # Dual SQLite client, migrations (v1+v2), row mappers, 9 repositories
    desktop/         # Tauri multi-window sticky note & cross-window event sync
    notifications/   # Desktop notifications & Web Audio chime synthesizer
    synchronization/ # Pending offline backup queue & scheduled sync manager
  store/             # Zustand application store
  types/             # Domain entity & tracking TypeScript interfaces
  utils/             # Date keys, time formatters, validation, constants
src-tauri/
  capabilities/      # Tauri v2 window, SQL, FS, notification & dialog permissions
  icons/             # Windows .ico and high-DPI .png bundle icons
  migrations/        # Versioned SQLite schema migrations
  src/               # Tauri runner, single-instance handler & async sticky-note window commands
tests/               # Unit & SQLite integration test suites
docs/                # Architecture, SQLite schema & Desktop Sticky Note documentation
```

---

## Getting Started

### Prerequisites
- **Node.js** `22+` and **npm** `10+`
- **Rust** (`1.85+`) and a Windows C/C++ linker (Visual Studio C++ Build Tools or MSYS2 UCRT64 `gcc`) for compiling native Windows `.exe` builds

### Development & Verification

```bash
# Install dependencies
npm install

# Run TypeScript typecheck
npm run typecheck

# Run automated unit & SQLite integration tests
npm test

# Start frontend preview server
npm run dev

# Build standalone native Windows executable
npx tauri build --no-bundle
```

---

## License

Released under the [MIT License](./LICENSE).
