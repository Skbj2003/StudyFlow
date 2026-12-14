import { useMemo, useState } from 'react';
import { Clock, History, Trash2 } from 'lucide-react';
import { Badge } from '@/components/common/Badge';
import { Card, CardHeader } from '@/components/common/Card';
import { EmptyState } from '@/components/common/EmptyState';
import type { StudySession, StudyTask, Subject } from '@/types/domain';
import { formatSecondsToHoursMinutes } from '@/utils/date';

interface SessionHistoryListProps {
  sessions: StudySession[];
  subjects: Subject[];
  tasks: StudyTask[];
  onDelete: (sessionId: string) => void;
}

export function SessionHistoryList({
  sessions,
  subjects,
  tasks,
  onDelete,
}: SessionHistoryListProps) {
  const [subjectFilter, setSubjectFilter] = useState('all');

  const subjectMap = useMemo(() => new Map(subjects.map((s) => [s.id, s])), [subjects]);
  const taskMap = useMemo(() => new Map(tasks.map((t) => [t.id, t])), [tasks]);

  const filtered = useMemo(
    () =>
      sessions.filter((s) => (subjectFilter === 'all' ? true : s.subjectId === subjectFilter)),
    [sessions, subjectFilter]
  );

  return (
    <Card className="flex flex-col p-5 xl:col-span-5">
      <CardHeader
        title="Session History"
        subtitle={`${filtered.length} recorded study ${filtered.length === 1 ? 'session' : 'sessions'}`}
        action={
          <select
            value={subjectFilter}
            onChange={(e) => setSubjectFilter(e.target.value)}
            className="rounded-xl border border-border bg-surface-elevated px-2.5 py-1 text-xs text-text-primary outline-none"
          >
            <option value="all">All Subjects</option>
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        }
      />

      {filtered.length === 0 ? (
        <EmptyState
          className="mt-5 flex-1"
          icon={<History className="h-5 w-5" />}
          title="No study sessions recorded yet"
          description="Start a stopwatch or countdown block, or log a manual entry to build your permanent study history."
        />
      ) : (
        <div className="mt-4 max-h-[540px] space-y-2.5 overflow-y-auto pr-1">
          {filtered.slice(0, 40).map((sess) => {
            const sub = subjectMap.get(sess.subjectId);
            const task = sess.taskId ? taskMap.get(sess.taskId) : undefined;
            const startClock = new Date(sess.startTime).toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit',
            });
            const endClock = new Date(sess.endTime).toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit',
            });

            return (
              <div
                key={sess.id}
                className="flex items-start justify-between gap-3 rounded-xl border border-border bg-surface-elevated/60 px-3.5 py-3"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: sub?.color ?? '#3B82F6' }}
                    />
                    <span className="text-xs font-semibold text-text-primary">
                      {sub?.name ?? 'Subject'}
                    </span>
                    <Badge tone="neutral" className="capitalize">
                      {sess.mode}
                    </Badge>
                  </div>

                  {task && (
                    <div className="truncate text-[11px] text-blue-400">Task: {task.title}</div>
                  )}

                  <div className="flex items-center gap-2 text-[11px] text-text-secondary tabular-nums">
                    <Clock className="h-3 w-3" />
                    <span>{sess.sessionDate}</span>
                    <span>•</span>
                    <span>
                      {startClock} – {endClock}
                    </span>
                  </div>

                  {sess.notes && <p className="text-xs text-text-secondary">{sess.notes}</p>}
                </div>

                <div className="flex shrink-0 flex-col items-end gap-2">
                  <span className="text-sm font-bold text-teal-400 tabular-nums">
                    {formatSecondsToHoursMinutes(sess.durationSeconds)}
                  </span>
                  <button
                    type="button"
                    title="Delete session record"
                    onClick={() => onDelete(sess.id)}
                    className="rounded p-1 text-text-muted transition-colors hover:text-rose-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </Card>
  );
}
