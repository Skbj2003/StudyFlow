import { useEffect } from 'react';

export function useOnlineBackupSync(enabled: boolean, onOnline: () => void): void {
  useEffect(() => {
    if (!enabled) return;
    window.addEventListener('online', onOnline);
    return () => window.removeEventListener('online', onOnline);
  }, [enabled, onOnline]);
}
