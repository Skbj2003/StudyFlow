import { mapSessionRow } from '@/services/database/mappers';
import type { SqlExecutor } from '@/services/database/sqliteClient';
import type { ActiveTimerState, StudySession } from '@/types/domain';

export function createActiveTimerRepository(clientProvider: () => Promise<SqlExecutor>) {
  return {
    async get(): Promise<ActiveTimerState | null> {
      const db = await clientProvider();
      const rows = await db.select('SELECT * FROM active_timer_state WHERE id = 1;');
      if (rows.length === 0) return null;
      const r = rows[0];
      return {
        subjectId: r.subject_id ? String(r.subject_id) : null,
        taskId: r.task_id ? String(r.task_id) : null,
        mode: (r.mode as 'stopwatch' | 'countdown') ?? 'stopwatch',
        status: (r.status as 'running' | 'paused') ?? 'running',
        startedAtMs: Number(r.started_at_ms),
        pausedAtMs: r.paused_at_ms !== null && r.paused_at_ms !== undefined ? Number(r.paused_at_ms) : null,
        accumulatedPausedMs: Number(r.accumulated_paused_ms ?? 0),
        targetDurationMs:
          r.target_duration_ms !== null && r.target_duration_ms !== undefined
            ? Number(r.target_duration_ms)
            : null,
        notes: String(r.notes ?? ''),
        sessionToken: String(r.session_token),
        updatedAt: String(r.updated_at),
      };
    },

    async save(state: ActiveTimerState): Promise<void> {
      const db = await clientProvider();
      const now = new Date().toISOString();
      await db.execute(
        `INSERT INTO active_timer_state (
          id, subject_id, task_id, mode, status, started_at_ms,
          paused_at_ms, accumulated_paused_ms, target_duration_ms,
          notes, session_token, updated_at
        ) VALUES (1, $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
        ON CONFLICT(id) DO UPDATE SET
          subject_id = excluded.subject_id,
          task_id = excluded.task_id,
          mode = excluded.mode,
          status = excluded.status,
          started_at_ms = excluded.started_at_ms,
          paused_at_ms = excluded.paused_at_ms,
          accumulated_paused_ms = excluded.accumulated_paused_ms,
          target_duration_ms = excluded.target_duration_ms,
          notes = excluded.notes,
          session_token = excluded.session_token,
          updated_at = excluded.updated_at;`,
        [
          state.subjectId,
          state.taskId,
          state.mode,
          state.status,
          state.startedAtMs,
          state.pausedAtMs,
          state.accumulatedPausedMs,
          state.targetDurationMs,
          state.notes,
          state.sessionToken,
          now,
        ]
      );
    },

    async clear(): Promise<void> {
      const db = await clientProvider();
      await db.execute('DELETE FROM active_timer_state WHERE id = 1;');
    },

    async commitToSession(input: {
      subjectId: string;
      taskId: string | null;
      mode: 'stopwatch' | 'countdown';
      sessionDate: string;
      startTime: string;
      endTime: string;
      durationSeconds: number;
      notes: string;
      sessionToken: string;
    }): Promise<StudySession> {
      const db = await clientProvider();
      return db.transaction(async (tx) => {
        const existing = await tx.select(
          'SELECT * FROM study_sessions WHERE client_token = $1;',
          [input.sessionToken]
        );
        let created: StudySession;
        if (existing.length > 0) {
          created = mapSessionRow(existing[0]);
        } else {
          const now = new Date().toISOString();
          created = {
            id: crypto.randomUUID(),
            subjectId: input.subjectId,
            taskId: input.taskId,
            mode: input.mode,
            sessionDate: input.sessionDate,
            startTime: input.startTime,
            endTime: input.endTime,
            durationSeconds: Math.max(1, Math.round(input.durationSeconds)),
            notes: input.notes.trim(),
            clientToken: input.sessionToken,
            createdAt: now,
          };
          await tx.execute(
            `INSERT INTO study_sessions (
              id, subject_id, task_id, mode, session_date,
              start_time, end_time, duration_seconds, notes, client_token, created_at
            ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11);`,
            [
              created.id,
              created.subjectId,
              created.taskId,
              created.mode,
              created.sessionDate,
              created.startTime,
              created.endTime,
              created.durationSeconds,
              created.notes,
              created.clientToken,
              created.createdAt,
            ]
          );
        }

        await tx.execute('DELETE FROM active_timer_state WHERE id = 1;');
        return created;
      });
    },
  };
}
