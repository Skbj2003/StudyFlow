import { parseTimeToMinutes } from '@/utils/timeFormat';

export function validateNonEmptyText(value: string, fieldLabel: string): string {
  const trimmed = value.trim();
  if (!trimmed) {
    throw new Error(`${fieldLabel} is required.`);
  }
  return trimmed;
}

export function validateTimeRangeMinutes(
  startTime: string | null,
  endTime: string | null,
  fallbackMinutes = 60
): number {
  if (!startTime || !endTime) {
    return Math.max(5, Math.round(fallbackMinutes));
  }
  const start = parseTimeToMinutes(startTime);
  const end = parseTimeToMinutes(endTime);
  if (start === null || end === null || end <= start) {
    throw new Error('End time must be after start time.');
  }
  return end - start;
}
