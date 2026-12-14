import { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Square,
  Timer,
} from 'lucide-react';
import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { Card } from '@/components/common/Card';
import { ProgressRing } from '@/components/common/ProgressIndicators';
import { ManualSessionForm } from '@/components/tracker/ManualSessionForm';
import { SessionHistoryList } from '@/components/tracker/SessionHistoryList';
import { useWallClockTicker } from '@/hooks/useWallClockTicker';
import { computeElapsedTimerMs, useAppStore } from '@/store/useAppStore';
import { cn } from '@/utils/cn';
import { COUNTDOWN_MINUTE_PRESETS } from '@/utils/constants';
import {
  formatClockHms,
  formatSecondsToHoursMinutes,
  toLocalDateKey,
} from '@/utils/date';

export function StudyTracker() {
  const subjects = useAppStore((s) => s.subjects);
  const tasks = useAppStore((s) => s.tasks);
  const sessions = useAppStore((s) => s.sessions);
  const activeTimer = useAppStore((s) => s.activeTimer);
  const defaultCountdownMinutes = useAppStore((s) => s.settings.defaultCountdownMinutes);

  const startTimer = useAppStore((s) => s.startTimer);
  const pauseTimer = useAppStore((s) => s.pauseTimer);
  const resumeTimer = useAppStore((s) => s.resumeTimer);
  const stopAndSaveTimer = useAppStore((s) => s.stopAndSaveTimer);
  const discardTimer = useAppStore((s) => s.discardTimer);
  const updateActiveTimerNotes = useAppStore((s) => s.updateActiveTimerNotes);
  const addManualSession = useAppStore((s) => s.addManualSession);
  const deleteSession = useAppStore((s) => s.deleteSession);
  const toggleTaskStatus = useAppStore((s) => s.toggleTaskStatus);
  const setQuickModal = useAppStore((s) => s.setQuickModal);

  const [tab, setTab] = useState<'stopwatch' | 'countdown' | 'manual'>('stopwatch');
  const [selectedSubjectId, setSelectedSubjectId] = useState('');
  const [selectedTaskId, setSelectedTaskId] = useState('');
  const [countdownMinutes, setCountdownMinutes] = useState(String(defaultCountdownMinutes));
  const [sessionNotes, setSessionNotes] = useState('');
  const [markTaskDoneOnStop, setMarkTaskDoneOnStop] = useState(false);
  const [timerError, setTimerError] = useState('');

  const nowMs = useWallClockTicker(Boolean(activeTimer), 250);

  useEffect(() => {
    if (!selectedSubjectId && subjects.length > 0) {
      setSelectedSubjectId(subjects[0].id);
    }
  }, [subjects, selectedSubjectId]);

  useEffect(() => {
    setCountdownMinutes(String(defaultCountdownMinutes));
  }, [defaultCountdownMinutes]);

  useEffect(() => {
    if (activeTimer) {
      setTab(activeTimer.mode);
      setSessionNotes(activeTimer.notes);
      if (activeTimer.subjectId) setSelectedSubjectId(activeTimer.subjectId);
      setSelectedTaskId(activeTimer.taskId ?? '');
    }
  }, [activeTimer]);

  const taskMap = useMemo(() => new Map(tasks.map((t) => [t.id, t])), [tasks]);

  const availableTasksForTimer = useMemo(
    () =>
      tasks.filter(
        (t) =>
          t.status !== 'completed' &&
          t.status !== 'cancelled' &&
          (!selectedSubjectId || !t.subjectId || t.subjectId === selectedSubjectId)
      ),
    [tasks, selectedSubjectId]
  );

  const elapsedMs = activeTimer ? computeElapsedTimerMs(activeTimer, nowMs) : 0;
  const displaySeconds = useMemo(() => {
    if (!activeTimer) {
      if (tab === 'countdown') {
        return Math.max(1, Number(countdownMinutes) || defaultCountdownMinutes) * 60;
      }
      return 0;
    }
    if (activeTimer.mode === 'countdown' && activeTimer.targetDurationMs) {
      return Math.max(0, Math.ceil((activeTimer.targetDurationMs - elapsedMs) / 1000));
    }
    return Math.floor(elapsedMs / 1000);
  }, [activeTimer, tab, countdownMinutes, defaultCountdownMinutes, elapsedMs]);

  const countdownProgressPercent = useMemo(() => {
    if (!activeTimer || activeTimer.mode !== 'countdown' || !activeTimer.targetDurationMs) {
      return 0;
    }
    return Math.min(100, Math.round((elapsedMs / activeTimer.targetDurationMs) * 100));
  }, [activeTimer, elapsedMs]);

  const handleStart = async () => {
    setTimerError('');
    if (!selectedSubjectId) {
      setTimerError('Please create and select a subject before starting a study session.');
      return;
    }
    const mins = Number(countdownMinutes);
    if (tab === 'countdown' && (Number.isNaN(mins) || mins < 1 || mins > 480)) {
      setTimerError('Countdown target must be between 1 and 480 minutes.');
      return;
    }

    try {
      await startTimer({
        mode: tab === 'countdown' ? 'countdown' : 'stopwatch',
        subjectId: selectedSubjectId,
        taskId: selectedTaskId || null,
        targetMinutes: tab === 'countdown' ? mins : undefined,
        notes: sessionNotes,
      });
    } catch (err) {
      setTimerError(err instanceof Error ? err.message : 'Could not start timer.');
    }
  };

  const handleStopAndSave = async () => {
    const linkedTaskId = activeTimer?.taskId;
    const saved = await stopAndSaveTimer();
    if (saved && markTaskDoneOnStop && linkedTaskId) {
      const linked = taskMap.get(linkedTaskId);
      if (linked && linked.status !== 'completed') {
        await toggleTaskStatus(linkedTaskId);
      }
    }
    setSessionNotes('');
    setMarkTaskDoneOnStop(false);
  };

  const todayTotalSeconds = useMemo(() => {
    const todayKey = toLocalDateKey();
    return sessions
      .filter((s) => s.sessionDate === todayKey)
      .reduce((acc, s) => acc + s.durationSeconds, 0);
  }, [sessions]);

  return (
    <div className="space-y-5">
      {subjects.length === 0 && (
        <Card className="border-blue-500/35 bg-blue-500/10 p-4">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div className="text-xs text-text-primary">
              <strong>Create your first subject</strong> so every recorded study session is categorized accurately in your analytics.
            </div>
            <Button
              variant="primary"
              size="sm"
              icon={<Plus className="h-3.5 w-3.5" />}
              onClick={() => setQuickModal('add-subject')}
            >
              Add Subject
            </Button>
          </div>
        </Card>
      )}

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <Card variant="ambient-blue" className="p-5 sm:p-6 xl:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex rounded-xl border border-border bg-surface-elevated p-1">
              {(['stopwatch', 'countdown', 'manual'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  disabled={Boolean(activeTimer && m !== activeTimer.mode && m !== 'manual')}
                  onClick={() => setTab(m)}
                  className={cn(
                    'rounded-lg px-3.5 py-1.5 text-xs font-semibold capitalize transition-all',
                    tab === m
                      ? 'bg-blue-600 text-white shadow'
                      : 'text-text-secondary hover:text-text-primary disabled:opacity-40'
                  )}
                >
                  {m === 'manual' ? 'Manual Entry' : m}
                </button>
              ))}
            </div>

            <Badge tone="teal">
              Logged Today: {formatSecondsToHoursMinutes(todayTotalSeconds)}
            </Badge>
          </div>

          {tab === 'manual' ? (
            <ManualSessionForm
              subjects={subjects}
              tasks={tasks}
              onSubmit={async (input) => {
                await addManualSession(input);
              }}
            />
          ) : (
            <div className="mt-6 space-y-5">
              {timerError && (
                <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-400">
                  {timerError}
                </div>
              )}

              <div className="flex flex-col items-center justify-center rounded-2xl border border-border bg-surface-elevated/70 px-6 py-8">
                {activeTimer?.mode === 'countdown' ? (
                  <ProgressRing
                    percentage={countdownProgressPercent}
                    size={188}
                    strokeWidth={10}
                    label={formatClockHms(displaySeconds)}
                    sublabel={activeTimer.status === 'paused' ? 'Paused' : 'Remaining'}
                  />
                ) : (
                  <>
                    <div className="mb-2 flex items-center gap-2 text-xs font-medium text-text-secondary">
                      <Timer className="h-4 w-4 text-blue-400" />
                      <span>
                        {activeTimer
                          ? activeTimer.status === 'running'
                            ? 'Session In Progress (Timestamp Synced)'
                            : 'Session Paused'
                          : tab === 'countdown'
                            ? 'Countdown Focus Mode'
                            : 'Stopwatch Focus Mode'}
                      </span>
                    </div>
                    <div className="font-mono text-5xl font-bold tracking-tight text-text-primary tabular-nums sm:text-6xl">
                      {formatClockHms(displaySeconds)}
                    </div>
                  </>
                )}

                {!activeTimer && tab === 'countdown' && (
                  <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
                    {COUNTDOWN_MINUTE_PRESETS.map((mins) => (
                      <button
                        key={mins}
                        type="button"
                        onClick={() => setCountdownMinutes(String(mins))}
                        className={cn(
                          'rounded-xl border px-3 py-1 text-xs font-medium tabular-nums transition-colors',
                          Number(countdownMinutes) === mins
                            ? 'border-blue-500 bg-blue-500/15 text-blue-400'
                            : 'border-border bg-surface text-text-secondary hover:text-text-primary'
                        )}
                      >
                        {mins}m
                      </button>
                    ))}
                    <input
                      type="number"
                      min={1}
                      max={480}
                      value={countdownMinutes}
                      onChange={(e) => setCountdownMinutes(e.target.value)}
                      aria-label="Custom countdown minutes"
                      className="w-20 rounded-xl border border-border bg-surface px-2.5 py-1 text-center text-xs font-semibold text-text-primary outline-none focus:border-blue-500 tabular-nums"
                    />
                  </div>
                )}

                <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                  {!activeTimer ? (
                    <Button
                      variant="primary"
                      size="lg"
                      disabled={subjects.length === 0}
                      icon={<Play className="h-4 w-4 fill-current" />}
                      onClick={() => void handleStart()}
                    >
                      Start {tab === 'countdown' ? 'Countdown' : 'Stopwatch'}
                    </Button>
                  ) : (
                    <>
                      {activeTimer.status === 'running' ? (
                        <Button
                          variant="secondary"
                          size="lg"
                          icon={<Pause className="h-4 w-4" />}
                          onClick={() => void pauseTimer()}
                        >
                          Pause
                        </Button>
                      ) : (
                        <Button
                          variant="primary"
                          size="lg"
                          icon={<Play className="h-4 w-4 fill-current" />}
                          onClick={() => void resumeTimer()}
                        >
                          Resume
                        </Button>
                      )}

                      <Button
                        variant="primary"
                        size="lg"
                        className="bg-none bg-teal-600 hover:bg-teal-500"
                        icon={<Square className="h-3.5 w-3.5 fill-current" />}
                        onClick={() => void handleStopAndSave()}
                      >
                        Finish &amp; Save
                      </Button>

                      <Button
                        variant="ghost"
                        size="md"
                        icon={<RotateCcw className="h-3.5 w-3.5" />}
                        onClick={() => void discardTimer()}
                      >
                        Discard
                      </Button>
                    </>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-text-secondary">
                    Subject
                  </label>
                  <select
                    disabled={Boolean(activeTimer)}
                    value={selectedSubjectId}
                    onChange={(e) => setSelectedSubjectId(e.target.value)}
                    className="w-full rounded-xl border border-border bg-surface-elevated px-3 py-2 text-sm text-text-primary outline-none focus:border-blue-500 disabled:opacity-60"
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
                  <label className="mb-1 block text-xs font-medium text-text-secondary">
                    Associated Planner Task (optional)
                  </label>
                  <select
                    disabled={Boolean(activeTimer)}
                    value={selectedTaskId}
                    onChange={(e) => setSelectedTaskId(e.target.value)}
                    className="w-full rounded-xl border border-border bg-surface-elevated px-3 py-2 text-sm text-text-primary outline-none focus:border-blue-500 disabled:opacity-60"
                  >
                    <option value="">Unlinked focus session</option>
                    {availableTasksForTimer.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.title} ({t.scheduledDate})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-text-secondary">
                  Session Notes (auto-persisted while timer runs)
                </label>
                <textarea
                  rows={2}
                  value={sessionNotes}
                  onChange={(e) => {
                    setSessionNotes(e.target.value);
                    if (activeTimer) {
                      void updateActiveTimerNotes(e.target.value);
                    }
                  }}
                  placeholder="Key takeaways, pages studied, or problems completed..."
                  className="w-full rounded-xl border border-border bg-surface-elevated px-3 py-2 text-sm text-text-primary outline-none focus:border-blue-500"
                />
              </div>

              {activeTimer?.taskId && (
                <label className="flex cursor-pointer items-center gap-2 text-xs text-text-secondary">
                  <input
                    type="checkbox"
                    checked={markTaskDoneOnStop}
                    onChange={(e) => setMarkTaskDoneOnStop(e.target.checked)}
                    className="rounded border-border"
                  />
                  <CheckCircle2 className="h-3.5 w-3.5 text-teal-400" />
                  <span>Mark linked planner task as completed when I finish &amp; save</span>
                </label>
              )}
            </div>
          )}
        </Card>

        <SessionHistoryList
          sessions={sessions}
          subjects={subjects}
          tasks={tasks}
          onDelete={(id) => void deleteSession(id)}
        />
      </div>
    </div>
  );
}
