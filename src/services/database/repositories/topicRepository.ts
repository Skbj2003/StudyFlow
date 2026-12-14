import { mapTopicRow } from '@/services/database/mappers';
import type { SqlExecutor } from '@/services/database/sqliteClient';
import type { Topic } from '@/types/domain';

export function createTopicRepository(clientProvider: () => Promise<SqlExecutor>) {
  return {
    async listAll(): Promise<Topic[]> {
      const db = await clientProvider();
      const rows = await db.select('SELECT * FROM topics ORDER BY sort_order ASC, created_at ASC;');
      return rows.map(mapTopicRow);
    },

    async create(subjectId: string, title: string): Promise<Topic> {
      const trimmed = title.trim();
      if (!trimmed) throw new Error('Topic title cannot be empty.');
      const db = await clientProvider();
      const countRows = await db.select<{ cnt: number }>(
        'SELECT COUNT(*) as cnt FROM topics WHERE subject_id = $1;',
        [subjectId]
      );
      const sortOrder = Number(countRows[0]?.cnt ?? 0);
      const now = new Date().toISOString();
      const topic: Topic = {
        id: crypto.randomUUID(),
        subjectId,
        title: trimmed,
        isCompleted: false,
        completedAt: null,
        sortOrder,
        createdAt: now,
      };
      await db.execute(
        `INSERT INTO topics (id, subject_id, title, is_completed, completed_at, sort_order, created_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7);`,
        [topic.id, topic.subjectId, topic.title, 0, null, topic.sortOrder, topic.createdAt]
      );
      return topic;
    },

    async toggle(id: string): Promise<void> {
      const db = await clientProvider();
      const rows = await db.select('SELECT * FROM topics WHERE id = $1;', [id]);
      if (rows.length === 0) return;
      const current = mapTopicRow(rows[0]);
      const next = !current.isCompleted;
      await db.execute(
        'UPDATE topics SET is_completed = $1, completed_at = $2 WHERE id = $3;',
        [next ? 1 : 0, next ? new Date().toISOString() : null, id]
      );
    },

    async delete(id: string): Promise<void> {
      const db = await clientProvider();
      await db.execute('DELETE FROM topics WHERE id = $1;', [id]);
    },
  };
}
