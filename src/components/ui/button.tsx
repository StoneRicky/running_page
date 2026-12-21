import type * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { tv, type VariantProps } from 'tailwind-variants';
import { cx, focusRing } from '@/lib/utils';

const buttonVariants = tv({
  base: [
    'relative inline-flex cursor-pointer items-center justify-center gap-2 rounded-md border text-center font-medium whitespace-nowrap shadow-xs transition-all duration-100 ease-in-out shrink-0',
    'disabled:pointer-events-none disabled:shadow-none',
    "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
    focusRing,
  ],
  variants: {
    variant: {
      primary: [
        'border-transparent',
        'text-white dark:text-white',
        'bg-blue-600 dark:bg-blue-600',
        'hover:bg-blue-700 dark:hover:bg-blue-500',
        'disabled:bg-blue-300 disabled:text-white',
        'disabled:dark:bg-blue-950 disabled:dark:text-blue-400',
      ],
      secondary: [
        'border-gray-300 dark:border-gray-800',
        'text-gray-900 dark:text-gray-50',
        'bg-white dark:bg-gray-950',
        'hover:bg-gray-50 dark:hover:bg-gray-900/60',
        'disabled:text-gray-400',
        'disabled:dark:text-gray-600',
      ],
      light: [
        'border-transparent shadow-none',
        'text-gray-900 dark:text-gray-50',
        'bg-gray-100 dark:bg-gray-900',
        'hover:bg-gray-200/80 dark:hover:bg-gray-800/80',
        'disabled:bg-gray-100 disabled:text-gray-400',
        'disabled:dark:bg-gray-800 disabled:dark:text-gray-600',
      ],
      ghost: [
        'border-transparent shadow-none',
        'text-gray-700 dark:text-gray-300',
        'bg-transparent hover:bg-gray-100 hover:text-gray-900 dark:hover:bg-gray-800/80 dark:hover:text-gray-50',
        'data-[state=open]:bg-gray-100 dark:data-[state=open]:bg-gray-800/80',
        'disabled:text-gray-400',
        'disabled:dark:text-gray-600',
      ],
      destructive: [
        'border-transparent text-white',
        'bg-red-600 dark:bg-red-700',
        'hover:bg-red-700 dark:hover:bg-red-600',
        'disabled:bg-red-300 disabled:text-white',
        'disabled:dark:bg-red-950 disabled:dark:text-red-400',
      ],
    },
    size: {
      default: 'h-9 px-3.5 py-2 text-sm',
      sm: 'h-8 px-2.5 py-1.5 text-xs',
      lg: 'h-10 px-4 py-2.5 text-sm',
      icon: 'size-9 p-0',
      'icon-sm': 'size-8 p-0',
    },
  },
  defaultVariants: {
    variant: 'primary',
    size: 'default',
  },
});

interface ButtonProps
  extends
    React.ComponentPropsWithoutRef<'button'>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

function Button({
  asChild = false,
  className,
  variant,
  size,
  ...props
}: ButtonProps) {
  const Component = asChild ? Slot : 'button';
  return (
    <Component
      className={cx(buttonVariants({ variant, size }), className)}
      {...props}
    />
  );
}

export { Button, buttonVariants, type ButtonProps };
