import { CheckCircle2, Clock, RotateCcw } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { HomeworkStatus, type HomeworkSubmission } from '../types/lms.ts';
import { getHomeworkStatusLabel } from '../lib/lmsUtils.ts';

interface HomeworkReviewViewProps {
  submissions: HomeworkSubmission[];
  onReviewSubmission: (
    submissionId: string,
    payload: { status: HomeworkStatus; mentorFeedback: string },
  ) => Promise<void>;
}

export function HomeworkReviewView({
  submissions,
  onReviewSubmission,
}: HomeworkReviewViewProps) {
  const [filter, setFilter] = useState<'all' | HomeworkStatus>(HomeworkStatus.Pending);
  const [selectedId, setSelectedId] = useState<string>('');
  const [feedback, setFeedback] = useState('');
  const [saving, setSaving] = useState(false);

  const filtered = useMemo(() => {
    if (filter === 'all') return submissions;
    return submissions.filter((s) => s.status === filter);
  }, [submissions, filter]);

  const active = filtered.find((s) => s.id === selectedId) ?? filtered[0];

  useEffect(() => {
    if (active) {
      setSelectedId(active.id);
      setFeedback(active.mentorFeedback ?? '');
    } else {
      setSelectedId('');
      setFeedback('');
    }
  }, [active?.id, filter]);

  async function handleReview(status: HomeworkStatus) {
    if (!active) return;
    setSaving(true);
    try {
      await onReviewSubmission(active.id, {
        status,
        mentorFeedback:
          feedback.trim() ||
          (status === HomeworkStatus.Approved
            ? 'Задание принято. Отличная практическая работа!'
            : 'Нужно дополнить отчёт по критериям урока.'),
      });
    } finally {
      setSaving(false);
    }
  }

  function renderStatusLabel(status: HomeworkStatus) {
    if (status === HomeworkStatus.Approved) {
      return (
        <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
          <CheckCircle2 className="w-3.5 h-3.5" />
          {getHomeworkStatusLabel(status)}
        </span>
      );
    }
    if (status === HomeworkStatus.Revision) {
      return (
        <span className="inline-flex items-center gap-1 text-xs font-medium text-red-700">
          <RotateCcw className="w-3.5 h-3.5" />
          {getHomeworkStatusLabel(status)}
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-700">
        <Clock className="w-3.5 h-3.5" />
        {getHomeworkStatusLabel(status)}
      </span>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg w-fit overflow-x-auto">
        <button
          type="button"
          onClick={() => setFilter(HomeworkStatus.Pending)}
          className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
            filter === HomeworkStatus.Pending
              ? 'bg-white text-slate-900 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Ожидают проверки ({submissions.filter((s) => s.status === HomeworkStatus.Pending).length})
        </button>
        <button
          type="button"
          onClick={() => setFilter(HomeworkStatus.Approved)}
          className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
            filter === HomeworkStatus.Approved
              ? 'bg-white text-slate-900 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Приняты ({submissions.filter((s) => s.status === HomeworkStatus.Approved).length})
        </button>
        <button
          type="button"
          onClick={() => setFilter(HomeworkStatus.Revision)}
          className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
            filter === HomeworkStatus.Revision
              ? 'bg-white text-slate-900 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          На доработке ({submissions.filter((s) => s.status === HomeworkStatus.Revision).length})
        </button>
        <button
          type="button"
          onClick={() => setFilter('all')}
          className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
            filter === 'all'
              ? 'bg-white text-slate-900 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Все ({submissions.length})
        </button>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center">
          <h3 className="text-sm font-semibold text-slate-900">Очередь пуста</h3>
          <p className="text-xs text-slate-500 mt-1">
            В этом статусе пока нет отправленных практических заданий.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl divide-y divide-slate-100 overflow-hidden">
            {filtered.map((sub) => {
              const isSelected = sub.id === active?.id;
              return (
                <button
                  key={sub.id}
                  type="button"
                  onClick={() => setSelectedId(sub.id)}
                  className={`w-full text-left p-4 transition-colors ${
                    isSelected ? 'bg-blue-50/70' : 'hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-slate-900 truncate">
                      {sub.partnerName}
                    </span>
                    <span className="text-[11px] font-mono text-slate-400 tabular-nums shrink-0">
                      {sub.submittedAt}
                    </span>
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5 truncate">
                    Ранг: {sub.partnerRank} · {sub.courseTitle}
                  </div>
                  <div className="text-xs font-medium text-slate-700 mt-2 line-clamp-1">
                    {sub.lessonTitle}
                  </div>
                  <div className="mt-2">{renderStatusLabel(sub.status)}</div>
                </button>
              );
            })}
          </div>

          {active && (
            <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-xs text-slate-500">
                    {active.partnerName} · Ранг: {active.partnerRank}
                  </div>
                  <h2 className="text-base font-semibold text-slate-900 mt-0.5">
                    {active.lessonTitle}
                  </h2>
                </div>
                {renderStatusLabel(active.status)}
              </div>

              <div className="p-6 space-y-5">
                <div>
                  <div className="text-xs font-medium text-slate-500 mb-2">
                    Отчёт партнёра ({active.courseTitle})
                  </div>
                  <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-800 whitespace-pre-line leading-relaxed">
                    {active.answerText}
                  </div>
                  {active.attachmentNote && (
                    <div className="mt-2 text-xs text-slate-500">
                      Примечание: {active.attachmentNote}
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Комментарий куратора для партнёра
                  </label>
                  <textarea
                    rows={4}
                    value={feedback}
                    onChange={(e) => setFeedback(e.target.value)}
                    placeholder="Напишите разбор диалогов, похвалите сильные ходы или укажите, что доработать..."
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                  />
                </div>

                <div className="flex flex-wrap items-center justify-end gap-3 pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => handleReview(HomeworkStatus.Revision)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-red-700 bg-red-50 border border-red-200 hover:bg-red-100 rounded-lg transition-colors whitespace-nowrap"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Вернуть на доработку
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => handleReview(HomeworkStatus.Approved)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Принять и зачесть урок
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
