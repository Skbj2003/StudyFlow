import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { cn } from '@/utils/cn';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'outline';
  size?: 'sm' | 'md' | 'lg';
  icon?: ReactNode;
}

export function Button({
  children,
  className,
  variant = 'secondary',
  size = 'md',
  icon,
  type = 'button',
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-xl font-medium transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/60 disabled:pointer-events-none disabled:opacity-50',
        size === 'sm' && 'h-8 px-3 text-xs',
        size === 'md' && 'h-9 px-3.5 text-sm',
        size === 'lg' && 'h-10 px-4 text-sm',
        variant === 'primary' &&
          'bg-gradient-to-r from-blue-600 via-blue-500 to-indigo-500 text-white shadow-glow hover:brightness-110 active:scale-[0.99]',
        variant === 'secondary' &&
          'bg-surface-elevated text-text-primary border border-border hover:border-border-strong hover:bg-surface-subtle',
        variant === 'outline' &&
          'border border-border bg-transparent text-text-secondary hover:border-border-strong hover:text-text-primary',
        variant === 'ghost' &&
          'bg-transparent text-text-secondary hover:bg-surface-subtle hover:text-text-primary',
        className
      )}
      {...props}
    >
      {icon}
      {children}
    </button>
  );
}
