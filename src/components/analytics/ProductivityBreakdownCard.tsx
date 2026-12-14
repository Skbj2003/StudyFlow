import { Badge } from '@/components/common/Badge';
import { Card, CardHeader } from '@/components/common/Card';
import { SegmentedArcGauge } from '@/components/common/ProgressIndicators';
import type { ProductivityReport } from '@/services/analytics/productivityEngine';

export function ProductivityBreakdownCard({
  score,
}: {
  score: ProductivityReport['productivityScore'];
}) {
  return (
    <Card className="flex flex-col justify-between p-5 xl:col-span-5">
      <CardHeader
        title="Multi-Factor Productivity Index"
        subtitle="Transparent weighted blend of consistency, tasks, planning alignment, and targets"
        action={<Badge tone="blue">{score.overall}/100</Badge>}
      />

      <div className="my-3 flex justify-center">
        <SegmentedArcGauge
          percentage={score.overall}
          segments={22}
          centerLabel={`${score.overall}%`}
        />
      </div>

      <div className="space-y-3 border-t border-border pt-3.5">
        {score.factors.map((factor) => (
          <div key={factor.label} className="space-y-1">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-text-primary">
                {factor.label}{' '}
                <span className="text-[11px] text-text-muted">({factor.weightPercent}% weight)</span>
              </span>
              <span className="font-semibold text-blue-400 tabular-nums">
                {factor.scorePercent}%
              </span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-subtle">
              <div
                className="h-full rounded-full bg-gradient-to-r from-blue-500 via-indigo-500 to-teal-400 transition-all duration-300"
                style={{ width: `${factor.scorePercent}%` }}
              />
            </div>
            <div className="text-[11px] text-text-secondary">{factor.detail}</div>
          </div>
        ))}
      </div>
    </Card>
  );
}
