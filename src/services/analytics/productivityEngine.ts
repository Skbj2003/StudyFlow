import {
  buildYearlyHeatmapGrid,
  type HeatmapCell,
} from '@/services/analytics/heatmapBuilder';
import type { StudySession, StudyTask, Subject, Topic } from '@/types/domain';
import { addDaysToDateKey, getCurrentWeekDays, toLocalDateKey } from '@/utils/date';

export type { HeatmapCell };

export interface ProductivityReport {
  daily: {
    actualMinutes: number;
    plannedMinutes: number;
    completedTasks: number;
    totalTasks: number;
    taskCompletionRate: number;
    dailyTargetMinutes: number;
    dailyTargetAttainment: number;
  };
  weekly: {
    days: Array<{
      day: string;
      dateKey: string;
      actualHours: number;
      plannedHours: number;
      actualMinutes: number;
      plannedMinutes: number;
    }>;
    totalMinutes: number;
    averageDailyMinutes: number;
    mostProductiveDay: { label: string; minutes: number } | null;
    weeklyTargetMinutes: number;
    weeklyTargetAttainment: number;
  };
  monthly: {
    trend: Array<{
      dateKey: string;
      shortDate: string;
      hours: number;
      minutes: number;
    }>;
    totalMinutes: number;
    completedTasks: number;
    subjectDistribution: Array<{
      subjectId: string;
      name: string;
      color: string;
      minutes: number;
      hours: number;
      percent: number;
    }>;
  };
  subjects: Array<{
    subjectId: string;
    name: string;
    color: string;
    completedHours: number;
    targetHours: number;
    shareOfTotalPercent: number;
    progressPercent: number;
    completedTopics: number;
    totalTopics: number;
  }>;
  heatmapWeeks: HeatmapCell[][];
  activeDaysPastYear: number;
  productivityScore: {
    overall: number;
    factors: Array<{
      label: string;
      weightPercent: number;
      scorePercent: number;
      detail: string;
    }>;
  };
}

export function computeProductivityReport(params: {
  subjects: Subject[];
  topics: Topic[];
  tasks: StudyTask[];
  sessions: StudySession[];
  dailyTargetMinutes: number;
  weeklyTargetMinutes: number;
  now?: Date;
}): ProductivityReport {
  const now = params.now ?? new Date();
  const todayKey = toLocalDateKey(now);
  const dailyTarget = Math.max(15, params.dailyTargetMinutes);
  const weeklyTarget = Math.max(60, params.weeklyTargetMinutes);

  const minutesByDate = new Map<string, number>();
  for (const s of params.sessions) {
    minutesByDate.set(
      s.sessionDate,
      (minutesByDate.get(s.sessionDate) ?? 0) + s.durationSeconds / 60
    );
  }

  const plannedByDate = new Map<string, number>();
  for (const t of params.tasks) {
    if (t.status === 'cancelled') continue;
    plannedByDate.set(
      t.scheduledDate,
      (plannedByDate.get(t.scheduledDate) ?? 0) + t.plannedMinutes
    );
  }

  // --- A. Daily ---
  const todayTasks = params.tasks.filter(
    (t) => t.scheduledDate === todayKey && t.status !== 'cancelled'
  );
  const todayCompletedTasks = todayTasks.filter((t) => t.status === 'completed').length;
  const todayActualMins = Math.round(minutesByDate.get(todayKey) ?? 0);
  const todayPlannedMins = Math.round(plannedByDate.get(todayKey) ?? 0);
  const todayTaskRate =
    todayTasks.length > 0 ? Math.round((todayCompletedTasks / todayTasks.length) * 100) : 0;
  const dailyAttainment = Math.min(100, Math.round((todayActualMins / dailyTarget) * 100));

  // --- B. Weekly & F. Planned vs Actual ---
  const weekDays = getCurrentWeekDays(now);
  let bestDay: { label: string; minutes: number } | null = null;
  let weeklyTotalMins = 0;

  const weeklySeries = weekDays.map((wd) => {
    const actualMinutes = Math.round(minutesByDate.get(wd.dateKey) ?? 0);
    const plannedMinutes = Math.round(plannedByDate.get(wd.dateKey) ?? 0);
    weeklyTotalMins += actualMinutes;
    if (actualMinutes > 0 && (!bestDay || actualMinutes > bestDay.minutes)) {
      bestDay = { label: `${wd.shortLabel} (${wd.dateKey})`, minutes: actualMinutes };
    }
    return {
      day: wd.shortLabel,
      dateKey: wd.dateKey,
      actualMinutes,
      plannedMinutes,
      actualHours: Number((actualMinutes / 60).toFixed(2)),
      plannedHours: Number((plannedMinutes / 60).toFixed(2)),
    };
  });

  const weeklyAttainment = Math.min(100, Math.round((weeklyTotalMins / weeklyTarget) * 100));

  // --- C. Monthly (Past 30 Days) ---
  const monthStartKey = addDaysToDateKey(todayKey, -29);
  const monthlyTrend: ProductivityReport['monthly']['trend'] = [];
  let monthlyTotalMinutes = 0;

  for (let i = -29; i <= 0; i++) {
    const dk = addDaysToDateKey(todayKey, i);
    const mins = Math.round(minutesByDate.get(dk) ?? 0);
    monthlyTotalMinutes += mins;
    monthlyTrend.push({
      dateKey: dk,
      shortDate: dk.slice(5), // MM-DD
      minutes: mins,
      hours: Number((mins / 60).toFixed(2)),
    });
  }

  const monthlyCompletedTasks = params.tasks.filter(
    (t) =>
      t.scheduledDate >= monthStartKey &&
      t.scheduledDate <= todayKey &&
      t.status === 'completed'
  ).length;

  const subjectMap = new Map(params.subjects.map((s) => [s.id, s]));
  const monthlySubjectMinutes = new Map<string, number>();
  let monthlySessionMinsSum = 0;
  for (const s of params.sessions) {
    if (s.sessionDate >= monthStartKey && s.sessionDate <= todayKey) {
      const m = s.durationSeconds / 60;
      monthlySessionMinsSum += m;
      monthlySubjectMinutes.set(s.subjectId, (monthlySubjectMinutes.get(s.subjectId) ?? 0) + m);
    }
  }

  const monthlySubjectDistribution = Array.from(monthlySubjectMinutes.entries())
    .map(([subjectId, mins]) => {
      const sub = subjectMap.get(subjectId);
      const rounded = Math.round(mins);
      return {
        subjectId,
        name: sub?.name ?? 'General Study',
        color: sub?.color ?? '#3B82F6',
        minutes: rounded,
        hours: Number((rounded / 60).toFixed(1)),
        percent: monthlySessionMinsSum > 0 ? Math.round((mins / monthlySessionMinsSum) * 100) : 0,
      };
    })
    .sort((a, b) => b.minutes - a.minutes);

  // --- D. Subject Analytics (All-Time) ---
  const totalAllTimeSeconds = params.sessions.reduce((acc, s) => acc + s.durationSeconds, 0);
  const subjectAnalytics = params.subjects.map((sub) => {
    const subSecs = params.sessions
      .filter((s) => s.subjectId === sub.id)
      .reduce((acc, s) => acc + s.durationSeconds, 0);
    const completedHours = Number((subSecs / 3600).toFixed(1));
    const shareOfTotalPercent =
      totalAllTimeSeconds > 0 ? Math.round((subSecs / totalAllTimeSeconds) * 100) : 0;

    const subTopics = params.topics.filter((t) => t.subjectId === sub.id);
    const completedTopics = subTopics.filter((t) => t.isCompleted).length;

    const progressPercent =
      sub.targetHours > 0
        ? Math.min(100, Math.round(((subSecs / 3600) / sub.targetHours) * 100))
        : subTopics.length > 0
          ? Math.round((completedTopics / subTopics.length) * 100)
          : 0;

    return {
      subjectId: sub.id,
      name: sub.name,
      color: sub.color,
      completedHours,
      targetHours: sub.targetHours,
      shareOfTotalPercent,
      progressPercent,
      completedTopics,
      totalTopics: subTopics.length,
    };
  });

  // --- E. 365-Day GitHub-Style Consistency Heatmap ---
  const { heatmapWeeks, activeDaysPastYear } = buildYearlyHeatmapGrid({
    minutesByDate,
    dailyTargetMinutes: dailyTarget,
    now,
    totalWeeks: 52,
  });

  // --- Transparent Multi-Factor Productivity Calculation ---
  // 1. Study Time Consistency (past 7 days active days / 7) - 25%
  let activeLast7 = 0;
  for (let i = -6; i <= 0; i++) {
    if ((minutesByDate.get(addDaysToDateKey(todayKey, i)) ?? 0) > 0) {
      activeLast7 += 1;
    }
  }
  const consistencyScore = Math.round((activeLast7 / 7) * 100);

  // 2. Planned Task Completion Rate (past 7 days) - 25%
  const last7Start = addDaysToDateKey(todayKey, -6);
  const weekScheduledTasks = params.tasks.filter(
    (t) => t.scheduledDate >= last7Start && t.scheduledDate <= todayKey && t.status !== 'cancelled'
  );
  const weekDoneTasks = weekScheduledTasks.filter((t) => t.status === 'completed').length;
  const taskRateScore =
    weekScheduledTasks.length > 0
      ? Math.round((weekDoneTasks / weekScheduledTasks.length) * 100)
      : 0;

  // 3. Actual vs Planned Hours Alignment (current week) - 20%
  const weekPlannedMins = weeklySeries.reduce((acc, d) => acc + d.plannedMinutes, 0);
  const actualVsPlannedScore =
    weekPlannedMins > 0
      ? Math.min(100, Math.round((weeklyTotalMins / weekPlannedMins) * 100))
      : weeklyTotalMins > 0
        ? 100
        : 0;

  // 4. Subject Progress Average - 15%
  const subjectProgressScore =
    subjectAnalytics.length > 0
      ? Math.round(
          subjectAnalytics.reduce((acc, s) => acc + s.progressPercent, 0) / subjectAnalytics.length
        )
      : 0;

  // 5. Daily & Weekly Target Attainment (50/50 blend) - 15%
  const targetBlendScore = Math.round((dailyAttainment + weeklyAttainment) / 2);

  const overall = Math.round(
    consistencyScore * 0.25 +
      taskRateScore * 0.25 +
      actualVsPlannedScore * 0.2 +
      subjectProgressScore * 0.15 +
      targetBlendScore * 0.15
  );

  return {
    daily: {
      actualMinutes: todayActualMins,
      plannedMinutes: todayPlannedMins,
      completedTasks: todayCompletedTasks,
      totalTasks: todayTasks.length,
      taskCompletionRate: todayTaskRate,
      dailyTargetMinutes: dailyTarget,
      dailyTargetAttainment: dailyAttainment,
    },
    weekly: {
      days: weeklySeries,
      totalMinutes: weeklyTotalMins,
      averageDailyMinutes: Math.round(weeklyTotalMins / 7),
      mostProductiveDay: bestDay,
      weeklyTargetMinutes: weeklyTarget,
      weeklyTargetAttainment: weeklyAttainment,
    },
    monthly: {
      trend: monthlyTrend,
      totalMinutes: monthlyTotalMinutes,
      completedTasks: monthlyCompletedTasks,
      subjectDistribution: monthlySubjectDistribution,
    },
    subjects: subjectAnalytics,
    heatmapWeeks,
    activeDaysPastYear,
    productivityScore: {
      overall,
      factors: [
        {
          label: 'Study Consistency (7d)',
          weightPercent: 25,
          scorePercent: consistencyScore,
          detail: `${activeLast7} of 7 recent days had recorded study sessions`,
        },
        {
          label: 'Task Completion Rate (7d)',
          weightPercent: 25,
          scorePercent: taskRateScore,
          detail: `${weekDoneTasks} of ${weekScheduledTasks.length} scheduled tasks completed`,
        },
        {
          label: 'Actual vs Planned Hours',
          weightPercent: 20,
          scorePercent: actualVsPlannedScore,
          detail: `${(weeklyTotalMins / 60).toFixed(1)}h actual vs ${(weekPlannedMins / 60).toFixed(1)}h planned this week`,
        },
        {
          label: 'Subject Progress',
          weightPercent: 15,
          scorePercent: subjectProgressScore,
          detail: `Average completion across ${subjectAnalytics.length} active subjects`,
        },
        {
          label: 'Daily & Weekly Targets',
          weightPercent: 15,
          scorePercent: targetBlendScore,
          detail: `${dailyAttainment}% daily target • ${weeklyAttainment}% weekly target`,
        },
      ],
    },
  };
}
