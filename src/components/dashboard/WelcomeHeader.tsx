import { Calendar, Sparkles, Target } from 'lucide-react';
import { Badge } from '@/components/common/Badge';
import { Card } from '@/components/common/Card';
import {
  formatHoursMinutes,
  formatReadableDate,
  getTimeOfDayGreeting,
} from '@/utils/date';

interface WelcomeHeaderProps {
  userName: string;
  dailyTargetMinutes: number;
  actualMinutesToday: number;
  remainingTasksToday: number;
}

export function WelcomeHeader({
  userName,
  dailyTargetMinutes,
  actualMinutesToday,
  remainingTasksToday,
}: WelcomeHeaderProps) {
  const now = new Date();
  const greeting = getTimeOfDayGreeting(now);
  const dateText = formatReadableDate(now);

  const subtleMessage =
    actualMinutesToday >= dailyTargetMinutes
      ? 'Daily target reached. Keep your momentum steady or review notes.'
      : remainingTasksToday > 0
        ? `${remainingTasksToday} scheduled ${remainingTasksToday === 1 ? 'task' : 'tasks'} queued for today. Focus on one block at a time.`
        : 'Quiet consistency builds exam confidence. Schedule a block or start a focus session.';

  return (
    <Card variant="ambient-blue" className="p-5 sm:p-6">
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="blue">
              <Calendar className="h-3 w-3" />
              {dateText}
            </Badge>
            <Badge tone="teal">
              <Target className="h-3 w-3" />
              Daily Target: {formatHoursMinutes(dailyTargetMinutes)}
            </Badge>
          </div>
          <h2 className="text-xl font-bold tracking-tight text-text-primary sm:text-2xl">
            {greeting}, {userName}
          </h2>
          <p className="flex items-center gap-1.5 text-sm text-text-secondary">
            <Sparkles className="h-3.5 w-3.5 shrink-0 text-violet-400" />
            <span>{subtleMessage}</span>
          </p>
        </div>

        <div className="flex items-center gap-4 rounded-xl border border-border bg-surface-elevated/80 px-4 py-3">
          <div>
            <div className="text-[11px] font-medium uppercase tracking-wider text-text-muted">
              Logged Today
            </div>
            <div className="mt-0.5 text-xl font-bold text-text-primary tabular-nums">
              {formatHoursMinutes(actualMinutesToday)}
              <span className="ml-1.5 text-xs font-normal text-text-secondary">
                / {formatHoursMinutes(dailyTargetMinutes)}
              </span>
            </div>
          </div>
        </div>
      </div>
    </Card>
  );
}
