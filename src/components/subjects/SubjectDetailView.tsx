import { useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  BookOpen,
  CalendarClock,
  Check,
  Clock,
  Edit3,
  ListChecks,
  Play,
  Plus,
  Trash2,
} from 'lucide-react';
import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { Card, CardHeader } from '@/components/common/Card';
import { EmptyState } from '@/components/common/EmptyState';
import { Modal } from '@/components/common/Modal';
import { ProgressRing } from '@/components/common/ProgressIndicators';
import { useAppStore } from '@/store/useAppStore';
import type { Subject } from '@/types/domain';
import { cn } from '@/utils/cn';
import { formatHoursMinutes, formatSecondsToHoursMinutes } from '@/utils/date';

const SUBJECT_COLORS = ['#3B82F6', '#8B5CF6', '#14B8A6', '#F59E0B', '#EC4899', '#10B981'];

export function SubjectDetailView({
  subject,
  onBack,
}: {
  subject: Subject;
  onBack: () => void;
}) {
  const topics = useAppStore((s) => s.topics).filter((t) => t.subjectId === subject.id);
  const tasks = useAppStore((s) => s.tasks).filter((t) => t.subjectId === subject.id);
  const sessions = useAppStore((s) => s.sessions).filter((sess) => sess.subjectId === subject.id);

  const addTopic = useAppStore((s) => s.addTopic);
  const toggleTopic = useAppStore((s) => s.toggleTopic);
  const deleteTopic = useAppStore((s) => s.deleteTopic);
  const updateSubject = useAppStore((s) => s.updateSubject);
  const deleteSubject = useAppStore((s) => s.deleteSubject);
  const toggleTaskStatus = useAppStore((s) => s.toggleTaskStatus);
  const setActivePage = useAppStore((s) => s.setActivePage);
  const startTimer = useAppStore((s) => s.startTimer);
  const activeTimer = useAppStore((s) => s.activeTimer);
  const showToast = useAppStore((s) => s.showToast);

  const [newTopicTitle, setNewTopicTitle] = useState('');
  const [editOpen, setEditOpen] = useState(false);
  const [editName, setEditName] = useState(subject.name);
  const [editDesc, setEditDesc] = useState(subject.description);
  const [editColor, setEditColor] = useState(subject.color);
  const [editTarget, setEditTarget] = useState(String(subject.targetHours));
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  const completedSeconds = sessions.reduce((acc, s) => acc + s.durationSeconds, 0);
  const completedHours = completedSeconds / 3600;
  const completedTasks = tasks.filter((t) => t.status === 'completed').length;
  const completedTopics = topics.filter((t) => t.isCompleted).length;

  const hoursPercent =
    subject.targetHours > 0
      ? Math.min(100, Math.round((completedHours / subject.targetHours) * 100))
      : topics.length > 0
        ? Math.round((completedTopics / topics.length) * 100)
        : 0;

  const handleAddTopic = async (e: FormEvent) => {
    e.preventDefault();
    if (!newTopicTitle.trim()) return;
    await addTopic(subject.id, newTopicTitle);
    setNewTopicTitle('');
  };

  const handleSaveEdit = async (e: FormEvent) => {
    e.preventDefault();
    if (!editName.trim()) return;
    await updateSubject(subject.id, {
      name: editName,
      description: editDesc,
      color: editColor,
      targetHours: Math.max(0, Number(editTarget) || 0),
    });
    setEditOpen(false);
  };

  const handleQuickStartSession = async () => {
    if (activeTimer) {
      setActivePage('tracker');
      return;
    }
    try {
      await startTimer({
        mode: 'stopwatch',
        subjectId: subject.id,
        taskId: null,
      });
      setActivePage('tracker');
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Could not start timer.');
    }
  };

  return (
    <div className="space-y-5">
      {/* Header card */}
      <Card variant="ambient-blue" className="p-5 sm:p-6">
        <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
          <div className="space-y-2.5">
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-text-secondary transition-colors hover:text-text-primary"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to All Subjects
            </button>

            <div className="flex items-center gap-3">
              <span
                className="h-4 w-4 shrink-0 rounded-full"
                style={{ backgroundColor: subject.color }}
              />
              <h2 className="text-xl font-bold tracking-tight text-text-primary">{subject.name}</h2>
              <Badge tone="blue">{subject.targetHours}h Target</Badge>
            </div>

            <p className="max-w-2xl text-xs leading-relaxed text-text-secondary">
              {subject.description || 'No syllabus description added yet.'}
            </p>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <Button
                variant="primary"
                size="sm"
                icon={<Play className="h-3.5 w-3.5 fill-current" />}
                onClick={() => void handleQuickStartSession()}
              >
                {activeTimer ? 'Open Active Timer' : 'Study This Subject'}
              </Button>
              <Button
                variant="secondary"
                size="sm"
                icon={<Edit3 className="h-3.5 w-3.5" />}
                onClick={() => {
                  setEditName(subject.name);
                  setEditDesc(subject.description);
                  setEditColor(subject.color);
                  setEditTarget(String(subject.targetHours));
                  setEditOpen(true);
                }}
              >
                Edit Subject
              </Button>
              <Button
                variant="outline"
                size="sm"
                icon={<Trash2 className="h-3.5 w-3.5 text-rose-400" />}
                onClick={() => setConfirmDeleteOpen(true)}
              >
                Delete
              </Button>
            </div>
          </div>

          <div className="flex items-center gap-6 rounded-2xl border border-border bg-surface-elevated/80 px-5 py-4">
            <div className="space-y-1.5 text-xs">
              <div>
                <span className="text-text-muted">Completed Hours: </span>
                <span className="font-semibold text-text-primary tabular-nums">
                  {completedHours.toFixed(1)}h / {subject.targetHours}h
                </span>
              </div>
              <div>
                <span className="text-text-muted">Tasks Completed: </span>
                <span className="font-semibold text-text-primary tabular-nums">
                  {completedTasks} / {tasks.length}
                </span>
              </div>
              <div>
                <span className="text-text-muted">Topics Mastered: </span>
                <span className="font-semibold text-text-primary tabular-nums">
                  {completedTopics} / {topics.length}
                </span>
              </div>
            </div>
            <ProgressRing percentage={hoursPercent} size={88} strokeWidth={8} />
          </div>
        </div>
      </Card>

      {/* Main 3-column grid: Topics | Associated Tasks | Associated Study Sessions */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        {/* Topics Checklist */}
        <Card className="p-5 xl:col-span-4">
          <CardHeader
            title="Topics to Study"
            subtitle={`${completedTopics} of ${topics.length} topics completed`}
          />

          <form onSubmit={(e) => void handleAddTopic(e)} className="mt-4 flex gap-2">
            <input
              type="text"
              value={newTopicTitle}
              onChange={(e) => setNewTopicTitle(e.target.value)}
              placeholder="Add syllabus topic..."
              className="min-w-0 flex-1 rounded-xl border border-border bg-surface-elevated px-3 py-2 text-xs text-text-primary outline-none focus:border-blue-500"
            />
            <Button type="submit" variant="secondary" size="sm" icon={<Plus className="h-3.5 w-3.5" />}>
              Add
            </Button>
          </form>

          {topics.length === 0 ? (
            <EmptyState
              className="mt-4 py-7"
              icon={<ListChecks className="h-5 w-5" />}
              title="No syllabus topics yet"
              description="Break this subject into chapters or exam topics to track mastery."
            />
          ) : (
            <div className="mt-4 space-y-2">
              {topics.map((topic) => (
                <div
                  key={topic.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-border bg-surface-elevated/60 px-3 py-2"
                >
                  <button
                    type="button"
                    onClick={() => void toggleTopic(topic.id)}
                    className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                  >
                    <span
                      className={cn(
                        'flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors',
                        topic.isCompleted
                          ? 'border-teal-500 bg-teal-500 text-slate-950'
                          : 'border-border-strong bg-surface'
                      )}
                    >
                      {topic.isCompleted && <Check className="h-3 w-3 stroke-[2.5]" />}
                    </span>
                    <span
                      className={cn(
                        'truncate text-xs font-medium text-text-primary',
                        topic.isCompleted && 'line-through text-text-secondary'
                      )}
                    >
                      {topic.title}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void deleteTopic(topic.id)}
                    aria-label={`Delete topic ${topic.title}`}
                    className="rounded p-1 text-text-muted hover:text-rose-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* Associated Tasks */}
        <Card className="p-5 xl:col-span-4">
          <CardHeader
            title="Subject Tasks"
            subtitle={`${completedTasks} completed, ${tasks.length - completedTasks} remaining`}
          />
          {tasks.length === 0 ? (
            <EmptyState
              className="mt-4 py-7"
              icon={<CalendarClock className="h-5 w-5" />}
              title="No tasks assigned"
              description="Tasks assigned to this subject in Day Planner appear here."
            />
          ) : (
            <div className="mt-4 space-y-2.5">
              {tasks.map((task) => {
                const isDone = task.status === 'completed';
                return (
                  <div
                    key={task.id}
                    className="flex items-center justify-between gap-2.5 rounded-xl border border-border bg-surface-elevated/60 px-3.5 py-2.5"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => void toggleTaskStatus(task.id)}
                        className={cn(
                          'flex h-4 w-4 shrink-0 items-center justify-center rounded border',
                          isDone
                            ? 'border-teal-500 bg-teal-500 text-slate-950'
                            : 'border-border-strong bg-surface'
                        )}
                      >
                        {isDone && <Check className="h-3 w-3 stroke-[2.5]" />}
                      </button>
                      <div className="min-w-0">
                        <div
                          className={cn(
                            'truncate text-xs font-medium text-text-primary',
                            isDone && 'line-through text-text-secondary'
                          )}
                        >
                          {task.title}
                        </div>
                        <div className="text-[11px] text-text-secondary">
                          {task.scheduledDate} • {formatHoursMinutes(task.plannedMinutes)} planned
                        </div>
                      </div>
                    </div>
                    <Badge tone={isDone ? 'teal' : 'blue'} className="capitalize">
                      {task.status.replace('_', ' ')}
                    </Badge>
                  </div>
                );
              })}
            </div>
          )}
        </Card>

        {/* Associated Study Sessions */}
        <Card className="p-5 xl:col-span-4">
          <CardHeader
            title="Recorded Study Sessions"
            subtitle={`${sessions.length} ${sessions.length === 1 ? 'session' : 'sessions'} (${formatSecondsToHoursMinutes(completedSeconds)})`}
          />
          {sessions.length === 0 ? (
            <EmptyState
              className="mt-4 py-7"
              icon={<Clock className="h-5 w-5" />}
              title="No sessions recorded"
              description="Tracked stopwatch, countdown, and manual study sessions for this subject appear here."
            />
          ) : (
            <div className="mt-4 space-y-2.5">
              {sessions.slice(0, 15).map((sess) => (
                <div
                  key={sess.id}
                  className="rounded-xl border border-border bg-surface-elevated/60 px-3.5 py-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-text-primary tabular-nums">
                      {formatSecondsToHoursMinutes(sess.durationSeconds)}
                    </span>
                    <div className="flex items-center gap-2">
                      <Badge tone="neutral" className="capitalize">
                        {sess.mode}
                      </Badge>
                      <span className="text-[11px] text-text-secondary">{sess.sessionDate}</span>
                    </div>
                  </div>
                  {sess.notes && (
                    <p className="mt-1 text-[11px] text-text-secondary">{sess.notes}</p>
                  )}
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* Edit Subject Modal */}
      <Modal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        title="Edit Subject"
        subtitle="Update subject details and target study hours."
      >
        <form onSubmit={(e) => void handleSaveEdit(e)} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-text-secondary">Subject Name</label>
            <input
              type="text"
              required
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              className="w-full rounded-xl border border-border bg-surface-elevated px-3 py-2 text-sm text-text-primary outline-none focus:border-blue-500"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-text-secondary">Description</label>
            <textarea
              rows={2}
              value={editDesc}
              onChange={(e) => setEditDesc(e.target.value)}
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
                value={editTarget}
                onChange={(e) => setEditTarget(e.target.value)}
                className="w-full rounded-xl border border-border bg-surface-elevated px-3 py-2 text-sm text-text-primary outline-none focus:border-blue-500 tabular-nums"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-text-secondary">Color Identifier</label>
              <div className="flex h-9 items-center gap-2">
                {SUBJECT_COLORS.map((color) => (
                  <button
                    key={color}
                    type="button"
                    onClick={() => setEditColor(color)}
                    className="h-6 w-6 rounded-full"
                    style={{
                      backgroundColor: color,
                      outline: editColor === color ? '2px solid #ffffff' : 'none',
                      outlineOffset: '2px',
                    }}
                  />
                ))}
              </div>
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" onClick={() => setEditOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              Save Changes
            </Button>
          </div>
        </form>
      </Modal>

      {/* Confirm Delete Modal */}
      <Modal
        open={confirmDeleteOpen}
        onClose={() => setConfirmDeleteOpen(false)}
        title={`Delete "${subject.name}"?`}
        subtitle="This removes the subject, its topics, and study sessions linked to it. Scheduled tasks remain as General Study."
      >
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="ghost" onClick={() => setConfirmDeleteOpen(false)}>
            Cancel
          </Button>
          <Button
            variant="primary"
            className="bg-none bg-rose-600 hover:bg-rose-500"
            icon={<BookOpen className="h-3.5 w-3.5" />}
            onClick={() => {
              void deleteSubject(subject.id);
              setConfirmDeleteOpen(false);
              onBack();
            }}
          >
            Confirm Delete
          </Button>
        </div>
      </Modal>
    </div>
  );
}
