import { AlertCircle, ArrowRight } from 'lucide-react';
import { Button } from '@/components/common/Button';
import { Card } from '@/components/common/Card';
import type { StudyTask } from '@/types/domain';
import { formatShortDateKey } from '@/utils/date';

interface UnfinishedTasksBannerProps {
  tasks: StudyTask[];
  todayKey: string;
  plannerDate: string;
  onRescheduleMany: (taskIds: string[], targetDate: string) => void;
}

export function UnfinishedTasksBanner({
  tasks,
  todayKey,
  plannerDate,
  onRescheduleMany,
}: UnfinishedTasksBannerProps) {
  if (tasks.length === 0) return null;

  return (
    <Card className="border-amber-500/35 bg-amber-500/8 p-4">
      <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
        <div className="flex items-start gap-3">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
          <div>
            <div className="text-sm font-semibold text-text-primary">
              {tasks.length} Unfinished {tasks.length === 1 ? 'Task' : 'Tasks'} From Previous Days
            </div>
            <p className="mt-0.5 text-xs text-text-secondary">
              Unfinished tasks never disappear when a day ends. Reschedule them to today or any chosen date.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            icon={<ArrowRight className="h-3.5 w-3.5 text-amber-400" />}
            onClick={() => onRescheduleMany(tasks.map((t) => t.id), todayKey)}
          >
            Move All to Today ({todayKey})
          </Button>
          {plannerDate !== todayKey && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => onRescheduleMany(tasks.map((t) => t.id), plannerDate)}
            >
              Move All to {plannerDate}
            </Button>
          )}
        </div>
      </div>

      <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-3">
        {tasks.slice(0, 6).map((task) => (
          <div
            key={task.id}
            className="flex items-center justify-between gap-2 rounded-xl border border-border bg-surface/80 px-3 py-2 text-xs"
          >
            <div className="min-w-0">
              <div className="truncate font-medium text-text-primary">{task.title}</div>
              <div className="text-[11px] text-text-secondary">Originally {task.scheduledDate}</div>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onRescheduleMany([task.id], plannerDate)}
            >
              Move to {formatShortDateKey(plannerDate)}
            </Button>
          </div>
        ))}
      </div>
    </Card>
  );
}
