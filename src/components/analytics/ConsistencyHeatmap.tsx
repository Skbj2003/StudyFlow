import { Card, CardHeader } from '@/components/common/Card';
import type { HeatmapCell } from '@/services/analytics/productivityEngine';
import { cn } from '@/utils/cn';
import { formatHoursMinutes } from '@/utils/date';

const LEVEL_CLASSES: Record<HeatmapCell['level'], string> = {
  0: 'bg-surface-subtle/75 border-border',
  1: 'bg-blue-500/25 border-blue-500/30',
  2: 'bg-blue-500/50 border-blue-400/40',
  3: 'bg-indigo-500/75 border-indigo-400/50',
  4: 'bg-teal-400 border-teal-300',
};

const DAY_LABELS = ['Sun', '', 'Tue', '', 'Thu', '', 'Sat'];

export function ConsistencyHeatmap({
  weeks,
  activeDaysCount,
}: {
  weeks: HeatmapCell[][];
  activeDaysCount: number;
}) {
  return (
    <Card className="p-5">
      <CardHeader
        title="Yearly Study Consistency Heatmap"
        subtitle={`${activeDaysCount} active study ${activeDaysCount === 1 ? 'day' : 'days'} recorded over the past 52 weeks`}
        action={
          <div className="flex items-center gap-1.5 text-[11px] text-text-muted">
            <span>Less</span>
            {([0, 1, 2, 3, 4] as const).map((lvl) => (
              <span
                key={lvl}
                className={cn('h-3 w-3 rounded-[3px] border', LEVEL_CLASSES[lvl])}
              />
            ))}
            <span>More</span>
          </div>
        }
      />

      <div className="mt-5 overflow-x-auto pb-2">
        <div className="inline-flex items-start gap-2">
          {/* Day-of-week legend */}
          <div className="grid grid-rows-7 gap-1 pr-1 text-[10px] leading-3 text-text-muted">
            {DAY_LABELS.map((lbl, idx) => (
              <span key={idx} className="flex h-3 items-center">
                {lbl}
              </span>
            ))}
          </div>

          {/* 52 week columns */}
          <div className="flex gap-1">
            {weeks.map((week, wIdx) => (
              <div key={wIdx} className="grid grid-rows-7 gap-1">
                {week.map((cell) => (
                  <div
                    key={cell.dateKey}
                    title={`${cell.dateKey}: ${
                      cell.minutes > 0 ? formatHoursMinutes(cell.minutes) : 'No study recorded'
                    }`}
                    className={cn(
                      'h-3 w-3 rounded-[3px] border transition-transform hover:scale-125',
                      LEVEL_CLASSES[cell.level]
                    )}
                  />
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
    </Card>
  );
}
