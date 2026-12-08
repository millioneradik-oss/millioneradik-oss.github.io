export const MlmRank = {
  Newcomer: 'Новичок',
  Consultant: 'Консультант',
  Manager: 'Менеджер',
  Director: 'Директор',
  TopLeader: 'Топ-лидер',
} as const;
export type MlmRank = (typeof MlmRank)[keyof typeof MlmRank];

export const MLM_RANK_ORDER: MlmRank[] = [
  MlmRank.Newcomer,
  MlmRank.Consultant,
  MlmRank.Manager,
  MlmRank.Director,
  MlmRank.TopLeader,
];

export const CourseStatus = {
  Published: 'published',
  Draft: 'draft',
} as const;
export type CourseStatus = (typeof CourseStatus)[keyof typeof CourseStatus];

export const LessonType = {
  Video: 'video',
  Script: 'script',
  Quiz: 'quiz',
  Homework: 'homework',
} as const;
export type LessonType = (typeof LessonType)[keyof typeof LessonType];

export const HomeworkStatus = {
  Pending: 'pending',
  Approved: 'approved',
  Revision: 'revision',
} as const;
export type HomeworkStatus = (typeof HomeworkStatus)[keyof typeof HomeworkStatus];

export type WorkspaceMode = 'curator' | 'partner';

export type CuratorSection =
  | 'courses'
  | 'builder'
  | 'partners'
  | 'homework'
  | 'analytics';

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface ScriptTemplate {
  id: string;
  title: string;
  scenario: string;
  text: string;
}

export interface Lesson {
  id: string;
  title: string;
  type: LessonType;
  durationMinutes: number;
  summary: string;
  content: string;
  videoUrl?: string;
  checklist?: string[];
  scripts?: ScriptTemplate[];
  quizQuestions?: QuizQuestion[];
  homeworkPrompt?: string;
  homeworkCriteria?: string;
}

export interface Module {
  id: string;
  title: string;
  description: string;
  minRank: MlmRank;
  dripDay: number;
  lessons: Lesson[];
}

export interface Course {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  category: string;
  coverImage: string;
  requiredRank: MlmRank;
  status: CourseStatus;
  authorName: string;
  updatedAt: string;
  modules: Module[];
}

export interface Partner {
  id: string;
  name: string;
  email: string;
  phone: string;
  city: string;
  rank: MlmRank;
  sponsorName: string;
  joinedAt: string;
  monthlyVolumePv: number;
  completedLessonIds: string[];
  quizScores: Record<string, number>;
}

export interface HomeworkSubmission {
  id: string;
  partnerId: string;
  partnerName: string;
  partnerRank: MlmRank;
  courseId: string;
  courseTitle: string;
  moduleId: string;
  lessonId: string;
  lessonTitle: string;
  answerText: string;
  attachmentNote?: string;
  status: HomeworkStatus;
  mentorFeedback?: string;
  submittedAt: string;
  reviewedAt?: string;
}

export interface SchoolState {
  schoolName: string;
  mentorName: string;
  mentorAvatar: string;
  courses: Course[];
  partners: Partner[];
  submissions: HomeworkSubmission[];
  activePartnerId: string;
}
