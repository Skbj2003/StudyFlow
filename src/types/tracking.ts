import type { DailyGoal, Examination, StudyTask, Subject, Topic } from '@/types/entities';
import type { BackupStatus, CloudProviderId, StudyMode, ThemeMode } from '@/types/navigation';

export interface StudySession {
  id: string;
  subjectId: string;
  taskId: string | null;
  mode: StudyMode;
  sessionDate: string; // YYYY-MM-DD
  startTime: string; // ISO string
  endTime: string; // ISO string
  durationSeconds: number;
  notes: string;
  clientToken: string;
  createdAt: string;
}

export interface ActiveTimerState {
  subjectId: string | null;
  taskId: string | null;
  mode: 'stopwatch' | 'countdown';
  status: 'running' | 'paused';
  startedAtMs: number;
  pausedAtMs: number | null;
  accumulatedPausedMs: number;
  targetDurationMs: number | null;
  notes: string;
  sessionToken: string;
  updatedAt: string;
}

export interface BackupRecord {
  id: string;
  provider: CloudProviderId;
  remoteFileId: string | null;
  fileName: string;
  backupVersion: number;
  fileSizeBytes: number;
  checksum: string;
  status: BackupStatus;
  errorMessage: string | null;
  createdAt: string;
}

export interface SyncMetadataRecord {
  key: string;
  value: string;
  updatedAt: string;
}

export interface AppSettings {
  userName: string;
  theme: ThemeMode;
  dailyTargetMinutes: number;
  weeklyTargetMinutes: number;
  defaultCountdownMinutes: number;
  shortBreakMinutes: number;
  notificationsEnabled: boolean;
  soundEnabled: boolean;
  autoBackupEnabled: boolean;
  backupFrequency: 'daily' | 'weekly' | 'manual';
  googleClientId: string;
  connectedProvider: CloudProviderId | null;
  connectedAccountEmail: string | null;
  pendingBackup: boolean;
  lastBackupAt: string | null;
}

export interface StudyFlowBackupBundle {
  format: 'studyflow-backup';
  schemaVersion: number;
  backupVersion: number;
  exportedAt: string;
  appVersion: string;
  checksum: string;
  payload: {
    subjects: Subject[];
    topics: Topic[];
    examinations: Examination[];
    tasks: StudyTask[];
    studySessions: StudySession[];
    dailyGoals: DailyGoal[];
    settings: Partial<AppSettings>;
  };
}
