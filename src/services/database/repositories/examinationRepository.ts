import { mapExamRow } from '@/services/database/mappers';
import type { SqlExecutor } from '@/services/database/sqliteClient';
import type { Examination } from '@/types/domain';

export function createExaminationRepository(clientProvider: () => Promise<SqlExecutor>) {
  return {
    async listAll(): Promise<Examination[]> {
      const db = await clientProvider();
      const rows = await db.select(
        'SELECT * FROM examinations ORDER BY exam_date ASC, COALESCE(exam_time, "09:00") ASC;'
      );
      return rows.map(mapExamRow);
    },

    async create(input: {
      subjectId: string;
      title: string;
      examDate: string;
      examTime?: string | null;
      location?: string;
      notes?: string;
      preparationPercent?: number;
    }): Promise<Examination> {
      const title = input.title.trim();
      if (!title) throw new Error('Examination title cannot be empty.');
      if (!input.subjectId) throw new Error('Examination must be associated with a subject.');
      const now = new Date().toISOString();
      const exam: Examination = {
        id: crypto.randomUUID(),
        subjectId: input.subjectId,
        title,
        examDate: input.examDate,
        examTime: input.examTime || null,
        location: (input.location ?? '').trim(),
        notes: (input.notes ?? '').trim(),
        preparationPercent: Math.min(100, Math.max(0, Math.round(input.preparationPercent ?? 0))),
        createdAt: now,
        updatedAt: now,
      };
      const db = await clientProvider();
      await db.execute(
        `INSERT INTO examinations (
          id, subject_id, title, exam_date, exam_time, location, notes, preparation_percent, created_at, updated_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10);`,
        [
          exam.id,
          exam.subjectId,
          exam.title,
          exam.examDate,
          exam.examTime,
          exam.location,
          exam.notes,
          exam.preparationPercent,
          exam.createdAt,
          exam.updatedAt,
        ]
      );
      return exam;
    },

    async update(
      id: string,
      patch: Partial<
        Pick<
          Examination,
          'subjectId' | 'title' | 'examDate' | 'examTime' | 'location' | 'notes' | 'preparationPercent'
        >
      >
    ): Promise<void> {
      const db = await clientProvider();
      const rows = await db.select('SELECT * FROM examinations WHERE id = $1;', [id]);
      if (rows.length === 0) throw new Error('Examination not found.');
      const current = mapExamRow(rows[0]);
      const nextTitle = patch.title !== undefined ? patch.title.trim() : current.title;
      if (!nextTitle) throw new Error('Examination title cannot be empty.');

      const now = new Date().toISOString();
      await db.execute(
        `UPDATE examinations SET
          subject_id = $1,
          title = $2,
          exam_date = $3,
          exam_time = $4,
          location = $5,
          notes = $6,
          preparation_percent = $7,
          updated_at = $8
         WHERE id = $9;`,
        [
          patch.subjectId ?? current.subjectId,
          nextTitle,
          patch.examDate ?? current.examDate,
          patch.examTime !== undefined ? patch.examTime : current.examTime,
          patch.location !== undefined ? patch.location.trim() : current.location,
          patch.notes !== undefined ? patch.notes.trim() : current.notes,
          patch.preparationPercent !== undefined
            ? Math.min(100, Math.max(0, Math.round(patch.preparationPercent)))
            : current.preparationPercent,
          now,
          id,
        ]
      );
    },

    async delete(id: string): Promise<void> {
      const db = await clientProvider();
      await db.execute('DELETE FROM examinations WHERE id = $1;', [id]);
    },
  };
}
