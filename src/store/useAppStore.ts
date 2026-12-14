import { create } from 'zustand';
import {
  buildBackupBundle,
  cloudProviders,
  type RemoteBackupFileMeta,
} from '@/services/backup/backupService';
import { dal, DEFAULT_APP_SETTINGS } from '@/services/database/repositories';
import { notifyCrossWindowDataChanged } from '@/services/desktop/stickyWindowService';
import { createBackupSyncManager } from '@/services/synchronization/syncService';
import type {
  ActiveTimerState,
  AppSettings,
  BackupRecord,
  DailyGoal,
  Examination,
  NavPageId,
  StudyMode,
  StudySession,
  StudyTask,
  Subject,
  TaskPriority,
  TaskStatus,
  ThemeMode,
  Topic,
} from '@/types/domain';
import { toLocalDateKey } from '@/utils/date';

export type QuickActionModal = 'none' | 'add-task' | 'add-subject';

export interface ToastBanner {
  id: string;
  tone: 'success' | 'error' | 'info';
  message: string;
}

const syncManager = createBackupSyncManager(dal);

export function computeElapsedTimerMs(timer: ActiveTimerState, nowMs: number = Date.now()): number {
  const effectiveEnd =
    timer.status === 'paused' && timer.pausedAtMs !== null ? timer.pausedAtMs : nowMs;
  return Math.max(0, effectiveEnd - timer.startedAtMs - timer.accumulatedPausedMs);
}

interface AppState {
  activePage: NavPageId;
  selectedSubjectId: string | null;
  plannerDate: string;
  sidebarCollapsed: boolean;
  quickModal: QuickActionModal;
  isHydrating: boolean;
  isInitialized: boolean;
  dbDriver: string;
  dataError: string | null;
  toast: ToastBanner | null;
  recoveredSessionNotice: boolean;

  settings: AppSettings;
  subjects: Subject[];
  topics: Topic[];
  tasks: StudyTask[];
  sessions: StudySession[];
  examinations: Examination[];
  dailyGoals: DailyGoal[];
  backupHistory: BackupRecord[];
  remoteBackups: RemoteBackupFileMeta[];
  activeTimer: ActiveTimerState | null;

  // Initialization & UI
  initializeApp: () => Promise<void>;
  refreshAll: () => Promise<void>;
  setActivePage: (page: NavPageId) => void;
  openSubjectDetail: (subjectId: string | null) => void;
  setPlannerDate: (dateKey: string) => void;
  toggleSidebar: () => void;
  setQuickModal: (modal: QuickActionModal) => void;
  showToast: (tone: ToastBanner['tone'], message: string) => void;
  dismissToast: () => void;
  dismissRecoveredNotice: () => void;

  // Settings & Daily Goals
  setTheme: (theme: ThemeMode) => Promise<void>;
  updateSettings: (partial: Partial<AppSettings>) => Promise<void>;
  upsertDailyGoal: (goalDate: string, targetMinutes: number, notes?: string) => Promise<void>;

  // Subjects & Topics
  addSubject: (input: {
    name: string;
    description: string;
    color: string;
    targetHours: number;
  }) => Promise<Subject>;
  updateSubject: (
    id: string,
    patch: Partial<Pick<Subject, 'name' | 'description' | 'color' | 'targetHours'>>
  ) => Promise<void>;
  deleteSubject: (id: string) => Promise<void>;
  addTopic: (subjectId: string, title: string) => Promise<void>;
  toggleTopic: (topicId: string) => Promise<void>;
  deleteTopic: (topicId: string) => Promise<void>;

  // Tasks & Day Planner
  addTask: (input: {
    title: string;
    subjectId: string | null;
    examinationId?: string | null;
    scheduledDate: string;
    startTime: string | null;
    endTime: string | null;
    plannedMinutes: number;
    priority: TaskPriority;
    description?: string;
    notes?: string;
    status?: TaskStatus;
  }) => Promise<StudyTask>;
  updateTask: (
    id: string,
    patch: Partial<
      Pick<
        StudyTask,
        | 'title'
        | 'subjectId'
        | 'examinationId'
        | 'description'
        | 'notes'
        | 'scheduledDate'
        | 'startTime'
        | 'endTime'
        | 'plannedMinutes'
        | 'priority'
        | 'status'
      >
    >
  ) => Promise<void>;
  toggleTaskStatus: (taskId: string) => Promise<void>;
  rescheduleTasks: (taskIds: string[], targetDate: string) => Promise<void>;
  deleteTask: (taskId: string) => Promise<void>;

  // Study Tracker & Crash-Safe Active Timer
  startTimer: (input: {
    mode: 'stopwatch' | 'countdown';
    subjectId: string;
    taskId: string | null;
    targetMinutes?: number;
    notes?: string;
  }) => Promise<void>;
  pauseTimer: () => Promise<void>;
  resumeTimer: () => Promise<void>;
  updateActiveTimerNotes: (notes: string) => Promise<void>;
  stopAndSaveTimer: () => Promise<StudySession | null>;
  discardTimer: () => Promise<void>;
  addManualSession: (input: {
    subjectId: string;
    taskId: string | null;
    sessionDate: string;
    startTimeHm: string;
    endTimeHm: string;
    notes?: string;
  }) => Promise<StudySession>;
  deleteSession: (sessionId: string) => Promise<void>;

  // Examinations
  addExamination: (input: {
    subjectId: string;
    title: string;
    examDate: string;
    examTime?: string | null;
    location?: string;
    notes?: string;
    preparationPercent?: number;
  }) => Promise<Examination>;
  updateExamination: (
    id: string,
    patch: Partial<
      Pick<
        Examination,
        'subjectId' | 'title' | 'examDate' | 'examTime' | 'location' | 'notes' | 'preparationPercent'
      >
    >
  ) => Promise<void>;
  deleteExamination: (id: string) => Promise<void>;

  // Cloud Backup & Local Export/Restore
  connectGoogleWithToken: (token: string) => Promise<void>;
  connectGoogleOAuth: (clientId: string) => Promise<void>;
  disconnectCloudAccount: () => Promise<void>;
  triggerManualCloudBackup: () => Promise<void>;
  fetchRemoteBackups: () => Promise<void>;
  restoreCloudBackup: (remoteFileId: string, fileName: string) => Promise<void>;
  exportLocalBackupJson: () => Promise<{ fileName: string; content: string }>;
  restoreLocalBackupJson: (rawJson: string, fileName: string) => Promise<void>;
  runPendingBackupCheck: () => Promise<void>;
}

async function markMutationForAutoBackup(get: () => AppState, set: (partial: Partial<AppState>) => void) {
  void notifyCrossWindowDataChanged();
  const { settings } = get();
  if (!settings.autoBackupEnabled || !settings.connectedProvider) return;
  if (typeof navigator !== 'undefined' && !navigator.onLine && !settings.pendingBackup) {
    await dal.settings.save({ pendingBackup: true });
    set({ settings: { ...settings, pendingBackup: true } });
  }
}

export const useAppStore = create<AppState>((set, get) => ({
  activePage: 'dashboard',
  selectedSubjectId: null,
  plannerDate: toLocalDateKey(),
  sidebarCollapsed: false,
  quickModal: 'none',
  isHydrating: true,
  isInitialized: false,
  dbDriver: 'initializing',
  dataError: null,
  toast: null,
  recoveredSessionNotice: false,

  settings: DEFAULT_APP_SETTINGS,
  subjects: [],
  topics: [],
  tasks: [],
  sessions: [],
  examinations: [],
  dailyGoals: [],
  backupHistory: [],
  remoteBackups: [],
  activeTimer: null,

  showToast: (tone, message) => {
    const id = crypto.randomUUID();
    set({ toast: { id, tone, message } });
    if (typeof window !== 'undefined') {
      window.setTimeout(() => {
        if (get().toast?.id === id) {
          set({ toast: null });
        }
      }, 4200);
    }
  },
  dismissToast: () => set({ toast: null }),
  dismissRecoveredNotice: () => set({ recoveredSessionNotice: false }),

  initializeApp: async () => {
    if (get().isInitialized) return;
    set({ isHydrating: true, dataError: null });
    try {
      const client = await dal.getClient();
      await get().refreshAll();
      const recovered = get().activeTimer !== null;
      set({
        isHydrating: false,
        isInitialized: true,
        dbDriver: client.driverName,
        recoveredSessionNotice: recovered,
      });
      void get().runPendingBackupCheck();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed initializing local SQLite database.';
      set({ isHydrating: false, dataError: msg });
    }
  },

  refreshAll: async () => {
    const [
      settings,
      subjects,
      topics,
      tasks,
      sessions,
      examinations,
      dailyGoals,
      backupHistory,
      activeTimer,
    ] = await Promise.all([
      dal.settings.load(),
      dal.subjects.listAll(),
      dal.topics.listAll(),
      dal.tasks.listAll(),
      dal.sessions.listAll(),
      dal.examinations.listAll(),
      dal.dailyGoals.listAll(),
      dal.backups.listHistory(),
      dal.activeTimer.get(),
    ]);

    // Automatically transition past unfinished 'upcoming' tasks to 'pending' so nothing disappears
    const todayKey = toLocalDateKey();
    const staleUpcomingIds = tasks
      .filter((t) => t.scheduledDate < todayKey && t.status === 'upcoming')
      .map((t) => t.id);

    let normalizedTasks = tasks;
    if (staleUpcomingIds.length > 0) {
      for (const id of staleUpcomingIds) {
        await dal.tasks.update(id, { status: 'pending' });
      }
      normalizedTasks = await dal.tasks.listAll();
    }

    set({
      settings,
      subjects,
      topics,
      tasks: normalizedTasks,
      sessions,
      examinations,
      dailyGoals,
      backupHistory,
      activeTimer,
    });
  },

  setActivePage: (page) => set({ activePage: page }),
  openSubjectDetail: (subjectId) =>
    set({ activePage: 'subjects', selectedSubjectId: subjectId }),
  setPlannerDate: (plannerDate) => set({ plannerDate }),
  toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
  setQuickModal: (quickModal) => set({ quickModal }),

  // --- SETTINGS & GOALS ---
  setTheme: async (theme) => {
    await dal.settings.save({ theme });
    set((s) => ({ settings: { ...s.settings, theme } }));
  },

  updateSettings: async (partial) => {
    await dal.settings.save(partial);
    set((s) => ({ settings: { ...s.settings, ...partial } }));
  },

  upsertDailyGoal: async (goalDate, targetMinutes, notes = '') => {
    const saved = await dal.dailyGoals.upsert(goalDate, targetMinutes, notes);
    set((s) => ({
      dailyGoals: [saved, ...s.dailyGoals.filter((g) => g.goalDate !== goalDate)],
    }));
    await markMutationForAutoBackup(get, set);
  },

  // --- SUBJECTS & TOPICS ---
  addSubject: async (input) => {
    const created = await dal.subjects.create(input);
    set((s) => ({ subjects: [created, ...s.subjects] }));
    get().showToast('success', `Added subject "${created.name}".`);
    await markMutationForAutoBackup(get, set);
    return created;
  },

  updateSubject: async (id, patch) => {
    await dal.subjects.update(id, patch);
    const subjects = await dal.subjects.listAll();
    set({ subjects });
    get().showToast('success', 'Subject updated.');
    await markMutationForAutoBackup(get, set);
  },

  deleteSubject: async (id) => {
    await dal.subjects.delete(id);
    const [subjects, topics, tasks, sessions, examinations] = await Promise.all([
      dal.subjects.listAll(),
      dal.topics.listAll(),
      dal.tasks.listAll(),
      dal.sessions.listAll(),
      dal.examinations.listAll(),
    ]);
    set((s) => ({
      subjects,
      topics,
      tasks,
      sessions,
      examinations,
      selectedSubjectId: s.selectedSubjectId === id ? null : s.selectedSubjectId,
    }));
    get().showToast('info', 'Subject deleted.');
    await markMutationForAutoBackup(get, set);
  },

  addTopic: async (subjectId, title) => {
    const created = await dal.topics.create(subjectId, title);
    set((s) => ({ topics: [...s.topics, created] }));
    await markMutationForAutoBackup(get, set);
  },

  toggleTopic: async (topicId) => {
    await dal.topics.toggle(topicId);
    const topics = await dal.topics.listAll();
    set({ topics });
    await markMutationForAutoBackup(get, set);
  },

  deleteTopic: async (topicId) => {
    await dal.topics.delete(topicId);
    set((s) => ({ topics: s.topics.filter((t) => t.id !== topicId) }));
    await markMutationForAutoBackup(get, set);
  },

  // --- TASKS ---
  addTask: async (input) => {
    const created = await dal.tasks.create(input);
    const tasks = await dal.tasks.listAll();
    set({ tasks });
    get().showToast('success', `Scheduled "${created.title}".`);
    await markMutationForAutoBackup(get, set);
    return created;
  },

  updateTask: async (id, patch) => {
    await dal.tasks.update(id, patch);
    const tasks = await dal.tasks.listAll();
    set({ tasks });
    await markMutationForAutoBackup(get, set);
  },

  toggleTaskStatus: async (taskId) => {
    const existing = get().tasks.find((t) => t.id === taskId);
    if (!existing) return;
    const nextStatus: TaskStatus = existing.status === 'completed' ? 'upcoming' : 'completed';
    await dal.tasks.update(taskId, { status: nextStatus });
    const tasks = await dal.tasks.listAll();
    set({ tasks });
    await markMutationForAutoBackup(get, set);
  },

  rescheduleTasks: async (taskIds, targetDate) => {
    await dal.tasks.rescheduleMany(taskIds, targetDate);
    const tasks = await dal.tasks.listAll();
    set({ tasks });
    get().showToast(
      'success',
      `Rescheduled ${taskIds.length} ${taskIds.length === 1 ? 'task' : 'tasks'} to ${targetDate}.`
    );
    await markMutationForAutoBackup(get, set);
  },

  deleteTask: async (taskId) => {
    await dal.tasks.delete(taskId);
    set((s) => ({ tasks: s.tasks.filter((t) => t.id !== taskId) }));
    get().showToast('info', 'Task removed.');
    await markMutationForAutoBackup(get, set);
  },

  // --- STUDY TRACKER ---
  startTimer: async (input) => {
    if (!input.subjectId) {
      throw new Error('Select a subject before starting a study session.');
    }
    const existing = get().activeTimer;
    if (existing) {
      throw new Error('A study timer is already active. Stop or discard it first.');
    }

    const nowMs = Date.now();
    const targetDurationMs =
      input.mode === 'countdown'
        ? Math.max(1, Math.round(input.targetMinutes ?? get().settings.defaultCountdownMinutes)) *
          60 *
          1000
        : null;

    const timerState: ActiveTimerState = {
      subjectId: input.subjectId,
      taskId: input.taskId || null,
      mode: input.mode,
      status: 'running',
      startedAtMs: nowMs,
      pausedAtMs: null,
      accumulatedPausedMs: 0,
      targetDurationMs,
      notes: (input.notes ?? '').trim(),
      sessionToken: crypto.randomUUID(),
      updatedAt: new Date(nowMs).toISOString(),
    };

    await dal.activeTimer.save(timerState);
    if (timerState.taskId) {
      const linkedTask = get().tasks.find((t) => t.id === timerState.taskId);
      if (linkedTask && linkedTask.status !== 'completed') {
        await dal.tasks.update(linkedTask.id, { status: 'in_progress' });
        const tasks = await dal.tasks.listAll();
        set({ tasks });
      }
    }
    set({ activeTimer: timerState, recoveredSessionNotice: false });
    void notifyCrossWindowDataChanged();
  },

  pauseTimer: async () => {
    const cur = get().activeTimer;
    if (!cur || cur.status === 'paused') return;
    const nowMs = Date.now();
    const updated: ActiveTimerState = {
      ...cur,
      status: 'paused',
      pausedAtMs: nowMs,
      updatedAt: new Date(nowMs).toISOString(),
    };
    await dal.activeTimer.save(updated);
    set({ activeTimer: updated });
    void notifyCrossWindowDataChanged();
  },

  resumeTimer: async () => {
    const cur = get().activeTimer;
    if (!cur || cur.status !== 'paused') return;
    const nowMs = Date.now();
    const extraPause = cur.pausedAtMs ? Math.max(0, nowMs - cur.pausedAtMs) : 0;
    const updated: ActiveTimerState = {
      ...cur,
      status: 'running',
      pausedAtMs: null,
      accumulatedPausedMs: cur.accumulatedPausedMs + extraPause,
      updatedAt: new Date(nowMs).toISOString(),
    };
    await dal.activeTimer.save(updated);
    set({ activeTimer: updated });
    void notifyCrossWindowDataChanged();
  },

  updateActiveTimerNotes: async (notes) => {
    const cur = get().activeTimer;
    if (!cur) return;
    const updated: ActiveTimerState = {
      ...cur,
      notes,
      updatedAt: new Date().toISOString(),
    };
    await dal.activeTimer.save(updated);
    set({ activeTimer: updated });
  },

  stopAndSaveTimer: async () => {
    const cur = get().activeTimer;
    if (!cur || !cur.subjectId) return null;

    const nowMs = Date.now();
    let elapsedMs = computeElapsedTimerMs(cur, nowMs);
    if (cur.mode === 'countdown' && cur.targetDurationMs) {
      elapsedMs = Math.min(elapsedMs, cur.targetDurationMs);
    }

    const durationSeconds = Math.max(1, Math.round(elapsedMs / 1000));
    const startDateObj = new Date(cur.startedAtMs);
    const endDateObj = new Date(nowMs);

    const saved = await dal.activeTimer.commitToSession({
      subjectId: cur.subjectId,
      taskId: cur.taskId,
      mode: cur.mode,
      sessionDate: toLocalDateKey(startDateObj),
      startTime: startDateObj.toISOString(),
      endTime: endDateObj.toISOString(),
      durationSeconds,
      notes: cur.notes,
      sessionToken: cur.sessionToken,
    });

    const sessions = await dal.sessions.listAll();
    set({ activeTimer: null, sessions, recoveredSessionNotice: false });
    get().showToast('success', 'Study session recorded to local database.');
    await markMutationForAutoBackup(get, set);
    return saved;
  },

  discardTimer: async () => {
    await dal.activeTimer.clear();
    set({ activeTimer: null, recoveredSessionNotice: false });
    void notifyCrossWindowDataChanged();
    get().showToast('info', 'Active timer discarded.');
  },

  addManualSession: async (input) => {
    const [sh, sm] = input.startTimeHm.split(':').map(Number);
    const [eh, em] = input.endTimeHm.split(':').map(Number);
    const startMins = sh * 60 + sm;
    const endMins = eh * 60 + em;
    if (endMins <= startMins) {
      throw new Error('End time must be after start time.');
    }

    const durationSeconds = (endMins - startMins) * 60;
    const [y, m, d] = input.sessionDate.split('-').map(Number);
    const startIso = new Date(y, m - 1, d, sh, sm, 0).toISOString();
    const endIso = new Date(y, m - 1, d, eh, em, 0).toISOString();

    const mode: StudyMode = 'manual';
    const created = await dal.sessions.create({
      subjectId: input.subjectId,
      taskId: input.taskId,
      mode,
      sessionDate: input.sessionDate,
      startTime: startIso,
      endTime: endIso,
      durationSeconds,
      notes: input.notes,
    });
    const sessions = await dal.sessions.listAll();
    set({ sessions });
    get().showToast('success', 'Manual study session logged.');
    await markMutationForAutoBackup(get, set);
    return created;
  },

  deleteSession: async (sessionId) => {
    await dal.sessions.delete(sessionId);
    set((s) => ({ sessions: s.sessions.filter((sess) => sess.id !== sessionId) }));
    get().showToast('info', 'Study session deleted.');
    await markMutationForAutoBackup(get, set);
  },

  // --- EXAMINATIONS ---
  addExamination: async (input) => {
    const created = await dal.examinations.create(input);
    const examinations = await dal.examinations.listAll();
    set({ examinations });
    get().showToast('success', `Added examination "${created.title}".`);
    await markMutationForAutoBackup(get, set);
    return created;
  },

  updateExamination: async (id, patch) => {
    await dal.examinations.update(id, patch);
    const examinations = await dal.examinations.listAll();
    set({ examinations });
    await markMutationForAutoBackup(get, set);
  },

  deleteExamination: async (id) => {
    await dal.examinations.delete(id);
    const [examinations, tasks] = await Promise.all([
      dal.examinations.listAll(),
      dal.tasks.listAll(),
    ]);
    set({ examinations, tasks });
    get().showToast('info', 'Examination removed.');
    await markMutationForAutoBackup(get, set);
  },

  // --- CLOUD BACKUP & LOCAL EXPORT/RESTORE ---
  connectGoogleWithToken: async (token) => {
    const provider = cloudProviders.get('google_drive');
    const profile = await provider.connectWithToken(token);
    await dal.settings.save({
      connectedProvider: 'google_drive',
      connectedAccountEmail: profile.email,
    });
    set((s) => ({
      settings: {
        ...s.settings,
        connectedProvider: 'google_drive',
        connectedAccountEmail: profile.email,
      },
    }));
    get().showToast('success', `Connected Google Drive (${profile.email}).`);
    await get().fetchRemoteBackups();
  },

  connectGoogleOAuth: async (clientId) => {
    await dal.settings.save({ googleClientId: clientId.trim() });
    const provider = cloudProviders.get('google_drive');
    const profile = await provider.startOAuthFlow(clientId);
    await dal.settings.save({
      googleClientId: clientId.trim(),
      connectedProvider: 'google_drive',
      connectedAccountEmail: profile.email,
    });
    set((s) => ({
      settings: {
        ...s.settings,
        googleClientId: clientId.trim(),
        connectedProvider: 'google_drive',
        connectedAccountEmail: profile.email,
      },
    }));
    get().showToast('success', `Connected Google Drive (${profile.email}).`);
    await get().fetchRemoteBackups();
  },

  disconnectCloudAccount: async () => {
    const cur = get().settings.connectedProvider;
    if (cur) {
      await cloudProviders.get(cur).disconnect();
    }
    await dal.settings.save({
      connectedProvider: null,
      connectedAccountEmail: null,
    });
    set((s) => ({
      remoteBackups: [],
      settings: {
        ...s.settings,
        connectedProvider: null,
        connectedAccountEmail: null,
      },
    }));
    get().showToast('info', 'Disconnected cloud backup account. Local data remains intact.');
  },

  triggerManualCloudBackup: async () => {
    const record = await syncManager.triggerCloudBackup('google_drive');
    const [settings, backupHistory] = await Promise.all([
      dal.settings.load(),
      dal.backups.listHistory(),
    ]);
    set({ settings, backupHistory });
    if (record.status === 'pending') {
      get().showToast('info', 'Offline: backup marked pending and will upload when online.');
    } else {
      get().showToast('success', `Uploaded backup ${record.fileName} to Google Drive.`);
      await get().fetchRemoteBackups();
    }
  },

  fetchRemoteBackups: async () => {
    const provider = cloudProviders.get('google_drive');
    if (!provider.isAuthenticated()) return;
    if (typeof navigator !== 'undefined' && !navigator.onLine) return;
    try {
      const remoteBackups = await provider.listBackups();
      set({ remoteBackups });
    } catch {
      // Fail gracefully without disrupting offline operation
    }
  },

  restoreCloudBackup: async (remoteFileId, fileName) => {
    await syncManager.restoreFromCloudFile(remoteFileId, fileName, 'google_drive');
    await get().refreshAll();
    get().showToast('success', `Restored backup "${fileName}".`);
  },

  exportLocalBackupJson: async () => {
    const version = await dal.backups.nextBackupVersion();
    const { bundle, serialized, sizeBytes } = await buildBackupBundle(dal, version);
    const fileName = `studyflow-backup-v${version}-${toLocalDateKey()}.json`;
    await dal.backups.logRecord({
      provider: 'local_file',
      remoteFileId: null,
      fileName,
      backupVersion: version,
      fileSizeBytes: sizeBytes,
      checksum: bundle.checksum,
      status: 'uploaded',
    });
    const backupHistory = await dal.backups.listHistory();
    set({ backupHistory });
    return { fileName, content: serialized };
  },

  restoreLocalBackupJson: async (rawJson, fileName) => {
    await syncManager.restoreFromRawJson(rawJson, 'local_file', fileName, null);
    await get().refreshAll();
    get().showToast('success', `Validated and restored "${fileName}".`);
  },

  runPendingBackupCheck: async () => {
    const record = await syncManager.checkAndRunScheduledBackup();
    if (record && record.status === 'uploaded') {
      const [settings, backupHistory] = await Promise.all([
        dal.settings.load(),
        dal.backups.listHistory(),
      ]);
      set({ settings, backupHistory });
      get().showToast('success', `Automatic cloud backup completed (${record.fileName}).`);
    }
  },
}));
