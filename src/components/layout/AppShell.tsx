import { AlertTriangle, CheckCircle2, Info, Loader2, RotateCcw, X } from 'lucide-react';
import type { ReactNode } from 'react';
import { Button } from '@/components/common/Button';
import { QuickModals } from '@/components/common/QuickModals';
import { Sidebar } from '@/components/layout/Sidebar';
import { TopBar } from '@/components/layout/TopBar';
import { useAppStore } from '@/store/useAppStore';

export function AppShell({ children }: { children: ReactNode }) {
  const isHydrating = useAppStore((s) => s.isHydrating);
  const dataError = useAppStore((s) => s.dataError);
  const toast = useAppStore((s) => s.toast);
  const dismissToast = useAppStore((s) => s.dismissToast);
  const recoveredSessionNotice = useAppStore((s) => s.recoveredSessionNotice);
  const dismissRecoveredNotice = useAppStore((s) => s.dismissRecoveredNotice);
  const setActivePage = useAppStore((s) => s.setActivePage);

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-canvas text-text-primary">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <TopBar />

        {dataError && (
          <div className="flex items-center justify-between gap-3 border-b border-rose-500/30 bg-rose-500/12 px-6 py-2.5 text-xs text-rose-300">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0 text-rose-400" />
              <span>Database initialization error: {dataError}</span>
            </div>
          </div>
        )}

        {recoveredSessionNotice && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-teal-500/30 bg-teal-500/10 px-6 py-2.5 text-xs text-teal-300">
            <div className="flex items-center gap-2">
              <RotateCcw className="h-4 w-4 shrink-0 text-teal-400" />
              <span>
                Active study session recovered safely from local SQLite after app restart.
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  dismissRecoveredNotice();
                  setActivePage('tracker');
                }}
              >
                Open Timer
              </Button>
              <button
                type="button"
                onClick={dismissRecoveredNotice}
                aria-label="Dismiss recovery banner"
                className="rounded p-1 text-text-secondary hover:text-text-primary"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}

        <main className="flex-1 overflow-y-auto px-6 py-6">
          {isHydrating ? (
            <div className="flex h-full flex-col items-center justify-center gap-3 text-text-secondary">
              <Loader2 className="h-7 w-7 animate-spin text-blue-400" />
              <p className="text-xs font-medium">Loading local SQLite study database...</p>
            </div>
          ) : (
            <div className="mx-auto max-w-[1440px]">{children}</div>
          )}
        </main>
      </div>

      {toast && (
        <div className="fixed bottom-5 right-5 z-50 flex max-w-sm items-center gap-2.5 rounded-xl border border-border-strong bg-surface-elevated px-4 py-3 text-xs shadow-2xl">
          {toast.tone === 'success' && <CheckCircle2 className="h-4 w-4 shrink-0 text-teal-400" />}
          {toast.tone === 'error' && <AlertTriangle className="h-4 w-4 shrink-0 text-rose-400" />}
          {toast.tone === 'info' && <Info className="h-4 w-4 shrink-0 text-blue-400" />}
          <span className="text-text-primary">{toast.message}</span>
          <button
            type="button"
            onClick={dismissToast}
            aria-label="Dismiss notification"
            className="ml-1 rounded p-0.5 text-text-muted hover:text-text-primary"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      <QuickModals />
    </div>
  );
}
