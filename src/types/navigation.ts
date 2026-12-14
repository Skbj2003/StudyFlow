export type NavPageId =
  | 'dashboard'
  | 'planner'
  | 'tracker'
  | 'subjects'
  | 'analytics'
  | 'examinations'
  | 'settings';

export type ThemeMode = 'dark' | 'light';

export type TaskPriority = 'low' | 'medium' | 'high' | 'urgent';

export type TaskStatus =
  | 'upcoming'
  | 'in_progress'
  | 'completed'
  | 'pending'
  | 'cancelled';

export type StudyMode = 'stopwatch' | 'countdown' | 'manual';

export type CloudProviderId = 'google_drive' | 'onedrive' | 'local_file';

export type BackupStatus = 'pending' | 'uploaded' | 'failed' | 'restored';
