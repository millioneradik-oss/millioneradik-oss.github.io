import { Play, Plus, X } from 'lucide-react';
import { useState } from 'react';
import {
  FunnelStepType,
  StaffRole,
  WarmupChannel,
  WarmupQueueStatus,
  type FunnelState,
  type FunnelStep,
  type TeamMember,
  type WarmupMessage,
} from '../types/funnel.ts';
import {
  formatDateTime,
  formatDelayMinutes,
  getRoleLabel,
  getStepTypeLabel,
  getWarmupChannelLabel,
  getWarmupQueueStatusLabel,
} from '../lib/funnelUtils.ts';

interface FunnelStepsViewProps {
  state: FunnelState;
  currentMember: TeamMember;
  onCreateStep: (payload: {
    title: string;
    slug: string;
    description?: string;
    step_type: FunnelStep['step_type'];
    step_order: number;
  }) => Promise<void>;
  onToggleStepActive: (step: FunnelStep) => Promise<void>;
}

export function FunnelStepsView({
  state,
  currentMember,
  onCreateStep,
  onToggleStepActive,
}: FunnelStepsViewProps) {
  const isAdmin = currentMember.role === StaffRole.Admin;
  const [modalOpen, setModalOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [stepType, setStepType] = useState<FunnelStepType>(FunnelStepType.Page);
  const [stepOrder, setStepOrder] = useState(state.funnel_steps.length + 1);
  const [description, setDescription] = useState('');
  const [error, setError] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || !slug.trim()) return;
    setError('');
    try {
      await onCreateStep({
        title: title.trim(),
        slug: slug.trim().toLowerCase().replace(/\s+/g, '-'),
        description: description.trim(),
        step_type: stepType,
        step_order: stepOrder,
      });
      setTitle('');
      setSlug('');
      setDescription('');
      setModalOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ошибка добавления шага');
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="text-sm text-slate-600">
          Шаги публичной воронки. Активные шаги видны гостям сайта, редактирование доступно
          Администратору.
        </p>
        {isAdmin && (
          <button
            type="button"
            onClick={() => {
              setStepOrder(state.funnel_steps.length + 1);
              setModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-zinc-950 bg-amber-500 hover:bg-amber-400 rounded-lg whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            Добавить шаг
          </button>
        )}
      </div>

      <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
        {state.funnel_steps.map((step) => (
          <div
            key={step.id}
            className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          >
            <div className="space-y-1 min-w-0">
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <span className="font-mono font-semibold text-slate-800 tabular-nums">
                  0{step.step_order}
                </span>
                <span aria-hidden="true">·</span>
                <span>{getStepTypeLabel(step.step_type)}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono">{step.slug}</span>
              </div>
              <div className="text-base font-semibold text-slate-900">{step.title}</div>
              {step.description && (
                <div className="text-xs text-slate-600">{step.description}</div>
              )}
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <span
                className={`text-xs font-medium ${
                  step.is_active ? 'text-emerald-700' : 'text-slate-400'
                }`}
              >
                {step.is_active ? 'Активен в воронке' : 'Скрыт'}
              </span>
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => onToggleStepActive(step)}
                  className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg"
                >
                  {step.is_active ? 'Скрыть' : 'Включить'}
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40">
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-md shadow-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900">Новый шаг воронки</h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-md text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {error && (
                <div className="p-3 text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg">
                  {error}
                </div>
              )}
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Название шага
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">Slug</label>
                  <input
                    type="text"
                    required
                    value={slug}
                    onChange={(e) => setSlug(e.target.value)}
                    placeholder="case-study"
                    className="w-full px-3.5 py-2 text-sm font-mono border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Порядок
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={stepOrder}
                    onChange={(e) => setStepOrder(Number(e.target.value) || 1)}
                    className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg tabular-nums"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">Тип шага</label>
                <select
                  value={stepType}
                  onChange={(e) => setStepType(e.target.value as FunnelStepType)}
                  className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg bg-white"
                >
                  <option value={FunnelStepType.LeadMagnet}>Лид-магнит</option>
                  <option value={FunnelStepType.Page}>Контентный шаг</option>
                  <option value={FunnelStepType.Tripwire}>Трипваер</option>
                  <option value={FunnelStepType.Consultation}>Консультация</option>
                  <option value={FunnelStepType.CoreOffer}>Основной оффер</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Описание
                </label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg"
                />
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
                  className="px-4 py-2 text-sm font-semibold text-zinc-950 bg-amber-500 hover:bg-amber-400 rounded-lg"
                >
                  Создать
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

interface WarmupAutomationViewProps {
  state: FunnelState;
  currentMember: TeamMember;
  onCreateWarmup: (payload: {
    funnel_step_id: number | null;
    delay_minutes: number;
    channel: WarmupMessage['channel'];
    subject?: string;
    body: string;
  }) => Promise<void>;
  onToggleWarmupActive: (msg: WarmupMessage) => Promise<void>;
  onRunWorker: () => Promise<{ processed: number; sent: number }>;
}

export function WarmupAutomationView({
  state,
  currentMember,
  onCreateWarmup,
  onToggleWarmupActive,
  onRunWorker,
}: WarmupAutomationViewProps) {
  const isAdmin = currentMember.role === StaffRole.Admin;
  const [tab, setTab] = useState<'templates' | 'queue'>('templates');
  const [modalOpen, setModalOpen] = useState(false);

  const [stepId, setStepId] = useState<string>(String(state.funnel_steps[0]?.id ?? ''));
  const [delayMinutes, setDelayMinutes] = useState(120);
  const [channel, setChannel] = useState<WarmupChannel>(WarmupChannel.Telegram);
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [workerResult, setWorkerResult] = useState('');
  const [workerError, setWorkerError] = useState('');
  const [runningWorker, setRunningWorker] = useState(false);

  async function handleRunWorker() {
    setRunningWorker(true);
    setWorkerResult('');
    setWorkerError('');
    try {
      const res = await onRunWorker();
      setWorkerResult(`Обработано: ${res.processed}, отправлено: ${res.sent}`);
    } catch (err) {
      setWorkerError(err instanceof Error ? err.message : 'Ошибка запуска воркера');
    } finally {
      setRunningWorker(false);
    }
  }

  async function handleCreateSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!body.trim()) return;
    await onCreateWarmup({
      funnel_step_id: stepId ? Number(stepId) : null,
      delay_minutes: delayMinutes,
      channel,
      subject: subject.trim(),
      body: body.trim(),
    });
    setSubject('');
    setBody('');
    setModalOpen(false);
  }

  return (
    <div className="space-y-6">
      {/* Schedule Status Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="text-xs font-medium text-slate-500">
            Расписание автоматизации · Каждые {state.automation.everyMinutes} мин
          </div>
          <div className="text-sm font-semibold text-slate-900">
            {state.automation.scheduleName}
          </div>
          <div className="text-xs text-slate-500 tabular-nums">
            Последний запуск: {formatDateTime(state.automation.lastRunAt)} · Обработано задач:{' '}
            {state.automation.lastProcessed}
          </div>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          {workerResult && (
            <span className="text-xs font-medium text-emerald-700 tabular-nums">
              {workerResult}
            </span>
          )}
          {workerError && (
            <span className="text-xs font-medium text-red-700">{workerError}</span>
          )}
          <button
            type="button"
            disabled={runningWorker}
            onClick={handleRunWorker}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-zinc-950 bg-amber-500 hover:bg-amber-400 disabled:opacity-60 rounded-lg whitespace-nowrap"
          >
            <Play className="w-3.5 h-3.5" />
            {runningWorker ? 'Отправка...' : 'Запустить воркер сейчас'}
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
          <button
            type="button"
            onClick={() => setTab('templates')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
              tab === 'templates'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Шаблоны прогрева ({state.warmup_messages.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('queue')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
              tab === 'queue'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Очередь отправки ({state.warmup_queue.length})
          </button>
        </div>

        {isAdmin && tab === 'templates' && (
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-slate-900 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            Добавить сообщение
          </button>
        )}
      </div>

      {tab === 'templates' ? (
        <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
          {state.warmup_messages.map((msg) => {
            const step = state.funnel_steps.find((s) => s.id === msg.funnel_step_id);
            return (
              <div
                key={msg.id}
                className="p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4"
              >
                <div className="space-y-1.5 max-w-2xl">
                  <div className="text-xs text-slate-500 flex items-center gap-2 flex-wrap">
                    <span className="font-semibold text-slate-800">
                      {getWarmupChannelLabel(msg.channel)}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{formatDelayMinutes(msg.delay_minutes)}</span>
                    {step && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>Шаг: {step.title}</span>
                      </>
                    )}
                  </div>
                  {msg.subject && (
                    <div className="text-sm font-semibold text-slate-900">{msg.subject}</div>
                  )}
                  <p className="text-sm text-slate-700 leading-relaxed">{msg.body}</p>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <span
                    className={`text-xs font-medium ${
                      msg.is_active ? 'text-emerald-700' : 'text-slate-400'
                    }`}
                  >
                    {msg.is_active ? 'Активно' : 'Пауза'}
                  </span>
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() => onToggleWarmupActive(msg)}
                      className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg"
                    >
                      {msg.is_active ? 'Отключить' : 'Включить'}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="py-3 px-4">Контакт</th>
                  <th className="py-3 px-4">Сообщение</th>
                  <th className="py-3 px-4">План отправки</th>
                  <th className="py-3 px-4">Статус</th>
                  <th className="py-3 px-4">Примечание</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {state.warmup_queue.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-10 text-center text-slate-500">
                      Очередь отправки пока пуста.
                    </td>
                  </tr>
                ) : (
                  state.warmup_queue.map((q) => {
                    const contact = state.contacts.find((c) => c.id === q.contact_id);
                    const msg = state.warmup_messages.find((m) => m.id === q.message_id);
                    return (
                      <tr key={q.id} className="hover:bg-slate-50/80">
                        <td className="py-3 px-4 font-medium text-slate-900">
                          {contact?.full_name ?? `Контакт #${q.contact_id}`}
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-700">
                          {msg?.subject || `Сообщение #${q.message_id}`}
                        </td>
                        <td className="py-3 px-4 font-mono text-xs text-slate-500 tabular-nums">
                          {formatDateTime(q.scheduled_at)}
                        </td>
                        <td className="py-3 px-4 text-xs font-medium">
                          <span
                            className={
                              q.status === WarmupQueueStatus.Sent
                                ? 'text-emerald-700'
                                : q.status === WarmupQueueStatus.Failed
                                  ? 'text-red-700'
                                  : 'text-amber-700'
                            }
                          >
                            {getWarmupQueueStatusLabel(q.status)}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-500">
                          {q.error_text ||
                            (q.sent_at ? `Отправлено ${formatDateTime(q.sent_at)}` : '—')}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40">
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-md shadow-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900">Новое сообщение прогрева</h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-md text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreateSubmit} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">Канал</label>
                  <select
                    value={channel}
                    onChange={(e) => setChannel(e.target.value as WarmupChannel)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
                  >
                    <option value={WarmupChannel.Telegram}>Telegram</option>
                    <option value={WarmupChannel.Email}>Email</option>
                    <option value={WarmupChannel.Web}>Веб-уведомление</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Задержка (мин)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={delayMinutes}
                    onChange={(e) => setDelayMinutes(Number(e.target.value) || 0)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg tabular-nums"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Шаг воронки
                </label>
                <select
                  value={stepId}
                  onChange={(e) => setStepId(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
                >
                  {state.funnel_steps.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.step_order}. {s.title}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">Тема</label>
                <input
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Текст сообщения
                </label>
                <textarea
                  rows={4}
                  required
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg"
                />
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
                  className="px-4 py-2 text-sm font-semibold text-zinc-950 bg-amber-500 hover:bg-amber-400 rounded-lg"
                >
                  Сохранить
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

interface TeamAndIntegrationViewProps {
  state: FunnelState;
  engineUrl: string;
  onUpsertMember: (payload: {
    user_id?: string;
    full_name: string;
    email: string;
    role: StaffRole;
    is_active?: boolean;
  }) => Promise<void>;
}

export function TeamAndIntegrationView({
  state,
  engineUrl,
  onUpsertMember,
}: TeamAndIntegrationViewProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [targetUserId, setTargetUserId] = useState('');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<StaffRole>(StaffRole.Curator);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!targetUserId.trim() || !fullName.trim() || !email.trim()) return;
    setSaving(true);
    setError('');
    try {
      await onUpsertMember({
        user_id: targetUserId.trim(),
        full_name: fullName.trim(),
        email: email.trim(),
        role,
        is_active: true,
      });
      setTargetUserId('');
      setFullName('');
      setEmail('');
      setModalOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось сохранить сотрудника');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900">Команда и роли доступа</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            По правилам RLS публичный GET /rest/v1/team_members возвращает только ваш собственный
            профиль. Новых кураторов и админов добавляйте по их UUID после регистрации.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setError('');
            setModalOpen(true);
          }}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-zinc-950 bg-amber-500 hover:bg-amber-400 rounded-lg whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          Назначить сотрудника
        </button>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                <th className="py-3 px-4">Сотрудник</th>
                <th className="py-3 px-4">User ID</th>
                <th className="py-3 px-4">Роль</th>
                <th className="py-3 px-4">Статус</th>
                <th className="py-3 px-4 text-right">Действие</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {state.team_members.map((m) => (
                <tr key={m.user_id} className="hover:bg-slate-50/80">
                  <td className="py-3 px-4">
                    <div className="font-medium text-slate-900">{m.full_name}</div>
                    <div className="text-xs text-slate-500">{m.email}</div>
                  </td>
                  <td className="py-3 px-4 font-mono text-xs text-slate-500 tabular-nums">
                    {m.user_id}
                  </td>
                  <td className="py-3 px-4 text-xs font-medium text-slate-800">
                    {getRoleLabel(m.role)}
                  </td>
                  <td className="py-3 px-4 text-xs font-medium">
                    <span className={m.is_active ? 'text-emerald-700' : 'text-slate-400'}>
                      {m.is_active ? 'Активен' : 'Отключён'}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right">
                    <button
                      type="button"
                      onClick={() =>
                        onUpsertMember({
                          user_id: m.user_id,
                          full_name: m.full_name,
                          email: m.email,
                          role: m.role === StaffRole.Admin ? StaffRole.Curator : StaffRole.Admin,
                          is_active: m.is_active,
                        })
                      }
                      className="text-xs font-medium text-amber-700 hover:text-amber-800"
                    >
                      Сделать {m.role === StaffRole.Admin ? 'куратором' : 'админом'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Dev Engine Endpoints Summary */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              Подключённый бэкенд Dev Engine
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Все запросы авторизации, REST и функций проксируются на {engineUrl}.
            </p>
          </div>
          <span className="text-xs font-medium text-emerald-700">Соединение активно</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg space-y-1">
            <div className="font-mono font-semibold text-slate-900">POST /functions/v1/funnel-intake</div>
            <div className="text-slate-600">
              Приём заявок с веб-воронки, постановка прогрева в очередь и уведомление в Telegram.
            </div>
          </div>
          <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg space-y-1">
            <div className="font-mono font-semibold text-slate-900">POST /functions/v1/warmup-worker</div>
            <div className="text-slate-600">
              Обработчик расписания (каждые 5 мин) для отправки сообщений из warmup_queue.
            </div>
          </div>
          <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg space-y-1">
            <div className="font-mono font-semibold text-slate-900">POST /functions/v1/payment-webhook</div>
            <div className="text-slate-600">
              Обработка вебхуков оплаты по секрету PAYMENT_WEBHOOK_SECRET или токену админа.
            </div>
          </div>
          <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg space-y-1">
            <div className="font-mono font-semibold text-slate-900">GET/POST /functions/v1/staff-manage</div>
            <div className="text-slate-600">
              Проверка своей роли и назначение ролей admin / curator (только авторизованному админу).
            </div>
          </div>
        </div>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40">
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-md shadow-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900">Назначить сотрудника</h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-md text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {error && (
                <div className="p-3 text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg">
                  {error}
                </div>
              )}
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  User ID (UUID после регистрации)
                </label>
                <input
                  type="text"
                  required
                  value={targetUserId}
                  onChange={(e) => setTargetUserId(e.target.value)}
                  placeholder="00000000-0000-0000-0000-000000000000"
                  className="w-full px-3.5 py-2 text-xs font-mono border border-slate-200 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">ФИО</label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Мария Орлова"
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
                  placeholder="curator@company.ru"
                  className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">Роль</label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value as StaffRole)}
                  className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg bg-white"
                >
                  <option value={StaffRole.Curator}>Куратор</option>
                  <option value={StaffRole.Admin}>Администратор</option>
                </select>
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
                  className="px-4 py-2 text-sm font-semibold text-zinc-950 bg-amber-500 hover:bg-amber-400 disabled:opacity-60 rounded-lg"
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
