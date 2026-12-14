import { useState, type FormEvent } from 'react';
import { Button } from '@/components/common/Button';
import { Modal } from '@/components/common/Modal';
import { useAppStore } from '@/store/useAppStore';
import type { TaskPriority } from '@/types/domain';
import { toLocalDateKey } from '@/utils/date';

const SUBJECT_COLORS = ['#3B82F6', '#8B5CF6', '#14B8A6', '#F59E0B', '#EC4899', '#10B981'];

export function QuickModals() {
  const quickModal = useAppStore((s) => s.quickModal);
  const setQuickModal = useAppStore((s) => s.setQuickModal);
  const subjects = useAppStore((s) => s.subjects);
  const addSubject = useAppStore((s) => s.addSubject);
  const addTask = useAppStore((s) => s.addTask);

  const [subjectName, setSubjectName] = useState('');
  const [subjectDescription, setSubjectDescription] = useState('');
  const [subjectColor, setSubjectColor] = useState(SUBJECT_COLORS[0]);
  const [subjectHours, setSubjectHours] = useState('40');
  const [subjectError, setSubjectError] = useState('');
  const [savingSubject, setSavingSubject] = useState(false);

  const [taskTitle, setTaskTitle] = useState('');
  const [taskDescription, setTaskDescription] = useState('');
  const [taskSubjectId, setTaskSubjectId] = useState('');
  const [taskDate, setTaskDate] = useState(toLocalDateKey());
  const [taskStart, setTaskStart] = useState('09:00');
  const [taskEnd, setTaskEnd] = useState('10:00');
  const [taskPriority, setTaskPriority] = useState<TaskPriority>('medium');
  const [taskError, setTaskError] = useState('');
  const [savingTask, setSavingTask] = useState(false);

  const handleSubjectSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!subjectName.trim()) {
      setSubjectError('Subject name is required.');
      return;
    }
    const parsedHours = Number(subjectHours);
    if (Number.isNaN(parsedHours) || parsedHours < 0) {
      setSubjectError('Target study hours must be 0 or greater.');
      return;
    }
    try {
      setSavingSubject(true);
      await addSubject({
        name: subjectName,
        description: subjectDescription,
        color: subjectColor,
        targetHours: parsedHours,
      });
      setSubjectName('');
      setSubjectDescription('');
      setSubjectHours('40');
      setSubjectError('');
      setQuickModal('none');
    } catch (err) {
      setSubjectError(err instanceof Error ? err.message : 'Failed saving subject.');
    } finally {
      setSavingSubject(false);
    }
  };

  const handleTaskSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!taskTitle.trim()) {
      setTaskError('Task title is required.');
      return;
    }
    let plannedMinutes = 60;
    if (taskStart && taskEnd) {
      const [sh, sm] = taskStart.split(':').map(Number);
      const [eh, em] = taskEnd.split(':').map(Number);
      const diff = eh * 60 + em - (sh * 60 + sm);
      if (diff <= 0) {
        setTaskError('End time must be after start time.');
        return;
      }
      plannedMinutes = diff;
    }

    try {
      setSavingTask(true);
      await addTask({
        title: taskTitle,
        description: taskDescription,
        subjectId: taskSubjectId || null,
        scheduledDate: taskDate || toLocalDateKey(),
        startTime: taskStart || null,
        endTime: taskEnd || null,
        plannedMinutes,
        priority: taskPriority,
      });
      setTaskTitle('');
      setTaskDescription('');
      setTaskError('');
      setQuickModal('none');
    } catch (err) {
      setTaskError(err instanceof Error ? err.message : 'Failed scheduling task.');
    } finally {
      setSavingTask(false);
    }
  };

  return (
    <>
      <Modal
        open={quickModal === 'add-subject'}
        onClose={() => setQuickModal('none')}
        title="Add New Subject"
        subtitle="Create a subject to organize tasks, sessions, topics, and exam countdowns."
      >
        <form onSubmit={(e) => void handleSubjectSubmit(e)} className="space-y-4">
          {subjectError && (
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-400">
              {subjectError}
            </div>
          )}
          <div>
            <label className="mb-1.5 block text-xs font-medium text-text-secondary">Subject Name</label>
            <input
              type="text"
              value={subjectName}
              onChange={(e) => setSubjectName(e.target.value)}
              placeholder="e.g., Machine Learning"
              className="w-full rounded-xl border border-border bg-surface-elevated px-3 py-2 text-sm text-text-primary outline-none focus:border-blue-500"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-text-secondary">Description</label>
            <textarea
              rows={2}
              value={subjectDescription}
              onChange={(e) => setSubjectDescription(e.target.value)}
              placeholder="Optional syllabus notes or exam scope"
              className="w-full rounded-xl border border-border bg-surface-elevated px-3 py-2 text-sm text-text-primary outline-none focus:border-blue-500"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-text-secondary">Target Hours</label>
              <input
                type="number"
                min={0}
                step="0.5"
                value={subjectHours}
                onChange={(e) => setSubjectHours(e.target.value)}
                className="w-full rounded-xl border border-border bg-surface-elevated px-3 py-2 text-sm text-text-primary outline-none focus:border-blue-500 tabular-nums"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-text-secondary">Color Tag</label>
              <div className="flex h-9 items-center gap-2">
                {SUBJECT_COLORS.map((color) => (
                  <button
                    key={color}
                    type="button"
                    onClick={() => setSubjectColor(color)}
                    aria-label={`Select color ${color}`}
                    className="h-6 w-6 rounded-full transition-transform hover:scale-110"
                    style={{
                      backgroundColor: color,
                      outline: subjectColor === color ? '2px solid #ffffff' : 'none',
                      outlineOffset: '2px',
                    }}
                  />
                ))}
              </div>
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" onClick={() => setQuickModal('none')}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" disabled={savingSubject}>
              {savingSubject ? 'Saving...' : 'Save Subject'}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={quickModal === 'add-task'}
        onClose={() => setQuickModal('none')}
        title="Schedule Study Task"
        subtitle="Add a time-blocked task to your local SQLite planner."
      >
        <form onSubmit={(e) => void handleTaskSubmit(e)} className="space-y-4">
          {taskError && (
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-400">
              {taskError}
            </div>
          )}
          <div>
            <label className="mb-1.5 block text-xs font-medium text-text-secondary">Task Title</label>
            <input
              type="text"
              value={taskTitle}
              onChange={(e) => setTaskTitle(e.target.value)}
              placeholder="e.g., Gradient Descent Problem Set"
              className="w-full rounded-xl border border-border bg-surface-elevated px-3 py-2 text-sm text-text-primary outline-none focus:border-blue-500"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-text-secondary">Description (optional)</label>
            <input
              type="text"
              value={taskDescription}
              onChange={(e) => setTaskDescription(e.target.value)}
              placeholder="Chapters, lecture slides, or problem numbers"
              className="w-full rounded-xl border border-border bg-surface-elevated px-3 py-2 text-sm text-text-primary outline-none focus:border-blue-500"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-text-secondary">Subject</label>
              <select
                value={taskSubjectId}
                onChange={(e) => setTaskSubjectId(e.target.value)}
                className="w-full rounded-xl border border-border bg-surface-elevated px-3 py-2 text-sm text-text-primary outline-none focus:border-blue-500"
              >
                <option value="">General Study</option>
                {subjects.map((sub) => (
                  <option key={sub.id} value={sub.id}>
                    {sub.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-text-secondary">Priority</label>
              <select
                value={taskPriority}
                onChange={(e) => setTaskPriority(e.target.value as TaskPriority)}
                className="w-full rounded-xl border border-border bg-surface-elevated px-3 py-2 text-sm text-text-primary outline-none focus:border-blue-500"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-text-secondary">Date</label>
              <input
                type="date"
                value={taskDate}
                onChange={(e) => setTaskDate(e.target.value)}
                className="w-full rounded-xl border border-border bg-surface-elevated px-3 py-2 text-sm text-text-primary outline-none focus:border-blue-500"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-text-secondary">Start</label>
              <input
                type="time"
                value={taskStart}
                onChange={(e) => setTaskStart(e.target.value)}
                className="w-full rounded-xl border border-border bg-surface-elevated px-3 py-2 text-sm text-text-primary outline-none focus:border-blue-500"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-text-secondary">End</label>
              <input
                type="time"
                value={taskEnd}
                onChange={(e) => setTaskEnd(e.target.value)}
                className="w-full rounded-xl border border-border bg-surface-elevated px-3 py-2 text-sm text-text-primary outline-none focus:border-blue-500"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" onClick={() => setQuickModal('none')}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" disabled={savingTask}>
              {savingTask ? 'Saving...' : 'Add to Schedule'}
            </Button>
          </div>
        </form>
      </Modal>
    </>
  );
}
