# StudyFlow – Relational SQLite Schema & Migration Guide

StudyFlow stores all user study records locally in SQLite (`studyflow.db`). Foreign keys (`PRAGMA foreign_keys = ON`) and transactional writes ensure referential integrity across sessions and application restarts.

## Schema Migrations

- **v1 (`001_initial.sql`)**: Creates `subjects`, `topics`, `examinations`, `tasks`, `study_sessions`, `active_timer_state`, `daily_goals`, `app_settings`, `sync_metadata`, and `backup_history` plus performance indexes.
- **v2 (`002_exam_prep_and_sync.sql`)**: Adds `preparation_percent` to `examinations` and `file_name` metadata to `backup_history`.

## Entity Reference

| Table | Primary Key | Key Relationships & Guarantees |
| --- | --- | --- |
| `subjects` | `id` (`TEXT`) | Parent entity for courses, target hours, and color tags |
| `topics` | `id` (`TEXT`) | `subject_id -> subjects(id) ON DELETE CASCADE` |
| `examinations` | `id` (`TEXT`) | `subject_id -> subjects(id) ON DELETE CASCADE` |
| `tasks` | `id` (`TEXT`) | `subject_id -> subjects(id) ON DELETE SET NULL`, `examination_id -> examinations(id) ON DELETE SET NULL` |
| `study_sessions` | `id` (`TEXT`) | `subject_id -> subjects(id) ON DELETE CASCADE`, `UNIQUE(client_token)` for idempotent deduplication |
| `active_timer_state` | `id` (`INTEGER`, `CHECK id = 1`) | Singleton crash-recovery row storing wall-clock timestamps |
| `daily_goals` | `goal_date` (`TEXT`) | Per-day study minute target records |
| `app_settings` | `key` (`TEXT`) | JSON-encoded key-value user preferences |
| `sync_metadata` | `key` (`TEXT`) | Checksum and watermark metadata for cloud backup/sync |
| `backup_history` | `id` (`TEXT`) | Audit trail of `pending`, `uploaded`, `failed`, and `restored` backups |
