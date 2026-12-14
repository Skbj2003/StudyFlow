import { useEffect, useState } from 'react';
import { Moon, Pause, Play, Plus, StickyNote, Sun } from 'lucide-react';
import { Button } from '@/components/common/Button';
import { openDesktopStickyNote } from '@/services/desktop/stickyWindowService';
import { computeElapsedTimerMs, useAppStore } from '@/store/useAppStore';
import type { NavPageId } from '@/types/domain';
import { formatClockHms, formatReadableDate } from '@/utils/date';

const PAGE_META: Record<NavPageId, { title: string; subtitle: string }> = {
  dashboard: {
    title: 'Dashboard',
    subtitle: 'Overview of your daily study plan, hours, and exam readiness',
  },
  planner: {
    title: 'Day Planner',
    subtitle: 'Time-blocked schedule and unfinished task management',
  },
  tracker: {
    title: 'Study Tracker',
    subtitle: 'Timestamp-accurate stopwatch, countdown timer, and session logs',
  },
  subjects: {
    title: 'Subjects',
    subtitle: 'Courses, topic checklists, target hours, and subject progress',
  },
  analytics: {
    title: 'Productivity Analytics',
    subtitle: 'Historical study habits, completion rates, and consistency heatmap',
  },
  examinations: {
    title: 'Examinations',
    subtitle: 'Exam dates, countdowns, and targeted revision plans',
  },
  settings: {
    title: 'Settings',
    subtitle: 'Theme, daily targets, notifications, and cloud backup preferences',
  },
};

export function TopBar() {
  const activePage = useAppStore((s) => s.activePage);
  const setActivePage = useAppStore((s) => s.setActivePage);
  const setQuickModal = useAppStore((s) => s.setQuickModal);
  const theme = useAppStore((s) => s.settings.theme);
  const setTheme = useAppStore((s) => s.setTheme);
  const activeTimer = useAppStore((s) => s.activeTimer);
  const subjects = useAppStore((s) => s.subjects);

  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    if (!activeTimer) return;
    const id = window.setInterval(() => setNowMs(Date.now()), 500);
    return () => window.clearInterval(id);
  }, [activeTimer]);

  const meta = PAGE_META[activePage];
  const readableDate = formatReadableDate();

  let activeTimerLabel: string | null = null;
  if (activeTimer) {
    const elapsedMs = computeElapsedTimerMs(activeTimer, nowMs);
    const displaySeconds =
      activeTimer.mode === 'countdown' && activeTimer.targetDurationMs
        ? Math.max(0, Math.ceil((activeTimer.targetDurationMs - elapsedMs) / 1000))
        : Math.floor(elapsedMs / 1000);
    const subj = subjects.find((s) => s.id === activeTimer.subjectId);
    activeTimerLabel = `${formatClockHms(displaySeconds)} • ${subj?.name ?? 'Session'}`;
  }

  return (
    <header className="flex h-15 shrink-0 items-center justify-between gap-3 border-b border-border bg-surface/70 px-5 py-2.5 backdrop-blur-md">
      <div className="min-w-0">
        <div className="flex items-center gap-2.5">
          <h1 className="truncate text-base font-semibold tracking-tight text-text-primary sm:text-lg">
            {meta.title}
          </h1>
          <span className="hidden rounded-full border border-border bg-surface-elevated px-2.5 py-0.5 text-[11px] font-medium text-text-secondary xl:inline-flex">
            {readableDate}
          </span>
        </div>
        <p className="hidden truncate text-xs text-text-secondary md:block">{meta.subtitle}</p>
      </div>

      <div className="flex items-center gap-2">
        {activeTimer && activeTimerLabel && (
          <button
            type="button"
            onClick={() => setActivePage('tracker')}
            className="flex items-center gap-2 rounded-xl border border-teal-500/35 bg-teal-500/12 px-2.5 py-1.5 text-xs font-semibold text-teal-400 transition-colors hover:bg-teal-500/20"
          >
            {activeTimer.status === 'running' ? (
              <span className="h-2 w-2 animate-pulse rounded-full bg-teal-400" />
            ) : (
              <Pause className="h-3 w-3" />
            )}
            <span className="font-mono tabular-nums">{activeTimerLabel}</span>
          </button>
        )}

        <button
          type="button"
          onClick={() => void setTheme(theme === 'dark' ? 'light' : 'dark')}
          aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
          title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
          className="flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-surface-elevated text-text-secondary transition-colors hover:border-border-strong hover:text-text-primary"
        >
          {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>

        <button
          type="button"
          onClick={() => void openDesktopStickyNote()}
          title="Pop out always-on-top Desktop Sticky Note"
          className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-amber-400/35 bg-amber-400/12 px-3 text-xs font-semibold text-amber-300 transition-all hover:border-amber-400/60 hover:bg-amber-400/20"
        >
          <StickyNote className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Desktop Sticky</span>
        </button>

        <Button
          variant="secondary"
          size="md"
          icon={<Plus className="h-4 w-4 text-blue-400" />}
          onClick={() => setQuickModal('add-task')}
        >
          <span className="hidden lg:inline">Add Task</span>
        </Button>

        <Button
          variant="primary"
          size="md"
          icon={<Play className="h-3.5 w-3.5 fill-current" />}
          onClick={() => setActivePage('tracker')}
        >
          <span className="hidden sm:inline">
            {activeTimer ? 'Timer' : 'Focus'}
          </span>
        </Button>
      </div>
    </header>
  );
}
