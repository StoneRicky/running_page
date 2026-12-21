import type * as React from 'react';
import {
  Bar,
  CartesianGrid,
  BarChart as RechartsBarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AvailableChartColors,
  chartColors,
  type AvailableChartColorsKeys,
} from '@/components/ui/chart-utils';
import { cx } from '@/lib/utils';

interface DefaultTooltipProps {
  active?: boolean;
  label?: string | number;
  payload?: Array<{
    name?: string;
    value?: number;
    color?: string;
  }>;
  valueFormatter: (value: number) => string;
}

function DefaultChartTooltip({
  active,
  label,
  payload,
  valueFormatter,
}: DefaultTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  return (
    <div
      className={cx(
        'min-w-[140px] rounded-md border px-3 py-2 text-xs shadow-md',
        'border-gray-200 bg-white text-gray-900',
        'dark:border-gray-800 dark:bg-gray-950 dark:text-gray-50'
      )}
    >
      <div className="mb-1.5 border-b border-gray-200 pb-1 font-medium text-gray-900 dark:border-gray-800 dark:text-gray-50">
        {label}
      </div>
      <div className="space-y-1">
        {payload.map((entry) => (
          <div
            key={String(entry.name)}
            className="flex items-center justify-between gap-4"
          >
            <span className="flex items-center gap-1.5 text-gray-600 dark:text-gray-400">
              <span
                className="inline-block size-2 shrink-0 rounded-[2px]"
                style={{ backgroundColor: entry.color }}
              />
              {entry.name}
            </span>
            <span className="font-mono font-semibold text-gray-900 tabular-nums dark:text-gray-50">
              {typeof entry.value === 'number'
                ? valueFormatter(entry.value)
                : entry.value}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

interface BarChartProps<T extends object> {
  data: T[];
  index: keyof T & string;
  categories: (keyof T & string)[];
  colors?: AvailableChartColorsKeys[];
  valueFormatter?: (value: number) => string;
  showGridLines?: boolean;
  showXAxis?: boolean;
  showYAxis?: boolean;
  xAxisInterval?: number | 'preserveStart' | 'preserveEnd' | 'preserveStartEnd';
  yAxisDomain?: [number | 'auto', number | 'auto'];
  yAxisWidth?: number;
  maxBarSize?: number;
  barClassName?: string;
  onBarClick?: (row: T, index: number) => void;
  customTooltip?: React.ReactElement;
  className?: string;
}

function BarChart<T extends object>({
  data,
  index,
  categories,
  colors = AvailableChartColors,
  valueFormatter = (v) => String(v),
  showGridLines = true,
  showXAxis = true,
  showYAxis = true,
  xAxisInterval = 0,
  yAxisDomain,
  yAxisWidth = 40,
  maxBarSize = 44,
  barClassName,
  onBarClick,
  customTooltip,
  className,
}: BarChartProps<T>) {
  return (
    <div className={cx('h-[260px] w-full min-w-0', className)}>
      <ResponsiveContainer width="100%" height="100%">
        <RechartsBarChart
          data={data}
          margin={{ top: 8, right: 8, left: -12, bottom: 0 }}
        >
          {showGridLines && (
            <CartesianGrid
              vertical={false}
              stroke="var(--border)"
              strokeDasharray="3 3"
            />
          )}
          {showXAxis && (
            <XAxis
              dataKey={index}
              tick={{ fill: 'var(--muted-foreground)', fontSize: 11 }}
              axisLine={false}
              tickLine={false}
              interval={xAxisInterval}
            />
          )}
          {showYAxis && (
            <YAxis
              width={yAxisWidth}
              domain={yAxisDomain}
              tick={{ fill: 'var(--muted-foreground)', fontSize: 11 }}
              axisLine={false}
              tickLine={false}
              tickFormatter={valueFormatter}
            />
          )}
          <Tooltip
            content={
              customTooltip ?? (
                <DefaultChartTooltip valueFormatter={valueFormatter} />
              )
            }
            cursor={{ fill: 'var(--primary)', fillOpacity: 0.08 }}
          />
          {categories.map((category, idx) => {
            const colorKey = colors[idx % colors.length];
            const colorHex = chartColors[colorKey].hex;
            return (
              <Bar
                key={category}
                dataKey={category}
                fill={colorHex}
                radius={[4, 4, 0, 0]}
                maxBarSize={maxBarSize}
                className={barClassName}
                onClick={
                  onBarClick
                    ? (_data, barIndex) => {
                        const row = data[barIndex];
                        if (row !== undefined) {
                          onBarClick(row, barIndex);
                        }
                      }
                    : undefined
                }
              />
            );
          })}
        </RechartsBarChart>
      </ResponsiveContainer>
    </div>
  );
}

export { BarChart, type BarChartProps };
