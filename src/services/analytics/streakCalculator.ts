import type { StudySession } from '@/types/domain';
import { toLocalDateKey } from '@/utils/date';

export function calculateStudyStreak(sessions: StudySession[], anchor: Date = new Date()): number {
  if (sessions.length === 0) return 0;
  const activeDates = new Set(
    sessions.filter((s) => s.durationSeconds > 0).map((s) => s.sessionDate)
  );
  if (activeDates.size === 0) return 0;

  const cursor = new Date(anchor.getFullYear(), anchor.getMonth(), anchor.getDate());
  const todayKey = toLocalDateKey(cursor);

  if (!activeDates.has(todayKey)) {
    cursor.setDate(cursor.getDate() - 1);
  }

  let streak = 0;
  while (activeDates.has(toLocalDateKey(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}
