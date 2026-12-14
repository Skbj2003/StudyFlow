import { useEffect, useMemo, useState, type FormEvent, type MouseEvent } from 'react';
import {
  Check,
  ChevronDown,
  ChevronRight,
  Clock,
  ExternalLink,
  ListTodo,
  Minus,
  NotebookPen,
  Palette,
  Pause,
  Pin,
  Play,
  Plus,
  Sparkles,
  Square,
  Trash2,
  X,
} from 'lucide-react';
import { StickyScratchpad } from '@/components/sticky/StickyScratchpad';
import { STICKY_THEMES, type StickyPaletteId } from '@/components/sticky/stickyThemes';
import { useWallClockTicker } from '@/hooks/useWallClockTicker';
import { isTauriRuntime } from '@/services/database/sqliteClient';
import {
  fetchInitialPinnedTaskId,
  notifyCrossWindowDataChanged,
  showMainStudyFlowWindow,
  subscribeCrossWindowSync,
} from '@/services/desktop/stickyWindowService';
import { computeElapsedTimerMs, useAppStore } from '@/store/useAppStore';
import type { TaskPriority } from '@/types/domain';
import { cn } from '@/utils/cn';
import { formatClockHms, toLocalDateKey } from '@/utils/date';

const PALETTE_STORAGE_KEY = 'studyflow_sticky_palette_v2';
const JOT_STORAGE_KEY = 'studyflow_sticky_jot';

const PRIORITY_CYCLE: TaskPriority[] = ['medium', 'high', 'urgent', 'low'];
const PRIORITY_META: Record<TaskPriority, { color: string; label: string }> = {
  low: { color: '#94A3B8', label: 'Low' },
  medium: { color: '#3B82F6', label: 'Med' },
  high: { color: '#F59E0B', label: 'High' },
  urgent: { color: '#EF4444', label: 'Urgent' },
};

export function DesktopStickyNote() {
  const tasks = useAppStore((s) => s.tasks);
  const subjects = useAppStore((s) => s.subjects);
  const activeTimer = useAppStore((s) => s.activeTimer);
  const refreshAll = useAppStore((s) => s.refreshAll);
  const addTask = useAppStore((s) => s.addTask);
  const toggleTaskStatus = useAppStore((s) => s.toggleTaskStatus);
  const deleteTask = useAppStore((s) => s.deleteTask);
  const startTimer = useAppStore((s) => s.startTimer);
  const pauseTimer = useAppStore((s) => s.pauseTimer);
  const resumeTimer = useAppStore((s) => s.resumeTimer);
  const stopAndSaveTimer = useAppStore((s) => s.stopAndSaveTimer);

  const [paletteId, setPaletteId] = useState<StickyPaletteId>(() => {
    const saved = localStorage.getItem(PALETTE_STORAGE_KEY) as StickyPaletteId | null;
    return saved && STICKY_THEMES.some((t) => t.id === saved) ? saved : 'honey';
  });
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [viewMode, setViewMode] = useState<'tasks' | 'notes'>('tasks');
  const [showCompleted, setShowCompleted] = useState(false);
  const [alwaysOnTop, setAlwaysOnTop] = useState(true);
  const [pinnedTaskId, setPinnedTaskId] = useState<string | null>(null);
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskPriority, setNewTaskPriority] = useState<TaskPriority>('medium');
  const [jotText, setJotText] = useState(() => localStorage.getItem(JOT_STORAGE_KEY) ?? '');

  const nowMs = useWallClockTicker(Boolean(activeTimer), 400);
  const theme = STICKY_THEMES.find((t) => t.id === paletteId) ?? STICKY_THEMES[0];
  const todayKey = toLocalDateKey();

  const formattedShortDate = useMemo(
    () =>
      new Intl.DateTimeFormat('en-US', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
      }).format(new Date()),
    []
  );

  useEffect(() => {
    void fetchInitialPinnedTaskId().then((id) => {
      if (id) setPinnedTaskId(id);
    });
  }, []);

  useEffect(() => {
    return subscribeCrossWindowSync(
      () => {
        void refreshAll();
      },
      (focusedId) => {
        setPinnedTaskId(focusedId);
        setViewMode('tasks');
        void refreshAll();
      }
    );
  }, [refreshAll]);

  const subjectMap = useMemo(() => new Map(subjects.map((s) => [s.id, s])), [subjects]);

  const todayTasks = useMemo(() => {
    return tasks
      .filter((t) => t.scheduledDate === todayKey && t.status !== 'cancelled')
      .sort((a, b) => {
        if (a.id === pinnedTaskId) return -1;
        if (b.id === pinnedTaskId) return 1;
        return (a.startTime ?? '99:99').localeCompare(b.startTime ?? '99:99');
      });
  }, [tasks, todayKey, pinnedTaskId]);

  const pendingTasks = useMemo(
    () => todayTasks.filter((t) => t.status !== 'completed'),
    [todayTasks]
  );
  const completedTasks = useMemo(
    () => todayTasks.filter((t) => t.status === 'completed'),
    [todayTasks]
  );

  const completionPercent =
    todayTasks.length > 0 ? Math.round((completedTasks.length / todayTasks.length) * 100) : 0;

  const handleHeaderDrag = async (e: MouseEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return;
    if (isTauriRuntime()) {
      const { getCurrentWindow } = await import('@tauri-apps/api/window');
      await getCurrentWindow().startDragging();
    }
  };

  const handleTogglePinOnTop = async () => {
    const next = !alwaysOnTop;
    setAlwaysOnTop(next);
    if (isTauriRuntime()) {
      const { getCurrentWindow } = await import('@tauri-apps/api/window');
      await getCurrentWindow().setAlwaysOnTop(next);
    }
  };

  const handleMinimize = async () => {
    if (isTauriRuntime()) {
      const { getCurrentWindow } = await import('@tauri-apps/api/window');
      await getCurrentWindow().minimize();
    }
  };

  const handleClose = async () => {
    if (isTauriRuntime()) {
      const { getCurrentWindow } = await import('@tauri-apps/api/window');
      await getCurrentWindow().close();
    } else {
      window.close();
    }
  };

  const handleCyclePriority = () => {
    const idx = PRIORITY_CYCLE.indexOf(newTaskPriority);
    setNewTaskPriority(PRIORITY_CYCLE[(idx + 1) % PRIORITY_CYCLE.length]);
  };

  const handleQuickAdd = async (e: FormEvent) => {
    e.preventDefault();
    if (!newTaskTitle.trim()) return;
    await addTask({
      title: newTaskTitle.trim(),
      subjectId: subjects[0]?.id ?? null,
      scheduledDate: todayKey,
      startTime: null,
      endTime: null,
      plannedMinutes: 45,
      priority: newTaskPriority,
    });
    setNewTaskTitle('');
    await notifyCrossWindowDataChanged();
  };

  const handleToggleTask = async (id: string) => {
    await toggleTaskStatus(id);
    await notifyCrossWindowDataChanged();
  };

  const handleRemoveTask = async (id: string) => {
    await deleteTask(id);
    await notifyCrossWindowDataChanged();
  };

  const handleQuickTimerForTask = async (
    taskId: string,
    subjectId: string | null,
    title: string
  ) => {
    if (activeTimer) return;
    const targetSubject = subjectId ?? subjects[0]?.id;
    if (!targetSubject) return;
    await startTimer({
      mode: 'stopwatch',
      subjectId: targetSubject,
      taskId,
      notes: `Sticky focus: ${title}`,
    });
    await notifyCrossWindowDataChanged();
  };

  let timerText: string | null = null;
  let timerSubjectName: string | null = null;
  if (activeTimer) {
    const elapsed = computeElapsedTimerMs(activeTimer, nowMs);
    const secs =
      activeTimer.mode === 'countdown' && activeTimer.targetDurationMs
        ? Math.max(0, Math.ceil((activeTimer.targetDurationMs - elapsed) / 1000))
        : Math.floor(elapsed / 1000);
    timerText = formatClockHms(secs);
    timerSubjectName =
      (activeTimer.subjectId ? subjectMap.get(activeTimer.subjectId)?.name : null) ?? 'Focus';
  }

  return (
    <div
      style={{
        backgroundImage: `${theme.dotPattern}, ${theme.bgGradient}`,
        backgroundSize: '16px 16px, 100% 100%',
      }}
      className={cn(
        'flex h-screen w-screen select-none flex-col overflow-hidden border transition-all duration-300',
        theme.borderOuter,
        theme.textPrimary
      )}
    >
      <div
        data-tauri-drag-region
        onMouseDown={(e) => void handleHeaderDrag(e)}
        className={cn(
          'flex h-11 shrink-0 cursor-move items-center justify-between border-b px-3.5',
          theme.headerBg,
          theme.divider
        )}
      >
        <div className="flex min-w-0 items-center gap-2">
          <div
            className={cn(
              'flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-white',
              theme.accentBg
            )}
          >
            <svg
              viewBox="0 0 24 24"
              className="h-3.5 w-3.5"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.4"
            >
              <rect x="3" y="3" width="7" height="7" rx="1.8" />
              <rect x="14" y="3" width="7" height="7" rx="1.8" />
              <rect x="3" y="14" width="7" height="7" rx="1.8" />
              <path d="M14 17.5h7M17.5 14v7" strokeLinecap="round" />
            </svg>
          </div>
          <span className="truncate text-[13px] font-bold tracking-tight">StudyFlow</span>
        </div>

        <div className="flex shrink-0 items-center gap-0.5">
          <button
            type="button"
            title="Change sticky theme"
            onClick={() => setPaletteOpen((v) => !v)}
            className={cn(
              'flex h-7 w-7 items-center justify-center rounded-lg transition-colors hover:bg-black/10',
              paletteOpen && 'bg-black/10'
            )}
          >
            <Palette className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            title={alwaysOnTop ? 'Pinned Always on Top (Click to unpin)' : 'Pin Always on Top'}
            onClick={() => void handleTogglePinOnTop()}
            className={cn(
              'flex h-7 w-7 items-center justify-center rounded-lg transition-colors hover:bg-black/10',
              alwaysOnTop && theme.accentText
            )}
          >
            <Pin className={cn('h-3.5 w-3.5 transition-transform', alwaysOnTop && 'fill-current -rotate-45')} />
          </button>

          <button
            type="button"
            title="Open Full StudyFlow Dashboard"
            onClick={() => void showMainStudyFlowWindow()}
            className="flex h-7 w-7 items-center justify-center rounded-lg opacity-80 transition-colors hover:bg-black/10 hover:opacity-100"
          >
            <ExternalLink className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            title="Minimize"
            onClick={() => void handleMinimize()}
            className="flex h-7 w-7 items-center justify-center rounded-lg opacity-80 transition-colors hover:bg-black/10 hover:opacity-100"
          >
            <Minus className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            title="Close Sticky Note"
            onClick={() => void handleClose()}
            className="flex h-7 w-7 items-center justify-center rounded-lg opacity-80 transition-colors hover:bg-rose-500/20 hover:text-rose-500 hover:opacity-100"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {paletteOpen && (
        <div
          className={cn(
            'flex items-center justify-between border-b px-3.5 py-2',
            theme.headerBg,
            theme.divider
          )}
        >
          <span className={cn('text-[11px] font-medium', theme.textSecondary)}>
            {theme.name}
          </span>
          <div className="flex items-center gap-2">
            {STICKY_THEMES.map((t) => (
              <button
                key={t.id}
                type="button"
                title={t.name}
                onClick={() => {
                  setPaletteId(t.id);
                  localStorage.setItem(PALETTE_STORAGE_KEY, t.id);
                  setPaletteOpen(false);
                }}
                className={cn(
                  'h-4 w-4 rounded-full border border-black/15 transition-transform hover:scale-125',
                  paletteId === t.id && 'scale-110 ring-2 ring-current ring-offset-1'
                )}
                style={{ backgroundColor: t.swatch }}
              />
            ))}
          </div>
        </div>
      )}

      <div className={cn('shrink-0 border-b px-3.5 pt-2.5 pb-2', theme.divider)}>
        <div className="flex items-center justify-between gap-2">
          <div>
            <div className="text-xs font-bold tracking-tight">{formattedShortDate}</div>
            <div className={cn('text-[11px] font-medium tabular-nums', theme.textSecondary)}>
              {todayTasks.length === 0
                ? 'Ready to plan today'
                : `${completedTasks.length} of ${todayTasks.length} completed (${completionPercent}%)`}
            </div>
          </div>

          <div className={cn('inline-flex rounded-xl p-0.5', theme.pillBg)}>
            <button
              type="button"
              onClick={() => setViewMode('tasks')}
              className={cn(
                'inline-flex items-center gap-1 rounded-[10px] px-2.5 py-1 text-[11px] font-semibold transition-all',
                viewMode === 'tasks'
                  ? 'bg-white/90 text-slate-900 shadow-sm'
                  : cn('opacity-75 hover:opacity-100', theme.textSecondary)
              )}
            >
              <ListTodo className="h-3 w-3" />
              Tasks
            </button>
            <button
              type="button"
              onClick={() => setViewMode('notes')}
              className={cn(
                'inline-flex items-center gap-1 rounded-[10px] px-2.5 py-1 text-[11px] font-semibold transition-all',
                viewMode === 'notes'
                  ? 'bg-white/90 text-slate-900 shadow-sm'
                  : cn('opacity-75 hover:opacity-100', theme.textSecondary)
              )}
            >
              <NotebookPen className="h-3 w-3" />
              Notes
            </button>
          </div>
        </div>

        <div className={cn('mt-2 h-1.5 w-full overflow-hidden rounded-full', theme.progressTrack)}>
          <div
            className={cn('h-full rounded-full transition-all duration-500 ease-out', theme.progressFill)}
            style={{ width: `${completionPercent}%` }}
          />
        </div>
      </div>

      {activeTimer && timerText && (
        <div className="shrink-0 px-3.5 pt-2.5">
          <div
            className={cn(
              'flex items-center justify-between rounded-xl border px-3 py-2 shadow-sm',
              theme.timerCard
            )}
          >
            <div className="flex min-w-0 items-center gap-2">
              <span
                className={cn(
                  'h-2 w-2 shrink-0 rounded-full',
                  activeTimer.status === 'running' ? 'animate-pulse bg-emerald-500' : 'bg-amber-500'
                )}
              />
              <div className="min-w-0">
                <div className="truncate text-[10px] font-semibold uppercase tracking-wider opacity-75">
                  {timerSubjectName}
                </div>
                <div className="font-mono text-sm font-bold leading-tight tabular-nums">
                  {timerText}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1">
              {activeTimer.status === 'running' ? (
                <button
                  type="button"
                  title="Pause Focus Timer"
                  onClick={() => void pauseTimer().then(notifyCrossWindowDataChanged)}
                  className="flex h-7 w-7 items-center justify-center rounded-lg bg-black/10 transition-colors hover:bg-black/15"
                >
                  <Pause className="h-3.5 w-3.5" />
                </button>
              ) : (
                <button
                  type="button"
                  title="Resume Focus Timer"
                  onClick={() => void resumeTimer().then(notifyCrossWindowDataChanged)}
                  className="flex h-7 w-7 items-center justify-center rounded-lg bg-black/10 transition-colors hover:bg-black/15"
                >
                  <Play className="h-3.5 w-3.5 fill-current" />
                </button>
              )}
              <button
                type="button"
                title="Finish & Save Session"
                onClick={() => void stopAndSaveTimer().then(notifyCrossWindowDataChanged)}
                className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-600 text-white transition-colors hover:bg-emerald-500"
              >
                <Square className="h-3 w-3 fill-current" />
              </button>
            </div>
          </div>
        </div>
      )}

      {viewMode === 'notes' ? (
        <StickyScratchpad
          theme={theme}
          value={jotText}
          onChange={(next) => {
            setJotText(next);
            localStorage.setItem(JOT_STORAGE_KEY, next);
          }}
        />
      ) : (
        <>
          <div className="flex-1 space-y-2 overflow-y-auto px-3.5 py-2.5">
            {todayTasks.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center px-4 py-8 text-center">
                <div
                  className={cn(
                    'mb-2.5 flex h-10 w-10 items-center justify-center rounded-2xl border',
                    theme.accentSoft
                  )}
                >
                  <Sparkles className="h-5 w-5" />
                </div>
                <p className="text-xs font-bold">Your study desk is clear</p>
                <p className={cn('mt-1 max-w-[210px] text-[11px] leading-relaxed', theme.textSecondary)}>
                  Type a goal below to pin your study checklist right onto your desktop.
                </p>
              </div>
            ) : (
              <>
                {pendingTasks.map((task) => {
                  const isPinned = task.id === pinnedTaskId;
                  const sub = task.subjectId ? subjectMap.get(task.subjectId) : undefined;
                  const prio = PRIORITY_META[task.priority];

                  return (
                    <div
                      key={task.id}
                      className={cn(
                        'group flex items-start justify-between gap-2 rounded-2xl border px-3 py-2.5 transition-all duration-150',
                        theme.cardBg,
                        theme.cardBorder,
                        isPinned && 'ring-2 ring-amber-400/70'
                      )}
                    >
                      <button
                        type="button"
                        onClick={() => void handleToggleTask(task.id)}
                        className="flex min-w-0 flex-1 items-start gap-2.5 text-left"
                      >
                        <span
                          className={cn(
                            'mt-0.5 flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full border-[1.75px] transition-all',
                            theme.checkIdle
                          )}
                        />
                        <div className="min-w-0 flex-1">
                          <div className="text-[12.5px] font-semibold leading-snug">
                            {task.title}
                          </div>
                          <div className={cn('mt-1 flex flex-wrap items-center gap-1.5 text-[10.5px]', theme.textSecondary)}>
                            <span
                              className="inline-block h-1.5 w-1.5 rounded-full"
                              style={{ backgroundColor: prio.color }}
                              title={`Priority: ${prio.label}`}
                            />
                            {sub ? (
                              <span className="truncate font-medium">{sub.name}</span>
                            ) : (
                              <span className={theme.textMuted}>{prio.label}</span>
                            )}
                            {task.startTime && (
                              <span className="inline-flex items-center gap-0.5 tabular-nums opacity-85">
                                <Clock className="h-2.5 w-2.5" />
                                {task.startTime}
                              </span>
                            )}
                          </div>
                        </div>
                      </button>

                      <div className="flex shrink-0 items-center gap-0.5 opacity-0 transition-opacity group-hover:opacity-100">
                        {!activeTimer && subjects.length > 0 && (
                          <button
                            type="button"
                            title="Start focus timer for this task"
                            onClick={() =>
                              void handleQuickTimerForTask(task.id, task.subjectId, task.title)
                            }
                            className="flex h-6 w-6 items-center justify-center rounded-lg hover:bg-black/10"
                          >
                            <Play className="h-3 w-3 fill-current" />
                          </button>
                        )}
                        <button
                          type="button"
                          title="Delete task"
                          onClick={() => void handleRemoveTask(task.id)}
                          className="flex h-6 w-6 items-center justify-center rounded-lg hover:bg-rose-500/15 hover:text-rose-500"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  );
                })}

                {completedTasks.length > 0 && (
                  <div className="pt-1">
                    <button
                      type="button"
                      onClick={() => setShowCompleted((v) => !v)}
                      className={cn(
                        'flex w-full items-center gap-1 rounded-lg px-1.5 py-1 text-[11px] font-semibold transition-colors hover:bg-black/5',
                        theme.textSecondary
                      )}
                    >
                      {showCompleted ? (
                        <ChevronDown className="h-3.5 w-3.5" />
                      ) : (
                        <ChevronRight className="h-3.5 w-3.5" />
                      )}
                      <span>Completed ({completedTasks.length})</span>
                    </button>

                    {showCompleted && (
                      <div className="mt-1.5 space-y-1.5">
                        {completedTasks.map((task) => (
                          <div
                            key={task.id}
                            className={cn(
                              'group flex items-center justify-between gap-2 rounded-xl border px-3 py-2 opacity-65 transition-opacity hover:opacity-90',
                              theme.cardBg,
                              theme.cardBorder
                            )}
                          >
                            <button
                              type="button"
                              onClick={() => void handleToggleTask(task.id)}
                              className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                            >
                              <span
                                className={cn(
                                  'flex h-[17px] w-[17px] shrink-0 items-center justify-center rounded-full border',
                                  theme.checkDone
                                )}
                              >
                                <Check className="h-2.5 w-2.5 stroke-[3]" />
                              </span>
                              <span className="truncate text-xs font-medium line-through">
                                {task.title}
                              </span>
                            </button>
                            <button
                              type="button"
                              title="Delete task"
                              onClick={() => void handleRemoveTask(task.id)}
                              className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg opacity-0 transition-opacity hover:bg-rose-500/15 hover:text-rose-500 group-hover:opacity-100"
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </>
            )}
          </div>

          <form
            onSubmit={(e) => void handleQuickAdd(e)}
            className={cn('shrink-0 border-t px-3 py-2.5', theme.divider)}
          >
            <div
              className={cn(
                'flex items-center gap-1.5 rounded-2xl border py-1 pr-1 pl-2.5 shadow-sm transition-all',
                theme.inputShell
              )}
            >
              <button
                type="button"
                onClick={handleCyclePriority}
                title={`Priority: ${PRIORITY_META[newTaskPriority].label} (Click to cycle)`}
                className="flex h-5 items-center gap-1 rounded-full px-1.5 text-[10px] font-semibold transition-colors hover:bg-black/5"
              >
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: PRIORITY_META[newTaskPriority].color }}
                />
                <span className={theme.textSecondary}>{PRIORITY_META[newTaskPriority].label}</span>
              </button>

              <input
                type="text"
                value={newTaskTitle}
                onChange={(e) => setNewTaskTitle(e.target.value)}
                placeholder="Add a study task..."
                className="min-w-0 flex-1 bg-transparent py-1 text-xs font-medium outline-none placeholder:opacity-60"
              />

              <button
                type="submit"
                title="Add task"
                disabled={!newTaskTitle.trim()}
                className={cn(
                  'flex h-7 w-7 shrink-0 items-center justify-center rounded-xl transition-all disabled:opacity-40',
                  theme.accentBg
                )}
              >
                <Plus className="h-3.5 w-3.5 stroke-[2.5]" />
              </button>
            </div>
          </form>
        </>
      )}
    </div>
  );
}
