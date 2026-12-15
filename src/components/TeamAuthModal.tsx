import { Check, Copy, Lock, ShieldCheck, UserPlus, X } from 'lucide-react';
import { useState } from 'react';
import { funnelApi } from '../lib/funnelApi.ts';
import { StaffRole, type AuthUser, type TeamMember } from '../types/funnel.ts';

interface TeamAuthModalProps {
  pendingUser: AuthUser | null;
  onClose: () => void;
  onAuthSuccess: (user: AuthUser, member: TeamMember) => void;
  onNeedsRoleSetup: (user: AuthUser) => void;
  onLogout: () => Promise<void>;
}

export function TeamAuthModal({
  pendingUser,
  onClose,
  onAuthSuccess,
  onNeedsRoleSetup,
  onLogout,
}: TeamAuthModalProps) {
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');

  const [claimName, setClaimName] = useState(pendingUser?.email.split('@')[0] ?? '');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [infoMessage, setInfoMessage] = useState('');
  const [copiedId, setCopiedId] = useState(false);

  async function handleLoginSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    setInfoMessage('');
    try {
      const { user, member } = await funnelApi.login(email, password);
      if (member && member.is_active) {
        onAuthSuccess(user, member);
      } else if (member && !member.is_active) {
        setError('Ваш профиль сотрудника отключён администратором.');
      } else {
        setClaimName(user.email.split('@')[0] || 'Администратор');
        onNeedsRoleSetup(user);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось выполнить вход');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSignupSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (password.length < 6) {
      setError('Пароль должен содержать не менее 6 символов');
      return;
    }
    setSubmitting(true);
    setError('');
    setInfoMessage('');
    try {
      const res = await funnelApi.signup({
        email,
        password,
        full_name: fullName,
        phone,
      });
      if (res.confirmationRequired) {
        setInfoMessage(
          res.message ||
            'Регистрация выполнена. Подтвердите почту и войдите с указанным паролем.',
        );
        setMode('login');
        return;
      }
      if (res.user && res.member && res.member.is_active) {
        onAuthSuccess(res.user, res.member);
      } else if (res.user) {
        setClaimName(fullName.trim() || res.user.email.split('@')[0] || 'Администратор');
        onNeedsRoleSetup(res.user);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ошибка регистрации');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleClaimFirstAdmin(e: React.FormEvent) {
    e.preventDefault();
    if (!pendingUser) return;
    setSubmitting(true);
    setError('');
    try {
      const member = await funnelApi.upsertTeamMember({
        user_id: pendingUser.id,
        full_name: claimName.trim() || pendingUser.email,
        email: pendingUser.email,
        role: StaffRole.Admin,
        is_active: true,
      });
      onAuthSuccess(pendingUser, member);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Администратор уже назначен. Передайте свой user_id администратору для выдачи доступа.',
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleRefreshRoleCheck() {
    if (!pendingUser) return;
    setSubmitting(true);
    setError('');
    try {
      const res = await funnelApi.getMyStaffProfile();
      if (res.member && res.member.is_active) {
        onAuthSuccess(pendingUser, res.member);
      } else {
        setError('Роль ещё не назначена. Попросите администратора добавить ваш user_id.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось проверить роль');
    } finally {
      setSubmitting(false);
    }
  }

  async function copyUserId() {
    if (!pendingUser) return;
    await navigator.clipboard.writeText(pendingUser.id);
    setCopiedId(true);
    setTimeout(() => setCopiedId(false), 2000);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs">
      <div className="bg-white text-zinc-950 border border-zinc-200 rounded-xl w-full max-w-md shadow-2xl overflow-hidden">
        <div className="px-6 py-4 bg-[#0B0E14] text-white border-b border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Lock className="w-4 h-4 text-amber-400" />
            <h2 className="text-base font-semibold text-white">
              {pendingUser ? 'Доступ в кабинет команды' : 'Авторизация команды'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-md text-zinc-400 hover:text-white hover:bg-white/10"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {pendingUser ? (
            <div className="space-y-4">
              <div className="p-4 bg-zinc-50 border border-zinc-200 rounded-lg space-y-2">
                <div className="text-xs text-zinc-500">Вы вошли как</div>
                <div className="text-sm font-semibold text-zinc-950">{pendingUser.email}</div>
                <div className="flex items-center justify-between gap-2 pt-1">
                  <code className="text-[11px] font-mono text-zinc-600 truncate">
                    ID: {pendingUser.id}
                  </code>
                  <button
                    type="button"
                    onClick={copyUserId}
                    className="inline-flex items-center gap-1 text-xs font-medium text-amber-700 hover:text-amber-800 shrink-0"
                  >
                    {copiedId ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        Скопировано
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        Копировать ID
                      </>
                    )}
                  </button>
                </div>
              </div>

              {error && (
                <div className="p-3 text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg">
                  {error}
                </div>
              )}

              <form onSubmit={handleClaimFirstAdmin} className="space-y-3">
                <p className="text-xs text-zinc-600 leading-relaxed">
                  Если таблица сотрудников ещё пустая, вы можете сразу активировать первый профиль
                  администратора. Если администратор уже есть, отправьте ему ваш ID выше.
                </p>
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1.5">
                    Имя и фамилия в команде
                  </label>
                  <input
                    type="text"
                    required
                    value={claimName}
                    onChange={(e) => setClaimName(e.target.value)}
                    placeholder="Анна Соколова"
                    className="w-full px-3.5 py-2 text-sm border border-zinc-200 rounded-lg"
                  />
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full inline-flex items-center justify-center gap-2 py-2.5 text-sm font-semibold text-zinc-950 bg-amber-500 hover:bg-amber-400 disabled:opacity-60 rounded-lg transition-colors"
                >
                  <ShieldCheck className="w-4 h-4" />
                  {submitting ? 'Активация...' : 'Стать первым администратором'}
                </button>
              </form>

              <div className="pt-3 border-t border-zinc-200 flex items-center justify-between gap-3">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleRefreshRoleCheck}
                  className="text-xs font-medium text-amber-700 hover:text-amber-800"
                >
                  Проверить назначенную роль
                </button>
                <button
                  type="button"
                  onClick={() => void onLogout()}
                  className="text-xs font-medium text-zinc-500 hover:text-zinc-800"
                >
                  Сменить аккаунт
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-1 p-1 bg-zinc-100 rounded-lg">
                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setError('');
                  }}
                  className={`py-1.5 text-xs font-medium rounded-md transition-colors ${
                    mode === 'login'
                      ? 'bg-white text-zinc-950 shadow-xs'
                      : 'text-zinc-600 hover:text-zinc-950'
                  }`}
                >
                  Вход
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('signup');
                    setError('');
                  }}
                  className={`py-1.5 text-xs font-medium rounded-md transition-colors ${
                    mode === 'signup'
                      ? 'bg-white text-zinc-950 shadow-xs'
                      : 'text-zinc-600 hover:text-zinc-950'
                  }`}
                >
                  Регистрация
                </button>
              </div>

              {infoMessage && (
                <div className="p-3 text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg">
                  {infoMessage}
                </div>
              )}

              {error && (
                <div className="p-3 text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg">
                  {error}
                </div>
              )}

              {mode === 'login' ? (
                <form onSubmit={handleLoginSubmit} className="space-y-3.5">
                  <div>
                    <label className="block text-xs font-medium text-zinc-700 mb-1.5">Email</label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="admin@company.ru"
                      className="w-full px-3.5 py-2 text-sm border border-zinc-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-600"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-zinc-700 mb-1.5">
                      Пароль
                    </label>
                    <input
                      type="password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full px-3.5 py-2 text-sm border border-zinc-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-600"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full py-2.5 text-sm font-semibold text-zinc-950 bg-amber-500 hover:bg-amber-400 disabled:opacity-60 rounded-lg transition-colors"
                  >
                    {submitting ? 'Выполняется вход...' : 'Войти в кабинет'}
                  </button>
                </form>
              ) : (
                <form onSubmit={handleSignupSubmit} className="space-y-3.5">
                  <div>
                    <label className="block text-xs font-medium text-zinc-700 mb-1.5">
                      Имя и фамилия
                    </label>
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Анна Соколова"
                      className="w-full px-3.5 py-2 text-sm border border-zinc-200 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-zinc-700 mb-1.5">Email</label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="curator@company.ru"
                      className="w-full px-3.5 py-2 text-sm border border-zinc-200 rounded-lg"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-zinc-700 mb-1.5">
                        Телефон
                      </label>
                      <input
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+7 900 000 00 00"
                        className="w-full px-3.5 py-2 text-sm border border-zinc-200 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-zinc-700 mb-1.5">
                        Пароль
                      </label>
                      <input
                        type="password"
                        required
                        minLength={6}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Минимум 6 знаков"
                        className="w-full px-3.5 py-2 text-sm border border-zinc-200 rounded-lg"
                      />
                    </div>
                  </div>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full inline-flex items-center justify-center gap-2 py-2.5 text-sm font-semibold text-zinc-950 bg-amber-500 hover:bg-amber-400 disabled:opacity-60 rounded-lg transition-colors"
                  >
                    <UserPlus className="w-4 h-4" />
                    {submitting ? 'Создание аккаунта...' : 'Зарегистрироваться'}
                  </button>
                </form>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
