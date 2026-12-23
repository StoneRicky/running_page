import { useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Minus,
  Plus,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import type { Activity } from '@/types';
import { formatPace } from '@/hooks/useActivities';
import { useLocale } from '@/hooks/useLocale';
import { useIsMobile } from '@/hooks/useMobileLayout';
import {
  computeSummaryAnalytics,
  formatPaceSeconds,
  formatTotalDuration,
  parseLocalDateParts,
  type ChartMetric,
  type Dimension,
  type PeriodRow,
} from '@/utils/summaryAnalytics';
import { Badge } from '@/components/ui/badge';
import { BarChart } from '@/components/ui/bar-chart';
import { BarList, type BarListItem } from '@/components/ui/bar-list';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { CategoryBar } from '@/components/ui/category-bar';
import {
  getColorClassName,
  type AvailableChartColorsKeys,
} from '@/components/ui/chart-utils';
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
  TableHeaderCell,
  TableRoot,
  TableRow,
} from '@/components/ui/table';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cx } from '@/lib/utils';

type SortKey = 'period' | 'distance' | 'count' | 'duration' | 'pace' | 'hr';
type SortDir = 'asc' | 'desc';

interface SummaryPageProps {
  activities: Activity[];
  availableYears: number[];
  latestYear: number;
  onBack: () => void;
  onSelectActivity: (activity: Activity) => void;
  onEnsureYears?: (years: number[]) => void;
}

interface TooltipPayloadItem {
  value: number;
  payload: PeriodRow;
}

interface SummaryChartTooltipProps {
  active?: boolean;
  payload?: TooltipPayloadItem[];
  isZh: boolean;
  activeMetric: ChartMetric;
}

function SummaryChartTooltip({
  active,
  payload,
  isZh,
  activeMetric,
}: SummaryChartTooltipProps) {
  if (!active || !payload || !payload.length) return null;
  const row = payload[0].payload;

  return (
    <div className="pointer-events-none min-w-[180px] rounded-md border border-gray-200 bg-white px-3.5 py-2.5 text-xs text-gray-900 shadow-md dark:border-gray-800 dark:bg-gray-950 dark:text-gray-50">
      <div className="mb-1.5 border-b border-gray-200 pb-1 font-mono text-xs font-bold text-blue-600 tabular-nums dark:border-gray-800 dark:text-blue-400">
        {row.label}
      </div>
      <div className="my-1 flex items-center justify-between gap-4">
        <span className="text-gray-500 dark:text-gray-400">
          {isZh ? '跑量' : 'Distance'}
        </span>
        <span
          className={cx(
            'font-mono tabular-nums',
            activeMetric === 'distance' ? 'font-bold' : 'font-medium'
          )}
        >
          {(row.distanceMeters / 1000).toFixed(1)} km
        </span>
      </div>
      <div className="my-1 flex items-center justify-between gap-4">
        <span className="text-gray-500 dark:text-gray-400">
          {isZh ? '次数' : 'Runs'}
        </span>
        <span className="font-mono font-medium tabular-nums">
          {row.count} {isZh ? '次' : ''}
        </span>
      </div>
      <div className="my-1 flex items-center justify-between gap-4">
        <span className="text-gray-500 dark:text-gray-400">
          {isZh ? '时长' : 'Duration'}
        </span>
        <span
          className={cx(
            'font-mono tabular-nums',
            activeMetric === 'duration' ? 'font-bold' : 'font-medium'
          )}
        >
          {formatTotalDuration(row.totalSeconds)}
        </span>
      </div>
      <div className="my-1 flex items-center justify-between gap-4">
        <span className="text-gray-500 dark:text-gray-400">
          {isZh ? '均配速' : 'Avg Pace'}
        </span>
        <span
          className={cx(
            'font-mono tabular-nums',
            activeMetric === 'pace' ? 'font-bold' : 'font-medium'
          )}
        >
          {row.avgSpeed > 0 ? `${formatPace(row.avgSpeed)} /km` : '--'}
        </span>
      </div>
      {row.avgHr !== null && (
        <div className="my-1 flex items-center justify-between gap-4">
          <span className="text-gray-500 dark:text-gray-400">
            {isZh ? '均心率' : 'Avg HR'}
          </span>
          <span
            className={cx(
              'font-mono tabular-nums',
              activeMetric === 'hr' ? 'font-bold' : 'font-medium'
            )}
          >
            {row.avgHr} bpm
          </span>
        </div>
      )}
      {activeMetric === 'distance' && row.targetKm > 0 && (
        <div className="mt-1.5 border-t border-dashed border-gray-200 pt-1.5 dark:border-gray-800">
          <div className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5 text-gray-500 dark:text-gray-400">
              <span className="inline-block h-[2.5px] w-2.5 rounded-full bg-amber-500" />
              {isZh ? '目标' : 'Target'}
            </span>
            <span className="font-mono font-medium tabular-nums">
              {row.targetKm.toFixed(1)} km
            </span>
          </div>
          {(() => {
            const diff = Number((row.distanceKm - row.targetKm).toFixed(1));
            return (
              <div className="mt-0.5 text-right font-mono text-[11px] tabular-nums">
                <span
                  className={cx(
                    'font-semibold',
                    diff >= 0
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-gray-500 dark:text-gray-400'
                  )}
                >
                  {diff >= 0 ? `+${diff.toFixed(1)}` : diff.toFixed(1)} km
                </span>
              </div>
            );
          })()}
        </div>
      )}
    </div>
  );
}

interface SortHeaderProps {
  label: string;
  column: SortKey;
  sortKey: SortKey;
  sortDir: SortDir;
  onSort: (key: SortKey) => void;
  align?: 'left' | 'right';
  className?: string;
}

function SortHeader({
  label,
  column,
  sortKey,
  sortDir,
  onSort,
  align = 'right',
  className,
}: SortHeaderProps) {
  const active = sortKey === column;
  const Icon = !active ? ArrowUpDown : sortDir === 'asc' ? ArrowUp : ArrowDown;

  return (
    <TableHeaderCell
      className={cx(
        'text-muted-foreground font-medium',
        align === 'right' ? 'text-right' : 'text-left',
        className
      )}
    >
      <button
        type="button"
        onClick={() => onSort(column)}
        className={cx(
          'inline-flex cursor-pointer items-center gap-1 transition-colors hover:text-gray-900 dark:hover:text-gray-50',
          align === 'right' && 'flex-row-reverse',
          active && 'text-gray-900 dark:text-gray-50'
        )}
      >
        <span>{label}</span>
        <Icon
          className={cx(
            'size-3 shrink-0',
            active ? 'text-blue-600 dark:text-blue-400' : 'opacity-45'
          )}
        />
      </button>
    </TableHeaderCell>
  );
}

function formatSignedNumber(val: number, unit: string, decimals = 0): string {
  const sign = val > 0 ? '+' : val < 0 ? '-' : '';
  const abs =
    decimals > 0 ? Math.abs(val).toFixed(decimals) : String(Math.abs(val));
  return `${sign}${abs}${unit}`;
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
  const [chartMetric, setChartMetric] = useState<ChartMetric>('distance');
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
  const [sortKey, setSortKey] = useState<SortKey>('period');
  const [sortDir, setSortDir] = useState<SortDir>('desc');

  const analytics = useMemo(
    () =>
      computeSummaryAnalytics({
        activities,
        availableYears,
        dimension,
        selectedYear,
        selectedMonth,
        isZh,
      }),
    [activities, availableYears, dimension, isZh, selectedMonth, selectedYear]
  );

  const {
    chartRows,
    tableRows,
    maxRowDistanceKm,
    kpi,
    comparison,
    distanceBuckets,
    weekdayStats,
    topRuns,
  } = analytics;

  const sortedTableRows = useMemo(() => {
    const list = [...tableRows];
    list.sort((a, b) => {
      let diff = 0;
      switch (sortKey) {
        case 'period':
          diff = a.key.localeCompare(b.key);
          break;
        case 'distance':
          diff = a.distanceMeters - b.distanceMeters;
          break;
        case 'count':
          diff = a.count - b.count;
          break;
        case 'duration':
          diff = a.totalSeconds - b.totalSeconds;
          break;
        case 'pace': {
          const pa = a.avgPaceSec ?? Number.POSITIVE_INFINITY;
          const pb = b.avgPaceSec ?? Number.POSITIVE_INFINITY;
          diff = pa - pb;
          break;
        }
        case 'hr': {
          const ha = a.avgHr ?? -1;
          const hb = b.avgHr ?? -1;
          diff = ha - hb;
          break;
        }
      }
      return sortDir === 'asc' ? diff : -diff;
    });
    return list;
  }, [tableRows, sortDir, sortKey]);

  const handleSort = (column: SortKey) => {
    if (sortKey === column) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(column);
      setSortDir(column === 'pace' ? 'asc' : 'desc');
    }
  };

  const chartConfig = useMemo(() => {
    const configs: Record<
      ChartMetric,
      {
        category: keyof PeriodRow & string;
        color: AvailableChartColorsKeys;
        formatter: (v: number) => string;
        yAxisWidth: number;
        yAxisDomain?: [number | 'auto', number | 'auto'];
        titleZh: string;
        titleEn: string;
      }
    > = {
      distance: {
        category: 'distanceKm',
        color: 'blue',
        formatter: (v) => `${v}`,
        yAxisWidth: 40,
        titleZh: '跑量',
        titleEn: 'Distance',
      },
      duration: {
        category: 'durationHours',
        color: 'cyan',
        formatter: (v) => `${v}h`,
        yAxisWidth: 44,
        titleZh: '时长',
        titleEn: 'Duration',
      },
      pace: {
        category: 'avgPaceSec',
        color: 'emerald',
        formatter: (v) => formatPaceSeconds(v),
        yAxisWidth: 46,
        yAxisDomain: (() => {
          const values = chartRows
            .map((r) => r.avgPaceSec)
            .filter((v): v is number => v !== null && v > 0);
          if (values.length === 0) return undefined;
          const min = Math.floor((Math.min(...values) - 20) / 10) * 10;
          const max = Math.ceil((Math.max(...values) + 15) / 10) * 10;
          return [Math.max(120, min), max] as [number, number];
        })(),
        titleZh: '均配速',
        titleEn: 'Avg Pace',
      },
      hr: {
        category: 'avgHr',
        color: 'rose',
        formatter: (v) => `${v}`,
        yAxisWidth: 40,
        yAxisDomain: (() => {
          const values = chartRows
            .map((r) => r.avgHr)
            .filter((v): v is number => v !== null && v > 0);
          if (values.length === 0) return undefined;
          const min = Math.floor((Math.min(...values) - 8) / 5) * 5;
          const max = Math.ceil((Math.max(...values) + 5) / 5) * 5;
          return [Math.max(60, min), max] as [number, number];
        })(),
        titleZh: '均心率',
        titleEn: 'Avg HR',
      },
    };
    return configs[chartMetric];
  }, [chartMetric, chartRows]);

  const maxWeekdayKm = useMemo(
    () => weekdayStats.reduce((max, w) => Math.max(max, w.distanceKm), 0),
    [weekdayStats]
  );

  const topRunsById = useMemo(
    () => new Map(topRuns.map((a) => [String(a.run_id), a])),
    [topRuns]
  );

  const topRunsBarData: BarListItem[] = useMemo(
    () =>
      topRuns.map((a) => {
        const dateStr = a.start_date_local.slice(0, 10);
        const paceStr =
          a.average_speed > 0 ? ` · ${formatPace(a.average_speed)}/km` : '';
        return {
          key: String(a.run_id),
          name: a.name || (isZh ? '跑步' : 'Run'),
          sublabel: `${dateStr}${paceStr}`,
          value: Number((a.distance / 1000).toFixed(2)),
          displayValue: `${(a.distance / 1000).toFixed(2)} km`,
        };
      }),
    [isZh, topRuns]
  );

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
        ? `历年${chartConfig.titleZh}趋势`
        : `Yearly ${chartConfig.titleEn}`
      : dimension === 'month'
        ? isZh
          ? `${selectedYear} 年月度${chartConfig.titleZh}`
          : `${selectedYear} Monthly ${chartConfig.titleEn}`
        : isZh
          ? `${selectedYear} 年 ${selectedMonth} 月每日${chartConfig.titleZh}`
          : `${selectedYear}-${String(selectedMonth).padStart(2, '0')} Daily ${chartConfig.titleEn}`;

  const chartHint =
    dimension === 'day'
      ? isZh
        ? '点击柱子或日期行可在首页查看轨迹'
        : 'Click bar or row to inspect on Home map'
      : isZh
        ? '点击柱子或表格行可下钻查看明细'
        : 'Click bar or row to drill down';

  const yearSpanLabel =
    sortedYearsAsc.length > 1
      ? `${sortedYearsAsc[0]}–${sortedYearsAsc[sortedYearsAsc.length - 1]}`
      : String(sortedYearsAsc[0] ?? latestYear);

  const renderTrendBadge = (diff: number, text: string) => {
    const variant = diff > 0 ? 'success' : diff < 0 ? 'error' : 'neutral';
    return (
      <Badge variant={variant}>
        {diff > 0 ? (
          <TrendingUp className="size-3" />
        ) : diff < 0 ? (
          <TrendingDown className="size-3" />
        ) : null}
        <span className="font-mono tabular-nums">{text}</span>
      </Badge>
    );
  };

  return (
    <main className="mx-auto max-w-[1400px] space-y-5 px-4 py-4 sm:px-6 sm:py-6">
      {/* Top Toolbar */}
      {isMobile ? (
        <div className="space-y-3">
          <div className="inline-flex items-center gap-2 rounded-md border border-gray-200 bg-white py-1 pr-3.5 pl-1.5 shadow-xs dark:border-gray-800 dark:bg-[#090E1A]">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={onBack}
              className="text-foreground h-7 gap-1.5 rounded-md px-2.5 text-xs font-medium hover:bg-blue-50 hover:text-blue-600 dark:hover:bg-blue-950/50 dark:hover:text-blue-400"
            >
              <ArrowLeft className="size-3.5" />
              {isZh ? '返回' : 'Back'}
            </Button>
            <span className="bg-border/80 h-4 w-px" aria-hidden="true" />
            <h1 className="text-foreground shrink-0 text-sm font-bold tracking-tight">
              {isZh ? '数据统计' : 'Summary'}
            </h1>
          </div>

          <Card className="overflow-hidden p-0">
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
                    className={cx(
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
                        className="absolute bottom-1.5 h-[3px] w-5 rounded-full bg-blue-600 dark:bg-blue-500"
                      />
                    )}
                  </button>
                );
              })}
            </div>

            {dimension !== 'year' && (
              <div className="flex h-11 items-center justify-between border-t border-gray-200 px-2 dark:border-gray-800">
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
                  className="text-muted-foreground hover:text-foreground size-8 rounded-md"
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
                      className="h-8 justify-center gap-1 rounded-md border-0 bg-transparent px-3 font-mono text-sm font-semibold tabular-nums shadow-none hover:bg-gray-100 focus:ring-0 dark:bg-transparent dark:hover:bg-gray-800"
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
                      className="h-8 justify-center gap-1 rounded-md border-0 bg-transparent px-3 font-mono text-sm font-semibold tabular-nums shadow-none hover:bg-gray-100 focus:ring-0 dark:bg-transparent dark:hover:bg-gray-800"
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
                  className="text-muted-foreground hover:text-foreground size-8 rounded-md"
                >
                  <ChevronRight className="size-4" />
                </Button>
              </div>
            )}
          </Card>
        </div>
      ) : (
        <div className="grid grid-cols-[auto_1fr] items-center gap-2.5 md:flex md:items-center md:gap-2">
          <div className="inline-flex items-center gap-2 rounded-md border border-gray-200 bg-white py-1 pr-3.5 pl-1.5 shadow-xs sm:gap-2.5 sm:pr-4 dark:border-gray-800 dark:bg-[#090E1A]">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={onBack}
              className="text-foreground h-7 gap-1.5 rounded-md px-2.5 text-xs font-medium hover:bg-blue-50 hover:text-blue-600 dark:hover:bg-blue-950/50 dark:hover:text-blue-400"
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
            <TabsList variant="solid" className="h-9 w-36 p-1">
              <TabsTrigger value="year" className="flex-1 px-2 text-xs">
                {isZh ? '全部' : 'All'}
              </TabsTrigger>
              <TabsTrigger value="month" className="flex-1 px-2 text-xs">
                {isZh ? '年' : 'Year'}
              </TabsTrigger>
              <TabsTrigger value="day" className="flex-1 px-2 text-xs">
                {isZh ? '月' : 'Month'}
              </TabsTrigger>
            </TabsList>
          </Tabs>

          {dimension !== 'year' && (
            <div className="col-span-2 flex items-center justify-end gap-2 md:col-auto md:ml-auto">
              <div className="inline-flex h-9 w-36 items-center justify-between rounded-md border border-gray-200 bg-white p-0.5 shadow-xs dark:border-gray-800 dark:bg-[#090E1A]">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  disabled={prevYear === null}
                  onClick={() => prevYear !== null && setSelectedYear(prevYear)}
                  aria-label={isZh ? '上一年' : 'Previous year'}
                  className="h-7 w-7 rounded-sm"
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
                    className="h-7 justify-center gap-1 rounded-sm border-0 bg-transparent px-1.5 font-mono text-xs font-semibold tabular-nums shadow-none hover:bg-gray-100 focus:ring-0 dark:bg-transparent dark:hover:bg-gray-800"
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
                  className="h-7 w-7 rounded-sm"
                >
                  <Plus className="size-3.5" />
                </Button>
              </div>

              {dimension === 'day' && (
                <div className="inline-flex h-9 w-36 items-center justify-between rounded-md border border-gray-200 bg-white p-0.5 shadow-xs dark:border-gray-800 dark:bg-[#090E1A]">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    disabled={!canPrevMonth}
                    onClick={() => handleShiftMonth(-1)}
                    aria-label={isZh ? '上一月' : 'Previous month'}
                    className="h-7 w-7 rounded-sm"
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
                      className="h-7 justify-center gap-1 rounded-sm border-0 bg-transparent px-1.5 font-mono text-xs font-semibold tabular-nums shadow-none hover:bg-gray-100 focus:ring-0 dark:bg-transparent dark:hover:bg-gray-800"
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
                    className="h-7 w-7 rounded-sm"
                  >
                    <Plus className="size-3.5" />
                  </Button>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Layer 1: 4-Cell KPI Overview Strip with YoY / MoM Comparison */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="flex flex-col justify-between gap-3 p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
              {isZh ? '总跑量' : 'Total Distance'}
            </span>
            {comparison ? (
              renderTrendBadge(
                comparison.distanceDiffKm,
                formatSignedNumber(comparison.distanceDiffKm, ' km', 1)
              )
            ) : (
              <Badge variant="neutral">
                <span className="font-mono tabular-nums">{yearSpanLabel}</span>
              </Badge>
            )}
          </div>
          <p className="font-mono text-2xl font-semibold tracking-tight text-gray-900 tabular-nums sm:text-3xl dark:text-gray-50">
            {kpi.totalDistanceKm.toFixed(1)}
            <span className="ml-1 font-sans text-xs font-normal text-gray-500 dark:text-gray-400">
              km
            </span>
          </p>
          <div className="flex items-center justify-between gap-2 border-t border-gray-100 pt-2.5 text-[11px] text-gray-500 tabular-nums dark:border-gray-800/80 dark:text-gray-400">
            <span className="font-mono">
              {avgPeriodLabel} {kpi.avgPerActivePeriodKm.toFixed(1)} km
            </span>
            <span>
              {comparison
                ? comparison.compareLabel
                : isZh
                  ? '全周期累计'
                  : 'All time'}
            </span>
          </div>
        </Card>

        <Card className="flex flex-col justify-between gap-3 p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
              {isZh ? '跑步次数' : 'Total Runs'}
            </span>
            {comparison ? (
              renderTrendBadge(
                comparison.countDiff,
                formatSignedNumber(comparison.countDiff, isZh ? ' 次' : '')
              )
            ) : (
              <Badge variant="neutral">
                <span className="font-mono tabular-nums">
                  {availableYears.length} {isZh ? '年' : 'yrs'}
                </span>
              </Badge>
            )}
          </div>
          <p className="font-mono text-2xl font-semibold tracking-tight text-gray-900 tabular-nums sm:text-3xl dark:text-gray-50">
            {kpi.totalCount}
            <span className="ml-1 font-sans text-xs font-normal text-gray-500 dark:text-gray-400">
              {isZh ? '次' : 'runs'}
            </span>
          </p>
          <div className="flex items-center justify-between gap-2 border-t border-gray-100 pt-2.5 text-[11px] text-gray-500 tabular-nums dark:border-gray-800/80 dark:text-gray-400">
            <span className="font-mono">
              {isZh
                ? `活跃 ${kpi.activeDays} 天`
                : `${kpi.activeDays} active days`}
            </span>
            <span>
              {comparison
                ? comparison.compareLabel
                : isZh
                  ? '累计出勤'
                  : 'Sessions'}
            </span>
          </div>
        </Card>

        <Card className="flex flex-col justify-between gap-3 p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
              {isZh ? '累计时长' : 'Duration'}
            </span>
            {comparison &&
              renderTrendBadge(
                comparison.secondsDiff,
                formatSignedNumber(
                  Number((comparison.secondsDiff / 3600).toFixed(1)),
                  'h',
                  1
                )
              )}
          </div>
          <p className="font-mono text-2xl font-semibold tracking-tight text-gray-900 tabular-nums sm:text-3xl dark:text-gray-50">
            {formatTotalDuration(kpi.totalSeconds)}
          </p>
          <div className="flex items-center justify-between gap-2 border-t border-gray-100 pt-2.5 text-[11px] text-gray-500 tabular-nums dark:border-gray-800/80 dark:text-gray-400">
            <span className="font-mono">
              {isZh ? '均配速' : 'Avg Pace'}{' '}
              {kpi.avgSpeed > 0 ? `${formatPace(kpi.avgSpeed)}/km` : '--'}
            </span>
            <span>
              {comparison
                ? comparison.compareLabel
                : isZh
                  ? '运动总耗时'
                  : 'Total time'}
            </span>
          </div>
        </Card>

        <Card className="flex flex-col justify-between gap-3 p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
              {isZh ? '平均心率' : 'Avg Heart Rate'}
            </span>
            {comparison && comparison.hrDiff !== null && (
              <Badge variant="neutral">
                <span className="font-mono tabular-nums">
                  {formatSignedNumber(comparison.hrDiff, ' bpm')}
                </span>
              </Badge>
            )}
          </div>
          <p className="font-mono text-2xl font-semibold tracking-tight text-gray-900 tabular-nums sm:text-3xl dark:text-gray-50">
            {kpi.avgHr !== null ? kpi.avgHr : '--'}
            {kpi.avgHr !== null && (
              <span className="ml-1 font-sans text-xs font-normal text-gray-500 dark:text-gray-400">
                bpm
              </span>
            )}
          </p>
          <div className="flex items-center justify-between gap-2 border-t border-gray-100 pt-2.5 text-[11px] text-gray-500 tabular-nums dark:border-gray-800/80 dark:text-gray-400">
            <span className="truncate font-mono">
              {isZh
                ? `爬升 ${kpi.totalElevation}m · 最远 ${kpi.maxSingleDistanceKm.toFixed(1)}km`
                : `Elev ${kpi.totalElevation}m · Max ${kpi.maxSingleDistanceKm.toFixed(1)}km`}
            </span>
          </div>
        </Card>
      </div>

      {/* Layer 2: Multi-Metric Interactive Tremor BarChart */}
      <Card className="p-4 sm:p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="text-sm font-semibold tracking-tight text-gray-900 dark:text-gray-50">
                {chartTitle}
              </h2>
              {chartMetric === 'distance' && (
                <span className="inline-flex items-center gap-1.5 text-[11px] text-gray-500 dark:text-gray-400">
                  <span
                    className={cx(
                      'inline-block w-3 bg-amber-500',
                      dimension === 'day'
                        ? 'h-[1.5px] border-t border-dashed border-amber-500 bg-transparent'
                        : 'h-[2.5px] rounded-full'
                    )}
                  />
                  {dimension === 'day'
                    ? isZh
                      ? '日均目标'
                      : 'Daily target'
                    : isZh
                      ? '目标线'
                      : 'Target'}
                </span>
              )}
            </div>
            {!isMobile && (
              <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
                {chartHint}
              </p>
            )}
          </div>
          <Tabs
            value={chartMetric}
            onValueChange={(v) => setChartMetric(v as ChartMetric)}
          >
            <TabsList variant="solid" className="h-8 p-0.5">
              <TabsTrigger value="distance" className="px-2.5 py-1 text-xs">
                {isZh ? '跑量' : 'Dist'}
              </TabsTrigger>
              <TabsTrigger value="duration" className="px-2.5 py-1 text-xs">
                {isZh ? '时长' : 'Time'}
              </TabsTrigger>
              <TabsTrigger value="pace" className="px-2.5 py-1 text-xs">
                {isZh ? '均配速' : 'Pace'}
              </TabsTrigger>
              <TabsTrigger value="hr" className="px-2.5 py-1 text-xs">
                {isZh ? '均心率' : 'HR'}
              </TabsTrigger>
            </TabsList>
          </Tabs>
        </div>

        <BarChart
          data={chartRows}
          index="chartLabel"
          categories={[chartConfig.category]}
          colors={[chartConfig.color]}
          valueFormatter={chartConfig.formatter}
          yAxisWidth={chartConfig.yAxisWidth}
          yAxisDomain={chartConfig.yAxisDomain}
          xAxisInterval={dimension === 'day' ? 1 : 0}
          barClassName={isMobile ? undefined : 'cursor-pointer'}
          targetKey={
            chartMetric === 'distance' &&
            (dimension === 'year' || dimension === 'month')
              ? 'targetKm'
              : undefined
          }
          referenceLine={
            chartMetric === 'distance' &&
            dimension === 'day' &&
            chartRows.length > 0
              ? {
                  value: chartRows[0].targetKm,
                  label: isZh
                    ? `日均目标 ${chartRows[0].targetKm.toFixed(1)} km`
                    : `Daily ${chartRows[0].targetKm.toFixed(1)} km`,
                }
              : undefined
          }
          customTooltip={
            <SummaryChartTooltip isZh={isZh} activeMetric={chartMetric} />
          }
          onBarClick={
            isMobile
              ? undefined
              : (row) => {
                  if (row.count > 0) {
                    handleRowOrBarActivate(row);
                  }
                }
          }
          className="h-[260px] sm:h-[290px]"
        />
      </Card>

      {/* Layer 3: Training Structure Insights (2-Column Grid) */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Left: Distance CategoryBar + Weekday Distribution */}
        <Card className="flex flex-col justify-between gap-5 p-4 sm:p-5">
          <div>
            <div className="mb-3 flex items-baseline justify-between gap-2">
              <h2 className="text-sm font-semibold tracking-tight text-gray-900 dark:text-gray-50">
                {isZh ? '单次距离结构' : 'Distance Distribution'}
              </h2>
              <span className="font-mono text-xs text-gray-500 tabular-nums dark:text-gray-400">
                {kpi.totalCount} {isZh ? '次' : 'runs'}
              </span>
            </div>

            <CategoryBar
              values={distanceBuckets.map((b) => b.count)}
              colors={distanceBuckets.map((b) => b.color)}
              showLabels={false}
              className="mb-3"
            />

            <div className="grid grid-cols-2 gap-x-4 gap-y-2 sm:grid-cols-4">
              {distanceBuckets.map((bucket) => (
                <div key={bucket.key} className="space-y-0.5">
                  <div className="flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400">
                    <span
                      className={cx(
                        'size-2 shrink-0 rounded-full',
                        getColorClassName(bucket.color, 'bg')
                      )}
                    />
                    <span className="whitespace-nowrap">{bucket.label}</span>
                  </div>
                  <p className="font-mono text-xs font-semibold text-gray-900 tabular-nums dark:text-gray-50">
                    {bucket.count}
                    <span className="ml-1 font-normal text-gray-500 dark:text-gray-400">
                      ({bucket.percent}%)
                    </span>
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="border-t border-gray-100 pt-4 dark:border-gray-800/80">
            <div className="mb-3 flex items-baseline justify-between gap-2">
              <h3 className="text-xs font-medium text-gray-500 dark:text-gray-400">
                {isZh ? '星期跑量偏好' : 'Distance by Weekday'}
              </h3>
              <span className="text-[11px] text-gray-500 dark:text-gray-400">
                {isZh ? '周一至周日累计 km' : 'Mon–Sun total km'}
              </span>
            </div>

            <div className="grid h-28 grid-cols-7 items-end gap-2">
              {weekdayStats.map((wd) => {
                const heightPct =
                  maxWeekdayKm > 0 && wd.distanceKm > 0
                    ? Math.max(
                        12,
                        Math.round((wd.distanceKm / maxWeekdayKm) * 100)
                      )
                    : 4;
                const isPeak =
                  maxWeekdayKm > 0 && wd.distanceKm === maxWeekdayKm;
                return (
                  <div
                    key={wd.dayIndex}
                    title={`${wd.label}: ${wd.distanceKm} km · ${wd.count} ${isZh ? '次' : 'runs'}`}
                    className="flex h-full flex-col items-center justify-end gap-1"
                  >
                    <span className="font-mono text-[10px] text-gray-500 tabular-nums dark:text-gray-400">
                      {wd.distanceKm > 0 ? Math.round(wd.distanceKm) : ''}
                    </span>
                    <div
                      className={cx(
                        'w-full max-w-[32px] rounded-t-sm transition-all',
                        wd.distanceKm === 0
                          ? 'bg-gray-100 dark:bg-gray-800'
                          : isPeak
                            ? 'bg-blue-600 dark:bg-blue-500'
                            : 'bg-blue-200 dark:bg-blue-900/70'
                      )}
                      style={{ height: `${heightPct}%` }}
                    />
                    <span className="text-[11px] text-gray-500 dark:text-gray-400">
                      {wd.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </Card>

        {/* Right: Longest Runs Top 5 (Tremor BarList) */}
        <Card className="p-4 sm:p-5">
          <div className="mb-3 flex items-baseline justify-between gap-2">
            <h2 className="text-sm font-semibold tracking-tight text-gray-900 dark:text-gray-50">
              {isZh ? '单次最远 Top 5' : 'Longest Runs Top 5'}
            </h2>
            <span className="text-xs text-gray-500 dark:text-gray-400">
              {isZh ? '点击查看地图轨迹' : 'Click to inspect route'}
            </span>
          </div>

          {topRunsBarData.length === 0 ? (
            <div className="flex h-40 items-center justify-center text-sm text-gray-500 dark:text-gray-400">
              {isZh
                ? '该周期暂无跑步记录'
                : 'No running records in this period'}
            </div>
          ) : (
            <BarList
              data={topRunsBarData}
              onValueChange={(item) => {
                const activity = item.key
                  ? topRunsById.get(item.key)
                  : undefined;
                if (activity) onSelectActivity(activity);
              }}
            />
          )}
        </Card>
      </div>

      {/* Layer 4: Sortable Detail Comparison Table (Desktop only) */}
      {!isMobile && (
        <Card className="p-4 sm:p-5">
          <div className="mb-3 flex items-baseline justify-between gap-2">
            <h2 className="text-sm font-semibold tracking-tight text-gray-900 dark:text-gray-50">
              {isZh ? '明细汇总' : 'Breakdown'}
            </h2>
            <span className="font-mono text-xs text-gray-500 tabular-nums dark:text-gray-400">
              {isZh
                ? `共 ${sortedTableRows.length} 项`
                : `${sortedTableRows.length} items`}
            </span>
          </div>

          {sortedTableRows.length === 0 ? (
            <div className="py-12 text-center text-sm text-gray-500 dark:text-gray-400">
              {isZh
                ? '该周期暂无跑步记录'
                : 'No running records in this period'}
            </div>
          ) : (
            <TableRoot>
              <Table>
                <TableHead>
                  <TableRow>
                    <SortHeader
                      label={isZh ? '周期' : 'Period'}
                      column="period"
                      sortKey={sortKey}
                      sortDir={sortDir}
                      onSort={handleSort}
                      align="left"
                    />
                    <SortHeader
                      label={isZh ? '跑量' : 'Distance'}
                      column="distance"
                      sortKey={sortKey}
                      sortDir={sortDir}
                      onSort={handleSort}
                    />
                    <SortHeader
                      label={isZh ? '次数' : 'Runs'}
                      column="count"
                      sortKey={sortKey}
                      sortDir={sortDir}
                      onSort={handleSort}
                    />
                    <SortHeader
                      label={isZh ? '时长' : 'Duration'}
                      column="duration"
                      sortKey={sortKey}
                      sortDir={sortDir}
                      onSort={handleSort}
                    />
                    <SortHeader
                      label={isZh ? '均配速' : 'Avg Pace'}
                      column="pace"
                      sortKey={sortKey}
                      sortDir={sortDir}
                      onSort={handleSort}
                    />
                    <SortHeader
                      label={isZh ? '均心率' : 'Avg HR'}
                      column="hr"
                      sortKey={sortKey}
                      sortDir={sortDir}
                      onSort={handleSort}
                      className="hidden sm:table-cell"
                    />
                    <TableHeaderCell className="text-muted-foreground hidden text-right font-medium md:table-cell">
                      {isZh ? '爬升' : 'Elevation'}
                    </TableHeaderCell>
                    <TableHeaderCell className="text-muted-foreground hidden text-right font-medium md:table-cell">
                      {isZh ? '单次最远' : 'Longest'}
                    </TableHeaderCell>
                    <TableHeaderCell className="w-7" />
                  </TableRow>
                </TableHead>
                <TableBody>
                  {sortedTableRows.map((row) => {
                    const ratio =
                      maxRowDistanceKm > 0
                        ? Math.min(
                            100,
                            (row.distanceKm / maxRowDistanceKm) * 100
                          )
                        : 0;
                    const clickable = row.count > 0;
                    return (
                      <TableRow
                        key={row.key}
                        onClick={() => clickable && handleRowOrBarActivate(row)}
                        className={cx(
                          'transition-colors',
                          clickable
                            ? 'cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-900/60'
                            : 'opacity-50'
                        )}
                      >
                        <TableCell className="text-foreground font-mono text-xs font-semibold tabular-nums sm:text-sm">
                          {row.label}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="inline-flex items-center justify-end gap-2.5">
                            <div className="hidden h-1.5 w-20 overflow-hidden rounded-full bg-blue-100 sm:block dark:bg-blue-500/20">
                              <div
                                className="h-full rounded-full bg-blue-600 transition-all dark:bg-blue-500"
                                style={{ width: `${ratio}%` }}
                              />
                            </div>
                            <span className="min-w-[68px] font-mono text-xs font-bold text-blue-600 tabular-nums sm:text-sm dark:text-blue-400">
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
            </TableRoot>
          )}
        </Card>
      )}
    </main>
  );
}
