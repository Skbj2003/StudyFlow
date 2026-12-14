import { calculateStudyStreak } from '@/services/analytics/streakCalculator';
import type { Examination, StudySession, StudyTask, Subject } from '@/types/domain';
import { daysUntil, getCurrentWeekDays, toLocalDateKey } from '@/utils/date';

export interface DashboardMetrics {
  todayKey: string;
  plannedMinutesToday: number;
  actualMinutesToday: number;
  dailyTargetMinutes: number;
  targetProgressPercent: number;
  completedTasksToday: number;
  remainingTasksToday: number;
  totalTasksToday: number;
  taskCompletionPercent: number;
  studyStreakDays: number;
  weeklyHours: Array<{
    day: string;
    dateKey: string;
    hours: number;
    minutes: number;
    isToday: boolean;
  }>;
  subjectBreakdown: Array<{
    subjectId: string;
    name: string;
    color: string;
    minutes: number;
    hours: number;
    percent: number;
  }>;
  todayTasks: StudyTask[];
  upcomingExams: Array<Examination & { subjectName: string; subjectColor: string; daysRemaining: number }>;
}

export function computeDashboardMetrics(params: {
  subjects: Subject[];
  tasks: StudyTask[];
  sessions: StudySession[];
  examinations: Examination[];
  dailyTargetMinutes: number;
  now?: Date;
}): DashboardMetrics {
  const now = params.now ?? new Date();
  const todayKey = toLocalDateKey(now);

  const todayTasks = params.tasks
    .filter((t) => t.scheduledDate === todayKey && t.status !== 'cancelled')
    .sort((a, b) => (a.startTime ?? '99:99').localeCompare(b.startTime ?? '99:99'));

  const plannedMinutesToday = todayTasks.reduce((sum, task) => sum + task.plannedMinutes, 0);
  const completedTasksToday = todayTasks.filter((t) => t.status === 'completed').length;
  const totalTasksToday = todayTasks.length;
  const remainingTasksToday = totalTasksToday - completedTasksToday;
  const taskCompletionPercent =
    totalTasksToday > 0 ? Math.round((completedTasksToday / totalTasksToday) * 100) : 0;

  const actualSecondsToday = params.sessions
    .filter((s) => s.sessionDate === todayKey)
    .reduce((sum, s) => sum + s.durationSeconds, 0);
  const actualMinutesToday = Math.round(actualSecondsToday / 60);

  const dailyTargetMinutes = Math.max(1, params.dailyTargetMinutes);
  const targetProgressPercent = Math.min(
    100,
    Math.round((actualMinutesToday / dailyTargetMinutes) * 100)
  );

  const weekDays = getCurrentWeekDays(now);
  const minutesByDate = new Map<string, number>();
  for (const session of params.sessions) {
    const prev = minutesByDate.get(session.sessionDate) ?? 0;
    minutesByDate.set(session.sessionDate, prev + session.durationSeconds / 60);
  }

  const weeklyHours = weekDays.map((day) => {
    const minutes = Math.round(minutesByDate.get(day.dateKey) ?? 0);
    return {
      day: day.shortLabel,
      dateKey: day.dateKey,
      minutes,
      hours: Number((minutes / 60).toFixed(2)),
      isToday: day.isToday,
    };
  });

  const subjectMap = new Map(params.subjects.map((sub) => [sub.id, sub]));
  const minutesBySubject = new Map<string, number>();
  let totalMinutesAll = 0;

  for (const session of params.sessions) {
    const mins = session.durationSeconds / 60;
    totalMinutesAll += mins;
    minutesBySubject.set(
      session.subjectId,
      (minutesBySubject.get(session.subjectId) ?? 0) + mins
    );
  }

  const subjectBreakdown = Array.from(minutesBySubject.entries())
    .map(([subjectId, mins]) => {
      const subject = subjectMap.get(subjectId);
      const roundedMins = Math.round(mins);
      return {
        subjectId,
        name: subject?.name ?? 'General Study',
        color: subject?.color ?? '#3B82F6',
        minutes: roundedMins,
        hours: Number((roundedMins / 60).toFixed(1)),
        percent: totalMinutesAll > 0 ? Math.round((mins / totalMinutesAll) * 100) : 0,
      };
    })
    .sort((a, b) => b.minutes - a.minutes);

  const upcomingExams = params.examinations
    .map((exam) => {
      const subject = subjectMap.get(exam.subjectId);
      return {
        ...exam,
        subjectName: subject?.name ?? 'Subject',
        subjectColor: subject?.color ?? '#8B5CF6',
        daysRemaining: daysUntil(exam.examDate, now),
      };
    })
    .filter((exam) => exam.daysRemaining >= 0)
    .sort((a, b) => a.daysRemaining - b.daysRemaining)
    .slice(0, 4);

  return {
    todayKey,
    plannedMinutesToday,
    actualMinutesToday,
    dailyTargetMinutes,
    targetProgressPercent,
    completedTasksToday,
    remainingTasksToday,
    totalTasksToday,
    taskCompletionPercent,
    studyStreakDays: calculateStudyStreak(params.sessions, now),
    weeklyHours,
    subjectBreakdown,
    todayTasks,
    upcomingExams,
  };
}
