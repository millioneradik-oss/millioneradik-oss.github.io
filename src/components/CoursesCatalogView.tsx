import { Eye, Layers, Plus, Search, Trash2, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  CourseStatus,
  MLM_RANK_ORDER,
  MlmRank,
  type Course,
  type Partner,
} from '../types/lms.ts';
import {
  getCourseLessonIds,
  getCourseStatusLabel,
  getCourseTotalMinutes,
  hasRankAccess,
  pluralizeLessons,
  pluralizeModules,
} from '../lib/lmsUtils.ts';
import { CourseImage } from './CourseImage.tsx';

interface CoursesCatalogViewProps {
  courses: Course[];
  partners: Partner[];
  onOpenBuilder: (courseId: string) => void;
  onPreviewAsPartner: (courseId: string) => void;
  onCreateCourse: (payload: {
    title: string;
    subtitle: string;
    description: string;
    category: string;
    requiredRank: MlmRank;
    coverImage?: string;
  }) => Promise<void>;
  onTogglePublish: (course: Course) => Promise<void>;
  onDeleteCourse: (courseId: string) => Promise<void>;
  createModalOpen: boolean;
  onCloseCreateModal: () => void;
  onOpenCreateModal: () => void;
}

const COVER_PRESETS = [
  {
    label: 'Онбординг и старт',
    url: '/src/assets/images/course_mlm_onboarding_1796132272800.jpg',
  },
  {
    label: 'Переговоры и рекрутинг',
    url: '/src/assets/images/course_mlm_recruiting_1796132273015.jpg',
  },
  {
    label: 'Лидерство и масштаб',
    url: '/src/assets/images/course_mlm_leadership_1796132273502.jpg',
  },
];

export function CoursesCatalogView({
  courses,
  partners,
  onOpenBuilder,
  onPreviewAsPartner,
  onCreateCourse,
  onTogglePublish,
  onDeleteCourse,
  createModalOpen,
  onCloseCreateModal,
  onOpenCreateModal,
}: CoursesCatalogViewProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | CourseStatus>('all');
  const [creating, setCreating] = useState(false);

  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [category, setCategory] = useState('Рекрутинг');
  const [requiredRank, setRequiredRank] = useState<MlmRank>(MlmRank.Newcomer);
  const [description, setDescription] = useState('');
  const [coverImage, setCoverImage] = useState(COVER_PRESETS[0].url);
  const [formError, setFormError] = useState('');

  const filteredCourses = useMemo(() => {
    const q = search.trim().toLowerCase();
    return courses.filter((course) => {
      if (statusFilter !== 'all' && course.status !== statusFilter) return false;
      if (!q) return true;
      return (
        course.title.toLowerCase().includes(q) ||
        course.subtitle.toLowerCase().includes(q) ||
        course.category.toLowerCase().includes(q)
      );
    });
  }, [courses, search, statusFilter]);

  async function handleCreateSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) {
      setFormError('Укажите название курса');
      return;
    }
    setCreating(true);
    setFormError('');
    try {
      await onCreateCourse({
        title: title.trim(),
        subtitle: subtitle.trim(),
        description: description.trim(),
        category,
        requiredRank,
        coverImage,
      });
      setTitle('');
      setSubtitle('');
      setDescription('');
      setRequiredRank(MlmRank.Newcomer);
      onCloseCreateModal();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Не удалось создать курс');
    } finally {
      setCreating(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Поиск по названию или теме курса..."
            className="w-full pl-10 pr-4 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
          />
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setStatusFilter('all')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              statusFilter === 'all'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Все ({courses.length})
          </button>
          <button
            type="button"
            onClick={() => setStatusFilter(CourseStatus.Published)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              statusFilter === CourseStatus.Published
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Опубликованы ({courses.filter((c) => c.status === CourseStatus.Published).length})
          </button>
          <button
            type="button"
            onClick={() => setStatusFilter(CourseStatus.Draft)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              statusFilter === CourseStatus.Draft
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Черновики ({courses.filter((c) => c.status === CourseStatus.Draft).length})
          </button>
        </div>
      </div>

      {filteredCourses.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center">
          <h3 className="text-base font-semibold text-slate-900">Курсы не найдены</h3>
          <p className="text-sm text-slate-500 mt-1 max-w-md mx-auto">
            Измените параметры поиска или создайте новую учебную программу для вашей структуры.
          </p>
          <button
            type="button"
            onClick={onOpenCreateModal}
            className="mt-5 inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            Создать первый курс
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {filteredCourses.map((course) => {
            const lessonIds = getCourseLessonIds(course);
            const totalMinutes = getCourseTotalMinutes(course);
            const eligiblePartners = partners.filter((p) =>
              hasRankAccess(p.rank, course.requiredRank),
            );
            const avgCompletion =
              eligiblePartners.length > 0 && lessonIds.length > 0
                ? Math.round(
                    eligiblePartners.reduce((sum, p) => {
                      const done = lessonIds.filter((id) =>
                        p.completedLessonIds.includes(id),
                      ).length;
                      return sum + (done / lessonIds.length) * 100;
                    }, 0) / eligiblePartners.length,
                  )
                : 0;

            return (
              <article
                key={course.id}
                className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col justify-between transition-colors hover:border-slate-300"
              >
                <div>
                  <div className="aspect-video w-full overflow-hidden bg-slate-100 border-b border-slate-100">
                    <CourseImage
                      src={course.coverImage}
                      alt={course.title}
                      titleFallback={course.title}
                      className="w-full h-full object-cover"
                    />
                  </div>

                  <div className="p-5">
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-500 mb-2">
                      <div className="flex items-center gap-1.5 min-w-0 truncate">
                        <span className="font-medium text-slate-700">{course.category}</span>
                        <span aria-hidden="true">·</span>
                        <span>Ранг: {course.requiredRank}</span>
                      </div>
                      <span
                        className={`font-medium shrink-0 ${
                          course.status === CourseStatus.Published
                            ? 'text-emerald-700'
                            : 'text-amber-700'
                        }`}
                      >
                        {getCourseStatusLabel(course.status)}
                      </span>
                    </div>

                    <h2 className="text-base font-semibold text-slate-900 leading-snug line-clamp-2">
                      {course.title}
                    </h2>
                    <p className="text-sm text-slate-600 mt-1.5 line-clamp-2 leading-relaxed">
                      {course.subtitle}
                    </p>

                    <div className="mt-4 pt-4 border-t border-slate-100 grid grid-cols-3 gap-2 text-xs">
                      <div>
                        <div className="text-slate-500">Программа</div>
                        <div className="font-medium text-slate-900 mt-0.5 tabular-nums">
                          {pluralizeModules(course.modules.length)}
                        </div>
                      </div>
                      <div>
                        <div className="text-slate-500">Материалы</div>
                        <div className="font-medium text-slate-900 mt-0.5 tabular-nums">
                          {pluralizeLessons(lessonIds.length)} · {totalMinutes} мин
                        </div>
                      </div>
                      <div>
                        <div className="text-slate-500">Прогресс</div>
                        <div className="font-medium text-slate-900 mt-0.5 tabular-nums">
                          {avgCompletion}% ({eligiblePartners.length} уч.)
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="px-5 py-3.5 bg-slate-50/70 border-t border-slate-100 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onOpenBuilder(course.id)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
                  >
                    <Layers className="w-3.5 h-3.5" />
                    Конструктор
                  </button>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onTogglePublish(course)}
                      className="px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-200/60 rounded-md transition-colors whitespace-nowrap shrink-0"
                    >
                      {course.status === CourseStatus.Published ? 'В черновик' : 'Опубликовать'}
                    </button>
                    <button
                      type="button"
                      onClick={() => onPreviewAsPartner(course.id)}
                      title="Открыть в портале партнёра"
                      className="p-1.5 text-slate-500 hover:text-blue-700 hover:bg-blue-50 rounded-md transition-colors"
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteCourse(course.id)}
                      title="Удалить курс"
                      className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-md transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {createModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40">
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-lg shadow-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900">Новый курс для структуры</h2>
              <button
                type="button"
                onClick={onCloseCreateModal}
                className="p-1.5 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100"
                aria-label="Закрыть окно"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} className="p-6 space-y-4">
              {formError && (
                <div className="p-3 text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg">
                  {formError}
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Название программы
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Например: Запуск новичка за 7 дней"
                  className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Короткий подзаголовок
                </label>
                <input
                  type="text"
                  value={subtitle}
                  onChange={(e) => setSubtitle(e.target.value)}
                  placeholder="Что конкретно получит партнёр после прохождения"
                  className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Направление
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                  >
                    <option value="Онбординг">Онбординг</option>
                    <option value="Рекрутинг">Рекрутинг</option>
                    <option value="Лидерство">Лидерство</option>
                    <option value="Продукт и продажи">Продукт и продажи</option>
                    <option value="Трафик и бренд">Трафик и бренд</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Минимальный ранг доступа
                  </label>
                  <select
                    value={requiredRank}
                    onChange={(e) => setRequiredRank(e.target.value as MlmRank)}
                    className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                  >
                    {MLM_RANK_ORDER.map((rank) => (
                      <option key={rank} value={rank}>
                        {rank}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Обложка курса
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {COVER_PRESETS.map((preset) => (
                    <button
                      key={preset.url}
                      type="button"
                      onClick={() => setCoverImage(preset.url)}
                      className={`text-left border rounded-lg overflow-hidden transition-colors ${
                        coverImage === preset.url
                          ? 'border-blue-600 ring-2 ring-blue-600/20'
                          : 'border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <img
                        src={preset.url}
                        alt={preset.label}
                        referrerPolicy="no-referrer"
                        className="w-full h-14 object-cover"
                      />
                      <div className="px-2 py-1 text-[11px] font-medium text-slate-700 truncate">
                        {preset.label}
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Описание программы
                </label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Опишите цели курса, формат домашних заданий и ожидаемый рост партнёров..."
                  className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={onCloseCreateModal}
                  className="px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-900 rounded-lg hover:bg-slate-100 transition-colors"
                >
                  Отмена
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="px-4 py-2 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-60 rounded-lg transition-colors"
                >
                  {creating ? 'Создание...' : 'Создать курс'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
