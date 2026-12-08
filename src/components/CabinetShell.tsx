import {
  CalendarClock,
  CreditCard,
  ExternalLink,
  GitBranch,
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
    { id: 'team', label: 'Команда и бэкенд', icon: Shield, adminOnly: true },
  ];

  const visibleItems = navItems.filter(
    (item) => !item.adminOnly || currentMember.role === StaffRole.Admin,
  );

  const content = (
    <aside className="flex flex-col h-full w-64 bg-white border-r border-slate-200 select-none">
      <div className="h-16 px-5 flex items-center justify-between border-b border-slate-200 shrink-0">
        <span className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap">
          Автоворонка
        </span>
        <button
          type="button"
          onClick={onCloseMobile}
          className="lg:hidden p-1.5 rounded-md text-slate-500 hover:text-slate-900 hover:bg-slate-100"
          aria-label="Закрыть меню"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="px-4 py-3 border-b border-slate-100">
        <button
          type="button"
          onClick={onExitToFunnel}
          className="w-full flex items-center justify-between px-3 py-2 text-xs font-medium text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors"
        >
          <span>Открыть веб-воронку</span>
          <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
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
                  ? 'bg-blue-50 text-blue-800'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Icon
                  className={`w-4 h-4 shrink-0 ${active ? 'text-blue-700' : 'text-slate-400'}`}
                  strokeWidth={1.9}
                />
                <span className="truncate">{item.label}</span>
              </span>
              {typeof item.count === 'number' && item.count > 0 && (
                <span className="text-xs font-mono tabular-nums font-semibold text-blue-700">
                  {item.count}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="p-4 border-t border-slate-200 space-y-3 shrink-0">
        <div>
          <div className="text-xs font-medium text-slate-900 truncate">
            {currentMember.full_name}
          </div>
          <div className="text-[11px] text-slate-500 truncate mt-0.5">
            {currentMember.email || userEmail}
          </div>
          <div className="text-xs text-blue-700 font-medium mt-1">
            {getRoleLabel(currentMember.role)}
          </div>
        </div>

        <button
          type="button"
          onClick={() => void onLogout()}
          className="w-full flex items-center justify-center gap-1.5 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 border border-slate-200 rounded-md transition-colors"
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
            className="fixed inset-0 bg-slate-900/40"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 h-full">{content}</div>
        </div>
      )}
    </>
  );
}
