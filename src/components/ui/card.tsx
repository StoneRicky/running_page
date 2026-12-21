import type * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cx } from '@/lib/utils';

interface CardProps extends React.ComponentPropsWithoutRef<'div'> {
  asChild?: boolean;
}

function Card({ className, asChild = false, ...props }: CardProps) {
  const Component = asChild ? Slot : 'div';
  return (
    <Component
      className={cx(
        'relative w-full rounded-lg border p-6 text-left shadow-xs',
        'bg-white dark:bg-[#090E1A]',
        'border-gray-200 dark:border-gray-800',
        'text-gray-900 dark:text-gray-50',
        className
      )}
      {...props}
    />
  );
}

export { Card, type CardProps };
