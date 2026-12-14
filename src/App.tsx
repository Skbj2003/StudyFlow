import { useCallback, useEffect, useRef } from 'react';
import { AppShell } from '@/components/layout/AppShell';
import { DesktopStickyNote } from '@/components/sticky/DesktopStickyNote';
import { useOnlineBackupSync } from '@/hooks/useOnlineBackupSync';
import { useThemeSync } from '@/hooks/useThemeSync';
import { Analytics } from '@/pages/Analytics';
import { Dashboard } from '@/pages/Dashboard';
import { DayPlanner } from '@/pages/DayPlanner';
import { Examinations } from '@/pages/Examinations';
import { Settings } from '@/pages/Settings';
import { StudyTracker } from '@/pages/StudyTracker';
import { Subjects } from '@/pages/Subjects';
import {
  isStickyNoteWindow,
  notifyCrossWindowDataChanged,
  subscribeCrossWindowSync,
} from '@/services/desktop/stickyWindowService';
import { sendStudyNotification } from '@/services/notifications/notificationService';
import { computeElapsedTimerMs, useAppStore } from '@/store/useAppStore';

export function App() {
  const stickyMode = isStickyNoteWindow();

  const activePage = useAppStore((s) => s.activePage);
  const theme = useAppStore((s) => s.settings.theme);
  const notificationsEnabled = useAppStore((s) => s.settings.notificationsEnabled);
  const soundEnabled = useAppStore((s) => s.settings.soundEnabled);
  const activeTimer = useAppStore((s) => s.activeTimer);
  const initializeApp = useAppStore((s) => s.initializeApp);
  const refreshAll = useAppStore((s) => s.refreshAll);
  const stopAndSaveTimer = useAppStore((s) => s.stopAndSaveTimer);
  const showToast = useAppStore((s) => s.showToast);
  const runPendingBackupCheck = useAppStore((s) => s.runPendingBackupCheck);

  const autoCompletingTokenRef = useRef<string | null>(null);

  useEffect(() => {
    void initializeApp();
  }, [initializeApp]);

  useThemeSync(theme);

  useEffect(() => {
    if (stickyMode) return;
    return subscribeCrossWindowSync(() => {
      void refreshAll();
    });
  }, [stickyMode, refreshAll]);

  const handleReconnect = useCallback(() => {
    void runPendingBackupCheck();
  }, [runPendingBackupCheck]);

  useOnlineBackupSync(!stickyMode, handleReconnect);

  useEffect(() => {
    if (stickyMode) return;
    if (!activeTimer || activeTimer.mode !== 'countdown' || activeTimer.status !== 'running') {
      return;
    }
    const checkCountdown = () => {
      const target = activeTimer.targetDurationMs ?? 0;
      if (target <= 0) return;
      const elapsed = computeElapsedTimerMs(activeTimer, Date.now());
      if (elapsed >= target && autoCompletingTokenRef.current !== activeTimer.sessionToken) {
        autoCompletingTokenRef.current = activeTimer.sessionToken;
        void (async () => {
          await stopAndSaveTimer();
          await notifyCrossWindowDataChanged();
          showToast('success', 'Countdown finished! Your study session has been saved.');
          await sendStudyNotification({
            title: 'StudyFlow Timer Complete',
            body: 'Great focus block! Your study session was automatically recorded.',
            enabled: notificationsEnabled,
            playSound: soundEnabled,
          });
        })();
      }
    };

    checkCountdown();
    const interval = window.setInterval(checkCountdown, 1000);
    return () => window.clearInterval(interval);
  }, [stickyMode, activeTimer, notificationsEnabled, soundEnabled, showToast, stopAndSaveTimer]);

  if (stickyMode) {
    return <DesktopStickyNote />;
  }

  const renderPage = () => {
    switch (activePage) {
      case 'dashboard':
        return <Dashboard />;
      case 'planner':
        return <DayPlanner />;
      case 'tracker':
        return <StudyTracker />;
      case 'subjects':
        return <Subjects />;
      case 'analytics':
        return <Analytics />;
      case 'examinations':
        return <Examinations />;
      case 'settings':
        return <Settings />;
      default:
        return <Dashboard />;
    }
  };

  return <AppShell>{renderPage()}</AppShell>;
}

export default App;
