import { useMemo, useState } from 'react';
import {
  Calendar,
  Check,
  Edit3,
  GraduationCap,
  MapPin,
  Plus,
  Trash2,
} from 'lucide-react';
import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { Card } from '@/components/common/Card';
import { EmptyState } from '@/components/common/EmptyState';
import { ProgressRing } from '@/components/common/ProgressIndicators';
import {
  ExamEditorModal,
  RevisionTaskModal,
} from '@/components/examinations/ExamModals';
import { useAppStore } from '@/store/useAppStore';
import type { Examination } from '@/types/domain';
import { cn } from '@/utils/cn';
import { daysUntil } from '@/utils/date';

export function Examinations() {
  const subjects = useAppStore((s) => s.subjects);
  const examinations = useAppStore((s) => s.examinations);
  const tasks = useAppStore((s) => s.tasks);

  const addExamination = useAppStore((s) => s.addExamination);
  const updateExamination = useAppStore((s) => s.updateExamination);
  const deleteExamination = useAppStore((s) => s.deleteExamination);
  const addTask = useAppStore((s) => s.addTask);
  const toggleTaskStatus = useAppStore((s) => s.toggleTaskStatus);
  const setQuickModal = useAppStore((s) => s.setQuickModal);

  const [examModalOpen, setExamModalOpen] = useState(false);
  const [editingExam, setEditingExam] = useState<Examination | null>(null);
  const [revModalExam, setRevModalExam] = useState<Examination | null>(null);

  const subjectMap = useMemo(() => new Map(subjects.map((s) => [s.id, s])), [subjects]);

  const enrichedExams = useMemo(() => {
    const now = new Date();
    return examinations.map((exam) => {
      const subject = subjectMap.get(exam.subjectId);
      const remaining = daysUntil(exam.examDate, now);
      const revisionTasks = tasks.filter((t) => t.examinationId === exam.id);
      const completedRevision = revisionTasks.filter((t) => t.status === 'completed').length;
      const effectiveReadiness =
        revisionTasks.length > 0 && exam.preparationPercent === 0
          ? Math.round((completedRevision / revisionTasks.length) * 100)
          : exam.preparationPercent;

      return {
        exam,
        subject,
        daysRemaining: remaining,
        revisionTasks,
        completedRevision,
        effectiveReadiness,
      };
    });
  }, [examinations, subjectMap, tasks]);

  const upcomingList = enrichedExams.filter((e) => e.daysRemaining >= 0);
  const pastList = enrichedExams.filter((e) => e.daysRemaining < 0);

  return (
    <div className="space-y-5">
      <Card variant="ambient-teal" className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-base font-semibold text-text-primary">
            Examinations &amp; Revision Readiness
          </h2>
          <p className="mt-1 text-xs text-text-secondary">
            Track exam dates, live day countdowns, preparation progress, and linked revision tasks.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {subjects.length === 0 ? (
            <Button
              variant="primary"
              icon={<Plus className="h-4 w-4" />}
              onClick={() => setQuickModal('add-subject')}
            >
              Create Subject First
            </Button>
          ) : (
            <Button
              variant="primary"
              icon={<Plus className="h-4 w-4" />}
              onClick={() => {
                setEditingExam(null);
                setExamModalOpen(true);
              }}
            >
              Add Examination
            </Button>
          )}
        </div>
      </Card>

      {upcomingList.length === 0 && pastList.length === 0 ? (
        <Card className="p-5">
          <EmptyState
            icon={<GraduationCap className="h-5 w-5" />}
            title="No examinations added yet"
            description="Add midterm or final exam dates to see countdown badges on your Dashboard and schedule targeted revision tasks."
            action={
              subjects.length > 0 ? (
                <Button
                  variant="primary"
                  size="sm"
                  icon={<Plus className="h-3.5 w-3.5" />}
                  onClick={() => {
                    setEditingExam(null);
                    setExamModalOpen(true);
                  }}
                >
                  Add First Examination
                </Button>
              ) : (
                <Button variant="primary" size="sm" onClick={() => setQuickModal('add-subject')}>
                  Create a Subject First
                </Button>
              )
            }
          />
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {upcomingList.map(
            ({ exam, subject, daysRemaining, revisionTasks, completedRevision, effectiveReadiness }) => (
              <Card key={exam.id} className="flex flex-col justify-between p-5">
                <div>
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className="h-3 w-3 shrink-0 rounded-full"
                          style={{ backgroundColor: subject?.color ?? '#8B5CF6' }}
                        />
                        <span className="text-xs font-medium text-text-secondary">
                          {subject?.name ?? 'Subject'}
                        </span>
                        <Badge
                          tone={
                            daysRemaining <= 3
                              ? 'rose'
                              : daysRemaining <= 10
                                ? 'amber'
                                : 'violet'
                          }
                        >
                          {daysRemaining === 0
                            ? 'Exam Today!'
                            : daysRemaining === 1
                              ? '1 day remaining'
                              : `${daysRemaining} days remaining`}
                        </Badge>
                      </div>

                      <h3 className="mt-1.5 text-base font-bold text-text-primary">{exam.title}</h3>

                      <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-text-secondary">
                        <span className="inline-flex items-center gap-1 tabular-nums">
                          <Calendar className="h-3.5 w-3.5 text-blue-400" />
                          {exam.examDate}
                          {exam.examTime ? ` at ${exam.examTime}` : ''}
                        </span>
                        {exam.location && (
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="h-3.5 w-3.5 text-teal-400" />
                            {exam.location}
                          </span>
                        )}
                      </div>
                    </div>

                    <ProgressRing
                      percentage={effectiveReadiness}
                      size={74}
                      strokeWidth={7}
                      label={`${effectiveReadiness}%`}
                    />
                  </div>

                  {exam.notes && (
                    <p className="mt-3 rounded-xl border border-border bg-surface-elevated/50 px-3 py-2 text-xs text-text-secondary">
                      {exam.notes}
                    </p>
                  )}

                  <div className="mt-4">
                    <div className="mb-1 flex items-center justify-between text-xs">
                      <span className="font-medium text-text-secondary">Preparation Progress</span>
                      <span className="font-semibold text-teal-400 tabular-nums">
                        {exam.preparationPercent}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      step={5}
                      value={exam.preparationPercent}
                      onChange={(e) =>
                        void updateExamination(exam.id, {
                          preparationPercent: Number(e.target.value),
                        })
                      }
                      aria-label={`Preparation progress for ${exam.title}`}
                      className="w-full accent-blue-500"
                    />
                  </div>

                  <div className="mt-4 border-t border-border pt-3.5">
                    <div className="mb-2 flex items-center justify-between">
                      <span className="text-xs font-semibold text-text-primary">
                        Revision Tasks ({completedRevision}/{revisionTasks.length})
                      </span>
                      <Button
                        variant="ghost"
                        size="sm"
                        icon={<Plus className="h-3.5 w-3.5 text-blue-400" />}
                        onClick={() => setRevModalExam(exam)}
                      >
                        Add Revision Task
                      </Button>
                    </div>

                    {revisionTasks.length === 0 ? (
                      <p className="text-xs text-text-muted">
                        No revision tasks linked yet. Add revision blocks to schedule them into your Day Planner.
                      </p>
                    ) : (
                      <div className="space-y-1.5">
                        {revisionTasks.map((rt) => {
                          const done = rt.status === 'completed';
                          return (
                            <div
                              key={rt.id}
                              className="flex items-center justify-between gap-2 rounded-xl border border-border bg-surface-elevated/60 px-3 py-2 text-xs"
                            >
                              <button
                                type="button"
                                onClick={() => void toggleTaskStatus(rt.id)}
                                className="flex min-w-0 flex-1 items-center gap-2 text-left"
                              >
                                <span
                                  className={cn(
                                    'flex h-4 w-4 shrink-0 items-center justify-center rounded border',
                                    done
                                      ? 'border-teal-500 bg-teal-500 text-slate-950'
                                      : 'border-border-strong bg-surface'
                                  )}
                                >
                                  {done && <Check className="h-3 w-3 stroke-[2.5]" />}
                                </span>
                                <span
                                  className={cn(
                                    'truncate font-medium text-text-primary',
                                    done && 'line-through text-text-secondary'
                                  )}
                                >
                                  {rt.title}
                                </span>
                              </button>
                              <span className="shrink-0 text-[11px] text-text-secondary tabular-nums">
                                {rt.scheduledDate}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>

                <div className="mt-4 flex justify-end gap-2 border-t border-border pt-3">
                  <Button
                    variant="secondary"
                    size="sm"
                    icon={<Edit3 className="h-3.5 w-3.5" />}
                    onClick={() => {
                      setEditingExam(exam);
                      setExamModalOpen(true);
                    }}
                  >
                    Edit
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    icon={<Trash2 className="h-3.5 w-3.5 text-rose-400" />}
                    onClick={() => void deleteExamination(exam.id)}
                  >
                    Delete
                  </Button>
                </div>
              </Card>
            )
          )}
        </div>
      )}

      {pastList.length > 0 && (
        <Card className="p-5">
          <h3 className="text-sm font-semibold text-text-primary">Completed / Past Examinations</h3>
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {pastList.map(({ exam, subject }) => (
              <div
                key={exam.id}
                className="flex items-center justify-between gap-2 rounded-xl border border-border bg-surface-elevated/50 px-3.5 py-2.5 text-xs"
              >
                <div className="min-w-0">
                  <div className="truncate font-semibold text-text-primary">{exam.title}</div>
                  <div className="text-[11px] text-text-secondary">
                    {subject?.name ?? 'Subject'} • {exam.examDate}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void deleteExamination(exam.id)}
                  aria-label={`Delete ${exam.title}`}
                  className="rounded p-1 text-text-muted hover:text-rose-400"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </Card>
      )}

      <ExamEditorModal
        open={examModalOpen}
        onClose={() => setExamModalOpen(false)}
        editingExam={editingExam}
        subjects={subjects}
        onSave={async (data, editingId) => {
          if (editingId) {
            await updateExamination(editingId, data);
          } else {
            await addExamination(data);
          }
        }}
      />

      <RevisionTaskModal
        exam={revModalExam}
        onClose={() => setRevModalExam(null)}
        onSave={async ({ exam, title, scheduledDate, plannedMinutes, priority }) => {
          await addTask({
            title,
            subjectId: exam.subjectId,
            examinationId: exam.id,
            scheduledDate,
            startTime: null,
            endTime: null,
            plannedMinutes,
            priority,
            description: `Revision for ${exam.title}`,
          });
        }}
      />
    </div>
  );
}
