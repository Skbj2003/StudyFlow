import { LATEST_SCHEMA_VERSION } from '@/services/database/migrations';
import type { DataAccessLayer } from '@/services/database/repositories';
import type { StudyFlowBackupBundle } from '@/types/domain';
import { APP_VERSION } from '@/utils/constants';

export async function computeSha256Hex(input: string): Promise<string> {
  const encoded = new TextEncoder().encode(input);
  const hashBuffer = await crypto.subtle.digest('SHA-256', encoded);
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function buildBackupBundle(
  dalInstance: DataAccessLayer,
  backupVersion: number
): Promise<{ bundle: StudyFlowBackupBundle; serialized: string; sizeBytes: number }> {
  const [subjects, topics, examinations, tasks, studySessions, dailyGoals, settings] =
    await Promise.all([
      dalInstance.subjects.listAll(),
      dalInstance.topics.listAll(),
      dalInstance.examinations.listAll(),
      dalInstance.tasks.listAll(),
      dalInstance.sessions.listAll(),
      dalInstance.dailyGoals.listAll(),
      dalInstance.settings.load(),
    ]);

  const payload: StudyFlowBackupBundle['payload'] = {
    subjects,
    topics,
    examinations,
    tasks,
    studySessions,
    dailyGoals,
    settings: {
      userName: settings.userName,
      theme: settings.theme,
      dailyTargetMinutes: settings.dailyTargetMinutes,
      weeklyTargetMinutes: settings.weeklyTargetMinutes,
      defaultCountdownMinutes: settings.defaultCountdownMinutes,
      shortBreakMinutes: settings.shortBreakMinutes,
      notificationsEnabled: settings.notificationsEnabled,
      soundEnabled: settings.soundEnabled,
    },
  };

  const canonicalPayload = JSON.stringify(payload);
  const checksum = await computeSha256Hex(canonicalPayload);

  const bundle: StudyFlowBackupBundle = {
    format: 'studyflow-backup',
    schemaVersion: LATEST_SCHEMA_VERSION,
    backupVersion,
    exportedAt: new Date().toISOString(),
    appVersion: APP_VERSION,
    checksum,
    payload,
  };

  const serialized = JSON.stringify(bundle, null, 2);
  const sizeBytes = new TextEncoder().encode(serialized).byteLength;
  return { bundle, serialized, sizeBytes };
}

export async function validateAndParseBackupBundle(
  rawJson: string
): Promise<StudyFlowBackupBundle> {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    throw new Error('Invalid backup file: content is not valid JSON.');
  }

  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Invalid backup file: root object is missing.');
  }

  const candidate = parsed as Partial<StudyFlowBackupBundle>;
  if (candidate.format !== 'studyflow-backup') {
    throw new Error('Unsupported backup format: expected "studyflow-backup".');
  }
  if (
    typeof candidate.schemaVersion !== 'number' ||
    candidate.schemaVersion < 1 ||
    candidate.schemaVersion > LATEST_SCHEMA_VERSION
  ) {
    throw new Error(
      `Incompatible backup schema version (${String(candidate.schemaVersion)}). Expected 1..${LATEST_SCHEMA_VERSION}.`
    );
  }
  if (!candidate.payload || typeof candidate.payload !== 'object') {
    throw new Error('Invalid backup file: payload section is missing.');
  }

  const p = candidate.payload;
  if (
    !Array.isArray(p.subjects) ||
    !Array.isArray(p.topics) ||
    !Array.isArray(p.examinations) ||
    !Array.isArray(p.tasks) ||
    !Array.isArray(p.studySessions) ||
    !Array.isArray(p.dailyGoals)
  ) {
    throw new Error('Invalid backup file: one or more entity arrays are missing or corrupted.');
  }

  for (const s of p.subjects) {
    if (!s.id || typeof s.name !== 'string') {
      throw new Error('Backup validation failed: corrupted subject record.');
    }
  }
  for (const sess of p.studySessions) {
    if (!sess.id || !sess.subjectId || typeof sess.durationSeconds !== 'number') {
      throw new Error('Backup validation failed: corrupted study session record.');
    }
  }

  const expectedChecksum = await computeSha256Hex(JSON.stringify(p));
  if (candidate.checksum && candidate.checksum !== expectedChecksum) {
    throw new Error(
      'Backup integrity check failed: SHA-256 checksum mismatch (file may have been modified or truncated).'
    );
  }

  return candidate as StudyFlowBackupBundle;
}
