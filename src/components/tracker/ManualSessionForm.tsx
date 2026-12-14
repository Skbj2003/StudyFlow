import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Plus } from 'lucide-react';
import { Button } from '@/components/common/Button';
import type { StudyTask, Subject } from '@/types/domain';
import { toLocalDateKey } from '@/utils/date';

interface ManualSessionFormProps {
  subjects: Subject[];
  tasks: StudyTask[];
  onSubmit: (input: {
    subjectId: string;
    taskId: string | null;
    sessionDate: string;
    startTimeHm: string;
    endTimeHm: string;
    notes: string;
  }) => Promise<void>;
}

export function ManualSessionForm({ subjects, tasks, onSubmit }: ManualSessionFormProps) {
  const [subjectId, setSubjectId] = useState(subjects[0]?.id ?? '');
  const [taskId, setTaskId] = useState('');
  const [sessionDate, setSessionDate] = useState(toLocalDateKey());
  const [startTimeHm, setStartTimeHm] = useState('14:00');
  const [endTimeHm, setEndTimeHm] = useState('15:30');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!subjectId && subjects.length > 0) {
      setSubjectId(subjects[0].id);
    }
  }, [subjects, subjectId]);

  const availableTasks = useMemo(
    () => tasks.filter((t) => !subjectId || !t.subjectId || t.subjectId === subjectId),
    [tasks, subjectId]
  );

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (!subjectId) {
      setError('Please select a subject.');
      return;
    }
    try {
      setSaving(true);
      await onSubmit({
        subjectId,
        taskId: taskId || null,
        sessionDate,
        startTimeHm,
        endTimeHm,
        notes,
      });
      setNotes('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed logging manual session.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={(e) => void handleSubmit(e)} className="mt-6 space-y-4">
      {error && (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-400">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1.5 block text-xs font-medium text-text-secondary">Subject</label>
          <select
            value={subjectId}
            onChange={(e) => setSubjectId(e.target.value)}
            className="w-full rounded-xl border border-border bg-surface-elevated px-3 py-2 text-sm text-text-primary outline-none focus:border-blue-500"
          >
            <option value="">Select subject...</option>
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-medium text-text-secondary">
            Associated Planner Task (optional)
          </label>
          <select
            value={taskId}
            onChange={(e) => setTaskId(e.target.value)}
            className="w-full rounded-xl border border-border bg-surface-elevated px-3 py-2 text-sm text-text-primary outline-none focus:border-blue-500"
          >
            <option value="">None</option>
            {availableTasks.map((t) => (
              <option key={t.id} value={t.id}>
                {t.title} ({t.scheduledDate})
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div>
          <label className="mb-1.5 block text-xs font-medium text-text-secondary">Date</label>
          <input
            type="date"
            value={sessionDate}
            onChange={(e) => setSessionDate(e.target.value)}
            className="w-full rounded-xl border border-border bg-surface-elevated px-3 py-2 text-sm text-text-primary outline-none focus:border-blue-500"
          />
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-medium text-text-secondary">Start Time</label>
          <input
            type="time"
            value={startTimeHm}
            onChange={(e) => setStartTimeHm(e.target.value)}
            className="w-full rounded-xl border border-border bg-surface-elevated px-3 py-2 text-sm text-text-primary outline-none focus:border-blue-500"
          />
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-medium text-text-secondary">End Time</label>
          <input
            type="time"
            value={endTimeHm}
            onChange={(e) => setEndTimeHm(e.target.value)}
            className="w-full rounded-xl border border-border bg-surface-elevated px-3 py-2 text-sm text-text-primary outline-none focus:border-blue-500"
          />
        </div>
      </div>

      <div>
        <label className="mb-1.5 block text-xs font-medium text-text-secondary">
          Session Notes
        </label>
        <textarea
          rows={2}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="What did you cover or solve in this study block?"
          className="w-full rounded-xl border border-border bg-surface-elevated px-3 py-2 text-sm text-text-primary outline-none focus:border-blue-500"
        />
      </div>

      <div className="flex justify-end">
        <Button
          type="submit"
          variant="primary"
          disabled={saving || subjects.length === 0}
          icon={<Plus className="h-4 w-4" />}
        >
          {saving ? 'Recording...' : 'Record Study Session'}
        </Button>
      </div>
    </form>
  );
}
