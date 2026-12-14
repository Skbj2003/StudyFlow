import { CalendarClock, Check, Plus, StickyNote } from 'lucide-react';
import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { Card, CardHeader } from '@/components/common/Card';
import { EmptyState } from '@/components/common/EmptyState';
import { openDesktopStickyNote } from '@/services/desktop/stickyWindowService';
import type { StudyTask, Subject } from '@/types/domain';
import { cn } from '@/utils/cn';

const PRIORITY_TONE: Record<StudyTask['priority'], 'neutral' | 'blue' | 'amber' | 'rose'> = {
  low: 'neutral',
  medium: 'blue',
  high: 'amber',
  urgent: 'rose',
};

export function TodayScheduleCard({
  tasks,
  subjects,
  onToggleTask,
  onAddTask,
  onOpenPlanner,
}: {
  tasks: StudyTask[];
  subjects: Subject[];
  onToggleTask: (taskId: string) => void;
  onAddTask: () => void;
  onOpenPlanner: () => void;
}) {
  const subjectMap = new Map(subjects.map((s) => [s.id, s]));

  return (
    <Card className="flex flex-col p-5">
      <CardHeader
        title="Today's Schedule"
        subtitle="Upcoming and completed study activities"
        action={
          <div className="flex items-center gap-1.5">
            <Button
              variant="secondary"
              size="sm"
              icon={<StickyNote className="h-3.5 w-3.5 text-amber-400" />}
              onClick={() => void openDesktopStickyNote()}
            >
              Pin Sticky
            </Button>
            <Button variant="ghost" size="sm" onClick={onOpenPlanner}>
              Planner
            </Button>
          </div>
        }
      />

      {tasks.length === 0 ? (
        <EmptyState
          className="mt-4 flex-1"
          icon={<CalendarClock className="h-5 w-5" />}
          title="No activities scheduled today"
          description="Create time-blocked study tasks to build your daily plan."
          action={
            <Button variant="primary" size="sm" icon={<Plus className="h-3.5 w-3.5" />} onClick={onAddTask}>
              Add Study Task
            </Button>
          }
        />
      ) : (
        <div className="mt-4 space-y-2.5">
          {tasks.slice(0, 6).map((task) => {
            const subject = task.subjectId ? subjectMap.get(task.subjectId) : undefined;
            const isCompleted = task.status === 'completed';

            return (
              <div
                key={task.id}
                className={cn(
                  'flex items-center justify-between gap-3 rounded-xl border border-border bg-surface-elevated/60 px-3.5 py-2.5 transition-colors hover:border-border-strong',
                  isCompleted && 'opacity-70'
                )}
              >
                <div className="flex min-w-0 items-center gap-3">
                  <button
                    type="button"
                    onClick={() => onToggleTask(task.id)}
                    aria-label={isCompleted ? `Mark ${task.title} incomplete` : `Mark ${task.title} complete`}
                    className={cn(
                      'flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors',
                      isCompleted
                        ? 'border-teal-500 bg-teal-500 text-slate-950'
                        : 'border-border-strong bg-surface hover:border-blue-400'
                    )}
                  >
                    {isCompleted && <Check className="h-3.5 w-3.5 stroke-[2.5]" />}
                  </button>

                  <div className="min-w-0">
                    <div
                      className={cn(
                        'truncate text-sm font-medium text-text-primary',
                        isCompleted && 'line-through text-text-secondary'
                      )}
                    >
                      {task.title}
                    </div>
                    <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-text-secondary">
                      <span className="inline-flex items-center gap-1.5">
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{ backgroundColor: subject?.color ?? '#64748B' }}
                        />
                        {subject?.name ?? 'General Study'}
                      </span>
                      <Badge tone={PRIORITY_TONE[task.priority]} className="px-1.5 py-0 text-[10px] capitalize">
                        {task.priority}
                      </Badge>
                    </div>
                  </div>
                </div>

                <div className="shrink-0 text-right text-xs font-medium text-text-secondary tabular-nums">
                  {task.startTime && task.endTime
                    ? `${task.startTime} – ${task.endTime}`
                    : `${task.plannedMinutes}m`}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </Card>
  );
}
