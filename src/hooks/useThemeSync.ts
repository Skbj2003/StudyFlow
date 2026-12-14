import { useEffect } from 'react';
import type { ThemeMode } from '@/types/domain';

export function useThemeSync(theme: ThemeMode): void {
  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove('dark', 'light');
    root.classList.add(theme);
  }, [theme]);
}
