import type { StickyTheme } from '@/components/sticky/stickyThemes';
import { cn } from '@/utils/cn';

interface StickyScratchpadProps {
  theme: StickyTheme;
  value: string;
  onChange: (next: string) => void;
}

export function StickyScratchpad({ theme, value, onChange }: StickyScratchpadProps) {
  return (
    <div className="flex flex-1 flex-col px-3.5 py-3">
      <div
        className={cn(
          'flex flex-1 flex-col overflow-hidden rounded-2xl border p-3',
          theme.cardBg,
          theme.cardBorder
        )}
      >
        <div
          className={cn(
            'mb-1.5 flex items-center justify-between text-[11px] font-semibold',
            theme.textSecondary
          )}
        >
          <span>Quick Study Scratchpad</span>
          <span className={cn('text-[10px] font-normal', theme.textMuted)}>Auto-saved</span>
        </div>
        <textarea
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Write formulas, key definitions, room numbers, or quick study reminders here..."
          style={{
            backgroundImage:
              'repeating-linear-gradient(transparent, transparent 23px, rgba(148, 163, 184, 0.18) 24px)',
            lineHeight: '24px',
          }}
          className="w-full flex-1 resize-none bg-transparent text-xs leading-6 outline-none placeholder:opacity-60"
        />
      </div>
    </div>
  );
}
