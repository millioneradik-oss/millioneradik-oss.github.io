import {
  CourseStatus,
  HomeworkStatus,
  LessonType,
  MLM_RANK_ORDER,
  type Course,
  type MlmRank,
  type Partner,
} from '../types/lms.ts';

export function hasRankAccess(partnerRank: MlmRank, requiredRank: MlmRank): boolean {
  return MLM_RANK_ORDER.indexOf(partnerRank) >= MLM_RANK_ORDER.indexOf(requiredRank);
}

export function getCourseLessonIds(course: Course): string[] {
  return course.modules.flatMap((m) => m.lessons.map((l) => l.id));
}

export function getCourseTotalMinutes(course: Course): number {
  return course.modules.reduce(
    (sum, mod) => sum + mod.lessons.reduce((lSum, l) => lSum + (l.durationMinutes || 0), 0),
    0,
  );
}

export function getPartnerCourseProgress(partner: Partner, course: Course): {
  completed: number;
  total: number;
  percent: number;
} {
  const ids = getCourseLessonIds(course);
  if (ids.length === 0) return { completed: 0, total: 0, percent: 0 };
  const completed = ids.filter((id) => partner.completedLessonIds.includes(id)).length;
  const percent = Math.round((completed / ids.length) * 100);
  return { completed, total: ids.length, percent };
}

export function getLessonTypeLabel(type: LessonType): string {
  switch (type) {
    case LessonType.Video:
      return 'Видеоурок';
    case LessonType.Script:
      return 'Скрипт и гайд';
    case LessonType.Quiz:
      return 'Тест';
    case LessonType.Homework:
      return 'Задание';
  }
}

export function getCourseStatusLabel(status: CourseStatus): string {
  return status === CourseStatus.Published ? 'Опубликован' : 'Черновик';
}

export function getHomeworkStatusLabel(status: HomeworkStatus): string {
  switch (status) {
    case HomeworkStatus.Pending:
      return 'Ожидает проверки';
    case HomeworkStatus.Approved:
      return 'Принято';
    case HomeworkStatus.Revision:
      return 'На доработке';
  }
}

export function pluralizeLessons(count: number): string {
  const mod10 = count % 10;
  const mod100 = count % 100;
  if (mod10 === 1 && mod100 !== 11) return `${count} урок`;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return `${count} урока`;
  return `${count} уроков`;
}

export function pluralizeModules(count: number): string {
  const mod10 = count % 10;
  const mod100 = count % 100;
  if (mod10 === 1 && mod100 !== 11) return `${count} модуль`;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return `${count} модуля`;
  return `${count} модулей`;
}
