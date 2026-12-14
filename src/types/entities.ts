import type { TaskPriority, TaskStatus } from '@/types/navigation';

export interface Subject {
  id: string;
  name: string;
  description: string;
  color: string;
  targetHours: number;
  archived: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Topic {
  id: string;
  subjectId: string;
  title: string;
  isCompleted: boolean;
  completedAt: string | null;
  sortOrder: number;
  createdAt: string;
}

export interface StudyTask {
  id: string;
  subjectId: string | null;
  examinationId: string | null;
  title: string;
  description: string;
  notes: string;
  scheduledDate: string; // YYYY-MM-DD
  startTime: string | null; // HH:mm
  endTime: string | null; // HH:mm
  plannedMinutes: number;
  priority: TaskPriority;
  status: TaskStatus;
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface DailyGoal {
  goalDate: string; // YYYY-MM-DD
  targetMinutes: number;
  notes: string;
  updatedAt: string;
}

export interface Examination {
  id: string;
  subjectId: string;
  title: string;
  examDate: string; // YYYY-MM-DD
  examTime: string | null;
  location: string;
  notes: string;
  preparationPercent: number;
  createdAt: string;
  updatedAt: string;
}
