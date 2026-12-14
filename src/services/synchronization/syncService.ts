import {
  buildBackupBundle,
  cloudProviders,
  validateAndParseBackupBundle,
} from '@/services/backup/backupService';
import type { DataAccessLayer } from '@/services/database/repositories';
import type { BackupRecord, CloudProviderId } from '@/types/domain';
import { toLocalDateKey } from '@/utils/date';

/**
 * Coordinates versioned backup uploads, safe restorations, offline pending-backup queueing,
 * and future two-way synchronization metadata watermarks.
 */
export function createBackupSyncManager(dalInstance: DataAccessLayer) {
  return {
    async triggerCloudBackup(providerId: CloudProviderId = 'google_drive'): Promise<BackupRecord> {
      const version = await dalInstance.backups.nextBackupVersion();
      const { bundle, serialized, sizeBytes } = await buildBackupBundle(dalInstance, version);
      const dateStamp = toLocalDateKey();
      const fileName = `studyflow-backup-v${version}-${dateStamp}.json`;

      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        await dalInstance.settings.save({ pendingBackup: true });
        await dalInstance.syncMetadata.set('pending_backup_queued_at', new Date().toISOString());
        return dalInstance.backups.logRecord({
          provider: providerId,
          remoteFileId: null,
          fileName,
          backupVersion: version,
          fileSizeBytes: sizeBytes,
          checksum: bundle.checksum,
          status: 'pending',
          errorMessage: 'Offline: backup queued automatically for when internet connectivity returns.',
        });
      }

      const provider = cloudProviders.get(providerId);
      if (!provider.isAuthenticated()) {
        throw new Error(`${provider.displayName} is not connected. Connect your account first.`);
      }

      try {
        const uploaded = await provider.uploadBackup(fileName, serialized);
        const now = new Date().toISOString();
        await dalInstance.settings.save({
          lastBackupAt: now,
          pendingBackup: false,
        });
        await dalInstance.syncMetadata.set('last_cloud_backup_checksum', bundle.checksum);
        await dalInstance.syncMetadata.set('last_cloud_backup_version', String(version));

        return dalInstance.backups.logRecord({
          provider: providerId,
          remoteFileId: uploaded.remoteFileId,
          fileName: uploaded.fileName,
          backupVersion: version,
          fileSizeBytes: sizeBytes,
          checksum: bundle.checksum,
          status: 'uploaded',
        });
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Cloud backup failed.';
        const isNetworkError =
          msg.toLowerCase().includes('fetch') ||
          msg.toLowerCase().includes('network') ||
          (typeof navigator !== 'undefined' && !navigator.onLine);

        if (isNetworkError) {
          await dalInstance.settings.save({ pendingBackup: true });
        }

        await dalInstance.backups.logRecord({
          provider: providerId,
          remoteFileId: null,
          fileName,
          backupVersion: version,
          fileSizeBytes: sizeBytes,
          checksum: bundle.checksum,
          status: isNetworkError ? 'pending' : 'failed',
          errorMessage: msg,
        });
        throw err;
      }
    },

    async restoreFromRawJson(
      rawJson: string,
      sourceProvider: CloudProviderId = 'local_file',
      fileName = 'local-restore.json',
      remoteFileId: string | null = null
    ): Promise<BackupRecord> {
      // Strictly validate structure, schema version, and SHA-256 checksum BEFORE touching SQLite
      const validated = await validateAndParseBackupBundle(rawJson);
      const sizeBytes = new TextEncoder().encode(rawJson).byteLength;

      await dalInstance.backups.restoreSnapshot(validated.payload);
      await dalInstance.syncMetadata.set('last_restored_checksum', validated.checksum);
      await dalInstance.syncMetadata.set('last_restored_at', new Date().toISOString());

      return dalInstance.backups.logRecord({
        provider: sourceProvider,
        remoteFileId,
        fileName,
        backupVersion: validated.backupVersion,
        fileSizeBytes: sizeBytes,
        checksum: validated.checksum,
        status: 'restored',
      });
    },

    async restoreFromCloudFile(
      remoteFileId: string,
      fileName: string,
      providerId: CloudProviderId = 'google_drive'
    ): Promise<BackupRecord> {
      const provider = cloudProviders.get(providerId);
      const rawJson = await provider.downloadBackup(remoteFileId);
      return this.restoreFromRawJson(rawJson, providerId, fileName, remoteFileId);
    },

    async checkAndRunScheduledBackup(): Promise<BackupRecord | null> {
      const settings = await dalInstance.settings.load();
      if (!settings.autoBackupEnabled || !settings.connectedProvider) return null;

      const provider = cloudProviders.get(settings.connectedProvider);
      if (!provider.isAuthenticated()) return null;

      const nowMs = Date.now();
      const lastMs = settings.lastBackupAt ? new Date(settings.lastBackupAt).getTime() : 0;
      const intervalMs =
        settings.backupFrequency === 'weekly'
          ? 7 * 24 * 60 * 60 * 1000
          : 24 * 60 * 60 * 1000;

      const isDue =
        settings.pendingBackup ||
        (settings.backupFrequency !== 'manual' && nowMs - lastMs >= intervalMs);

      if (!isDue) return null;
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        if (!settings.pendingBackup) {
          await dalInstance.settings.save({ pendingBackup: true });
        }
        return null;
      }

      try {
        return await this.triggerCloudBackup(settings.connectedProvider);
      } catch {
        return null;
      }
    },
  };
}
