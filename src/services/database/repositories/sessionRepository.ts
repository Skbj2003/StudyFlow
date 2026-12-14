import { mapSessionRow } from '@/services/database/mappers';
import type { SqlExecutor } from '@/services/database/sqliteClient';
import type { StudyMode, StudySession } from '@/types/domain';

export function createSessionRepository(clientProvider: () => Promise<SqlExecutor>) {
  return {
    async listAll(): Promise<StudySession[]> {
      const db = await clientProvider();
      const rows = await db.select(
        'SELECT * FROM study_sessions ORDER BY session_date DESC, start_time DESC;'
      );
      return rows.map(mapSessionRow);
    },

    async create(input: {
      subjectId: string;
      taskId: string | null;
      mode: StudyMode;
      sessionDate: string;
      startTime: string;
      endTime: string;
      durationSeconds: number;
      notes?: string;
      clientToken?: string;
    }): Promise<StudySession> {
      if (!input.subjectId) throw new Error('A study session must be linked to a subject.');
      if (input.durationSeconds <= 0) {
        throw new Error('Study session duration must be greater than zero.');
      }

      const db = await clientProvider();
      const token = input.clientToken || crypto.randomUUID();

      const existing = await db.select(
        'SELECT * FROM study_sessions WHERE client_token = $1;',
        [token]
      );
      if (existing.length > 0) {
        return mapSessionRow(existing[0]);
      }

      const now = new Date().toISOString();
      const session: StudySession = {
        id: crypto.randomUUID(),
        subjectId: input.subjectId,
        taskId: input.taskId || null,
        mode: input.mode,
        sessionDate: input.sessionDate,
        startTime: input.startTime,
        endTime: input.endTime,
        durationSeconds: Math.round(input.durationSeconds),
        notes: (input.notes ?? '').trim(),
        clientToken: token,
        createdAt: now,
      };

      await db.execute(
        `INSERT INTO study_sessions (
          id, subject_id, task_id, mode, session_date,
          start_time, end_time, duration_seconds, notes, client_token, created_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11);`,
        [
          session.id,
          session.subjectId,
          session.taskId,
          session.mode,
          session.sessionDate,
          session.startTime,
          session.endTime,
          session.durationSeconds,
          session.notes,
          session.clientToken,
          session.createdAt,
        ]
      );
      return session;
    },

    async delete(id: string): Promise<void> {
      const db = await clientProvider();
      await db.execute('DELETE FROM study_sessions WHERE id = $1;', [id]);
    },
  };
}
