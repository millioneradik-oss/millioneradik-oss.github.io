export const StaffRole = {
  Admin: 'admin',
  Curator: 'curator',
} as const;
export type StaffRole = (typeof StaffRole)[keyof typeof StaffRole];

export const FunnelStepType = {
  LeadMagnet: 'lead_magnet',
  Tripwire: 'tripwire',
  Consultation: 'consultation',
  CoreOffer: 'core_offer',
  Page: 'page',
} as const;
export type FunnelStepType = (typeof FunnelStepType)[keyof typeof FunnelStepType];

export const LeadStatus = {
  New: 'new',
  InProgress: 'in_progress',
  Qualified: 'qualified',
  ConsultationBooked: 'consultation_booked',
  Converted: 'converted',
  Lost: 'lost',
} as const;
export type LeadStatus = (typeof LeadStatus)[keyof typeof LeadStatus];

export const WarmupChannel = {
  Telegram: 'telegram',
  Email: 'email',
  Web: 'web',
} as const;
export type WarmupChannel = (typeof WarmupChannel)[keyof typeof WarmupChannel];

export const WarmupQueueStatus = {
  Pending: 'pending',
  Sent: 'sent',
  Failed: 'failed',
  Cancelled: 'cancelled',
} as const;
export type WarmupQueueStatus = (typeof WarmupQueueStatus)[keyof typeof WarmupQueueStatus];

export const ConsultationStatus = {
  Requested: 'requested',
  Confirmed: 'confirmed',
  Completed: 'completed',
  Cancelled: 'cancelled',
} as const;
export type ConsultationStatus = (typeof ConsultationStatus)[keyof typeof ConsultationStatus];

export const OrderStatus = {
  Pending: 'pending',
  Paid: 'paid',
  Cancelled: 'cancelled',
  Refunded: 'refunded',
} as const;
export type OrderStatus = (typeof OrderStatus)[keyof typeof OrderStatus];

export const PaymentStatus = {
  Pending: 'pending',
  Succeeded: 'succeeded',
  Failed: 'failed',
  Refunded: 'refunded',
} as const;
export type PaymentStatus = (typeof PaymentStatus)[keyof typeof PaymentStatus];

export interface TeamMember {
  id: number;
  user_id: string;
  role: StaffRole;
  full_name: string;
  email: string;
  is_active: boolean;
  created_at: string;
}

export interface FunnelStep {
  id: number;
  step_order: number;
  slug: string;
  title: string;
  description: string;
  step_type: FunnelStepType;
  is_active: boolean;
  user_id: string;
  created_at: string;
}

export interface Contact {
  id: number;
  full_name: string;
  email: string | null;
  phone: string | null;
  telegram_username: string | null;
  telegram_chat_id: string | null;
  utm_source: string | null;
  utm_campaign: string | null;
  user_id: string;
  created_at: string;
}

export interface Lead {
  id: number;
  contact_id: number;
  current_step_id: number | null;
  curator_id: string | null;
  status: LeadStatus;
  source: string;
  notes: string | null;
  user_id: string;
  created_at: string;
  updated_at: string;
}

export interface WarmupMessage {
  id: number;
  funnel_step_id: number | null;
  delay_minutes: number;
  channel: WarmupChannel;
  subject: string | null;
  body: string;
  is_active: boolean;
  user_id: string;
  created_at: string;
}

export interface WarmupQueueItem {
  id: number;
  lead_id: number;
  contact_id: number;
  message_id: number;
  scheduled_at: string;
  status: WarmupQueueStatus;
  sent_at: string | null;
  error_text: string | null;
  user_id: string;
  created_at: string;
}

export interface Consultation {
  id: number;
  lead_id: number | null;
  contact_id: number;
  curator_id: string | null;
  scheduled_at: string;
  topic: string;
  status: ConsultationStatus;
  meeting_link: string | null;
  comment: string | null;
  user_id: string;
  created_at: string;
}

export interface Order {
  id: number;
  lead_id: number | null;
  contact_id: number;
  product_title: string;
  amount: number;
  currency: string;
  status: OrderStatus;
  user_id: string;
  created_at: string;
}

export interface Payment {
  id: number;
  order_id: number;
  amount: number;
  currency: string;
  provider: string;
  external_id: string | null;
  status: PaymentStatus;
  paid_at: string | null;
  user_id: string;
  created_at: string;
}

export interface AuthUser {
  id: string;
  email: string;
  email_verified?: boolean;
  phone?: string | null;
}

export interface EngineStatus {
  connected: boolean;
  engineUrl: string;
  hasCustomKey: boolean;
}

export interface FunnelState {
  team_members: TeamMember[];
  funnel_steps: FunnelStep[];
  contacts: Contact[];
  leads: Lead[];
  warmup_messages: WarmupMessage[];
  warmup_queue: WarmupQueueItem[];
  consultations: Consultation[];
  orders: Order[];
  payments: Payment[];
  automation: {
    scheduleName: string;
    everyMinutes: number;
    lastRunAt: string | null;
    lastProcessed: number;
  };
}

export type AppViewMode = 'funnel' | 'cabinet';

export type CabinetSection =
  | 'leads'
  | 'contacts'
  | 'consultations'
  | 'orders'
  | 'steps'
  | 'warmup'
  | 'academy'
  | 'team';

