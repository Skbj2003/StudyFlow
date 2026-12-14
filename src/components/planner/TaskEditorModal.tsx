import { useEffect, useState, type FormEvent } from 'react';
import { Button } from '@/components/common/Button';
import { Modal } from '@/components/common/Modal';
import type { Examination, StudyTask, Subject, TaskPriority, TaskStatus } from '@/types/domain';
import { parseTimeToMinutes } from '@/utils/date';

interface TaskEditorModalProps {
  open: boolean;
  onClose: () => void;
  initialDate: string;
  taskToEdit: StudyTask | null;
  subjects: Subject[];
  examinations: Examination[];
  onSave: (data: {
    title: string;
    description: string;
    notes: string;
    subjectId: string | null;
    examinationId: string | null;
    scheduledDate: string;
    startTime: string | null;
    endTime: string | null;
    plannedMinutes: number;
    priority: TaskPriority;
    status: TaskStatus;
  }) => Promise<void>;
}

export function TaskEditorModal({
  open,
  onClose,
  initialDate,
  taskToEdit,
  subjects,
  examinations,
  onSave,
}: TaskEditorModalProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [notes, setNotes] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [examinationId, setExaminationId] = useState('');
  const [scheduledDate, setScheduledDate] = useState(initialDate);
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('10:00');
  const [fallbackMinutes, setFallbackMinutes] = useState('60');
  const [priority, setPriority] = useState<TaskPriority>('medium');
  const [status, setStatus] = useState<TaskStatus>('upcoming');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (taskToEdit) {
      setTitle(taskToEdit.title);
      setDescription(taskToEdit.description);
      setNotes(taskToEdit.notes);
      setSubjectId(taskToEdit.subjectId ?? '');
      setExaminationId(taskToEdit.examinationId ?? '');
      setScheduledDate(taskToEdit.scheduledDate);
      setStartTime(taskToEdit.startTime ?? '');
      setEndTime(taskToEdit.endTime ?? '');
      setFallbackMinutes(String(taskToEdit.plannedMinutes));
      setPriority(taskToEdit.priority);
      setStatus(taskToEdit.status);
    } else {
      setTitle('');
      setDescription('');
      setNotes('');
      setSubjectId('');
      setExaminationId('');
      setScheduledDate(initialDate);
      setStartTime('09:00');
      setEndTime('10:00');
      setFallbackMinutes('60');
      setPriority('medium');
      setStatus('upcoming');
    }
    setError('');
  }, [open, taskToEdit, initialDate]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Task title is required.');
      return;
    }

    let plannedMinutes = Math.max(5, Number(fallbackMinutes) || 60);
    if (startTime && endTime) {
      const startM = parseTimeToMinutes(startTime);
      const endM = parseTimeToMinutes(endTime);
      if (startM === null || endM === null || endM <= startM) {
        setError('End time must be after start time.');
        return;
      }
      plannedMinutes = endM - startM;
    }

    try {
      setSaving(true);
      await onSave({
        title,
        description,
        notes,
        subjectId: subjectId || null,
        examinationId: examinationId || null,
        scheduledDate,
        startTime: startTime || null,
        endTime: endTime || null,
        plannedMinutes,
        priority,
        status,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed saving task.');
    } finally {
      setSaving(false);
    }
  };

  const isEditing = Boolean(taskToEdit?.id);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEditing ? 'Edit Study Task' : 'Create Study Task'}
      subtitle="Define time block, subject, priority, status, and optional study notes."
    >
      <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3.5">
        {error && (
          <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-400">
            {error}
          </div>
        )}

        <div>
          <label className="mb-1 block text-xs font-medium text-text-secondary">Title</label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g., Derive Maximum Likelihood Estimators"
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
              <option value="">General Study</option>
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-text-secondary">Linked Exam (optional)</label>
            <select
              value={examinationId}
              onChange={(e) => setExaminationId(e.target.value)}
              className="w-full rounded-xl border border-border bg-surface-elevated px-3 py-2 text-sm text-text-primary outline-none focus:border-blue-500"
            >
              <option value="">None</option>
              {examinations.map((ex) => (
                <option key={ex.id} value={ex.id}>
                  {ex.title} ({ex.examDate})
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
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

          <div>
            <label className="mb-1 block text-xs font-medium text-text-secondary">Status</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as TaskStatus)}
              className="w-full rounded-xl border border-border bg-surface-elevated px-3 py-2 text-sm text-text-primary outline-none focus:border-blue-500"
            >
              <option value="upcoming">Upcoming</option>
              <option value="in_progress">In Progress</option>
              <option value="completed">Completed</option>
              <option value="pending">Pending</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>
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
            <label className="mb-1 block text-xs font-medium text-text-secondary">Start Time</label>
            <input
              type="time"
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              className="w-full rounded-xl border border-border bg-surface-elevated px-3 py-2 text-sm text-text-primary outline-none focus:border-blue-500"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-text-secondary">End Time</label>
            <input
              type="time"
              value={endTime}
              onChange={(e) => setEndTime(e.target.value)}
              className="w-full rounded-xl border border-border bg-surface-elevated px-3 py-2 text-sm text-text-primary outline-none focus:border-blue-500"
            />
          </div>
        </div>

        {(!startTime || !endTime) && (
          <div>
            <label className="mb-1 block text-xs font-medium text-text-secondary">
              Planned Duration (minutes)
            </label>
            <input
              type="number"
              min={5}
              step={5}
              value={fallbackMinutes}
              onChange={(e) => setFallbackMinutes(e.target.value)}
              className="w-full rounded-xl border border-border bg-surface-elevated px-3 py-2 text-sm text-text-primary outline-none focus:border-blue-500 tabular-nums"
            />
          </div>
        )}

        <div>
          <label className="mb-1 block text-xs font-medium text-text-secondary">Description</label>
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Brief scope or deliverables"
            className="w-full rounded-xl border border-border bg-surface-elevated px-3 py-2 text-sm text-text-primary outline-none focus:border-blue-500"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-text-secondary">Optional Study Notes</label>
          <textarea
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Formulas, references, or follow-up questions"
            className="w-full rounded-xl border border-border bg-surface-elevated px-3 py-2 text-sm text-text-primary outline-none focus:border-blue-500"
          />
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" disabled={saving}>
            {saving ? 'Saving...' : isEditing ? 'Save Task' : 'Create Task'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
