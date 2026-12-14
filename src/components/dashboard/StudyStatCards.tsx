import { CheckCircle2, Clock, Flame, ListChecks } from 'lucide-react';
import { Card } from '@/components/common/Card';
import { ProgressRing, SegmentedLinearBar } from '@/components/common/ProgressIndicators';
import type { DashboardMetrics } from '@/services/analytics/dashboardMetrics';
import { formatHoursMinutes } from '@/utils/date';

export function StudyStatCards({ metrics }: { metrics: DashboardMetrics }) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {/* 1. Planned vs Actual Study Hours */}
      <Card variant="ambient-blue" className="flex flex-col justify-between p-5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-text-secondary">Today&apos;s Study Hours</span>
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-blue-500/12 text-blue-400">
            <Clock className="h-4 w-4" />
          </span>
        </div>
        <div className="mt-3">
          <div className="text-2xl font-bold tracking-tight text-text-primary tabular-nums">
            {formatHoursMinutes(metrics.actualMinutesToday)}
          </div>
          <p className="mt-1 text-xs text-text-secondary tabular-nums">
            Planned today: <span className="font-medium text-text-primary">{formatHoursMinutes(metrics.plannedMinutesToday)}</span>
          </p>
        </div>
        <div className="mt-4">
          <SegmentedLinearBar percentage={metrics.targetProgressPercent} segments={10} />
        </div>
      </Card>

      {/* 2. Tasks Completed & Remaining */}
      <Card className="flex flex-col justify-between p-5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-text-secondary">Task Completion</span>
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-violet-500/12 text-violet-400">
            <ListChecks className="h-4 w-4" />
          </span>
        </div>
        <div className="mt-3 flex items-baseline justify-between gap-2">
          <div className="text-2xl font-bold tracking-tight text-text-primary tabular-nums">
            {metrics.taskCompletionPercent}%
          </div>
          <span className="text-xs text-text-secondary tabular-nums">
            {metrics.completedTasksToday} / {metrics.totalTasksToday} tasks
          </span>
        </div>
        <div className="mt-3 flex items-center justify-between border-t border-border pt-3 text-xs">
          <span className="flex items-center gap-1.5 text-teal-400 tabular-nums">
            <CheckCircle2 className="h-3.5 w-3.5" />
            {metrics.completedTasksToday} Completed
          </span>
          <span className="text-text-secondary tabular-nums">
            {metrics.remainingTasksToday} Remaining
          </span>
        </div>
      </Card>

      {/* 3. Current Study Streak */}
      <Card className="flex flex-col justify-between p-5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-text-secondary">Study Streak</span>
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-500/12 text-amber-400">
            <Flame className="h-4 w-4" />
          </span>
        </div>
        <div className="mt-3">
          <div className="text-2xl font-bold tracking-tight text-text-primary tabular-nums">
            {metrics.studyStreakDays} {metrics.studyStreakDays === 1 ? 'Day' : 'Days'}
          </div>
          <p className="mt-1 text-xs text-text-secondary">
            {metrics.studyStreakDays > 0
              ? 'Consecutive days with recorded study sessions'
              : 'Complete a study session to start your streak'}
          </p>
        </div>
        <div className="mt-3 flex items-center gap-1.5 text-[11px] text-text-muted">
          <span className="inline-block h-2 w-2 rounded-full bg-teal-400" />
          <span>Calculated from SQLite session history</span>
        </div>
      </Card>

      {/* 4. Circular Daily Progress Indicator */}
      <Card variant="ambient-teal" className="flex items-center justify-between gap-4 p-5">
        <div className="min-w-0">
          <span className="text-xs font-medium text-text-secondary">Daily Progress</span>
          <div className="mt-2 text-lg font-semibold text-text-primary tabular-nums">
            {formatHoursMinutes(metrics.actualMinutesToday)}
          </div>
          <p className="mt-0.5 text-xs text-text-secondary tabular-nums">
            of {formatHoursMinutes(metrics.dailyTargetMinutes)} target
          </p>
          <p className="mt-2 text-[11px] text-teal-400">
            {metrics.actualMinutesToday >= metrics.dailyTargetMinutes
              ? 'Target achieved'
              : `${formatHoursMinutes(metrics.dailyTargetMinutes - metrics.actualMinutesToday)} remaining`}
          </p>
        </div>
        <ProgressRing
          percentage={metrics.targetProgressPercent}
          size={92}
          strokeWidth={8}
          label={`${metrics.targetProgressPercent}%`}
        />
      </Card>
    </div>
  );
}
