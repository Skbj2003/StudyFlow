# StudyFlow – Offline-First System Architecture

## 1. Architectural Principles

1. **Local SQLite as Primary Source of Truth**: All core modules (Dashboard, Day Planner, Study Tracker, Subjects, Analytics, Examinations, Desktop Sticky Note, and Settings) operate completely offline against SQLite.
2. **Dual-Driver SQLite Execution**:
   - **Native Desktop (`tauri-sqlite`)**: Executes against `%APPDATA%\com.studyflow.desktop\studyflow.db` via `@tauri-apps/plugin-sql`.
   - **Web/Node Test Runtime (`wasm-sqlite`)**: Executes identical SQL statements and transactions against `sql.js` (SQLite compiled to WebAssembly), persisted to `IndexedDB`.
3. **Repository Pattern Isolation**: UI components interact with Zustand (`src/store/useAppStore.ts`), which delegates persistence exclusively to modular repositories (`src/services/database/repositories/*`).
4. **Wall-Clock Timestamp Timer Engine**: Active timers persist `started_at_ms`, `paused_at_ms`, `accumulated_paused_ms`, and `session_token` in SQLite `active_timer_state`. Elapsed time is derived from timestamps rather than `setInterval` counters, eliminating drift while minimized and enabling automatic crash recovery.

## 2. Cloud Backup & Extensibility

`CloudBackupProvider` (`src/services/backup/backupService.ts`) decouples backup/restore orchestration from specific cloud APIs:
- `GoogleDriveBackupProvider` is registered by default (supporting OAuth 2.0 Client ID popup sign-in or Bearer token authentication).
- `CloudProviderRegistry` allows adding a `OneDriveBackupProvider` later without modifying `syncService.ts` or SQLite restore logic.
- Every backup bundle carries a schema version and a SHA-256 payload checksum verified prior to atomic SQLite restoration.
