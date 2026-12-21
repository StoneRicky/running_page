import type * as React from 'react';
import { tv, type VariantProps } from 'tailwind-variants';
import { cx } from '@/lib/utils';

const progressBarVariants = tv({
  slots: {
    background: '',
    bar: '',
  },
  variants: {
    variant: {
      default: {
        background: 'bg-blue-200 dark:bg-blue-500/30',
        bar: 'bg-blue-600 dark:bg-blue-500',
      },
      neutral: {
        background: 'bg-gray-200 dark:bg-gray-500/40',
        bar: 'bg-gray-500 dark:bg-gray-400',
      },
      warning: {
        background: 'bg-yellow-200 dark:bg-yellow-500/30',
        bar: 'bg-yellow-500 dark:bg-yellow-500',
      },
      error: {
        background: 'bg-red-200 dark:bg-red-500/30',
        bar: 'bg-red-500 dark:bg-red-500',
      },
      success: {
        background: 'bg-emerald-200 dark:bg-emerald-500/30',
        bar: 'bg-emerald-500 dark:bg-emerald-500',
      },
    },
  },
  defaultVariants: {
    variant: 'default',
  },
});

interface ProgressBarProps
  extends
    React.ComponentPropsWithoutRef<'div'>,
    VariantProps<typeof progressBarVariants> {
  value?: number;
  max?: number;
  showAnimation?: boolean;
  label?: string;
}

function ProgressBar({
  value = 0,
  max = 100,
  label,
  showAnimation = false,
  variant,
  className,
  ...props
}: ProgressBarProps) {
  const safeValue = Math.min(max, Math.max(value, 0));
  const { background, bar } = progressBarVariants({ variant });
  return (
    <div
      className={cx('flex w-full items-center', className)}
      role="progressbar"
      aria-label="Progress bar"
      aria-valuenow={safeValue}
      aria-valuemin={0}
      aria-valuemax={max}
      {...props}
    >
      <div
        className={cx(
          'relative flex h-2 w-full items-center rounded-full',
          background()
        )}
      >
        <div
          className={cx(
            'h-full flex-col rounded-full',
            bar(),
            showAnimation &&
              'transform-gpu transition-all duration-300 ease-in-out'
          )}
          style={{
            width: max ? `${(safeValue / max) * 100}%` : `${safeValue}%`,
          }}
        />
      </div>
      {label ? (
        <span className="ml-2 shrink-0 text-sm font-medium whitespace-nowrap text-gray-900 dark:text-gray-50">
          {label}
        </span>
      ) : null}
    </div>
  );
}

export { ProgressBar, type ProgressBarProps };
