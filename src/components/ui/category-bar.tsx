import { useMemo, type ComponentPropsWithoutRef } from 'react';
import {
  AvailableChartColors,
  getColorClassName,
  type AvailableChartColorsKeys,
} from '@/components/ui/chart-utils';
import { cx } from '@/lib/utils';

interface CategoryBarProps extends ComponentPropsWithoutRef<'div'> {
  values: number[];
  colors?: AvailableChartColorsKeys[];
  marker?: { value: number; tooltip?: string; showAnimation?: boolean };
  showLabels?: boolean;
}

function getMarkerBgColor(
  marker: number | undefined,
  values: number[],
  colors: AvailableChartColorsKeys[]
): string {
  if (marker === undefined) return '';
  if (marker === 0) {
    for (let i = 0; i < values.length; i++) {
      if (values[i] > 0) return getColorClassName(colors[i], 'bg');
    }
  }
  let prefixSum = 0;
  for (let i = 0; i < values.length; i++) {
    prefixSum += values[i];
    if (prefixSum >= marker) {
      return getColorClassName(colors[i], 'bg');
    }
  }
  return getColorClassName(colors[values.length - 1], 'bg');
}

function CategoryBar({
  values = [],
  colors = AvailableChartColors,
  marker,
  showLabels = true,
  className,
  ...props
}: CategoryBarProps) {
  const sumValues = useMemo(
    () => values.reduce((acc, value) => acc + value, 0),
    [values]
  );

  const markerBgColor = useMemo(
    () => getMarkerBgColor(marker?.value, values, colors),
    [marker, values, colors]
  );

  const positionPercent =
    marker && sumValues > 0
      ? Math.min(100, Math.max(0, (marker.value / sumValues) * 100))
      : undefined;

  return (
    <div className={cx('w-full', className)} {...props}>
      {showLabels && (
        <div className="mb-1.5 flex items-center justify-between text-xs text-gray-500 tabular-nums dark:text-gray-400">
          <span>0</span>
          <span>{sumValues}</span>
        </div>
      )}
      <div className="relative flex h-2 w-full items-center rounded-full">
        <div className="flex h-full flex-1 items-center gap-0.5 overflow-hidden rounded-full">
          {values.map((value, idx) => {
            const barColor = colors[idx] ?? 'gray';
            const percentage = sumValues > 0 ? (value / sumValues) * 100 : 0;
            return (
              <div
                key={`cb-${idx}`}
                className={cx(
                  'h-full',
                  getColorClassName(barColor, 'bg'),
                  percentage === 0 && 'hidden'
                )}
                style={{ width: `${percentage}%` }}
              />
            );
          })}
        </div>

        {marker !== undefined && positionPercent !== undefined && (
          <div
            title={marker.tooltip}
            className={cx(
              'absolute w-2 -translate-x-1/2',
              marker.showAnimation &&
                'transform-gpu transition-all duration-300 ease-in-out'
            )}
            style={{ left: `${positionPercent}%` }}
          >
            <div
              className={cx(
                'mx-auto h-4 w-1 rounded-full ring-2 ring-white dark:ring-[#090E1A]',
                markerBgColor
              )}
            />
          </div>
        )}
      </div>
    </div>
  );
}

export { CategoryBar, type CategoryBarProps };
