import {
  BarChart3,
  BookOpen,
  ClipboardCheck,
  GraduationCap,
  Layers,
  Users,
  X,
} from 'lucide-react';
import type { CuratorSection, Partner, WorkspaceMode } from '../types/lms.ts';

interface SidebarProps {
  schoolName: string;
  mentorName: string;
  mentorAvatar: string;
  mode: WorkspaceMode;
  onModeChange: (mode: WorkspaceMode) => void;
  activeSection: CuratorSection;
  onSectionChange: (section: CuratorSection) => void;
  pendingHomeworkCount: number;
  activePartner: Partner | undefined;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function Sidebar({
  schoolName,
  mentorName,
  mentorAvatar,
  mode,
  onModeChange,
  activeSection,
  onSectionChange,
  pendingHomeworkCount,
  activePartner,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const curatorItems: {
    id: CuratorSection;
    label: string;
    icon: typeof BookOpen;
    count?: number;
  }[] = [
    { id: 'courses', label: 'Курсы и программы', icon: BookOpen },
    { id: 'builder', label: 'Конструктор курса', icon: Layers },
    { id: 'homework', label: 'Проверка заданий', icon: ClipboardCheck, count: pendingHomeworkCount },
    { id: 'partners', label: 'Партнёры и ранги', icon: Users },
    { id: 'analytics', label: 'Аналитика школы', icon: BarChart3 },
  ];

  const content = (
    <aside className="flex flex-col h-full w-64 bg-white border-r border-slate-200 select-none">
      <div className="h-16 px-5 flex items-center justify-between border-b border-slate-200 shrink-0">
        <span className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap">
          ЛидерСпейс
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

      <div className="px-4 pt-4 pb-3 border-b border-slate-100">
        <div className="text-xs font-medium text-slate-500 mb-2 truncate">{schoolName}</div>
        <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg">
          <button
            type="button"
            onClick={() => {
              onModeChange('curator');
              onCloseMobile();
            }}
            className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              mode === 'curator'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Куратор
          </button>
          <button
            type="button"
            onClick={() => {
              onModeChange('partner');
              onCloseMobile();
            }}
            className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              mode === 'partner'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Партнёр
          </button>
        </div>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {mode === 'curator' ? (
          curatorItems.map((item) => {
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
                  <span className="text-xs font-mono tabular-nums font-semibold text-amber-700">
                    {item.count}
                  </span>
                )}
              </button>
            );
          })
        ) : (
          <div className="space-y-1">
            <div className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium bg-blue-50 text-blue-800">
              <GraduationCap className="w-4 h-4 shrink-0 text-blue-700" strokeWidth={1.9} />
              <span className="truncate">Моё обучение</span>
            </div>
            <p className="px-3 pt-3 text-xs leading-relaxed text-slate-500">
              Режим просмотра глазами партнёра. Доступ к курсам и модулям открывается в соответствии с
              текущей квалификацией.
            </p>
          </div>
        )}
      </nav>

      <div className="p-4 border-t border-slate-200 shrink-0">
        {mode === 'curator' ? (
          <div className="flex items-center gap-3">
            <img
              src={mentorAvatar}
              alt={mentorName}
              referrerPolicy="no-referrer"
              className="w-9 h-9 rounded-full object-cover border border-slate-200 shrink-0 bg-slate-100"
            />
            <div className="min-w-0">
              <div className="text-sm font-medium text-slate-900 truncate">{mentorName}</div>
              <div className="text-xs text-slate-500 truncate">Основатель школы</div>
            </div>
          </div>
        ) : (
          <div className="min-w-0">
            <div className="text-xs text-slate-500">Активный профиль</div>
            <div className="text-sm font-medium text-slate-900 truncate mt-0.5">
              {activePartner?.name ?? 'Партнёр'}
            </div>
            <div className="text-xs text-blue-700 font-medium truncate mt-0.5">
              Ранг: {activePartner?.rank ?? 'Новичок'}
            </div>
          </div>
        )}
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
