import type { SqlExecutor } from '@/services/database/sqliteClient';
import type { AppSettings, SyncMetadataRecord } from '@/types/domain';

export const DEFAULT_APP_SETTINGS: AppSettings = {
  userName: 'Student',
  theme: 'dark',
  dailyTargetMinutes: 240,
  weeklyTargetMinutes: 1680,
  defaultCountdownMinutes: 50,
  shortBreakMinutes: 10,
  notificationsEnabled: true,
  soundEnabled: true,
  autoBackupEnabled: false,
  backupFrequency: 'daily',
  googleClientId: '',
  connectedProvider: null,
  connectedAccountEmail: null,
  pendingBackup: false,
  lastBackupAt: null,
};

export function createSettingsRepository(clientProvider: () => Promise<SqlExecutor>) {
  return {
    async load(): Promise<AppSettings> {
      const db = await clientProvider();
      const rows = await db.select<{ key: string; value: string }>(
        'SELECT key, value FROM app_settings;'
      );
      const merged: Record<string, unknown> = { ...DEFAULT_APP_SETTINGS };
      for (const row of rows) {
        try {
          merged[row.key] = JSON.parse(row.value);
        } catch {
          merged[row.key] = row.value;
        }
      }
      return merged as unknown as AppSettings;
    },

    async save(partial: Partial<AppSettings>): Promise<void> {
      const db = await clientProvider();
      const now = new Date().toISOString();
      await db.transaction(async (tx) => {
        for (const [key, value] of Object.entries(partial)) {
          if (value === undefined) continue;
          await tx.execute(
            `INSERT INTO app_settings (key, value, updated_at)
             VALUES ($1, $2, $3)
             ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at;`,
            [key, JSON.stringify(value), now]
          );
        }
      });
    },
  };
}

export function createSyncMetadataRepository(clientProvider: () => Promise<SqlExecutor>) {
  return {
    async listAll(): Promise<SyncMetadataRecord[]> {
      const db = await clientProvider();
      const rows = await db.select<{ key: string; value: string; updated_at: string }>(
        'SELECT key, value, updated_at FROM sync_metadata;'
      );
      return rows.map((r) => ({ key: r.key, value: r.value, updatedAt: r.updated_at }));
    },

    async set(key: string, value: string): Promise<void> {
      const db = await clientProvider();
      const now = new Date().toISOString();
      await db.execute(
        `INSERT INTO sync_metadata (key, value, updated_at)
         VALUES ($1, $2, $3)
         ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at;`,
        [key, value, now]
      );
    },
  };
}
