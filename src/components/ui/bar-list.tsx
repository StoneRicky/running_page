import { useMemo, type ComponentPropsWithoutRef } from 'react';
import { cx, focusRing } from '@/lib/utils';

interface BarListItem {
  key?: string;
  name: string;
  value: number;
  displayValue?: string;
  sublabel?: string;
  disabled?: boolean;
}

interface BarListProps extends ComponentPropsWithoutRef<'div'> {
  data: BarListItem[];
  valueFormatter?: (value: number) => string;
  onValueChange?: (item: BarListItem) => void;
  sortOrder?: 'ascending' | 'descending' | 'none';
}

function BarList({
  data = [],
  valueFormatter = (value) => value.toString(),
  onValueChange,
  sortOrder = 'none',
  className,
  ...props
}: BarListProps) {
  const sortedData = useMemo(() => {
    if (sortOrder === 'none') return data;
    return [...data].sort((a, b) =>
      sortOrder === 'ascending' ? a.value - b.value : b.value - a.value
    );
  }, [data, sortOrder]);

  const widths = useMemo(() => {
    const maxValue = Math.max(...sortedData.map((item) => item.value), 0);
    return sortedData.map((item) =>
      item.value === 0 || maxValue === 0
        ? 0
        : Math.max((item.value / maxValue) * 100, 4)
    );
  }, [sortedData]);

  const interactive = Boolean(onValueChange);

  return (
    <div
      className={cx('flex w-full justify-between space-x-6', className)}
      {...props}
    >
      <div className="relative w-full space-y-1.5">
        {sortedData.map((item, index) => {
          const canClick = interactive && !item.disabled;
          const rowContent = (
            <div
              className={cx(
                'flex h-8 w-full items-center rounded-sm transition-all',
                canClick &&
                  'cursor-pointer hover:bg-blue-200/80 dark:hover:bg-blue-900/60',
                item.value > 0
                  ? 'bg-blue-100/80 dark:bg-blue-950/60'
                  : 'bg-gray-100/70 dark:bg-gray-900/50'
              )}
              style={{
                width: `${widths[index]}%`,
                minWidth: item.value > 0 ? '4px' : '0px',
              }}
            >
              <div className="absolute left-2.5 flex max-w-[calc(100%-5rem)] items-center gap-2">
                <span
                  className={cx(
                    'truncate text-xs font-medium whitespace-nowrap',
                    item.disabled
                      ? 'text-gray-400 dark:text-gray-500'
                      : 'text-gray-900 dark:text-gray-50'
                  )}
                >
                  {item.name}
                </span>
                {item.sublabel ? (
                  <span className="truncate text-[11px] text-gray-500 dark:text-gray-400">
                    {item.sublabel}
                  </span>
                ) : null}
              </div>
            </div>
          );

          if (canClick) {
            return (
              <button
                key={item.key ?? item.name}
                type="button"
                onClick={() => onValueChange?.(item)}
                className={cx(
                  'group relative flex w-full cursor-pointer items-center rounded-sm text-left',
                  focusRing
                )}
              >
                {rowContent}
              </button>
            );
          }

          return (
            <div
              key={item.key ?? item.name}
              className="relative flex w-full items-center"
            >
              {rowContent}
            </div>
          );
        })}
      </div>

      <div className="shrink-0 space-y-1.5 text-right">
        {sortedData.map((item) => (
          <div
            key={item.key ?? item.name}
            className="flex h-8 items-center justify-end"
          >
            <span
              className={cx(
                'font-mono text-xs font-semibold whitespace-nowrap tabular-nums',
                item.disabled
                  ? 'text-gray-400 dark:text-gray-600'
                  : 'text-gray-900 dark:text-gray-50'
              )}
            >
              {item.displayValue ?? valueFormatter(item.value)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export { BarList, type BarListItem, type BarListProps };
