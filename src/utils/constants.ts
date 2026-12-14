export const SUBJECT_COLOR_PALETTE = [
  '#3B82F6',
  '#8B5CF6',
  '#14B8A6',
  '#F59E0B',
  '#EC4899',
  '#10B981',
] as const;

export const COUNTDOWN_MINUTE_PRESETS = [25, 45, 50, 60, 90] as const;

export const PLANNER_TIMELINE_HOURS = Array.from({ length: 18 }, (_, i) => i + 6); // 06:00..23:00

export const APP_VERSION = '1.0.0';
