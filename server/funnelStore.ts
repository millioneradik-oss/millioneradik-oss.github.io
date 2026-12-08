import fs from 'node:fs';
import path from 'node:path';
import {
  ConsultationStatus,
  FunnelStepType,
  LeadStatus,
  OrderStatus,
  PaymentStatus,
  StaffRole,
  WarmupChannel,
  WarmupQueueStatus,
  type Contact,
  type Consultation,
  type FunnelState,
  type FunnelStep,
  type Lead,
  type Order,
  type Payment,
  type StaffRole as StaffRoleType,
  type TeamMember,
  type WarmupMessage,
  type WarmupQueueItem,
} from '../src/types/funnel.ts';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_PATH = path.join(DATA_DIR, 'funnel-db.json');

const SYSTEM_USER_ID = '00000000-0000-0000-0000-000000000000';
const ADMIN_UUID = '11111111-1111-4111-8111-111111111111';
const CURATOR1_UUID = '22222222-2222-4222-8222-222222222222';
const CURATOR2_UUID = '33333333-3333-4333-8333-333333333333';

function isoNow(offsetMinutes = 0): string {
  return new Date(Date.now() + offsetMinutes * 60_000).toISOString();
}

function createInitialState(): FunnelState {
  const team_members: TeamMember[] = [
    {
      id: 1,
      user_id: ADMIN_UUID,
      role: StaffRole.Admin,
      full_name: 'Елена Воронова',
      email: 'admin@funnel.ru',
      is_active: true,
      created_at: '2026-11-01T09:00:00Z',
    },
    {
      id: 2,
      user_id: CURATOR1_UUID,
      role: StaffRole.Curator,
      full_name: 'Дмитрий Кравцов',
      email: 'curator1@funnel.ru',
      is_active: true,
      created_at: '2026-11-02T09:00:00Z',
    },
    {
      id: 3,
      user_id: CURATOR2_UUID,
      role: StaffRole.Curator,
      full_name: 'Анна Соколова',
      email: 'curator2@funnel.ru',
      is_active: true,
      created_at: '2026-11-05T09:00:00Z',
    },
  ];

  const funnel_steps: FunnelStep[] = [
    {
      id: 1,
      step_order: 1,
      slug: 'lead-magnet',
      title: 'Бесплатный гайд и регистрация в воронку',
      description: 'Сбор контактов, фиксация UTM-меток и мгновенная выдача стартового материала',
      step_type: FunnelStepType.LeadMagnet,
      is_active: true,
      user_id: SYSTEM_USER_ID,
      created_at: '2026-11-01T09:00:00Z',
    },
    {
      id: 2,
      step_order: 2,
      slug: 'warmup-video',
      title: 'Видео-разбор системы запуска',
      description: 'Прогревающий шаг с кейсами и серией автоматических касаний',
      step_type: FunnelStepType.Page,
      is_active: true,
      user_id: SYSTEM_USER_ID,
      created_at: '2026-11-01T09:05:00Z',
    },
    {
      id: 3,
      step_order: 3,
      slug: 'consultation',
      title: 'Запись на диагностическую консультацию',
      description: 'Выбор свободного временного слота с куратором без двойной брони',
      step_type: FunnelStepType.Consultation,
      is_active: true,
      user_id: SYSTEM_USER_ID,
      created_at: '2026-11-01T09:10:00Z',
    },
    {
      id: 4,
      step_order: 4,
      slug: 'core-offer',
      title: 'Оформление заказа и оплата участия',
      description: 'Переход на основной тариф и подтверждение оплаты через вебхук',
      step_type: FunnelStepType.CoreOffer,
      is_active: true,
      user_id: SYSTEM_USER_ID,
      created_at: '2026-11-01T09:15:00Z',
    },
  ];

  const contacts: Contact[] = [
    {
      id: 1,
      full_name: 'Сергей Морозов',
      email: 's.morozov@mail.ru',
      phone: '+7 (916) 442-10-81',
      telegram_username: '@smorozov_biz',
      telegram_chat_id: '482910311',
      utm_source: 'telegram',
      utm_campaign: 'start_dec',
      user_id: SYSTEM_USER_ID,
      created_at: '2026-12-03T10:20:00Z',
    },
    {
      id: 2,
      full_name: 'Марина Белова',
      email: 'm.belova@inbox.ru',
      phone: '+7 (903) 718-55-02',
      telegram_username: '@marina_bel',
      telegram_chat_id: '519023488',
      utm_source: 'vk_ads',
      utm_campaign: 'lead_magnet_v2',
      user_id: SYSTEM_USER_ID,
      created_at: '2026-12-04T14:15:00Z',
    },
    {
      id: 3,
      full_name: 'Игорь Тихонов',
      email: 'i.tikhonov@yandex.ru',
      phone: '+7 (921) 833-19-40',
      telegram_username: '@igor_tikhonov',
      telegram_chat_id: '390112455',
      utm_source: 'direct',
      utm_campaign: null,
      user_id: SYSTEM_USER_ID,
      created_at: '2026-12-04T18:05:00Z',
    },
    {
      id: 4,
      full_name: 'Ольга Назарова',
      email: 'o.nazarova@gmail.com',
      phone: '+7 (985) 204-77-15',
      telegram_username: '@olga_naz',
      telegram_chat_id: null,
      utm_source: 'youtube',
      utm_campaign: 'video_case',
      user_id: SYSTEM_USER_ID,
      created_at: '2026-12-05T08:10:00Z',
    },
  ];

  const leads: Lead[] = [
    {
      id: 1,
      contact_id: 1,
      current_step_id: 4,
      curator_id: CURATOR1_UUID,
      status: LeadStatus.Converted,
      source: 'web_funnel',
      notes: 'Прошёл видео-разбор, оплатил тариф Бизнес после созвона',
      user_id: SYSTEM_USER_ID,
      created_at: '2026-12-03T10:20:00Z',
      updated_at: '2026-12-04T11:30:00Z',
    },
    {
      id: 2,
      contact_id: 2,
      current_step_id: 3,
      curator_id: CURATOR1_UUID,
      status: LeadStatus.ConsultationBooked,
      source: 'web_funnel',
      notes: 'Записалась на диагностику, интересуется автоматизацией прогрева',
      user_id: SYSTEM_USER_ID,
      created_at: '2026-12-04T14:15:00Z',
      updated_at: '2026-12-04T15:00:00Z',
    },
    {
      id: 3,
      contact_id: 3,
      current_step_id: 2,
      curator_id: CURATOR2_UUID,
      status: LeadStatus.InProgress,
      source: 'web_funnel',
      notes: 'Изучает видео-разбор, ждём отклик на 2-е сообщение прогрева',
      user_id: SYSTEM_USER_ID,
      created_at: '2026-12-04T18:05:00Z',
      updated_at: '2026-12-04T18:05:00Z',
    },
    {
      id: 4,
      contact_id: 4,
      current_step_id: 1,
      curator_id: null,
      status: LeadStatus.New,
      source: 'web_funnel',
      notes: 'Новая заявка с лендинга — свободный лид для взятия в работу',
      user_id: SYSTEM_USER_ID,
      created_at: '2026-12-05T08:10:00Z',
      updated_at: '2026-12-05T08:10:00Z',
    },
  ];

  const warmup_messages: WarmupMessage[] = [
    {
      id: 1,
      funnel_step_id: 1,
      delay_minutes: 0,
      channel: WarmupChannel.Telegram,
      subject: 'Приветствие и материалы',
      body: 'Добро пожаловать! Ваш стартовый гайд открыт. Если появятся вопросы, запишитесь на разбор с куратором.',
      is_active: true,
      user_id: SYSTEM_USER_ID,
      created_at: '2026-11-01T09:20:00Z',
    },
    {
      id: 2,
      funnel_step_id: 2,
      delay_minutes: 60,
      channel: WarmupChannel.Telegram,
      subject: 'Приглашение на консультацию',
      body: 'Успели посмотреть видео-разбор? Выберите удобный слот на 20-минутную консультацию с куратором.',
      is_active: true,
      user_id: SYSTEM_USER_ID,
      created_at: '2026-11-01T09:25:00Z',
    },
    {
      id: 3,
      funnel_step_id: 4,
      delay_minutes: 1440,
      channel: WarmupChannel.Email,
      subject: 'Специальные условия на участие',
      body: 'Напоминаем, что бронь условий по вашему тарифу действует ещё 24 часа.',
      is_active: true,
      user_id: SYSTEM_USER_ID,
      created_at: '2026-11-01T09:30:00Z',
    },
  ];

  const warmup_queue: WarmupQueueItem[] = [
    {
      id: 1,
      lead_id: 1,
      contact_id: 1,
      message_id: 1,
      scheduled_at: '2026-12-03T10:20:00Z',
      status: WarmupQueueStatus.Sent,
      sent_at: '2026-12-03T10:21:00Z',
      error_text: null,
      user_id: SYSTEM_USER_ID,
      created_at: '2026-12-03T10:20:00Z',
    },
    {
      id: 2,
      lead_id: 2,
      contact_id: 2,
      message_id: 1,
      scheduled_at: '2026-12-04T14:15:00Z',
      status: WarmupQueueStatus.Sent,
      sent_at: '2026-12-04T14:16:00Z',
      error_text: null,
      user_id: SYSTEM_USER_ID,
      created_at: '2026-12-04T14:15:00Z',
    },
    {
      id: 3,
      lead_id: 3,
      contact_id: 3,
      message_id: 2,
      scheduled_at: isoNow(-5),
      status: WarmupQueueStatus.Pending,
      sent_at: null,
      error_text: null,
      user_id: SYSTEM_USER_ID,
      created_at: '2026-12-04T18:05:00Z',
    },
    {
      id: 4,
      lead_id: 4,
      contact_id: 4,
      message_id: 1,
      scheduled_at: isoNow(-1),
      status: WarmupQueueStatus.Pending,
      sent_at: null,
      error_text: null,
      user_id: SYSTEM_USER_ID,
      created_at: '2026-12-05T08:10:00Z',
    },
  ];

  const consultations: Consultation[] = [
    {
      id: 1,
      lead_id: 2,
      contact_id: 2,
      curator_id: CURATOR1_UUID,
      scheduled_at: '2026-12-06T11:00:00Z',
      topic: 'Разбор воронки и запуск прогрева',
      status: ConsultationStatus.Confirmed,
      meeting_link: 'https://telemost.yandex.ru/j/avtovoronka-201',
      comment: 'Подготовить кейс по нише онлайн-обучения',
      user_id: SYSTEM_USER_ID,
      created_at: '2026-12-04T15:00:00Z',
    },
    {
      id: 2,
      lead_id: 1,
      contact_id: 1,
      curator_id: CURATOR1_UUID,
      scheduled_at: '2026-12-03T15:00:00Z',
      topic: 'Подбор тарифа под команду',
      status: ConsultationStatus.Completed,
      meeting_link: 'https://telemost.yandex.ru/j/avtovoronka-104',
      comment: 'Клиент принял решение на встрече',
      user_id: SYSTEM_USER_ID,
      created_at: '2026-12-03T11:00:00Z',
    },
  ];

  const orders: Order[] = [
    {
      id: 1,
      lead_id: 1,
      contact_id: 1,
      product_title: 'Тариф Бизнес — Автоворонка под ключ',
      amount: 14900,
      currency: 'RUB',
      status: OrderStatus.Paid,
      user_id: SYSTEM_USER_ID,
      created_at: '2026-12-04T11:00:00Z',
    },
    {
      id: 2,
      lead_id: 2,
      contact_id: 2,
      product_title: 'Тариф Старт — Базовая система',
      amount: 5900,
      currency: 'RUB',
      status: OrderStatus.Pending,
      user_id: SYSTEM_USER_ID,
      created_at: '2026-12-05T07:30:00Z',
    },
  ];

  const payments: Payment[] = [
    {
      id: 1,
      order_id: 1,
      amount: 14900,
      currency: 'RUB',
      provider: 'yookassa',
      external_id: 'pay_yk_90412',
      status: PaymentStatus.Succeeded,
      paid_at: '2026-12-04T11:30:00Z',
      user_id: SYSTEM_USER_ID,
      created_at: '2026-12-04T11:25:00Z',
    },
    {
      id: 2,
      order_id: 2,
      amount: 5900,
      currency: 'RUB',
      provider: 'yookassa',
      external_id: 'pay_yk_90881',
      status: PaymentStatus.Pending,
      paid_at: null,
      user_id: SYSTEM_USER_ID,
      created_at: '2026-12-05T07:31:00Z',
    },
  ];

  return {
    team_members,
    funnel_steps,
    contacts,
    leads,
    warmup_messages,
    warmup_queue,
    consultations,
    orders,
    payments,
    automation: {
      scheduleName: 'Автопрогрев лидов каждые 5 минут',
      everyMinutes: 5,
      lastRunAt: '2026-12-05T05:25:00Z',
      lastProcessed: 2,
    },
  };
}

function loadState(): FunnelState {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_PATH)) {
    const initial = createInitialState();
    fs.writeFileSync(DB_PATH, JSON.stringify(initial, null, 2), 'utf-8');
    return initial;
  }
  try {
    const raw = fs.readFileSync(DB_PATH, 'utf-8');
    return JSON.parse(raw) as FunnelState;
  } catch {
    const initial = createInitialState();
    fs.writeFileSync(DB_PATH, JSON.stringify(initial, null, 2), 'utf-8');
    return initial;
  }
}

let state: FunnelState = loadState();

function persist() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(DB_PATH, JSON.stringify(state, null, 2), 'utf-8');
}

function nextId<T extends { id: number }>(items: T[]): number {
  return items.reduce((max, item) => (item.id > max ? item.id : max), 0) + 1;
}

export function getFunnelState(): FunnelState {
  return state;
}

export function submitFunnelIntake(input: {
  full_name: string;
  email?: string;
  phone?: string;
  telegram_username?: string;
  telegram_chat_id?: string;
  utm_source?: string;
  utm_campaign?: string;
  step_slug?: string;
  curator_id?: string | null;
  consultation_at?: string;
  topic?: string;
  notes?: string;
  product_title?: string;
  amount?: number;
  currency?: string;
  user_id?: string;
}) {
  const now = isoNow();
  const ownerId = input.user_id || SYSTEM_USER_ID;

  // Double-booking check mirroring consultations_curator_slot_idx
  if (input.consultation_at && input.curator_id) {
    const targetTime = new Date(input.consultation_at).getTime();
    const conflict = state.consultations.some(
      (c) =>
        c.curator_id === input.curator_id &&
        c.status !== ConsultationStatus.Cancelled &&
        new Date(c.scheduled_at).getTime() === targetTime,
    );
    if (conflict) {
      throw new Error('Выбранное время у этого куратора уже занято. Пожалуйста, выберите другой слот.');
    }
  }

  const contact: Contact = {
    id: nextId(state.contacts),
    full_name: input.full_name.trim(),
    email: input.email?.trim() || null,
    phone: input.phone?.trim() || null,
    telegram_username: input.telegram_username?.trim() || null,
    telegram_chat_id: input.telegram_chat_id?.trim() || null,
    utm_source: input.utm_source?.trim() || 'web',
    utm_campaign: input.utm_campaign?.trim() || null,
    user_id: ownerId,
    created_at: now,
  };
  state.contacts.unshift(contact);

  const step =
    state.funnel_steps.find((s) => s.slug === input.step_slug && s.is_active) ??
    state.funnel_steps
      .filter((s) => s.is_active)
      .sort((a, b) => a.step_order - b.step_order)[0];

  const lead: Lead = {
    id: nextId(state.leads),
    contact_id: contact.id,
    current_step_id: step ? step.id : null,
    curator_id: input.curator_id || null,
    status: input.consultation_at ? LeadStatus.ConsultationBooked : LeadStatus.New,
    source: 'web_funnel',
    notes: input.notes?.trim() || null,
    user_id: ownerId,
    created_at: now,
    updated_at: now,
  };
  state.leads.unshift(lead);

  // Enqueue active warmup messages
  const activeTemplates = state.warmup_messages.filter((m) => m.is_active);
  for (const tpl of activeTemplates) {
    state.warmup_queue.unshift({
      id: nextId(state.warmup_queue),
      lead_id: lead.id,
      contact_id: contact.id,
      message_id: tpl.id,
      scheduled_at: isoNow(tpl.delay_minutes),
      status: WarmupQueueStatus.Pending,
      sent_at: null,
      error_text: null,
      user_id: ownerId,
      created_at: now,
    });
  }

  let consultation: Consultation | null = null;
  if (input.consultation_at) {
    consultation = {
      id: nextId(state.consultations),
      lead_id: lead.id,
      contact_id: contact.id,
      curator_id: input.curator_id || null,
      scheduled_at: input.consultation_at,
      topic: input.topic?.trim() || 'Диагностическая консультация по воронке',
      status: ConsultationStatus.Requested,
      meeting_link: null,
      comment: input.notes?.trim() || null,
      user_id: ownerId,
      created_at: now,
    };
    state.consultations.unshift(consultation);
  }

  let order: Order | null = null;
  let payment: Payment | null = null;
  if (input.product_title && typeof input.amount === 'number' && input.amount >= 0) {
    order = {
      id: nextId(state.orders),
      lead_id: lead.id,
      contact_id: contact.id,
      product_title: input.product_title.trim(),
      amount: input.amount,
      currency: input.currency || 'RUB',
      status: OrderStatus.Pending,
      user_id: ownerId,
      created_at: now,
    };
    state.orders.unshift(order);

    payment = {
      id: nextId(state.payments),
      order_id: order.id,
      amount: order.amount,
      currency: order.currency,
      provider: 'yookassa',
      external_id: `pay_${Date.now()}`,
      status: PaymentStatus.Pending,
      paid_at: null,
      user_id: ownerId,
      created_at: now,
    };
    state.payments.unshift(payment);
  }

  persist();
  return { contact, lead, consultation, order, payment };
}

export function updateLead(
  leadId: number,
  patch: Partial<Pick<Lead, 'status' | 'curator_id' | 'current_step_id' | 'notes'>>,
): Lead | null {
  const lead = state.leads.find((l) => l.id === leadId);
  if (!lead) return null;
  Object.assign(lead, patch, { updated_at: isoNow() });
  persist();
  return lead;
}

export function createContact(input: {
  full_name: string;
  email?: string;
  phone?: string;
  telegram_username?: string;
  telegram_chat_id?: string;
  utm_source?: string;
}): Contact {
  const contact: Contact = {
    id: nextId(state.contacts),
    full_name: input.full_name.trim(),
    email: input.email?.trim() || null,
    phone: input.phone?.trim() || null,
    telegram_username: input.telegram_username?.trim() || null,
    telegram_chat_id: input.telegram_chat_id?.trim() || null,
    utm_source: input.utm_source?.trim() || 'manual',
    utm_campaign: null,
    user_id: ADMIN_UUID,
    created_at: isoNow(),
  };
  state.contacts.unshift(contact);
  persist();
  return contact;
}

export function updateConsultation(
  id: number,
  patch: Partial<Pick<Consultation, 'status' | 'curator_id' | 'meeting_link' | 'comment' | 'scheduled_at'>>,
): Consultation | null {
  const item = state.consultations.find((c) => c.id === id);
  if (!item) return null;

  const nextCurator = patch.curator_id !== undefined ? patch.curator_id : item.curator_id;
  const nextTime = patch.scheduled_at !== undefined ? patch.scheduled_at : item.scheduled_at;
  const nextStatus = patch.status !== undefined ? patch.status : item.status;

  if (nextCurator && nextStatus !== ConsultationStatus.Cancelled) {
    const conflict = state.consultations.some(
      (c) =>
        c.id !== id &&
        c.curator_id === nextCurator &&
        c.status !== ConsultationStatus.Cancelled &&
        new Date(c.scheduled_at).getTime() === new Date(nextTime).getTime(),
    );
    if (conflict) {
      throw new Error('Этот слот у выбранного куратора уже занят.');
    }
  }

  Object.assign(item, patch);
  persist();
  return item;
}

export function createFunnelStep(input: {
  title: string;
  slug: string;
  description?: string;
  step_type: FunnelStep['step_type'];
  step_order: number;
}): FunnelStep {
  if (state.funnel_steps.some((s) => s.slug === input.slug.trim())) {
    throw new Error('Шаг с таким slug уже существует');
  }
  const step: FunnelStep = {
    id: nextId(state.funnel_steps),
    step_order: input.step_order,
    slug: input.slug.trim(),
    title: input.title.trim(),
    description: input.description?.trim() || '',
    step_type: input.step_type,
    is_active: true,
    user_id: ADMIN_UUID,
    created_at: isoNow(),
  };
  state.funnel_steps.push(step);
  state.funnel_steps.sort((a, b) => a.step_order - b.step_order);
  persist();
  return step;
}

export function updateFunnelStep(
  id: number,
  patch: Partial<Pick<FunnelStep, 'title' | 'description' | 'is_active' | 'step_order' | 'step_type'>>,
): FunnelStep | null {
  const step = state.funnel_steps.find((s) => s.id === id);
  if (!step) return null;
  Object.assign(step, patch);
  state.funnel_steps.sort((a, b) => a.step_order - b.step_order);
  persist();
  return step;
}

export function createWarmupMessage(input: {
  funnel_step_id: number | null;
  delay_minutes: number;
  channel: WarmupMessage['channel'];
  subject?: string;
  body: string;
}): WarmupMessage {
  const msg: WarmupMessage = {
    id: nextId(state.warmup_messages),
    funnel_step_id: input.funnel_step_id,
    delay_minutes: Math.max(0, Number(input.delay_minutes) || 0),
    channel: input.channel,
    subject: input.subject?.trim() || null,
    body: input.body.trim(),
    is_active: true,
    user_id: ADMIN_UUID,
    created_at: isoNow(),
  };
  state.warmup_messages.push(msg);
  persist();
  return msg;
}

export function updateWarmupMessage(
  id: number,
  patch: Partial<Pick<WarmupMessage, 'is_active' | 'body' | 'subject' | 'delay_minutes' | 'channel'>>,
): WarmupMessage | null {
  const msg = state.warmup_messages.find((m) => m.id === id);
  if (!msg) return null;
  Object.assign(msg, patch);
  persist();
  return msg;
}

export function runWarmupWorker(): { processed: number; sent: number } {
  const nowMs = Date.now();
  const due = state.warmup_queue
    .filter((q) => q.status === WarmupQueueStatus.Pending && new Date(q.scheduled_at).getTime() <= nowMs)
    .slice(0, 9);

  let sent = 0;
  for (const item of due) {
    const msg = state.warmup_messages.find((m) => m.id === item.message_id);
    const contact = state.contacts.find((c) => c.id === item.contact_id);
    if (!msg || !contact) {
      item.status = WarmupQueueStatus.Failed;
      item.error_text = 'Шаблон или контакт не найден';
      continue;
    }

    if (msg.channel === WarmupChannel.Telegram && !contact.telegram_chat_id && !contact.telegram_username) {
      item.status = WarmupQueueStatus.Failed;
      item.error_text = 'Не указан Telegram контакта';
    } else {
      item.status = WarmupQueueStatus.Sent;
      item.sent_at = isoNow();
      item.error_text = null;
      sent++;
    }
  }

  state.automation.lastRunAt = isoNow();
  state.automation.lastProcessed = due.length;
  persist();
  return { processed: due.length, sent };
}

export function processPaymentWebhook(input: {
  order_id: number;
  amount?: number;
  status?: 'succeeded' | 'failed';
  provider?: string;
}): { order: Order; payment: Payment } | null {
  const order = state.orders.find((o) => o.id === input.order_id);
  if (!order) return null;

  const now = isoNow();
  const succeeded = input.status !== 'failed';

  let payment = state.payments.find((p) => p.order_id === order.id);
  if (payment) {
    payment.status = succeeded ? PaymentStatus.Succeeded : PaymentStatus.Failed;
    payment.paid_at = succeeded ? now : null;
  } else {
    payment = {
      id: nextId(state.payments),
      order_id: order.id,
      amount: input.amount ?? order.amount,
      currency: order.currency,
      provider: input.provider || 'webhook',
      external_id: `pay_wh_${Date.now()}`,
      status: succeeded ? PaymentStatus.Succeeded : PaymentStatus.Failed,
      paid_at: succeeded ? now : null,
      user_id: order.user_id,
      created_at: now,
    };
    state.payments.unshift(payment);
  }

  if (succeeded) {
    order.status = OrderStatus.Paid;
    if (order.lead_id) {
      const lead = state.leads.find((l) => l.id === order.lead_id);
      if (lead) {
        lead.status = LeadStatus.Converted;
        lead.updated_at = now;
      }
    }
  }

  persist();
  return { order, payment };
}

export function upsertTeamMember(input: {
  full_name: string;
  email: string;
  role: StaffRoleType;
  is_active?: boolean;
}): TeamMember {
  const existing = state.team_members.find(
    (m) => m.email.toLowerCase() === input.email.trim().toLowerCase(),
  );
  if (existing) {
    existing.full_name = input.full_name.trim();
    existing.role = input.role;
    if (typeof input.is_active === 'boolean') {
      existing.is_active = input.is_active;
    }
    persist();
    return existing;
  }

  const member: TeamMember = {
    id: nextId(state.team_members),
    user_id: `44444444-4444-4444-8444-${String(Date.now()).slice(-12).padStart(12, '0')}`,
    role: input.role,
    full_name: input.full_name.trim(),
    email: input.email.trim(),
    is_active: input.is_active ?? true,
    created_at: isoNow(),
  };
  state.team_members.push(member);
  persist();
  return member;
}
