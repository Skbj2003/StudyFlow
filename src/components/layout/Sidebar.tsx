import {
  BarChart3,
  BookOpen,
  CalendarClock,
  ChevronLeft,
  ChevronRight,
  GraduationCap,
  LayoutDashboard,
  Settings,
  Timer,
  WifiOff,
} from 'lucide-react';
import type { ComponentType } from 'react';
import { useAppStore } from '@/store/useAppStore';
import type { NavPageId } from '@/types/domain';
import { cn } from '@/utils/cn';

interface NavItem {
  id: NavPageId;
  label: string;
  icon: ComponentType<{ className?: string }>;
}

const PRIMARY_NAV: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'planner', label: 'Day Planner', icon: CalendarClock },
  { id: 'tracker', label: 'Study Tracker', icon: Timer },
  { id: 'subjects', label: 'Subjects', icon: BookOpen },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'examinations', label: 'Examinations', icon: GraduationCap },
];

export function Sidebar() {
  const activePage = useAppStore((s) => s.activePage);
  const setActivePage = useAppStore((s) => s.setActivePage);
  const collapsed = useAppStore((s) => s.sidebarCollapsed);
  const toggleSidebar = useAppStore((s) => s.toggleSidebar);

  return (
    <aside
      className={cn(
        'flex h-full shrink-0 flex-col border-r border-border bg-surface transition-all duration-200',
        collapsed ? 'w-[68px]' : 'w-[208px]'
      )}
    >
      {/* Brand header */}
      <div className="flex h-16 items-center justify-between px-4">
        <button
          type="button"
          onClick={() => setActivePage('dashboard')}
          className="flex items-center gap-3 text-left focus:outline-none"
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 via-indigo-500 to-violet-600 text-white shadow-glow">
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.2">
              <rect x="3" y="3" width="7" height="7" rx="1.8" />
              <rect x="14" y="3" width="7" height="7" rx="1.8" />
              <rect x="3" y="14" width="7" height="7" rx="1.8" />
              <path d="M14 17.5h7M17.5 14v7" strokeLinecap="round" />
            </svg>
          </div>
          {!collapsed && (
            <div className="min-w-0">
              <div className="text-sm font-bold tracking-tight text-text-primary">StudyFlow</div>
              <div className="text-[11px] font-medium text-text-muted">Offline Study OS</div>
            </div>
          )}
        </button>

        <button
          type="button"
          onClick={toggleSidebar}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className="rounded-lg p-1.5 text-text-muted transition-colors hover:bg-surface-subtle hover:text-text-primary"
        >
          {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
        </button>
      </div>

      {/* Main navigation */}
      <nav aria-label="Main navigation" className="flex-1 space-y-1 px-3 py-3">
        {PRIMARY_NAV.map((item) => {
          const Icon = item.icon;
          const active = activePage === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActivePage(item.id)}
              title={collapsed ? item.label : undefined}
              className={cn(
                'group relative flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-150',
                active
                  ? 'bg-gradient-to-r from-blue-500/18 via-blue-500/10 to-transparent text-text-primary'
                  : 'text-text-secondary hover:bg-surface-subtle/70 hover:text-text-primary',
                collapsed && 'justify-center px-0'
              )}
            >
              {active && (
                <span className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-gradient-to-b from-blue-400 to-violet-500" />
              )}
              <Icon
                className={cn(
                  'h-[18px] w-[18px] shrink-0 transition-colors',
                  active ? 'text-blue-400' : 'text-text-muted group-hover:text-text-primary'
                )}
              />
              {!collapsed && <span className="truncate">{item.label}</span>}
            </button>
          );
        })}
      </nav>

      {/* Bottom section: Offline indicator & Settings */}
      <div className="space-y-2 border-t border-border p-3">
        {!collapsed && (
          <div className="flex items-center gap-2 rounded-xl border border-teal-500/20 bg-teal-500/8 px-3 py-2 text-[11px] text-teal-400">
            <WifiOff className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate font-medium">Local SQLite • Offline Ready</span>
          </div>
        )}

        <button
          type="button"
          onClick={() => setActivePage('settings')}
          title={collapsed ? 'Settings' : undefined}
          className={cn(
            'group relative flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-150',
            activePage === 'settings'
              ? 'bg-gradient-to-r from-blue-500/18 via-blue-500/10 to-transparent text-text-primary'
              : 'text-text-secondary hover:bg-surface-subtle/70 hover:text-text-primary',
            collapsed && 'justify-center px-0'
          )}
        >
          {activePage === 'settings' && (
            <span className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-gradient-to-b from-blue-400 to-violet-500" />
          )}
          <Settings
            className={cn(
              'h-[18px] w-[18px] shrink-0',
              activePage === 'settings' ? 'text-blue-400' : 'text-text-muted group-hover:text-text-primary'
            )}
          />
          {!collapsed && <span>Settings</span>}
        </button>
      </div>
    </aside>
  );
}
