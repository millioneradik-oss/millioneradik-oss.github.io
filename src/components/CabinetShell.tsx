import {
  CalendarClock,
  CreditCard,
  ExternalLink,
  GitBranch,
  GraduationCap,
  LogOut,
  MessageSquareMore,
  Shield,
  Users,
  Workflow,
  X,
} from 'lucide-react';
import { getRoleLabel } from '../lib/funnelUtils.ts';
import { StaffRole, type CabinetSection, type TeamMember } from '../types/funnel.ts';

interface CabinetSidebarProps {
  currentMember: TeamMember;
  userEmail: string;
  activeSection: CabinetSection;
  onSectionChange: (section: CabinetSection) => void;
  newLeadsCount: number;
  pendingQueueCount: number;
  onExitToFunnel: () => void;
  onLogout: () => Promise<void>;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function CabinetSidebar({
  currentMember,
  userEmail,
  activeSection,
  onSectionChange,
  newLeadsCount,
  pendingQueueCount,
  onExitToFunnel,
  onLogout,
  mobileOpen,
  onCloseMobile,
}: CabinetSidebarProps) {
  const navItems: {
    id: CabinetSection;
    label: string;
    icon: typeof Workflow;
    count?: number;
    adminOnly?: boolean;
  }[] = [
    { id: 'leads', label: 'Воронка и лиды', icon: Workflow, count: newLeadsCount },
    { id: 'contacts', label: 'Контакты', icon: Users },
    { id: 'consultations', label: 'Консультации', icon: CalendarClock },
    { id: 'orders', label: 'Заказы и оплаты', icon: CreditCard },
    { id: 'steps', label: 'Шаги воронки', icon: GitBranch },
    {
      id: 'warmup',
      label: 'Прогрев и расписание',
      icon: MessageSquareMore,
      count: pendingQueueCount,
    },
    { id: 'academy', label: 'Академия и скрипты', icon: GraduationCap },
    { id: 'team', label: 'Команда и бэкенд', icon: Shield, adminOnly: true },
  ];

  const visibleItems = navItems.filter(
    (item) => !item.adminOnly || currentMember.role === StaffRole.Admin,
  );

  const content = (
    <aside className="flex flex-col h-full w-64 bg-[#0B0E14] text-zinc-100 border-r border-white/10 select-none">
      <div className="h-16 px-5 flex items-center justify-between border-b border-white/10 shrink-0">
        <span className="font-display text-lg font-bold tracking-tight text-white whitespace-nowrap">
          Автоворонка
        </span>
        <button
          type="button"
          onClick={onCloseMobile}
          className="lg:hidden p-1.5 rounded-md text-zinc-400 hover:text-white hover:bg-white/10"
          aria-label="Закрыть меню"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="px-4 py-3 border-b border-white/10">
        <button
          type="button"
          onClick={onExitToFunnel}
          className="w-full flex items-center justify-between px-3 py-2 text-xs font-medium text-zinc-200 bg-white/5 hover:bg-white/10 border border-white/10 rounded-lg transition-colors"
        >
          <span>Открыть веб-воронку</span>
          <ExternalLink className="w-3.5 h-3.5 text-amber-400" />
        </button>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {visibleItems.map((item) => {
          const Icon = item.icon;
          const active = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onSectionChange(item.id);
                onCloseMobile();
              }}
              className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                active
                  ? 'bg-amber-500/15 text-amber-400'
                  : 'text-zinc-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Icon
                  className={`w-4 h-4 shrink-0 ${active ? 'text-amber-400' : 'text-zinc-500'}`}
                  strokeWidth={1.9}
                />
                <span className="truncate">{item.label}</span>
              </span>
              {typeof item.count === 'number' && item.count > 0 && (
                <span className="text-xs font-mono tabular-nums font-semibold text-amber-400">
                  {item.count}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="p-4 border-t border-white/10 space-y-3 shrink-0">
        <div>
          <div className="text-xs font-medium text-white truncate">
            {currentMember.full_name}
          </div>
          <div className="text-[11px] text-zinc-400 truncate mt-0.5">
            {currentMember.email || userEmail}
          </div>
          <div className="text-xs text-amber-400 font-medium mt-1">
            {getRoleLabel(currentMember.role)}
          </div>
        </div>

        <button
          type="button"
          onClick={() => void onLogout()}
          className="w-full flex items-center justify-center gap-1.5 py-1.5 text-xs font-medium text-zinc-300 hover:text-white hover:bg-white/10 border border-white/10 rounded-md transition-colors"
        >
          <LogOut className="w-3.5 h-3.5" />
          Выйти из аккаунта
        </button>
      </div>
    </aside>
  );

  return (
    <>
      <div className="hidden lg:block shrink-0 h-screen sticky top-0">{content}</div>
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/60"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 h-full">{content}</div>
        </div>
      )}
    </>
  );
}
