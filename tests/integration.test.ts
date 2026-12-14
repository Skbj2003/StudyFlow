import assert from 'node:assert/strict';
import { computeDashboardMetrics } from '@/services/analytics/dashboardMetrics';
import { computeProductivityReport } from '@/services/analytics/productivityEngine';
import { buildBackupBundle, exportSessionsToCsv } from '@/services/backup/backupService';
import { createDataAccessLayer } from '@/services/database/repositories';
import { createInMemorySqliteClient } from '@/services/database/sqliteClient';
import { createBackupSyncManager } from '@/services/synchronization/syncService';
import { computeElapsedTimerMs } from '@/store/useAppStore';

async function main() {
  const sqlClient = await createInMemorySqliteClient();
  const dal = createDataAccessLayer(async () => sqlClient);
  const syncManager = createBackupSyncManager(dal);

  const migs = await sqlClient.select<{ version: number }>(
    'SELECT version FROM _studyflow_migrations ORDER BY version ASC;'
  );
  assert.deepEqual(migs.map((m) => Number(m.version)), [1, 2]);

  const ml = await dal.subjects.create({
    name: 'Machine Learning',
    description: 'Supervised & unsupervised learning',
    color: '#3B82F6',
    targetHours: 20,
  });
  await assert.rejects(
    () => dal.subjects.create({ name: '  ', description: '', color: '#000', targetHours: 1 }),
    /cannot be empty/
  );

  const topic1 = await dal.topics.create(ml.id, 'Backpropagation');
  await dal.topics.create(ml.id, 'Support Vector Machines');
  await dal.topics.toggle(topic1.id);
  const topics = await dal.topics.listAll();
  assert.equal(topics.length, 2);
  assert.equal(topics.find((t) => t.id === topic1.id)?.isCompleted, true);

  const exam = await dal.examinations.create({
    subjectId: ml.id,
    title: 'ML Final Exam',
    examDate: '2026-12-28',
    preparationPercent: 45,
  });
  assert.equal(exam.preparationPercent, 45);

  const todayKey = '2026-12-14';
  const yesterdayKey = '2026-12-13';

  const overdue = await dal.tasks.create({
    title: 'Derive Ridge Regression',
    subjectId: ml.id,
    scheduledDate: yesterdayKey,
    startTime: '10:00',
    endTime: '11:00',
    plannedMinutes: 60,
    priority: 'high',
    status: 'pending',
  });
  await dal.tasks.create({
    title: 'SVM Dual Formulation',
    subjectId: ml.id,
    examinationId: exam.id,
    scheduledDate: todayKey,
    startTime: '09:00',
    endTime: '10:30',
    plannedMinutes: 90,
    priority: 'urgent',
    status: 'completed',
  });

  await dal.tasks.rescheduleMany([overdue.id], todayKey);
  const tasks = await dal.tasks.listAll();
  const moved = tasks.find((t) => t.id === overdue.id)!;
  assert.equal(moved.scheduledDate, todayKey);
  assert.equal(moved.status, 'upcoming');

  // Crash-safe timer
  const baseStart = 1_700_000_000_000;
  const token = 'crash-token-001';
  await dal.activeTimer.save({
    subjectId: ml.id,
    taskId: moved.id,
    mode: 'countdown',
    status: 'paused',
    startedAtMs: baseStart,
    pausedAtMs: baseStart + 40 * 60_000,
    accumulatedPausedMs: 10 * 60_000,
    targetDurationMs: 50 * 60_000,
    notes: 'before crash',
    sessionToken: token,
    updatedAt: new Date(baseStart).toISOString(),
  });
  const recovered = await dal.activeTimer.get();
  assert.ok(recovered);
  assert.equal(computeElapsedTimerMs(recovered, baseStart + 99 * 60_000), 30 * 60_000);

  const committed = await dal.activeTimer.commitToSession({
    subjectId: ml.id,
    taskId: moved.id,
    mode: 'countdown',
    sessionDate: todayKey,
    startTime: '2026-12-14T09:00:00.000Z',
    endTime: '2026-12-14T09:30:00.000Z',
    durationSeconds: 1800,
    notes: recovered.notes,
    sessionToken: token,
  });
  assert.equal(await dal.activeTimer.get(), null);
  const dup = await dal.sessions.create({
    subjectId: ml.id,
    taskId: moved.id,
    mode: 'countdown',
    sessionDate: todayKey,
    startTime: '2026-12-14T09:00:00.000Z',
    endTime: '2026-12-14T09:30:00.000Z',
    durationSeconds: 1800,
    clientToken: token,
  });
  assert.equal(dup.id, committed.id);

  await dal.sessions.create({
    subjectId: ml.id,
    taskId: null,
    mode: 'manual',
    sessionDate: yesterdayKey,
    startTime: '2026-12-13T14:00:00.000Z',
    endTime: '2026-12-13T16:00:00.000Z',
    durationSeconds: 7200,
  });
  const sessions = await dal.sessions.listAll();
  assert.equal(sessions.length, 2);

  // Analytics
  const now = new Date(2026, 11, 14, 15);
  const subjects = await dal.subjects.listAll();
  const exams = await dal.examinations.listAll();
  const dash = computeDashboardMetrics({
    subjects,
    tasks,
    sessions,
    examinations: exams,
    dailyTargetMinutes: 120,
    now,
  });
  assert.equal(dash.actualMinutesToday, 30);
  assert.equal(dash.plannedMinutesToday, 150);
  assert.equal(dash.studyStreakDays, 2);
  assert.equal(dash.upcomingExams[0]?.daysRemaining, 14);

  const report = computeProductivityReport({
    subjects,
    topics,
    tasks,
    sessions,
    dailyTargetMinutes: 120,
    weeklyTargetMinutes: 840,
    now,
  });
  assert.equal(report.heatmapWeeks.length, 52);
  assert.equal(report.activeDaysPastYear, 2);
  assert.equal(report.productivityScore.factors.length, 5);

  // Backup / restore
  await dal.settings.save({ userName: 'Aarav' });
  const { serialized } = await buildBackupBundle(dal, 1);
  const tampered = serialized.replace('Machine Learning', 'Tampered');
  await assert.rejects(
    () => syncManager.restoreFromRawJson(tampered, 'local_file', 't.json'),
    /checksum mismatch/i
  );
  assert.equal((await dal.subjects.listAll())[0]?.name, 'Machine Learning');

  await dal.subjects.delete(ml.id);
  assert.equal((await dal.subjects.listAll()).length, 0);
  await syncManager.restoreFromRawJson(serialized, 'local_file', 'v1.json');
  assert.equal((await dal.subjects.listAll()).length, 1);
  assert.equal((await dal.sessions.listAll()).length, 2);
  assert.equal((await dal.settings.load()).userName, 'Aarav');

  const csv = exportSessionsToCsv([
    {
      sessionDate: todayKey,
      subjectName: 'ML',
      taskTitle: 'SVM',
      mode: 'countdown',
      startTime: '09:00',
      endTime: '09:30',
      durationSeconds: 1800,
      notes: 'say "hi"',
    },
  ]);
  assert.ok(csv.includes('30.0') && csv.includes('""hi""'));

  console.log('integration: all assertions passed');
}

main()
  .then(() => process.exit(0)) // BroadcastChannel from the desktop sync service keeps the loop alive
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
