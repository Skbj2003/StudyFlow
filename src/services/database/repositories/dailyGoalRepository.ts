import { mapDailyGoalRow } from '@/services/database/mappers';
import type { SqlExecutor } from '@/services/database/sqliteClient';
import type { DailyGoal } from '@/types/domain';

export function createDailyGoalRepository(clientProvider: () => Promise<SqlExecutor>) {
  return {
    async listAll(): Promise<DailyGoal[]> {
      const db = await clientProvider();
      const rows = await db.select('SELECT * FROM daily_goals ORDER BY goal_date DESC;');
      return rows.map(mapDailyGoalRow);
    },

    async upsert(goalDate: string, targetMinutes: number, notes = ''): Promise<DailyGoal> {
      const db = await clientProvider();
      const now = new Date().toISOString();
      const safeTarget = Math.max(15, Math.round(targetMinutes));
      await db.execute(
        `INSERT INTO daily_goals (goal_date, target_minutes, notes, updated_at)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT(goal_date) DO UPDATE SET
           target_minutes = excluded.target_minutes,
           notes = excluded.notes,
           updated_at = excluded.updated_at;`,
        [goalDate, safeTarget, notes.trim(), now]
      );
      return {
        goalDate,
        targetMinutes: safeTarget,
        notes: notes.trim(),
        updatedAt: now,
      };
    },
  };
}
