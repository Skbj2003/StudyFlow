import { useMemo, useState } from 'react';
import {
  CalendarClock,
  Check,
  ChevronLeft,
  ChevronRight,
  Edit3,
  GripVertical,
  Play,
  Plus,
  StickyNote,
  Trash2,
} from 'lucide-react';
import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { Card, CardHeader } from '@/components/common/Card';
import { EmptyState } from '@/components/common/EmptyState';
import { TaskEditorModal } from '@/components/planner/TaskEditorModal';
import { UnfinishedTasksBanner } from '@/components/planner/UnfinishedTasksBanner';
import { openDesktopStickyNote } from '@/services/desktop/stickyWindowService';
import { useAppStore } from '@/store/useAppStore';
import type { StudyTask, TaskStatus } from '@/types/domain';
import { cn } from '@/utils/cn';
import {
  addDaysToDateKey,
  formatHoursMinutes,
  formatShortDateKey,
  minutesToTimeHm,
  parseTimeToMinutes,
  toLocalDateKey,
} from '@/utils/date';

const TIMELINE_HOURS = Array.from({ length: 18 }, (_, i) => i + 6); // 06:00 .. 23:00

const STATUS_BADGE: Record<
  TaskStatus,
  { label: string; tone: 'blue' | 'teal' | 'violet' | 'amber' | 'neutral' }
> = {
  upcoming: { label: 'Upcoming', tone: 'blue' },
  in_progress: { label: 'In Progress', tone: 'violet' },
  completed: { label: 'Completed', tone: 'teal' },
  pending: { label: 'Pending', tone: 'amber' },
  cancelled: { label: 'Cancelled', tone: 'neutral' },
};

const PRIORITY_DOT: Record<StudyTask['priority'], string> = {
  low: 'bg-slate-400',
  medium: 'bg-blue-400',
  high: 'bg-amber-400',
  urgent: 'bg-rose-500',
};

export function DayPlanner() {
  const plannerDate = useAppStore((s) => s.plannerDate);
  const setPlannerDate = useAppStore((s) => s.setPlannerDate);
  const tasks = useAppStore((s) => s.tasks);
  const subjects = useAppStore((s) => s.subjects);
  const sessions = useAppStore((s) => s.sessions);
  const examinations = useAppStore((s) => s.examinations);
  const activeTimer = useAppStore((s) => s.activeTimer);

  const addTask = useAppStore((s) => s.addTask);
  const updateTask = useAppStore((s) => s.updateTask);
  const toggleTaskStatus = useAppStore((s) => s.toggleTaskStatus);
  const rescheduleTasks = useAppStore((s) => s.rescheduleTasks);
  const deleteTask = useAppStore((s) => s.deleteTask);
  const startTimer = useAppStore((s) => s.startTimer);
  const setActivePage = useAppStore((s) => s.setActivePage);
  const showToast = useAppStore((s) => s.showToast);

  const [editorOpen, setEditorOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<StudyTask | null>(null);
  const [dragTaskId, setDragTaskId] = useState<string | null>(null);
  const [dragOverHour, setDragOverHour] = useState<number | null>(null);
  const [statusFilter, setStatusFilter] = useState<'all' | TaskStatus>('all');

  const todayKey = toLocalDateKey();
  const nowMinutes = new Date().getHours() * 60 + new Date().getMinutes();

  const subjectMap = useMemo(() => new Map(subjects.map((s) => [s.id, s])), [subjects]);

  // Actual recorded minutes per task from SQLite study_sessions
  const actualMinutesByTask = useMemo(() => {
    const map = new Map<string, number>();
    for (const s of sessions) {
      if (!s.taskId) continue;
      map.set(s.taskId, (map.get(s.taskId) ?? 0) + s.durationSeconds / 60);
    }
    return map;
  }, [sessions]);

  // Unfinished tasks from prior days (never lost!)
  const unfinishedPastTasks = useMemo(
    () =>
      tasks.filter(
        (t) =>
          t.scheduledDate < todayKey &&
          t.status !== 'completed' &&
          t.status !== 'cancelled'
      ),
    [tasks, todayKey]
  );

  // Tasks for the selected date
  const dayTasks = useMemo(() => {
    return tasks
      .filter((t) => t.scheduledDate === plannerDate)
      .filter((t) => (statusFilter === 'all' ? true : t.status === statusFilter))
      .sort((a, b) => (a.startTime ?? '99:99').localeCompare(b.startTime ?? '99:99'));
  }, [tasks, plannerDate, statusFilter]);

  const plannedDayMinutes = useMemo(
    () =>
      tasks
        .filter((t) => t.scheduledDate === plannerDate && t.status !== 'cancelled')
        .reduce((acc, t) => acc + t.plannedMinutes, 0),
    [tasks, plannerDate]
  );

  const actualDayMinutes = useMemo(
    () =>
      Math.round(
        sessions
          .filter((s) => s.sessionDate === plannerDate)
          .reduce((acc, s) => acc + s.durationSeconds, 0) / 60
      ),
    [sessions, plannerDate]
  );

  const tasksByHour = useMemo(() => {
    const buckets = new Map<number, StudyTask[]>();
    const untimed: StudyTask[] = [];
    for (const task of dayTasks) {
      const startMins = parseTimeToMinutes(task.startTime);
      if (startMins === null) {
        untimed.push(task);
        continue;
      }
      const hour = Math.floor(startMins / 60);
      const clampedHour = Math.min(23, Math.max(6, hour));
      buckets.set(clampedHour, [...(buckets.get(clampedHour) ?? []), task]);
    }
    return { buckets, untimed };
  }, [dayTasks]);

  const handleDropOnHour = async (hour: number) => {
    setDragOverHour(null);
    if (!dragTaskId) return;
    const task = tasks.find((t) => t.id === dragTaskId);
    setDragTaskId(null);
    if (!task) return;

    const newStartMins = hour * 60;
    const duration = Math.max(15, task.plannedMinutes || 60);
    const newStart = minutesToTimeHm(newStartMins);
    const newEnd = minutesToTimeHm(newStartMins + duration);

    await updateTask(task.id, {
      scheduledDate: plannerDate,
      startTime: newStart,
      endTime: newEnd,
      plannedMinutes: duration,
    });
    showToast('info', `Moved "${task.title}" to ${newStart} – ${newEnd}.`);
  };

  const handleStartFocusForTask = async (task: StudyTask) => {
    if (activeTimer) {
      setActivePage('tracker');
      return;
    }
    const fallbackSubjectId = task.subjectId ?? subjects[0]?.id;
    if (!fallbackSubjectId) {
      showToast('error', 'Create at least one subject first to track a study session.');
      return;
    }
    await startTimer({
      mode: 'stopwatch',
      subjectId: fallbackSubjectId,
      taskId: task.id,
      notes: `Task: ${task.title}`,
    });
    setActivePage('tracker');
  };

  const classifyActivityTiming = (task: StudyTask): 'completed' | 'current' | 'overdue' | 'upcoming' => {
    if (task.status === 'completed') return 'completed';
    if (task.status === 'in_progress') return 'current';
    if (task.scheduledDate < todayKey) return 'overdue';
    if (task.scheduledDate === todayKey) {
      const s = parseTimeToMinutes(task.startTime);
      const e = parseTimeToMinutes(task.endTime);
      if (s !== null && e !== null) {
        if (nowMinutes >= s && nowMinutes <= e) return 'current';
        if (nowMinutes > e) return 'overdue';
      }
    }
    return 'upcoming';
  };

  const renderTaskCard = (task: StudyTask) => {
    const subject = task.subjectId ? subjectMap.get(task.subjectId) : undefined;
    const actualMins = Math.round(actualMinutesByTask.get(task.id) ?? 0);
    const timing = classifyActivityTiming(task);
    const isCompleted = task.status === 'completed';
    const badgeMeta = STATUS_BADGE[task.status];

    return (
      <div
        key={task.id}
        draggable
        onDragStart={() => setDragTaskId(task.id)}
        onDragEnd={() => {
          setDragTaskId(null);
          setDragOverHour(null);
        }}
        className={cn(
          'group flex flex-col justify-between gap-2.5 rounded-xl border px-3.5 py-3 transition-all sm:flex-row sm:items-center',
          timing === 'current'
            ? 'border-blue-500/50 bg-blue-500/10 shadow-glow'
            : timing === 'overdue'
              ? 'border-amber-500/35 bg-amber-500/8'
              : 'border-border bg-surface-elevated/80 hover:border-border-strong',
          isCompleted && 'opacity-70'
        )}
      >
        <div className="flex min-w-0 items-start gap-2.5">
          <span
            title="Drag onto any hour slot to reschedule"
            className="mt-0.5 cursor-grab text-text-muted opacity-60 hover:opacity-100"
          >
            <GripVertical className="h-4 w-4" />
          </span>

          <button
            type="button"
            onClick={() => void toggleTaskStatus(task.id)}
            aria-label={isCompleted ? 'Mark task incomplete' : 'Mark task completed'}
            className={cn(
              'mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors',
              isCompleted
                ? 'border-teal-500 bg-teal-500 text-slate-950'
                : 'border-border-strong bg-surface hover:border-blue-400'
            )}
          >
            {isCompleted && <Check className="h-3.5 w-3.5 stroke-[2.5]" />}
          </button>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className={cn('h-2 w-2 rounded-full', PRIORITY_DOT[task.priority])} />
              <span
                className={cn(
                  'text-sm font-semibold text-text-primary',
                  isCompleted && 'line-through text-text-secondary'
                )}
              >
                {task.title}
              </span>
              <Badge tone={badgeMeta.tone}>{badgeMeta.label}</Badge>
              {timing === 'current' && !isCompleted && (
                <Badge tone="blue">Active Slot</Badge>
              )}
              {timing === 'overdue' && !isCompleted && (
                <Badge tone="amber">Overdue / Unfinished</Badge>
              )}
            </div>

            {task.description && (
              <p className="mt-0.5 text-xs text-text-secondary">{task.description}</p>
            )}

            <div className="mt-1 flex flex-wrap items-center gap-3 text-[11px] text-text-secondary">
              <span className="inline-flex items-center gap-1.5 font-medium">
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: subject?.color ?? '#64748B' }}
                />
                {subject?.name ?? 'General Study'}
              </span>
              <span className="tabular-nums">
                Planned: <strong className="text-text-primary">{formatHoursMinutes(task.plannedMinutes)}</strong>
              </span>
              <span className="tabular-nums">
                Actual: <strong className="text-teal-400">{formatHoursMinutes(actualMins)}</strong>
              </span>
              {task.notes && <span className="truncate italic text-text-muted">“{task.notes}”</span>}
            </div>
          </div>
        </div>

        <div className="flex shrink-0 items-center justify-end gap-1.5">
          <span className="mr-2 text-xs font-medium text-text-secondary tabular-nums">
            {task.startTime && task.endTime ? `${task.startTime} – ${task.endTime}` : 'Flexible'}
          </span>

          {!isCompleted && (
            <button
              type="button"
              title="Start focus timer for this task"
              onClick={() => void handleStartFocusForTask(task)}
              className="rounded-lg border border-border bg-surface p-1.5 text-teal-400 transition-colors hover:border-teal-500/40 hover:bg-teal-500/10"
            >
              <Play className="h-3.5 w-3.5 fill-current" />
            </button>
          )}

          <button
            type="button"
            title="Show task on Desktop Sticky Note"
            onClick={() => void openDesktopStickyNote(task.id)}
            className="rounded-lg border border-border bg-surface p-1.5 text-amber-400 transition-colors hover:border-amber-400/40 hover:bg-amber-400/10"
          >
            <StickyNote className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            title="Edit task"
            onClick={() => {
              setEditingTask(task);
              setEditorOpen(true);
            }}
            className="rounded-lg border border-border bg-surface p-1.5 text-text-secondary transition-colors hover:text-text-primary"
          >
            <Edit3 className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            title="Delete task"
            onClick={() => void deleteTask(task.id)}
            className="rounded-lg border border-border bg-surface p-1.5 text-text-secondary transition-colors hover:text-rose-400"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-5">
      <UnfinishedTasksBanner
        tasks={unfinishedPastTasks}
        todayKey={todayKey}
        plannerDate={plannerDate}
        onRescheduleMany={(ids, target) => void rescheduleTasks(ids, target)}
      />

      {/* Date Navigation & Planned vs Actual Summary Header */}
      <Card variant="ambient-blue" className="p-5">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div className="flex flex-wrap items-center gap-2.5">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setPlannerDate(addDaysToDateKey(plannerDate, -1))}
              aria-label="Previous day"
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>

            <input
              type="date"
              value={plannerDate}
              onChange={(e) => e.target.value && setPlannerDate(e.target.value)}
              className="rounded-xl border border-border bg-surface-elevated px-3 py-1.5 text-sm font-semibold text-text-primary outline-none focus:border-blue-500"
            />

            <Button
              variant="secondary"
              size="sm"
              onClick={() => setPlannerDate(addDaysToDateKey(plannerDate, 1))}
              aria-label="Next day"
            >
              <ChevronRight className="h-4 w-4" />
            </Button>

            {plannerDate !== todayKey && (
              <Button variant="ghost" size="sm" onClick={() => setPlannerDate(todayKey)}>
                Jump to Today
              </Button>
            )}
          </div>

          {/* Planned vs Actual metrics & Create button */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-4 rounded-xl border border-border bg-surface-elevated/80 px-4 py-2 text-xs">
              <div>
                <span className="text-text-muted">Planned: </span>
                <strong className="text-text-primary tabular-nums">
                  {formatHoursMinutes(plannedDayMinutes)}
                </strong>
              </div>
              <span className="text-border-strong">|</span>
              <div>
                <span className="text-text-muted">Actual Recorded: </span>
                <strong className="text-teal-400 tabular-nums">
                  {formatHoursMinutes(actualDayMinutes)}
                </strong>
              </div>
            </div>

            <Button
              variant="primary"
              icon={<Plus className="h-4 w-4" />}
              onClick={() => {
                setEditingTask(null);
                setEditorOpen(true);
              }}
            >
              New Task
            </Button>
          </div>
        </div>

        {/* Status Filter Pills */}
        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-border pt-3.5">
          {(['all', 'upcoming', 'in_progress', 'completed', 'pending', 'cancelled'] as const).map(
            (st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={cn(
                  'rounded-full border px-3 py-1 text-xs font-medium capitalize transition-colors',
                  statusFilter === st
                    ? 'border-blue-500/40 bg-blue-500/15 text-blue-400'
                    : 'border-border bg-surface-elevated text-text-secondary hover:text-text-primary'
                )}
              >
                {st === 'all' ? 'All Statuses' : st.replace('_', ' ')}
              </button>
            )
          )}
          <span className="ml-auto hidden text-[11px] text-text-muted md:inline">
            Tip: Drag any task onto an hour row below to reschedule its time block.
          </span>
        </div>
      </Card>

      {/* Flexible / Untimed Tasks */}
      {tasksByHour.untimed.length > 0 && (
        <Card className="p-5">
          <CardHeader title="Flexible Tasks (No Fixed Hour)" subtitle="Drag onto a timeline hour below to assign a time slot" />
          <div className="mt-3 space-y-2.5">{tasksByHour.untimed.map(renderTaskCard)}</div>
        </Card>
      )}

      {/* Vertical Daily Timeline */}
      <Card className="p-5">
        <CardHeader
          title={`Daily Timeline • ${formatShortDateKey(plannerDate)}`}
          subtitle="Vertical time-blocked schedule from 06:00 to 23:00"
        />

        {dayTasks.length === 0 ? (
          <EmptyState
            className="mt-4"
            icon={<CalendarClock className="h-5 w-5" />}
            title="No tasks scheduled for this view"
            description="Create a study task or drag unfinished tasks onto your timeline."
            action={
              <Button
                variant="primary"
                size="sm"
                icon={<Plus className="h-3.5 w-3.5" />}
                onClick={() => {
                  setEditingTask(null);
                  setEditorOpen(true);
                }}
              >
                Schedule Task
              </Button>
            }
          />
        ) : null}

        <div className="mt-4 divide-y divide-border">
          {TIMELINE_HOURS.map((hour) => {
            const hourLabel = `${String(hour).padStart(2, '0')}:00`;
            const slotTasks = tasksByHour.buckets.get(hour) ?? [];
            const isCurrentHour =
              plannerDate === todayKey && Math.floor(nowMinutes / 60) === hour;

            return (
              <div
                key={hour}
                onDragOver={(e) => {
                  e.preventDefault();
                  if (dragOverHour !== hour) setDragOverHour(hour);
                }}
                onDragLeave={() => {
                  if (dragOverHour === hour) setDragOverHour(null);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  void handleDropOnHour(hour);
                }}
                className={cn(
                  'flex min-h-[58px] items-start gap-4 py-2.5 transition-colors',
                  dragOverHour === hour && 'rounded-xl bg-blue-500/12 ring-1 ring-blue-500/40',
                  isCurrentHour && 'bg-blue-500/[0.04]'
                )}
              >
                <div className="w-16 shrink-0 pt-1 text-right">
                  <span
                    className={cn(
                      'font-mono text-xs font-medium tabular-nums',
                      isCurrentHour ? 'text-blue-400 font-bold' : 'text-text-muted'
                    )}
                  >
                    {hourLabel}
                  </span>
                </div>

                <div className="min-w-0 flex-1 space-y-2">
                  {slotTasks.length > 0 ? (
                    slotTasks.map(renderTaskCard)
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingTask({
                          id: '',
                          subjectId: null,
                          examinationId: null,
                          title: '',
                          description: '',
                          notes: '',
                          scheduledDate: plannerDate,
                          startTime: hourLabel,
                          endTime: `${String(Math.min(23, hour + 1)).padStart(2, '0')}:00`,
                          plannedMinutes: 60,
                          priority: 'medium',
                          status: 'upcoming',
                          completedAt: null,
                          createdAt: '',
                          updatedAt: '',
                        });
                        setEditorOpen(true);
                      }}
                      className="flex h-9 w-full items-center rounded-xl border border-transparent px-3 text-left text-[11px] text-text-muted/0 transition-all hover:border-dashed hover:border-border-strong hover:bg-surface-elevated/40 hover:text-text-muted"
                    >
                      + Click to schedule at {hourLabel}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      <TaskEditorModal
        open={editorOpen}
        onClose={() => {
          setEditorOpen(false);
          setEditingTask(null);
        }}
        initialDate={plannerDate}
        taskToEdit={editingTask && editingTask.id ? editingTask : editingTask}
        subjects={subjects}
        examinations={examinations}
        onSave={async (data) => {
          if (editingTask && editingTask.id) {
            await updateTask(editingTask.id, data);
          } else {
            await addTask(data);
          }
        }}
      />
    </div>
  );
}
