import { Plus, Search, ShieldCheck, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  ConsultationStatus,
  LeadStatus,
  OrderStatus,
  PaymentStatus,
  StaffRole,
  type Consultation,
  type FunnelState,
  type Lead,
  type TeamMember,
} from '../types/funnel.ts';
import {
  formatDateTime,
  formatRub,
  getConsultationStatusLabel,
  getLeadStatusLabel,
  getLeadStatusTone,
  getOrderStatusLabel,
  getPaymentStatusLabel,
} from '../lib/funnelUtils.ts';

interface LeadsViewProps {
  state: FunnelState;
  currentMember: TeamMember;
  onUpdateLead: (
    leadId: number,
    patch: Partial<Pick<Lead, 'status' | 'curator_id' | 'current_step_id' | 'notes'>>,
  ) => Promise<void>;
}

const LEAD_STATUS_OPTIONS: LeadStatus[] = [
  LeadStatus.New,
  LeadStatus.InProgress,
  LeadStatus.Qualified,
  LeadStatus.ConsultationBooked,
  LeadStatus.Converted,
  LeadStatus.Lost,
];

export function LeadsView({ state, currentMember, onUpdateLead }: LeadsViewProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | LeadStatus>('all');

  const visibleLeads = useMemo(() => {
    const isAdmin = currentMember.role === StaffRole.Admin;
    return state.leads.filter((lead) => {
      if (!isAdmin && lead.curator_id !== null && lead.curator_id !== currentMember.user_id) {
        return false;
      }
      if (statusFilter !== 'all' && lead.status !== statusFilter) return false;
      const contact = state.contacts.find((c) => c.id === lead.contact_id);
      const q = search.trim().toLowerCase();
      if (!q) return true;
      return (
        (contact?.full_name ?? '').toLowerCase().includes(q) ||
        (contact?.email ?? '').toLowerCase().includes(q) ||
        (contact?.phone ?? '').toLowerCase().includes(q) ||
        (contact?.telegram_username ?? '').toLowerCase().includes(q)
      );
    });
  }, [state.leads, state.contacts, currentMember, statusFilter, search]);

  const paidSum = state.orders
    .filter((o) => o.status === OrderStatus.Paid)
    .reduce((sum, o) => sum + Number(o.amount), 0);

  const curators = state.team_members.filter((m) => m.is_active);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500">Видимых лидов</div>
          <div className="text-2xl font-display font-bold text-slate-900 mt-1 tabular-nums">
            {visibleLeads.length}
          </div>
          <div className="text-xs text-slate-500 mt-1">
            {currentMember.role === StaffRole.Admin
              ? 'Полный доступ администратора'
              : 'Свободные и закреплённые за вами'}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500">Консультаций</div>
          <div className="text-2xl font-display font-bold text-slate-900 mt-1 tabular-nums">
            {state.consultations.filter((c) => c.status !== ConsultationStatus.Cancelled).length}
          </div>
          <div className="text-xs text-slate-500 mt-1">Активных записей в календаре</div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500">Оплачено заказов</div>
          <div className="text-2xl font-display font-bold text-slate-900 mt-1 tabular-nums">
            {formatRub(paidSum)}
          </div>
          <div className="text-xs text-slate-500 mt-1 tabular-nums">
            Успешных транзакций: {state.payments.filter((p) => p.status === PaymentStatus.Succeeded).length}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500">Очередь прогрева</div>
          <div className="text-2xl font-display font-bold text-slate-900 mt-1 tabular-nums">
            {state.warmup_queue.filter((q) => q.status === 'pending').length}
          </div>
          <div className="text-xs text-slate-500 mt-1 tabular-nums">
            Отправлено: {state.warmup_queue.filter((q) => q.status === 'sent').length}
          </div>
        </div>
      </div>

      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Поиск по имени, телефону, Telegram..."
            className="w-full pl-10 pr-4 py-2 text-sm bg-white border border-zinc-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-600"
          />
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto">
          <button
            type="button"
            onClick={() => setStatusFilter('all')}
            className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              statusFilter === 'all'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Все
          </button>
          {LEAD_STATUS_OPTIONS.map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                statusFilter === st
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {getLeadStatusLabel(st)}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                <th className="py-3 px-4">Лид / Контакт</th>
                <th className="py-3 px-4">Текущий шаг</th>
                <th className="py-3 px-4">Куратор</th>
                <th className="py-3 px-4">Статус</th>
                <th className="py-3 px-4 text-right">Создан</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {visibleLeads.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-slate-500">
                    Подходящие лиды не найдены.
                  </td>
                </tr>
              ) : (
                visibleLeads.map((lead) => {
                  const contact = state.contacts.find((c) => c.id === lead.contact_id);
                  const step = state.funnel_steps.find((s) => s.id === lead.current_step_id);
                  return (
                    <tr key={lead.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-4">
                        <div className="font-medium text-slate-900">
                          {contact?.full_name ?? `Контакт #${lead.contact_id}`}
                        </div>
                        <div className="text-xs text-slate-500">
                          {[contact?.phone, contact?.telegram_username, contact?.email]
                            .filter(Boolean)
                            .join(' · ') || 'Без контактов'}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <select
                          value={lead.current_step_id ?? ''}
                          onChange={(e) =>
                            onUpdateLead(lead.id, {
                              current_step_id: e.target.value ? Number(e.target.value) : null,
                            })
                          }
                          aria-label="Текущий шаг воронки"
                          className="px-2.5 py-1 text-xs bg-slate-50 border border-slate-200 rounded-md text-slate-800 max-w-[200px]"
                        >
                          <option value="">Без шага</option>
                          {state.funnel_steps.map((s) => (
                            <option key={s.id} value={s.id}>
                              {s.step_order}. {s.title}
                            </option>
                          ))}
                        </select>
                        {step && (
                          <div className="text-[11px] text-slate-400 mt-0.5">{step.slug}</div>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        <select
                          value={lead.curator_id ?? ''}
                          onChange={(e) =>
                            onUpdateLead(lead.id, {
                              curator_id: e.target.value || null,
                            })
                          }
                          aria-label="Назначенный куратор"
                          className="px-2.5 py-1 text-xs bg-slate-50 border border-slate-200 rounded-md text-slate-800"
                        >
                          <option value="">Свободный лид</option>
                          {curators.map((c) => (
                            <option key={c.user_id} value={c.user_id}>
                              {c.full_name}
                            </option>
                          ))}
                          {lead.curator_id &&
                            !curators.some((c) => c.user_id === lead.curator_id) && (
                              <option value={lead.curator_id}>
                                Куратор ({lead.curator_id.slice(0, 8)}…)
                              </option>
                            )}
                        </select>
                      </td>
                      <td className="py-3 px-4">
                        <select
                          value={lead.status}
                          onChange={(e) =>
                            onUpdateLead(lead.id, { status: e.target.value as LeadStatus })
                          }
                          aria-label="Статус лида"
                          className={`px-2.5 py-1 text-xs font-medium bg-slate-50 border border-slate-200 rounded-md ${getLeadStatusTone(
                            lead.status,
                          )}`}
                        >
                          {LEAD_STATUS_OPTIONS.map((st) => (
                            <option key={st} value={st} className="text-slate-900">
                              {getLeadStatusLabel(st)}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="py-3 px-4 text-right text-xs font-mono text-slate-500 tabular-nums whitespace-nowrap">
                        {formatDateTime(lead.created_at)}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

interface ContactsViewProps {
  state: FunnelState;
  onCreateContact: (payload: {
    full_name: string;
    email?: string;
    phone?: string;
    telegram_username?: string;
    telegram_chat_id?: string;
    utm_source?: string;
  }) => Promise<void>;
}

export function ContactsView({ state, onCreateContact }: ContactsViewProps) {
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [tgUser, setTgUser] = useState('');
  const [tgChatId, setTgChatId] = useState('');
  const [saving, setSaving] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return state.contacts;
    return state.contacts.filter(
      (c) =>
        c.full_name.toLowerCase().includes(q) ||
        (c.email ?? '').toLowerCase().includes(q) ||
        (c.phone ?? '').toLowerCase().includes(q) ||
        (c.telegram_username ?? '').toLowerCase().includes(q),
    );
  }, [state.contacts, search]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!fullName.trim()) return;
    setSaving(true);
    try {
      await onCreateContact({
        full_name: fullName.trim(),
        phone: phone.trim(),
        email: email.trim(),
        telegram_username: tgUser.trim(),
        telegram_chat_id: tgChatId.trim(),
      });
      setFullName('');
      setPhone('');
      setEmail('');
      setTgUser('');
      setTgChatId('');
      setModalOpen(false);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Поиск по базе контактов..."
            className="w-full pl-10 pr-4 py-2 text-sm bg-white border border-slate-200 rounded-lg"
          />
        </div>
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-zinc-950 bg-amber-500 hover:bg-amber-400 rounded-lg whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          Добавить контакт
        </button>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                <th className="py-3 px-4">Имя</th>
                <th className="py-3 px-4">Телефон · Email</th>
                <th className="py-3 px-4">Telegram</th>
                <th className="py-3 px-4">UTM-метка</th>
                <th className="py-3 px-4 text-right">Добавлен</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-slate-500">
                    Контакты пока не добавлены.
                  </td>
                </tr>
              ) : (
                filtered.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50/80">
                    <td className="py-3 px-4 font-medium text-slate-900">{c.full_name}</td>
                    <td className="py-3 px-4 text-xs text-slate-600">
                      <div>{c.phone || '—'}</div>
                      <div className="text-slate-400">{c.email || '—'}</div>
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-700">
                      <div>{c.telegram_username || '—'}</div>
                      {c.telegram_chat_id && (
                        <div className="font-mono text-[11px] text-slate-400 tabular-nums">
                          chat_id: {c.telegram_chat_id}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-500">
                      {[c.utm_source, c.utm_campaign].filter(Boolean).join(' / ') || 'direct'}
                    </td>
                    <td className="py-3 px-4 text-right text-xs font-mono text-slate-500 tabular-nums">
                      {formatDateTime(c.created_at)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40">
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-md shadow-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900">Новый контакт</h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-md text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">ФИО</label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Телефон
                  </label>
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">Email</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Telegram
                  </label>
                  <input
                    type="text"
                    value={tgUser}
                    onChange={(e) => setTgUser(e.target.value)}
                    placeholder="@username"
                    className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Chat ID
                  </label>
                  <input
                    type="text"
                    value={tgChatId}
                    onChange={(e) => setTgChatId(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm font-mono border border-slate-200 rounded-lg"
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
                  disabled={saving}
                  className="px-4 py-2 text-sm font-semibold text-zinc-950 bg-amber-500 hover:bg-amber-400 rounded-lg"
                >
                  {saving ? 'Сохранение...' : 'Сохранить'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

interface ConsultationsViewProps {
  state: FunnelState;
  currentMember: TeamMember;
  onUpdateConsultation: (
    id: number,
    patch: Partial<Pick<Consultation, 'status' | 'curator_id' | 'meeting_link'>>,
  ) => Promise<void>;
}

export function ConsultationsView({
  state,
  currentMember,
  onUpdateConsultation,
}: ConsultationsViewProps) {
  const [errorBanner, setErrorBanner] = useState('');

  const visible = useMemo(() => {
    const isAdmin = currentMember.role === StaffRole.Admin;
    return state.consultations.filter(
      (c) => isAdmin || c.curator_id === null || c.curator_id === currentMember.user_id,
    );
  }, [state.consultations, currentMember]);

  async function handleUpdate(
    id: number,
    patch: Partial<Pick<Consultation, 'status' | 'curator_id' | 'meeting_link'>>,
  ) {
    setErrorBanner('');
    try {
      await onUpdateConsultation(id, patch);
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Конфликт расписания');
    }
  }

  return (
    <div className="space-y-5">
      {errorBanner && (
        <div className="p-3.5 text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-xl">
          {errorBanner}
        </div>
      )}

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                <th className="py-3 px-4">Дата и время</th>
                <th className="py-3 px-4">Клиент и тема</th>
                <th className="py-3 px-4">Куратор</th>
                <th className="py-3 px-4">Статус</th>
                <th className="py-3 px-4">Ссылка на встречу</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {visible.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-slate-500">
                    Записей на консультацию пока нет.
                  </td>
                </tr>
              ) : (
                visible.map((c) => {
                  const contact = state.contacts.find((ct) => ct.id === c.contact_id);
                  return (
                    <tr key={c.id} className="hover:bg-slate-50/80">
                      <td className="py-3 px-4 font-mono text-xs text-slate-900 tabular-nums whitespace-nowrap">
                        {formatDateTime(c.scheduled_at)}
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-medium text-slate-900">
                          {contact?.full_name ?? `Контакт #${c.contact_id}`}
                        </div>
                        <div className="text-xs text-slate-500">{c.topic}</div>
                      </td>
                      <td className="py-3 px-4">
                        <select
                          value={c.curator_id ?? ''}
                          onChange={(e) =>
                            handleUpdate(c.id, { curator_id: e.target.value || null })
                          }
                          className="px-2.5 py-1 text-xs bg-slate-50 border border-slate-200 rounded-md"
                        >
                          <option value="">Не назначен</option>
                          {state.team_members
                            .filter((m) => m.is_active)
                            .map((m) => (
                              <option key={m.user_id} value={m.user_id}>
                                {m.full_name}
                              </option>
                            ))}
                          {c.curator_id &&
                            !state.team_members.some((m) => m.user_id === c.curator_id) && (
                              <option value={c.curator_id}>
                                Куратор ({c.curator_id.slice(0, 8)}…)
                              </option>
                            )}
                        </select>
                      </td>
                      <td className="py-3 px-4">
                        <select
                          value={c.status}
                          onChange={(e) =>
                            handleUpdate(c.id, { status: e.target.value as ConsultationStatus })
                          }
                          className="px-2.5 py-1 text-xs font-medium bg-slate-50 border border-slate-200 rounded-md"
                        >
                          {Object.values(ConsultationStatus).map((st) => (
                            <option key={st} value={st}>
                              {getConsultationStatusLabel(st)}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="py-3 px-4">
                        <input
                          type="text"
                          defaultValue={c.meeting_link ?? ''}
                          onBlur={(e) => {
                            if (e.target.value !== (c.meeting_link ?? '')) {
                              void handleUpdate(c.id, { meeting_link: e.target.value });
                            }
                          }}
                          placeholder="https://telemost..."
                          className="w-48 px-2.5 py-1 text-xs font-mono bg-slate-50 border border-slate-200 rounded-md"
                        />
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

interface OrdersPaymentsViewProps {
  state: FunnelState;
  currentMember: TeamMember;
  onConfirmPaymentWebhook: (orderId: number, amount: number) => Promise<void>;
}

export function OrdersPaymentsView({
  state,
  currentMember,
  onConfirmPaymentWebhook,
}: OrdersPaymentsViewProps) {
  const [tab, setTab] = useState<'orders' | 'payments'>('orders');
  const isAdmin = currentMember.role === StaffRole.Admin;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
          <button
            type="button"
            onClick={() => setTab('orders')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
              tab === 'orders'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Заказы ({state.orders.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('payments')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
              tab === 'payments'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Оплаты ({state.payments.length})
          </button>
        </div>

        {!isAdmin && (
          <div className="text-xs text-slate-500">
            Просмотр транзакций. Подтверждение оплат доступно только Администратору.
          </div>
        )}
      </div>

      {tab === 'orders' ? (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="py-3 px-4">Заказ</th>
                  <th className="py-3 px-4">Клиент</th>
                  <th className="py-3 px-4 text-right">Сумма</th>
                  <th className="py-3 px-4">Статус</th>
                  <th className="py-3 px-4 text-right">Дата</th>
                  <th className="py-3 px-4 text-right">Действие</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {state.orders.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-slate-500">
                      Заказов пока нет.
                    </td>
                  </tr>
                ) : (
                  state.orders.map((ord) => {
                    const contact = state.contacts.find((c) => c.id === ord.contact_id);
                    return (
                      <tr key={ord.id} className="hover:bg-slate-50/80">
                        <td className="py-3 px-4">
                          <div className="font-medium text-slate-900">{ord.product_title}</div>
                          <div className="text-xs font-mono text-slate-400 tabular-nums">
                            #{ord.id}
                          </div>
                        </td>
                        <td className="py-3 px-4 text-slate-700">
                          {contact?.full_name ?? `Контакт #${ord.contact_id}`}
                        </td>
                        <td className="py-3 px-4 text-right font-mono text-xs font-semibold text-slate-900 tabular-nums">
                          {formatRub(ord.amount)}
                        </td>
                        <td className="py-3 px-4 text-xs font-medium">
                          <span
                            className={
                              ord.status === OrderStatus.Paid
                                ? 'text-emerald-700'
                                : ord.status === OrderStatus.Pending
                                  ? 'text-amber-700'
                                  : 'text-slate-500'
                            }
                          >
                            {getOrderStatusLabel(ord.status)}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right font-mono text-xs text-slate-500 tabular-nums">
                          {formatDateTime(ord.created_at)}
                        </td>
                        <td className="py-3 px-4 text-right">
                          {isAdmin && ord.status === OrderStatus.Pending ? (
                            <button
                              type="button"
                              onClick={() => onConfirmPaymentWebhook(ord.id, ord.amount)}
                              className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 hover:text-emerald-800 whitespace-nowrap"
                            >
                              <ShieldCheck className="w-3.5 h-3.5" />
                              Зачесть оплату
                            </button>
                          ) : (
                            <span className="text-xs text-slate-400">—</span>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="py-3 px-4">ID платежа</th>
                  <th className="py-3 px-4">Заказ</th>
                  <th className="py-3 px-4">Провайдер</th>
                  <th className="py-3 px-4 text-right">Сумма</th>
                  <th className="py-3 px-4">Статус</th>
                  <th className="py-3 px-4 text-right">Оплачен</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {state.payments.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-slate-500">
                      Платежей пока нет.
                    </td>
                  </tr>
                ) : (
                  state.payments.map((p) => (
                    <tr key={p.id} className="hover:bg-slate-50/80">
                      <td className="py-3 px-4 font-mono text-xs text-slate-700 tabular-nums">
                        {p.external_id || `#${p.id}`}
                      </td>
                      <td className="py-3 px-4 font-mono text-xs text-slate-700 tabular-nums">
                        Заказ #{p.order_id}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600">{p.provider}</td>
                      <td className="py-3 px-4 text-right font-mono text-xs font-semibold text-slate-900 tabular-nums">
                        {formatRub(p.amount)}
                      </td>
                      <td className="py-3 px-4 text-xs font-medium">
                        <span
                          className={
                            p.status === PaymentStatus.Succeeded
                              ? 'text-emerald-700'
                              : p.status === PaymentStatus.Failed
                                ? 'text-red-700'
                                : 'text-amber-700'
                          }
                        >
                          {getPaymentStatusLabel(p.status)}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs text-slate-500 tabular-nums">
                        {formatDateTime(p.paid_at)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
