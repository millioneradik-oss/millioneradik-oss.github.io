import {
  ArrowRight,
  Calendar,
  Check,
  CheckCircle2,
  Copy,
  Pause,
  Play,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import academyMasterclassImg from '../assets/images/academy_gopro_masterclass_1797344616082.jpg';
import consultLeadershipImg from '../assets/images/course_mlm_leadership_1796132273502.jpg';
import heroGoproKeynoteImg from '../assets/images/hero_gopro_keynote_1797344615430.jpg';
import { formatDateTime, formatRub, getStepTypeLabel } from '../lib/funnelUtils.ts';
import {
  ConsultationStatus,
  StaffRole,
  type Consultation,
  type FunnelStep,
  type TeamMember,
} from '../types/funnel.ts';
import { CourseImage } from './CourseImage.tsx';

interface PublicFunnelViewProps {
  funnelSteps: FunnelStep[];
  curators: TeamMember[];
  consultations: Consultation[];
  isAuthenticatedStaff: boolean;
  isSignedInAdmin: boolean;
  onOpenAuthModal: () => void;
  onOpenCabinet: () => void;
  onSubmitIntake: (payload: {
    full_name: string;
    email?: string;
    phone?: string;
    telegram_username?: string;
    step_slug?: string;
    curator_id?: string | null;
    consultation_at?: string;
    topic?: string;
    notes?: string;
    product_title?: string;
    amount?: number;
  }) => Promise<{
    lead: { id: number };
    order: { id: number; amount: number; product_title: string } | null;
  }>;
  onConfirmTestPayment: (orderId: number, amount: number) => Promise<void>;
}

const TARIFFS = [
  {
    id: 'tariff-start',
    audience: 'Для самостоятельного запуска',
    title: 'Тариф Старт',
    price: 5900,
    summary: 'Доступ к базовым шагам воронки, готовым шаблонам лид-магнитов и цепочке прогрева.',
    limits: '4 шага воронки · 3 шаблона прогрева · Базовая аналитика',
  },
  {
    id: 'tariff-business',
    audience: 'Для команд и кураторов',
    title: 'Тариф Бизнес',
    price: 14900,
    summary: 'Полная автоматизация с Telegram-прогревом, календарём консультаций и проверкой оплат.',
    limits: 'Безлимит лидов · Календарь без двойной брони · Автовебхуки оплат',
    featured: true,
  },
  {
    id: 'tariff-vip',
    audience: 'Для масштабирования структуры',
    title: 'Личное сопровождение',
    price: 39000,
    summary: 'Настройка автоворонки под вашу нишу вместе с ведущим куратором за 14 дней.',
    limits: '4 индивидуальных разбора · Настройка рекламы и Telegram-бота',
  },
];

const CONSULTATION_SLOTS = [
  '2026-12-06T10:00:00Z',
  '2026-12-06T11:00:00Z',
  '2026-12-06T14:00:00Z',
  '2026-12-07T11:00:00Z',
  '2026-12-07T16:00:00Z',
];

const VIDEO_CHAPTERS = [
  {
    id: 'ch-1',
    time: '00:00',
    title: 'Архитектура входящей воронки без холодного спама',
    summary: 'Как заменить список знакомых на предсказуемую систему входящих анкет и фильтров.',
    progressClass: 'w-1/4',
  },
  {
    id: 'ch-2',
    time: '04:15',
    title: 'Автоматический прогрев и квалификация в Telegram',
    summary: 'Цепочка из 3 точечных сообщений, которая доводит кандидата до осознанной заявки.',
    progressClass: 'w-3/5',
  },
  {
    id: 'ch-3',
    time: '09:40',
    title: 'Дупликация системы на всю глубину структуры',
    summary: 'Как новый партнёр запускается по готовому чек-листу в первые 72 часа без наставника.',
    progressClass: 'w-[92%]',
  },
];

const SKILL_MODULES = [
  {
    id: 'skill-1',
    index: '01',
    duration: '25 мин',
    rankLabel: 'Базовый уровень · Быстрый старт',
    title: 'Поиск кандидатов и позиционирование без навязывания',
    description:
      'Переводим фокус с уговоров знакомых на профессиональный отбор партнёров через ценность бизнес-системы.',
    checklist: [
      'Упаковка профиля и единая ссылка на веб-воронку',
      'Сегментация аудитории: новички из найма, действующие сетевики, эксперты',
      'Фильтр квалификации до созвона с куратором',
    ],
    scriptTitle: 'Скрипт первого приглашения на разбор',
    scriptText:
      '«Привет! Сейчас масштабирую проект через готовую автоворонку заявок — без холодных звонков и уговоров знакомых. Скинуть короткий 14-минутный видео-разбор, как устроена система?»',
  },
  {
    id: 'skill-2',
    index: '02',
    duration: '35 мин',
    rankLabel: 'Практика · Работа с потоком',
    title: 'Приглашение, проведение презентации и закрытие возражений',
    description:
      'Чёткий регламент 20-минутной диагностической консультации, который одинаково легко повторяет любой партнёр.',
    checklist: [
      'Сценарий первых 3 минут созвона: диагностика точки А и цели кандидата',
      'Демонстрация маршрута новичка вместо пересказа маркетинг-плана',
      'Экологичная работа с возражениями «нет времени» и «у меня нет опыта»',
    ],
    scriptTitle: 'Скрипт подтверждения слота консультации',
    scriptText:
      '«Отлично, зафиксировал за вами время. Перед встречей посмотрите 5-минутную схему старта, чтобы на созвоне мы сразу разобрали план выхода на первый результат за 30 дней.»',
  },
  {
    id: 'skill-3',
    index: '03',
    duration: '30 мин',
    rankLabel: 'Автоматизация · Telegram-контур',
    title: 'Прогрев и доведение кандидата до активации контракта',
    description:
      'Система автоматических касаний через 0 минут, 60 минут и 24 часа после регистрации в воронке.',
    checklist: [
      'Выдача лид-магнита сразу после заполнения анкеты',
      'Кейс-разбор партнёра за 24 часа до закрытия предложения',
      'Автоматическое напоминание о забронированной встрече',
    ],
    scriptTitle: 'Скрипт мягкого дожима после просмотра разбора',
    scriptText:
      '«Удалось посмотреть схему запуска? Подскажите, какой из двух форматов старта вам ближе — самостоятельный запуск по урокам или сопровождение куратора до первых партнёров?»',
  },
  {
    id: 'skill-4',
    index: '04',
    duration: '45 мин',
    rankLabel: 'Лидерство · Масштабирование сети',
    title: 'Запуск новичка за 72 часа и дупликация команды',
    description:
      'Единый стандарт адаптации, при котором каждый новый участник получает готовый инструмент рекрутинга.',
    checklist: [
      'Чек-лист первых 72 часов после оплаты тарифа и активации',
      'Контроль прохождения модулей первой линии в кабинете куратора',
      'Еженедельный командный разбор конверсии воронки',
    ],
    scriptTitle: 'Скрипт старта нового партнёра в команде',
    scriptText:
      '«Поздравляю со стартом! Сегодня наша единственная задача — пройти первый модуль и настроить вашу ссылку на воронку за 40 минут. Как пройдёте урок 1, напишите мне — открою следующий этап.»',
  },
];

export function PublicFunnelView({
  funnelSteps,
  curators,
  consultations,
  isAuthenticatedStaff,
  isSignedInAdmin,
  onOpenAuthModal,
  onOpenCabinet,
  onSubmitIntake,
  onConfirmTestPayment,
}: PublicFunnelViewProps) {
  const activeSteps = useMemo(
    () =>
      funnelSteps
        .filter((s) => s.is_active)
        .sort((a, b) => a.step_order - b.step_order),
    [funnelSteps],
  );

  // Lead magnet form state
  const [leadName, setLeadName] = useState('');
  const [leadPhone, setLeadPhone] = useState('');
  const [leadEmail, setLeadEmail] = useState('');
  const [leadTg, setLeadTg] = useState('');
  const [leadSending, setLeadSending] = useState(false);
  const [leadError, setLeadError] = useState('');
  const [leadSuccess, setLeadSuccess] = useState(false);

  // Video stage preview toggle
  const [videoPlaying, setVideoPlaying] = useState(false);
  const [activeChapterId, setActiveChapterId] = useState(VIDEO_CHAPTERS[0].id);

  // Interactive Go Pro 7 skills roadmap state
  const [activeSkillId, setActiveSkillId] = useState(SKILL_MODULES[0].id);
  const [copiedSkillId, setCopiedSkillId] = useState<string | null>(null);

  // Consultation booking state
  const [selectedCuratorId, setSelectedCuratorId] = useState<string>('');
  const [selectedSlot, setSelectedSlot] = useState<string>(CONSULTATION_SLOTS[0]);
  const [consultName, setConsultName] = useState('');
  const [consultPhone, setConsultPhone] = useState('');
  const [consultTopic, setConsultTopic] = useState('Разбор текущей воронки и точки роста');
  const [consultSending, setConsultSending] = useState(false);
  const [consultError, setConsultError] = useState('');
  const [consultSuccess, setConsultSuccess] = useState('');

  // Order checkout modal state
  const [checkoutTariff, setCheckoutTariff] = useState<(typeof TARIFFS)[number] | null>(null);
  const [privacyModalOpen, setPrivacyModalOpen] = useState(false);
  const [orderName, setOrderName] = useState('');
  const [orderEmail, setOrderEmail] = useState('');
  const [orderPhone, setOrderPhone] = useState('');
  const [orderSending, setOrderSending] = useState(false);
  const [orderError, setOrderError] = useState('');
  const [paymentActionError, setPaymentActionError] = useState('');
  const [createdOrder, setCreatedOrder] = useState<{
    id: number;
    amount: number;
    product_title: string;
    paid?: boolean;
  } | null>(null);

  const activeChapter =
    VIDEO_CHAPTERS.find((ch) => ch.id === activeChapterId) ?? VIDEO_CHAPTERS[0];
  const activeSkill =
    SKILL_MODULES.find((sk) => sk.id === activeSkillId) ?? SKILL_MODULES[0];

  function isSlotBusy(curatorId: string, slotIso: string): boolean {
    if (!curatorId) return false;
    const targetMs = new Date(slotIso).getTime();
    return consultations.some(
      (c) =>
        c.curator_id === curatorId &&
        c.status !== ConsultationStatus.Cancelled &&
        new Date(c.scheduled_at).getTime() === targetMs,
    );
  }

  function handleCopySkillScript(id: string, text: string) {
    navigator.clipboard.writeText(text).catch(() => {});
    setCopiedSkillId(id);
    setTimeout(() => setCopiedSkillId(null), 1800);
  }

  async function handleLeadSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!leadName.trim()) {
      setLeadError('Укажите ваше имя');
      return;
    }
    if (!leadPhone.trim() && !leadEmail.trim() && !leadTg.trim()) {
      setLeadError('Оставьте телефон, email или Telegram для отправки материалов');
      return;
    }
    setLeadSending(true);
    setLeadError('');
    try {
      await onSubmitIntake({
        full_name: leadName.trim(),
        phone: leadPhone.trim() || undefined,
        email: leadEmail.trim() || undefined,
        telegram_username: leadTg.trim() || undefined,
        step_slug: 'lead-magnet',
      });
      setLeadSuccess(true);
      setLeadName('');
      setLeadPhone('');
      setLeadEmail('');
      setLeadTg('');
    } catch (err) {
      setLeadError(err instanceof Error ? err.message : 'Не удалось отправить заявку');
    } finally {
      setLeadSending(false);
    }
  }

  async function handleConsultationSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!consultName.trim() || !consultPhone.trim()) {
      setConsultError('Укажите имя и телефон для подтверждения времени');
      return;
    }
    setConsultSending(true);
    setConsultError('');
    setConsultSuccess('');
    try {
      await onSubmitIntake({
        full_name: consultName.trim(),
        phone: consultPhone.trim(),
        step_slug: 'consultation',
        curator_id: selectedCuratorId || null,
        consultation_at: selectedSlot,
        topic: consultTopic.trim() || 'Диагностическая консультация',
      });
      setConsultSuccess(
        `Заявка на ${formatDateTime(selectedSlot)} зафиксирована и передана куратору.`,
      );
      setConsultName('');
      setConsultPhone('');
    } catch (err) {
      setConsultError(err instanceof Error ? err.message : 'Ошибка бронирования слота');
    } finally {
      setConsultSending(false);
    }
  }

  async function handleOrderSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!checkoutTariff) return;
    if (!orderName.trim() || !orderEmail.trim()) {
      setOrderError('Укажите имя и email для оформления заказа');
      return;
    }
    setOrderSending(true);
    setOrderError('');
    setPaymentActionError('');
    try {
      const res = await onSubmitIntake({
        full_name: orderName.trim(),
        email: orderEmail.trim(),
        phone: orderPhone.trim() || undefined,
        step_slug: 'core-offer',
        product_title: checkoutTariff.title,
        amount: checkoutTariff.price,
      });
      if (res.order) {
        setCreatedOrder({
          id: res.order.id,
          amount: res.order.amount,
          product_title: res.order.product_title,
          paid: false,
        });
      }
    } catch (err) {
      setOrderError(err instanceof Error ? err.message : 'Ошибка оформления заказа');
    } finally {
      setOrderSending(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#090B0E] text-white flex flex-col">
      {/* Top Bar Contract: 3 zones separated by gap-8 */}
      <header className="h-16 bg-[#090B0E]/95 backdrop-blur-md border-b border-white/10 sticky top-0 z-30">
        <div className="max-w-[1200px] mx-auto h-full px-6 flex items-center justify-between gap-8">
          <a
            href="#top"
            className="font-display text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0"
          >
            Автоворонка
          </a>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-zinc-400">
            <a
              href="#steps"
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Этапы
            </a>
            <a
              href="#video"
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Разбор
            </a>
            <a
              href="#skills"
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Система навыков
            </a>
            <a
              href="#consultation"
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Консультация
            </a>
            <a
              href="#pricing"
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Тарифы
            </a>
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={isAuthenticatedStaff ? onOpenCabinet : onOpenAuthModal}
              className="px-4 py-2 text-xs font-semibold text-zinc-950 bg-amber-500 hover:bg-amber-400 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              {isAuthenticatedStaff ? 'Кабинет команды' : 'Вход для команды'}
            </button>
          </div>
        </div>
      </header>

      <main id="top" className="flex-1">
        {/* 01. Executive Go Pro Hero & Lead Capture */}
        <section className="py-12 lg:py-16 bg-[#090B0E] border-b border-white/10">
          <div className="max-w-[1200px] mx-auto px-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
              <div className="lg:col-span-6 flex flex-col justify-between space-y-6">
                <div className="space-y-4">
                  <div className="text-xs font-medium text-amber-400 tracking-wide">
                    Шаг 1 из {Math.max(activeSteps.length, 4)} · Бизнес-система для сетевых команд
                  </div>
                  <h1 className="font-display text-3xl sm:text-4xl lg:text-[42px] font-bold tracking-tight text-white leading-[1.12] text-balance">
                    Профессиональная система обучения, заявок и дупликации в МЛМ
                  </h1>
                  <p className="text-base text-zinc-300 leading-relaxed max-w-xl">
                    Уйдите от хаотичных рассылок к управляемой бизнес-школе: автоматический
                    прогрев кандидатов в Telegram, обучение партнёров по ступеням и запись на
                    консультации с кураторами.
                  </p>
                </div>

                <form
                  onSubmit={handleLeadSubmit}
                  className="bg-[#12161E] border border-white/10 rounded-xl p-5 space-y-3.5"
                >
                  {leadSuccess ? (
                    <div className="py-3 space-y-2">
                      <div className="flex items-center gap-2 text-sm font-semibold text-emerald-400">
                        <CheckCircle2 className="w-4 h-4 shrink-0" />
                        Заявка принята и передана в автоворонку
                      </div>
                      <p className="text-xs text-zinc-300 leading-relaxed">
                        Контакт создан, первое сообщение прогрева поставлено в очередь, а лид
                        появился в кабинете кураторов.
                      </p>
                      <button
                        type="button"
                        onClick={() => setLeadSuccess(false)}
                        className="text-xs font-medium text-amber-400 hover:text-amber-300"
                      >
                        Отправить ещё одну заявку
                      </button>
                    </div>
                  ) : (
                    <>
                      <div className="text-sm font-semibold text-white">
                        Получить план запуска и доступ к закрытому видео-разбору
                      </div>
                      {leadError && (
                        <div className="text-xs text-red-200 bg-red-950/70 border border-red-500/40 rounded-lg px-3 py-2">
                          {leadError}
                        </div>
                      )}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <input
                          type="text"
                          required
                          value={leadName}
                          onChange={(e) => setLeadName(e.target.value)}
                          placeholder="Ваше имя"
                          className="w-full px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 bg-[#0A0D12] border border-white/15 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-400"
                        />
                        <input
                          type="tel"
                          value={leadPhone}
                          onChange={(e) => setLeadPhone(e.target.value)}
                          placeholder="Телефон +7 (...)"
                          className="w-full px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 bg-[#0A0D12] border border-white/15 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-400"
                        />
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <input
                          type="email"
                          value={leadEmail}
                          onChange={(e) => setLeadEmail(e.target.value)}
                          placeholder="Email"
                          className="w-full px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 bg-[#0A0D12] border border-white/15 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-400"
                        />
                        <input
                          type="text"
                          value={leadTg}
                          onChange={(e) => setLeadTg(e.target.value)}
                          placeholder="Telegram (@username)"
                          className="w-full px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 bg-[#0A0D12] border border-white/15 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-400"
                        />
                      </div>
                      <button
                        type="submit"
                        disabled={leadSending}
                        className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-zinc-950 bg-amber-500 hover:bg-amber-400 disabled:opacity-60 rounded-lg transition-colors"
                      >
                        {leadSending ? 'Регистрация...' : 'Получить доступ к системе и разбору'}
                        <ArrowRight className="w-4 h-4" />
                      </button>
                      <p className="text-[11px] text-zinc-400 leading-snug">
                        Отправляя форму, вы соглашаетесь с{' '}
                        <button
                          type="button"
                          onClick={() => setPrivacyModalOpen(true)}
                          className="text-amber-400 hover:underline"
                        >
                          политикой обработки данных
                        </button>
                        .
                      </p>
                    </>
                  )}
                </form>
              </div>

              <div className="lg:col-span-6">
                <div className="h-full min-h-[320px] rounded-xl overflow-hidden border border-white/10 bg-[#12161E] relative">
                  <CourseImage
                    src={heroGoproKeynoteImg}
                    alt="Стратегическая сессия и система обучения сетевой команды"
                    titleFallback="Бизнес-система Автоворонка"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#090B0E]/90 via-[#090B0E]/20 to-transparent" />
                  <div className="absolute bottom-0 inset-x-0 p-5 sm:p-6">
                    <div className="text-xs font-medium text-amber-400">
                      Стандарт делового обучения
                    </div>
                    <div className="text-sm font-semibold text-white mt-1">
                      Единый маршрут для всей сети: от первого касания до уверенного запуска
                      партнёра
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* 4-column Funnel Steps Strip */}
            <div id="steps" className="mt-10 pt-8 border-t border-white/10">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {activeSteps.slice(0, 4).map((step, index) => (
                  <div key={step.id} className="space-y-1.5">
                    <div className="text-xs font-mono font-medium text-amber-400 tabular-nums">
                      0{index + 1}. {getStepTypeLabel(step.step_type)}
                    </div>
                    <h2 className="text-sm font-semibold text-white leading-snug">
                      {step.title}
                    </h2>
                    <p className="text-xs text-zinc-400 leading-relaxed">{step.description}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* 02. Masterclass Video Stage & Warmup Timeline */}
        <section id="video" className="py-14 lg:py-20 bg-[#10131A] border-b border-white/10">
          <div className="max-w-[1200px] mx-auto px-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-4">
              <div className="aspect-video w-full rounded-xl overflow-hidden bg-[#080A0D] border border-white/10 relative flex flex-col justify-between p-6 text-white">
                <CourseImage
                  src={academyMasterclassImg}
                  alt="Видео-разбор архитектуры воронки"
                  titleFallback="Видео-разбор системы запуска"
                  className={`absolute inset-0 w-full h-full object-cover transition-opacity ${
                    videoPlaying ? 'opacity-30' : 'opacity-50'
                  }`}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#080A0D]/90 via-[#080A0D]/30 to-[#080A0D]/60" />

                <div className="relative z-10 flex items-center justify-between text-xs text-zinc-300">
                  <span>Шаг 2 · Закрытый мастер-класс</span>
                  <span className="font-mono tabular-nums text-amber-400">
                    {activeChapter.time} / 14:20
                  </span>
                </div>

                <div className="relative z-10 my-auto flex flex-col items-center text-center">
                  <button
                    type="button"
                    onClick={() => setVideoPlaying((p) => !p)}
                    className="w-16 h-16 rounded-full bg-amber-500 hover:bg-amber-400 text-zinc-950 flex items-center justify-center shadow-lg hover:scale-105 transition-transform"
                    aria-label={videoPlaying ? 'Пауза видео-разбора' : 'Смотреть видео-разбор'}
                  >
                    {videoPlaying ? (
                      <Pause className="w-6 h-6" fill="currentColor" />
                    ) : (
                      <Play className="w-6 h-6 ml-0.5" fill="currentColor" />
                    )}
                  </button>
                  <div className="text-sm sm:text-base font-semibold mt-4 max-w-lg text-balance">
                    {activeChapter.title}
                  </div>
                  <p className="text-xs text-zinc-300 mt-1.5 max-w-md">{activeChapter.summary}</p>
                </div>

                <div className="relative z-10 h-1.5 bg-white/15 rounded-full overflow-hidden">
                  <div
                    className={`h-full bg-amber-500 rounded-full transition-all ${
                      videoPlaying ? activeChapter.progressClass : 'w-1/5'
                    }`}
                  />
                </div>
              </div>

              {/* Chapter selectors */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {VIDEO_CHAPTERS.map((ch) => {
                  const selected = ch.id === activeChapter.id;
                  return (
                    <button
                      key={ch.id}
                      type="button"
                      onClick={() => {
                        setActiveChapterId(ch.id);
                        setVideoPlaying(true);
                      }}
                      className={`text-left p-3 rounded-lg border transition-colors ${
                        selected
                          ? 'bg-[#171C27] border-amber-500/60 text-white'
                          : 'bg-[#131720] border-white/10 text-zinc-400 hover:text-zinc-200 hover:border-white/20'
                      }`}
                    >
                      <div className="font-mono text-[11px] text-amber-400 tabular-nums">
                        {ch.time}
                      </div>
                      <div className="text-xs font-medium mt-1 line-clamp-1">{ch.title}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="lg:col-span-5 space-y-6">
              <div className="space-y-2.5">
                <div className="text-xs font-medium text-amber-400">Автоматический прогрев</div>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-white leading-tight text-balance">
                  Каждая заявка запускает точную цепочку касаний
                </h2>
                <p className="text-sm text-zinc-300 leading-relaxed">
                  После заполнения формы система автоматически фиксирует контакт, ставит серию
                  сообщений в очередь рассылки по расписанию и уведомляет куратора в Telegram.
                </p>
              </div>

              <div className="space-y-3.5 pt-4 border-t border-white/10 text-sm">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="font-medium text-white">Выдача плана старта в Telegram</div>
                    <div className="text-xs text-zinc-400 mt-0.5">
                      Моментальное касание без ожидания менеджера
                    </div>
                  </div>
                  <span className="font-mono text-xs text-amber-400 tabular-nums shrink-0">
                    0 мин
                  </span>
                </div>
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="font-medium text-white">Напоминание о записи на разбор</div>
                    <div className="text-xs text-zinc-400 mt-0.5">
                      Перевод тёплого кандидата в слот куратора
                    </div>
                  </div>
                  <span className="font-mono text-xs text-amber-400 tabular-nums shrink-0">
                    60 мин
                  </span>
                </div>
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="font-medium text-white">Финальный оффер по программе</div>
                    <div className="text-xs text-zinc-400 mt-0.5">
                      Активация тарифа и доступ к академии команды
                    </div>
                  </div>
                  <span className="font-mono text-xs text-amber-400 tabular-nums shrink-0">
                    24 часа
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 03. Go Pro Executive Curriculum & Ready Scripts (Clean Contrast Section) */}
        <section id="skills" className="py-14 lg:py-20 bg-white text-zinc-950 border-b border-zinc-200">
          <div className="max-w-[1200px] mx-auto px-6 space-y-8">
            <div className="max-w-2xl space-y-2">
              <div className="text-xs font-semibold text-amber-700">
                Методология сетевого лидерства
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-zinc-950 leading-tight text-balance">
                4 ступени обучения, которые дуплицирует каждый новый партнёр
              </h2>
              <p className="text-sm text-zinc-600 leading-relaxed">
                Выберите ступень программы, чтобы посмотреть структуру урока, контрольный чек-лист
                и готовый скрипт для работы с кандидатом.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-5 space-y-2.5">
                {SKILL_MODULES.map((mod) => {
                  const active = mod.id === activeSkill.id;
                  return (
                    <button
                      key={mod.id}
                      type="button"
                      onClick={() => setActiveSkillId(mod.id)}
                      className={`w-full text-left p-4 rounded-xl border transition-colors ${
                        active
                          ? 'bg-[#0E1117] border-[#0E1117] text-white'
                          : 'bg-[#F7F8FA] border-zinc-200 text-zinc-900 hover:border-zinc-300'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-xs tabular-nums">
                        <span className={active ? 'text-amber-400 font-mono' : 'text-zinc-500 font-mono'}>
                          {mod.index} · {mod.rankLabel}
                        </span>
                        <span className={active ? 'text-zinc-400' : 'text-zinc-500'}>
                          {mod.duration}
                        </span>
                      </div>
                      <div className="text-sm font-semibold mt-1.5 leading-snug">{mod.title}</div>
                    </button>
                  );
                })}
              </div>

              <div className="lg:col-span-7 bg-[#0E1117] text-white rounded-xl p-6 lg:p-8 border border-zinc-800 space-y-6">
                <div className="space-y-2">
                  <div className="text-xs font-mono text-amber-400 tabular-nums">
                    Модуль {activeSkill.index} · {activeSkill.duration} · {activeSkill.rankLabel}
                  </div>
                  <h3 className="font-display text-xl sm:text-2xl font-bold text-white leading-snug text-balance">
                    {activeSkill.title}
                  </h3>
                  <p className="text-sm text-zinc-300 leading-relaxed">{activeSkill.description}</p>
                </div>

                <div className="space-y-2.5 pt-4 border-t border-white/10">
                  <div className="text-xs font-semibold text-zinc-400">
                    Что партнёр отрабатывает на этом этапе
                  </div>
                  <ul className="space-y-2">
                    {activeSkill.checklist.map((item) => (
                      <li key={item} className="flex items-start gap-2.5 text-sm text-zinc-200">
                        <CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="bg-[#161B24] border border-white/10 rounded-xl p-4 space-y-2.5">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-xs font-semibold text-amber-400">
                      {activeSkill.scriptTitle}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        handleCopySkillScript(activeSkill.id, activeSkill.scriptText)
                      }
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-zinc-200 bg-white/5 hover:bg-white/10 border border-white/10 rounded-md transition-colors shrink-0"
                    >
                      {copiedSkillId === activeSkill.id ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-400" />
                          Скопировано
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          Копировать скрипт
                        </>
                      )}
                    </button>
                  </div>
                  <p className="text-sm text-zinc-200 leading-relaxed">{activeSkill.scriptText}</p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
                  <a
                    href="#top"
                    className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-zinc-950 bg-amber-500 hover:bg-amber-400 rounded-lg transition-colors"
                  >
                    Открыть доступ к системе
                    <ArrowRight className="w-4 h-4" />
                  </a>
                  <span className="text-xs text-zinc-400">
                    Все 4 модуля открываются последовательно после регистрации
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 04. Consultation Booking */}
        <section id="consultation" className="py-14 lg:py-20 border-b border-zinc-200 bg-[#F7F8FA] text-zinc-950">
          <div className="max-w-[1200px] mx-auto px-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-5 space-y-4">
              <div className="text-xs font-semibold text-amber-700">
                Шаг 3 · Запись с защитой слота
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-zinc-950 leading-tight text-balance">
                Запишитесь на диагностическую консультацию с куратором
              </h2>
              <p className="text-sm text-zinc-600 leading-relaxed">
                Выберите специалиста и свободное время. Занятые слоты автоматически блокируются —
                двойная бронь на одно время исключена на уровне базы данных.
              </p>
              <div className="pt-2">
                <div className="aspect-video rounded-xl overflow-hidden border border-zinc-200 bg-zinc-100">
                  <CourseImage
                    src={consultLeadershipImg}
                    alt="Индивидуальная стратегическая сессия"
                    titleFallback="Консультация с куратором"
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>
            </div>

            <div className="lg:col-span-7">
              <form
                onSubmit={handleConsultationSubmit}
                className="bg-white border border-zinc-200 rounded-xl p-6 space-y-5"
              >
                {consultError && (
                  <div className="p-3 text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg">
                    {consultError}
                  </div>
                )}
                {consultSuccess && (
                  <div className="p-3 text-xs font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg">
                    {consultSuccess}
                  </div>
                )}

                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-2">
                    1. Назначение куратора
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => setSelectedCuratorId('')}
                      className={`text-left p-3 rounded-lg border transition-colors ${
                        selectedCuratorId === ''
                          ? 'bg-amber-50/60 border-amber-600 ring-1 ring-amber-600/20'
                          : 'bg-white border-zinc-200 hover:border-zinc-300'
                      }`}
                    >
                      <div className="text-xs font-semibold text-zinc-950">
                        Свободный дежурный куратор
                      </div>
                      <div className="text-[11px] text-zinc-500 mt-0.5">
                        Автоматическое распределение заявки
                      </div>
                    </button>
                    {curators.map((c) => {
                      const active = selectedCuratorId === c.user_id;
                      return (
                        <button
                          key={c.user_id}
                          type="button"
                          onClick={() => setSelectedCuratorId(c.user_id)}
                          className={`text-left p-3 rounded-lg border transition-colors ${
                            active
                              ? 'bg-amber-50/60 border-amber-600 ring-1 ring-amber-600/20'
                              : 'bg-white border-zinc-200 hover:border-zinc-300'
                          }`}
                        >
                          <div className="text-xs font-semibold text-zinc-950 truncate">
                            {c.full_name}
                          </div>
                          <div className="text-[11px] text-zinc-500 mt-0.5">
                            {c.role === StaffRole.Admin ? 'Ведущий эксперт' : 'Куратор'}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-2">
                    2. Свободные слоты (время UTC / МСК)
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {CONSULTATION_SLOTS.map((slot) => {
                      const busy = selectedCuratorId ? isSlotBusy(selectedCuratorId, slot) : false;
                      const active = selectedSlot === slot;
                      return (
                        <button
                          key={slot}
                          type="button"
                          disabled={busy}
                          onClick={() => setSelectedSlot(slot)}
                          className={`flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border tabular-nums transition-colors ${
                            busy
                              ? 'bg-zinc-100 border-zinc-200 text-zinc-400 line-through cursor-not-allowed'
                              : active
                                ? 'bg-[#0E1117] border-[#0E1117] text-amber-400'
                                : 'bg-white border-zinc-200 text-zinc-800 hover:border-zinc-300'
                          }`}
                        >
                          <Calendar className="w-3.5 h-3.5 shrink-0" />
                          {formatDateTime(slot)}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-zinc-700 mb-1.5">
                      Ваше имя
                    </label>
                    <input
                      type="text"
                      required
                      value={consultName}
                      onChange={(e) => setConsultName(e.target.value)}
                      placeholder="Алексей Смирнов"
                      className="w-full px-3.5 py-2 text-sm bg-white border border-zinc-200 rounded-lg focus:outline-none focus:border-amber-600"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-zinc-700 mb-1.5">
                      Телефон или Telegram
                    </label>
                    <input
                      type="text"
                      required
                      value={consultPhone}
                      onChange={(e) => setConsultPhone(e.target.value)}
                      placeholder="+7 (900) 123-45-67"
                      className="w-full px-3.5 py-2 text-sm bg-white border border-zinc-200 rounded-lg focus:outline-none focus:border-amber-600"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1.5">
                    Вопрос на консультацию
                  </label>
                  <input
                    type="text"
                    value={consultTopic}
                    onChange={(e) => setConsultTopic(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm bg-white border border-zinc-200 rounded-lg focus:outline-none focus:border-amber-600"
                  />
                </div>

                <button
                  type="submit"
                  disabled={consultSending}
                  className="w-full py-2.5 text-sm font-semibold text-white bg-[#0E1117] hover:bg-zinc-800 disabled:opacity-60 rounded-lg transition-colors"
                >
                  {consultSending ? 'Бронирование...' : 'Забронировать консультацию'}
                </button>
              </form>
            </div>
          </div>
        </section>

        {/* 05. Tariffs / Orders (Executive Obsidian Section) */}
        <section id="pricing" className="py-14 lg:py-20 bg-[#090B0E] text-white">
          <div className="max-w-[1200px] mx-auto px-6 space-y-8">
            <div className="max-w-2xl">
              <div className="text-xs font-medium text-amber-400">Шаг 4 · Заказы и оплата</div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-white mt-1 text-balance">
                Тарифы участия в программе
              </h2>
              <p className="text-sm text-zinc-400 mt-2">
                При оформлении заказа автоматически создаётся запись в таблице заказов и транзакция
                ожидания оплаты.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {TARIFFS.map((t) => (
                <div
                  key={t.id}
                  className={`rounded-xl p-6 flex flex-col justify-between border ${
                    t.featured
                      ? 'bg-[#141821] border-amber-500/60'
                      : 'bg-[#0F1218] border-white/10'
                  }`}
                >
                  <div>
                    <div
                      className={`text-xs font-medium ${
                        t.featured ? 'text-amber-400' : 'text-zinc-400'
                      }`}
                    >
                      {t.audience}
                    </div>
                    <h3 className="text-lg font-display font-bold text-white mt-1">{t.title}</h3>
                    <div className="text-2xl font-display font-bold text-white mt-3 tabular-nums">
                      {formatRub(t.price)}
                    </div>
                    <p className="text-sm text-zinc-300 mt-3 leading-relaxed">{t.summary}</p>
                    <div className="mt-4 pt-4 border-t border-white/10 text-xs text-zinc-400 leading-relaxed">
                      {t.limits}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setCheckoutTariff(t);
                      setCreatedOrder(null);
                      setOrderError('');
                      setPaymentActionError('');
                    }}
                    className={`mt-6 w-full py-2.5 text-sm font-semibold rounded-lg transition-colors ${
                      t.featured
                        ? 'bg-amber-500 hover:bg-amber-400 text-zinc-950'
                        : 'bg-white/10 hover:bg-white/15 text-white border border-white/10'
                    }`}
                  >
                    Оформить заказ
                  </button>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="bg-[#07090C] border-t border-white/10 py-8">
        <div className="max-w-[1200px] mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-zinc-400">
          <div className="flex items-center gap-3 flex-wrap justify-center sm:justify-start">
            <span className="font-semibold text-white">Автоворонка</span>
            <span aria-hidden="true">·</span>
            <span>Официальный сайт · © {new Date().getFullYear()}</span>
          </div>
          <div className="flex items-center gap-6 flex-wrap justify-center">
            <a href="#steps" className="hover:text-white transition-colors">
              Этапы
            </a>
            <a href="#skills" className="hover:text-white transition-colors">
              Система навыков
            </a>
            <a href="#consultation" className="hover:text-white transition-colors">
              Консультация
            </a>
            <a href="#pricing" className="hover:text-white transition-colors">
              Тарифы
            </a>
            <button
              type="button"
              onClick={() => setPrivacyModalOpen(true)}
              className="hover:text-white transition-colors"
            >
              Политика данных
            </button>
            <button
              type="button"
              onClick={isAuthenticatedStaff ? onOpenCabinet : onOpenAuthModal}
              className="text-amber-400 hover:text-amber-300 font-medium"
            >
              Кабинет команды
            </button>
          </div>
        </div>
      </footer>

      {/* Checkout Modal */}
      {checkoutTariff && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs">
          <div className="bg-white text-zinc-950 border border-zinc-200 rounded-xl w-full max-w-md shadow-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-zinc-200 flex items-center justify-between">
              <h2 className="text-base font-semibold text-zinc-950">
                Оформление: {checkoutTariff.title}
              </h2>
              <button
                type="button"
                onClick={() => setCheckoutTariff(null)}
                className="p-1.5 rounded-md text-zinc-400 hover:text-zinc-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {createdOrder ? (
              <div className="p-6 space-y-4">
                <div className="text-sm font-semibold text-zinc-950">
                  Заказ #{createdOrder.id} создан на сумму{' '}
                  <span className="tabular-nums">{formatRub(createdOrder.amount)}</span>
                </div>
                {paymentActionError && (
                  <div className="p-3 text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg">
                    {paymentActionError}
                  </div>
                )}
                <p className="text-xs text-zinc-600 leading-relaxed">
                  {createdOrder.paid
                    ? 'Вебхук оплаты сработал: заказ переведён в статус «Оплачен», а лид получил статус «Оплатил».'
                    : isSignedInAdmin
                      ? 'Платёж ожидает подтверждения от платёжного шлюза. Вы можете подтвердить оплату через вебхук с правами администратора.'
                      : 'Заказ передан в обработку со статусом «Ожидает оплаты». После поступления платежа вебхук или администратор переведёт заказ в статус «Оплачен».'}
                </p>
                {isSignedInAdmin && !createdOrder.paid ? (
                  <button
                    type="button"
                    onClick={async () => {
                      setPaymentActionError('');
                      try {
                        await onConfirmTestPayment(createdOrder.id, createdOrder.amount);
                        setCreatedOrder({ ...createdOrder, paid: true });
                      } catch (err) {
                        setPaymentActionError(
                          err instanceof Error ? err.message : 'Ошибка подтверждения оплаты',
                        );
                      }
                    }}
                    className="w-full inline-flex items-center justify-center gap-2 py-2.5 text-sm font-medium text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors"
                  >
                    <ShieldCheck className="w-4 h-4" />
                    Подтвердить оплату (Webhook)
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setCheckoutTariff(null)}
                    className="w-full py-2.5 text-sm font-semibold text-zinc-950 bg-amber-500 hover:bg-amber-400 rounded-lg"
                  >
                    Готово
                  </button>
                )}
              </div>
            ) : (
              <form onSubmit={handleOrderSubmit} className="p-6 space-y-4">
                <div className="p-3.5 bg-zinc-50 border border-zinc-200 rounded-lg flex items-center justify-between text-sm">
                  <span className="text-zinc-700">{checkoutTariff.title}</span>
                  <strong className="font-semibold text-zinc-950 tabular-nums">
                    {formatRub(checkoutTariff.price)}
                  </strong>
                </div>

                {orderError && (
                  <div className="p-3 text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg">
                    {orderError}
                  </div>
                )}

                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1.5">ФИО</label>
                  <input
                    type="text"
                    required
                    value={orderName}
                    onChange={(e) => setOrderName(e.target.value)}
                    placeholder="Иван Петров"
                    className="w-full px-3.5 py-2 text-sm border border-zinc-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1.5">Email</label>
                  <input
                    type="email"
                    required
                    value={orderEmail}
                    onChange={(e) => setOrderEmail(e.target.value)}
                    placeholder="ivan@example.ru"
                    className="w-full px-3.5 py-2 text-sm border border-zinc-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1.5">
                    Телефон
                  </label>
                  <input
                    type="tel"
                    value={orderPhone}
                    onChange={(e) => setOrderPhone(e.target.value)}
                    placeholder="+7 (900) 000-00-00"
                    className="w-full px-3.5 py-2 text-sm border border-zinc-200 rounded-lg"
                  />
                </div>

                <div className="pt-2 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setCheckoutTariff(null)}
                    className="px-4 py-2 text-sm font-medium text-zinc-600 hover:bg-zinc-100 rounded-lg"
                  >
                    Отмена
                  </button>
                  <button
                    type="submit"
                    disabled={orderSending}
                    className="px-4 py-2 text-sm font-semibold text-zinc-950 bg-amber-500 hover:bg-amber-400 rounded-lg"
                  >
                    {orderSending ? 'Создание заказа...' : 'Перейти к оплате'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Privacy Policy Modal */}
      {privacyModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs">
          <div className="bg-white text-zinc-950 border border-zinc-200 rounded-xl w-full max-w-lg shadow-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-zinc-200 flex items-center justify-between">
              <h2 className="text-base font-semibold text-zinc-950">
                Политика обработки персональных данных
              </h2>
              <button
                type="button"
                onClick={() => setPrivacyModalOpen(false)}
                className="p-1.5 rounded-md text-zinc-400 hover:text-zinc-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 space-y-3 text-xs text-zinc-600 leading-relaxed">
              <p>
                Настоящий сайт «Автоворонка» собирает контактные данные (имя, телефон, адрес
                электронной почты и имя пользователя Telegram) исключительно для обработки заявок,
                отправки запрошенных материалов, согласования времени диагностической консультации и
                оформления заказов.
              </p>
              <p>
                Передача данных выполняется по защищённому HTTPS-соединению. Доступ к заявкам имеют
                только авторизованные администраторы и назначенные кураторы в соответствии с
                политиками разграничения доступа.
              </p>
              <p>
                Вы можете в любой момент отозвать согласие на получение прогревающих сообщений и
                запросить удаление контакта через ответного бота или обращение к куратору.
              </p>
              <div className="pt-2 flex justify-end">
                <button
                  type="button"
                  onClick={() => setPrivacyModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-zinc-950 bg-amber-500 hover:bg-amber-400 rounded-lg"
                >
                  Понятно
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
