import { useState } from 'react';
import { ArrowUpRight, TrendingDown, TrendingUp } from 'lucide-react';
import type { Activity, SportFilter, SummaryData } from '@/types';
import { formatDistance, parseMovingTime } from '@/hooks/useActivities';
import { useLocale } from '@/hooks/useLocale';
import {
  getMonthlyTargetKm,
  getWeeklyTargetKm,
  getYearlyTargetKm,
} from '@/utils/yearTargetUtils';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { ProgressBar } from '@/components/ui/progress-bar';
import { Tracker, type TrackerBlockProps } from '@/components/ui/tracker';
import TopProjectedStat from '@/components/TopProjectedStat';
import { cx } from '@/lib/utils';

interface StatsCardsProps {
  activities: Activity[];
  allActivities: Activity[];
  summary: SummaryData;
  year: number | null;
  filter: SportFilter;
  onSelectActivity: (a: Activity) => void;
  onOpenYearTarget?: (year: number) => void;
  className?: string;
}

function toLocalDateStr(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function formatHours(secs: number): string {
  const h = (secs / 3600).toFixed(1);
  return `${h}h`;
}

interface KpiGoalCardProps {
  title: string;
  currentText: string;
  unitText: string;
  targetLabel: string;
  percent: number;
  diff: number;
  diffBadgeText: string;
  metaText: string;
  compareText: string;
  onClick?: () => void;
}

function KpiGoalCard({
  title,
  currentText,
  unitText,
  targetLabel,
  percent,
  diff,
  diffBadgeText,
  metaText,
  compareText,
  onClick,
}: KpiGoalCardProps) {
  const clamped = Math.max(
    0,
    Math.min(100, Number.isFinite(percent) ? percent : 0)
  );
  const badgeVariant = diff > 0 ? 'success' : diff < 0 ? 'error' : 'neutral';

  return (
    <Card
      className={cx(
        'flex flex-col justify-between gap-3 p-4 transition-colors',
        onClick &&
          'cursor-pointer hover:border-gray-300 hover:bg-gray-50/60 dark:hover:border-gray-700 dark:hover:bg-gray-900/50'
      )}
      onClick={onClick}
    >
      <div>
        <div className="flex items-center justify-between gap-2">
          <span className="flex items-center gap-1 text-xs font-medium text-gray-500 dark:text-gray-400">
            {title}
            {onClick && (
              <ArrowUpRight className="size-3.5 text-gray-400 dark:text-gray-500" />
            )}
          </span>
          <Badge variant={badgeVariant}>
            {diff > 0 ? (
              <TrendingUp className="size-3" />
            ) : diff < 0 ? (
              <TrendingDown className="size-3" />
            ) : null}
            <span className="font-mono tabular-nums">{diffBadgeText}</span>
          </Badge>
        </div>

        <p className="mt-2 font-mono text-2xl font-semibold tracking-tight text-gray-900 tabular-nums sm:text-3xl dark:text-gray-50">
          {currentText}
          {unitText && (
            <span className="ml-1 font-sans text-xs font-normal text-gray-500 dark:text-gray-400">
              {unitText}
            </span>
          )}
        </p>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2 text-xs text-gray-500 tabular-nums dark:text-gray-400">
          <span className="truncate font-mono">{targetLabel}</span>
          <span className="shrink-0 font-mono font-medium text-gray-900 dark:text-gray-50">
            {Math.round(clamped)}%
          </span>
        </div>
        <ProgressBar
          value={clamped}
          variant={clamped >= 100 ? 'success' : 'default'}
          showAnimation
        />
        <div className="flex items-center justify-between gap-2 border-t border-gray-100 pt-2.5 text-[11px] text-gray-500 tabular-nums dark:border-gray-800/80 dark:text-gray-400">
          <span className="truncate font-mono">{metaText}</span>
          <span className="shrink-0">{compareText}</span>
        </div>
      </div>
    </Card>
  );
}

export function StatsCards({
  activities,
  allActivities,
  summary,
  year,
  filter,
  onSelectActivity,
  onOpenYearTarget,
  className,
}: StatsCardsProps) {
  const { t, locale } = useLocale();

  const [now] = useState(() => new Date());
  const refDate = (() => {
    if (!summary.exportedAt) return now;
    const parsed = new Date(summary.exportedAt);
    return Number.isNaN(parsed.getTime()) ? now : parsed;
  })();
  const currentYear = year ?? refDate.getFullYear();
  const yearlyTargetKm = getYearlyTargetKm(currentYear);
  const monthlyTargetKm = getMonthlyTargetKm(
    refDate.getFullYear(),
    refDate.getMonth() + 1
  );
  const weeklyTargetKm = getWeeklyTargetKm(refDate.getFullYear());
  const yearGoalMeters = yearlyTargetKm * 1000;
  const monthGoalMeters = monthlyTargetKm * 1000;
  const weekGoalMeters = weeklyTargetKm * 1000;

  const yearActivities = activities.filter((a) => {
    const d = new Date(a.start_date_local);
    return d.getFullYear() === currentYear;
  });
  const yearDistance = yearActivities.reduce((s, a) => s + a.distance, 0);
  const yearCount = yearActivities.length;
  const yearSeconds = yearActivities.reduce(
    (s, a) => s + parseMovingTime(a.moving_time),
    0
  );

  // Last year same period comparison (aligned to refDate)
  const isComparingCurrentYear = currentYear === refDate.getFullYear();
  const lastYearCutoff = new Date(
    currentYear - 1,
    refDate.getMonth(),
    refDate.getDate(),
    refDate.getHours(),
    refDate.getMinutes(),
    refDate.getSeconds()
  );
  const lastYearActivities = allActivities.filter((a) => {
    const d = new Date(a.start_date_local);
    if (d.getFullYear() !== currentYear - 1) return false;
    if (filter !== 'all' && a.type !== filter) return false;
    return isComparingCurrentYear ? d <= lastYearCutoff : true;
  });
  const lastYearDistance = lastYearActivities.reduce(
    (s, a) => s + a.distance,
    0
  );
  const yearDiff = yearDistance - lastYearDistance;

  // Current month stats (aligned to refDate)
  const monthActivities = allActivities.filter((a) => {
    const d = new Date(a.start_date_local);
    if (
      d.getFullYear() !== refDate.getFullYear() ||
      d.getMonth() !== refDate.getMonth()
    )
      return false;
    if (filter !== 'all' && a.type !== filter) return false;
    return true;
  });
  const monthDistance = monthActivities.reduce((s, a) => s + a.distance, 0);
  const monthCount = monthActivities.length;
  const monthSeconds = monthActivities.reduce(
    (s, a) => s + parseMovingTime(a.moving_time),
    0
  );

  // Last month same period comparison (aligned to refDate)
  const targetMonth = refDate.getMonth() === 0 ? 11 : refDate.getMonth() - 1;
  const targetMonthYear =
    refDate.getMonth() === 0
      ? refDate.getFullYear() - 1
      : refDate.getFullYear();
  const daysInTargetMonth = new Date(
    targetMonthYear,
    targetMonth + 1,
    0
  ).getDate();
  const lastMonthCutoff = new Date(
    targetMonthYear,
    targetMonth,
    Math.min(refDate.getDate(), daysInTargetMonth),
    refDate.getHours(),
    refDate.getMinutes(),
    refDate.getSeconds()
  );
  const lastMonthActivities = allActivities.filter((a) => {
    const d = new Date(a.start_date_local);
    if (d.getFullYear() !== targetMonthYear || d.getMonth() !== targetMonth)
      return false;
    if (filter !== 'all' && a.type !== filter) return false;
    return d <= lastMonthCutoff;
  });
  const lastMonthDistance = lastMonthActivities.reduce(
    (s, a) => s + a.distance,
    0
  );
  const monthDiff = monthDistance - lastMonthDistance;

  // Current week stats — week starts on Monday (aligned to refDate)
  const dayOfWeek = refDate.getDay();
  const daysSinceMon = (dayOfWeek + 6) % 7;
  const weekStart = new Date(refDate.getTime() - daysSinceMon * 86400000);
  weekStart.setHours(0, 0, 0, 0);
  const weekActivities = allActivities.filter((a) => {
    const d = new Date(a.start_date_local);
    if (d < weekStart || d > refDate) return false;
    if (filter !== 'all' && a.type !== filter) return false;
    return true;
  });
  const weekDistance = weekActivities.reduce((s, a) => s + a.distance, 0);
  const weekCount = weekActivities.length;
  const weekSeconds = weekActivities.reduce(
    (s, a) => s + parseMovingTime(a.moving_time),
    0
  );

  // Last week same period comparison (aligned to refDate)
  const lastWeekStart = new Date(weekStart.getTime() - 7 * 86400000);
  const lastWeekSamePoint = new Date(refDate.getTime() - 7 * 86400000);
  const lastWeekActivities = allActivities.filter((a) => {
    const d = new Date(a.start_date_local);
    if (d < lastWeekStart || d > lastWeekSamePoint) return false;
    if (filter !== 'all' && a.type !== filter) return false;
    return true;
  });
  const lastWeekDistance = lastWeekActivities.reduce(
    (s, a) => s + a.distance,
    0
  );
  const weekDiff = weekDistance - lastWeekDistance;

  const { currentStreak, longestStreak, currentWeekStreak, longestWeekStreak } =
    summary.streaks;

  const yearPercent = Math.min((yearDistance / yearGoalMeters) * 100, 100);
  const monthPercent = Math.min((monthDistance / monthGoalMeters) * 100, 100);
  const weekPercent = Math.min((weekDistance / weekGoalMeters) * 100, 100);

  // Build 14-day Tremor Tracker data
  const todayKey = toLocalDateStr(now);
  const trackerDays = Array.from({ length: 14 }, (_, i) => {
    const date = new Date(now.getTime() - (13 - i) * 86400000);
    const key = toLocalDateStr(date);
    const dayActs = allActivities.filter((a) => {
      if (filter !== 'all' && a.type !== filter) return false;
      return a.start_date_local.slice(0, 10) === key;
    });
    const distKm = dayActs.reduce((s, a) => s + a.distance, 0) / 1000;
    return {
      key,
      hasActivity: dayActs.length > 0,
      isToday: key === todayKey,
      distKm,
      acts: dayActs,
    };
  });

  const activeIn14Days = trackerDays.filter((d) => d.hasActivity).length;
  const trackerData: TrackerBlockProps[] = trackerDays.map((d) => ({
    key: d.key,
    color: d.hasActivity
      ? 'bg-emerald-500'
      : d.isToday
        ? 'bg-blue-400/70'
        : 'bg-gray-200 dark:bg-gray-800',
    tooltip: d.hasActivity
      ? `${d.key} · ${d.distKm.toFixed(1)} km`
      : d.isToday
        ? `${d.key} · ${locale === 'zh' ? '今日待运动' : 'Today'}`
        : `${d.key} · ${locale === 'zh' ? '休息' : 'Rest'}`,
    onClick: d.acts.length > 0 ? () => onSelectActivity(d.acts[0]) : undefined,
  }));

  const countUnit = locale === 'zh' ? '次' : 'runs';
  const targetPrefix = locale === 'zh' ? '目标' : 'Target';

  const formatDiff = (diff: number) => {
    const sign = diff > 0 ? '+' : diff < 0 ? '-' : '';
    return `${sign}${formatDistance(Math.abs(diff))} km`;
  };

  const kpiCards: Array<KpiGoalCardProps & { key: string }> = [
    {
      key: 'yearly',
      title: t('yearlyGoal'),
      currentText: formatDistance(yearDistance),
      unitText: 'km',
      targetLabel: `${targetPrefix} ${yearlyTargetKm} km`,
      percent: yearPercent,
      diff: yearDiff,
      diffBadgeText: formatDiff(yearDiff),
      metaText: `${yearCount} ${countUnit} · ${formatHours(yearSeconds)}`,
      compareText: t('vsLastYear'),
      onClick: onOpenYearTarget
        ? () => onOpenYearTarget(currentYear)
        : undefined,
    },
    {
      key: 'monthly',
      title: t('monthlyGoal'),
      currentText: formatDistance(monthDistance),
      unitText: 'km',
      targetLabel: `${targetPrefix} ${monthlyTargetKm.toFixed(1)} km`,
      percent: monthPercent,
      diff: monthDiff,
      diffBadgeText: formatDiff(monthDiff),
      metaText: `${monthCount} ${countUnit} · ${formatHours(monthSeconds)}`,
      compareText: t('vsLastMonth'),
    },
    {
      key: 'weekly',
      title: locale === 'zh' ? '周目标' : 'WEEKLY GOAL',
      currentText: formatDistance(weekDistance),
      unitText: 'km',
      targetLabel: `${targetPrefix} ${weeklyTargetKm.toFixed(1)} km`,
      percent: weekPercent,
      diff: weekDiff,
      diffBadgeText: formatDiff(weekDiff),
      metaText: `${weekCount} ${countUnit} · ${formatHours(weekSeconds)}`,
      compareText: locale === 'zh' ? 'vs 上周同期' : 'vs last week',
    },
  ];

  return (
    <div
      className={cx(
        'grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4',
        className
      )}
    >
      {kpiCards.map(({ key, ...cardProps }) => (
        <KpiGoalCard key={key} {...cardProps} />
      ))}

      {/* Streak + Tremor Tracker */}
      <Card className="flex flex-col justify-between gap-3 p-4">
        <div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
              {t('streak')}
            </span>
            <Badge variant="warning">
              <span className="font-mono tabular-nums">
                {currentWeekStreak} {t('weeks')}
              </span>
            </Badge>
          </div>
          <p className="mt-2 font-mono text-2xl font-semibold tracking-tight text-gray-900 tabular-nums sm:text-3xl dark:text-gray-50">
            {currentStreak}
            <span className="ml-1 font-sans text-xs font-normal text-gray-500 dark:text-gray-400">
              {t('days')}
            </span>
          </p>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
            <span>{locale === 'zh' ? '近 14 天活跃' : 'Last 14 days'}</span>
            <span className="font-mono font-medium text-gray-900 tabular-nums dark:text-gray-50">
              {activeIn14Days}/14
            </span>
          </div>
          <Tracker data={trackerData} className="h-6" />
          <div className="flex items-center justify-between border-t border-gray-100 pt-2.5 text-[11px] text-gray-500 tabular-nums dark:border-gray-800/80 dark:text-gray-400">
            <span>
              {t('longest')}: {longestStreak} {t('days')} / {longestWeekStreak}{' '}
              {t('weeks')}
            </span>
          </div>
        </div>
      </Card>

      {/* Mobile projected row shortcut */}
      <div className="sm:col-span-2 lg:hidden">
        <Card className="overflow-hidden p-0">
          <TopProjectedStat
            activities={allActivities}
            onOpenModal={onOpenYearTarget}
            variant="row"
            className="border-t-0"
          />
        </Card>
      </div>
    </div>
  );
}
