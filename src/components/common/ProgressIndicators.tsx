import { cn } from '@/utils/cn';

interface ProgressRingProps {
  percentage: number;
  size?: number;
  strokeWidth?: number;
  label?: string;
  sublabel?: string;
}

export function ProgressRing({
  percentage,
  size = 136,
  strokeWidth = 10,
  label,
  sublabel,
}: ProgressRingProps) {
  const clamped = Math.min(100, Math.max(0, percentage));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (clamped / 100) * circumference;

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <defs>
          <linearGradient id="studyflow-ring-grad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#3B82F6" />
            <stop offset="55%" stopColor="#8B5CF6" />
            <stop offset="100%" stopColor="#14B8A6" />
          </linearGradient>
        </defs>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          className="text-surface-subtle"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="url(#studyflow-ring-grad)"
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          strokeLinecap="round"
          className="transition-all duration-500 ease-out"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="text-2xl font-bold tracking-tight text-text-primary tabular-nums">
          {label ?? `${Math.round(clamped)}%`}
        </span>
        {sublabel && <span className="mt-0.5 text-[11px] text-text-secondary">{sublabel}</span>}
      </div>
    </div>
  );
}

interface SegmentedArcGaugeProps {
  percentage: number;
  segments?: number;
  centerLabel?: string;
}

export function SegmentedArcGauge({
  percentage,
  segments = 20,
  centerLabel,
}: SegmentedArcGaugeProps) {
  const clamped = Math.min(100, Math.max(0, percentage));
  const activeCount = Math.round((clamped / 100) * segments);

  return (
    <div className="relative flex flex-col items-center">
      <svg viewBox="0 0 220 128" className="w-full max-w-[230px] overflow-visible">
        {Array.from({ length: segments }).map((_, index) => {
          const angle = Math.PI + (index / (segments - 1)) * Math.PI;
          const innerR = 72;
          const outerR = 92;
          const cx = 110;
          const cy = 108;
          const x1 = cx + Math.cos(angle) * innerR;
          const y1 = cy + Math.sin(angle) * innerR;
          const x2 = cx + Math.cos(angle) * outerR;
          const y2 = cy + Math.sin(angle) * outerR;
          const active = index < activeCount;

          return (
            <line
              key={index}
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              strokeWidth={7}
              strokeLinecap="round"
              className={cn(
                'transition-colors duration-300',
                active ? 'stroke-blue-500' : 'stroke-surface-subtle'
              )}
            />
          );
        })}
      </svg>
      <div className="-mt-12 text-center">
        <div className="text-3xl font-bold tracking-tight text-text-primary tabular-nums">
          {centerLabel ?? `${Math.round(clamped)}%`}
        </div>
      </div>
    </div>
  );
}

export function SegmentedLinearBar({
  percentage,
  segments = 10,
}: {
  percentage: number;
  segments?: number;
}) {
  const clamped = Math.min(100, Math.max(0, percentage));
  const activeCount = Math.round((clamped / 100) * segments);

  return (
    <div className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${segments}, minmax(0, 1fr))` }}>
      {Array.from({ length: segments }).map((_, i) => (
        <span
          key={i}
          className={cn(
            'h-1.5 rounded-full transition-colors duration-300',
            i < activeCount
              ? 'bg-gradient-to-r from-blue-500 to-violet-500'
              : 'bg-surface-subtle'
          )}
        />
      ))}
    </div>
  );
}
