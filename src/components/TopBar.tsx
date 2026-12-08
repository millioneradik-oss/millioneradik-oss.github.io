import { Menu } from 'lucide-react';
import type { ReactNode } from 'react';

interface TopBarProps {
  breadcrumbs: string[];
  onOpenMobileMenu: () => void;
  primaryAction?: ReactNode;
}

export function TopBar({ breadcrumbs, onOpenMobileMenu, primaryAction }: TopBarProps) {
  return (
    <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-8 sticky top-0 z-30">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="lg:hidden p-2 -ml-2 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100"
          aria-label="Открыть навигацию"
        >
          <Menu className="w-5 h-5" />
        </button>
        <nav aria-label="Навигация" className="flex items-center gap-2 text-sm min-w-0">
          {breadcrumbs.map((crumb, idx) => {
            const isLast = idx === breadcrumbs.length - 1;
            return (
              <span key={`${crumb}-${idx}`} className="flex items-center gap-2 min-w-0">
                {idx > 0 && (
                  <span className="text-slate-300 shrink-0" aria-hidden="true">
                    /
                  </span>
                )}
                <span
                  className={`truncate ${
                    isLast ? 'font-semibold text-slate-900' : 'text-slate-500 hidden sm:inline'
                  }`}
                >
                  {crumb}
                </span>
              </span>
            );
          })}
        </nav>
      </div>

      {primaryAction && <div className="shrink-0 flex items-center">{primaryAction}</div>}
    </header>
  );
}
