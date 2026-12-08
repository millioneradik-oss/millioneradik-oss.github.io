import type {
  Course,
  HomeworkStatus,
  HomeworkSubmission,
  Lesson,
  LessonType,
  MlmRank,
  Module,
  Partner,
  SchoolState,
} from '../types/lms.ts';

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: {
      'Content-Type': 'application/json',
      ...(options?.headers ?? {}),
    },
    ...options,
  });

  if (!res.ok) {
    let message = `Ошибка запроса (${res.status})`;
    try {
      const body = (await res.json()) as { error?: string };
      if (body.error) message = body.error;
    } catch {
      // ignore json parse failure
    }
    throw new Error(message);
  }
  return (await res.json()) as T;
}

export const lmsApi = {
  getState: () => request<SchoolState>('/api/state'),

  setActivePartner: (partnerId: string) =>
    request<SchoolState>('/api/active-partner', {
      method: 'POST',
      body: JSON.stringify({ partnerId }),
    }),

  createCourse: (payload: {
    title: string;
    subtitle: string;
    description: string;
    category: string;
    requiredRank: MlmRank;
    coverImage?: string;
  }) =>
    request<Course>('/api/courses', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateCourse: (courseId: string, patch: Partial<Course>) =>
    request<Course>(`/api/courses/${courseId}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    }),

  deleteCourse: (courseId: string) =>
    request<{ deleted: boolean }>(`/api/courses/${courseId}`, {
      method: 'DELETE',
    }),

  addModule: (
    courseId: string,
    payload: { title: string; description?: string; minRank?: MlmRank; dripDay?: number },
  ) =>
    request<Module>(`/api/courses/${courseId}/modules`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateModule: (
    courseId: string,
    moduleId: string,
    patch: Partial<Module> & { moveDirection?: 'up' | 'down' },
  ) =>
    request<Course>(`/api/courses/${courseId}/modules/${moduleId}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    }),

  deleteModule: (courseId: string, moduleId: string) =>
    request<{ deleted: boolean }>(`/api/courses/${courseId}/modules/${moduleId}`, {
      method: 'DELETE',
    }),

  addLesson: (
    courseId: string,
    moduleId: string,
    payload: { title: string; type: LessonType },
  ) =>
    request<Lesson>(`/api/courses/${courseId}/modules/${moduleId}/lessons`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateLesson: (
    courseId: string,
    moduleId: string,
    lessonId: string,
    patch: Partial<Lesson> & { moveDirection?: 'up' | 'down' },
  ) =>
    request<Course>(`/api/courses/${courseId}/modules/${moduleId}/lessons/${lessonId}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    }),

  deleteLesson: (courseId: string, moduleId: string, lessonId: string) =>
    request<{ deleted: boolean }>(
      `/api/courses/${courseId}/modules/${moduleId}/lessons/${lessonId}`,
      { method: 'DELETE' },
    ),

  addPartner: (payload: {
    name: string;
    email: string;
    phone?: string;
    city?: string;
    rank: MlmRank;
    sponsorName?: string;
    monthlyVolumePv?: number;
  }) =>
    request<Partner>('/api/partners', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updatePartner: (partnerId: string, patch: Partial<Partner>) =>
    request<Partner>(`/api/partners/${partnerId}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    }),

  completeLesson: (partnerId: string, lessonId: string, quizScore?: number) =>
    request<Partner>(`/api/partners/${partnerId}/complete-lesson`, {
      method: 'POST',
      body: JSON.stringify({ lessonId, quizScore }),
    }),

  submitHomework: (payload: {
    partnerId: string;
    courseId: string;
    moduleId: string;
    lessonId: string;
    answerText: string;
    attachmentNote?: string;
  }) =>
    request<HomeworkSubmission>('/api/submissions', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  reviewSubmission: (
    submissionId: string,
    payload: { status: HomeworkStatus; mentorFeedback: string },
  ) =>
    request<HomeworkSubmission>(`/api/submissions/${submissionId}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
};
