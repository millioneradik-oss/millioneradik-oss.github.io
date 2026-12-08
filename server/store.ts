import fs from 'node:fs';
import path from 'node:path';
import {
  CourseStatus,
  HomeworkStatus,
  LessonType,
  MlmRank,
  type Course,
  type HomeworkSubmission,
  type Lesson,
  type Module,
  type Partner,
  type SchoolState,
} from '../src/types/lms.ts';
import { createInitialSchoolState } from './seedData.ts';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_PATH = path.join(DATA_DIR, 'school-db.json');

function ensureStore(): SchoolState {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_PATH)) {
    const initial = createInitialSchoolState();
    fs.writeFileSync(DB_PATH, JSON.stringify(initial, null, 2), 'utf-8');
    return initial;
  }
  try {
    const raw = fs.readFileSync(DB_PATH, 'utf-8');
    return JSON.parse(raw) as SchoolState;
  } catch {
    const initial = createInitialSchoolState();
    fs.writeFileSync(DB_PATH, JSON.stringify(initial, null, 2), 'utf-8');
    return initial;
  }
}

let state: SchoolState = ensureStore();

function saveState() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(DB_PATH, JSON.stringify(state, null, 2), 'utf-8');
}

function formatNow(): string {
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const min = String(d.getMinutes()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd} ${hh}:${min}`;
}

function formatDateOnly(): string {
  return formatNow().slice(0, 10);
}

export function getSchoolState(): SchoolState {
  return state;
}

export function setActivePartner(partnerId: string): SchoolState {
  const exists = state.partners.some((p) => p.id === partnerId);
  if (exists) {
    state.activePartnerId = partnerId;
    saveState();
  }
  return state;
}

export function createCourse(input: {
  title: string;
  subtitle: string;
  description: string;
  category: string;
  requiredRank: MlmRank;
  coverImage?: string;
}): Course {
  const id = `course-${Date.now()}`;
  const cover =
    input.coverImage?.trim() ||
    '/src/assets/images/course_mlm_onboarding_1796132272800.jpg';

  const newCourse: Course = {
    id,
    title: input.title.trim(),
    subtitle: input.subtitle.trim() || 'Практическая программа для команды',
    description:
      input.description.trim() ||
      'Модульная программа обучения с практическими заданиями и проверкой куратором.',
    category: input.category.trim() || 'Обучение команды',
    coverImage: cover,
    requiredRank: input.requiredRank || MlmRank.Newcomer,
    status: CourseStatus.Draft,
    authorName: state.mentorName,
    updatedAt: formatDateOnly(),
    modules: [
      {
        id: `mod-${Date.now()}`,
        title: 'Модуль 1. Введение и план действий',
        description: 'Стартовый модуль курса.',
        minRank: input.requiredRank || MlmRank.Newcomer,
        dripDay: 0,
        lessons: [
          {
            id: `les-${Date.now()}`,
            title: 'Вводный урок: цели и формат работы',
            type: LessonType.Video,
            durationMinutes: 12,
            summary: 'Ключевые правила прохождения программы и ожидаемый результат.',
            content:
              'Определите личную цель на эту программу и запланируйте 20 минут в день для последовательного изучения материалов и выполнения практики.',
            checklist: [
              'Изучить структуру модулей курса',
              'Зафиксировать стартовую точку в рабочем дневнике',
            ],
          },
        ],
      },
    ],
  };

  state.courses.unshift(newCourse);
  saveState();
  return newCourse;
}

export function updateCourse(
  courseId: string,
  patch: Partial<
    Pick<
      Course,
      'title' | 'subtitle' | 'description' | 'category' | 'requiredRank' | 'status' | 'coverImage'
    >
  >,
): Course | null {
  const course = state.courses.find((c) => c.id === courseId);
  if (!course) return null;
  Object.assign(course, patch, { updatedAt: formatDateOnly() });
  saveState();
  return course;
}

export function deleteCourse(courseId: string): boolean {
  const before = state.courses.length;
  state.courses = state.courses.filter((c) => c.id !== courseId);
  if (state.courses.length !== before) {
    saveState();
    return true;
  }
  return false;
}

export function addModule(
  courseId: string,
  input: { title: string; description?: string; minRank?: MlmRank; dripDay?: number },
): Module | null {
  const course = state.courses.find((c) => c.id === courseId);
  if (!course) return null;
  const mod: Module = {
    id: `mod-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    title: input.title.trim() || `Модуль ${course.modules.length + 1}`,
    description: input.description?.trim() || '',
    minRank: input.minRank || course.requiredRank,
    dripDay: typeof input.dripDay === 'number' ? input.dripDay : 0,
    lessons: [],
  };
  course.modules.push(mod);
  course.updatedAt = formatDateOnly();
  saveState();
  return mod;
}

export function updateModule(
  courseId: string,
  moduleId: string,
  patch: Partial<Pick<Module, 'title' | 'description' | 'minRank' | 'dripDay'>> & {
    moveDirection?: 'up' | 'down';
  },
): Course | null {
  const course = state.courses.find((c) => c.id === courseId);
  if (!course) return null;
  const idx = course.modules.findIndex((m) => m.id === moduleId);
  if (idx === -1) return null;

  if (patch.moveDirection === 'up' && idx > 0) {
    const [mod] = course.modules.splice(idx, 1);
    course.modules.splice(idx - 1, 0, mod);
  } else if (patch.moveDirection === 'down' && idx < course.modules.length - 1) {
    const [mod] = course.modules.splice(idx, 1);
    course.modules.splice(idx + 1, 0, mod);
  } else {
    const { moveDirection: _dir, ...rest } = patch;
    Object.assign(course.modules[idx], rest);
  }

  course.updatedAt = formatDateOnly();
  saveState();
  return course;
}

export function deleteModule(courseId: string, moduleId: string): boolean {
  const course = state.courses.find((c) => c.id === courseId);
  if (!course) return false;
  const before = course.modules.length;
  course.modules = course.modules.filter((m) => m.id !== moduleId);
  if (course.modules.length !== before) {
    course.updatedAt = formatDateOnly();
    saveState();
    return true;
  }
  return false;
}

export function addLesson(
  courseId: string,
  moduleId: string,
  input: { title: string; type: LessonType },
): Lesson | null {
  const course = state.courses.find((c) => c.id === courseId);
  if (!course) return null;
  const mod = course.modules.find((m) => m.id === moduleId);
  if (!mod) return null;

  const lesson: Lesson = {
    id: `les-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    title: input.title.trim() || 'Новый урок',
    type: input.type || LessonType.Video,
    durationMinutes: input.type === LessonType.Quiz ? 10 : 15,
    summary: 'Краткое описание ключевого результата урока.',
    content: 'Добавьте подробный конспект, методику или инструкцию для партнёра.',
    ...(input.type === LessonType.Video ? { checklist: ['Выполнить основной шаг урока'] } : {}),
    ...(input.type === LessonType.Script
      ? {
          scripts: [
            {
              id: `scr-${Date.now()}`,
              title: 'Базовый шаблон диалога',
              scenario: 'Первое касание с кандидатом',
              text: 'Привет, [Имя]! Увидел(а) твой пост и решил(а) написать по делу...',
            },
          ],
        }
      : {}),
    ...(input.type === LessonType.Quiz
      ? {
          quizQuestions: [
            {
              id: `q-${Date.now()}`,
              question: 'Какой главный шаг закрепляет результат этого модуля?',
              options: [
                'Практическое применение скрипта в диалоге с поддержкой наставника',
                'Пассивное ожидание входящих обращений без действий',
              ],
              correctIndex: 0,
              explanation: 'Практика с обратной связью наставника формирует уверенный навык.',
            },
          ],
        }
      : {}),
    ...(input.type === LessonType.Homework
      ? {
          homeworkPrompt: 'Опишите выполненные практические действия и приложите результаты.',
          homeworkCriteria: 'Чёткий отчёт с конкретными фактами и вопросами для разбора.',
        }
      : {}),
  };

  mod.lessons.push(lesson);
  course.updatedAt = formatDateOnly();
  saveState();
  return lesson;
}

export function updateLesson(
  courseId: string,
  moduleId: string,
  lessonId: string,
  patch: Partial<Lesson> & { moveDirection?: 'up' | 'down' },
): Course | null {
  const course = state.courses.find((c) => c.id === courseId);
  if (!course) return null;
  const mod = course.modules.find((m) => m.id === moduleId);
  if (!mod) return null;
  const idx = mod.lessons.findIndex((l) => l.id === lessonId);
  if (idx === -1) return null;

  if (patch.moveDirection === 'up' && idx > 0) {
    const [les] = mod.lessons.splice(idx, 1);
    mod.lessons.splice(idx - 1, 0, les);
  } else if (patch.moveDirection === 'down' && idx < mod.lessons.length - 1) {
    const [les] = mod.lessons.splice(idx, 1);
    mod.lessons.splice(idx + 1, 0, les);
  } else {
    const { moveDirection: _dir, ...rest } = patch;
    Object.assign(mod.lessons[idx], rest);
  }

  course.updatedAt = formatDateOnly();
  saveState();
  return course;
}

export function deleteLesson(courseId: string, moduleId: string, lessonId: string): boolean {
  const course = state.courses.find((c) => c.id === courseId);
  if (!course) return false;
  const mod = course.modules.find((m) => m.id === moduleId);
  if (!mod) return false;
  const before = mod.lessons.length;
  mod.lessons = mod.lessons.filter((l) => l.id !== lessonId);
  if (mod.lessons.length !== before) {
    course.updatedAt = formatDateOnly();
    saveState();
    return true;
  }
  return false;
}

export function addPartner(input: {
  name: string;
  email: string;
  phone?: string;
  city?: string;
  rank: MlmRank;
  sponsorName?: string;
  monthlyVolumePv?: number;
}): Partner {
  const partner: Partner = {
    id: `partner-${Date.now()}`,
    name: input.name.trim(),
    email: input.email.trim(),
    phone: input.phone?.trim() || '+7 (900) 000-00-00',
    city: input.city?.trim() || 'Москва',
    rank: input.rank || MlmRank.Newcomer,
    sponsorName: input.sponsorName?.trim() || state.mentorName,
    joinedAt: formatDateOnly(),
    monthlyVolumePv: Number(input.monthlyVolumePv) || 100,
    completedLessonIds: [],
    quizScores: {},
  };
  state.partners.unshift(partner);
  saveState();
  return partner;
}

export function updatePartner(
  partnerId: string,
  patch: Partial<Pick<Partner, 'rank' | 'monthlyVolumePv' | 'sponsorName' | 'city'>>,
): Partner | null {
  const partner = state.partners.find((p) => p.id === partnerId);
  if (!partner) return null;
  Object.assign(partner, patch);

  // Sync rank label on pending submissions if rank changed
  if (patch.rank) {
    for (const sub of state.submissions) {
      if (sub.partnerId === partnerId) {
        sub.partnerRank = patch.rank;
      }
    }
  }
  saveState();
  return partner;
}

export function completePartnerLesson(
  partnerId: string,
  lessonId: string,
  quizScore?: number,
): Partner | null {
  const partner = state.partners.find((p) => p.id === partnerId);
  if (!partner) return null;
  if (!partner.completedLessonIds.includes(lessonId)) {
    partner.completedLessonIds.push(lessonId);
  }
  if (typeof quizScore === 'number') {
    partner.quizScores[lessonId] = quizScore;
  }
  saveState();
  return partner;
}

export function createHomeworkSubmission(input: {
  partnerId: string;
  courseId: string;
  moduleId: string;
  lessonId: string;
  answerText: string;
  attachmentNote?: string;
}): HomeworkSubmission | null {
  const partner = state.partners.find((p) => p.id === input.partnerId);
  const course = state.courses.find((c) => c.id === input.courseId);
  const mod = course?.modules.find((m) => m.id === input.moduleId);
  const lesson = mod?.lessons.find((l) => l.id === input.lessonId);
  if (!partner || !course || !mod || !lesson) return null;

  // Replace existing submission for same partner+lesson if resubmitting
  const existingIdx = state.submissions.findIndex(
    (s) => s.partnerId === partner.id && s.lessonId === lesson.id,
  );

  const submission: HomeworkSubmission = {
    id: existingIdx !== -1 ? state.submissions[existingIdx].id : `sub-${Date.now()}`,
    partnerId: partner.id,
    partnerName: partner.name,
    partnerRank: partner.rank,
    courseId: course.id,
    courseTitle: course.title,
    moduleId: mod.id,
    lessonId: lesson.id,
    lessonTitle: lesson.title,
    answerText: input.answerText.trim(),
    attachmentNote: input.attachmentNote?.trim() || undefined,
    status: HomeworkStatus.Pending,
    submittedAt: formatNow(),
    mentorFeedback: undefined,
    reviewedAt: undefined,
  };

  if (existingIdx !== -1) {
    state.submissions.splice(existingIdx, 1);
  }
  state.submissions.unshift(submission);
  saveState();
  return submission;
}

export function reviewHomeworkSubmission(
  submissionId: string,
  input: { status: HomeworkStatus; mentorFeedback: string },
): HomeworkSubmission | null {
  const sub = state.submissions.find((s) => s.id === submissionId);
  if (!sub) return null;

  sub.status = input.status;
  sub.mentorFeedback = input.mentorFeedback.trim();
  sub.reviewedAt = formatNow();

  if (input.status === HomeworkStatus.Approved) {
    const partner = state.partners.find((p) => p.id === sub.partnerId);
    if (partner && !partner.completedLessonIds.includes(sub.lessonId)) {
      partner.completedLessonIds.push(sub.lessonId);
    }
  }

  saveState();
  return sub;
}
