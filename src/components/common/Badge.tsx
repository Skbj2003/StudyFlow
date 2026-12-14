import type { ReactNode } from 'react';
import { cn } from '@/utils/cn';

interface BadgeProps {
  children: ReactNode;
  tone?: 'neutral' | 'blue' | 'violet' | 'teal' | 'amber' | 'rose';
  className?: string;
}

const TONE_MAP: Record<NonNullable<BadgeProps['tone']>, string> = {
  neutral: 'bg-surface-subtle text-text-secondary border-border',
  blue: 'bg-blue-500/12 text-blue-400 border-blue-500/25',
  violet: 'bg-violet-500/12 text-violet-400 border-violet-500/25',
  teal: 'bg-teal-500/12 text-teal-400 border-teal-500/25',
  amber: 'bg-amber-500/12 text-amber-400 border-amber-500/25',
  rose: 'bg-rose-500/12 text-rose-400 border-rose-500/25',
};

export function Badge({ children, tone = 'neutral', className }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-medium leading-4',
        TONE_MAP[tone],
        className
      )}
    >
      {children}
    </span>
  );
}
