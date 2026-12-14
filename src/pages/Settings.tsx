import { useEffect, useRef, useState } from 'react';
import {
  Bell,
  Cloud,
  Database,
  Download,
  FileSpreadsheet,
  History,
  LogOut,
  Moon,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Sun,
  Upload,
} from 'lucide-react';
import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { Card, CardHeader } from '@/components/common/Card';
import {
  RestoreConfirmModal,
  type PendingRestoreTarget,
} from '@/components/settings/RestoreConfirmModal';
import { exportSessionsToCsv } from '@/services/backup/backupService';
import { LATEST_SCHEMA_VERSION } from '@/services/database/migrations';
import { useAppStore } from '@/store/useAppStore';
import { toLocalDateKey } from '@/utils/date';

function triggerBrowserDownload(fileName: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function Settings() {
  const settings = useAppStore((s) => s.settings);
  const subjects = useAppStore((s) => s.subjects);
  const tasks = useAppStore((s) => s.tasks);
  const sessions = useAppStore((s) => s.sessions);
  const examinations = useAppStore((s) => s.examinations);
  const backupHistory = useAppStore((s) => s.backupHistory);
  const remoteBackups = useAppStore((s) => s.remoteBackups);
  const dbDriver = useAppStore((s) => s.dbDriver);

  const updateSettings = useAppStore((s) => s.updateSettings);
  const setTheme = useAppStore((s) => s.setTheme);
  const upsertDailyGoal = useAppStore((s) => s.upsertDailyGoal);
  const connectGoogleWithToken = useAppStore((s) => s.connectGoogleWithToken);
  const connectGoogleOAuth = useAppStore((s) => s.connectGoogleOAuth);
  const disconnectCloudAccount = useAppStore((s) => s.disconnectCloudAccount);
  const triggerManualCloudBackup = useAppStore((s) => s.triggerManualCloudBackup);
  const fetchRemoteBackups = useAppStore((s) => s.fetchRemoteBackups);
  const restoreCloudBackup = useAppStore((s) => s.restoreCloudBackup);
  const exportLocalBackupJson = useAppStore((s) => s.exportLocalBackupJson);
  const restoreLocalBackupJson = useAppStore((s) => s.restoreLocalBackupJson);
  const showToast = useAppStore((s) => s.showToast);

  const [clientIdInput, setClientIdInput] = useState(settings.googleClientId);
  const [accessTokenInput, setAccessTokenInput] = useState('');
  const [cloudBusy, setCloudBusy] = useState(false);
  const [cloudError, setCloudError] = useState('');

  // Confirm restore modal state
  const [pendingRestore, setPendingRestore] = useState<PendingRestoreTarget>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setClientIdInput(settings.googleClientId);
  }, [settings.googleClientId]);

  useEffect(() => {
    if (settings.connectedProvider === 'google_drive') {
      void fetchRemoteBackups();
    }
  }, [settings.connectedProvider, fetchRemoteBackups]);

  const handleConnectOAuth = async () => {
    setCloudError('');
    try {
      setCloudBusy(true);
      await connectGoogleOAuth(clientIdInput);
    } catch (err) {
      setCloudError(err instanceof Error ? err.message : 'Google OAuth sign-in failed.');
    } finally {
      setCloudBusy(false);
    }
  };

  const handleConnectToken = async () => {
    setCloudError('');
    try {
      setCloudBusy(true);
      await connectGoogleWithToken(accessTokenInput);
      setAccessTokenInput('');
    } catch (err) {
      setCloudError(err instanceof Error ? err.message : 'Token verification failed.');
    } finally {
      setCloudBusy(false);
    }
  };

  const handleManualCloudBackup = async () => {
    setCloudError('');
    try {
      setCloudBusy(true);
      await triggerManualCloudBackup();
    } catch (err) {
      setCloudError(err instanceof Error ? err.message : 'Cloud backup failed.');
    } finally {
      setCloudBusy(false);
    }
  };

  const handleExportJson = async () => {
    try {
      const { fileName, content } = await exportLocalBackupJson();
      triggerBrowserDownload(fileName, content, 'application/json');
      showToast('success', `Exported backup "${fileName}".`);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Failed exporting backup.');
    }
  };

  const handleExportCsv = () => {
    const subjectMap = new Map(subjects.map((s) => [s.id, s.name]));
    const taskMap = new Map(tasks.map((t) => [t.id, t.title]));
    const csv = exportSessionsToCsv(
      sessions.map((s) => ({
        sessionDate: s.sessionDate,
        subjectName: subjectMap.get(s.subjectId) ?? 'Subject',
        taskTitle: s.taskId ? taskMap.get(s.taskId) ?? '' : '',
        mode: s.mode,
        startTime: s.startTime,
        endTime: s.endTime,
        durationSeconds: s.durationSeconds,
        notes: s.notes,
      }))
    );
    const fileName = `studyflow-sessions-${toLocalDateKey()}.csv`;
    triggerBrowserDownload(fileName, csv, 'text/csv;charset=utf-8');
    showToast('success', `Exported ${sessions.length} study sessions to CSV.`);
  };

  const handleFilePicked = async (file: File | undefined) => {
    if (!file) return;
    const rawJson = await file.text();
    setPendingRestore({ kind: 'local', rawJson, fileName: file.name });
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const executeConfirmedRestore = async () => {
    if (!pendingRestore) return;
    setCloudError('');
    try {
      setCloudBusy(true);
      if (pendingRestore.kind === 'cloud') {
        await restoreCloudBackup(pendingRestore.remoteFileId, pendingRestore.fileName);
      } else {
        await restoreLocalBackupJson(pendingRestore.rawJson, pendingRestore.fileName);
      }
      setPendingRestore(null);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Backup restoration failed.';
      setCloudError(msg);
      showToast('error', msg);
      setPendingRestore(null);
    } finally {
      setCloudBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Row 1: Appearance/Profile & Study Targets/Timers */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Card className="p-5">
          <CardHeader
            title="Appearance &amp; Notifications"
            subtitle="Persisted locally in SQLite app_settings"
          />
          <div className="mt-4 space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-text-secondary">
                Student Display Name
              </label>
              <input
                type="text"
                value={settings.userName}
                onChange={(e) => void updateSettings({ userName: e.target.value })}
                className="w-full rounded-xl border border-border bg-surface-elevated px-3 py-2 text-sm text-text-primary outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-text-secondary">
                Interface Theme
              </label>
              <div className="flex gap-2.5">
                <Button
                  variant={settings.theme === 'dark' ? 'primary' : 'secondary'}
                  icon={<Moon className="h-4 w-4" />}
                  onClick={() => void setTheme('dark')}
                >
                  Dark Theme
                </Button>
                <Button
                  variant={settings.theme === 'light' ? 'primary' : 'secondary'}
                  icon={<Sun className="h-4 w-4" />}
                  onClick={() => void setTheme('light')}
                >
                  Light Theme
                </Button>
              </div>
            </div>

            <div className="space-y-2.5 border-t border-border pt-3.5">
              <label className="flex cursor-pointer items-center justify-between text-xs">
                <span className="flex items-center gap-2 font-medium text-text-primary">
                  <Bell className="h-4 w-4 text-blue-400" />
                  Desktop Timer Notifications
                </span>
                <input
                  type="checkbox"
                  checked={settings.notificationsEnabled}
                  onChange={(e) =>
                    void updateSettings({ notificationsEnabled: e.target.checked })
                  }
                  className="h-4 w-4 accent-blue-500"
                />
              </label>

              <label className="flex cursor-pointer items-center justify-between text-xs">
                <span className="font-medium text-text-primary">
                  Play Completion Chime When Countdown Ends
                </span>
                <input
                  type="checkbox"
                  checked={settings.soundEnabled}
                  onChange={(e) => void updateSettings({ soundEnabled: e.target.checked })}
                  className="h-4 w-4 accent-blue-500"
                />
              </label>
            </div>
          </div>
        </Card>

        <Card className="p-5">
          <CardHeader
            title="Study Targets &amp; Timer Preferences"
            subtitle="Used by Dashboard progress rings and Productivity Analytics"
          />
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-text-secondary">
                Daily Study Target (hours)
              </label>
              <input
                type="number"
                min={0.5}
                max={18}
                step={0.5}
                value={Number((settings.dailyTargetMinutes / 60).toFixed(1))}
                onChange={(e) => {
                  const hrs = Number(e.target.value);
                  if (!Number.isNaN(hrs) && hrs >= 0.5) {
                    const mins = Math.round(hrs * 60);
                    void updateSettings({ dailyTargetMinutes: mins });
                    void upsertDailyGoal(toLocalDateKey(), mins);
                  }
                }}
                className="w-full rounded-xl border border-border bg-surface-elevated px-3 py-2 text-sm text-text-primary outline-none focus:border-blue-500 tabular-nums"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-text-secondary">
                Weekly Study Target (hours)
              </label>
              <input
                type="number"
                min={1}
                max={100}
                step={1}
                value={Number((settings.weeklyTargetMinutes / 60).toFixed(1))}
                onChange={(e) => {
                  const hrs = Number(e.target.value);
                  if (!Number.isNaN(hrs) && hrs >= 1) {
                    void updateSettings({ weeklyTargetMinutes: Math.round(hrs * 60) });
                  }
                }}
                className="w-full rounded-xl border border-border bg-surface-elevated px-3 py-2 text-sm text-text-primary outline-none focus:border-blue-500 tabular-nums"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-text-secondary">
                Default Countdown Timer (minutes)
              </label>
              <input
                type="number"
                min={5}
                max={240}
                step={5}
                value={settings.defaultCountdownMinutes}
                onChange={(e) => {
                  const mins = Number(e.target.value);
                  if (!Number.isNaN(mins) && mins >= 5) {
                    void updateSettings({ defaultCountdownMinutes: Math.round(mins) });
                  }
                }}
                className="w-full rounded-xl border border-border bg-surface-elevated px-3 py-2 text-sm text-text-primary outline-none focus:border-blue-500 tabular-nums"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-text-secondary">
                Preferred Break Duration (minutes)
              </label>
              <input
                type="number"
                min={1}
                max={60}
                step={1}
                value={settings.shortBreakMinutes}
                onChange={(e) => {
                  const mins = Number(e.target.value);
                  if (!Number.isNaN(mins) && mins >= 1) {
                    void updateSettings({ shortBreakMinutes: Math.round(mins) });
                  }
                }}
                className="w-full rounded-xl border border-border bg-surface-elevated px-3 py-2 text-sm text-text-primary outline-none focus:border-blue-500 tabular-nums"
              />
            </div>
          </div>
        </Card>
      </div>

      {/* Row 2: Optional Google Drive Cloud Backup & Restoration */}
      <Card variant="ambient-blue" className="p-5">
        <CardHeader
          title="Cloud Backup &amp; Restoration (Google Drive)"
          subtitle="Optional versioned cloud backup. Core StudyFlow operations never depend on internet access."
          action={
            <div className="flex flex-wrap items-center gap-2">
              {settings.pendingBackup && (
                <Badge tone="amber">Pending Backup Queued (Waiting for Internet)</Badge>
              )}
              {settings.connectedProvider === 'google_drive' ? (
                <Badge tone="teal">Connected: {settings.connectedAccountEmail}</Badge>
              ) : (
                <Badge tone="neutral">Not Connected</Badge>
              )}
            </div>
          }
        />

        {cloudError && (
          <div className="mt-4 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-300">
            {cloudError}
          </div>
        )}

        <div className="mt-4 grid grid-cols-1 gap-5 xl:grid-cols-12">
          {/* Connection & Automatic Backup Schedule */}
          <div className="space-y-4 xl:col-span-6">
            {settings.connectedProvider === 'google_drive' ? (
              <div className="rounded-xl border border-teal-500/25 bg-teal-500/8 p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <Cloud className="h-5 w-5 text-teal-400" />
                    <div>
                      <div className="text-xs font-semibold text-text-primary">
                        Google Drive Connected ({settings.connectedAccountEmail})
                      </div>
                      <div className="text-[11px] text-text-secondary">
                        Last successful backup:{' '}
                        {settings.lastBackupAt
                          ? new Date(settings.lastBackupAt).toLocaleString()
                          : 'Never'}
                      </div>
                    </div>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    icon={<LogOut className="h-3.5 w-3.5" />}
                    onClick={() => void disconnectCloudAccount()}
                  >
                    Disconnect
                  </Button>
                </div>

                <div className="mt-4 flex flex-wrap gap-2.5">
                  <Button
                    variant="primary"
                    size="sm"
                    disabled={cloudBusy}
                    icon={<Upload className="h-3.5 w-3.5" />}
                    onClick={() => void handleManualCloudBackup()}
                  >
                    {cloudBusy ? 'Working...' : 'Upload Backup Now'}
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={cloudBusy}
                    icon={<RefreshCw className="h-3.5 w-3.5" />}
                    onClick={() => void fetchRemoteBackups()}
                  >
                    Refresh Remote List
                  </Button>
                </div>
              </div>
            ) : (
              <div className="space-y-3 rounded-xl border border-border bg-surface-elevated/70 p-4">
                <div>
                  <label className="mb-1 block text-xs font-medium text-text-secondary">
                    Option A: Google OAuth 2.0 Client ID
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={clientIdInput}
                      onChange={(e) => setClientIdInput(e.target.value)}
                      placeholder="xxxx.apps.googleusercontent.com"
                      className="min-w-0 flex-1 rounded-xl border border-border bg-surface px-3 py-1.5 text-xs text-text-primary outline-none focus:border-blue-500"
                    />
                    <Button
                      variant="primary"
                      size="sm"
                      disabled={cloudBusy}
                      onClick={() => void handleConnectOAuth()}
                    >
                      Sign in with Google
                    </Button>
                  </div>
                </div>

                <div className="border-t border-border pt-3">
                  <label className="mb-1 block text-xs font-medium text-text-secondary">
                    Option B: Connect Directly with Google OAuth Access Token (`drive.file` scope)
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="password"
                      value={accessTokenInput}
                      onChange={(e) => setAccessTokenInput(e.target.value)}
                      placeholder="Paste OAuth Bearer token..."
                      className="min-w-0 flex-1 rounded-xl border border-border bg-surface px-3 py-1.5 text-xs text-text-primary outline-none focus:border-blue-500"
                    />
                    <Button
                      variant="secondary"
                      size="sm"
                      disabled={cloudBusy || !accessTokenInput.trim()}
                      onClick={() => void handleConnectToken()}
                    >
                      Verify &amp; Connect
                    </Button>
                  </div>
                </div>
              </div>
            )}

            {/* Automatic Backup Settings */}
            <div className="rounded-xl border border-border bg-surface-elevated/60 p-4 space-y-3">
              <label className="flex cursor-pointer items-center justify-between text-xs">
                <div>
                  <div className="font-semibold text-text-primary">Automatic Cloud Backup</div>
                  <div className="text-[11px] text-text-secondary">
                    Queues pending backups automatically while offline and uploads when connectivity returns.
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={settings.autoBackupEnabled}
                  onChange={(e) =>
                    void updateSettings({ autoBackupEnabled: e.target.checked })
                  }
                  className="h-4 w-4 accent-blue-500"
                />
              </label>

              <div className="flex items-center justify-between gap-3 pt-1">
                <span className="text-xs font-medium text-text-secondary">Backup Frequency</span>
                <select
                  value={settings.backupFrequency}
                  onChange={(e) =>
                    void updateSettings({
                      backupFrequency: e.target.value as 'daily' | 'weekly' | 'manual',
                    })
                  }
                  className="rounded-xl border border-border bg-surface px-3 py-1.5 text-xs text-text-primary outline-none"
                >
                  <option value="daily">Daily</option>
                  <option value="weekly">Weekly</option>
                  <option value="manual">Manual Only</option>
                </select>
              </div>
            </div>
          </div>

          {/* Remote Backups & Local Backup History */}
          <div className="space-y-4 xl:col-span-6">
            {settings.connectedProvider === 'google_drive' && (
              <div className="rounded-xl border border-border bg-surface-elevated/60 p-4">
                <div className="mb-2.5 flex items-center justify-between">
                  <span className="text-xs font-semibold text-text-primary">
                    Available Google Drive Backups ({remoteBackups.length})
                  </span>
                </div>
                {remoteBackups.length === 0 ? (
                  <p className="text-xs text-text-secondary">
                    No remote backups found yet. Click &ldquo;Upload Backup Now&rdquo; to create v1.
                  </p>
                ) : (
                  <div className="max-h-40 space-y-2 overflow-y-auto pr-1">
                    {remoteBackups.map((rb) => (
                      <div
                        key={rb.remoteFileId}
                        className="flex items-center justify-between gap-2 rounded-lg border border-border bg-surface px-3 py-2 text-xs"
                      >
                        <div className="min-w-0">
                          <div className="truncate font-medium text-text-primary">{rb.fileName}</div>
                          <div className="text-[11px] text-text-secondary">
                            {new Date(rb.createdAt).toLocaleString()} • {(rb.sizeBytes / 1024).toFixed(1)} KB
                          </div>
                        </div>
                        <Button
                          variant="secondary"
                          size="sm"
                          icon={<RotateCcw className="h-3 w-3" />}
                          onClick={() =>
                            setPendingRestore({
                              kind: 'cloud',
                              remoteFileId: rb.remoteFileId,
                              fileName: rb.fileName,
                            })
                          }
                        >
                          Restore
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            <div className="rounded-xl border border-border bg-surface-elevated/60 p-4">
              <div className="mb-2.5 flex items-center gap-2 text-xs font-semibold text-text-primary">
                <History className="h-3.5 w-3.5 text-blue-400" />
                <span>Backup &amp; Restore History Log</span>
              </div>
              {backupHistory.length === 0 ? (
                <p className="text-xs text-text-secondary">
                  No cloud or local backups logged yet.
                </p>
              ) : (
                <div className="max-h-44 space-y-2 overflow-y-auto pr-1">
                  {backupHistory.slice(0, 12).map((bh) => (
                    <div
                      key={bh.id}
                      className="flex items-center justify-between gap-2 rounded-lg border border-border bg-surface px-3 py-2 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="truncate font-medium text-text-primary">
                          v{bh.backupVersion} • {bh.fileName || bh.provider}
                        </div>
                        <div className="text-[11px] text-text-secondary">
                          {new Date(bh.createdAt).toLocaleString()}
                          {bh.errorMessage ? ` — ${bh.errorMessage}` : ''}
                        </div>
                      </div>
                      <Badge
                        tone={
                          bh.status === 'uploaded' || bh.status === 'restored'
                            ? 'teal'
                            : bh.status === 'pending'
                              ? 'amber'
                              : 'rose'
                        }
                        className="capitalize"
                      >
                        {bh.status}
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </Card>

      {/* Row 3: Local Offline Backup / Restore & CSV Data Export + App Diagnostics */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Card className="p-5">
          <CardHeader
            title="Offline Backup, Restore &amp; Data Export"
            subtitle="Export checksummed JSON snapshots or CSV session logs to local disk without internet"
          />
          <div className="mt-4 flex flex-wrap gap-3">
            <Button
              variant="primary"
              size="md"
              icon={<Download className="h-4 w-4" />}
              onClick={() => void handleExportJson()}
            >
              Export JSON Backup
            </Button>

            <Button
              variant="secondary"
              size="md"
              icon={<Upload className="h-4 w-4 text-teal-400" />}
              onClick={() => fileInputRef.current?.click()}
            >
              Restore JSON Backup
            </Button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={(e) => void handleFilePicked(e.target.files?.[0])}
            />

            <Button
              variant="secondary"
              size="md"
              icon={<FileSpreadsheet className="h-4 w-4 text-violet-400" />}
              onClick={handleExportCsv}
            >
              Export Sessions CSV
            </Button>
          </div>
          <p className="mt-3 flex items-center gap-1.5 text-[11px] text-text-secondary">
            <ShieldCheck className="h-3.5 w-3.5 text-teal-400" />
            <span>
              Every backup includes schema version validation and a SHA-256 checksum verified prior to atomic SQLite restoration.
            </span>
          </p>
        </Card>

        <Card className="p-5">
          <CardHeader
            title="Application &amp; Local Database Information"
            subtitle="Offline-first diagnostic summary"
            action={<Badge tone="teal">Offline Ready</Badge>}
          />
          <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
            <div className="rounded-xl border border-border bg-surface-elevated/60 p-3">
              <div className="text-text-muted">Application Version</div>
              <div className="mt-0.5 font-semibold text-text-primary">StudyFlow v1.0.0</div>
            </div>
            <div className="rounded-xl border border-border bg-surface-elevated/60 p-3">
              <div className="flex items-center gap-1.5 text-text-muted">
                <Database className="h-3.5 w-3.5 text-blue-400" />
                <span>SQLite Engine</span>
              </div>
              <div className="mt-0.5 font-semibold text-text-primary">
                {dbDriver} (Schema v{LATEST_SCHEMA_VERSION})
              </div>
            </div>
            <div className="rounded-xl border border-border bg-surface-elevated/60 p-3">
              <div className="text-text-muted">Stored Entities</div>
              <div className="mt-0.5 font-semibold text-text-primary tabular-nums">
                {subjects.length} Subjects • {tasks.length} Tasks
              </div>
            </div>
            <div className="rounded-xl border border-border bg-surface-elevated/60 p-3">
              <div className="text-text-muted">Historical Records</div>
              <div className="mt-0.5 font-semibold text-text-primary tabular-nums">
                {sessions.length} Sessions • {examinations.length} Exams
              </div>
            </div>
          </div>
        </Card>
      </div>

      <RestoreConfirmModal
        target={pendingRestore}
        busy={cloudBusy}
        onClose={() => setPendingRestore(null)}
        onConfirm={() => void executeConfirmedRestore()}
      />
    </div>
  );
}
