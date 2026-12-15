import { useState, useEffect, useMemo, memo } from 'react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts';
import type { Activity } from '@/types';
import { DIST_UNIT, M_TO_DIST, isRunActivity } from '@/utils/yearTargetUtils';
import { cn } from '@/lib/utils';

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
    <div className="pointer-events-none min-w-[170px] rounded-lg border border-border bg-popover/95 px-3.5 py-2.5 text-xs text-popover-foreground shadow-lg backdrop-blur-md">
      <div className="mb-1.5 border-b border-border pb-1 font-mono text-xs font-bold text-primary tabular-nums">
        {data.date}
      </div>
      <div className="my-1 flex items-center justify-between gap-3">
        <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
        <span className="mr-auto text-muted-foreground">实际累计:</span>
        <span className="font-mono font-bold text-primary tabular-nums">
          {actual !== null ? `${actual.toFixed(1)} ${DIST_UNIT}` : '未到该日期'}
        </span>
      </div>
      <div className="my-1 flex items-center justify-between gap-3">
        <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-muted-foreground/60" />
        <span className="mr-auto text-muted-foreground">基准目标:</span>
        <span className="font-mono font-semibold text-foreground tabular-nums">
          {expected.toFixed(1)} {DIST_UNIT}
        </span>
      </div>
      {diff !== null && (
        <div className="mt-1.5 border-t border-dashed border-border pt-1.5 text-right font-mono text-[11px] tabular-nums">
          <span
            className={cn(
              'font-semibold',
              diff >= 0
                ? 'text-emerald-600 dark:text-emerald-400'
                : 'text-muted-foreground'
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
        (a) =>
          a.start_date_local &&
          a.start_date_local.slice(0, 4) === yearStr &&
          isRunActivity(a)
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
      <div className="mb-2.5 flex items-center justify-between text-xs text-muted-foreground sm:text-sm">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5">
            <span className="inline-block h-[2px] w-3 border-t border-dashed border-muted-foreground" />
            <span>参照线（理论进度）</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="inline-block h-[2.5px] w-3 rounded-full bg-primary" />
            <span className="font-semibold text-primary">
              实际线（累计跑量）
            </span>
          </div>
        </div>
        <span className="text-xs">单位: {DIST_UNIT}</span>
      </div>

      {/* Recharts Container */}
      <div className="h-[230px] w-full min-w-0 animate-in fade-in-0 duration-200">
        <ResponsiveContainer
          width="100%"
          height="100%"
          minWidth={0}
          minHeight={0}
        >
          <LineChart
            data={chartData}
            margin={{ top: 8, right: 12, left: 0, bottom: 2 }}
          >
            <CartesianGrid
              strokeDasharray="3 3"
              stroke="var(--border)"
              vertical={false}
            />
            <XAxis
              dataKey="day"
              ticks={monthTicks}
              interval={0}
              tickFormatter={(val: number) => tickMap[val] || ''}
              stroke="var(--muted-foreground)"
              tick={{
                fill: 'var(--muted-foreground)',
                fontSize: 12,
              }}
              tickLine={false}
              axisLine={{ stroke: 'var(--border)' }}
            />
            <YAxis
              width={36}
              tickMargin={2}
              domain={[0, yDomainMax]}
              stroke="var(--muted-foreground)"
              tick={{
                fill: 'var(--muted-foreground)',
                fontSize: 12,
              }}
              tickLine={false}
              axisLine={false}
              tickFormatter={(val: number) =>
                val >= 1000 ? `${(val / 1000).toFixed(1)}k` : `${val}`
              }
            />
            <Tooltip
              content={<CustomChartTooltip />}
              cursor={{
                stroke: 'var(--primary)',
                strokeWidth: 1,
                strokeDasharray: '2 2',
                opacity: 0.5,
              }}
            />
            <Line
              type="linear"
              dataKey="expected"
              name="参照线"
              stroke="var(--muted-foreground)"
              strokeDasharray="4 4"
              strokeWidth={1.5}
              opacity={0.55}
              dot={false}
              activeDot={false}
              isAnimationActive={false}
              isUpdateAnimationActive={false}
            />
            <Line
              type="monotone"
              dataKey="actual"
              name="实际线"
              stroke="var(--primary)"
              strokeWidth={2.25}
              dot={false}
              connectNulls={false}
              activeDot={{
                r: 4.5,
                fill: 'var(--primary)',
                stroke: 'var(--card)',
                strokeWidth: 2,
              }}
              isAnimationActive={true}
              animationDuration={300}
              animationEasing="ease-out"
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

export default memo(ProgressLineChart);
