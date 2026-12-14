import type {
  BackupRecord,
  BackupStatus,
  CloudProviderId,
  DailyGoal,
  Examination,
  StudyMode,
  StudySession,
  StudyTask,
  Subject,
  TaskPriority,
  TaskStatus,
  Topic,
} from '@/types/domain';

export function mapSubjectRow(row: Record<string, unknown>): Subject {
  return {
    id: String(row.id),
    name: String(row.name),
    description: String(row.description ?? ''),
    color: String(row.color ?? '#3B82F6'),
    targetHours: Number(row.target_hours ?? 0),
    archived: Boolean(Number(row.archived ?? 0)),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

export function mapTopicRow(row: Record<string, unknown>): Topic {
  return {
    id: String(row.id),
    subjectId: String(row.subject_id),
    title: String(row.title),
    isCompleted: Boolean(Number(row.is_completed ?? 0)),
    completedAt: row.completed_at ? String(row.completed_at) : null,
    sortOrder: Number(row.sort_order ?? 0),
    createdAt: String(row.created_at),
  };
}

export function mapTaskRow(row: Record<string, unknown>): StudyTask {
  return {
    id: String(row.id),
    subjectId: row.subject_id ? String(row.subject_id) : null,
    examinationId: row.examination_id ? String(row.examination_id) : null,
    title: String(row.title),
    description: String(row.description ?? ''),
    notes: String(row.notes ?? ''),
    scheduledDate: String(row.scheduled_date),
    startTime: row.start_time ? String(row.start_time) : null,
    endTime: row.end_time ? String(row.end_time) : null,
    plannedMinutes: Number(row.planned_minutes ?? 0),
    priority: (row.priority as TaskPriority) ?? 'medium',
    status: (row.status as TaskStatus) ?? 'upcoming',
    completedAt: row.completed_at ? String(row.completed_at) : null,
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

export function mapSessionRow(row: Record<string, unknown>): StudySession {
  return {
    id: String(row.id),
    subjectId: String(row.subject_id),
    taskId: row.task_id ? String(row.task_id) : null,
    mode: (row.mode as StudyMode) ?? 'stopwatch',
    sessionDate: String(row.session_date),
    startTime: String(row.start_time),
    endTime: String(row.end_time),
    durationSeconds: Number(row.duration_seconds ?? 0),
    notes: String(row.notes ?? ''),
    clientToken: String(row.client_token ?? row.id),
    createdAt: String(row.created_at),
  };
}

export function mapExamRow(row: Record<string, unknown>): Examination {
  return {
    id: String(row.id),
    subjectId: String(row.subject_id),
    title: String(row.title),
    examDate: String(row.exam_date),
    examTime: row.exam_time ? String(row.exam_time) : null,
    location: String(row.location ?? ''),
    notes: String(row.notes ?? ''),
    preparationPercent: Math.min(100, Math.max(0, Number(row.preparation_percent ?? 0))),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

export function mapDailyGoalRow(row: Record<string, unknown>): DailyGoal {
  return {
    goalDate: String(row.goal_date),
    targetMinutes: Number(row.target_minutes ?? 240),
    notes: String(row.notes ?? ''),
    updatedAt: String(row.updated_at),
  };
}

export function mapBackupRow(row: Record<string, unknown>): BackupRecord {
  return {
    id: String(row.id),
    provider: (row.provider as CloudProviderId) ?? 'google_drive',
    remoteFileId: row.remote_file_id ? String(row.remote_file_id) : null,
    fileName: String(row.file_name ?? ''),
    backupVersion: Number(row.backup_version ?? 1),
    fileSizeBytes: Number(row.file_size_bytes ?? 0),
    checksum: String(row.checksum ?? ''),
    status: (row.status as BackupStatus) ?? 'uploaded',
    errorMessage: row.error_message ? String(row.error_message) : null,
    createdAt: String(row.created_at),
  };
}
