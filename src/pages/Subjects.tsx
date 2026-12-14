import { BookOpen, Plus } from 'lucide-react';
import { Button } from '@/components/common/Button';
import { Card } from '@/components/common/Card';
import { EmptyState } from '@/components/common/EmptyState';
import { SubjectCard } from '@/components/subjects/SubjectCard';
import { SubjectDetailView } from '@/components/subjects/SubjectDetailView';
import { useAppStore } from '@/store/useAppStore';

export function Subjects() {
  const subjects = useAppStore((s) => s.subjects);
  const topics = useAppStore((s) => s.topics);
  const tasks = useAppStore((s) => s.tasks);
  const sessions = useAppStore((s) => s.sessions);
  const selectedSubjectId = useAppStore((s) => s.selectedSubjectId);
  const openSubjectDetail = useAppStore((s) => s.openSubjectDetail);
  const setQuickModal = useAppStore((s) => s.setQuickModal);

  const selectedSubject = subjects.find((s) => s.id === selectedSubjectId) ?? null;
  if (selectedSubject) {
    return (
      <SubjectDetailView
        subject={selectedSubject}
        onBack={() => openSubjectDetail(null)}
      />
    );
  }

  return (
    <div className="space-y-5">
      <Card variant="ambient-blue" className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-base font-semibold text-text-primary">Subjects &amp; Course Progress</h2>
          <p className="mt-1 text-xs text-text-secondary">
            Manage target hours, syllabus topic checklists, and inspect every task and study session per course.
          </p>
        </div>
        <Button variant="primary" icon={<Plus className="h-4 w-4" />} onClick={() => setQuickModal('add-subject')}>
          Add Subject
        </Button>
      </Card>

      {subjects.length === 0 ? (
        <Card className="p-5">
          <EmptyState
            icon={<BookOpen className="h-5 w-5" />}
            title="No subjects created yet"
            description="Create subjects such as Machine Learning, Statistical Inference, or Computer Networks to track study hours, topics, and exams."
            action={
              <Button
                variant="primary"
                size="sm"
                icon={<Plus className="h-3.5 w-3.5" />}
                onClick={() => setQuickModal('add-subject')}
              >
                Create First Subject
              </Button>
            }
          />
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {subjects.map((subject) => {
            const subSessions = sessions.filter((s) => s.subjectId === subject.id);
            const subTasks = tasks.filter((t) => t.subjectId === subject.id);
            const subTopics = topics.filter((t) => t.subjectId === subject.id);

            const completedHours =
              subSessions.reduce((sum, s) => sum + s.durationSeconds, 0) / 3600;
            const completedTasks = subTasks.filter((t) => t.status === 'completed').length;
            const completedTopics = subTopics.filter((t) => t.isCompleted).length;

            const progressPercent =
              subject.targetHours > 0
                ? Math.min(100, Math.round((completedHours / subject.targetHours) * 100))
                : subTopics.length > 0
                  ? Math.round((completedTopics / subTopics.length) * 100)
                  : 0;

            return (
              <SubjectCard
                key={subject.id}
                subject={subject}
                completedHours={completedHours}
                sessionsCount={subSessions.length}
                completedTasks={completedTasks}
                totalTasks={subTasks.length}
                completedTopics={completedTopics}
                totalTopics={subTopics.length}
                progressPercent={progressPercent}
                onOpen={() => openSubjectDetail(subject.id)}
              />
            );
          })}
        </div>
      )}
    </div>
  );
}
