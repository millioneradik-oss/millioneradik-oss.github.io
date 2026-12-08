import {
  ArrowDown,
  ArrowUp,
  Check,
  ClipboardList,
  Eye,
  FileText,
  HelpCircle,
  PlaySquare,
  Plus,
  Save,
  Trash2,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  CourseStatus,
  LessonType,
  MLM_RANK_ORDER,
  MlmRank,
  type Course,
  type Lesson,
  type Module,
  type QuizQuestion,
  type ScriptTemplate,
} from '../types/lms.ts';
import { getLessonTypeLabel } from '../lib/lmsUtils.ts';

interface CourseBuilderViewProps {
  courses: Course[];
  selectedCourseId: string;
  onSelectCourse: (courseId: string) => void;
  onUpdateCourse: (courseId: string, patch: Partial<Course>) => Promise<void>;
  onAddModule: (
    courseId: string,
    payload: { title: string; description?: string; minRank?: MlmRank; dripDay?: number },
  ) => Promise<Module | null>;
  onUpdateModule: (
    courseId: string,
    moduleId: string,
    patch: Partial<Module> & { moveDirection?: 'up' | 'down' },
  ) => Promise<void>;
  onDeleteModule: (courseId: string, moduleId: string) => Promise<void>;
  onAddLesson: (
    courseId: string,
    moduleId: string,
    payload: { title: string; type: LessonType },
  ) => Promise<Lesson | null>;
  onUpdateLesson: (
    courseId: string,
    moduleId: string,
    lessonId: string,
    patch: Partial<Lesson> & { moveDirection?: 'up' | 'down' },
  ) => Promise<void>;
  onDeleteLesson: (courseId: string, moduleId: string, lessonId: string) => Promise<void>;
  onPreviewCourse: (courseId: string) => void;
}

export function CourseBuilderView({
  courses,
  selectedCourseId,
  onSelectCourse,
  onUpdateCourse,
  onAddModule,
  onUpdateModule,
  onDeleteModule,
  onAddLesson,
  onUpdateLesson,
  onDeleteLesson,
  onPreviewCourse,
}: CourseBuilderViewProps) {
  const course = courses.find((c) => c.id === selectedCourseId) ?? courses[0];

  const [activeModuleId, setActiveModuleId] = useState<string>('');
  const [activeLessonId, setActiveLessonId] = useState<string>('');
  const [editTab, setEditTab] = useState<'lesson' | 'course'>('lesson');

  const [newModuleTitle, setNewModuleTitle] = useState('');
  const [newLessonTitle, setNewLessonTitle] = useState('');
  const [newLessonType, setNewLessonType] = useState<LessonType>(LessonType.Video);
  const [addingModuleTo, setAddingModuleTo] = useState<string | null>(null);

  // Course settings draft
  const [courseTitle, setCourseTitle] = useState('');
  const [courseSubtitle, setCourseSubtitle] = useState('');
  const [courseDesc, setCourseDesc] = useState('');
  const [courseRank, setCourseRank] = useState<MlmRank>(MlmRank.Newcomer);
  const [courseCategory, setCourseCategory] = useState('');

  // Lesson draft
  const [lessonDraft, setLessonDraft] = useState<Lesson | null>(null);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState('');

  useEffect(() => {
    if (!course) return;
    setCourseTitle(course.title);
    setCourseSubtitle(course.subtitle);
    setCourseDesc(course.description);
    setCourseRank(course.requiredRank);
    setCourseCategory(course.category);

    const modExists = course.modules.find((m) => m.id === activeModuleId);
    const targetMod = modExists ?? course.modules[0];
    if (targetMod) {
      setActiveModuleId(targetMod.id);
      const lesExists = targetMod.lessons.find((l) => l.id === activeLessonId);
      const targetLes = lesExists ?? targetMod.lessons[0];
      if (targetLes) {
        setActiveLessonId(targetLes.id);
        setLessonDraft(structuredClone(targetLes));
      } else {
        setActiveLessonId('');
        setLessonDraft(null);
      }
    } else {
      setActiveModuleId('');
      setActiveLessonId('');
      setLessonDraft(null);
    }
  }, [course?.id, courses]);

  if (!course) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-500">
        Сначала создайте курс в разделе «Курсы и программы».
      </div>
    );
  }

  const activeModule = course.modules.find((m) => m.id === activeModuleId);

  function selectLesson(modId: string, lesson: Lesson) {
    setActiveModuleId(modId);
    setActiveLessonId(lesson.id);
    setLessonDraft(structuredClone(lesson));
    setEditTab('lesson');
    setSavedNotice('');
  }

  function showSavedToast(msg: string) {
    setSavedNotice(msg);
    setTimeout(() => setSavedNotice(''), 2500);
  }

  async function handleCreateModule(e: React.FormEvent) {
    e.preventDefault();
    if (!newModuleTitle.trim() || !course) return;
    const mod = await onAddModule(course.id, {
      title: newModuleTitle.trim(),
      minRank: course.requiredRank,
      dripDay: 0,
    });
    setNewModuleTitle('');
    if (mod) {
      setActiveModuleId(mod.id);
    }
  }

  async function handleCreateLesson(modId: string) {
    if (!newLessonTitle.trim() || !course) return;
    const created = await onAddLesson(course.id, modId, {
      title: newLessonTitle.trim(),
      type: newLessonType,
    });
    setNewLessonTitle('');
    setAddingModuleTo(null);
    if (created) {
      selectLesson(modId, created);
    }
  }

  async function handleSaveLesson() {
    if (!course || !activeModuleId || !lessonDraft) return;
    setSaving(true);
    try {
      await onUpdateLesson(course.id, activeModuleId, lessonDraft.id, lessonDraft);
      showSavedToast('Урок сохранён');
    } finally {
      setSaving(false);
    }
  }

  async function handleSaveCourseSettings(e: React.FormEvent) {
    e.preventDefault();
    if (!course) return;
    setSaving(true);
    try {
      await onUpdateCourse(course.id, {
        title: courseTitle.trim() || course.title,
        subtitle: courseSubtitle.trim(),
        description: courseDesc.trim(),
        requiredRank: courseRank,
        category: courseCategory.trim() || course.category,
      });
      showSavedToast('Настройки курса обновлены');
    } finally {
      setSaving(false);
    }
  }

  function updateChecklistItem(idx: number, val: string) {
    if (!lessonDraft) return;
    const next = [...(lessonDraft.checklist ?? [])];
    next[idx] = val;
    setLessonDraft({ ...lessonDraft, checklist: next });
  }

  function addChecklistItem() {
    if (!lessonDraft) return;
    setLessonDraft({
      ...lessonDraft,
      checklist: [...(lessonDraft.checklist ?? []), 'Новый пункт чек-листа'],
    });
  }

  function removeChecklistItem(idx: number) {
    if (!lessonDraft) return;
    const next = (lessonDraft.checklist ?? []).filter((_, i) => i !== idx);
    setLessonDraft({ ...lessonDraft, checklist: next });
  }

  function addScript() {
    if (!lessonDraft) return;
    const item: ScriptTemplate = {
      id: `scr-${Date.now()}`,
      title: 'Новый шаблон сообщения',
      scenario: 'Сценарий применения',
      text: 'Привет, [Имя]! ...',
    };
    setLessonDraft({
      ...lessonDraft,
      scripts: [...(lessonDraft.scripts ?? []), item],
    });
  }

  function updateScript(idx: number, patch: Partial<ScriptTemplate>) {
    if (!lessonDraft) return;
    const next = [...(lessonDraft.scripts ?? [])];
    next[idx] = { ...next[idx], ...patch };
    setLessonDraft({ ...lessonDraft, scripts: next });
  }

  function removeScript(idx: number) {
    if (!lessonDraft) return;
    setLessonDraft({
      ...lessonDraft,
      scripts: (lessonDraft.scripts ?? []).filter((_, i) => i !== idx),
    });
  }

  function addQuizQuestion() {
    if (!lessonDraft) return;
    const q: QuizQuestion = {
      id: `q-${Date.now()}`,
      question: 'Новый вопрос теста',
      options: ['Вариант ответа 1', 'Вариант ответа 2'],
      correctIndex: 0,
      explanation: 'Пояснение правильного ответа для партнёра.',
    };
    setLessonDraft({
      ...lessonDraft,
      quizQuestions: [...(lessonDraft.quizQuestions ?? []), q],
    });
  }

  function updateQuizQuestion(idx: number, patch: Partial<QuizQuestion>) {
    if (!lessonDraft) return;
    const next = [...(lessonDraft.quizQuestions ?? [])];
    next[idx] = { ...next[idx], ...patch };
    setLessonDraft({ ...lessonDraft, quizQuestions: next });
  }

  function removeQuizQuestion(idx: number) {
    if (!lessonDraft) return;
    setLessonDraft({
      ...lessonDraft,
      quizQuestions: (lessonDraft.quizQuestions ?? []).filter((_, i) => i !== idx),
    });
  }

  function renderLessonIcon(type: LessonType) {
    switch (type) {
      case LessonType.Video:
        return <PlaySquare className="w-3.5 h-3.5 text-slate-400 shrink-0" />;
      case LessonType.Script:
        return <FileText className="w-3.5 h-3.5 text-slate-400 shrink-0" />;
      case LessonType.Quiz:
        return <HelpCircle className="w-3.5 h-3.5 text-slate-400 shrink-0" />;
      case LessonType.Homework:
        return <ClipboardList className="w-3.5 h-3.5 text-slate-400 shrink-0" />;
    }
  }

  return (
    <div className="space-y-5">
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 min-w-0">
          <label htmlFor="builder-course-select" className="text-xs font-medium text-slate-500 shrink-0">
            Программа:
          </label>
          <select
            id="builder-course-select"
            value={course.id}
            onChange={(e) => onSelectCourse(e.target.value)}
            className="px-3 py-1.5 text-sm font-medium text-slate-900 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 max-w-md truncate"
          >
            {courses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title}
              </option>
            ))}
          </select>
          <span className="text-xs text-slate-500 whitespace-nowrap">
            Ранг доступа: <strong className="font-medium text-slate-800">{course.requiredRank}</strong>
          </span>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            <button
              type="button"
              onClick={() => setEditTab('lesson')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                editTab === 'lesson'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Программа и уроки
            </button>
            <button
              type="button"
              onClick={() => setEditTab('course')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                editTab === 'course'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Настройки курса
            </button>
          </div>

          <button
            type="button"
            onClick={() =>
              onUpdateCourse(course.id, {
                status:
                  course.status === CourseStatus.Published
                    ? CourseStatus.Draft
                    : CourseStatus.Published,
              })
            }
            className={`px-3 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
              course.status === CourseStatus.Published
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                : 'border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100'
            }`}
          >
            {course.status === CourseStatus.Published ? 'Опубликован' : 'Черновик · Опубликовать'}
          </button>

          <button
            type="button"
            onClick={() => onPreviewCourse(course.id)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap"
          >
            <Eye className="w-3.5 h-3.5" />
            Предпросмотр
          </button>
        </div>
      </div>

      {editTab === 'course' ? (
        <form
          onSubmit={handleSaveCourseSettings}
          className="bg-white border border-slate-200 rounded-xl p-6 max-w-3xl space-y-5"
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Основные параметры курса</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Эти данные отображаются в каталоге курсов и на стартовом экране партнёра.
              </p>
            </div>
            {savedNotice && (
              <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                <Check className="w-3.5 h-3.5" />
                {savedNotice}
              </span>
            )}
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">Название курса</label>
              <input
                type="text"
                value={courseTitle}
                onChange={(e) => setCourseTitle(e.target.value)}
                className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">Подзаголовок</label>
              <input
                type="text"
                value={courseSubtitle}
                onChange={(e) => setCourseSubtitle(e.target.value)}
                className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">Категория</label>
                <input
                  type="text"
                  value={courseCategory}
                  onChange={(e) => setCourseCategory(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Минимальная квалификация (ранг)
                </label>
                <select
                  value={courseRank}
                  onChange={(e) => setCourseRank(e.target.value as MlmRank)}
                  className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                >
                  {MLM_RANK_ORDER.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">Описание курса</label>
              <textarea
                rows={4}
                value={courseDesc}
                onChange={(e) => setCourseDesc(e.target.value)}
                className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
              />
            </div>
          </div>

          <div className="pt-2 flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors"
            >
              <Save className="w-4 h-4" />
              {saving ? 'Сохранение...' : 'Сохранить настройки'}
            </button>
          </div>
        </form>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left pane: Curriculum Tree */}
          <div className="lg:col-span-5 xl:col-span-4 space-y-4">
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-4 py-3.5 border-b border-slate-200 flex items-center justify-between">
                <h2 className="text-sm font-semibold text-slate-900">Структура программы</h2>
                <span className="text-xs text-slate-500 tabular-nums">
                  {course.modules.length} мод.
                </span>
              </div>

              <div className="divide-y divide-slate-200">
                {course.modules.map((mod, mIdx) => (
                  <div key={mod.id} className="p-4 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-slate-900 leading-snug">
                          {mod.title}
                        </div>
                        <div className="flex items-center gap-2 mt-1 text-xs text-slate-500">
                          <span>Ранг: {mod.minRank}</span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">
                            {mod.dripDay > 0 ? `День ${mod.dripDay}` : 'Сразу'}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-0.5 shrink-0">
                        <button
                          type="button"
                          disabled={mIdx === 0}
                          onClick={() =>
                            onUpdateModule(course.id, mod.id, { moveDirection: 'up' })
                          }
                          className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-30 rounded"
                          title="Поднять модуль"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={mIdx === course.modules.length - 1}
                          onClick={() =>
                            onUpdateModule(course.id, mod.id, { moveDirection: 'down' })
                          }
                          className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-30 rounded"
                          title="Опустить модуль"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteModule(course.id, mod.id)}
                          className="p-1 text-slate-400 hover:text-red-600 rounded"
                          title="Удалить модуль"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <select
                        value={mod.minRank}
                        onChange={(e) =>
                          onUpdateModule(course.id, mod.id, {
                            minRank: e.target.value as MlmRank,
                          })
                        }
                        aria-label="Доступ модуля по рангу"
                        className="px-2.5 py-1 text-xs bg-slate-50 border border-slate-200 rounded-md text-slate-700"
                      >
                        {MLM_RANK_ORDER.map((r) => (
                          <option key={r} value={r}>
                            От: {r}
                          </option>
                        ))}
                      </select>

                      <select
                        value={mod.dripDay}
                        onChange={(e) =>
                          onUpdateModule(course.id, mod.id, {
                            dripDay: Number(e.target.value),
                          })
                        }
                        aria-label="Отложенное открытие"
                        className="px-2.5 py-1 text-xs bg-slate-50 border border-slate-200 rounded-md text-slate-700"
                      >
                        <option value={0}>Открыт сразу</option>
                        <option value={1}>На 1-й день</option>
                        <option value={2}>На 2-й день</option>
                        <option value={3}>На 3-й день</option>
                        <option value={7}>На 7-й день</option>
                      </select>
                    </div>

                    <div className="space-y-1">
                      {mod.lessons.map((lesson, lIdx) => {
                        const isSelected = lesson.id === activeLessonId;
                        return (
                          <div
                            key={lesson.id}
                            className={`group flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg transition-colors ${
                              isSelected
                                ? 'bg-blue-50 text-blue-900'
                                : 'hover:bg-slate-50 text-slate-700'
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() => selectLesson(mod.id, lesson)}
                              className="flex items-center gap-2 min-w-0 flex-1 text-left"
                            >
                              {renderLessonIcon(lesson.type)}
                              <div className="min-w-0">
                                <div className="text-xs font-medium truncate">
                                  {lIdx + 1}. {lesson.title}
                                </div>
                                <div className="text-[11px] text-slate-500 tabular-nums">
                                  {getLessonTypeLabel(lesson.type)} · {lesson.durationMinutes} мин
                                </div>
                              </div>
                            </button>

                            <button
                              type="button"
                              onClick={() => onDeleteLesson(course.id, mod.id, lesson.id)}
                              className="opacity-0 group-hover:opacity-100 p-1 text-slate-400 hover:text-red-600 rounded transition-opacity"
                              title="Удалить урок"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        );
                      })}
                    </div>

                    {addingModuleTo === mod.id ? (
                      <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-lg space-y-2">
                        <input
                          type="text"
                          value={newLessonTitle}
                          onChange={(e) => setNewLessonTitle(e.target.value)}
                          placeholder="Название нового урока..."
                          className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-md focus:outline-none focus:border-blue-600"
                        />
                        <div className="flex items-center gap-2">
                          <select
                            value={newLessonType}
                            onChange={(e) => setNewLessonType(e.target.value as LessonType)}
                            className="flex-1 px-2 py-1.5 text-xs bg-white border border-slate-200 rounded-md"
                          >
                            <option value={LessonType.Video}>Видеоурок</option>
                            <option value={LessonType.Script}>Скрипт и гайд</option>
                            <option value={LessonType.Quiz}>Тест</option>
                            <option value={LessonType.Homework}>Домашнее задание</option>
                          </select>
                          <button
                            type="button"
                            onClick={() => handleCreateLesson(mod.id)}
                            className="px-3 py-1.5 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-md"
                          >
                            Добавить
                          </button>
                          <button
                            type="button"
                            onClick={() => setAddingModuleTo(null)}
                            className="px-2 py-1.5 text-xs text-slate-500 hover:text-slate-800"
                          >
                            Отмена
                          </button>
                        </div>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setAddingModuleTo(mod.id);
                          setNewLessonTitle('');
                        }}
                        className="w-full flex items-center justify-center gap-1.5 py-1.5 text-xs font-medium text-blue-700 hover:bg-blue-50 rounded-lg transition-colors"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        Добавить урок
                      </button>
                    )}
                  </div>
                ))}
              </div>

              <form
                onSubmit={handleCreateModule}
                className="p-4 bg-slate-50 border-t border-slate-200 flex items-center gap-2"
              >
                <input
                  type="text"
                  value={newModuleTitle}
                  onChange={(e) => setNewModuleTitle(e.target.value)}
                  placeholder="Название нового модуля..."
                  className="flex-1 px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600"
                />
                <button
                  type="submit"
                  className="px-3 py-1.5 text-xs font-medium text-slate-900 bg-white border border-slate-200 hover:bg-slate-100 rounded-lg whitespace-nowrap shrink-0"
                >
                  + Модуль
                </button>
              </form>
            </div>
          </div>

          {/* Right pane: Lesson Editor */}
          <div className="lg:col-span-7 xl:col-span-8">
            {!lessonDraft ? (
              <div className="bg-white border border-slate-200 rounded-xl p-12 text-center">
                <h3 className="text-sm font-semibold text-slate-900">Выберите урок для редактирования</h3>
                <p className="text-xs text-slate-500 mt-1">
                  Нажмите на любой урок слева или добавьте новый в один из модулей.
                </p>
              </div>
            ) : (
              <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-xs text-slate-500 truncate">
                      {activeModule?.title}
                    </div>
                    <h2 className="text-base font-semibold text-slate-900 truncate mt-0.5">
                      {lessonDraft.title}
                    </h2>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    {savedNotice && (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                        <Check className="w-3.5 h-3.5" />
                        {savedNotice}
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={handleSaveLesson}
                      disabled={saving}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap"
                    >
                      <Save className="w-3.5 h-3.5" />
                      {saving ? 'Сохранение...' : 'Сохранить урок'}
                    </button>
                  </div>
                </div>

                <div className="p-6 space-y-5">
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
                    <div className="sm:col-span-6">
                      <label className="block text-xs font-medium text-slate-700 mb-1.5">
                        Заголовок урока
                      </label>
                      <input
                        type="text"
                        value={lessonDraft.title}
                        onChange={(e) =>
                          setLessonDraft({ ...lessonDraft, title: e.target.value })
                        }
                        className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                      />
                    </div>

                    <div className="sm:col-span-4">
                      <label className="block text-xs font-medium text-slate-700 mb-1.5">
                        Формат урока
                      </label>
                      <select
                        value={lessonDraft.type}
                        onChange={(e) =>
                          setLessonDraft({
                            ...lessonDraft,
                            type: e.target.value as LessonType,
                          })
                        }
                        className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                      >
                        <option value={LessonType.Video}>Видеоурок</option>
                        <option value={LessonType.Script}>Скрипт и гайд</option>
                        <option value={LessonType.Quiz}>Тест</option>
                        <option value={LessonType.Homework}>Домашнее задание</option>
                      </select>
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block text-xs font-medium text-slate-700 mb-1.5">
                        Длительность (мин)
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={240}
                        value={lessonDraft.durationMinutes}
                        onChange={(e) =>
                          setLessonDraft({
                            ...lessonDraft,
                            durationMinutes: Number(e.target.value) || 10,
                          })
                        }
                        className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1.5">
                      Краткий тезис урока
                    </label>
                    <input
                      type="text"
                      value={lessonDraft.summary}
                      onChange={(e) =>
                        setLessonDraft({ ...lessonDraft, summary: e.target.value })
                      }
                      className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                    />
                  </div>

                  {lessonDraft.type === LessonType.Video && (
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1.5">
                        Ссылка на видео (Kinescope / Vimeo / YouTube)
                      </label>
                      <input
                        type="text"
                        value={lessonDraft.videoUrl ?? ''}
                        onChange={(e) =>
                          setLessonDraft({ ...lessonDraft, videoUrl: e.target.value })
                        }
                        placeholder="https://kinescope.io/embed/..."
                        className="w-full px-3.5 py-2 text-sm font-mono border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                      />
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1.5">
                      Методический конспект и пояснения
                    </label>
                    <textarea
                      rows={5}
                      value={lessonDraft.content}
                      onChange={(e) =>
                        setLessonDraft({ ...lessonDraft, content: e.target.value })
                      }
                      className="w-full px-3.5 py-2.5 text-sm leading-relaxed border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                    />
                  </div>

                  {lessonDraft.type === LessonType.Video && (
                    <div className="pt-4 border-t border-slate-100 space-y-3">
                      <div className="flex items-center justify-between">
                        <h3 className="text-xs font-semibold text-slate-800">
                          Чек-лист действий после урока
                        </h3>
                        <button
                          type="button"
                          onClick={addChecklistItem}
                          className="text-xs font-medium text-blue-700 hover:text-blue-800"
                        >
                          + Добавить шаг
                        </button>
                      </div>
                      <div className="space-y-2">
                        {(lessonDraft.checklist ?? []).map((item, idx) => (
                          <div key={idx} className="flex items-center gap-2">
                            <input
                              type="text"
                              value={item}
                              onChange={(e) => updateChecklistItem(idx, e.target.value)}
                              className="flex-1 px-3 py-1.5 text-sm border border-slate-200 rounded-lg"
                            />
                            <button
                              type="button"
                              onClick={() => removeChecklistItem(idx)}
                              className="p-1.5 text-slate-400 hover:text-red-600"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {lessonDraft.type === LessonType.Script && (
                    <div className="pt-4 border-t border-slate-100 space-y-4">
                      <div className="flex items-center justify-between">
                        <h3 className="text-xs font-semibold text-slate-800">
                          Готовые скрипты и шаблоны сообщений
                        </h3>
                        <button
                          type="button"
                          onClick={addScript}
                          className="text-xs font-medium text-blue-700 hover:text-blue-800"
                        >
                          + Добавить скрипт
                        </button>
                      </div>
                      {(lessonDraft.scripts ?? []).map((scr, idx) => (
                        <div
                          key={scr.id}
                          className="p-4 bg-slate-50 border border-slate-200 rounded-lg space-y-3"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <input
                              type="text"
                              value={scr.title}
                              onChange={(e) => updateScript(idx, { title: e.target.value })}
                              placeholder="Название скрипта"
                              className="flex-1 px-3 py-1.5 text-sm font-medium bg-white border border-slate-200 rounded-md"
                            />
                            <button
                              type="button"
                              onClick={() => removeScript(idx)}
                              className="p-1.5 text-slate-400 hover:text-red-600"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                          <input
                            type="text"
                            value={scr.scenario}
                            onChange={(e) => updateScript(idx, { scenario: e.target.value })}
                            placeholder="Когда применять"
                            className="w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-md"
                          />
                          <textarea
                            rows={3}
                            value={scr.text}
                            onChange={(e) => updateScript(idx, { text: e.target.value })}
                            className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-md"
                          />
                        </div>
                      ))}
                    </div>
                  )}

                  {lessonDraft.type === LessonType.Quiz && (
                    <div className="pt-4 border-t border-slate-100 space-y-4">
                      <div className="flex items-center justify-between">
                        <h3 className="text-xs font-semibold text-slate-800">
                          Вопросы проверочного теста
                        </h3>
                        <button
                          type="button"
                          onClick={addQuizQuestion}
                          className="text-xs font-medium text-blue-700 hover:text-blue-800"
                        >
                          + Добавить вопрос
                        </button>
                      </div>
                      {(lessonDraft.quizQuestions ?? []).map((q, qIdx) => (
                        <div
                          key={q.id}
                          className="p-4 bg-slate-50 border border-slate-200 rounded-lg space-y-3"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-slate-500">
                              Вопрос {qIdx + 1}
                            </span>
                            <button
                              type="button"
                              onClick={() => removeQuizQuestion(qIdx)}
                              className="p-1 text-slate-400 hover:text-red-600"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                          <input
                            type="text"
                            value={q.question}
                            onChange={(e) =>
                              updateQuizQuestion(qIdx, { question: e.target.value })
                            }
                            className="w-full px-3 py-1.5 text-sm font-medium bg-white border border-slate-200 rounded-md"
                          />
                          <div className="space-y-2">
                            {q.options.map((opt, oIdx) => (
                              <div key={oIdx} className="flex items-center gap-2">
                                <input
                                  type="radio"
                                  name={`correct-${q.id}`}
                                  checked={q.correctIndex === oIdx}
                                  onChange={() =>
                                    updateQuizQuestion(qIdx, { correctIndex: oIdx })
                                  }
                                  aria-label="Отметить как правильный ответ"
                                />
                                <input
                                  type="text"
                                  value={opt}
                                  onChange={(e) => {
                                    const nextOpts = [...q.options];
                                    nextOpts[oIdx] = e.target.value;
                                    updateQuizQuestion(qIdx, { options: nextOpts });
                                  }}
                                  className="flex-1 px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-md"
                                />
                              </div>
                            ))}
                          </div>
                          <input
                            type="text"
                            value={q.explanation}
                            onChange={(e) =>
                              updateQuizQuestion(qIdx, { explanation: e.target.value })
                            }
                            placeholder="Пояснение после ответа"
                            className="w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-md"
                          />
                        </div>
                      ))}
                    </div>
                  )}

                  {lessonDraft.type === LessonType.Homework && (
                    <div className="pt-4 border-t border-slate-100 space-y-4">
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1.5">
                          Формулировка задания для партнёра
                        </label>
                        <textarea
                          rows={3}
                          value={lessonDraft.homeworkPrompt ?? ''}
                          onChange={(e) =>
                            setLessonDraft({
                              ...lessonDraft,
                              homeworkPrompt: e.target.value,
                            })
                          }
                          className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1.5">
                          Критерии приёмки куратором
                        </label>
                        <input
                          type="text"
                          value={lessonDraft.homeworkCriteria ?? ''}
                          onChange={(e) =>
                            setLessonDraft({
                              ...lessonDraft,
                              homeworkCriteria: e.target.value,
                            })
                          }
                          className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg"
                        />
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
