import {
  ArrowLeft,
  Check,
  CheckCircle2,
  ClipboardList,
  Copy,
  FileText,
  HelpCircle,
  Lock,
  Play,
  PlaySquare,
  Send,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  CourseStatus,
  HomeworkStatus,
  LessonType,
  type Course,
  type HomeworkSubmission,
  type Lesson,
  type Partner,
} from '../types/lms.ts';
import {
  getCourseTotalMinutes,
  getHomeworkStatusLabel,
  getLessonTypeLabel,
  getPartnerCourseProgress,
  hasRankAccess,
  pluralizeLessons,
  pluralizeModules,
} from '../lib/lmsUtils.ts';
import { CourseImage } from './CourseImage.tsx';

interface StudentPortalViewProps {
  courses: Course[];
  partners: Partner[];
  activePartner: Partner;
  submissions: HomeworkSubmission[];
  initialCourseId?: string;
  onSelectActivePartner: (partnerId: string) => Promise<void>;
  onCompleteLesson: (partnerId: string, lessonId: string, quizScore?: number) => Promise<void>;
  onSubmitHomework: (payload: {
    partnerId: string;
    courseId: string;
    moduleId: string;
    lessonId: string;
    answerText: string;
    attachmentNote?: string;
  }) => Promise<void>;
}

export function StudentPortalView({
  courses,
  partners,
  activePartner,
  submissions,
  initialCourseId,
  onSelectActivePartner,
  onCompleteLesson,
  onSubmitHomework,
}: StudentPortalViewProps) {
  const visibleCourses = courses.filter((c) => c.status === CourseStatus.Published);

  const [openCourseId, setOpenCourseId] = useState<string | null>(initialCourseId ?? null);
  const [activeLessonRef, setActiveLessonRef] = useState<{
    moduleId: string;
    lessonId: string;
  } | null>(null);

  const [copiedScriptId, setCopiedScriptId] = useState<string | null>(null);
  const [checkedItems, setCheckedItems] = useState<Record<string, boolean>>({});
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);

  const [hwAnswer, setHwAnswer] = useState('');
  const [hwNote, setHwNote] = useState('');
  const [hwSending, setHwSending] = useState(false);

  useEffect(() => {
    if (initialCourseId) {
      setOpenCourseId(initialCourseId);
    }
  }, [initialCourseId]);

  const activeCourse = visibleCourses.find((c) => c.id === openCourseId) ?? null;

  useEffect(() => {
    if (!activeCourse) {
      setActiveLessonRef(null);
      return;
    }
    const firstUnlockedMod = activeCourse.modules.find((m) =>
      hasRankAccess(activePartner.rank, m.minRank),
    );
    const firstLesson = firstUnlockedMod?.lessons[0];
    if (firstUnlockedMod && firstLesson) {
      setActiveLessonRef({ moduleId: firstUnlockedMod.id, lessonId: firstLesson.id });
    } else {
      setActiveLessonRef(null);
    }
    setQuizAnswers({});
    setQuizSubmitted(false);
    setHwAnswer('');
    setHwNote('');
  }, [activeCourse?.id, activePartner.id]);

  let currentModule = activeCourse?.modules.find((m) => m.id === activeLessonRef?.moduleId);
  let currentLesson: Lesson | undefined = currentModule?.lessons.find(
    (l) => l.id === activeLessonRef?.lessonId,
  );

  const currentSubmission = currentLesson
    ? submissions.find(
        (s) => s.partnerId === activePartner.id && s.lessonId === currentLesson?.id,
      )
    : undefined;

  useEffect(() => {
    setQuizAnswers({});
    setQuizSubmitted(false);
    if (currentSubmission) {
      setHwAnswer(currentSubmission.answerText);
      setHwNote(currentSubmission.attachmentNote ?? '');
    } else {
      setHwAnswer('');
      setHwNote('');
    }
  }, [currentLesson?.id]);

  function copyScript(id: string, text: string) {
    navigator.clipboard.writeText(text).catch(() => {});
    setCopiedScriptId(id);
    setTimeout(() => setCopiedScriptId(null), 1800);
  }

  async function handleQuizFinish() {
    if (!currentLesson || !currentLesson.quizQuestions?.length) return;
    const total = currentLesson.quizQuestions.length;
    const correct = currentLesson.quizQuestions.filter(
      (q) => quizAnswers[q.id] === q.correctIndex,
    ).length;
    const score = Math.round((correct / total) * 100);
    setQuizSubmitted(true);
    await onCompleteLesson(activePartner.id, currentLesson.id, score);
  }

  async function handleHomeworkSend(e: React.FormEvent) {
    e.preventDefault();
    if (!activeCourse || !currentModule || !currentLesson || !hwAnswer.trim()) return;
    setHwSending(true);
    try {
      await onSubmitHomework({
        partnerId: activePartner.id,
        courseId: activeCourse.id,
        moduleId: currentModule.id,
        lessonId: currentLesson.id,
        answerText: hwAnswer.trim(),
        attachmentNote: hwNote.trim(),
      });
    } finally {
      setHwSending(false);
    }
  }

  function renderLessonTypeIcon(type: LessonType) {
    switch (type) {
      case LessonType.Video:
        return <PlaySquare className="w-4 h-4 text-slate-400 shrink-0" />;
      case LessonType.Script:
        return <FileText className="w-4 h-4 text-slate-400 shrink-0" />;
      case LessonType.Quiz:
        return <HelpCircle className="w-4 h-4 text-slate-400 shrink-0" />;
      case LessonType.Homework:
        return <ClipboardList className="w-4 h-4 text-slate-400 shrink-0" />;
    }
  }

  return (
    <div className="space-y-6">
      {/* Partner Context Switcher */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="text-xs text-slate-500">
            Личный кабинет партнёра · Квалификация:{' '}
            <strong className="font-semibold text-blue-700">{activePartner.rank}</strong>
          </div>
          <div className="text-sm font-semibold text-slate-900 mt-0.5">
            {activePartner.name} · Объём {activePartner.monthlyVolumePv.toLocaleString('ru-RU')} PV
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <label htmlFor="portal-partner-switch" className="text-xs text-slate-500 whitespace-nowrap">
            Тестировать от имени:
          </label>
          <select
            id="portal-partner-switch"
            value={activePartner.id}
            onChange={(e) => onSelectActivePartner(e.target.value)}
            className="px-3 py-1.5 text-xs font-medium bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:border-blue-600"
          >
            {partners.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} ({p.rank})
              </option>
            ))}
          </select>
        </div>
      </div>

      {!activeCourse ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {visibleCourses.map((course) => {
            const unlocked = hasRankAccess(activePartner.rank, course.requiredRank);
            const progress = getPartnerCourseProgress(activePartner, course);
            const totalMin = getCourseTotalMinutes(course);

            return (
              <article
                key={course.id}
                className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col justify-between"
              >
                <div>
                  <div className="aspect-video w-full overflow-hidden bg-slate-100 relative border-b border-slate-100">
                    <CourseImage
                      src={course.coverImage}
                      alt={course.title}
                      titleFallback={course.title}
                      className={`w-full h-full object-cover ${unlocked ? '' : 'grayscale opacity-70'}`}
                    />
                  </div>
                  <div className="p-5">
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-500 mb-2">
                      <span>
                        {course.category} · Ранг от: {course.requiredRank}
                      </span>
                      <span className="tabular-nums">{totalMin} мин</span>
                    </div>
                    <h3 className="text-base font-semibold text-slate-900 leading-snug">
                      {course.title}
                    </h3>
                    <p className="text-sm text-slate-600 mt-1.5 line-clamp-2">{course.subtitle}</p>
                  </div>
                </div>

                <div className="px-5 py-4 bg-slate-50/70 border-t border-slate-100 space-y-3">
                  {unlocked ? (
                    <>
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-slate-600 tabular-nums">
                          Пройдено {progress.completed} из {progress.total}
                        </span>
                        <span className="font-semibold text-slate-900 tabular-nums">
                          {progress.percent}%
                        </span>
                      </div>
                      <div className="h-1.5 bg-slate-200 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-blue-700 rounded-full transition-all"
                          style={{ width: `${progress.percent}%` }}
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => setOpenCourseId(course.id)}
                        className="w-full py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors"
                      >
                        {progress.percent > 0 ? 'Продолжить обучение' : 'Начать программу'}
                      </button>
                    </>
                  ) : (
                    <div className="flex items-center justify-between gap-3 py-1">
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600">
                        <Lock className="w-3.5 h-3.5 text-slate-400" />
                        Откроется на ранге «{course.requiredRank}»
                      </span>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setOpenCourseId(null)}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900"
            >
              <ArrowLeft className="w-4 h-4" />
              Ко всем программам
            </button>

            <div className="text-xs text-slate-500 tabular-nums">
              {pluralizeModules(activeCourse.modules.length)} · Прогресс:{' '}
              <strong className="text-slate-900">
                {getPartnerCourseProgress(activePartner, activeCourse).percent}%
              </strong>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Lesson Stage */}
            <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl overflow-hidden">
              {!currentLesson ? (
                <div className="p-10 text-center text-sm text-slate-500">
                  В этом курсе пока нет доступных уроков для вашего ранга.
                </div>
              ) : (
                <div>
                  <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-xs text-slate-500">
                        {currentModule?.title} · {getLessonTypeLabel(currentLesson.type)} ·{' '}
                        <span className="tabular-nums">{currentLesson.durationMinutes} мин</span>
                      </div>
                      <h2 className="text-lg font-display font-semibold text-slate-900 mt-0.5">
                        {currentLesson.title}
                      </h2>
                    </div>

                    {activePartner.completedLessonIds.includes(currentLesson.id) ? (
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 shrink-0">
                        <CheckCircle2 className="w-4 h-4" />
                        Урок пройден
                      </span>
                    ) : (
                      currentLesson.type !== LessonType.Quiz &&
                      currentLesson.type !== LessonType.Homework && (
                        <button
                          type="button"
                          onClick={() =>
                            onCompleteLesson(activePartner.id, currentLesson!.id)
                          }
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
                        >
                          <Check className="w-3.5 h-3.5" />
                          Отметить пройденным
                        </button>
                      )
                    )}
                  </div>

                  <div className="p-6 space-y-6">
                    {currentLesson.type === LessonType.Video && (
                      <div className="aspect-video w-full rounded-xl overflow-hidden bg-slate-900 relative flex flex-col justify-between p-6 text-white">
                        <CourseImage
                          src={activeCourse.coverImage}
                          alt={currentLesson.title}
                          titleFallback={currentLesson.title}
                          className="absolute inset-0 w-full h-full object-cover opacity-35"
                        />
                        <div className="relative z-10 flex items-center justify-between text-xs text-slate-200">
                          <span>{activeCourse.authorName}</span>
                          <span className="font-mono tabular-nums">
                            {currentLesson.durationMinutes}:00
                          </span>
                        </div>
                        <div className="relative z-10 flex flex-col items-center text-center my-auto">
                          <button
                            type="button"
                            onClick={() =>
                              onCompleteLesson(activePartner.id, currentLesson!.id)
                            }
                            className="w-14 h-14 rounded-full bg-white text-slate-900 flex items-center justify-center shadow-lg hover:scale-105 transition-transform"
                            aria-label="Запустить урок"
                          >
                            <Play className="w-6 h-6 ml-0.5" fill="currentColor" />
                          </button>
                          <p className="text-sm font-medium mt-3 max-w-md text-balance">
                            {currentLesson.summary}
                          </p>
                        </div>
                        <div className="relative z-10 h-1 bg-white/25 rounded-full overflow-hidden">
                          <div className="w-1/3 h-full bg-blue-400 rounded-full" />
                        </div>
                      </div>
                    )}

                    <div className="space-y-2">
                      <h3 className="text-sm font-semibold text-slate-900">Материалы урока</h3>
                      <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                        {currentLesson.content}
                      </p>
                    </div>

                    {currentLesson.checklist && currentLesson.checklist.length > 0 && (
                      <div className="pt-4 border-t border-slate-100 space-y-2.5">
                        <h3 className="text-sm font-semibold text-slate-900">Чек-лист шагов</h3>
                        <div className="space-y-2">
                          {currentLesson.checklist.map((item, idx) => {
                            const key = `${currentLesson!.id}-${idx}`;
                            return (
                              <label
                                key={key}
                                className="flex items-start gap-2.5 text-sm text-slate-700 cursor-pointer"
                              >
                                <input
                                  type="checkbox"
                                  checked={Boolean(checkedItems[key])}
                                  onChange={(e) =>
                                    setCheckedItems({
                                      ...checkedItems,
                                      [key]: e.target.checked,
                                    })
                                  }
                                  className="mt-1 rounded border-slate-300 text-blue-700 focus:ring-blue-600"
                                />
                                <span
                                  className={
                                    checkedItems[key] ? 'line-through text-slate-400' : ''
                                  }
                                >
                                  {item}
                                </span>
                              </label>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {currentLesson.type === LessonType.Script &&
                      currentLesson.scripts &&
                      currentLesson.scripts.length > 0 && (
                        <div className="pt-4 border-t border-slate-100 space-y-4">
                          <h3 className="text-sm font-semibold text-slate-900">
                            Скрипты для копирования
                          </h3>
                          {currentLesson.scripts.map((scr) => (
                            <div
                              key={scr.id}
                              className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2"
                            >
                              <div className="flex items-start justify-between gap-3">
                                <div>
                                  <div className="text-sm font-semibold text-slate-900">
                                    {scr.title}
                                  </div>
                                  <div className="text-xs text-slate-500">{scr.scenario}</div>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => copyScript(scr.id, scr.text)}
                                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-100 rounded-md shrink-0"
                                >
                                  {copiedScriptId === scr.id ? (
                                    <>
                                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                                      Скопировано
                                    </>
                                  ) : (
                                    <>
                                      <Copy className="w-3.5 h-3.5" />
                                      Копировать
                                    </>
                                  )}
                                </button>
                              </div>
                              <p className="text-sm text-slate-800 leading-relaxed bg-white p-3 rounded-lg border border-slate-200/80">
                                {scr.text}
                              </p>
                            </div>
                          ))}
                        </div>
                      )}

                    {currentLesson.type === LessonType.Quiz &&
                      currentLesson.quizQuestions &&
                      currentLesson.quizQuestions.length > 0 && (
                        <div className="pt-4 border-t border-slate-100 space-y-5">
                          <div className="flex items-center justify-between">
                            <h3 className="text-sm font-semibold text-slate-900">
                              Контрольный тест
                            </h3>
                            {typeof activePartner.quizScores[currentLesson.id] === 'number' && (
                              <span className="text-xs font-medium text-emerald-700 tabular-nums">
                                Лучший результат: {activePartner.quizScores[currentLesson.id]}%
                              </span>
                            )}
                          </div>

                          {currentLesson.quizQuestions.map((q, qIdx) => (
                            <div
                              key={q.id}
                              className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3"
                            >
                              <div className="text-sm font-semibold text-slate-900">
                                {qIdx + 1}. {q.question}
                              </div>
                              <div className="space-y-2">
                                {q.options.map((opt, oIdx) => {
                                  const selected = quizAnswers[q.id] === oIdx;
                                  const isCorrect = q.correctIndex === oIdx;
                                  let stateClass =
                                    'bg-white border-slate-200 text-slate-800 hover:border-slate-300';
                                  if (quizSubmitted) {
                                    if (isCorrect) {
                                      stateClass =
                                        'bg-emerald-50 border-emerald-300 text-emerald-900';
                                    } else if (selected && !isCorrect) {
                                      stateClass = 'bg-red-50 border-red-300 text-red-900';
                                    }
                                  } else if (selected) {
                                    stateClass = 'bg-blue-50 border-blue-500 text-blue-900';
                                  }

                                  return (
                                    <button
                                      key={oIdx}
                                      type="button"
                                      disabled={quizSubmitted}
                                      onClick={() =>
                                        setQuizAnswers({ ...quizAnswers, [q.id]: oIdx })
                                      }
                                      className={`w-full text-left px-3.5 py-2.5 text-sm border rounded-lg transition-colors ${stateClass}`}
                                    >
                                      {opt}
                                    </button>
                                  );
                                })}
                              </div>
                              {quizSubmitted && (
                                <p className="text-xs text-slate-600 pt-1">{q.explanation}</p>
                              )}
                            </div>
                          ))}

                          {!quizSubmitted && (
                            <button
                              type="button"
                              onClick={handleQuizFinish}
                              className="px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors"
                            >
                              Проверить ответы
                            </button>
                          )}
                        </div>
                      )}

                    {currentLesson.type === LessonType.Homework && (
                      <div className="pt-4 border-t border-slate-100 space-y-4">
                        <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-1.5">
                          <div className="text-xs font-semibold text-slate-900">
                            Практическое задание
                          </div>
                          <p className="text-sm text-slate-700">
                            {currentLesson.homeworkPrompt}
                          </p>
                          {currentLesson.homeworkCriteria && (
                            <p className="text-xs text-slate-500 pt-1">
                              Критерий приёмки: {currentLesson.homeworkCriteria}
                            </p>
                          )}
                        </div>

                        {currentSubmission && (
                          <div className="p-4 border border-slate-200 rounded-xl space-y-1.5">
                            <div className="flex items-center justify-between text-xs">
                              <span className="font-semibold text-slate-900">
                                Статус: {getHomeworkStatusLabel(currentSubmission.status)}
                              </span>
                              <span className="font-mono text-slate-400 tabular-nums">
                                {currentSubmission.submittedAt}
                              </span>
                            </div>
                            {currentSubmission.mentorFeedback && (
                              <p className="text-sm text-slate-700 pt-1">
                                Комментарий куратора: {currentSubmission.mentorFeedback}
                              </p>
                            )}
                          </div>
                        )}

                        <form onSubmit={handleHomeworkSend} className="space-y-3">
                          <textarea
                            rows={4}
                            required
                            value={hwAnswer}
                            onChange={(e) => setHwAnswer(e.target.value)}
                            placeholder="Опишите выполненные диалоги, инсайты или приложите отчёт для куратора..."
                            className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                          />
                          <input
                            type="text"
                            value={hwNote}
                            onChange={(e) => setHwNote(e.target.value)}
                            placeholder="Дополнительная ссылка или пометка (необязательно)"
                            className="w-full px-3.5 py-2 text-xs border border-slate-200 rounded-lg"
                          />
                          <button
                            type="submit"
                            disabled={hwSending}
                            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors"
                          >
                            <Send className="w-3.5 h-3.5" />
                            {currentSubmission ? 'Отправить повторно' : 'Отправить на проверку'}
                          </button>
                        </form>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Syllabus Drawer */}
            <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-4 py-3.5 border-b border-slate-200">
                <h3 className="text-sm font-semibold text-slate-900 truncate">
                  {activeCourse.title}
                </h3>
                <div className="text-xs text-slate-500 mt-0.5 tabular-nums">
                  {pluralizeLessons(getPartnerCourseProgress(activePartner, activeCourse).total)}
                </div>
              </div>

              <div className="divide-y divide-slate-200">
                {activeCourse.modules.map((mod) => {
                  const modUnlocked = hasRankAccess(activePartner.rank, mod.minRank);
                  return (
                    <div key={mod.id} className="p-4 space-y-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="text-xs font-semibold text-slate-900 leading-snug">
                          {mod.title}
                        </div>
                        {!modUnlocked && (
                          <Lock className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                        )}
                      </div>

                      {!modUnlocked ? (
                        <div className="text-xs text-slate-500">
                          Требуется ранг «{mod.minRank}»
                        </div>
                      ) : (
                        <div className="space-y-1">
                          {mod.lessons.map((lesson) => {
                            const isCurrent = lesson.id === currentLesson?.id;
                            const isDone = activePartner.completedLessonIds.includes(lesson.id);
                            return (
                              <button
                                key={lesson.id}
                                type="button"
                                onClick={() =>
                                  setActiveLessonRef({ moduleId: mod.id, lessonId: lesson.id })
                                }
                                className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-left transition-colors ${
                                  isCurrent
                                    ? 'bg-blue-50 text-blue-900'
                                    : 'hover:bg-slate-50 text-slate-700'
                                }`}
                              >
                                <span className="flex items-center gap-2 min-w-0">
                                  {isDone ? (
                                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                                  ) : (
                                    renderLessonTypeIcon(lesson.type)
                                  )}
                                  <span className="text-xs font-medium truncate">
                                    {lesson.title}
                                  </span>
                                </span>
                                <span className="text-[11px] text-slate-400 tabular-nums shrink-0">
                                  {lesson.durationMinutes}м
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
