import { useState, useMemo, useEffect, memo } from 'react';
import {
  ArrowLeft,
  Calendar,
  Clock,
  Flame,
  Footprints,
  Target,
  TrendingUp,
} from 'lucide-react';
import type { Activity } from '@/types';
import {
  DIST_UNIT,
  calculateYearTargetStat,
  type YearTargetStat,
} from '@/utils/yearTargetUtils';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { cn } from '@/lib/utils';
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
          <div className="glass-regular inline-flex items-center gap-2 rounded-full border py-1 pr-3.5 pl-1.5 sm:gap-2.5 sm:pr-4">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={onBack}
              className="text-foreground hover:bg-primary/10 hover:text-primary h-7 gap-1.5 rounded-full px-2.5 text-xs font-medium"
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

        <div className="glass-regular inline-flex h-9 max-w-full items-center gap-0.5 overflow-x-auto rounded-full border p-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {availableYears.map((yr) => {
            const isSelected = yr === selectedYear;
            const isCurr = yr === currentActualYear;
            return (
              <Button
                type="button"
                key={yr}
                variant={isSelected ? 'default' : 'ghost'}
                size="sm"
                onClick={() => setSelectedYear(yr)}
                className={cn(
                  'h-7 gap-1 rounded-full px-2.5 font-mono text-xs tabular-nums',
                  isSelected &&
                    'bg-primary hover:bg-primary/90 text-primary-foreground'
                )}
              >
                <span>{yr}</span>
                {isCurr && (
                  <Flame
                    className={cn(
                      'size-3.5',
                      isSelected ? 'text-primary-foreground' : 'text-primary'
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
            <p className="text-muted-foreground">{selectedYear} 年度目标</p>
            <span
              className={cn(
                'font-mono font-semibold tabular-nums',
                stats.isCompleted || (!stats.isPastYear && stats.isAhead)
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-muted-foreground'
              )}
            >
              {stats.isCompleted
                ? '已达成'
                : stats.isPastYear
                  ? '未达成'
                  : stats.isAhead
                    ? `超前 +${stats.scheduleDiff.toFixed(1)} ${DIST_UNIT}`
                    : `落后 ${stats.scheduleDiff.toFixed(1)} ${DIST_UNIT}`}
            </span>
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
            <Progress
              value={Math.min(100, stats.progressRate)}
              className="bg-primary/15 h-2.5"
              indicatorClassName={
                stats.isCompleted ? 'bg-fitness-exercise' : 'bg-primary'
              }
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
              className={cn(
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

      {/* Layer 2: Trend Line Chart Card */}
      <Card className="gap-0 p-4 sm:p-6">
        <h2 className="mb-3 text-sm font-semibold tracking-tight">
          {selectedYear} 年累计跑量趋势
        </h2>
        <ProgressLineChart
          year={selectedYear}
          targetDistance={stats.targetDistance}
          activities={activities}
        />
      </Card>

      {/* Layer 3: 4-Cell KPI Overview Strip */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {/* Tile 1: Projected / Final Distance */}
        <Card className="gap-0 p-4">
          <div className="mb-2 flex items-center gap-2">
            <span className="bg-primary/12 text-primary inline-flex size-6 items-center justify-center rounded-full">
              <TrendingUp className="size-3.5" />
            </span>
            <span className="text-muted-foreground text-xs font-medium">
              {stats.isPastYear ? '最终跑量' : '全年预计'}
            </span>
          </div>
          <p className="text-primary font-mono text-2xl font-bold tracking-tight whitespace-nowrap tabular-nums">
            {formatNumber(
              stats.isPastYear
                ? stats.completedDistance
                : stats.projectedYearDistance,
              1
            )}
            <span className="text-muted-foreground ml-1 text-xs font-normal">
              {DIST_UNIT}
            </span>
          </p>
          <p className="text-muted-foreground mt-1 truncate font-mono text-[11px] tabular-nums sm:text-xs">
            理论应跑 {formatNumber(stats.expectedDistance, 0)} {DIST_UNIT}
          </p>
        </Card>

        {/* Tile 2: Estimated / Completion Date */}
        <Card className="gap-0 p-4">
          <div className="mb-2 flex items-center gap-2">
            <span className="bg-fitness-stand/12 text-fitness-stand inline-flex size-6 items-center justify-center rounded-full">
              <Calendar className="size-3.5" />
            </span>
            <span className="text-muted-foreground text-xs font-medium">
              {stats.isCompleted
                ? '达标日期'
                : stats.isPastYear
                  ? '挑战结果'
                  : '预计达标'}
            </span>
          </div>
          <p
            title={dateFullText}
            className={cn(
              'font-mono text-2xl font-bold tracking-tight whitespace-nowrap tabular-nums',
              stats.isCompleted
                ? 'text-fitness-exercise'
                : stats.isPastYear
                  ? 'text-muted-foreground'
                  : 'text-foreground'
            )}
          >
            {dateValue}
          </p>
          <p className="text-muted-foreground mt-1 truncate font-mono text-[11px] tabular-nums sm:text-xs">
            {stats.isPastYear
              ? `${selectedYear} 已结束`
              : stats.isCompleted
                ? '已提前达标'
                : `剩余 ${stats.remainingDays} 天`}
          </p>
        </Card>

        {/* Tile 3: Actual Daily Pace */}
        <Card className="gap-0 p-4">
          <div className="mb-2 flex items-center gap-2">
            <span className="bg-fitness-exercise/12 text-fitness-exercise inline-flex size-6 items-center justify-center rounded-full">
              <Footprints className="size-3.5" />
            </span>
            <span className="text-muted-foreground text-xs font-medium">
              {stats.isPastYear ? '当年日均' : '当前日均'}
            </span>
          </div>
          <p className="font-mono text-2xl font-bold tracking-tight whitespace-nowrap tabular-nums">
            {stats.actualDailyDistance.toFixed(2)}
            <span className="text-muted-foreground ml-1 text-xs font-normal">
              {DIST_UNIT}/天
            </span>
          </p>
          <p className="text-muted-foreground mt-1 truncate font-mono text-[11px] tabular-nums sm:text-xs">
            {stats.runCount} 次 · 活跃 {stats.activeRunDays} 天
          </p>
        </Card>

        {/* Tile 4: Required Daily Quota */}
        <Card className="gap-0 p-4">
          <div className="mb-2 flex items-center gap-2">
            <span className="bg-fitness-streak/12 text-fitness-streak inline-flex size-6 items-center justify-center rounded-full">
              <Target className="size-3.5" />
            </span>
            <span className="text-muted-foreground text-xs font-medium">
              剩余日均
            </span>
          </div>
          {stats.isPastYear ? (
            <>
              <p className="text-muted-foreground font-mono text-2xl font-bold tracking-tight">
                已结算
              </p>
              <p className="text-muted-foreground mt-1 truncate font-mono text-[11px] sm:text-xs">
                年度已结束
              </p>
            </>
          ) : stats.isCompleted ? (
            <>
              <p className="text-fitness-exercise font-mono text-2xl font-bold tracking-tight">
                已达标
              </p>
              <p className="text-muted-foreground mt-1 truncate text-[11px] sm:text-xs">
                无需额外配额
              </p>
            </>
          ) : (
            <>
              <p className="font-mono text-2xl font-bold tracking-tight whitespace-nowrap tabular-nums">
                {stats.requiredDailyDistance.toFixed(2)}
                <span className="text-muted-foreground ml-1 text-xs font-normal">
                  {DIST_UNIT}/天
                </span>
              </p>
              <p className="text-muted-foreground mt-1 truncate font-mono text-[11px] tabular-nums sm:text-xs">
                周 {stats.requiredWeeklyDistance.toFixed(1)} · 月{' '}
                {stats.requiredMonthlyDistance.toFixed(0)} {DIST_UNIT}
              </p>
            </>
          )}
        </Card>
      </div>
    </Container>
  );
};

export default memo(YearTargetModal);
