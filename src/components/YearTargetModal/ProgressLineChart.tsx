import { useState, useEffect, useMemo, memo } from 'react';
import type { Activity } from '@/types';
import { AreaChart } from '@/components/ui/area-chart';
import { DIST_UNIT, M_TO_DIST } from '@/utils/yearTargetUtils';
import { cx } from '@/lib/utils';

interface ProgressLineChartProps {
  year: number;
  targetDistance: number;
  activities: Activity[];
}

interface DayDataPoint {
  day: number;
  date: string;
  expected: number;
  actual: number | null;
}

interface TooltipPayloadItem {
  value: number;
  dataKey: string;
  name: string;
  color: string;
  payload: DayDataPoint;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: TooltipPayloadItem[];
}

const CustomChartTooltip = ({ active, payload }: CustomTooltipProps) => {
  if (!active || !payload || !payload.length) return null;
  const data = payload[0].payload;
  const actual = data.actual;
  const expected = data.expected;
  const diff = actual !== null ? Number((actual - expected).toFixed(1)) : null;

  return (
    <div className="pointer-events-none min-w-[170px] rounded-md border border-gray-200 bg-white px-3.5 py-2.5 text-xs text-gray-900 shadow-md dark:border-gray-800 dark:bg-gray-950 dark:text-gray-50">
      <div className="mb-1.5 border-b border-gray-200 pb-1 font-mono text-xs font-bold text-blue-600 tabular-nums dark:border-gray-800 dark:text-blue-400">
        {data.date}
      </div>
      <div className="my-1 flex items-center justify-between gap-3">
        <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-blue-500" />
        <span className="mr-auto text-gray-500 dark:text-gray-400">
          实际累计
        </span>
        <span className="font-mono font-bold text-blue-600 tabular-nums dark:text-blue-400">
          {actual !== null ? `${actual.toFixed(1)} ${DIST_UNIT}` : '未到该日期'}
        </span>
      </div>
      <div className="my-1 flex items-center justify-between gap-3">
        <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-gray-400 dark:bg-gray-500" />
        <span className="mr-auto text-gray-500 dark:text-gray-400">
          基准目标
        </span>
        <span className="font-mono font-semibold text-gray-900 tabular-nums dark:text-gray-50">
          {expected.toFixed(1)} {DIST_UNIT}
        </span>
      </div>
      {diff !== null && (
        <div className="mt-1.5 border-t border-dashed border-gray-200 pt-1.5 text-right font-mono text-[11px] tabular-nums dark:border-gray-800">
          <span
            className={cx(
              'font-semibold',
              diff >= 0
                ? 'text-emerald-600 dark:text-emerald-400'
                : 'text-gray-500 dark:text-gray-400'
            )}
          >
            {diff >= 0 ? `超前进度 +${diff}` : `落后进度 ${diff}`} {DIST_UNIT}
          </span>
        </div>
      )}
    </div>
  );
};

function ProgressLineChart({
  year,
  targetDistance,
  activities,
}: ProgressLineChartProps) {
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(max-width: 640px)').matches
      : false
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mql = window.matchMedia('(max-width: 640px)');
    const handler = (e: MediaQueryListEvent) => setIsMobile(e.matches);
    mql.addEventListener('change', handler);
    return () => mql.removeEventListener('change', handler);
  }, []);

  const { chartData, monthTicks, tickMap, yDomainMax } = useMemo(() => {
    const isLeap = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
    const totalDays = isLeap ? 366 : 365;

    const currentActualYear = new Date().getFullYear();
    const isCurrentYear = year === currentActualYear;
    const isPastYear = year < currentActualYear;

    let currentDayOfYear = totalDays;
    if (isCurrentYear) {
      const startOfYear = new Date(year, 0, 1, 0, 0, 0, 0);
      const now = new Date();
      const diffMs = now.getTime() - startOfYear.getTime();
      currentDayOfYear = Math.min(
        totalDays,
        Math.max(1, Math.floor(diffMs / (1000 * 60 * 60 * 24)) + 1)
      );
    } else if (!isPastYear) {
      currentDayOfYear = 0;
    }

    const daysInMonths = [
      31,
      isLeap ? 29 : 28,
      31,
      30,
      31,
      30,
      31,
      31,
      30,
      31,
      30,
      31,
    ];

    const mobileMonthIndices = new Set([0, 11]);

    const ticks: number[] = [];
    const tMap: Record<number, string> = {};
    let accDays = 0;
    for (let m = 0; m < 12; m++) {
      const dayNum = accDays + 15;
      if (!isMobile || mobileMonthIndices.has(m)) {
        ticks.push(dayNum);
      }
      tMap[dayNum] = `${m + 1}月`;
      accDays += daysInMonths[m];
    }

    const dayToDateMap: string[] = [];
    for (let m = 0; m < 12; m++) {
      const monthStr = String(m + 1).padStart(2, '0');
      for (let d = 1; d <= daysInMonths[m]; d++) {
        const dayStr = String(d).padStart(2, '0');
        dayToDateMap.push(`${year}-${monthStr}-${dayStr}`);
      }
    }

    const yearStr = year.toString();
    const dailyDistances = new Float64Array(totalDays + 1);

    activities
      .filter(
        (a) => a.start_date_local && a.start_date_local.slice(0, 4) === yearStr
      )
      .forEach((a) => {
        const datePart = a.start_date_local.slice(0, 10);
        const m = parseInt(datePart.slice(5, 7), 10) - 1;
        const d = parseInt(datePart.slice(8, 10), 10);
        if (m >= 0 && m < 12 && d >= 1 && d <= daysInMonths[m]) {
          let dayOfYear = d;
          for (let prevM = 0; prevM < m; prevM++) {
            dayOfYear += daysInMonths[prevM];
          }
          if (dayOfYear >= 1 && dayOfYear <= totalDays) {
            dailyDistances[dayOfYear] += (a.distance || 0) / M_TO_DIST;
          }
        }
      });

    let runningTotal = 0;
    let maxDist = targetDistance;
    const data: DayDataPoint[] = [];

    for (let day = 1; day <= totalDays; day++) {
      runningTotal += dailyDistances[day];
      const expected = Number(((day / totalDays) * targetDistance).toFixed(1));
      const hasActual = !isCurrentYear || day <= currentDayOfYear;
      const actual = hasActual ? Number(runningTotal.toFixed(1)) : null;

      if (actual !== null && actual > maxDist) {
        maxDist = actual;
      }

      data.push({
        day,
        date: dayToDateMap[day - 1] || '',
        expected,
        actual,
      });
    }

    const yMax = Math.ceil((maxDist * 1.06) / 200) * 200;

    return {
      chartData: data,
      monthTicks: ticks,
      tickMap: tMap,
      yDomainMax: yMax,
    };
  }, [year, targetDistance, activities, isMobile]);

  return (
    <div className="w-full">
      {/* Chart Legend Header */}
      <div className="text-muted-foreground mb-2.5 flex items-center justify-between gap-2 text-xs whitespace-nowrap sm:text-sm">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5">
            <span className="inline-block h-[2px] w-3 border-t border-dashed border-gray-400 dark:border-gray-500" />
            <span>理论进度</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="inline-block h-[2.5px] w-3 rounded-full bg-blue-500" />
            <span className="font-semibold text-blue-600 dark:text-blue-400">
              实际累计
            </span>
          </div>
        </div>
        <span className="text-xs">单位 {DIST_UNIT}</span>
      </div>

      {/* Tremor AreaChart */}
      <AreaChart
        data={chartData}
        index="day"
        categories={['expected', 'actual']}
        colors={['gray', 'blue']}
        dashedCategories={['expected']}
        xAxisTicks={monthTicks}
        xAxisTickFormatter={(val) => tickMap[Number(val)] || ''}
        yAxisDomain={[0, yDomainMax]}
        yAxisWidth={40}
        yAxisTickFormatter={(val) =>
          val >= 1000 ? `${(val / 1000).toFixed(1)}k` : `${val}`
        }
        customTooltip={<CustomChartTooltip />}
        className="h-[250px] sm:h-[320px]"
      />
    </div>
  );
}

export default memo(ProgressLineChart);
