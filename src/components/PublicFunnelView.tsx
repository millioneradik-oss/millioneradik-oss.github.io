import { ArrowRight, Calendar, CheckCircle2, Play, ShieldCheck, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import consultLeadershipImg from '../assets/images/course_mlm_leadership_1796132273502.jpg';
import heroOnboardingImg from '../assets/images/course_mlm_onboarding_1796132272800.jpg';
import videoRecruitingImg from '../assets/images/course_mlm_recruiting_1796132273015.jpg';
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
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Top Bar Contract: 3 zones separated by gap-8 */}
      <header className="h-16 bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-[1200px] mx-auto h-full px-6 flex items-center justify-between gap-8">
          <a
            href="#top"
            className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            Автоворонка
          </a>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
            <a
              href="#steps"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Шаги
            </a>
            <a
              href="#video"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Видео-разбор
            </a>
            <a
              href="#consultation"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Консультация
            </a>
            <a
              href="#pricing"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Тарифы
            </a>
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={isAuthenticatedStaff ? onOpenCabinet : onOpenAuthModal}
              className="px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              {isAuthenticatedStaff ? 'Кабинет команды' : 'Вход для команды'}
            </button>
          </div>
        </div>
      </header>

      <main id="top" className="flex-1">
        {/* 01. Hero & Lead Capture */}
        <section className="py-12 lg:py-16 border-b border-slate-200 bg-white">
          <div className="max-w-[1200px] mx-auto px-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
              <div className="lg:col-span-6 flex flex-col justify-between space-y-6">
                <div className="space-y-4">
                  <div className="text-xs font-medium text-slate-500">
                    Шаг 1 из {Math.max(activeSteps.length, 4)} · Лид-магнит и регистрация
                  </div>
                  <h1 className="font-display text-3xl sm:text-4xl lg:text-[42px] font-bold tracking-tight text-slate-900 leading-[1.15] text-balance">
                    Системная веб-воронка для заявок, прогрева и оплат
                  </h1>
                  <p className="text-base text-slate-600 leading-relaxed max-w-xl">
                    Получите готовый разбор архитектуры воронки, подключите серию прогревающих
                    касаний в Telegram и выберите удобное время на диагностику с куратором.
                  </p>
                </div>

                <form
                  onSubmit={handleLeadSubmit}
                  className="bg-slate-50 border border-slate-200 rounded-xl p-5 space-y-3.5"
                >
                  {leadSuccess ? (
                    <div className="py-3 space-y-2">
                      <div className="flex items-center gap-2 text-sm font-semibold text-emerald-700">
                        <CheckCircle2 className="w-4 h-4 shrink-0" />
                        Заявка принята и передана в автоворонку
                      </div>
                      <p className="text-xs text-slate-600 leading-relaxed">
                        Контакт создан, первое сообщение прогрева поставлено в очередь, а лид
                        появился в кабинете кураторов.
                      </p>
                      <button
                        type="button"
                        onClick={() => setLeadSuccess(false)}
                        className="text-xs font-medium text-blue-700 hover:text-blue-800"
                      >
                        Отправить ещё одну заявку
                      </button>
                    </div>
                  ) : (
                    <>
                      <div className="text-sm font-semibold text-slate-900">
                        Получить материалы и доступ к видео-разбору
                      </div>
                      {leadError && (
                        <div className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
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
                          className="w-full px-3.5 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                        />
                        <input
                          type="tel"
                          value={leadPhone}
                          onChange={(e) => setLeadPhone(e.target.value)}
                          placeholder="Телефон +7 (...)"
                          className="w-full px-3.5 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                        />
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <input
                          type="email"
                          value={leadEmail}
                          onChange={(e) => setLeadEmail(e.target.value)}
                          placeholder="Email"
                          className="w-full px-3.5 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                        />
                        <input
                          type="text"
                          value={leadTg}
                          onChange={(e) => setLeadTg(e.target.value)}
                          placeholder="Telegram (@username)"
                          className="w-full px-3.5 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                        />
                      </div>
                      <button
                        type="submit"
                        disabled={leadSending}
                        className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-60 rounded-lg transition-colors"
                      >
                        {leadSending ? 'Регистрация...' : 'Получить материалы и перейти к разбору'}
                        <ArrowRight className="w-4 h-4" />
                      </button>
                      <p className="text-[11px] text-slate-500 leading-snug">
                        Отправляя форму, вы соглашаетесь с{' '}
                        <button
                          type="button"
                          onClick={() => setPrivacyModalOpen(true)}
                          className="text-blue-700 hover:underline"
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
                <div className="h-full min-h-[280px] rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
                  <CourseImage
                    src={heroOnboardingImg}
                    alt="Рабочее пространство запуска веб-воронки"
                    titleFallback="Автоворонка"
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>
            </div>

            {/* 4-column Funnel Steps Strip */}
            <div id="steps" className="mt-10 pt-8 border-t border-slate-200">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {activeSteps.slice(0, 4).map((step, index) => (
                  <div key={step.id} className="space-y-1.5">
                    <div className="text-xs font-medium text-slate-500 tabular-nums">
                      0{index + 1}. {getStepTypeLabel(step.step_type)}
                    </div>
                    <h2 className="text-sm font-semibold text-slate-900 leading-snug">
                      {step.title}
                    </h2>
                    <p className="text-xs text-slate-600 leading-relaxed">{step.description}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* 02. Video Warmup Step */}
        <section id="video" className="py-12 lg:py-16 border-b border-slate-200">
          <div className="max-w-[1200px] mx-auto px-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7">
              <div className="aspect-video w-full rounded-xl overflow-hidden bg-slate-900 border border-slate-200 relative flex flex-col justify-between p-6 text-white">
                <CourseImage
                  src={videoRecruitingImg}
                  alt="Видео-разбор архитектуры воронки"
                  titleFallback="Видео-разбор системы запуска"
                  className={`absolute inset-0 w-full h-full object-cover transition-opacity ${
                    videoPlaying ? 'opacity-25' : 'opacity-45'
                  }`}
                />
                <div className="relative z-10 flex items-center justify-between text-xs text-slate-200">
                  <span>Шаг 2 · Прогревающий разбор</span>
                  <span className="font-mono tabular-nums">14:20</span>
                </div>
                <div className="relative z-10 my-auto flex flex-col items-center text-center">
                  <button
                    type="button"
                    onClick={() => setVideoPlaying((p) => !p)}
                    className="w-14 h-14 rounded-full bg-white text-slate-900 flex items-center justify-center shadow-lg hover:scale-105 transition-transform"
                    aria-label={videoPlaying ? 'Пауза видео-разбора' : 'Смотреть видео-разбор'}
                  >
                    <Play className="w-6 h-6 ml-0.5" fill="currentColor" />
                  </button>
                  <div className="text-sm font-medium mt-3 max-w-md">
                    {videoPlaying
                      ? 'Воспроизведение: как лид переходит от заявки к оплате за 48 часов'
                      : 'Смотреть видео-разбор: 4 этапа конверсии без ручного спама'}
                  </div>
                </div>
                <div className="relative z-10 h-1 bg-white/25 rounded-full overflow-hidden">
                  <div
                    className={`h-full bg-blue-400 rounded-full transition-all ${
                      videoPlaying ? 'w-2/3' : 'w-1/5'
                    }`}
                  />
                </div>
              </div>
            </div>

            <div className="lg:col-span-5 space-y-5">
              <div className="space-y-2">
                <div className="text-xs font-medium text-slate-500">Автоматический прогрев</div>
                <h2 className="font-display text-2xl font-bold text-slate-900 leading-tight text-balance">
                  Каждая заявка запускает точную цепочку касаний
                </h2>
                <p className="text-sm text-slate-600 leading-relaxed">
                  После заполнения формы система автоматически фиксирует контакт, ставит серию
                  сообщений в очередь рассылки по расписанию и уведомляет куратора в Telegram.
                </p>
              </div>

              <div className="space-y-3 pt-2 border-t border-slate-200 text-sm">
                <div className="flex items-start justify-between gap-4">
                  <span className="font-medium text-slate-900">Сразу после регистрации</span>
                  <span className="text-xs text-slate-500 tabular-nums shrink-0">0 мин</span>
                </div>
                <div className="flex items-start justify-between gap-4">
                  <span className="font-medium text-slate-900">Напоминание о консультации</span>
                  <span className="text-xs text-slate-500 tabular-nums shrink-0">60 мин</span>
                </div>
                <div className="flex items-start justify-between gap-4">
                  <span className="font-medium text-slate-900">Финальный оффер по тарифу</span>
                  <span className="text-xs text-slate-500 tabular-nums shrink-0">24 часа</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 03. Consultation Booking */}
        <section id="consultation" className="py-12 lg:py-16 border-b border-slate-200 bg-white">
          <div className="max-w-[1200px] mx-auto px-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-5 space-y-4">
              <div className="text-xs font-medium text-slate-500">Шаг 3 · Запись с защитой слота</div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 leading-tight text-balance">
                Запишитесь на диагностическую консультацию с куратором
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed">
                Выберите специалиста и свободное время. Занятые слоты автоматически блокируются —
                двойная бронь на одно время исключена на уровне базы данных.
              </p>
              <div className="pt-2">
                <div className="aspect-video rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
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
                className="bg-slate-50 border border-slate-200 rounded-xl p-6 space-y-5"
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
                  <label className="block text-xs font-medium text-slate-700 mb-2">
                    1. Назначение куратора
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => setSelectedCuratorId('')}
                      className={`text-left p-3 rounded-lg border transition-colors ${
                        selectedCuratorId === ''
                          ? 'bg-white border-blue-600 ring-2 ring-blue-600/15'
                          : 'bg-white border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <div className="text-xs font-semibold text-slate-900">
                        Свободный дежурный куратор
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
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
                              ? 'bg-white border-blue-600 ring-2 ring-blue-600/15'
                              : 'bg-white border-slate-200 hover:border-slate-300'
                          }`}
                        >
                          <div className="text-xs font-semibold text-slate-900 truncate">
                            {c.full_name}
                          </div>
                          <div className="text-[11px] text-slate-500 mt-0.5">
                            {c.role === StaffRole.Admin ? 'Ведущий эксперт' : 'Куратор'}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-2">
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
                              ? 'bg-slate-100 border-slate-200 text-slate-400 line-through cursor-not-allowed'
                              : active
                                ? 'bg-blue-700 border-blue-700 text-white'
                                : 'bg-white border-slate-200 text-slate-800 hover:border-slate-300'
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
                    <label className="block text-xs font-medium text-slate-700 mb-1.5">
                      Ваше имя
                    </label>
                    <input
                      type="text"
                      required
                      value={consultName}
                      onChange={(e) => setConsultName(e.target.value)}
                      placeholder="Алексей Смирнов"
                      className="w-full px-3.5 py-2 text-sm bg-white border border-slate-200 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1.5">
                      Телефон или Telegram
                    </label>
                    <input
                      type="text"
                      required
                      value={consultPhone}
                      onChange={(e) => setConsultPhone(e.target.value)}
                      placeholder="+7 (900) 123-45-67"
                      className="w-full px-3.5 py-2 text-sm bg-white border border-slate-200 rounded-lg"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Вопрос на консультацию
                  </label>
                  <input
                    type="text"
                    value={consultTopic}
                    onChange={(e) => setConsultTopic(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm bg-white border border-slate-200 rounded-lg"
                  />
                </div>

                <button
                  type="submit"
                  disabled={consultSending}
                  className="w-full py-2.5 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-60 rounded-lg transition-colors"
                >
                  {consultSending ? 'Бронирование...' : 'Забронировать консультацию'}
                </button>
              </form>
            </div>
          </div>
        </section>

        {/* 04. Tariffs / Orders */}
        <section id="pricing" className="py-12 lg:py-16">
          <div className="max-w-[1200px] mx-auto px-6 space-y-8">
            <div className="max-w-2xl">
              <div className="text-xs font-medium text-slate-500">Шаг 4 · Заказы и оплата</div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 mt-1 text-balance">
                Тарифы участия в программе
              </h2>
              <p className="text-sm text-slate-600 mt-2">
                При оформлении заказа автоматически создаётся запись в таблице заказов и транзакция
                ожидания оплаты.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {TARIFFS.map((t) => (
                <div
                  key={t.id}
                  className={`bg-white rounded-xl p-6 flex flex-col justify-between border ${
                    t.featured ? 'border-blue-600 ring-1 ring-blue-600/15' : 'border-slate-200'
                  }`}
                >
                  <div>
                    <div className="text-xs font-medium text-slate-500">{t.audience}</div>
                    <h3 className="text-lg font-display font-bold text-slate-900 mt-1">
                      {t.title}
                    </h3>
                    <div className="text-2xl font-display font-bold text-slate-900 mt-3 tabular-nums">
                      {formatRub(t.price)}
                    </div>
                    <p className="text-sm text-slate-600 mt-3 leading-relaxed">{t.summary}</p>
                    <div className="mt-4 pt-4 border-t border-slate-100 text-xs text-slate-500 leading-relaxed">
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
                    className={`mt-6 w-full py-2.5 text-sm font-medium rounded-lg transition-colors ${
                      t.featured
                        ? 'bg-blue-700 hover:bg-blue-800 text-white'
                        : 'bg-slate-900 hover:bg-slate-800 text-white'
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

      <footer className="bg-white border-t border-slate-200 py-8">
        <div className="max-w-[1200px] mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <div className="flex items-center gap-3 flex-wrap justify-center sm:justify-start">
            <span className="font-semibold text-slate-800">Автоворонка</span>
            <span aria-hidden="true">·</span>
            <span>Официальный сайт · © {new Date().getFullYear()}</span>
          </div>
          <div className="flex items-center gap-6 flex-wrap justify-center">
            <a href="#steps" className="hover:text-slate-900">
              Этапы
            </a>
            <a href="#consultation" className="hover:text-slate-900">
              Консультация
            </a>
            <a href="#pricing" className="hover:text-slate-900">
              Тарифы
            </a>
            <button
              type="button"
              onClick={() => setPrivacyModalOpen(true)}
              className="hover:text-slate-900"
            >
              Политика данных
            </button>
            <button
              type="button"
              onClick={isAuthenticatedStaff ? onOpenCabinet : onOpenAuthModal}
              className="text-blue-700 hover:text-blue-800 font-medium"
            >
              Кабинет команды
            </button>
          </div>
        </div>
      </footer>

      {/* Checkout Modal */}
      {checkoutTariff && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40">
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-md shadow-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900">
                Оформление: {checkoutTariff.title}
              </h2>
              <button
                type="button"
                onClick={() => setCheckoutTariff(null)}
                className="p-1.5 rounded-md text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {createdOrder ? (
              <div className="p-6 space-y-4">
                <div className="text-sm font-semibold text-slate-900">
                  Заказ #{createdOrder.id} создан на сумму{' '}
                  <span className="tabular-nums">{formatRub(createdOrder.amount)}</span>
                </div>
                {paymentActionError && (
                  <div className="p-3 text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg">
                    {paymentActionError}
                  </div>
                )}
                <p className="text-xs text-slate-600 leading-relaxed">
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
                    className="w-full py-2.5 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg"
                  >
                    Готово
                  </button>
                )}
              </div>
            ) : (
              <form onSubmit={handleOrderSubmit} className="p-6 space-y-4">
                <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg flex items-center justify-between text-sm">
                  <span className="text-slate-700">{checkoutTariff.title}</span>
                  <strong className="font-semibold text-slate-900 tabular-nums">
                    {formatRub(checkoutTariff.price)}
                  </strong>
                </div>

                {orderError && (
                  <div className="p-3 text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg">
                    {orderError}
                  </div>
                )}

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">ФИО</label>
                  <input
                    type="text"
                    required
                    value={orderName}
                    onChange={(e) => setOrderName(e.target.value)}
                    placeholder="Иван Петров"
                    className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">Email</label>
                  <input
                    type="email"
                    required
                    value={orderEmail}
                    onChange={(e) => setOrderEmail(e.target.value)}
                    placeholder="ivan@example.ru"
                    className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Телефон
                  </label>
                  <input
                    type="tel"
                    value={orderPhone}
                    onChange={(e) => setOrderPhone(e.target.value)}
                    placeholder="+7 (900) 000-00-00"
                    className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg"
                  />
                </div>

                <div className="pt-2 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setCheckoutTariff(null)}
                    className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 rounded-lg"
                  >
                    Отмена
                  </button>
                  <button
                    type="submit"
                    disabled={orderSending}
                    className="px-4 py-2 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg"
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
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40">
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-lg shadow-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900">
                Политика обработки персональных данных
              </h2>
              <button
                type="button"
                onClick={() => setPrivacyModalOpen(false)}
                className="p-1.5 rounded-md text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 space-y-3 text-xs text-slate-600 leading-relaxed">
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
                  className="px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg"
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
