import type * as React from 'react';
import { cx } from '@/lib/utils';

function TableRoot({
  className,
  children,
  ...props
}: React.ComponentPropsWithoutRef<'div'>) {
  return (
    <div
      className={cx('w-full overflow-auto whitespace-nowrap', className)}
      {...props}
    >
      {children}
    </div>
  );
}

function Table({
  className,
  ...props
}: React.ComponentPropsWithoutRef<'table'>) {
  return (
    <table
      className={cx(
        'w-full caption-bottom border-b',
        'border-gray-200 dark:border-gray-800',
        className
      )}
      {...props}
    />
  );
}

function TableHead({
  className,
  ...props
}: React.ComponentPropsWithoutRef<'thead'>) {
  return <thead className={cx(className)} {...props} />;
}

function TableHeaderCell({
  className,
  ...props
}: React.ComponentPropsWithoutRef<'th'>) {
  return (
    <th
      className={cx(
        'border-b px-3 py-3 text-left text-xs font-semibold',
        'text-gray-900 dark:text-gray-50',
        'border-gray-200 dark:border-gray-800',
        className
      )}
      {...props}
    />
  );
}

function TableBody({
  className,
  ...props
}: React.ComponentPropsWithoutRef<'tbody'>) {
  return (
    <tbody
      className={cx(
        'divide-y',
        'divide-gray-200 dark:divide-gray-800',
        className
      )}
      {...props}
    />
  );
}

function TableRow({
  className,
  ...props
}: React.ComponentPropsWithoutRef<'tr'>) {
  return (
    <tr
      className={cx(
        '[&_td:last-child]:pr-3 [&_th:last-child]:pr-3',
        '[&_td:first-child]:pl-3 [&_th:first-child]:pl-3',
        className
      )}
      {...props}
    />
  );
}

function TableCell({
  className,
  ...props
}: React.ComponentPropsWithoutRef<'td'>) {
  return (
    <td
      className={cx(
        'px-3 py-3 text-sm',
        'text-gray-600 dark:text-gray-400',
        className
      )}
      {...props}
    />
  );
}

function TableFoot({
  className,
  ...props
}: React.ComponentPropsWithoutRef<'tfoot'>) {
  return (
    <tfoot
      className={cx(
        'border-t text-left font-medium',
        'text-gray-900 dark:text-gray-50',
        'border-gray-200 dark:border-gray-800',
        className
      )}
      {...props}
    />
  );
}

function TableCaption({
  className,
  ...props
}: React.ComponentPropsWithoutRef<'caption'>) {
  return (
    <caption
      className={cx(
        'mt-3 px-3 text-center text-sm',
        'text-gray-500 dark:text-gray-500',
        className
      )}
      {...props}
    />
  );
}

export {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableFoot,
  TableHead,
  TableHeaderCell,
  TableRoot,
  TableRow,
};
