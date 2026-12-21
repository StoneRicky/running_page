import type * as React from 'react';
import * as SelectPrimitive from '@radix-ui/react-select';
import { Check, ChevronDown, ChevronUp } from 'lucide-react';
import { cx, focusInput, hasErrorInput } from '@/lib/utils';

const Select = SelectPrimitive.Root;
const SelectGroup = SelectPrimitive.Group;
const SelectValue = SelectPrimitive.Value;

interface SelectTriggerProps extends React.ComponentPropsWithoutRef<
  typeof SelectPrimitive.Trigger
> {
  hasError?: boolean;
  size?: 'sm' | 'default';
}

function SelectTrigger({
  className,
  hasError,
  size = 'default',
  children,
  ...props
}: SelectTriggerProps) {
  return (
    <SelectPrimitive.Trigger
      className={cx(
        'group/trigger flex w-fit cursor-pointer items-center justify-between gap-2 rounded-md border text-sm whitespace-nowrap shadow-xs transition select-none',
        'border-gray-300 dark:border-gray-800',
        'text-gray-900 dark:text-gray-50',
        'data-placeholder:text-gray-500 dark:data-placeholder:text-gray-500',
        'bg-white dark:bg-gray-950',
        'hover:bg-gray-50 dark:hover:bg-gray-950/50',
        'disabled:pointer-events-none disabled:bg-gray-100 disabled:text-gray-400',
        'dark:disabled:border-gray-700 dark:disabled:bg-gray-800 dark:disabled:text-gray-500',
        size === 'sm' ? 'h-8 px-2.5 py-1 text-xs' : 'h-9 px-3 py-2 text-sm',
        'outline-none',
        focusInput,
        hasError && hasErrorInput,
        className
      )}
      {...props}
    >
      <span className="flex items-center gap-1.5 truncate">{children}</span>
      <SelectPrimitive.Icon asChild>
        <ChevronDown
          className={cx(
            'size-4 shrink-0 text-gray-400 dark:text-gray-600',
            'group-data-disabled/trigger:text-gray-300 dark:group-data-disabled/trigger:text-gray-600'
          )}
        />
      </SelectPrimitive.Icon>
    </SelectPrimitive.Trigger>
  );
}

function SelectScrollUpButton({
  className,
  ...props
}: React.ComponentPropsWithoutRef<typeof SelectPrimitive.ScrollUpButton>) {
  return (
    <SelectPrimitive.ScrollUpButton
      className={cx(
        'flex cursor-default items-center justify-center py-1',
        className
      )}
      {...props}
    >
      <ChevronUp className="size-3.5 shrink-0" aria-hidden="true" />
    </SelectPrimitive.ScrollUpButton>
  );
}

function SelectScrollDownButton({
  className,
  ...props
}: React.ComponentPropsWithoutRef<typeof SelectPrimitive.ScrollDownButton>) {
  return (
    <SelectPrimitive.ScrollDownButton
      className={cx(
        'flex cursor-default items-center justify-center py-1',
        className
      )}
      {...props}
    >
      <ChevronDown className="size-3.5 shrink-0" aria-hidden="true" />
    </SelectPrimitive.ScrollDownButton>
  );
}

function SelectContent({
  className,
  position = 'popper',
  children,
  sideOffset = 6,
  collisionPadding = 10,
  ...props
}: React.ComponentPropsWithoutRef<typeof SelectPrimitive.Content>) {
  return (
    <SelectPrimitive.Portal>
      <SelectPrimitive.Content
        className={cx(
          'relative z-50 overflow-hidden rounded-md border shadow-md shadow-black/[2.5%]',
          'max-w-[95vw] min-w-[var(--radix-select-trigger-width)]',
          'max-h-[var(--radix-select-content-available-height)]',
          'bg-white dark:bg-gray-950',
          'text-gray-900 dark:text-gray-50',
          'border-gray-200 dark:border-gray-800',
          'will-change-[transform,opacity]',
          'data-[state=closed]:animate-hide',
          'data-[side=bottom]:animate-slide-down-and-fade data-[side=left]:animate-slide-left-and-fade data-[side=right]:animate-slide-right-and-fade data-[side=top]:animate-slide-up-and-fade',
          className
        )}
        sideOffset={sideOffset}
        position={position}
        collisionPadding={collisionPadding}
        {...props}
      >
        <SelectScrollUpButton />
        <SelectPrimitive.Viewport
          className={cx(
            'p-1',
            position === 'popper' &&
              'h-[var(--radix-select-trigger-height)] w-full min-w-[var(--radix-select-trigger-width)]'
          )}
        >
          {children}
        </SelectPrimitive.Viewport>
        <SelectScrollDownButton />
      </SelectPrimitive.Content>
    </SelectPrimitive.Portal>
  );
}

function SelectGroupLabel({
  className,
  ...props
}: React.ComponentPropsWithoutRef<typeof SelectPrimitive.Label>) {
  return (
    <SelectPrimitive.Label
      className={cx(
        'px-3 py-2 text-xs font-medium tracking-wide',
        'text-gray-500 dark:text-gray-500',
        className
      )}
      {...props}
    />
  );
}

function SelectItem({
  className,
  children,
  ...props
}: React.ComponentPropsWithoutRef<typeof SelectPrimitive.Item>) {
  return (
    <SelectPrimitive.Item
      className={cx(
        'grid cursor-pointer grid-cols-[1fr_20px] gap-x-2 rounded-sm px-2.5 py-1.5 text-sm outline-hidden transition-colors select-none',
        'text-gray-900 dark:text-gray-50',
        'data-disabled:pointer-events-none data-disabled:text-gray-400 dark:data-disabled:text-gray-600',
        'data-highlighted:bg-gray-100 dark:data-highlighted:bg-gray-900',
        'focus-visible:bg-gray-100 dark:focus-visible:bg-gray-900',
        className
      )}
      {...props}
    >
      <SelectPrimitive.ItemText className="flex-1 truncate">
        {children}
      </SelectPrimitive.ItemText>
      <SelectPrimitive.ItemIndicator>
        <Check
          className="size-4 shrink-0 text-blue-600 dark:text-blue-400"
          aria-hidden="true"
        />
      </SelectPrimitive.ItemIndicator>
    </SelectPrimitive.Item>
  );
}

function SelectSeparator({
  className,
  ...props
}: React.ComponentPropsWithoutRef<typeof SelectPrimitive.Separator>) {
  return (
    <SelectPrimitive.Separator
      className={cx('-mx-1 my-1 h-px bg-gray-200 dark:bg-gray-800', className)}
      {...props}
    />
  );
}

export {
  Select,
  SelectContent,
  SelectGroup,
  SelectGroupLabel,
  SelectItem,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
};
