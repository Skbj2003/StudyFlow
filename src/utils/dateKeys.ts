export function toLocalDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function dateKeyToDate(dateKey: string): Date {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y || 2026, (m || 1) - 1, d || 1);
}

export function addDaysToDateKey(dateKey: string, deltaDays: number): string {
  const d = dateKeyToDate(dateKey);
  d.setDate(d.getDate() + deltaDays);
  return toLocalDateKey(d);
}

export function getCurrentWeekDays(anchor: Date = new Date()): Array<{
  dateKey: string;
  shortLabel: string;
  isToday: boolean;
}> {
  const todayKey = toLocalDateKey(anchor);
  const dayOfWeek = anchor.getDay();
  const mondayOffset = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  const monday = new Date(anchor);
  monday.setHours(0, 0, 0, 0);
  monday.setDate(anchor.getDate() + mondayOffset);

  const labels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  return labels.map((shortLabel, idx) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + idx);
    const dateKey = toLocalDateKey(d);
    return {
      dateKey,
      shortLabel,
      isToday: dateKey === todayKey,
    };
  });
}

export function daysUntil(targetDateKey: string, anchor: Date = new Date()): number {
  const start = new Date(anchor.getFullYear(), anchor.getMonth(), anchor.getDate());
  const [y, m, d] = targetDateKey.split('-').map(Number);
  const target = new Date(y, (m || 1) - 1, d || 1);
  return Math.round((target.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
}
