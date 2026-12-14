import { useMemo, useState } from 'react';
import { Award, BarChart3, Calendar, CheckCircle2, Clock, TrendingUp } from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ConsistencyHeatmap } from '@/components/analytics/ConsistencyHeatmap';
import { ProductivityBreakdownCard } from '@/components/analytics/ProductivityBreakdownCard';
import { Badge } from '@/components/common/Badge';
import { Card } from '@/components/common/Card';
import { EmptyState } from '@/components/common/EmptyState';
import { computeProductivityReport } from '@/services/analytics/productivityEngine';
import { useAppStore } from '@/store/useAppStore';
import { cn } from '@/utils/cn';
import { formatHoursMinutes } from '@/utils/date';

export function Analytics() {
  const subjects = useAppStore((s) => s.subjects);
  const topics = useAppStore((s) => s.topics);
  const tasks = useAppStore((s) => s.tasks);
  const sessions = useAppStore((s) => s.sessions);
  const settings = useAppStore((s) => s.settings);

  const [periodTab, setPeriodTab] = useState<'weekly' | 'monthly' | 'subjects'>('weekly');

  const report = useMemo(
    () =>
      computeProductivityReport({
        subjects,
        topics,
        tasks,
        sessions,
        dailyTargetMinutes: settings.dailyTargetMinutes,
        weeklyTargetMinutes: settings.weeklyTargetMinutes,
      }),
    [subjects, topics, tasks, sessions, settings.dailyTargetMinutes, settings.weeklyTargetMinutes]
  );

  return (
    <div className="space-y-5">
      {/* Top KPI Row: Daily & Weekly Highlights */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card variant="ambient-blue" className="p-5">
          <div className="flex items-center justify-between text-xs text-text-secondary">
            <span>Daily Study (Actual / Planned)</span>
            <Clock className="h-4 w-4 text-blue-400" />
          </div>
          <div className="mt-2.5 text-2xl font-bold text-text-primary tabular-nums">
            {formatHoursMinutes(report.daily.actualMinutes)}
          </div>
          <p className="mt-1 text-xs text-text-secondary tabular-nums">
            Planned: {formatHoursMinutes(report.daily.plannedMinutes)} • Target: {report.daily.dailyTargetAttainment}%
          </p>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between text-xs text-text-secondary">
            <span>Today&apos;s Task Completion</span>
            <CheckCircle2 className="h-4 w-4 text-teal-400" />
          </div>
          <div className="mt-2.5 text-2xl font-bold text-text-primary tabular-nums">
            {report.daily.taskCompletionRate}%
          </div>
          <p className="mt-1 text-xs text-text-secondary tabular-nums">
            {report.daily.completedTasks} of {report.daily.totalTasks} scheduled tasks completed
          </p>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between text-xs text-text-secondary">
            <span>Weekly Total &amp; Daily Average</span>
            <TrendingUp className="h-4 w-4 text-violet-400" />
          </div>
          <div className="mt-2.5 text-2xl font-bold text-text-primary tabular-nums">
            {formatHoursMinutes(report.weekly.totalMinutes)}
          </div>
          <p className="mt-1 text-xs text-text-secondary tabular-nums">
            Daily avg: {formatHoursMinutes(report.weekly.averageDailyMinutes)} • {report.weekly.weeklyTargetAttainment}% of weekly goal
          </p>
        </Card>

        <Card variant="ambient-teal" className="p-5">
          <div className="flex items-center justify-between text-xs text-text-secondary">
            <span>Most Productive Day (Week)</span>
            <Award className="h-4 w-4 text-amber-400" />
          </div>
          <div className="mt-2.5 truncate text-lg font-bold text-text-primary">
            {report.weekly.mostProductiveDay
              ? report.weekly.mostProductiveDay.label
              : 'No sessions this week'}
          </div>
          <p className="mt-1 text-xs text-teal-400 tabular-nums">
            {report.weekly.mostProductiveDay
              ? `${formatHoursMinutes(report.weekly.mostProductiveDay.minutes)} logged`
              : 'Record a study session to populate'}
          </p>
        </Card>
      </div>

      {/* Middle Row: Multi-Factor Productivity Score + Planned vs Actual / Period Charts */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <ProductivityBreakdownCard score={report.productivityScore} />

        {/* Tabbed Analytical Charts: Weekly Planned vs Actual | Monthly 30d Trend | Subject Analytics */}
        <Card className="p-5 xl:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold text-text-primary">
                {periodTab === 'weekly'
                  ? 'Planned vs Actual Study Hours (Current Week)'
                  : periodTab === 'monthly'
                    ? '30-Day Study Hours Trend & Monthly Summary'
                    : 'Subject Time Share & Target Progress'}
              </h3>
              <p className="mt-0.5 text-xs text-text-secondary">
                {periodTab === 'weekly'
                  ? 'Compares time-blocked planner tasks against recorded study sessions'
                  : periodTab === 'monthly'
                    ? `${formatHoursMinutes(report.monthly.totalMinutes)} studied • ${report.monthly.completedTasks} tasks completed in last 30 days`
                    : 'All-time recorded hours, percentage share, and target progress'}
              </p>
            </div>

            <div className="inline-flex rounded-xl border border-border bg-surface-elevated p-1">
              {(['weekly', 'monthly', 'subjects'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setPeriodTab(t)}
                  className={cn(
                    'rounded-lg px-3 py-1 text-xs font-medium capitalize transition-colors',
                    periodTab === t
                      ? 'bg-blue-600 text-white'
                      : 'text-text-secondary hover:text-text-primary'
                  )}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          {periodTab === 'weekly' && (
            <div className="mt-6 h-[320px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={report.weekly.days} margin={{ top: 10, right: 10, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" vertical={false} />
                  <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fill: '#94A3B8', fontSize: 12 }} />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: '#64748B', fontSize: 11 }}
                    unit="h"
                    domain={[0, (max: number) => Math.max(4, Math.ceil(max))]}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0D1323',
                      border: '1px solid rgba(148,163,184,0.22)',
                      borderRadius: '12px',
                      fontSize: '12px',
                      color: '#F1F5F9',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Bar name="Planned (hrs)" dataKey="plannedHours" fill="#6366F1" radius={[6, 6, 0, 0]} maxBarSize={26} />
                  <Bar name="Actual (hrs)" dataKey="actualHours" fill="#14B8A6" radius={[6, 6, 0, 0]} maxBarSize={26} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}

          {periodTab === 'monthly' && (
            <div className="mt-5 space-y-5">
              <div className="h-[235px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={report.monthly.trend} margin={{ top: 10, right: 10, left: -16, bottom: 0 }}>
                    <defs>
                      <linearGradient id="monthlyAreaGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.45} />
                        <stop offset="95%" stopColor="#3B82F6" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" vertical={false} />
                    <XAxis
                      dataKey="shortDate"
                      axisLine={false}
                      tickLine={false}
                      interval={4}
                      tick={{ fill: '#94A3B8', fontSize: 11 }}
                    />
                    <YAxis
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: '#64748B', fontSize: 11 }}
                      unit="h"
                      domain={[0, (max: number) => Math.max(4, Math.ceil(max))]}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0D1323',
                        border: '1px solid rgba(148,163,184,0.22)',
                        borderRadius: '12px',
                        fontSize: '12px',
                        color: '#F1F5F9',
                      }}
                      formatter={(val: number) => [`${val} hrs`, 'Studied']}
                    />
                    <Area
                      type="monotone"
                      dataKey="hours"
                      stroke="#3B82F6"
                      strokeWidth={2.5}
                      fillOpacity={1}
                      fill="url(#monthlyAreaGrad)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>

              <div className="border-t border-border pt-3">
                <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-text-primary">
                  <Calendar className="h-3.5 w-3.5 text-blue-400" />
                  <span>30-Day Subject Distribution</span>
                </div>
                {report.monthly.subjectDistribution.length === 0 ? (
                  <p className="text-xs text-text-secondary">No sessions recorded in the past 30 days.</p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {report.monthly.subjectDistribution.map((s) => (
                      <span
                        key={s.subjectId}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-surface-elevated px-3 py-1 text-xs"
                      >
                        <span className="h-2 w-2 rounded-full" style={{ backgroundColor: s.color }} />
                        <span className="font-medium text-text-primary">{s.name}</span>
                        <span className="text-text-secondary tabular-nums">
                          {s.hours}h ({s.percent}%)
                        </span>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {periodTab === 'subjects' && (
            <div className="mt-5">
              {report.subjects.length === 0 ? (
                <EmptyState
                  icon={<BarChart3 className="h-5 w-5" />}
                  title="No subjects available"
                  description="Add subjects to track total study hours and percentage distribution."
                />
              ) : (
                <div className="max-h-[325px] space-y-3 overflow-y-auto pr-1">
                  {report.subjects.map((sub) => (
                    <div
                      key={sub.subjectId}
                      className="rounded-xl border border-border bg-surface-elevated/60 p-3.5"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <div className="flex items-center gap-2">
                          <span
                            className="h-2.5 w-2.5 rounded-full"
                            style={{ backgroundColor: sub.color }}
                          />
                          <span className="font-semibold text-text-primary">{sub.name}</span>
                        </div>
                        <div className="flex items-center gap-3 tabular-nums">
                          <span className="text-text-secondary">
                            {sub.completedHours}h / {sub.targetHours}h
                          </span>
                          <Badge tone="blue">{sub.shareOfTotalPercent}% of study time</Badge>
                        </div>
                      </div>
                      <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-surface-subtle">
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${sub.progressPercent}%`,
                            backgroundColor: sub.color,
                          }}
                        />
                      </div>
                      <div className="mt-1.5 flex justify-between text-[11px] text-text-secondary tabular-nums">
                        <span>Target progress: {sub.progressPercent}%</span>
                        <span>
                          Topics mastered: {sub.completedTopics} / {sub.totalTopics}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </Card>
      </div>

      {/* Bottom Row: GitHub-Style 365-Day Study Consistency Heatmap */}
      <ConsistencyHeatmap
        weeks={report.heatmapWeeks}
        activeDaysCount={report.activeDaysPastYear}
      />
    </div>
  );
}
