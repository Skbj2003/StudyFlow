import { useEffect, useState, type FormEvent } from 'react';
import { Button } from '@/components/common/Button';
import { Modal } from '@/components/common/Modal';
import type { Examination, Subject, TaskPriority } from '@/types/domain';
import { addDaysToDateKey, toLocalDateKey } from '@/utils/date';

export function ExamEditorModal({
  open,
  onClose,
  editingExam,
  subjects,
  onSave,
}: {
  open: boolean;
  onClose: () => void;
  editingExam: Examination | null;
  subjects: Subject[];
  onSave: (
    data: {
      title: string;
      subjectId: string;
      examDate: string;
      examTime: string | null;
      location: string;
      notes: string;
      preparationPercent: number;
    },
    editingId: string | null
  ) => Promise<void>;
}) {
  const [title, setTitle] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [examDate, setExamDate] = useState(addDaysToDateKey(toLocalDateKey(), 14));
  const [examTime, setExamTime] = useState('09:00');
  const [location, setLocation] = useState('');
  const [notes, setNotes] = useState('');
  const [prep, setPrep] = useState('0');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    if (editingExam) {
      setTitle(editingExam.title);
      setSubjectId(editingExam.subjectId);
      setExamDate(editingExam.examDate);
      setExamTime(editingExam.examTime ?? '');
      setLocation(editingExam.location);
      setNotes(editingExam.notes);
      setPrep(String(editingExam.preparationPercent));
    } else {
      setTitle('');
      setSubjectId(subjects[0]?.id ?? '');
      setExamDate(addDaysToDateKey(toLocalDateKey(), 14));
      setExamTime('09:00');
      setLocation('');
      setNotes('');
      setPrep('0');
    }
    setError('');
  }, [open, editingExam, subjects]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Examination title is required.');
      return;
    }
    if (!subjectId) {
      setError('Please select a subject for this examination.');
      return;
    }
    try {
      await onSave(
        {
          title,
          subjectId,
          examDate,
          examTime: examTime || null,
          location,
          notes,
          preparationPercent: Number(prep) || 0,
        },
        editingExam?.id ?? null
      );
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed saving examination.');
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editingExam ? 'Edit Examination' : 'Add Examination'}
      subtitle="Set the date, subject, notes, and preparation status."
    >
      <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3.5">
        {error && (
          <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-400">
            {error}
          </div>
        )}

        <div>
          <label className="mb-1 block text-xs font-medium text-text-secondary">
            Examination Title
          </label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g., Final Exam – Statistical Inference"
            className="w-full rounded-xl border border-border bg-surface-elevated px-3 py-2 text-sm text-text-primary outline-none focus:border-blue-500"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-text-secondary">Subject</label>
            <select
              value={subjectId}
              onChange={(e) => setSubjectId(e.target.value)}
              className="w-full rounded-xl border border-border bg-surface-elevated px-3 py-2 text-sm text-text-primary outline-none focus:border-blue-500"
            >
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-text-secondary">
              Initial Readiness (%)
            </label>
            <input
              type="number"
              min={0}
              max={100}
              value={prep}
              onChange={(e) => setPrep(e.target.value)}
              className="w-full rounded-xl border border-border bg-surface-elevated px-3 py-2 text-sm text-text-primary outline-none focus:border-blue-500 tabular-nums"
            />
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-text-secondary">Exam Date</label>
            <input
              type="date"
              value={examDate}
              onChange={(e) => setExamDate(e.target.value)}
              className="w-full rounded-xl border border-border bg-surface-elevated px-3 py-2 text-sm text-text-primary outline-none focus:border-blue-500"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-text-secondary">Time</label>
            <input
              type="time"
              value={examTime}
              onChange={(e) => setExamTime(e.target.value)}
              className="w-full rounded-xl border border-border bg-surface-elevated px-3 py-2 text-sm text-text-primary outline-none focus:border-blue-500"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-text-secondary">Location</label>
            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Hall B / Room 204"
              className="w-full rounded-xl border border-border bg-surface-elevated px-3 py-2 text-sm text-text-primary outline-none focus:border-blue-500"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-text-secondary">
            Examination Notes &amp; Syllabus Scope
          </label>
          <textarea
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Allowed calculators, formula sheets, key chapters..."
            className="w-full rounded-xl border border-border bg-surface-elevated px-3 py-2 text-sm text-text-primary outline-none focus:border-blue-500"
          />
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="primary">
            {editingExam ? 'Save Changes' : 'Create Examination'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

export function RevisionTaskModal({
  exam,
  onClose,
  onSave,
}: {
  exam: Examination | null;
  onClose: () => void;
  onSave: (input: {
    exam: Examination;
    title: string;
    scheduledDate: string;
    plannedMinutes: number;
    priority: TaskPriority;
  }) => Promise<void>;
}) {
  const [title, setTitle] = useState('');
  const [scheduledDate, setScheduledDate] = useState(toLocalDateKey());
  const [minutes, setMinutes] = useState('60');
  const [priority, setPriority] = useState<TaskPriority>('high');

  useEffect(() => {
    if (exam) {
      setTitle('');
      setScheduledDate(toLocalDateKey());
      setMinutes('60');
      setPriority('high');
    }
  }, [exam]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!exam || !title.trim()) return;
    await onSave({
      exam,
      title,
      scheduledDate: scheduledDate || toLocalDateKey(),
      plannedMinutes: Math.max(15, Number(minutes) || 60),
      priority,
    });
    onClose();
  };

  return (
    <Modal
      open={Boolean(exam)}
      onClose={onClose}
      title={`Add Revision Task • ${exam?.title ?? ''}`}
      subtitle="This task will also appear in your Day Planner on the chosen date."
    >
      <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3.5">
        <div>
          <label className="mb-1 block text-xs font-medium text-text-secondary">
            Revision Task Title
          </label>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g., Solve 2024 Past Paper Timed"
            className="w-full rounded-xl border border-border bg-surface-elevated px-3 py-2 text-sm text-text-primary outline-none focus:border-blue-500"
          />
        </div>

        <div className="grid grid-cols-3 gap-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-text-secondary">Date</label>
            <input
              type="date"
              value={scheduledDate}
              onChange={(e) => setScheduledDate(e.target.value)}
              className="w-full rounded-xl border border-border bg-surface-elevated px-3 py-2 text-sm text-text-primary outline-none focus:border-blue-500"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-text-secondary">
              Duration (min)
            </label>
            <input
              type="number"
              min={15}
              step={15}
              value={minutes}
              onChange={(e) => setMinutes(e.target.value)}
              className="w-full rounded-xl border border-border bg-surface-elevated px-3 py-2 text-sm text-text-primary outline-none focus:border-blue-500 tabular-nums"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-text-secondary">Priority</label>
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value as TaskPriority)}
              className="w-full rounded-xl border border-border bg-surface-elevated px-3 py-2 text-sm text-text-primary outline-none focus:border-blue-500"
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="urgent">Urgent</option>
            </select>
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="primary">
            Schedule Revision Task
          </Button>
        </div>
      </form>
    </Modal>
  );
}
