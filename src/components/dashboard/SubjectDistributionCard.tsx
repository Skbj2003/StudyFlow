import { BookOpen } from 'lucide-react';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { Button } from '@/components/common/Button';
import { Card, CardHeader } from '@/components/common/Card';
import { EmptyState } from '@/components/common/EmptyState';
import type { DashboardMetrics } from '@/services/analytics/dashboardMetrics';
import { formatHoursMinutes } from '@/utils/date';

export function SubjectDistributionCard({
  breakdown,
  onStartSession,
}: {
  breakdown: DashboardMetrics['subjectBreakdown'];
  onStartSession: () => void;
}) {
  return (
    <Card className="flex flex-col p-5">
      <CardHeader
        title="Subject Distribution"
        subtitle="Share of study time across your subjects"
      />

      {breakdown.length === 0 ? (
        <EmptyState
          className="mt-5 flex-1"
          icon={<BookOpen className="h-5 w-5" />}
          title="No study time recorded yet"
          description="Record a focus session or manual study entry to see how your hours distribute across subjects."
          action={
            <Button variant="secondary" size="sm" onClick={onStartSession}>
              Open Study Tracker
            </Button>
          }
        />
      ) : (
        <div className="mt-4 grid flex-1 grid-cols-1 items-center gap-4 sm:grid-cols-2">
          <div className="h-[190px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={breakdown}
                  dataKey="minutes"
                  nameKey="name"
                  innerRadius={52}
                  outerRadius={78}
                  paddingAngle={3}
                  stroke="none"
                >
                  {breakdown.map((item) => (
                    <Cell key={item.subjectId} fill={item.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0D1323',
                    border: '1px solid rgba(148,163,184,0.22)',
                    borderRadius: '12px',
                    fontSize: '12px',
                    color: '#F1F5F9',
                  }}
                  formatter={(value: number) => [formatHoursMinutes(value), 'Time']}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="space-y-2.5">
            {breakdown.slice(0, 5).map((item) => (
              <div key={item.subjectId} className="flex items-center justify-between gap-2 text-xs">
                <div className="flex min-w-0 items-center gap-2">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: item.color }}
                  />
                  <span className="truncate font-medium text-text-primary">{item.name}</span>
                </div>
                <span className="shrink-0 text-text-secondary tabular-nums">
                  {formatHoursMinutes(item.minutes)} ({item.percent}%)
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </Card>
  );
}
