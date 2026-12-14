import { toLocalDateKey } from '@/utils/date';

export interface HeatmapCell {
  dateKey: string;
  minutes: number;
  level: 0 | 1 | 2 | 3 | 4;
}

export function intensityLevel(minutes: number, dailyTarget: number): 0 | 1 | 2 | 3 | 4 {
  if (minutes <= 0) return 0;
  const ratio = minutes / Math.max(60, dailyTarget);
  if (ratio < 0.25) return 1;
  if (ratio < 0.55) return 2;
  if (ratio < 0.9) return 3;
  return 4;
}

export function buildYearlyHeatmapGrid(params: {
  minutesByDate: Map<string, number>;
  dailyTargetMinutes: number;
  now: Date;
  totalWeeks?: number;
}): { heatmapWeeks: HeatmapCell[][]; activeDaysPastYear: number } {
  const totalWeeks = params.totalWeeks ?? 52;
  const todayKey = toLocalDateKey(params.now);
  const endCursor = new Date(
    params.now.getFullYear(),
    params.now.getMonth(),
    params.now.getDate()
  );
  const daysToSaturday = 6 - endCursor.getDay();
  endCursor.setDate(endCursor.getDate() + daysToSaturday);

  const startCursor = new Date(endCursor);
  startCursor.setDate(endCursor.getDate() - totalWeeks * 7 + 1);

  const heatmapWeeks: HeatmapCell[][] = [];
  let activeDaysPastYear = 0;

  const iter = new Date(startCursor);
  for (let w = 0; w < totalWeeks; w++) {
    const col: HeatmapCell[] = [];
    for (let d = 0; d < 7; d++) {
      const dk = toLocalDateKey(iter);
      const mins = Math.round(params.minutesByDate.get(dk) ?? 0);
      if (mins > 0 && dk <= todayKey) {
        activeDaysPastYear += 1;
      }
      col.push({
        dateKey: dk,
        minutes: dk <= todayKey ? mins : 0,
        level: dk <= todayKey ? intensityLevel(mins, params.dailyTargetMinutes) : 0,
      });
      iter.setDate(iter.getDate() + 1);
    }
    heatmapWeeks.push(col);
  }

  return { heatmapWeeks, activeDaysPastYear };
}
