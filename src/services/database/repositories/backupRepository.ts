import { mapBackupRow } from '@/services/database/mappers';
import type { SqlExecutor } from '@/services/database/sqliteClient';
import type {
  AppSettings,
  BackupRecord,
  BackupStatus,
  CloudProviderId,
  DailyGoal,
  Examination,
  StudySession,
  StudyTask,
  Subject,
  Topic,
} from '@/types/domain';

export function createBackupRepository(clientProvider: () => Promise<SqlExecutor>) {
  return {
    async listHistory(): Promise<BackupRecord[]> {
      const db = await clientProvider();
      const rows = await db.select(
        'SELECT * FROM backup_history ORDER BY created_at DESC LIMIT 50;'
      );
      return rows.map(mapBackupRow);
    },

    async logRecord(input: {
      provider: CloudProviderId;
      remoteFileId: string | null;
      fileName: string;
      backupVersion: number;
      fileSizeBytes: number;
      checksum: string;
      status: BackupStatus;
      errorMessage?: string | null;
    }): Promise<BackupRecord> {
      const db = await clientProvider();
      const record: BackupRecord = {
        id: crypto.randomUUID(),
        provider: input.provider,
        remoteFileId: input.remoteFileId,
        fileName: input.fileName,
        backupVersion: input.backupVersion,
        fileSizeBytes: input.fileSizeBytes,
        checksum: input.checksum,
        status: input.status,
        errorMessage: input.errorMessage ?? null,
        createdAt: new Date().toISOString(),
      };
      await db.execute(
        `INSERT INTO backup_history (
          id, provider, remote_file_id, file_name, backup_version,
          file_size_bytes, checksum, status, error_message, created_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10);`,
        [
          record.id,
          record.provider,
          record.remoteFileId,
          record.fileName,
          record.backupVersion,
          record.fileSizeBytes,
          record.checksum,
          record.status,
          record.errorMessage,
          record.createdAt,
        ]
      );
      return record;
    },

    async nextBackupVersion(): Promise<number> {
      const db = await clientProvider();
      const rows = await db.select<{ max_v: number | null }>(
        'SELECT MAX(backup_version) as max_v FROM backup_history;'
      );
      return Number(rows[0]?.max_v ?? 0) + 1;
    },

    async restoreSnapshot(payload: {
      subjects: Subject[];
      topics: Topic[];
      examinations: Examination[];
      tasks: StudyTask[];
      studySessions: StudySession[];
      dailyGoals: DailyGoal[];
      settings?: Partial<AppSettings>;
    }): Promise<void> {
      const db = await clientProvider();
      await db.transaction(async (tx) => {
        await tx.execute('DELETE FROM study_sessions;');
        await tx.execute('DELETE FROM tasks;');
        await tx.execute('DELETE FROM topics;');
        await tx.execute('DELETE FROM examinations;');
        await tx.execute('DELETE FROM subjects;');
        await tx.execute('DELETE FROM daily_goals;');

        for (const s of payload.subjects) {
          await tx.execute(
            `INSERT INTO subjects (id, name, description, color, target_hours, archived, created_at, updated_at)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8);`,
            [s.id, s.name, s.description, s.color, s.targetHours, s.archived ? 1 : 0, s.createdAt, s.updatedAt]
          );
        }

        for (const t of payload.topics) {
          await tx.execute(
            `INSERT INTO topics (id, subject_id, title, is_completed, completed_at, sort_order, created_at)
             VALUES ($1, $2, $3, $4, $5, $6, $7);`,
            [t.id, t.subjectId, t.title, t.isCompleted ? 1 : 0, t.completedAt, t.sortOrder, t.createdAt]
          );
        }

        for (const e of payload.examinations) {
          await tx.execute(
            `INSERT INTO examinations (
              id, subject_id, title, exam_date, exam_time, location, notes, preparation_percent, created_at, updated_at
            ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10);`,
            [
              e.id,
              e.subjectId,
              e.title,
              e.examDate,
              e.examTime,
              e.location,
              e.notes,
              e.preparationPercent ?? 0,
              e.createdAt,
              e.updatedAt,
            ]
          );
        }

        for (const task of payload.tasks) {
          await tx.execute(
            `INSERT INTO tasks (
              id, subject_id, examination_id, title, description, notes,
              scheduled_date, start_time, end_time, planned_minutes,
              priority, status, completed_at, created_at, updated_at
            ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15);`,
            [
              task.id,
              task.subjectId,
              task.examinationId,
              task.title,
              task.description,
              task.notes,
              task.scheduledDate,
              task.startTime,
              task.endTime,
              task.plannedMinutes,
              task.priority,
              task.status,
              task.completedAt,
              task.createdAt,
              task.updatedAt,
            ]
          );
        }

        for (const sess of payload.studySessions) {
          await tx.execute(
            `INSERT INTO study_sessions (
              id, subject_id, task_id, mode, session_date,
              start_time, end_time, duration_seconds, notes, client_token, created_at
            ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11);`,
            [
              sess.id,
              sess.subjectId,
              sess.taskId,
              sess.mode,
              sess.sessionDate,
              sess.startTime,
              sess.endTime,
              sess.durationSeconds,
              sess.notes,
              sess.clientToken,
              sess.createdAt,
            ]
          );
        }

        for (const g of payload.dailyGoals) {
          await tx.execute(
            `INSERT INTO daily_goals (goal_date, target_minutes, notes, updated_at)
             VALUES ($1, $2, $3, $4);`,
            [g.goalDate, g.targetMinutes, g.notes, g.updatedAt]
          );
        }

        if (payload.settings) {
          const now = new Date().toISOString();
          const safeKeys: Array<keyof AppSettings> = [
            'userName',
            'theme',
            'dailyTargetMinutes',
            'weeklyTargetMinutes',
            'defaultCountdownMinutes',
            'shortBreakMinutes',
            'notificationsEnabled',
            'soundEnabled',
          ];
          for (const key of safeKeys) {
            const val = payload.settings[key];
            if (val !== undefined) {
              await tx.execute(
                `INSERT INTO app_settings (key, value, updated_at)
                 VALUES ($1, $2, $3)
                 ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at;`,
                [key, JSON.stringify(val), now]
              );
            }
          }
        }
      });
    },
  };
}
