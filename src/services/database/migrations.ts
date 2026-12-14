export interface SqlMigration {
  version: number;
  description: string;
  statements: string[];
}

export const SQL_MIGRATIONS: SqlMigration[] = [
  {
    version: 1,
    description: 'create_initial_studyflow_schema',
    statements: [
      `CREATE TABLE IF NOT EXISTS subjects (
        id TEXT PRIMARY KEY NOT NULL,
        name TEXT NOT NULL,
        description TEXT NOT NULL DEFAULT '',
        color TEXT NOT NULL DEFAULT '#3B82F6',
        target_hours REAL NOT NULL DEFAULT 0,
        archived INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );`,
      `CREATE TABLE IF NOT EXISTS topics (
        id TEXT PRIMARY KEY NOT NULL,
        subject_id TEXT NOT NULL,
        title TEXT NOT NULL,
        is_completed INTEGER NOT NULL DEFAULT 0,
        completed_at TEXT,
        sort_order INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL,
        FOREIGN KEY (subject_id) REFERENCES subjects(id) ON DELETE CASCADE
      );`,
      `CREATE INDEX IF NOT EXISTS idx_topics_subject_id ON topics(subject_id);`,
      `CREATE TABLE IF NOT EXISTS examinations (
        id TEXT PRIMARY KEY NOT NULL,
        subject_id TEXT NOT NULL,
        title TEXT NOT NULL,
        exam_date TEXT NOT NULL,
        exam_time TEXT,
        location TEXT NOT NULL DEFAULT '',
        notes TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        FOREIGN KEY (subject_id) REFERENCES subjects(id) ON DELETE CASCADE
      );`,
      `CREATE INDEX IF NOT EXISTS idx_examinations_exam_date ON examinations(exam_date);`,
      `CREATE INDEX IF NOT EXISTS idx_examinations_subject_id ON examinations(subject_id);`,
      `CREATE TABLE IF NOT EXISTS tasks (
        id TEXT PRIMARY KEY NOT NULL,
        subject_id TEXT,
        examination_id TEXT,
        title TEXT NOT NULL,
        description TEXT NOT NULL DEFAULT '',
        notes TEXT NOT NULL DEFAULT '',
        scheduled_date TEXT NOT NULL,
        start_time TEXT,
        end_time TEXT,
        planned_minutes INTEGER NOT NULL DEFAULT 0,
        priority TEXT NOT NULL DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'urgent')),
        status TEXT NOT NULL DEFAULT 'upcoming' CHECK (status IN ('upcoming', 'in_progress', 'completed', 'pending', 'cancelled')),
        completed_at TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        FOREIGN KEY (subject_id) REFERENCES subjects(id) ON DELETE SET NULL,
        FOREIGN KEY (examination_id) REFERENCES examinations(id) ON DELETE SET NULL
      );`,
      `CREATE INDEX IF NOT EXISTS idx_tasks_scheduled_date ON tasks(scheduled_date);`,
      `CREATE INDEX IF NOT EXISTS idx_tasks_subject_id ON tasks(subject_id);`,
      `CREATE INDEX IF NOT EXISTS idx_tasks_status ON tasks(status);`,
      `CREATE TABLE IF NOT EXISTS study_sessions (
        id TEXT PRIMARY KEY NOT NULL,
        subject_id TEXT NOT NULL,
        task_id TEXT,
        mode TEXT NOT NULL CHECK (mode IN ('stopwatch', 'countdown', 'manual')),
        session_date TEXT NOT NULL,
        start_time TEXT NOT NULL,
        end_time TEXT NOT NULL,
        duration_seconds INTEGER NOT NULL CHECK (duration_seconds >= 0),
        notes TEXT NOT NULL DEFAULT '',
        client_token TEXT UNIQUE,
        created_at TEXT NOT NULL,
        FOREIGN KEY (subject_id) REFERENCES subjects(id) ON DELETE CASCADE,
        FOREIGN KEY (task_id) REFERENCES tasks(id) ON DELETE SET NULL
      );`,
      `CREATE INDEX IF NOT EXISTS idx_study_sessions_date ON study_sessions(session_date);`,
      `CREATE INDEX IF NOT EXISTS idx_study_sessions_subject_id ON study_sessions(subject_id);`,
      `CREATE INDEX IF NOT EXISTS idx_study_sessions_task_id ON study_sessions(task_id);`,
      `CREATE TABLE IF NOT EXISTS active_timer_state (
        id INTEGER PRIMARY KEY CHECK (id = 1),
        subject_id TEXT,
        task_id TEXT,
        mode TEXT NOT NULL CHECK (mode IN ('stopwatch', 'countdown')),
        status TEXT NOT NULL CHECK (status IN ('running', 'paused')),
        started_at_ms INTEGER NOT NULL,
        paused_at_ms INTEGER,
        accumulated_paused_ms INTEGER NOT NULL DEFAULT 0,
        target_duration_ms INTEGER,
        notes TEXT NOT NULL DEFAULT '',
        session_token TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );`,
      `CREATE TABLE IF NOT EXISTS daily_goals (
        goal_date TEXT PRIMARY KEY NOT NULL,
        target_minutes INTEGER NOT NULL DEFAULT 240,
        notes TEXT NOT NULL DEFAULT '',
        updated_at TEXT NOT NULL
      );`,
      `CREATE TABLE IF NOT EXISTS app_settings (
        key TEXT PRIMARY KEY NOT NULL,
        value TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );`,
      `CREATE TABLE IF NOT EXISTS sync_metadata (
        key TEXT PRIMARY KEY NOT NULL,
        value TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );`,
      `CREATE TABLE IF NOT EXISTS backup_history (
        id TEXT PRIMARY KEY NOT NULL,
        provider TEXT NOT NULL,
        remote_file_id TEXT,
        backup_version INTEGER NOT NULL,
        file_size_bytes INTEGER NOT NULL DEFAULT 0,
        checksum TEXT NOT NULL DEFAULT '',
        status TEXT NOT NULL CHECK (status IN ('pending', 'uploaded', 'failed', 'restored')),
        error_message TEXT,
        created_at TEXT NOT NULL
      );`,
    ],
  },
  {
    version: 2,
    description: 'add_exam_preparation_and_backup_filename',
    statements: [
      `ALTER TABLE examinations ADD COLUMN preparation_percent INTEGER NOT NULL DEFAULT 0;`,
      `ALTER TABLE backup_history ADD COLUMN file_name TEXT NOT NULL DEFAULT '';`,
    ],
  },
];

export const LATEST_SCHEMA_VERSION = SQL_MIGRATIONS[SQL_MIGRATIONS.length - 1].version;
