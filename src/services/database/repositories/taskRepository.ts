import { mapTaskRow } from '@/services/database/mappers';
import type { SqlExecutor } from '@/services/database/sqliteClient';
import type { StudyTask, TaskPriority, TaskStatus } from '@/types/domain';

export function createTaskRepository(clientProvider: () => Promise<SqlExecutor>) {
  return {
    async listAll(): Promise<StudyTask[]> {
      const db = await clientProvider();
      const rows = await db.select(
        'SELECT * FROM tasks ORDER BY scheduled_date ASC, COALESCE(start_time, "99:99") ASC, created_at ASC;'
      );
      return rows.map(mapTaskRow);
    },

    async create(input: {
      title: string;
      subjectId: string | null;
      examinationId?: string | null;
      description?: string;
      notes?: string;
      scheduledDate: string;
      startTime: string | null;
      endTime: string | null;
      plannedMinutes: number;
      priority: TaskPriority;
      status?: TaskStatus;
    }): Promise<StudyTask> {
      const title = input.title.trim();
      if (!title) throw new Error('Task title cannot be empty.');
      const now = new Date().toISOString();
      const status = input.status ?? 'upcoming';
      const task: StudyTask = {
        id: crypto.randomUUID(),
        subjectId: input.subjectId || null,
        examinationId: input.examinationId || null,
        title,
        description: (input.description ?? '').trim(),
        notes: (input.notes ?? '').trim(),
        scheduledDate: input.scheduledDate,
        startTime: input.startTime || null,
        endTime: input.endTime || null,
        plannedMinutes: Math.max(5, Math.round(input.plannedMinutes || 30)),
        priority: input.priority,
        status,
        completedAt: status === 'completed' ? now : null,
        createdAt: now,
        updatedAt: now,
      };
      const db = await clientProvider();
      await db.execute(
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
      return task;
    },

    async update(
      id: string,
      patch: Partial<
        Pick<
          StudyTask,
          | 'title'
          | 'subjectId'
          | 'examinationId'
          | 'description'
          | 'notes'
          | 'scheduledDate'
          | 'startTime'
          | 'endTime'
          | 'plannedMinutes'
          | 'priority'
          | 'status'
        >
      >
    ): Promise<void> {
      const db = await clientProvider();
      const rows = await db.select('SELECT * FROM tasks WHERE id = $1;', [id]);
      if (rows.length === 0) throw new Error('Task not found.');
      const current = mapTaskRow(rows[0]);
      const nextTitle = patch.title !== undefined ? patch.title.trim() : current.title;
      if (!nextTitle) throw new Error('Task title cannot be empty.');

      const nextStatus = patch.status ?? current.status;
      const now = new Date().toISOString();
      const completedAt = nextStatus === 'completed' ? current.completedAt ?? now : null;

      await db.execute(
        `UPDATE tasks SET
          title = $1,
          subject_id = $2,
          examination_id = $3,
          description = $4,
          notes = $5,
          scheduled_date = $6,
          start_time = $7,
          end_time = $8,
          planned_minutes = $9,
          priority = $10,
          status = $11,
          completed_at = $12,
          updated_at = $13
         WHERE id = $14;`,
        [
          nextTitle,
          patch.subjectId !== undefined ? patch.subjectId : current.subjectId,
          patch.examinationId !== undefined ? patch.examinationId : current.examinationId,
          patch.description !== undefined ? patch.description.trim() : current.description,
          patch.notes !== undefined ? patch.notes.trim() : current.notes,
          patch.scheduledDate ?? current.scheduledDate,
          patch.startTime !== undefined ? patch.startTime : current.startTime,
          patch.endTime !== undefined ? patch.endTime : current.endTime,
          patch.plannedMinutes !== undefined ? Math.max(5, Math.round(patch.plannedMinutes)) : current.plannedMinutes,
          patch.priority ?? current.priority,
          nextStatus,
          completedAt,
          now,
          id,
        ]
      );
    },

    async rescheduleMany(taskIds: string[], targetDate: string): Promise<void> {
      if (taskIds.length === 0) return;
      const db = await clientProvider();
      const now = new Date().toISOString();
      await db.transaction(async (tx) => {
        for (const id of taskIds) {
          await tx.execute(
            `UPDATE tasks
             SET scheduled_date = $1,
                 status = CASE WHEN status = 'pending' THEN 'upcoming' ELSE status END,
                 updated_at = $2
             WHERE id = $3;`,
            [targetDate, now, id]
          );
        }
      });
    },

    async delete(id: string): Promise<void> {
      const db = await clientProvider();
      await db.execute('DELETE FROM tasks WHERE id = $1;', [id]);
    },
  };
}
