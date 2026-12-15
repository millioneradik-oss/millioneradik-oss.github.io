import { Check, CheckCircle2, Copy, GraduationCap, Play } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import academyMasterclassImg from '../assets/images/academy_gopro_masterclass_1797344616082.jpg';
import { formatDelayMinutes, getWarmupChannelLabel } from '../lib/funnelUtils.ts';
import { LeadStatus, type FunnelState, type TeamMember } from '../types/funnel.ts';
import { CourseImage } from './CourseImage.tsx';

interface CabinetAcademyViewProps {
  state: FunnelState;
  currentMember: TeamMember;
  onOpenWarmup: () => void;
}

const FAST_START_ITEMS = [
  {
    id: 'fs-1',
    day: 'День 1',
    title: 'Настроить профиль куратора и подключить Telegram-уведомления',
    detail: 'Проверьте, что ваш Telegram привязан к воронке и вы видите входящие анкеты.',
  },
  {
    id: 'fs-2',
    day: 'День 1',
    title: 'Пройти 4 шага публичной воронки глазами нового кандидата',
    detail: 'Оставьте тестовую заявку и убедитесь, что цепочка прогрева ставится в очередь.',
  },
  {
    id: 'fs-3',
    day: 'День 2',
    title: 'Отработать 20-минутный сценарий диагностической консультации',
    detail: 'Проведите диагностику по 3 вопросам: точка А, цель дохода за 90 дней, формат старта.',
  },
  {
    id: 'fs-4',
    day: 'День 3',
    title: 'Проконтролировать запуск первого приглашённого партнёра',
    detail: 'Передайте новичку скрипт приглашения и зафиксируйте слот его первой консультации.',
  },
];

const GOPRO_CURATOR_SCRIPTS = [
  {
    id: 'scr-invite',
    stage: 'Первое касание',
    title: 'Приглашение кандидата на видео-разбор',
    text: '«Добрый день! Вижу вашу заявку в системе. Отправил вам 14-минутный разбор, как работает наша автоворонка дупликации. Посмотрите до конца и напишите, когда удобно разобрать ваш запуск за 20 минут.»',
  },
  {
    id: 'scr-consult',
    stage: 'Перед консультацией',
    title: 'Подтверждение слота за 2 часа до созвона',
    text: '«Напоминаю о нашей встрече сегодня. Подготовьте, пожалуйста, один главный вопрос по запуску команды, чтобы мы за 20 минут составили пошаговый план на первый месяц.»',
  },
  {
    id: 'scr-onboard',
    stage: 'После оплаты',
    title: 'Включение нового партнёра в первые 72 часа',
    text: '«Поздравляю с активацией! Доступ открыт. Ваша задача на первые 48 часов — пройти базовые уроки и отправить ссылку на воронку первым 5 кандидатам по готовому шаблону.»',
  },
];

export function CabinetAcademyView({
  state,
  currentMember,
  onOpenWarmup,
}: CabinetAcademyViewProps) {
  const storageKey = `av_faststart_${currentMember.user_id}`;

  const [completedIds, setCompletedIds] = useState<Record<string, boolean>>(() => {
    try {
      const raw = window.localStorage.getItem(storageKey);
      return raw ? (JSON.parse(raw) as Record<string, boolean>) : {};
    } catch {
      return {};
    }
  });

  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [selectedModuleIndex, setSelectedModuleIndex] = useState(0);

  useEffect(() => {
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(completedIds));
    } catch {
      // ignore storage quota failures
    }
  }, [completedIds, storageKey]);

  const completedCount = FAST_START_ITEMS.filter((item) => completedIds[item.id]).length;
  const progressPercent = Math.round((completedCount / FAST_START_ITEMS.length) * 100);

  const stepDistribution = useMemo(() => {
    const totalLeads = Math.max(state.leads.length, 1);
    return state.funnel_steps.map((step) => {
      const leadsOnStep = state.leads.filter((l) => l.current_step_id === step.id);
      const converted = leadsOnStep.filter((l) => l.status === LeadStatus.Converted).length;
      const share = Math.round((leadsOnStep.length / totalLeads) * 100);
      return {
        step,
        count: leadsOnStep.length,
        converted,
        share,
      };
    });
  }, [state.funnel_steps, state.leads]);

  const activeStepItem = state.funnel_steps[selectedModuleIndex] ?? state.funnel_steps[0];

  function copyText(id: string, text: string) {
    navigator.clipboard.writeText(text).catch(() => {});
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1800);
  }

  return (
    <div className="space-y-6">
      {/* Executive Keynote Banner & 72h Fast-Start Progress */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
        <div className="xl:col-span-7 bg-[#0E1117] text-white border border-zinc-800 rounded-xl overflow-hidden flex flex-col justify-between">
          <div className="relative h-48 sm:h-56 overflow-hidden border-b border-white/10">
            <CourseImage
              src={academyMasterclassImg}
              alt="Бизнес-академия и дупликация"
              titleFallback="Академия Go Pro"
              className="w-full h-full object-cover opacity-55"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0E1117] via-[#0E1117]/40 to-transparent" />
            <div className="absolute bottom-0 inset-x-0 p-6">
              <div className="text-xs font-medium text-amber-400">
                Методология дупликации · Кабинет куратора
              </div>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-white mt-1 text-balance">
                {activeStepItem ? activeStepItem.title : 'Система запуска и обучения структуры'}
              </h2>
            </div>
          </div>

          <div className="p-6 space-y-4">
            <p className="text-sm text-zinc-300 leading-relaxed">
              {activeStepItem?.description ||
                'Используйте последовательность шагов воронки и стандартизированные скрипты, чтобы каждый новый куратор и партнёр повторял результат команды.'}
            </p>

            <div className="flex flex-wrap items-center gap-2">
              {state.funnel_steps.map((st, idx) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setSelectedModuleIndex(idx)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
                    selectedModuleIndex === idx
                      ? 'bg-amber-500 border-amber-500 text-zinc-950 font-semibold'
                      : 'bg-white/5 border-white/10 text-zinc-300 hover:text-white'
                  }`}
                >
                  0{st.step_order}. {st.title}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="xl:col-span-5 bg-white border border-zinc-200 rounded-xl p-6 flex flex-col justify-between space-y-5">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-semibold text-zinc-950">
                <GraduationCap className="w-4 h-4 text-amber-600 shrink-0" />
                <span>Чек-лист «Быстрый старт 72 часа»</span>
              </div>
              <span className="font-mono text-xs font-semibold text-amber-700 tabular-nums">
                {progressPercent}%
              </span>
            </div>

            <div className="h-1.5 bg-zinc-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-amber-500 rounded-full transition-all"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>

          <div className="space-y-2.5 flex-1">
            {FAST_START_ITEMS.map((item) => {
              const checked = Boolean(completedIds[item.id]);
              return (
                <label
                  key={item.id}
                  className={`flex items-start gap-3 p-3 rounded-lg border cursor-pointer transition-colors ${
                    checked
                      ? 'bg-zinc-50 border-zinc-200 text-zinc-500'
                      : 'bg-white border-zinc-200 hover:border-zinc-300 text-zinc-900'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={(e) =>
                      setCompletedIds((prev) => ({ ...prev, [item.id]: e.target.checked }))
                    }
                    className="mt-0.5 rounded border-zinc-300 text-amber-600 focus:ring-amber-500"
                  />
                  <div className="min-w-0">
                    <div className="text-[11px] font-mono text-amber-700">{item.day}</div>
                    <div
                      className={`text-xs font-semibold mt-0.5 ${
                        checked ? 'line-through text-zinc-400' : 'text-zinc-950'
                      }`}
                    >
                      {item.title}
                    </div>
                    <div className="text-[11px] text-zinc-500 mt-0.5 leading-snug">
                      {item.detail}
                    </div>
                  </div>
                </label>
              );
            })}
          </div>
        </div>
      </div>

      {/* Funnel Step Progression Matrix */}
      <div className="bg-white border border-zinc-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-zinc-200 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-zinc-950">
              Прохождение кандидатов по ступеням воронки
            </h3>
            <p className="text-xs text-zinc-500 mt-0.5">
              Реальная сводка по активным шагам и конверсии в оплату
            </p>
          </div>
          <div className="text-xs font-mono text-zinc-600 tabular-nums">
            Всего лидов в базе: {state.leads.length}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-zinc-200 bg-zinc-50/70 text-xs font-medium text-zinc-500">
                <th className="py-3 px-5">Ступень</th>
                <th className="py-3 px-5">Slug</th>
                <th className="py-3 px-5 text-right">Лидов на шаге</th>
                <th className="py-3 px-5 text-right">Оплат</th>
                <th className="py-3 px-5 w-48">Доля потока</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 text-sm">
              {stepDistribution.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-zinc-500">
                    Шаги воронки ещё не настроены.
                  </td>
                </tr>
              ) : (
                stepDistribution.map(({ step, count, converted, share }) => (
                  <tr key={step.id} className="hover:bg-zinc-50/70">
                    <td className="py-3 px-5">
                      <span className="font-mono text-xs text-amber-700 mr-2 tabular-nums">
                        0{step.step_order}
                      </span>
                      <span className="font-medium text-zinc-950">{step.title}</span>
                    </td>
                    <td className="py-3 px-5 font-mono text-xs text-zinc-500">{step.slug}</td>
                    <td className="py-3 px-5 text-right font-mono text-xs font-semibold text-zinc-900 tabular-nums">
                      {count}
                    </td>
                    <td className="py-3 px-5 text-right font-mono text-xs text-emerald-700 tabular-nums">
                      {converted}
                    </td>
                    <td className="py-3 px-5">
                      <div className="flex items-center gap-2.5">
                        <div className="flex-1 h-1.5 bg-zinc-100 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-[#0E1117] rounded-full"
                            style={{ width: `${share}%` }}
                          />
                        </div>
                        <span className="font-mono text-xs text-zinc-600 tabular-nums w-9 text-right">
                          {share}%
                        </span>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Scripts & Live Warmup Templates */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 bg-white border border-zinc-200 rounded-xl p-6 space-y-4">
          <div>
            <h3 className="text-sm font-semibold text-zinc-950">
              Скрипты куратора (методика Go Pro)
            </h3>
            <p className="text-xs text-zinc-500 mt-0.5">
              Готовые формулировки для личной переписки и доведения до консультации
            </p>
          </div>

          <div className="space-y-3">
            {GOPRO_CURATOR_SCRIPTS.map((scr) => (
              <div
                key={scr.id}
                className="p-4 bg-[#F7F8FA] border border-zinc-200 rounded-xl space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="text-[11px] font-medium text-amber-700">{scr.stage}</div>
                    <div className="text-xs font-semibold text-zinc-950">{scr.title}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => copyText(scr.id, scr.text)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-zinc-800 bg-white border border-zinc-200 hover:bg-zinc-50 rounded-md shrink-0"
                  >
                    {copiedId === scr.id ? (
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
                <p className="text-xs text-zinc-700 leading-relaxed">{scr.text}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-6 bg-white border border-zinc-200 rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-zinc-950">
                Активные сообщения автопрогрева из базы
              </h3>
              <p className="text-xs text-zinc-500 mt-0.5">
                Автоматическая цепочка, которая работает за куратора 24/7
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenWarmup}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-zinc-950 bg-amber-500 hover:bg-amber-400 rounded-lg shrink-0"
            >
              <Play className="w-3.5 h-3.5" />
              Управлять очередью
            </button>
          </div>

          <div className="space-y-3">
            {state.warmup_messages.length === 0 ? (
              <div className="py-8 text-center text-xs text-zinc-500 border border-dashed border-zinc-200 rounded-xl">
                В базе пока нет сообщений автопрогрева.
              </div>
            ) : (
              state.warmup_messages.map((msg) => (
                <div
                  key={msg.id}
                  className="p-4 border border-zinc-200 rounded-xl space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-zinc-950">
                      {getWarmupChannelLabel(msg.channel)} ·{' '}
                      <span className="font-mono text-amber-700 tabular-nums">
                        {formatDelayMinutes(msg.delay_minutes)}
                      </span>
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 text-[11px] font-medium ${
                        msg.is_active ? 'text-emerald-700' : 'text-zinc-400'
                      }`}
                    >
                      <CheckCircle2 className="w-3 h-3" />
                      {msg.is_active ? 'Активно' : 'Пауза'}
                    </span>
                  </div>
                  {msg.subject && (
                    <div className="text-xs font-semibold text-zinc-900">{msg.subject}</div>
                  )}
                  <p className="text-xs text-zinc-600 leading-relaxed">{msg.body}</p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
