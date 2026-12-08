import {
  CourseStatus,
  HomeworkStatus,
  MLM_RANK_ORDER,
  type Course,
  type HomeworkSubmission,
  type Partner,
} from '../types/lms.ts';
import { getCourseLessonIds, hasRankAccess } from '../lib/lmsUtils.ts';

interface AnalyticsViewProps {
  courses: Course[];
  partners: Partner[];
  submissions: HomeworkSubmission[];
}

export function AnalyticsView({ courses, partners, submissions }: AnalyticsViewProps) {
  const publishedCourses = courses.filter((c) => c.status === CourseStatus.Published);

  const avgProgress =
    partners.length > 0 && publishedCourses.length > 0
      ? Math.round(
          partners.reduce((acc, partner) => {
            const accessibleIds = publishedCourses
              .filter((c) => hasRankAccess(partner.rank, c.requiredRank))
              .flatMap((c) => getCourseLessonIds(c));
            if (accessibleIds.length === 0) return acc;
            const done = accessibleIds.filter((id) =>
              partner.completedLessonIds.includes(id),
            ).length;
            return acc + (done / accessibleIds.length) * 100;
          }, 0) / partners.length,
        )
      : 0;

  const totalPv = partners.reduce((sum, p) => sum + p.monthlyVolumePv, 0);

  const approvedCount = submissions.filter((s) => s.status === HomeworkStatus.Approved).length;
  const approvalRate =
    submissions.length > 0 ? Math.round((approvedCount / submissions.length) * 100) : 0;

  const allScores = partners.flatMap((p) => Object.values(p.quizScores));
  const avgQuizScore =
    allScores.length > 0
      ? Math.round(allScores.reduce((a, b) => a + b, 0) / allScores.length)
      : 0;

  const rankDistribution = MLM_RANK_ORDER.map((rank) => {
    const count = partners.filter((p) => p.rank === rank).length;
    const percent = partners.length > 0 ? Math.round((count / partners.length) * 100) : 0;
    return { rank, count, percent };
  });

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500">Партнёров в обучении</div>
          <div className="text-2xl font-display font-bold text-slate-900 mt-1.5 tabular-nums">
            {partners.length}
          </div>
          <div className="text-xs text-slate-500 mt-1 tabular-nums">
            Совокупный оборот: {totalPv.toLocaleString('ru-RU')} PV
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500">Средний прогресс команды</div>
          <div className="text-2xl font-display font-bold text-slate-900 mt-1.5 tabular-nums">
            {avgProgress}%
          </div>
          <div className="text-xs text-slate-500 mt-1 tabular-nums">
            По {publishedCourses.length} активным программам
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500">Зачтено практик (ДЗ)</div>
          <div className="text-2xl font-display font-bold text-slate-900 mt-1.5 tabular-nums">
            {approvalRate}%
          </div>
          <div className="text-xs text-slate-500 mt-1 tabular-nums">
            {approvedCount} из {submissions.length} отправленных отчётов
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500">Средний балл тестов</div>
          <div className="text-2xl font-display font-bold text-slate-900 mt-1.5 tabular-nums">
            {avgQuizScore}%
          </div>
          <div className="text-xs text-slate-500 mt-1 tabular-nums">
            На основе {allScores.length} попыток
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200">
            <h2 className="text-sm font-semibold text-slate-900">
              Вовлечённость по программам
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 text-xs font-medium text-slate-500 bg-slate-50/50">
                  <th className="py-2.5 px-5">Курс</th>
                  <th className="py-2.5 px-4">Ранг</th>
                  <th className="py-2.5 px-4 text-right">Доступно</th>
                  <th className="py-2.5 px-5 text-right">Завершение</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {courses.map((course) => {
                  const ids = getCourseLessonIds(course);
                  const eligible = partners.filter((p) =>
                    hasRankAccess(p.rank, course.requiredRank),
                  );
                  const avg =
                    eligible.length > 0 && ids.length > 0
                      ? Math.round(
                          eligible.reduce((s, p) => {
                            const done = ids.filter((id) =>
                              p.completedLessonIds.includes(id),
                            ).length;
                            return s + (done / ids.length) * 100;
                          }, 0) / eligible.length,
                        )
                      : 0;

                  return (
                    <tr key={course.id}>
                      <td className="py-3 px-5">
                        <div className="font-medium text-slate-900">{course.title}</div>
                        <div className="text-xs text-slate-500">
                          {course.status === CourseStatus.Published ? 'Опубликован' : 'Черновик'} ·{' '}
                          {ids.length} ур.
                        </div>
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600 whitespace-nowrap">
                        {course.requiredRank}
                      </td>
                      <td className="py-3 px-4 text-right text-xs font-mono text-slate-700 tabular-nums">
                        {eligible.length} чел.
                      </td>
                      <td className="py-3 px-5 text-right font-mono text-xs font-medium text-slate-900 tabular-nums">
                        {avg}%
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">Структура команды по рангам</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Распределение участников школы по квалификациям маркетинг-плана
            </p>
          </div>

          <div className="space-y-3.5 pt-1">
            {rankDistribution.map((row) => (
              <div key={row.rank} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-800">{row.rank}</span>
                  <span className="text-slate-500 tabular-nums font-mono">
                    {row.count} чел. ({row.percent}%)
                  </span>
                </div>
                <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-blue-700 rounded-full transition-all"
                    style={{ width: `${row.percent}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
