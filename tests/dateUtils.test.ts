import assert from 'node:assert/strict';
import {
  addDaysToDateKey,
  daysUntil,
  formatClockHms,
  formatHoursMinutes,
  getCurrentWeekDays,
  minutesToTimeHm,
  parseTimeToMinutes,
  toLocalDateKey,
} from '@/utils/date';
import { validateNonEmptyText, validateTimeRangeMinutes } from '@/utils/validation';

assert.equal(toLocalDateKey(new Date(2026, 11, 14)), '2026-12-14');
assert.equal(addDaysToDateKey('2026-12-31', 1), '2027-01-01');
assert.equal(addDaysToDateKey('2026-03-01', -1), '2026-02-28');
assert.equal(daysUntil('2026-12-28', new Date(2026, 11, 14, 15)), 14);
assert.equal(daysUntil('2026-12-13', new Date(2026, 11, 14)), -1);

assert.equal(formatHoursMinutes(0), '0m');
assert.equal(formatHoursMinutes(60), '1h');
assert.equal(formatHoursMinutes(95), '1h 35m');
assert.equal(formatClockHms(3661), '01:01:01');
assert.equal(formatClockHms(-5), '00:00:00');

assert.equal(parseTimeToMinutes('09:30'), 570);
assert.equal(parseTimeToMinutes(null), null);
assert.equal(minutesToTimeHm(570), '09:30');
assert.equal(minutesToTimeHm(99999), '23:59');

const week = getCurrentWeekDays(new Date(2026, 11, 14)); // Monday
assert.equal(week.length, 7);
assert.equal(week[0].dateKey, '2026-12-14');
assert.equal(week[0].isToday, true);
assert.equal(week[6].shortLabel, 'Sun');

assert.equal(validateNonEmptyText('  hi ', 'Title'), 'hi');
assert.throws(() => validateNonEmptyText('   ', 'Title'), /Title is required/);
assert.equal(validateTimeRangeMinutes('09:00', '10:30'), 90);
assert.equal(validateTimeRangeMinutes(null, null, 45), 45);
assert.throws(() => validateTimeRangeMinutes('10:00', '09:00'), /End time/);

console.log('dateUtils: all assertions passed');
