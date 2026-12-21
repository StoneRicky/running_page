import { useState, useMemo, useEffect, memo } from 'react';
import { ArrowLeft, Clock, Flame } from 'lucide-react';
import type { Activity } from '@/types';
import {
  DIST_UNIT,
  calculateYearTargetStat,
  type YearTargetStat,
} from '@/utils/yearTargetUtils';
import {
  computeMonthlyGoalTracker,
  type MonthlyGoalStatus,
} from '@/utils/summaryAnalytics';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ProgressBar } from '@/components/ui/progress-bar';
import { Tracker, type TrackerBlockProps } from '@/components/ui/tracker';
import { cx } from '@/lib/utils';
import ProgressLineChart from './ProgressLineChart';

interface YearTargetModalProps {
  activities: Activity[];
  availableYears: number[];
  initialYear?: number | string;
  onBack?: () => void;
  onEnsureYears?: (years: number[]) => void;
  embedded?: boolean;
}

const formatNumber = (num: number, decimals = 1): string => {
  const fixed = num.toFixed(decimals);
  const parts = fixed.split('.');
  parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return parts.join('.');
};

const formatShortDate = (dateStr?: string, year?: number): string => {
  if (!dateStr) return '';
  if (year && dateStr.startsWith(`${year}-`)) {
    return dateStr.slice(5);
  }
  return dateStr;
};

const YearTargetModal = ({
  activities,
  availableYears: propYears,
  initialYear,
  onBack,
  onEnsureYears,
  embedded = false,
}: YearTargetModalProps) => {
  const [currentActualYear] = useState(() => new Date().getFullYear());

  const defaultYear = initialYear
    ? parseInt(initialYear.toString(), 10) || currentActualYear
    : currentActualYear;

  const [selectedYear, setSelectedYear] = useState<number>(defaultYear);

  useEffect(() => {
    onEnsureYears?.([selectedYear]);
  }, [selectedYear, onEnsureYears]);

  const availableYears = useMemo(() => {
    const numYears = [...propYears];
    if (!numYears.includes(currentActualYear)) {
      numYears.push(currentActualYear);
    }
    return Array.from(new Set(numYears)).sort((a, b) => b - a);
  }, [propYears, currentActualYear]);

  const stats: YearTargetStat = useMemo(() => {
    return calculateYearTargetStat(selectedYear, activities);
  }, [selectedYear, activities]);

  const monthlyTracker = useMemo(
    () =>
      computeMonthlyGoalTracker({
        activities,
        year: selectedYear,
        targetDistanceKm: stats.targetDistance,
        isZh: true,
      }),
    [activities, selectedYear, stats.targetDistance]
  );

  const trackerColorMap: Record<MonthlyGoalStatus, string> = {
    hit: 'bg-emerald-500',
    current: 'bg-blue-500',
    miss: 'bg-amber-400/85 dark:bg-amber-500/75',
    future: 'bg-gray-200 dark:bg-gray-800',
  };

  const monthlyTrackerData: TrackerBlockProps[] = monthlyTracker.items.map(
    (item) => {
      const diffText =
        item.status === 'future'
          ? '未到来'
          : item.diffKm >= 0
            ? `超额 +${item.diffKm.toFixed(1)} ${DIST_UNIT}`
            : `差额 ${item.diffKm.toFixed(1)} ${DIST_UNIT}`;
      return {
        key: item.month,
        color: trackerColorMap[item.status],
        tooltip: `${selectedYear}年${item.month}月 · ${item.distanceKm.toFixed(1)} / ${item.targetKm.toFixed(1)} ${DIST_UNIT}（${diffText}）`,
      };
    }
  );

  const dateValue = stats.isCompleted
    ? formatShortDate(stats.completionDate, selectedYear) || '已完成'
    : stats.isPastYear
      ? '未达成'
      : formatShortDate(stats.estimatedGoalDate, selectedYear) || '推算中';

  const dateFullText = stats.isCompleted
    ? stats.completionDate
    : stats.estimatedGoalDate;

  const Container = embedded ? 'div' : 'main';

  return (
    <Container
      className={
        embedded
          ? 'space-y-4'
          : 'mx-auto max-w-[1400px] space-y-5 px-4 py-6 sm:px-6'
      }
    >
      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 md:justify-start">
        {onBack && (
          <div className="inline-flex items-center gap-2 rounded-md border border-gray-200 bg-white py-1 pr-3.5 pl-1.5 shadow-xs sm:gap-2.5 sm:pr-4 dark:border-gray-800 dark:bg-[#090E1A]">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={onBack}
              className="text-foreground h-7 gap-1.5 rounded-md px-2.5 text-xs font-medium hover:bg-blue-50 hover:text-blue-600 dark:hover:bg-blue-950/50 dark:hover:text-blue-400"
            >
              <ArrowLeft className="size-3.5" />
              返回
            </Button>
            <span className="bg-border/80 h-4 w-px" aria-hidden="true" />
            <h1 className="text-foreground shrink-0 text-sm font-bold tracking-tight">
              年度目标
            </h1>
          </div>
        )}

        <div className="inline-flex h-9 max-w-full items-center gap-0.5 overflow-x-auto rounded-md border border-gray-200 bg-gray-100 p-1 shadow-xs [scrollbar-width:none] dark:border-gray-800 dark:bg-gray-900 [&::-webkit-scrollbar]:hidden">
          {availableYears.map((yr) => {
            const isSelected = yr === selectedYear;
            const isCurr = yr === currentActualYear;
            return (
              <Button
                type="button"
                key={yr}
                variant={isSelected ? 'primary' : 'ghost'}
                size="sm"
                onClick={() => setSelectedYear(yr)}
                className={cx(
                  'h-7 gap-1 rounded-sm px-2.5 font-mono text-xs tabular-nums',
                  isSelected && 'shadow-xs'
                )}
              >
                <span>{yr}</span>
                {isCurr && (
                  <Flame
                    className={cx(
                      'size-3.5',
                      isSelected
                        ? 'text-white'
                        : 'text-blue-600 dark:text-blue-400'
                    )}
                  />
                )}
              </Button>
            );
          })}
        </div>
      </div>

      {/* Layer 1: Hero Progress Card */}
      <Card className="gap-0 p-4 sm:p-6">
        <div>
          <div className="flex items-center justify-between gap-2 text-xs">
            <p className="font-medium text-gray-500 dark:text-gray-400">
              {selectedYear} 年度目标
            </p>
            <Badge
              variant={
                stats.isCompleted || (!stats.isPastYear && stats.isAhead)
                  ? 'success'
                  : stats.isPastYear
                    ? 'neutral'
                    : 'warning'
              }
            >
              <span className="font-mono tabular-nums">
                {stats.isCompleted
                  ? '已达成'
                  : stats.isPastYear
                    ? '未达成'
                    : stats.isAhead
                      ? `超前 +${stats.scheduleDiff.toFixed(1)} ${DIST_UNIT}`
                      : `落后 ${stats.scheduleDiff.toFixed(1)} ${DIST_UNIT}`}
              </span>
            </Badge>
          </div>
          <p className="mt-1 font-mono text-3xl font-bold tracking-tight tabular-nums sm:text-4xl">
            {formatNumber(stats.completedDistance, 2)}
            <span className="text-muted-foreground ml-1.5 text-sm font-normal">
              / {formatNumber(stats.targetDistance, 0)} {DIST_UNIT}
            </span>
            <span className="text-primary ml-2.5 text-lg font-bold sm:text-xl">
              {stats.progressRate.toFixed(1)}%
            </span>
          </p>
        </div>

        <div className="mt-4">
          <div className="relative my-1.5">
            <ProgressBar
              value={Math.min(100, stats.progressRate)}
              variant={stats.isCompleted ? 'success' : 'default'}
              showAnimation
            />
            {stats.isCurrentYear && (
              <div
                className="pointer-events-none absolute inset-y-0 z-10 -translate-x-1/2"
                style={{
                  left: `${Math.min(100, Math.max(0, stats.timeProgressRate))}%`,
                }}
              >
                <div className="bg-foreground/80 h-full w-[2px] shadow-xs" />
              </div>
            )}
          </div>

          <div className="text-muted-foreground mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs tabular-nums sm:text-sm">
            {stats.isCurrentYear ? (
              <span className="flex items-center gap-1.5">
                <Clock className="size-3.5" />
                <span>时间流逝</span>
                <span className="text-primary font-mono font-semibold">
                  {stats.timeProgressRate.toFixed(1)}%
                </span>
                <span className="font-mono">
                  · 第 {stats.dayOfYear}/{stats.totalDays} 天
                </span>
              </span>
            ) : (
              <span className="font-mono">
                共 {stats.totalDays} 天 · 年度已结算
              </span>
            )}
            <span
              className={cx(
                'font-mono font-semibold',
                stats.isCompleted
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-foreground/80'
              )}
            >
              {stats.isCompleted
                ? `超额 +${formatNumber(stats.completedDistance - stats.targetDistance, 2)} ${DIST_UNIT}`
                : stats.isPastYear
                  ? `差额 ${formatNumber(stats.targetDistance - stats.completedDistance, 2)} ${DIST_UNIT}`
                  : `仍需 ${formatNumber(stats.targetDistance - stats.completedDistance, 2)} ${DIST_UNIT}`}
            </span>
          </div>
        </div>
      </Card>

      {/* Layer 2: Trend Area Chart Card */}
      <Card className="p-4 sm:p-6">
        <h2 className="mb-3 text-sm font-semibold tracking-tight text-gray-900 dark:text-gray-50">
          {selectedYear} 年累计跑量趋势
        </h2>
        <ProgressLineChart
          year={selectedYear}
          targetDistance={stats.targetDistance}
          activities={activities}
        />
      </Card>

      {/* Layer 2.5: 12-Month Goal Tracker */}
      <Card className="p-4 sm:p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold tracking-tight text-gray-900 dark:text-gray-50">
              月度达标追踪
            </h2>
            <p className="mt-0.5 font-mono text-xs text-gray-500 tabular-nums dark:text-gray-400">
              按当月天数折算 · 日均 {monthlyTracker.dailyTargetKm.toFixed(2)}{' '}
              {DIST_UNIT}
            </p>
          </div>
          <Badge
            variant={
              monthlyTracker.elapsedMonths > 0 &&
              monthlyTracker.hitCount >= monthlyTracker.elapsedMonths
                ? 'success'
                : 'neutral'
            }
          >
            <span className="font-mono tabular-nums">
              {monthlyTracker.hitCount} / 12 个月达标
            </span>
          </Badge>
        </div>

        <Tracker data={monthlyTrackerData} className="h-8 gap-1" />

        <div className="mt-1.5 grid grid-cols-12 gap-1 text-center font-mono text-[10px] text-gray-500 tabular-nums sm:text-[11px] dark:text-gray-400">
          {monthlyTracker.items.map((item) => (
            <span key={item.month}>{item.label}</span>
          ))}
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-gray-100 pt-2.5 text-[11px] text-gray-500 tabular-nums dark:border-gray-800/80 dark:text-gray-400">
          <span className="font-mono">
            月均实际 {monthlyTracker.avgMonthlyKm.toFixed(1)} {DIST_UNIT}
            {monthlyTracker.bestMonth &&
              ` · 最高 ${monthlyTracker.bestMonth.month}月 (${monthlyTracker.bestMonth.distanceKm.toFixed(1)} ${DIST_UNIT})`}
          </span>
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1">
              <span className="size-2 rounded-[2px] bg-emerald-500" />
              达标
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="size-2 rounded-[2px] bg-blue-500" />
              进行中
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="size-2 rounded-[2px] bg-amber-400/85 dark:bg-amber-500/75" />
              未达标
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="size-2 rounded-[2px] bg-gray-200 dark:bg-gray-800" />
              未到
            </span>
          </div>
        </div>
      </Card>

      {/* Layer 3: 4-Cell Tremor KPI Overview Strip */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {/* Tile 1: Projected / Final Distance */}
        <Card className="flex flex-col justify-between gap-2 p-4">
          <div>
            <p className="text-xs font-medium text-gray-500 dark:text-gray-400">
              {stats.isPastYear ? '最终跑量' : '全年预计'}
            </p>
            <p className="mt-2 font-mono text-2xl font-semibold tracking-tight whitespace-nowrap text-gray-900 tabular-nums dark:text-gray-50">
              {formatNumber(
                stats.isPastYear
                  ? stats.completedDistance
                  : stats.projectedYearDistance,
                1
              )}
              <span className="ml-1 font-sans text-xs font-normal text-gray-500 dark:text-gray-400">
                {DIST_UNIT}
              </span>
            </p>
          </div>
          <p className="truncate border-t border-gray-100 pt-2.5 font-mono text-[11px] text-gray-500 tabular-nums sm:text-xs dark:border-gray-800/80 dark:text-gray-400">
            理论应跑 {formatNumber(stats.expectedDistance, 0)} {DIST_UNIT}
          </p>
        </Card>

        {/* Tile 2: Estimated / Completion Date */}
        <Card className="flex flex-col justify-between gap-2 p-4">
          <div>
            <p className="text-xs font-medium text-gray-500 dark:text-gray-400">
              {stats.isCompleted
                ? '达标日期'
                : stats.isPastYear
                  ? '挑战结果'
                  : '预计达标'}
            </p>
            <p
              title={dateFullText}
              className={cx(
                'mt-2 font-mono text-2xl font-semibold tracking-tight whitespace-nowrap tabular-nums',
                stats.isCompleted
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : stats.isPastYear
                    ? 'text-gray-500 dark:text-gray-400'
                    : 'text-gray-900 dark:text-gray-50'
              )}
            >
              {dateValue}
            </p>
          </div>
          <p className="truncate border-t border-gray-100 pt-2.5 font-mono text-[11px] text-gray-500 tabular-nums sm:text-xs dark:border-gray-800/80 dark:text-gray-400">
            {stats.isPastYear
              ? `${selectedYear} 已结束`
              : stats.isCompleted
                ? '已提前达标'
                : `剩余 ${stats.remainingDays} 天`}
          </p>
        </Card>

        {/* Tile 3: Actual Daily Pace */}
        <Card className="flex flex-col justify-between gap-2 p-4">
          <div>
            <p className="text-xs font-medium text-gray-500 dark:text-gray-400">
              {stats.isPastYear ? '当年日均' : '当前日均'}
            </p>
            <p className="mt-2 font-mono text-2xl font-semibold tracking-tight whitespace-nowrap text-gray-900 tabular-nums dark:text-gray-50">
              {stats.actualDailyDistance.toFixed(2)}
              <span className="ml-1 font-sans text-xs font-normal text-gray-500 dark:text-gray-400">
                {DIST_UNIT}/天
              </span>
            </p>
          </div>
          <p className="truncate border-t border-gray-100 pt-2.5 font-mono text-[11px] text-gray-500 tabular-nums sm:text-xs dark:border-gray-800/80 dark:text-gray-400">
            {stats.runCount} 次 · 活跃 {stats.activeRunDays} 天
          </p>
        </Card>

        {/* Tile 4: Required Daily Quota */}
        <Card className="flex flex-col justify-between gap-2 p-4">
          <div>
            <p className="text-xs font-medium text-gray-500 dark:text-gray-400">
              剩余日均
            </p>
            {stats.isPastYear ? (
              <p className="mt-2 font-mono text-2xl font-semibold tracking-tight text-gray-500 dark:text-gray-400">
                已结算
              </p>
            ) : stats.isCompleted ? (
              <p className="mt-2 font-mono text-2xl font-semibold tracking-tight text-emerald-600 dark:text-emerald-400">
                已达标
              </p>
            ) : (
              <p className="mt-2 font-mono text-2xl font-semibold tracking-tight whitespace-nowrap text-gray-900 tabular-nums dark:text-gray-50">
                {stats.requiredDailyDistance.toFixed(2)}
                <span className="ml-1 font-sans text-xs font-normal text-gray-500 dark:text-gray-400">
                  {DIST_UNIT}/天
                </span>
              </p>
            )}
          </div>
          <p className="truncate border-t border-gray-100 pt-2.5 font-mono text-[11px] text-gray-500 tabular-nums sm:text-xs dark:border-gray-800/80 dark:text-gray-400">
            {stats.isPastYear
              ? '年度已结束'
              : stats.isCompleted
                ? '无需额外配额'
                : `周 ${stats.requiredWeeklyDistance.toFixed(1)} · 月 ${stats.requiredMonthlyDistance.toFixed(0)} ${DIST_UNIT}`}
          </p>
        </Card>
      </div>
    </Container>
  );
};

export default memo(YearTargetModal);
