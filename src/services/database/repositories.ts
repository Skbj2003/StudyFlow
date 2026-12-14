import { createActiveTimerRepository } from '@/services/database/repositories/activeTimerRepository';
import { createBackupRepository } from '@/services/database/repositories/backupRepository';
import { createDailyGoalRepository } from '@/services/database/repositories/dailyGoalRepository';
import { createExaminationRepository } from '@/services/database/repositories/examinationRepository';
import { createSessionRepository } from '@/services/database/repositories/sessionRepository';
import {
  createSettingsRepository,
  createSyncMetadataRepository,
  DEFAULT_APP_SETTINGS,
} from '@/services/database/repositories/settingsRepository';
import { createSubjectRepository } from '@/services/database/repositories/subjectRepository';
import { createTaskRepository } from '@/services/database/repositories/taskRepository';
import { createTopicRepository } from '@/services/database/repositories/topicRepository';
import { getSqliteClient, type SqlExecutor } from '@/services/database/sqliteClient';

export { DEFAULT_APP_SETTINGS };

export function createDataAccessLayer(
  clientProvider: () => Promise<SqlExecutor> = getSqliteClient
) {
  return {
    async getClient(): Promise<SqlExecutor> {
      return clientProvider();
    },
    subjects: createSubjectRepository(clientProvider),
    topics: createTopicRepository(clientProvider),
    tasks: createTaskRepository(clientProvider),
    sessions: createSessionRepository(clientProvider),
    activeTimer: createActiveTimerRepository(clientProvider),
    examinations: createExaminationRepository(clientProvider),
    dailyGoals: createDailyGoalRepository(clientProvider),
    settings: createSettingsRepository(clientProvider),
    syncMetadata: createSyncMetadataRepository(clientProvider),
    backups: createBackupRepository(clientProvider),
  };
}

export const dal = createDataAccessLayer();
export type DataAccessLayer = ReturnType<typeof createDataAccessLayer>;
