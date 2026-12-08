import { ExternalLink, Search, UserPlus, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  CourseStatus,
  MLM_RANK_ORDER,
  MlmRank,
  type Course,
  type Partner,
} from '../types/lms.ts';
import { getCourseLessonIds, hasRankAccess } from '../lib/lmsUtils.ts';

interface PartnersViewProps {
  partners: Partner[];
  courses: Course[];
  onAddPartner: (payload: {
    name: string;
    email: string;
    phone?: string;
    city?: string;
    rank: MlmRank;
    sponsorName?: string;
    monthlyVolumePv?: number;
  }) => Promise<void>;
  onUpdatePartnerRank: (partnerId: string, rank: MlmRank) => Promise<void>;
  onImpersonatePartner: (partnerId: string) => Promise<void>;
}

export function PartnersView({
  partners,
  courses,
  onAddPartner,
  onUpdatePartnerRank,
  onImpersonatePartner,
}: PartnersViewProps) {
  const [search, setSearch] = useState('');
  const [rankFilter, setRankFilter] = useState<'all' | MlmRank>('all');
  const [modalOpen, setModalOpen] = useState(false);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('Москва');
  const [rank, setRank] = useState<MlmRank>(MlmRank.Newcomer);
  const [sponsorName, setSponsorName] = useState('Елена Воронова');
  const [monthlyVolumePv, setMonthlyVolumePv] = useState(150);
  const [submitting, setSubmitting] = useState(false);

  const publishedCourses = useMemo(
    () => courses.filter((c) => c.status === CourseStatus.Published),
    [courses],
  );

  const filteredPartners = useMemo(() => {
    const q = search.trim().toLowerCase();
    return partners.filter((p) => {
      if (rankFilter !== 'all' && p.rank !== rankFilter) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.email.toLowerCase().includes(q) ||
        p.city.toLowerCase().includes(q) ||
        p.sponsorName.toLowerCase().includes(q)
      );
    });
  }, [partners, search, rankFilter]);

  function getPartnerOverallProgress(partner: Partner): number {
    const accessibleLessonIds = publishedCourses
      .filter((c) => hasRankAccess(partner.rank, c.requiredRank))
      .flatMap((c) => getCourseLessonIds(c));
    if (accessibleLessonIds.length === 0) return 0;
    const completed = accessibleLessonIds.filter((id) =>
      partner.completedLessonIds.includes(id),
    ).length;
    return Math.round((completed / accessibleLessonIds.length) * 100);
  }

  async function handleAddSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || !email.trim()) return;
    setSubmitting(true);
    try {
      await onAddPartner({
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim(),
        city: city.trim(),
        rank,
        sponsorName: sponsorName.trim(),
        monthlyVolumePv,
      });
      setName('');
      setEmail('');
      setPhone('');
      setModalOpen(false);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 flex-1">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Поиск партнёра, города или наставника..."
              className="w-full pl-10 pr-4 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
            />
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto">
            <button
              type="button"
              onClick={() => setRankFilter('all')}
              className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                rankFilter === 'all'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Все ({partners.length})
            </button>
            {MLM_RANK_ORDER.map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRankFilter(r)}
                className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  rankFilter === r
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {r}
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0 self-start lg:self-auto"
        >
          <UserPlus className="w-4 h-4" />
          Добавить партнёра
        </button>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                <th className="py-3 px-4">Партнёр</th>
                <th className="py-3 px-4">Наставник · Город</th>
                <th className="py-3 px-4">Квалификация</th>
                <th className="py-3 px-4 text-right">Объём PV</th>
                <th className="py-3 px-4 text-right">Прогресс обучения</th>
                <th className="py-3 px-4 text-right">Портал</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filteredPartners.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-slate-500">
                    Партнёры по заданному фильтру не найдены.
                  </td>
                </tr>
              ) : (
                filteredPartners.map((partner) => {
                  const progress = getPartnerOverallProgress(partner);
                  return (
                    <tr
                      key={partner.id}
                      className="hover:bg-slate-50/80 transition-colors"
                    >
                      <td className="py-3 px-4">
                        <div className="font-medium text-slate-900">{partner.name}</div>
                        <div className="text-xs text-slate-500">{partner.email}</div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="text-slate-800">{partner.sponsorName}</div>
                        <div className="text-xs text-slate-500">{partner.city}</div>
                      </td>
                      <td className="py-3 px-4">
                        <select
                          value={partner.rank}
                          onChange={(e) =>
                            onUpdatePartnerRank(partner.id, e.target.value as MlmRank)
                          }
                          aria-label={`Ранг партнёра ${partner.name}`}
                          className="px-2.5 py-1 text-xs font-medium bg-slate-50 border border-slate-200 rounded-md text-slate-800 focus:outline-none focus:border-blue-600"
                        >
                          {MLM_RANK_ORDER.map((r) => (
                            <option key={r} value={r}>
                              {r}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs text-slate-800 tabular-nums">
                        {partner.monthlyVolumePv.toLocaleString('ru-RU')} PV
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center gap-2.5 justify-end">
                          <div className="w-20 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-blue-600 rounded-full"
                              style={{ width: `${progress}%` }}
                            />
                          </div>
                          <span className="text-xs font-medium text-slate-900 tabular-nums w-9 text-right">
                            {progress}%
                          </span>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => onImpersonatePartner(partner.id)}
                          className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:text-blue-800 whitespace-nowrap"
                        >
                          Открыть
                          <ExternalLink className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40">
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-md shadow-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900">Добавить партнёра</h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-md text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">ФИО</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Наталья Крылова"
                  className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">Email</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="n.krylova@team-growth.ru"
                  className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">Город</label>
                  <input
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">Ранг</label>
                  <select
                    value={rank}
                    onChange={(e) => setRank(e.target.value as MlmRank)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
                  >
                    {MLM_RANK_ORDER.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Наставник
                  </label>
                  <input
                    type="text"
                    value={sponsorName}
                    onChange={(e) => setSponsorName(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Объём PV
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={monthlyVolumePv}
                    onChange={(e) => setMonthlyVolumePv(Number(e.target.value) || 0)}
                    className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg tabular-nums"
                  />
                </div>
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 rounded-lg"
                >
                  Отмена
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg"
                >
                  {submitting ? 'Добавление...' : 'Добавить'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
