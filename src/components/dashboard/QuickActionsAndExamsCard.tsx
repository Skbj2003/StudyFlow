import { BookPlus, CalendarDays, GraduationCap, Play, Plus } from 'lucide-react';
import { Badge } from '@/components/common/Badge';
import { Card, CardHeader } from '@/components/common/Card';
import { EmptyState } from '@/components/common/EmptyState';
import type { DashboardMetrics } from '@/services/analytics/dashboardMetrics';

export function QuickActionsAndExamsCard({
  upcomingExams,
  onAddTask,
  onStartSession,
  onAddSubject,
  onViewPlanner,
  onViewExaminations,
}: {
  upcomingExams: DashboardMetrics['upcomingExams'];
  onAddTask: () => void;
  onStartSession: () => void;
  onAddSubject: () => void;
  onViewPlanner: () => void;
  onViewExaminations: () => void;
}) {
  const actions = [
    {
      label: 'Add New Task',
      sublabel: 'Plan a time block',
      icon: Plus,
      tone: 'text-blue-400 bg-blue-500/12',
      onClick: onAddTask,
    },
    {
      label: 'Start Session',
      sublabel: 'Stopwatch or countdown',
      icon: Play,
      tone: 'text-teal-400 bg-teal-500/12',
      onClick: onStartSession,
    },
    {
      label: 'Add Subject',
      sublabel: 'Create course tracker',
      icon: BookPlus,
      tone: 'text-violet-400 bg-violet-500/12',
      onClick: onAddSubject,
    },
    {
      label: 'Day Planner',
      sublabel: 'Inspect full timeline',
      icon: CalendarDays,
      tone: 'text-indigo-400 bg-indigo-500/12',
      onClick: onViewPlanner,
    },
  ];

  return (
    <div className="space-y-4">
      <Card className="p-5">
        <CardHeader title="Quick Actions" subtitle="Jump straight into your study workflow" />
        <div className="mt-4 grid grid-cols-2 gap-2.5">
          {actions.map((action) => {
            const Icon = action.icon;
            return (
              <button
                key={action.label}
                type="button"
                onClick={action.onClick}
                className="flex items-center gap-3 rounded-xl border border-border bg-surface-elevated/70 p-3 text-left transition-all hover:border-border-strong hover:bg-surface-subtle"
              >
                <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${action.tone}`}>
                  <Icon className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <div className="truncate text-xs font-semibold text-text-primary">{action.label}</div>
                  <div className="truncate text-[11px] text-text-secondary">{action.sublabel}</div>
                </div>
              </button>
            );
          })}
        </div>
      </Card>

      <Card className="p-5">
        <CardHeader
          title="Upcoming Examinations"
          subtitle="Countdowns for scheduled exams"
          action={
            <button
              type="button"
              onClick={onViewExaminations}
              className="text-xs font-medium text-blue-400 hover:text-blue-300"
            >
              Manage
            </button>
          }
        />
        {upcomingExams.length === 0 ? (
          <EmptyState
            className="mt-4 py-6"
            icon={<GraduationCap className="h-5 w-5" />}
            title="No upcoming exams added"
            description="Add exam dates in the Examinations view to track countdowns and readiness."
          />
        ) : (
          <div className="mt-4 space-y-2.5">
            {upcomingExams.map((exam) => (
              <div
                key={exam.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-border bg-surface-elevated/60 px-3.5 py-2.5"
              >
                <div className="min-w-0">
                  <div className="truncate text-xs font-semibold text-text-primary">{exam.title}</div>
                  <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-text-secondary">
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: exam.subjectColor }}
                    />
                    <span className="truncate">{exam.subjectName}</span>
                    <span>•</span>
                    <span>{exam.examDate}</span>
                  </div>
                </div>
                <Badge tone={exam.daysRemaining <= 7 ? 'rose' : 'violet'}>
                  {exam.daysRemaining === 0 ? 'Today' : `${exam.daysRemaining}d left`}
                </Badge>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
