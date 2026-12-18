import { useEffect, useMemo, useState } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Clock,
  Flame,
  Heart,
  Minus,
  Plus,
  Zap,
} from 'lucide-react';
import type { Activity } from '@/types';
import { formatPace, parseMovingTime } from '@/hooks/useActivities';
import { useLocale } from '@/hooks/useLocale';
import { useIsMobile } from '@/hooks/useMobileLayout';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';

type Dimension = 'year' | 'month' | 'day';

interface SummaryPageProps {
  activities: Activity[];
  availableYears: number[];
  latestYear: number;
  onBack: () => void;
  onSelectActivity: (activity: Activity) => void;
  onEnsureYears?: (years: number[]) => void;
}

interface PeriodRow {
  key: string;
  label: string;
  chartLabel: string;
  distanceMeters: number;
  distanceKm: number;
  count: number;
  totalSeconds: number;
  avgSpeed: number;
  avgHr: number | null;
  totalElevation: number;
  maxDistanceKm: number;
  activities: Activity[];
  drillYear?: number;
  drillMonth?: number;
}

interface TooltipPayloadItem {
  value: number;
  payload: PeriodRow;
}

interface SummaryChartTooltipProps {
  active?: boolean;
  payload?: TooltipPayloadItem[];
  isZh: boolean;
}

function formatTotalDuration(totalSeconds: number): string {
  if (totalSeconds <= 0) return '0m';
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m`;
}

function parseLocalDateParts(startDateLocal: string) {
  const dateKey = startDateLocal.slice(0, 10);
  return {
    dateKey,
    year: Number(dateKey.slice(0, 4)),
    month: Number(dateKey.slice(5, 7)),
    day: Number(dateKey.slice(8, 10)),
  };
}

function buildPeriodRow(params: {
  key: string;
  label: string;
  chartLabel: string;
  items: Activity[];
  drillYear?: number;
  drillMonth?: number;
}): PeriodRow {
  const { key, label, chartLabel, items, drillYear, drillMonth } = params;
  const sorted = [...items].sort((a, b) =>
    b.start_date_local.localeCompare(a.start_date_local)
  );
  let distanceMeters = 0;
  let totalSeconds = 0;
  let hrSum = 0;
  let hrCount = 0;
  let totalElevation = 0;
  let maxDistanceMeters = 0;

  for (const a of sorted) {
    distanceMeters += a.distance;
    totalSeconds += parseMovingTime(a.moving_time);
    if (a.average_heartrate && a.average_heartrate > 0) {
      hrSum += a.average_heartrate;
      hrCount += 1;
    }
    if (a.elevation_gain && a.elevation_gain > 0) {
      totalElevation += a.elevation_gain;
    }
    if (a.distance > maxDistanceMeters) {
      maxDistanceMeters = a.distance;
    }
  }

  const distanceKm = Number((distanceMeters / 1000).toFixed(1));
  return {
    key,
    label,
    chartLabel,
    distanceMeters,
    distanceKm,
    count: sorted.length,
    totalSeconds,
    avgSpeed: totalSeconds > 0 ? distanceMeters / totalSeconds : 0,
    avgHr: hrCount > 0 ? Math.round(hrSum / hrCount) : null,
    totalElevation: Math.round(totalElevation),
    maxDistanceKm: Number((maxDistanceMeters / 1000).toFixed(1)),
    activities: sorted,
    drillYear,
    drillMonth,
  };
}

function SummaryChartTooltip({
  active,
  payload,
  isZh,
}: SummaryChartTooltipProps) {
  if (!active || !payload || !payload.length) return null;
  const row = payload[0].payload;

  return (
    <div className="border-border bg-popover/95 text-popover-foreground pointer-events-none min-w-[175px] rounded-lg border px-3.5 py-2.5 text-xs shadow-lg backdrop-blur-md">
      <div className="border-border text-primary mb-1.5 border-b pb-1 font-mono text-xs font-bold tabular-nums">
        {row.label}
      </div>
      <div className="my-1 flex items-center justify-between gap-4">
        <span className="text-muted-foreground">
          {isZh ? '跑量' : 'Distance'}
        </span>
        <span className="font-mono font-bold tabular-nums">
          {(row.distanceMeters / 1000).toFixed(1)} km
        </span>
      </div>
      <div className="my-1 flex items-center justify-between gap-4">
        <span className="text-muted-foreground">{isZh ? '次数' : 'Runs'}</span>
        <span className="font-mono font-semibold tabular-nums">
          {row.count} {isZh ? '次' : ''}
        </span>
      </div>
      <div className="my-1 flex items-center justify-between gap-4">
        <span className="text-muted-foreground">
          {isZh ? '时长' : 'Duration'}
        </span>
        <span className="font-mono font-semibold tabular-nums">
          {formatTotalDuration(row.totalSeconds)}
        </span>
      </div>
      <div className="my-1 flex items-center justify-between gap-4">
        <span className="text-muted-foreground">
          {isZh ? '均配速' : 'Avg Pace'}
        </span>
        <span className="font-mono font-semibold tabular-nums">
          {row.avgSpeed > 0 ? `${formatPace(row.avgSpeed)} /km` : '--'}
        </span>
      </div>
      {row.avgHr !== null && (
        <div className="my-1 flex items-center justify-between gap-4">
          <span className="text-muted-foreground">
            {isZh ? '均心率' : 'Avg HR'}
          </span>
          <span className="font-mono font-semibold tabular-nums">
            {row.avgHr} bpm
          </span>
        </div>
      )}
    </div>
  );
}

export function SummaryPage({
  activities,
  availableYears,
  latestYear,
  onBack,
  onSelectActivity,
  onEnsureYears,
}: SummaryPageProps) {
  const { locale } = useLocale();
  const isZh = locale === 'zh';
  const isMobile = useIsMobile();

  useEffect(() => {
    onEnsureYears?.(availableYears);
  }, [availableYears, onEnsureYears]);

  const [dimension, setDimension] = useState<Dimension>('month');
  const [selectedYear, setSelectedYear] = useState<number>(latestYear);
  const [selectedMonth, setSelectedMonth] = useState<number>(() => {
    let latestMonth = 0;
    for (const a of activities) {
      const parts = parseLocalDateParts(a.start_date_local);
      if (parts.year === latestYear && parts.month > latestMonth) {
        latestMonth = parts.month;
      }
    }
    return latestMonth > 0 ? latestMonth : new Date().getMonth() + 1;
  });

  const { chartRows, tableRows, maxRowDistanceKm, kpi } = useMemo(() => {
    let rows: PeriodRow[];
    let scopedActivities: Activity[] = [];

    if (dimension === 'year') {
      scopedActivities = activities;
      const byYear = new Map<number, Activity[]>();
      for (const yr of availableYears) {
        byYear.set(yr, []);
      }
      for (const a of activities) {
        const { year } = parseLocalDateParts(a.start_date_local);
        const list = byYear.get(year) ?? [];
        list.push(a);
        byYear.set(year, list);
      }
      const ascYears = Array.from(byYear.keys()).sort((a, b) => a - b);
      rows = ascYears.map((yr) =>
        buildPeriodRow({
          key: String(yr),
          label: isZh ? `${yr}年` : String(yr),
          chartLabel: String(yr),
          items: byYear.get(yr) ?? [],
          drillYear: yr,
        })
      );
    } else if (dimension === 'month') {
      const byMonth = new Map<number, Activity[]>();
      for (let m = 1; m <= 12; m += 1) {
        byMonth.set(m, []);
      }
      for (const a of activities) {
        const { year, month } = parseLocalDateParts(a.start_date_local);
        if (year !== selectedYear) continue;
        scopedActivities.push(a);
        byMonth.get(month)?.push(a);
      }
      rows = Array.from({ length: 12 }, (_, idx) => {
        const m = idx + 1;
        return buildPeriodRow({
          key: `${selectedYear}-${String(m).padStart(2, '0')}`,
          label: isZh
            ? `${selectedYear}年${m}月`
            : `${selectedYear}-${String(m).padStart(2, '0')}`,
          chartLabel: isZh ? `${m}月` : `M${m}`,
          items: byMonth.get(m) ?? [],
          drillYear: selectedYear,
          drillMonth: m,
        });
      });
    } else {
      const daysInMonth = new Date(selectedYear, selectedMonth, 0).getDate();
      const byDay = new Map<number, Activity[]>();
      for (let d = 1; d <= daysInMonth; d += 1) {
        byDay.set(d, []);
      }
      for (const a of activities) {
        const { year, month, day } = parseLocalDateParts(a.start_date_local);
        if (year !== selectedYear || month !== selectedMonth) continue;
        scopedActivities.push(a);
        byDay.get(day)?.push(a);
      }
      rows = Array.from({ length: daysInMonth }, (_, idx) => {
        const d = idx + 1;
        const dateStr = `${selectedYear}-${String(selectedMonth).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
        return buildPeriodRow({
          key: dateStr,
          label: dateStr,
          chartLabel: String(d),
          items: byDay.get(d) ?? [],
        });
      });
    }

    const activeRowsDesc = [...rows]
      .reverse()
      .filter((r) => (dimension === 'year' ? true : r.count > 0));

    const maxDist = rows.reduce((max, r) => Math.max(max, r.distanceKm), 0);

    // Scope-level KPIs
    let totalDistanceMeters = 0;
    let totalSeconds = 0;
    let hrSum = 0;
    let hrCount = 0;
    let totalElevation = 0;
    let maxSingleMeters = 0;
    const activeDayKeys = new Set<string>();

    for (const a of scopedActivities) {
      totalDistanceMeters += a.distance;
      totalSeconds += parseMovingTime(a.moving_time);
      activeDayKeys.add(a.start_date_local.slice(0, 10));
      if (a.average_heartrate && a.average_heartrate > 0) {
        hrSum += a.average_heartrate;
        hrCount += 1;
      }
      if (a.elevation_gain && a.elevation_gain > 0) {
        totalElevation += a.elevation_gain;
      }
      if (a.distance > maxSingleMeters) {
        maxSingleMeters = a.distance;
      }
    }

    const activePeriodsCount = rows.filter((r) => r.count > 0).length;
    const totalDistanceKm = totalDistanceMeters / 1000;

    return {
      chartRows: rows,
      tableRows: activeRowsDesc,
      maxRowDistanceKm: maxDist,
      kpi: {
        totalDistanceKm,
        avgPerActivePeriodKm:
          activePeriodsCount > 0 ? totalDistanceKm / activePeriodsCount : 0,
        totalCount: scopedActivities.length,
        activeDays: activeDayKeys.size,
        totalSeconds,
        avgSpeed: totalSeconds > 0 ? totalDistanceMeters / totalSeconds : 0,
        avgHr: hrCount > 0 ? Math.round(hrSum / hrCount) : null,
        totalElevation: Math.round(totalElevation),
        maxSingleDistanceKm: maxSingleMeters / 1000,
      },
    };
  }, [
    activities,
    availableYears,
    dimension,
    isZh,
    selectedMonth,
    selectedYear,
  ]);

  const handleRowOrBarActivate = (row: PeriodRow) => {
    if (dimension === 'year' && row.drillYear !== undefined) {
      setSelectedYear(row.drillYear);
      setDimension('month');
      return;
    }
    if (dimension === 'month' && row.drillMonth !== undefined) {
      setSelectedMonth(row.drillMonth);
      setDimension('day');
      return;
    }
    if (dimension === 'day' && row.activities.length > 0) {
      onSelectActivity(row.activities[0]);
    }
  };

  const sortedYearsAsc = useMemo(
    () => [...availableYears].sort((a, b) => a - b),
    [availableYears]
  );
  const yearMonthOptions = useMemo(() => {
    const descYears = [...availableYears].sort((a, b) => b - a);
    return descYears.flatMap((yr) =>
      Array.from({ length: 12 }, (_, idx) => {
        const m = 12 - idx;
        return {
          value: `${yr}-${m}`,
          label: isZh ? `${yr}年${m}月` : `${yr}-${String(m).padStart(2, '0')}`,
        };
      })
    );
  }, [availableYears, isZh]);
  const yearIndex = sortedYearsAsc.indexOf(selectedYear);
  const prevYear = yearIndex > 0 ? sortedYearsAsc[yearIndex - 1] : null;
  const nextYear =
    yearIndex >= 0 && yearIndex < sortedYearsAsc.length - 1
      ? sortedYearsAsc[yearIndex + 1]
      : null;

  const canPrevMonth =
    selectedMonth > 1 || availableYears.includes(selectedYear - 1);
  const canNextMonth =
    selectedMonth < 12 || availableYears.includes(selectedYear + 1);

  const handleShiftMonth = (delta: -1 | 1) => {
    let nextMonth = selectedMonth + delta;
    let nextYear = selectedYear;
    if (nextMonth < 1) {
      nextMonth = 12;
      nextYear -= 1;
    } else if (nextMonth > 12) {
      nextMonth = 1;
      nextYear += 1;
    }
    if (!availableYears.includes(nextYear)) return;
    setSelectedYear(nextYear);
    setSelectedMonth(nextMonth);
  };

  const avgPeriodLabel =
    dimension === 'year'
      ? isZh
        ? '年均'
        : 'Avg/yr'
      : dimension === 'month'
        ? isZh
          ? '月均'
          : 'Avg/mo'
        : isZh
          ? '日均'
          : 'Avg/day';

  const chartTitle =
    dimension === 'year'
      ? isZh
        ? '历年跑量对比'
        : 'Yearly Distance'
      : dimension === 'month'
        ? isZh
          ? `${selectedYear} 年月度跑量`
          : `${selectedYear} Monthly Distance`
        : isZh
          ? `${selectedYear} 年 ${selectedMonth} 月每日跑量`
          : `${selectedYear}-${String(selectedMonth).padStart(2, '0')} Daily Distance`;

  const chartHint =
    dimension === 'day'
      ? isZh
        ? '点击柱子或日期行可在首页查看轨迹'
        : 'Click bar or row to inspect on Home map'
      : isZh
        ? '点击柱子或表格行可下钻查看明细'
        : 'Click bar or row to drill down';

  return (
    <main className="mx-auto max-w-[1400px] space-y-5 px-4 py-4 sm:px-6 sm:py-6">
      {/* Top Toolbar */}
      {isMobile ? (
        <div className="space-y-3">
          <div className="glass-regular inline-flex items-center gap-2 rounded-full border py-1 pr-3.5 pl-1.5">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={onBack}
              className="text-foreground hover:bg-primary/10 hover:text-primary h-7 gap-1.5 rounded-full px-2.5 text-xs font-medium"
            >
              <ArrowLeft className="size-3.5" />
              {isZh ? '返回' : 'Back'}
            </Button>
            <span className="bg-border/80 h-4 w-px" aria-hidden="true" />
            <h1 className="text-foreground shrink-0 text-sm font-bold tracking-tight">
              {isZh ? '数据统计' : 'Summary'}
            </h1>
          </div>

          <Card className="gap-0 overflow-hidden p-0">
            <div className="grid grid-cols-3">
              {(
                [
                  ['year', isZh ? '全部' : 'All'],
                  ['month', isZh ? '年' : 'Year'],
                  ['day', isZh ? '月' : 'Month'],
                ] as [Dimension, string][]
              ).map(([value, label]) => {
                const active = dimension === value;
                return (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setDimension(value)}
                    className={cn(
                      'relative flex h-11 cursor-pointer items-center justify-center text-sm transition-colors select-none',
                      active
                        ? 'text-foreground font-semibold'
                        : 'text-muted-foreground font-medium'
                    )}
                  >
                    <span>{label}</span>
                    {active && (
                      <span
                        aria-hidden="true"
                        className="bg-primary absolute bottom-1.5 h-[3px] w-5 rounded-full"
                      />
                    )}
                  </button>
                );
              })}
            </div>

            {dimension !== 'year' && (
              <div className="border-border/50 flex h-11 items-center justify-between border-t px-2">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  disabled={
                    dimension === 'month' ? prevYear === null : !canPrevMonth
                  }
                  onClick={() => {
                    if (dimension === 'month') {
                      if (prevYear !== null) setSelectedYear(prevYear);
                    } else {
                      handleShiftMonth(-1);
                    }
                  }}
                  aria-label={
                    dimension === 'month'
                      ? isZh
                        ? '上一年'
                        : 'Previous year'
                      : isZh
                        ? '上一月'
                        : 'Previous month'
                  }
                  className="text-muted-foreground hover:text-foreground size-8 rounded-full"
                >
                  <ChevronLeft className="size-4" />
                </Button>

                {dimension === 'month' ? (
                  <Select
                    value={String(selectedYear)}
                    onValueChange={(val) => setSelectedYear(Number(val))}
                  >
                    <SelectTrigger
                      size="sm"
                      aria-label={isZh ? '选择年份' : 'Select year'}
                      className="h-8 justify-center gap-1 rounded-full border-0 bg-transparent px-3 font-mono text-sm font-semibold tabular-nums shadow-none hover:bg-black/5 focus-visible:ring-0 dark:bg-transparent dark:hover:bg-white/10"
                    >
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent align="center">
                      {availableYears.map((yr) => (
                        <SelectItem
                          key={yr}
                          value={String(yr)}
                          className="font-mono text-xs tabular-nums"
                        >
                          {isZh ? `${yr}年` : yr}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                ) : (
                  <Select
                    value={`${selectedYear}-${selectedMonth}`}
                    onValueChange={(val) => {
                      const [yr, mo] = val.split('-').map(Number);
                      setSelectedYear(yr);
                      setSelectedMonth(mo);
                    }}
                  >
                    <SelectTrigger
                      size="sm"
                      aria-label={isZh ? '选择年月' : 'Select month'}
                      className="h-8 justify-center gap-1 rounded-full border-0 bg-transparent px-3 font-mono text-sm font-semibold tabular-nums shadow-none hover:bg-black/5 focus-visible:ring-0 dark:bg-transparent dark:hover:bg-white/10"
                    >
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent align="center">
                      {yearMonthOptions.map((opt) => (
                        <SelectItem
                          key={opt.value}
                          value={opt.value}
                          className="font-mono text-xs tabular-nums"
                        >
                          {opt.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}

                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  disabled={
                    dimension === 'month' ? nextYear === null : !canNextMonth
                  }
                  onClick={() => {
                    if (dimension === 'month') {
                      if (nextYear !== null) setSelectedYear(nextYear);
                    } else {
                      handleShiftMonth(1);
                    }
                  }}
                  aria-label={
                    dimension === 'month'
                      ? isZh
                        ? '下一年'
                        : 'Next year'
                      : isZh
                        ? '下一月'
                        : 'Next month'
                  }
                  className="text-muted-foreground hover:text-foreground size-8 rounded-full"
                >
                  <ChevronRight className="size-4" />
                </Button>
              </div>
            )}
          </Card>
        </div>
      ) : (
        <div className="grid grid-cols-[auto_1fr] items-center gap-2.5 md:flex md:items-center md:gap-2">
          <div className="glass-regular inline-flex items-center gap-2 rounded-full border py-1 pr-3.5 pl-1.5 sm:gap-2.5 sm:pr-4">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={onBack}
              className="text-foreground hover:bg-primary/10 hover:text-primary h-7 gap-1.5 rounded-full px-2.5 text-xs font-medium"
            >
              <ArrowLeft className="size-3.5" />
              {isZh ? '返回' : 'Back'}
            </Button>
            <span className="bg-border/80 h-4 w-px" aria-hidden="true" />
            <h1 className="text-foreground shrink-0 text-sm font-bold tracking-tight">
              {isZh ? '数据统计' : 'Summary'}
            </h1>
          </div>

          <Tabs
            value={dimension}
            onValueChange={(v) => setDimension(v as Dimension)}
            className="justify-self-end"
          >
            <TabsList className="glass-regular h-9 w-36 rounded-full border bg-[var(--glass-regular-bg)] p-1">
              <TabsTrigger
                value="year"
                className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground dark:data-[state=active]:bg-primary dark:data-[state=active]:text-primary-foreground rounded-full px-2 text-xs font-medium"
              >
                {isZh ? '全部' : 'All'}
              </TabsTrigger>
              <TabsTrigger
                value="month"
                className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground dark:data-[state=active]:bg-primary dark:data-[state=active]:text-primary-foreground rounded-full px-2 text-xs font-medium"
              >
                {isZh ? '年' : 'Year'}
              </TabsTrigger>
              <TabsTrigger
                value="day"
                className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground dark:data-[state=active]:bg-primary dark:data-[state=active]:text-primary-foreground rounded-full px-2 text-xs font-medium"
              >
                {isZh ? '月' : 'Month'}
              </TabsTrigger>
            </TabsList>
          </Tabs>

          {dimension !== 'year' && (
            <div className="col-span-2 flex items-center justify-end gap-2 md:col-auto md:ml-auto">
              <div className="glass-regular inline-flex h-9 w-36 items-center justify-between rounded-full border p-0.5">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  disabled={prevYear === null}
                  onClick={() => prevYear !== null && setSelectedYear(prevYear)}
                  aria-label={isZh ? '上一年' : 'Previous year'}
                  className="h-7 w-7 rounded-full"
                >
                  <Minus className="size-3.5" />
                </Button>
                <Select
                  value={String(selectedYear)}
                  onValueChange={(val) => setSelectedYear(Number(val))}
                >
                  <SelectTrigger
                    size="sm"
                    aria-label={isZh ? '选择年份' : 'Select year'}
                    className="h-7 justify-center gap-1 rounded-md border-0 bg-transparent px-1.5 font-mono text-xs font-semibold tabular-nums shadow-none hover:bg-black/5 focus-visible:ring-0 dark:bg-transparent dark:hover:bg-white/10"
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent align="end">
                    {availableYears.map((yr) => (
                      <SelectItem
                        key={yr}
                        value={String(yr)}
                        className="font-mono text-xs tabular-nums"
                      >
                        {isZh ? `${yr}年` : yr}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  disabled={nextYear === null}
                  onClick={() => nextYear !== null && setSelectedYear(nextYear)}
                  aria-label={isZh ? '下一年' : 'Next year'}
                  className="h-7 w-7 rounded-full"
                >
                  <Plus className="size-3.5" />
                </Button>
              </div>

              {dimension === 'day' && (
                <div className="glass-regular inline-flex h-9 w-36 items-center justify-between rounded-full border p-0.5">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    disabled={!canPrevMonth}
                    onClick={() => handleShiftMonth(-1)}
                    aria-label={isZh ? '上一月' : 'Previous month'}
                    className="h-7 w-7 rounded-full"
                  >
                    <Minus className="size-3.5" />
                  </Button>
                  <Select
                    value={String(selectedMonth)}
                    onValueChange={(val) => setSelectedMonth(Number(val))}
                  >
                    <SelectTrigger
                      size="sm"
                      aria-label={isZh ? '选择月份' : 'Select month'}
                      className="h-7 justify-center gap-1 rounded-md border-0 bg-transparent px-1.5 font-mono text-xs font-semibold tabular-nums shadow-none hover:bg-black/5 focus-visible:ring-0 dark:bg-transparent dark:hover:bg-white/10"
                    >
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent align="end">
                      {Array.from({ length: 12 }, (_, idx) => {
                        const m = idx + 1;
                        return (
                          <SelectItem
                            key={m}
                            value={String(m)}
                            className="font-mono text-xs tabular-nums"
                          >
                            {isZh ? `${m}月` : `M${m}`}
                          </SelectItem>
                        );
                      })}
                    </SelectContent>
                  </Select>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    disabled={!canNextMonth}
                    onClick={() => handleShiftMonth(1)}
                    aria-label={isZh ? '下一月' : 'Next month'}
                    className="h-7 w-7 rounded-full"
                  >
                    <Plus className="size-3.5" />
                  </Button>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Layer 1: Interactive Recharts Bar Chart */}
      <Card className="gap-0 p-4 sm:p-5">
        <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-sm font-semibold tracking-tight">{chartTitle}</h2>
          {!isMobile && (
            <span className="text-muted-foreground text-xs">{chartHint}</span>
          )}
        </div>
        <div className="h-[260px] w-full sm:h-[290px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={chartRows}
              margin={{ top: 8, right: 8, left: -12, bottom: 0 }}
            >
              <CartesianGrid
                vertical={false}
                stroke="var(--border)"
                strokeOpacity={0.6}
                strokeDasharray="3 3"
              />
              <XAxis
                dataKey="chartLabel"
                tick={{ fill: 'var(--muted-foreground)', fontSize: 11 }}
                axisLine={false}
                tickLine={false}
                interval={dimension === 'day' ? 1 : 0}
              />
              <YAxis
                tick={{ fill: 'var(--muted-foreground)', fontSize: 11 }}
                axisLine={false}
                tickLine={false}
                tickFormatter={(v: number) => `${v}`}
              />
              <Tooltip
                content={<SummaryChartTooltip isZh={isZh} />}
                cursor={{ fill: 'var(--primary)', fillOpacity: 0.08 }}
              />
              <Bar
                dataKey="distanceKm"
                fill="var(--primary)"
                radius={[6, 6, 0, 0]}
                maxBarSize={44}
                className={isMobile ? undefined : 'cursor-pointer'}
                onClick={
                  isMobile
                    ? undefined
                    : (_data, index) => {
                        const row = chartRows[index];
                        if (row && row.count > 0) {
                          handleRowOrBarActivate(row);
                        }
                      }
                }
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>

      {/* Layer 2: 4-Cell KPI Overview Strip */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Card className="gap-0 p-4">
          <div className="mb-2 flex items-center gap-2">
            <span className="bg-fitness-move/12 text-fitness-move inline-flex size-6 items-center justify-center rounded-full">
              <Flame className="size-3.5" />
            </span>
            <span className="text-muted-foreground text-xs font-medium">
              {isZh ? '总跑量' : 'Total Distance'}
            </span>
          </div>
          <p className="font-mono text-2xl font-bold tracking-tight tabular-nums">
            {kpi.totalDistanceKm.toFixed(1)}
            <span className="text-muted-foreground ml-1 text-xs font-normal">
              km
            </span>
          </p>
          <p className="text-muted-foreground mt-1 font-mono text-xs tabular-nums">
            {avgPeriodLabel} {kpi.avgPerActivePeriodKm.toFixed(1)} km
          </p>
        </Card>

        <Card className="gap-0 p-4">
          <div className="mb-2 flex items-center gap-2">
            <span className="bg-fitness-exercise/12 text-fitness-exercise inline-flex size-6 items-center justify-center rounded-full">
              <Zap className="size-3.5" />
            </span>
            <span className="text-muted-foreground text-xs font-medium">
              {isZh ? '跑步次数' : 'Total Runs'}
            </span>
          </div>
          <p className="font-mono text-2xl font-bold tracking-tight tabular-nums">
            {kpi.totalCount}
            <span className="text-muted-foreground ml-1 text-xs font-normal">
              {isZh ? '次' : 'runs'}
            </span>
          </p>
          <p className="text-muted-foreground mt-1 font-mono text-xs tabular-nums">
            {isZh
              ? `活跃 ${kpi.activeDays} 天`
              : `${kpi.activeDays} active days`}
          </p>
        </Card>

        <Card className="gap-0 p-4">
          <div className="mb-2 flex items-center gap-2">
            <span className="bg-fitness-stand/12 text-fitness-stand inline-flex size-6 items-center justify-center rounded-full">
              <Clock className="size-3.5" />
            </span>
            <span className="text-muted-foreground text-xs font-medium">
              {isZh ? '累计时长' : 'Duration'}
            </span>
          </div>
          <p className="font-mono text-2xl font-bold tracking-tight tabular-nums">
            {formatTotalDuration(kpi.totalSeconds)}
          </p>
          <p className="text-muted-foreground mt-1 font-mono text-xs tabular-nums">
            {isZh ? '均配速' : 'Avg Pace'}{' '}
            {kpi.avgSpeed > 0 ? `${formatPace(kpi.avgSpeed)} /km` : '--'}
          </p>
        </Card>

        <Card className="gap-0 p-4">
          <div className="mb-2 flex items-center gap-2">
            <span className="bg-fitness-heart/12 text-fitness-heart inline-flex size-6 items-center justify-center rounded-full">
              <Heart className="size-3.5" />
            </span>
            <span className="text-muted-foreground text-xs font-medium">
              {isZh ? '平均心率' : 'Avg Heart Rate'}
            </span>
          </div>
          <p className="font-mono text-2xl font-bold tracking-tight tabular-nums">
            {kpi.avgHr !== null ? kpi.avgHr : '--'}
            {kpi.avgHr !== null && (
              <span className="text-muted-foreground ml-1 text-xs font-normal">
                bpm
              </span>
            )}
          </p>
          <p className="text-muted-foreground mt-1 truncate font-mono text-[11px] tabular-nums sm:text-xs">
            {isZh
              ? `爬升 ${kpi.totalElevation}m · 最远 ${kpi.maxSingleDistanceKm.toFixed(1)}km`
              : `Elev ${kpi.totalElevation}m · Max ${kpi.maxSingleDistanceKm.toFixed(1)}km`}
          </p>
        </Card>
      </div>

      {/* Layer 3: Aligned Detail Comparison Table (Desktop only) */}
      {!isMobile && (
        <Card className="gap-0 p-4 sm:p-5">
          <div className="mb-3 flex items-baseline justify-between gap-2">
            <h2 className="text-sm font-semibold tracking-tight">
              {isZh ? '明细汇总' : 'Breakdown'}
            </h2>
            <span className="text-muted-foreground font-mono text-xs tabular-nums">
              {isZh ? `共 ${tableRows.length} 项` : `${tableRows.length} items`}
            </span>
          </div>

          {tableRows.length === 0 ? (
            <div className="text-muted-foreground py-12 text-center text-sm">
              {isZh
                ? '该周期暂无跑步记录'
                : 'No running records in this period'}
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="text-muted-foreground text-xs font-medium">
                    {isZh ? '周期' : 'Period'}
                  </TableHead>
                  <TableHead className="text-muted-foreground text-right text-xs font-medium">
                    {isZh ? '跑量' : 'Distance'}
                  </TableHead>
                  <TableHead className="text-muted-foreground text-right text-xs font-medium">
                    {isZh ? '次数' : 'Runs'}
                  </TableHead>
                  <TableHead className="text-muted-foreground text-right text-xs font-medium">
                    {isZh ? '时长' : 'Duration'}
                  </TableHead>
                  <TableHead className="text-muted-foreground text-right text-xs font-medium">
                    {isZh ? '均配速' : 'Avg Pace'}
                  </TableHead>
                  <TableHead className="text-muted-foreground hidden text-right text-xs font-medium sm:table-cell">
                    {isZh ? '均心率' : 'Avg HR'}
                  </TableHead>
                  <TableHead className="text-muted-foreground hidden text-right text-xs font-medium md:table-cell">
                    {isZh ? '爬升' : 'Elevation'}
                  </TableHead>
                  <TableHead className="text-muted-foreground hidden text-right text-xs font-medium md:table-cell">
                    {isZh ? '单次最远' : 'Longest'}
                  </TableHead>
                  <TableHead className="w-7" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {tableRows.map((row) => {
                  const ratio =
                    maxRowDistanceKm > 0
                      ? Math.min(100, (row.distanceKm / maxRowDistanceKm) * 100)
                      : 0;
                  const clickable = row.count > 0;
                  return (
                    <TableRow
                      key={row.key}
                      onClick={() => clickable && handleRowOrBarActivate(row)}
                      className={cn(
                        'border-border/50 transition-colors',
                        clickable
                          ? 'hover:bg-primary/6 cursor-pointer'
                          : 'opacity-50'
                      )}
                    >
                      <TableCell className="font-mono text-xs font-semibold tabular-nums sm:text-sm">
                        {row.label}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="inline-flex items-center justify-end gap-2.5">
                          <div className="bg-muted/70 hidden h-1.5 w-20 overflow-hidden rounded-full sm:block">
                            <div
                              className="bg-primary h-full rounded-full transition-all"
                              style={{ width: `${ratio}%` }}
                            />
                          </div>
                          <span className="text-primary min-w-[68px] font-mono text-xs font-bold tabular-nums sm:text-sm">
                            {(row.distanceMeters / 1000).toFixed(1)}
                            <span className="text-muted-foreground ml-0.5 text-[11px] font-normal">
                              km
                            </span>
                          </span>
                        </div>
                      </TableCell>
                      <TableCell className="text-right font-mono text-xs tabular-nums sm:text-sm">
                        {row.count}
                      </TableCell>
                      <TableCell className="text-right font-mono text-xs tabular-nums sm:text-sm">
                        {formatTotalDuration(row.totalSeconds)}
                      </TableCell>
                      <TableCell className="text-right font-mono text-xs tabular-nums sm:text-sm">
                        {row.avgSpeed > 0
                          ? `${formatPace(row.avgSpeed)}/km`
                          : '--'}
                      </TableCell>
                      <TableCell className="hidden text-right font-mono text-xs tabular-nums sm:table-cell sm:text-sm">
                        {row.avgHr !== null ? `${row.avgHr}` : '--'}
                      </TableCell>
                      <TableCell className="hidden text-right font-mono text-xs tabular-nums sm:text-sm md:table-cell">
                        {row.totalElevation > 0
                          ? `${row.totalElevation} m`
                          : '--'}
                      </TableCell>
                      <TableCell className="hidden text-right font-mono text-xs tabular-nums sm:text-sm md:table-cell">
                        {row.maxDistanceKm > 0
                          ? `${row.maxDistanceKm.toFixed(1)} km`
                          : '--'}
                      </TableCell>
                      <TableCell className="text-muted-foreground pr-2 text-right">
                        {clickable && (
                          <ChevronRight className="inline size-4" />
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </Card>
      )}
    </main>
  );
}
