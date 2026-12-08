import type {
  AuthUser,
  Contact,
  Consultation,
  EngineStatus,
  FunnelState,
  FunnelStep,
  Lead,
  Order,
  Payment,
  StaffRole,
  TeamMember,
  WarmupMessage,
  WarmupQueueItem,
} from '../types/funnel.ts';

const DEFAULT_ENGINE_URL = (
  import.meta.env.VITE_DEV_ENGINE_URL || 'https://api.178-219-159-144.sslip.io'
)
  .trim()
  .replace(/\/+$/, '');

const DEFAULT_PUBLIC_API_KEY = (
  import.meta.env.VITE_DEV_ENGINE_API_KEY ||
  'eng_b187f32f8d72057c4524a567ab30281f732e36bc76d4306b'
).trim();

type TransportMode = 'proxy' | 'direct';

let resolvedTransport: TransportMode | null = null;
let transportPromise: Promise<TransportMode> | null = null;
let cachedEngineStatus: EngineStatus | null = null;

interface MemoryTokens {
  accessToken: string;
  refreshToken: string;
  expiresAt: number;
}

// Keep tokens strictly in JS memory rather than localStorage/sessionStorage.
let sessionTokens: MemoryTokens | null = null;
let refreshPromise: Promise<boolean> | null = null;

interface AuthTokenResponse {
  access_token?: string;
  refresh_token?: string;
  expires_in?: number;
  token_type?: string;
  mfa_required?: boolean;
  message?: string;
}

function isStaticHostingEnvironment(): boolean {
  if (import.meta.env.VITE_STATIC_BUILD === 'true') return true;
  if (typeof window === 'undefined') return false;
  const host = window.location.hostname.toLowerCase();
  return host.endsWith('.github.io') || host === 'github.io';
}

async function detectTransport(): Promise<TransportMode> {
  if (resolvedTransport) return resolvedTransport;
  if (transportPromise) return transportPromise;

  transportPromise = (async () => {
    if (isStaticHostingEnvironment()) {
      resolvedTransport = 'direct';
      cachedEngineStatus = {
        connected: true,
        engineUrl: DEFAULT_ENGINE_URL,
        hasCustomKey: Boolean(import.meta.env.VITE_DEV_ENGINE_API_KEY),
      };
      return 'direct';
    }

    try {
      const res = await fetch('/api/engine-status', {
        headers: { Accept: 'application/json' },
      });
      if (res.ok) {
        const contentType = res.headers.get('content-type') || '';
        if (contentType.includes('application/json')) {
          const data = (await res.json()) as EngineStatus;
          if (data && data.connected) {
            resolvedTransport = 'proxy';
            cachedEngineStatus = data;
            return 'proxy';
          }
        }
      }
    } catch {
      // Static hosting without Express proxy -> fall back to direct CORS mode
    }

    resolvedTransport = 'direct';
    cachedEngineStatus = {
      connected: true,
      engineUrl: DEFAULT_ENGINE_URL,
      hasCustomKey: Boolean(import.meta.env.VITE_DEV_ENGINE_API_KEY),
    };
    return 'direct';
  })();

  return transportPromise;
}

function buildRequestUrl(mode: TransportMode, path: string): string {
  return mode === 'proxy' ? `/api/engine${path}` : `${DEFAULT_ENGINE_URL}${path}`;
}

function setTokens(data: { access_token: string; refresh_token: string; expires_in?: number }) {
  const ttlSec = typeof data.expires_in === 'number' && data.expires_in > 0 ? data.expires_in : 900;
  sessionTokens = {
    accessToken: data.access_token,
    refreshToken: data.refresh_token,
    expiresAt: Date.now() + ttlSec * 1000,
  };
}

export function clearMemorySession() {
  sessionTokens = null;
}

export function hasMemorySession(): boolean {
  return Boolean(sessionTokens?.accessToken);
}

async function tryRefreshSession(): Promise<boolean> {
  if (!sessionTokens?.refreshToken) return false;
  if (refreshPromise) return refreshPromise;

  refreshPromise = (async () => {
    try {
      const mode = await detectTransport();
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };
      if (mode === 'direct') {
        headers.apikey = DEFAULT_PUBLIC_API_KEY;
      }

      const res = await fetch(buildRequestUrl(mode, '/auth/refresh'), {
        method: 'POST',
        headers,
        body: JSON.stringify({ refresh_token: sessionTokens?.refreshToken }),
      });
      if (!res.ok) {
        sessionTokens = null;
        return false;
      }
      const data = (await res.json()) as AuthTokenResponse;
      if (!data.access_token || !data.refresh_token) {
        sessionTokens = null;
        return false;
      }
      setTokens({
        access_token: data.access_token,
        refresh_token: data.refresh_token,
        expires_in: data.expires_in,
      });
      return true;
    } catch {
      return false;
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
}

async function engineFetch<T>(
  path: string,
  options?: RequestInit & { auth?: boolean; allow404Empty?: boolean },
): Promise<T> {
  const mode = await detectTransport();
  const useAuth = options?.auth ?? false;

  if (useAuth && sessionTokens && Date.now() > sessionTokens.expiresAt - 15_000) {
    await tryRefreshSession();
  }

  const buildHeaders = () => {
    const h: Record<string, string> = {
      'Content-Type': 'application/json',
      ...((options?.headers as Record<string, string> | undefined) ?? {}),
    };
    if (mode === 'direct') {
      h.apikey = DEFAULT_PUBLIC_API_KEY;
    }
    if (useAuth && sessionTokens?.accessToken) {
      h.Authorization = `Bearer ${sessionTokens.accessToken}`;
    }
    return h;
  };

  const url = buildRequestUrl(mode, path);
  let res = await fetch(url, {
    ...options,
    headers: buildHeaders(),
  });

  if (res.status === 401 && useAuth && sessionTokens?.refreshToken) {
    const refreshed = await tryRefreshSession();
    if (refreshed) {
      res = await fetch(url, {
        ...options,
        headers: buildHeaders(),
      });
    }
  }

  if (res.status === 404 && options?.allow404Empty) {
    return [] as unknown as T;
  }

  if (res.status === 204) {
    return undefined as unknown as T;
  }

  if (!res.ok) {
    let message = `Ошибка запроса (${res.status})`;
    try {
      const body = (await res.json()) as { error?: string; message?: string };
      if (body.error) message = body.error;
      else if (body.message) message = body.message;
    } catch {
      // ignore json parse failure
    }
    throw new Error(message);
  }

  const text = await res.text();
  if (!text) return undefined as unknown as T;
  return JSON.parse(text) as T;
}

function unwrapSingle<T>(data: T | T[]): T {
  return Array.isArray(data) ? data[0] : data;
}

function translateAuthError(message: string): string {
  const lower = message.toLowerCase();
  if (lower.includes('invalid email or password') || lower.includes('invalid login')) {
    return 'Неверный email или пароль';
  }
  if (lower.includes('already exists') || lower.includes('already registered')) {
    return 'Пользователь с таким email уже зарегистрирован';
  }
  if (lower.includes('password')) {
    return `Проверьте пароль: ${message}`;
  }
  return message;
}

export const funnelApi = {
  getEngineStatus: async (): Promise<EngineStatus> => {
    await detectTransport();
    return (
      cachedEngineStatus ?? {
        connected: true,
        engineUrl: DEFAULT_ENGINE_URL,
        hasCustomKey: Boolean(import.meta.env.VITE_DEV_ENGINE_API_KEY),
      }
    );
  },

  getPublicFunnelSteps: () =>
    engineFetch<FunnelStep[]>('/rest/v1/funnel_steps?is_active=eq.true&order=step_order.asc'),

  login: async (
    email: string,
    password: string,
  ): Promise<{ user: AuthUser; member: TeamMember | null }> => {
    try {
      const data = await engineFetch<AuthTokenResponse>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: email.trim(), password }),
      });

      if (data.mfa_required) {
        throw new Error('Для этого аккаунта включена двухфакторная аутентификация');
      }
      if (!data.access_token || !data.refresh_token) {
        throw new Error('Сервер авторизации не вернул токен доступа');
      }

      setTokens({
        access_token: data.access_token,
        refresh_token: data.refresh_token,
        expires_in: data.expires_in,
      });

      const user = await engineFetch<AuthUser>('/auth/me', { auth: true });
      const staff = await engineFetch<{ member: TeamMember | null }>('/functions/v1/staff-manage', {
        method: 'GET',
        auth: true,
      });
      return { user, member: staff.member ?? null };
    } catch (err) {
      throw new Error(err instanceof Error ? translateAuthError(err.message) : 'Ошибка входа');
    }
  },

  signup: async (payload: {
    email: string;
    password: string;
    full_name?: string;
    phone?: string;
  }): Promise<{
    confirmationRequired: boolean;
    message?: string;
    user?: AuthUser;
    member?: TeamMember | null;
  }> => {
    try {
      const data = await engineFetch<AuthTokenResponse>('/auth/signup', {
        method: 'POST',
        body: JSON.stringify({
          email: payload.email.trim(),
          password: payload.password,
          data: {
            full_name: payload.full_name?.trim() || undefined,
            phone: payload.phone?.trim() || undefined,
          },
        }),
      });

      if (!data.access_token || !data.refresh_token) {
        return {
          confirmationRequired: true,
          message:
            data.message ||
            'Аккаунт создан. Подтвердите email по ссылке из письма, затем выполните вход.',
        };
      }

      setTokens({
        access_token: data.access_token,
        refresh_token: data.refresh_token,
        expires_in: data.expires_in,
      });

      const user = await engineFetch<AuthUser>('/auth/me', { auth: true });
      const staff = await engineFetch<{ member: TeamMember | null }>('/functions/v1/staff-manage', {
        method: 'GET',
        auth: true,
      });

      return {
        confirmationRequired: false,
        user,
        member: staff.member ?? null,
      };
    } catch (err) {
      throw new Error(
        err instanceof Error ? translateAuthError(err.message) : 'Ошибка регистрации',
      );
    }
  },

  logout: async () => {
    const rt = sessionTokens?.refreshToken;
    clearMemorySession();
    if (rt) {
      try {
        await engineFetch<void>('/auth/logout', {
          method: 'POST',
          body: JSON.stringify({ refresh_token: rt }),
        });
      } catch {
        // ignore logout network errors after clearing local memory
      }
    }
  },

  getMyStaffProfile: () =>
    engineFetch<{ member: TeamMember | null }>('/functions/v1/staff-manage', {
      method: 'GET',
      auth: true,
    }),

  upsertTeamMember: async (payload: {
    user_id?: string;
    full_name: string;
    email: string;
    role: StaffRole;
    is_active?: boolean;
  }): Promise<TeamMember> => {
    const res = await engineFetch<{ member?: TeamMember } | TeamMember>(
      '/functions/v1/staff-manage',
      {
        method: 'POST',
        auth: true,
        body: JSON.stringify({
          ...(payload.user_id
            ? { user_id: payload.user_id, target_user_id: payload.user_id }
            : {}),
          full_name: payload.full_name,
          email: payload.email,
          role: payload.role,
          is_active: payload.is_active ?? true,
        }),
      },
    );
    if (res && typeof res === 'object' && 'member' in res && res.member) {
      return res.member;
    }
    return res as TeamMember;
  },

  getCabinetState: async (lastAutomation?: {
    lastRunAt: string | null;
    lastProcessed: number;
  }): Promise<FunnelState> => {
    const [
      teamMembers,
      funnelSteps,
      contacts,
      leads,
      warmupMessages,
      warmupQueue,
      consultations,
      orders,
      payments,
    ] = await Promise.all([
      engineFetch<TeamMember[]>('/rest/v1/team_members?order=created_at.desc', {
        auth: true,
        allow404Empty: true,
      }),
      engineFetch<FunnelStep[]>('/rest/v1/funnel_steps?order=step_order.asc', {
        auth: true,
        allow404Empty: true,
      }),
      engineFetch<Contact[]>('/rest/v1/contacts?order=created_at.desc&limit=500', {
        auth: true,
        allow404Empty: true,
      }),
      engineFetch<Lead[]>('/rest/v1/leads?order=created_at.desc&limit=500', {
        auth: true,
        allow404Empty: true,
      }),
      engineFetch<WarmupMessage[]>('/rest/v1/warmup_messages?order=delay_minutes.asc', {
        auth: true,
        allow404Empty: true,
      }),
      engineFetch<WarmupQueueItem[]>('/rest/v1/warmup_queue?order=created_at.desc&limit=500', {
        auth: true,
        allow404Empty: true,
      }),
      engineFetch<Consultation[]>('/rest/v1/consultations?order=scheduled_at.asc&limit=500', {
        auth: true,
        allow404Empty: true,
      }),
      engineFetch<Order[]>('/rest/v1/orders?order=created_at.desc&limit=500', {
        auth: true,
        allow404Empty: true,
      }),
      engineFetch<Payment[]>('/rest/v1/payments?order=created_at.desc&limit=500', {
        auth: true,
        allow404Empty: true,
      }),
    ]);

    return {
      team_members: teamMembers,
      funnel_steps: funnelSteps,
      contacts,
      leads,
      warmup_messages: warmupMessages,
      warmup_queue: warmupQueue,
      consultations,
      orders,
      payments,
      automation: {
        scheduleName: 'Автопрогрев лидов каждые 5 минут',
        everyMinutes: 5,
        lastRunAt: lastAutomation?.lastRunAt ?? null,
        lastProcessed: lastAutomation?.lastProcessed ?? 0,
      },
    };
  },

  submitIntake: (payload: {
    full_name: string;
    email?: string;
    phone?: string;
    telegram_username?: string;
    utm_source?: string;
    utm_campaign?: string;
    step_slug?: string;
    curator_id?: string | null;
    consultation_at?: string;
    topic?: string;
    notes?: string;
    product_title?: string;
    amount?: number;
  }) =>
    engineFetch<{
      contact: Contact;
      lead: Lead;
      consultation: Consultation | null;
      order: Order | null;
      payment: Payment | null;
    }>('/functions/v1/funnel-intake', {
      method: 'POST',
      auth: hasMemorySession(),
      body: JSON.stringify(payload),
    }),

  updateLead: async (
    leadId: number,
    patch: Partial<Pick<Lead, 'status' | 'curator_id' | 'current_step_id' | 'notes'>>,
  ) => {
    const res = await engineFetch<Lead[] | Lead>(`/rest/v1/leads?id=eq.${leadId}`, {
      method: 'PATCH',
      auth: true,
      body: JSON.stringify({
        ...patch,
        updated_at: new Date().toISOString(),
      }),
    });
    return unwrapSingle(res);
  },

  createContact: async (payload: {
    full_name: string;
    email?: string;
    phone?: string;
    telegram_username?: string;
    telegram_chat_id?: string;
    utm_source?: string;
  }) => {
    const res = await engineFetch<Contact[] | Contact>('/rest/v1/contacts', {
      method: 'POST',
      auth: true,
      body: JSON.stringify({
        full_name: payload.full_name,
        email: payload.email || null,
        phone: payload.phone || null,
        telegram_username: payload.telegram_username || null,
        telegram_chat_id: payload.telegram_chat_id || null,
        utm_source: payload.utm_source || null,
      }),
    });
    return unwrapSingle(res);
  },

  updateConsultation: async (
    id: number,
    patch: Partial<
      Pick<Consultation, 'status' | 'curator_id' | 'meeting_link' | 'comment' | 'scheduled_at'>
    >,
  ) => {
    const res = await engineFetch<Consultation[] | Consultation>(
      `/rest/v1/consultations?id=eq.${id}`,
      {
        method: 'PATCH',
        auth: true,
        body: JSON.stringify(patch),
      },
    );
    return unwrapSingle(res);
  },

  createFunnelStep: async (payload: {
    title: string;
    slug: string;
    description?: string;
    step_type: FunnelStep['step_type'];
    step_order: number;
  }) => {
    const res = await engineFetch<FunnelStep[] | FunnelStep>('/rest/v1/funnel_steps', {
      method: 'POST',
      auth: true,
      body: JSON.stringify({
        title: payload.title,
        slug: payload.slug,
        description: payload.description || null,
        step_type: payload.step_type,
        step_order: payload.step_order,
        is_active: true,
      }),
    });
    return unwrapSingle(res);
  },

  updateFunnelStep: async (
    id: number,
    patch: Partial<
      Pick<FunnelStep, 'title' | 'description' | 'is_active' | 'step_order' | 'step_type'>
    >,
  ) => {
    const res = await engineFetch<FunnelStep[] | FunnelStep>(`/rest/v1/funnel_steps?id=eq.${id}`, {
      method: 'PATCH',
      auth: true,
      body: JSON.stringify(patch),
    });
    return unwrapSingle(res);
  },

  createWarmupMessage: async (payload: {
    funnel_step_id: number | null;
    delay_minutes: number;
    channel: WarmupMessage['channel'];
    subject?: string;
    body: string;
  }) => {
    const res = await engineFetch<WarmupMessage[] | WarmupMessage>('/rest/v1/warmup_messages', {
      method: 'POST',
      auth: true,
      body: JSON.stringify({
        funnel_step_id: payload.funnel_step_id,
        delay_minutes: payload.delay_minutes,
        channel: payload.channel,
        subject: payload.subject || null,
        body: payload.body,
        is_active: true,
      }),
    });
    return unwrapSingle(res);
  },

  updateWarmupMessage: async (
    id: number,
    patch: Partial<Pick<WarmupMessage, 'is_active' | 'body' | 'subject' | 'delay_minutes' | 'channel'>>,
  ) => {
    const res = await engineFetch<WarmupMessage[] | WarmupMessage>(
      `/rest/v1/warmup_messages?id=eq.${id}`,
      {
        method: 'PATCH',
        auth: true,
        body: JSON.stringify(patch),
      },
    );
    return unwrapSingle(res);
  },

  runWarmupWorker: () =>
    engineFetch<{ processed: number; sent: number }>('/functions/v1/warmup-worker', {
      method: 'POST',
      auth: true,
    }),

  triggerPaymentWebhook: (payload: {
    order_id: number;
    amount?: number;
    status?: 'succeeded' | 'failed';
    provider?: string;
  }) =>
    engineFetch<{ order: Order; payment: Payment }>('/functions/v1/payment-webhook', {
      method: 'POST',
      auth: true,
      body: JSON.stringify(payload),
    }),
};
