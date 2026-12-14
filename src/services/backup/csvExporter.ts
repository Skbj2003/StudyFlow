export function exportSessionsToCsv(
  sessions: Array<{
    sessionDate: string;
    subjectName: string;
    taskTitle: string;
    mode: string;
    startTime: string;
    endTime: string;
    durationSeconds: number;
    notes: string;
  }>
): string {
  const escapeCsv = (val: string) => `"${val.replace(/"/g, '""')}"`;
  const header = [
    'Date',
    'Subject',
    'Task',
    'Mode',
    'Start Time',
    'End Time',
    'Duration (Minutes)',
    'Notes',
  ].join(',');

  const lines = sessions.map((s) =>
    [
      escapeCsv(s.sessionDate),
      escapeCsv(s.subjectName),
      escapeCsv(s.taskTitle),
      escapeCsv(s.mode),
      escapeCsv(s.startTime),
      escapeCsv(s.endTime),
      (s.durationSeconds / 60).toFixed(1),
      escapeCsv(s.notes),
    ].join(',')
  );

  return [header, ...lines].join('\n');
}
