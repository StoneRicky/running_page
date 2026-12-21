import { useId, type ReactElement } from 'react';
import {
  Area,
  CartesianGrid,
  AreaChart as RechartsAreaChart,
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

interface AreaChartProps<T extends object> {
  data: T[];
  index: keyof T & string;
  categories: (keyof T & string)[];
  colors?: AvailableChartColorsKeys[];
  dashedCategories?: (keyof T & string)[];
  xAxisTicks?: (string | number)[];
  xAxisTickFormatter?: (value: string | number) => string;
  yAxisDomain?: [number | 'auto', number | 'auto'];
  yAxisTickFormatter?: (value: number) => string;
  yAxisWidth?: number;
  connectNulls?: boolean;
  customTooltip?: ReactElement;
  className?: string;
}

function AreaChart<T extends object>({
  data,
  index,
  categories,
  colors = AvailableChartColors,
  dashedCategories = [],
  xAxisTicks,
  xAxisTickFormatter,
  yAxisDomain,
  yAxisTickFormatter,
  yAxisWidth = 40,
  connectNulls = false,
  customTooltip,
  className,
}: AreaChartProps<T>) {
  const baseId = useId();
  const dashedSet = new Set(dashedCategories);

  return (
    <div className={cx('h-[260px] w-full min-w-0', className)}>
      <ResponsiveContainer
        width="100%"
        height="100%"
        minWidth={0}
        minHeight={0}
      >
        <RechartsAreaChart
          data={data}
          margin={{ top: 8, right: 12, left: 0, bottom: 2 }}
        >
          <defs>
            {categories.map((category, idx) => {
              if (dashedSet.has(category)) return null;
              const colorKey = colors[idx % colors.length];
              const colorHex = chartColors[colorKey].hex;
              return (
                <linearGradient
                  key={category}
                  id={`${baseId}-${category}`}
                  x1="0"
                  y1="0"
                  x2="0"
                  y2="1"
                >
                  <stop offset="5%" stopColor={colorHex} stopOpacity={0.28} />
                  <stop offset="95%" stopColor={colorHex} stopOpacity={0.01} />
                </linearGradient>
              );
            })}
          </defs>
          <CartesianGrid
            strokeDasharray="3 3"
            stroke="var(--border)"
            vertical={false}
          />
          <XAxis
            dataKey={index}
            ticks={xAxisTicks}
            interval={0}
            tickFormatter={xAxisTickFormatter}
            stroke="var(--muted-foreground)"
            tick={{
              fill: 'var(--muted-foreground)',
              fontSize: 12,
            }}
            tickLine={false}
            axisLine={{ stroke: 'var(--border)' }}
          />
          <YAxis
            width={yAxisWidth}
            tickMargin={4}
            domain={yAxisDomain}
            stroke="var(--muted-foreground)"
            tick={{
              fill: 'var(--muted-foreground)',
              fontSize: 12,
            }}
            tickLine={false}
            axisLine={false}
            tickFormatter={yAxisTickFormatter}
          />
          <Tooltip
            content={customTooltip}
            cursor={{
              stroke: 'var(--primary)',
              strokeWidth: 1,
              strokeDasharray: '2 2',
              opacity: 0.5,
            }}
          />
          {categories.map((category, idx) => {
            const colorKey = colors[idx % colors.length];
            const colorHex = chartColors[colorKey].hex;
            const isDashed = dashedSet.has(category);
            return (
              <Area
                key={category}
                type={isDashed ? 'linear' : 'monotone'}
                dataKey={category}
                stroke={colorHex}
                strokeDasharray={isDashed ? '4 4' : undefined}
                strokeWidth={isDashed ? 1.5 : 2}
                strokeOpacity={isDashed ? 0.65 : 1}
                fill={isDashed ? 'none' : `url(#${baseId}-${category})`}
                dot={false}
                connectNulls={connectNulls}
                activeDot={
                  isDashed
                    ? false
                    : {
                        r: 4.5,
                        fill: colorHex,
                        stroke: 'var(--card)',
                        strokeWidth: 2,
                      }
                }
                isAnimationActive={!isDashed}
                isUpdateAnimationActive={!isDashed}
                animationDuration={300}
                animationEasing="ease-out"
              />
            );
          })}
        </RechartsAreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export { AreaChart, type AreaChartProps };
