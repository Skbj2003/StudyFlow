import { BarChart3 } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Card, CardHeader } from '@/components/common/Card';
import type { DashboardMetrics } from '@/services/analytics/dashboardMetrics';

export function WeeklyOverviewChart({
  weeklyHours,
}: {
  weeklyHours: DashboardMetrics['weeklyHours'];
}) {
  const totalMinutes = weeklyHours.reduce((sum, d) => sum + d.minutes, 0);
  const totalHoursLabel = (totalMinutes / 60).toFixed(1);

  return (
    <Card className="p-5">
      <CardHeader
        title="Weekly Study Overview"
        subtitle="Total recorded study hours for each day of the current week"
        action={
          <div className="flex items-center gap-2 rounded-xl border border-border bg-surface-elevated px-3 py-1.5 text-xs">
            <BarChart3 className="h-3.5 w-3.5 text-blue-400" />
            <span className="font-semibold text-text-primary tabular-nums">{totalHoursLabel}h</span>
            <span className="text-text-muted">this week</span>
          </div>
        }
      />

      <div className="mt-5 h-[240px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={weeklyHours} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
            <defs>
              <linearGradient id="weeklyBarGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#3B82F6" stopOpacity={0.95} />
                <stop offset="100%" stopColor="#6366F1" stopOpacity={0.45} />
              </linearGradient>
              <linearGradient id="weeklyTodayGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#14B8A6" stopOpacity={1} />
                <stop offset="100%" stopColor="#3B82F6" stopOpacity={0.65} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" vertical={false} />
            <XAxis
              dataKey="day"
              axisLine={false}
              tickLine={false}
              tick={{ fill: '#94A3B8', fontSize: 12 }}
            />
            <YAxis
              axisLine={false}
              tickLine={false}
              tick={{ fill: '#64748B', fontSize: 11 }}
              unit="h"
              domain={[0, (dataMax: number) => Math.max(4, Math.ceil(dataMax))]}
            />
            <Tooltip
              cursor={{ fill: 'rgba(59, 130, 246, 0.08)' }}
              contentStyle={{
                backgroundColor: '#0D1323',
                border: '1px solid rgba(148,163,184,0.22)',
                borderRadius: '12px',
                fontSize: '12px',
                color: '#F1F5F9',
              }}
              formatter={(value: number) => [`${value} hrs`, 'Studied']}
            />
            <Bar dataKey="hours" radius={[8, 8, 2, 2]} maxBarSize={38}>
              {weeklyHours.map((entry) => (
                <Cell
                  key={entry.dateKey}
                  fill={entry.isToday ? 'url(#weeklyTodayGrad)' : 'url(#weeklyBarGrad)'}
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
}
