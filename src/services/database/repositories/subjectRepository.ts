import { mapSubjectRow } from '@/services/database/mappers';
import type { SqlExecutor } from '@/services/database/sqliteClient';
import type { Subject } from '@/types/domain';

export function createSubjectRepository(clientProvider: () => Promise<SqlExecutor>) {
  return {
    async listAll(): Promise<Subject[]> {
      const db = await clientProvider();
      const rows = await db.select('SELECT * FROM subjects WHERE archived = 0 ORDER BY created_at DESC;');
      return rows.map(mapSubjectRow);
    },

    async create(input: {
      name: string;
      description: string;
      color: string;
      targetHours: number;
    }): Promise<Subject> {
      const name = input.name.trim();
      if (!name) throw new Error('Subject name cannot be empty.');
      const now = new Date().toISOString();
      const subject: Subject = {
        id: crypto.randomUUID(),
        name,
        description: input.description.trim(),
        color: input.color || '#3B82F6',
        targetHours: Math.max(0, Number(input.targetHours) || 0),
        archived: false,
        createdAt: now,
        updatedAt: now,
      };
      const db = await clientProvider();
      await db.execute(
        `INSERT INTO subjects (id, name, description, color, target_hours, archived, created_at, updated_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8);`,
        [
          subject.id,
          subject.name,
          subject.description,
          subject.color,
          subject.targetHours,
          0,
          subject.createdAt,
          subject.updatedAt,
        ]
      );
      return subject;
    },

    async update(
      id: string,
      input: Partial<Pick<Subject, 'name' | 'description' | 'color' | 'targetHours' | 'archived'>>
    ): Promise<void> {
      const db = await clientProvider();
      const existing = await db.select('SELECT * FROM subjects WHERE id = $1;', [id]);
      if (existing.length === 0) throw new Error('Subject not found.');
      const current = mapSubjectRow(existing[0]);
      const nextName = input.name !== undefined ? input.name.trim() : current.name;
      if (!nextName) throw new Error('Subject name cannot be empty.');

      const now = new Date().toISOString();
      await db.execute(
        `UPDATE subjects
         SET name = $1, description = $2, color = $3, target_hours = $4, archived = $5, updated_at = $6
         WHERE id = $7;`,
        [
          nextName,
          input.description !== undefined ? input.description.trim() : current.description,
          input.color ?? current.color,
          input.targetHours !== undefined ? Math.max(0, Number(input.targetHours)) : current.targetHours,
          (input.archived ?? current.archived) ? 1 : 0,
          now,
          id,
        ]
      );
    },

    async delete(id: string): Promise<void> {
      const db = await clientProvider();
      await db.execute('DELETE FROM subjects WHERE id = $1;', [id]);
    },
  };
}
