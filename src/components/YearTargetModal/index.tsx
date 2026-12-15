import { useState, useMemo, memo } from 'react';
import {
  BarChart3,
  Calendar,
  Clock,
  Flag,
  Flame,
  Footprints,
  Target,
  TrendingUp,
  Trophy,
  Zap,
} from 'lucide-react';
import type { Activity } from '@/types';
import {
  DIST_UNIT,
  calculateYearTargetStat,
  type YearTargetStat,
} from '@/utils/yearTargetUtils';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';
import ProgressLineChart from './ProgressLineChart';

interface YearTargetModalProps {
  activities: Activity[];
  availableYears: number[];
  initialYear?: number | string;
  onClose: () => void;
  onEnsureYears?: (years: number[]) => void;
}

const formatNumber = (num: number, decimals = 1): string => {
  const fixed = num.toFixed(decimals);
  const parts = fixed.split('.');
  parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return parts.join('.');
};

const YearTargetModal = ({
  activities,
  availableYears: propYears,
  initialYear,
  onClose,
  onEnsureYears,
}: YearTargetModalProps) => {
  const [currentActualYear] = useState(() => new Date().getFullYear());
  const [viewMode, setViewMode] = useState<'bar' | 'chart'>('bar');

  const defaultYear = initialYear
    ? parseInt(initialYear.toString(), 10) || currentActualYear
    : currentActualYear;

  const [selectedYear, setSelectedYear] = useState<number>(defaultYear);

  const availableYears = useMemo(() => {
    const numYears = [...propYears];
    if (!numYears.includes(currentActualYear)) {
      numYears.push(currentActualYear);
    }
    return Array.from(new Set(numYears)).sort((a, b) => b - a);
  }, [propYears, currentActualYear]);

  const handleSelectYear = (yr: number) => {
    setSelectedYear(yr);
    onEnsureYears?.([yr]);
  };

  const stats: YearTargetStat = useMemo(() => {
    return calculateYearTargetStat(selectedYear, activities);
  }, [selectedYear, activities]);

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto p-5 sm:max-w-[680px] sm:p-6">
        <DialogHeader className="sr-only">
          <DialogTitle>{selectedYear} 年度跑量目标挑战</DialogTitle>
          <DialogDescription>
            查看年份跑量进度、时间流逝对比与达成所需配额预测
          </DialogDescription>
        </DialogHeader>

        {/* Header: Year Switcher + Status Badge */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 pr-7">
          <div className="border-border bg-muted/50 inline-flex flex-wrap items-center gap-1 rounded-full border p-1">
            {availableYears.map((yr) => {
              const isSelected = yr === selectedYear;
              const isCurr = yr === currentActualYear;
              return (
                <Button
                  type="button"
                  key={yr}
                  variant={isSelected ? 'default' : 'ghost'}
                  size="sm"
                  onClick={() => handleSelectYear(yr)}
                  className="h-7 gap-1 rounded-full px-3 font-mono text-xs tabular-nums"
                >
                  <span>{yr}</span>
                  {isCurr && <Flame className="size-3.5 text-amber-400" />}
                </Button>
              );
            })}
          </div>

          <div className="flex items-center">
            {stats.isCompleted ? (
              <Badge
                variant="outline"
                className="gap-1.5 border-emerald-500/30 bg-emerald-500/15 px-2.5 py-1 text-xs font-semibold text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-400"
              >
                <Trophy className="size-3.5" />
                <span>已达成 {stats.progressRate.toFixed(1)}%</span>
              </Badge>
            ) : stats.isPastYear ? (
              <Badge
                variant="secondary"
                className="gap-1.5 px-2.5 py-1 text-xs font-semibold"
              >
                <Flag className="size-3.5" />
                <span>最终完成 {stats.progressRate.toFixed(1)}%</span>
              </Badge>
            ) : stats.isAhead ? (
              <Badge
                variant="outline"
                className="gap-1.5 border-emerald-500/30 bg-emerald-500/15 px-2.5 py-1 text-xs font-semibold text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-400"
              >
                <Zap className="size-3.5" />
                <span className="font-mono tabular-nums">
                  超前进度 +{stats.scheduleDiff.toFixed(1)} {DIST_UNIT}
                </span>
              </Badge>
            ) : (
              <Badge
                variant="secondary"
                className="gap-1.5 px-2.5 py-1 text-xs font-semibold"
              >
                <Clock className="size-3.5" />
                <span className="font-mono tabular-nums">
                  落后进度 {stats.scheduleDiff.toFixed(1)} {DIST_UNIT}
                </span>
              </Badge>
            )}
          </div>
        </div>

        {/* Progress & Chart Section */}
        <Card className="bg-muted/30 gap-0 p-4">
          <div className="mb-3 flex items-center justify-between gap-2 text-xs sm:text-sm">
            <div className="flex items-center gap-2">
              <div>
                <span className="text-primary font-semibold">已完成: </span>
                <span className="text-foreground font-mono font-bold tabular-nums">
                  {formatNumber(stats.completedDistance, 2)} {DIST_UNIT}
                </span>
              </div>
              <Badge
                variant="secondary"
                className="bg-primary/12 text-primary font-mono text-xs font-bold tabular-nums"
              >
                {stats.progressRate.toFixed(1)}%
              </Badge>
            </div>
            <div>
              <span className="text-primary font-semibold">目标: </span>
              <span className="text-foreground font-mono font-bold tabular-nums">
                {formatNumber(stats.targetDistance, 0)} {DIST_UNIT}
              </span>
            </div>
          </div>

          <Tabs
            value={viewMode}
            onValueChange={(v) => setViewMode(v as 'bar' | 'chart')}
            className="gap-3"
          >
            <div className="border-border flex items-center justify-between border-t pt-2.5">
              <span className="text-muted-foreground text-xs font-medium sm:text-sm">
                {viewMode === 'bar' ? '进度刻度视图' : '年度趋势对比'}
              </span>
              <TabsList className="h-8">
                <TabsTrigger value="bar" className="gap-1.5 px-2.5 text-xs">
                  <BarChart3 className="size-3.5" />
                  <span>进度条</span>
                </TabsTrigger>
                <TabsTrigger value="chart" className="gap-1.5 px-2.5 text-xs">
                  <TrendingUp className="size-3.5" />
                  <span>趋势图</span>
                </TabsTrigger>
              </TabsList>
            </div>

            <TabsContent value="bar" className="mt-0">
              <div className="relative my-2">
                <Progress
                  value={Math.min(100, stats.progressRate)}
                  className="bg-muted h-2.5"
                  indicatorClassName={
                    stats.isCompleted ? 'bg-emerald-500' : 'bg-primary'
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

              <div className="text-muted-foreground mt-2.5 flex min-h-[22px] flex-wrap items-center justify-between gap-1 text-xs sm:text-sm">
                {stats.isCurrentYear ? (
                  <div className="flex items-center gap-1.5">
                    <Clock className="size-3.5" />
                    <span>时间流逝:</span>
                    <span className="text-primary font-mono font-bold tabular-nums">
                      {stats.timeProgressRate.toFixed(1)}%
                    </span>
                    <span className="font-mono tabular-nums">
                      (第 {stats.dayOfYear} 天 / 共 {stats.totalDays} 天)
                    </span>
                  </div>
                ) : (
                  <div />
                )}
                <span
                  className={cn(
                    'font-semibold',
                    stats.isCompleted
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-muted-foreground'
                  )}
                >
                  {stats.isCompleted ? '已完成' : '未完成'}
                </span>
              </div>
            </TabsContent>

            <TabsContent value="chart" className="mt-0">
              <ProgressLineChart
                year={selectedYear}
                targetDistance={stats.targetDistance}
                activities={activities}
              />
            </TabsContent>
          </Tabs>
        </Card>

        {/* 4 Core Dimensions Matrix (2x2 Grid) */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {/* Card 1: Basic Distance */}
          <Card className="bg-muted/30 hover:border-primary/40 gap-0 p-4 transition-colors">
            <div className="border-border mb-2.5 flex items-center justify-between border-b pb-2">
              <div className="flex items-center gap-2">
                <span className="bg-primary/12 text-primary inline-flex size-6 items-center justify-center rounded-md">
                  <Footprints className="size-3.5" />
                </span>
                <span className="text-primary text-sm font-bold">跑量进度</span>
              </div>
              <span className="text-muted-foreground text-[10px] font-bold tracking-wider uppercase">
                DISTANCE
              </span>
            </div>
            <div className="space-y-1.5 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground font-medium">
                  {stats.isPastYear ? '当年累计跑量:' : '本年已跑里程:'}
                </span>
                <span className="font-mono font-semibold tabular-nums">
                  {formatNumber(stats.completedDistance, 2)} {DIST_UNIT}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground font-medium">
                  {stats.isCompleted
                    ? '超额完成里程:'
                    : stats.isPastYear
                      ? '最终未达差额:'
                      : '仍需跑量:'}
                </span>
                <span className="font-mono font-semibold tabular-nums">
                  {stats.isCompleted ? '+' : ''}
                  {formatNumber(
                    stats.isCompleted
                      ? stats.completedDistance - stats.targetDistance
                      : stats.targetDistance - stats.completedDistance,
                    2
                  )}{' '}
                  {DIST_UNIT}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground font-medium">
                  累计跑步记录:
                </span>
                <span className="font-mono font-semibold tabular-nums">
                  {stats.runCount} 次 ({stats.activeRunDays} 天活跃)
                </span>
              </div>
            </div>
          </Card>

          {/* Card 2: Timeline Pacing */}
          <Card className="bg-muted/30 hover:border-primary/40 gap-0 p-4 transition-colors">
            <div className="border-border mb-2.5 flex items-center justify-between border-b pb-2">
              <div className="flex items-center gap-2">
                <span className="bg-primary/12 text-primary inline-flex size-6 items-center justify-center rounded-md">
                  <Calendar className="size-3.5" />
                </span>
                <span className="text-primary text-sm font-bold">
                  时间与节奏
                </span>
              </div>
              <span className="text-muted-foreground text-[10px] font-bold tracking-wider uppercase">
                TIMELINE
              </span>
            </div>
            <div className="space-y-1.5 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground font-medium">
                  当前理论应跑:
                </span>
                <span className="font-mono font-semibold tabular-nums">
                  {formatNumber(stats.expectedDistance, 1)} {DIST_UNIT}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground font-medium">
                  当前所处天数:
                </span>
                <span className="font-mono font-semibold tabular-nums">
                  第 {stats.dayOfYear} 天 / 共 {stats.totalDays} 天
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground font-medium">
                  全年剩余天数:
                </span>
                <span className="font-mono font-semibold tabular-nums">
                  {stats.remainingDays} 天
                </span>
              </div>
            </div>
          </Card>

          {/* Card 3: Required Quota */}
          <Card className="bg-muted/30 hover:border-primary/40 gap-0 p-4 transition-colors">
            <div className="border-border mb-2.5 flex items-center justify-between border-b pb-2">
              <div className="flex items-center gap-2">
                <span className="bg-primary/12 text-primary inline-flex size-6 items-center justify-center rounded-md">
                  <Target className="size-3.5" />
                </span>
                <span className="text-primary text-sm font-bold">
                  达成所需配额
                </span>
              </div>
              <span className="text-muted-foreground text-[10px] font-bold tracking-wider uppercase">
                QUOTA
              </span>
            </div>
            {stats.isPastYear ? (
              <div className="text-muted-foreground flex h-20 items-center justify-center text-center text-xs">
                该年度已结束结算
              </div>
            ) : stats.isCompleted ? (
              <div className="flex h-20 items-center justify-center text-center text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                已提前达标，无需额外跑量配额！
              </div>
            ) : (
              <div className="space-y-1.5 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground font-medium">
                    剩余每日需跑:
                  </span>
                  <span className="font-mono font-semibold tabular-nums">
                    {stats.requiredDailyDistance.toFixed(2)} {DIST_UNIT}/天
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground font-medium">
                    剩余每周需跑:
                  </span>
                  <span className="font-mono font-semibold tabular-nums">
                    {stats.requiredWeeklyDistance.toFixed(1)} {DIST_UNIT}/周
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground font-medium">
                    剩余每月需跑:
                  </span>
                  <span className="font-mono font-semibold tabular-nums">
                    {stats.requiredMonthlyDistance.toFixed(1)} {DIST_UNIT}/月
                  </span>
                </div>
              </div>
            )}
          </Card>

          {/* Card 4: Actual Rate & Projection */}
          <Card className="bg-muted/30 hover:border-primary/40 gap-0 p-4 transition-colors">
            <div className="border-border mb-2.5 flex items-center justify-between border-b pb-2">
              <div className="flex items-center gap-2">
                <span className="bg-primary/12 text-primary inline-flex size-6 items-center justify-center rounded-md">
                  <TrendingUp className="size-3.5" />
                </span>
                <span className="text-primary text-sm font-bold">
                  {stats.isPastYear ? '实际速率与结算' : '实际速率与预测'}
                </span>
              </div>
              <span className="text-muted-foreground text-[10px] font-bold tracking-wider uppercase">
                {stats.isPastYear ? 'SETTLED' : 'FORECAST'}
              </span>
            </div>
            <div className="space-y-1.5 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground font-medium">
                  {stats.isPastYear ? '当年实际日均:' : '当前实际日均:'}
                </span>
                <span className="font-mono font-semibold tabular-nums">
                  {stats.actualDailyDistance.toFixed(2)} {DIST_UNIT}/天
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground font-medium">
                  {stats.isCompleted
                    ? '实际达标日期:'
                    : stats.isPastYear
                      ? '挑战结果:'
                      : '预计达标日期:'}
                </span>
                <span className="font-mono font-semibold tabular-nums">
                  {stats.isCompleted
                    ? stats.completionDate || '已完成'
                    : stats.isPastYear
                      ? '未达成'
                      : stats.estimatedGoalDate || '推算中...'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground font-medium">
                  {stats.isPastYear ? '年度最终跑量:' : '全年预计总量:'}
                </span>
                <span className="font-mono font-semibold tabular-nums">
                  {formatNumber(
                    stats.isPastYear
                      ? stats.completedDistance
                      : stats.projectedYearDistance,
                    1
                  )}{' '}
                  {DIST_UNIT}
                </span>
              </div>
            </div>
          </Card>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default memo(YearTargetModal);
