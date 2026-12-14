import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from '@/utils/cn';

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
  variant?: 'default' | 'elevated' | 'ambient-blue' | 'ambient-teal';
  interactive?: boolean;
}

export function Card({
  children,
  className,
  variant = 'default',
  interactive = false,
  ...props
}: CardProps) {
  return (
    <div
      className={cn(
        'rounded-2xl border border-border bg-surface shadow-card transition-all duration-200',
        variant === 'elevated' && 'bg-surface-elevated border-border-strong',
        variant === 'ambient-blue' && 'card-ambient-blue border-blue-500/20',
        variant === 'ambient-teal' && 'card-ambient-teal border-teal-500/20',
        interactive && 'hover:border-border-strong hover:-translate-y-0.5',
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export function CardHeader({
  title,
  subtitle,
  action,
  className,
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('flex items-start justify-between gap-3', className)}>
      <div className="min-w-0">
        <h3 className="text-sm font-semibold tracking-tight text-text-primary">{title}</h3>
        {subtitle && <p className="mt-0.5 text-xs text-text-secondary">{subtitle}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}
