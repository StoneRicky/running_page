import type { ComponentPropsWithoutRef } from 'react';
import { cx } from '@/lib/utils';

interface TrackerBlockProps {
  key?: string | number;
  color?: string;
  tooltip?: string;
  hoverEffect?: boolean;
  defaultBackgroundColor?: string;
  onClick?: () => void;
}

function TrackerBlock({
  color,
  tooltip,
  defaultBackgroundColor,
  hoverEffect,
  onClick,
}: TrackerBlockProps) {
  const blockClasses = cx(
    'h-8 w-full rounded-[3px] first:rounded-l-[4px] last:rounded-r-[4px] transition-opacity',
    color || defaultBackgroundColor,
    hoverEffect && 'hover:opacity-80',
    onClick && 'cursor-pointer'
  );

  if (onClick) {
    return (
      <button
        type="button"
        title={tooltip}
        aria-label={tooltip}
        onClick={onClick}
        className={blockClasses}
      />
    );
  }

  return <div title={tooltip} className={blockClasses} />;
}

interface TrackerProps extends ComponentPropsWithoutRef<'div'> {
  data: TrackerBlockProps[];
  defaultBackgroundColor?: string;
  hoverEffect?: boolean;
}

function Tracker({
  data = [],
  defaultBackgroundColor = 'bg-gray-200 dark:bg-gray-800',
  className,
  hoverEffect = true,
  ...props
}: TrackerProps) {
  return (
    <div
      className={cx('group flex h-8 w-full items-center gap-0.5', className)}
      {...props}
    >
      {data.map((item, idx) => (
        <TrackerBlock
          key={item.key ?? idx}
          color={item.color}
          tooltip={item.tooltip}
          hoverEffect={hoverEffect}
          defaultBackgroundColor={defaultBackgroundColor}
          onClick={item.onClick}
        />
      ))}
    </div>
  );
}

export { Tracker, type TrackerBlockProps, type TrackerProps };
