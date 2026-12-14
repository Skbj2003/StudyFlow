import { ChevronRight, Clock, ListChecks } from 'lucide-react';
import { Badge } from '@/components/common/Badge';
import { Card } from '@/components/common/Card';
import type { Subject } from '@/types/domain';

interface SubjectCardProps {
  subject: Subject;
  completedHours: number;
  sessionsCount: number;
  completedTasks: number;
  totalTasks: number;
  completedTopics: number;
  totalTopics: number;
  progressPercent: number;
  onOpen: () => void;
}

export function SubjectCard({
  subject,
  completedHours,
  sessionsCount,
  completedTasks,
  totalTasks,
  completedTopics,
  totalTopics,
  progressPercent,
  onOpen,
}: SubjectCardProps) {
  return (
    <Card
      interactive
      onClick={onOpen}
      className="flex cursor-pointer flex-col justify-between p-5"
    >
      <div>
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <span
              className="h-3.5 w-3.5 shrink-0 rounded-full"
              style={{ backgroundColor: subject.color }}
            />
            <h3 className="truncate text-sm font-semibold text-text-primary">{subject.name}</h3>
          </div>
          <Badge tone="blue" className="tabular-nums">
            {progressPercent}%
          </Badge>
        </div>

        <p className="mt-2 line-clamp-2 min-h-[32px] text-xs text-text-secondary">
          {subject.description || 'Click to add syllabus topics and inspect sessions.'}
        </p>

        <div className="mt-4">
          <div className="mb-1.5 flex items-center justify-between text-[11px] text-text-secondary tabular-nums">
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3 w-3 text-blue-400" />
              {completedHours.toFixed(1)}h / {subject.targetHours}h
            </span>
            <span>{sessionsCount} sessions</span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-surface-subtle">
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{
                width: `${progressPercent}%`,
                backgroundColor: subject.color,
              }}
            />
          </div>
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between border-t border-border pt-3 text-xs text-text-secondary">
        <div className="flex items-center gap-3 tabular-nums">
          <span>
            Tasks:{' '}
            <strong className="text-text-primary">
              {completedTasks}/{totalTasks}
            </strong>
          </span>
          <span className="inline-flex items-center gap-1">
            <ListChecks className="h-3.5 w-3.5 text-violet-400" />
            Topics:{' '}
            <strong className="text-text-primary">
              {completedTopics}/{totalTopics}
            </strong>
          </span>
        </div>
        <span className="inline-flex items-center gap-0.5 font-medium text-blue-400">
          Details
          <ChevronRight className="h-3.5 w-3.5" />
        </span>
      </div>
    </Card>
  );
}
