import {
  ConsultationStatus,
  FunnelStepType,
  LeadStatus,
  OrderStatus,
  PaymentStatus,
  StaffRole,
  WarmupChannel,
  WarmupQueueStatus,
} from '../types/funnel.ts';

export function getLeadStatusLabel(status: LeadStatus): string {
  switch (status) {
    case LeadStatus.New:
      return 'Новый лид';
    case LeadStatus.InProgress:
      return 'В работе';
    case LeadStatus.Qualified:
      return 'Квалифицирован';
    case LeadStatus.ConsultationBooked:
      return 'Записан на встречу';
    case LeadStatus.Converted:
      return 'Оплатил';
    case LeadStatus.Lost:
      return 'Отказ';
  }
}

export function getLeadStatusTone(status: LeadStatus): string {
  switch (status) {
    case LeadStatus.Converted:
      return 'text-emerald-700';
    case LeadStatus.ConsultationBooked:
    case LeadStatus.Qualified:
      return 'text-blue-700';
    case LeadStatus.New:
    case LeadStatus.InProgress:
      return 'text-amber-700';
    case LeadStatus.Lost:
      return 'text-slate-500';
  }
}

export function getStepTypeLabel(type: FunnelStepType): string {
  switch (type) {
    case FunnelStepType.LeadMagnet:
      return 'Лид-магнит';
    case FunnelStepType.Tripwire:
      return 'Трипваер';
    case FunnelStepType.Consultation:
      return 'Консультация';
    case FunnelStepType.CoreOffer:
      return 'Основной оффер';
    case FunnelStepType.Page:
      return 'Контентный шаг';
  }
}

export function getConsultationStatusLabel(status: ConsultationStatus): string {
  switch (status) {
    case ConsultationStatus.Requested:
      return 'Запрошена';
    case ConsultationStatus.Confirmed:
      return 'Подтверждена';
    case ConsultationStatus.Completed:
      return 'Проведена';
    case ConsultationStatus.Cancelled:
      return 'Отменена';
  }
}

export function getOrderStatusLabel(status: OrderStatus): string {
  switch (status) {
    case OrderStatus.Pending:
      return 'Ожидает оплаты';
    case OrderStatus.Paid:
      return 'Оплачен';
    case OrderStatus.Cancelled:
      return 'Отменён';
    case OrderStatus.Refunded:
      return 'Возврат';
  }
}

export function getPaymentStatusLabel(status: PaymentStatus): string {
  switch (status) {
    case PaymentStatus.Pending:
      return 'В обработке';
    case PaymentStatus.Succeeded:
      return 'Успешно';
    case PaymentStatus.Failed:
      return 'Ошибка';
    case PaymentStatus.Refunded:
      return 'Возвращён';
  }
}

export function getWarmupChannelLabel(channel: WarmupChannel): string {
  switch (channel) {
    case WarmupChannel.Telegram:
      return 'Telegram';
    case WarmupChannel.Email:
      return 'Email';
    case WarmupChannel.Web:
      return 'Веб-уведомление';
  }
}

export function getWarmupQueueStatusLabel(status: WarmupQueueStatus): string {
  switch (status) {
    case WarmupQueueStatus.Pending:
      return 'Ожидает отправки';
    case WarmupQueueStatus.Sent:
      return 'Отправлено';
    case WarmupQueueStatus.Failed:
      return 'Ошибка';
    case WarmupQueueStatus.Cancelled:
      return 'Отменено';
  }
}

export function getRoleLabel(role: StaffRole): string {
  return role === StaffRole.Admin ? 'Администратор' : 'Куратор';
}

export function formatRub(amount: number): string {
  return `${Number(amount).toLocaleString('ru-RU')} ₽`;
}

export function formatDateTime(iso: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('ru-RU', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatDelayMinutes(mins: number): string {
  if (mins === 0) return 'Сразу после заявки';
  if (mins < 60) return `Через ${mins} мин`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `Через ${hours} ч`;
  const days = Math.round(hours / 24);
  return `Через ${days} дн.`;
}
