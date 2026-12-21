import { createContext, use, type ComponentPropsWithoutRef } from 'react';
import * as TabsPrimitives from '@radix-ui/react-tabs';
import { cx, focusRing } from '@/lib/utils';

type TabsListVariant = 'line' | 'solid';

const TabsListVariantContext = createContext<TabsListVariant>('line');

function Tabs({
  orientation = 'horizontal',
  className,
  ...props
}: ComponentPropsWithoutRef<typeof TabsPrimitives.Root>) {
  return (
    <TabsPrimitives.Root
      orientation={orientation}
      className={cx('flex flex-col', className)}
      {...props}
    />
  );
}

interface TabsListProps extends ComponentPropsWithoutRef<
  typeof TabsPrimitives.List
> {
  variant?: TabsListVariant;
}

const variantStyles: Record<TabsListVariant, string> = {
  line: cx(
    'flex items-center justify-start border-b',
    'border-gray-200 dark:border-gray-800'
  ),
  solid: cx(
    'inline-flex items-center justify-center rounded-md border p-1',
    'border-gray-200 dark:border-gray-800',
    'bg-gray-100 dark:bg-gray-900'
  ),
};

function TabsList({
  className,
  variant = 'line',
  children,
  ...props
}: TabsListProps) {
  return (
    <TabsPrimitives.List
      className={cx(variantStyles[variant], className)}
      {...props}
    >
      <TabsListVariantContext value={variant}>
        {children}
      </TabsListVariantContext>
    </TabsPrimitives.List>
  );
}

function getVariantStyles(tabVariant: TabsListVariant) {
  switch (tabVariant) {
    case 'line':
      return cx(
        '-mb-px items-center justify-center border-b-2 border-transparent px-3 pb-2 text-sm font-medium whitespace-nowrap transition-all',
        'text-gray-500 dark:text-gray-500',
        'hover:text-gray-700 dark:hover:text-gray-400',
        'hover:border-gray-300 dark:hover:border-gray-400',
        'data-[state=active]:border-blue-500 data-[state=active]:text-blue-600',
        'dark:data-[state=active]:border-blue-500 dark:data-[state=active]:text-blue-400',
        'data-disabled:pointer-events-none data-disabled:text-gray-300 dark:data-disabled:text-gray-700'
      );
    case 'solid':
      return cx(
        'inline-flex items-center justify-center rounded-sm px-3 py-1 text-sm font-medium whitespace-nowrap ring-1 transition-all ring-inset',
        'text-gray-500 dark:text-gray-400',
        'hover:text-gray-700 dark:hover:text-gray-200',
        'ring-transparent',
        'data-[state=active]:bg-white data-[state=active]:text-gray-900 data-[state=active]:shadow-xs',
        'dark:data-[state=active]:bg-gray-950 dark:data-[state=active]:text-gray-50',
        'data-disabled:pointer-events-none data-disabled:text-gray-400 dark:data-disabled:text-gray-600'
      );
  }
}

function TabsTrigger({
  className,
  children,
  ...props
}: ComponentPropsWithoutRef<typeof TabsPrimitives.Trigger>) {
  const variant = use(TabsListVariantContext);
  return (
    <TabsPrimitives.Trigger
      className={cx(
        'cursor-pointer',
        getVariantStyles(variant),
        focusRing,
        className
      )}
      {...props}
    >
      {children}
    </TabsPrimitives.Trigger>
  );
}

function TabsContent({
  className,
  ...props
}: ComponentPropsWithoutRef<typeof TabsPrimitives.Content>) {
  return (
    <TabsPrimitives.Content
      className={cx('outline-hidden', focusRing, className)}
      {...props}
    />
  );
}

export { Tabs, TabsContent, TabsList, TabsTrigger };
