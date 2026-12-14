import { useMemo } from 'react';
import { QuickActionsAndExamsCard } from '@/components/dashboard/QuickActionsAndExamsCard';
import { StudyStatCards } from '@/components/dashboard/StudyStatCards';
import { SubjectDistributionCard } from '@/components/dashboard/SubjectDistributionCard';
import { TodayScheduleCard } from '@/components/dashboard/TodayScheduleCard';
import { WeeklyOverviewChart } from '@/components/dashboard/WeeklyOverviewChart';
import { WelcomeHeader } from '@/components/dashboard/WelcomeHeader';
import { computeDashboardMetrics } from '@/services/analytics/dashboardMetrics';
import { useAppStore } from '@/store/useAppStore';

export function Dashboard() {
  const settings = useAppStore((s) => s.settings);
  const subjects = useAppStore((s) => s.subjects);
  const tasks = useAppStore((s) => s.tasks);
  const sessions = useAppStore((s) => s.sessions);
  const examinations = useAppStore((s) => s.examinations);
  const setActivePage = useAppStore((s) => s.setActivePage);
  const setQuickModal = useAppStore((s) => s.setQuickModal);
  const toggleTaskStatus = useAppStore((s) => s.toggleTaskStatus);

  const metrics = useMemo(
    () =>
      computeDashboardMetrics({
        subjects,
        tasks,
        sessions,
        examinations,
        dailyTargetMinutes: settings.dailyTargetMinutes,
      }),
    [subjects, tasks, sessions, examinations, settings.dailyTargetMinutes]
  );

  return (
    <div className="space-y-5">
      <WelcomeHeader
        userName={settings.userName}
        dailyTargetMinutes={settings.dailyTargetMinutes}
        actualMinutesToday={metrics.actualMinutesToday}
        remainingTasksToday={metrics.remainingTasksToday}
      />

      <StudyStatCards metrics={metrics} />

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <div className="xl:col-span-7">
          <WeeklyOverviewChart weeklyHours={metrics.weeklyHours} />
        </div>
        <div className="xl:col-span-5">
          <SubjectDistributionCard
            breakdown={metrics.subjectBreakdown}
            onStartSession={() => setActivePage('tracker')}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <div className="xl:col-span-7">
          <TodayScheduleCard
            tasks={metrics.todayTasks}
            subjects={subjects}
            onToggleTask={toggleTaskStatus}
            onAddTask={() => setQuickModal('add-task')}
            onOpenPlanner={() => setActivePage('planner')}
          />
        </div>
        <div className="xl:col-span-5">
          <QuickActionsAndExamsCard
            upcomingExams={metrics.upcomingExams}
            onAddTask={() => setQuickModal('add-task')}
            onStartSession={() => setActivePage('tracker')}
            onAddSubject={() => setQuickModal('add-subject')}
            onViewPlanner={() => setActivePage('planner')}
            onViewExaminations={() => setActivePage('examinations')}
          />
        </div>
      </div>
    </div>
  );
}
