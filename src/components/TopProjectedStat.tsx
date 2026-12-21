import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronRight, TrendingUp } from 'lucide-react';
import { useLocale } from '@/hooks/useLocale';
import type { Activity } from '@/types';
import { DIST_UNIT, M_TO_DIST } from '@/utils/yearTargetUtils';
import { cx } from '@/lib/utils';

interface TopProjectedStatProps {
  activities: Activity[];
  onOpenModal?: (year: number) => void;
  variant?: 'pill' | 'row';
  className?: string;
}

function computeProjected(
  currentYearDistance: number,
  startOfYear: number,
  totalMs: number
): string {
  const elapsedMs = Math.max(0, Date.now() - startOfYear);
  const progress = totalMs > 0 ? elapsedMs / totalMs : 0;

  if (progress <= 0 || currentYearDistance <= 0) {
    return currentYearDistance.toFixed(5);
  }
  return (currentYearDistance / progress).toFixed(5);
}

export default function TopProjectedStat({
  activities,
  onOpenModal,
  variant = 'pill',
  className,
}: TopProjectedStatProps) {
  const { t } = useLocale();
  const [currentYear] = useState(() => new Date().getFullYear());
  const currentYearStr = currentYear.toString();
  const valueRef = useRef<HTMLSpanElement>(null);

  const currentYearDistance = useMemo(() => {
    return (
      activities
        .filter(
          (a) =>
            a.start_date_local &&
            a.start_date_local.slice(0, 4) === currentYearStr
        )
        .reduce((sum, a) => sum + (a.distance || 0), 0) / M_TO_DIST
    );
  }, [activities, currentYearStr]);

  const { startOfYear, totalMs } = useMemo(() => {
    const start = new Date(currentYear, 0, 1, 0, 0, 0, 0).getTime();
    const end = new Date(currentYear + 1, 0, 1, 0, 0, 0, 0).getTime();
    return { startOfYear: start, totalMs: end - start };
  }, [currentYear]);

  const [initialValue] = useState(() =>
    computeProjected(currentYearDistance, startOfYear, totalMs)
  );

  useEffect(() => {
    let rafId = 0;
    let lastText = '';

    const tick = () => {
      const next = computeProjected(currentYearDistance, startOfYear, totalMs);
      if (next !== lastText && valueRef.current) {
        valueRef.current.textContent = next;
        lastText = next;
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [currentYearDistance, startOfYear, totalMs]);

  if (variant === 'row') {
    return (
      <button
        type="button"
        onClick={() => onOpenModal?.(currentYear)}
        className={cx(
          'border-border/50 hover:bg-accent/50 active:bg-accent flex w-full cursor-pointer items-center justify-between gap-2 border-t px-4 py-2.5 text-left transition-colors select-none',
          className
        )}
      >
        <span className="text-muted-foreground inline-flex items-center gap-1.5 text-xs font-medium">
          <TrendingUp className="text-primary size-3.5 shrink-0" />
          <span>{t('projectedTitle')}</span>
          <span className="relative ml-0.5 flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
          </span>
        </span>

        <span className="inline-flex items-center gap-1.5">
          <span
            ref={valueRef}
            className="text-foreground font-mono text-sm font-bold tracking-tight tabular-nums"
          >
            {initialValue}
          </span>
          <span className="text-muted-foreground text-[11px] font-medium uppercase">
            {DIST_UNIT}
          </span>
          <ChevronRight className="text-muted-foreground size-3.5 shrink-0 opacity-70" />
        </span>
      </button>
    );
  }

  return (
    <button
      type="button"
      className={cx(
        'group text-foreground inline-flex h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-md border border-gray-200 bg-white p-1 pr-2.5 whitespace-nowrap shadow-xs transition-all duration-200 select-none hover:border-gray-300 hover:bg-gray-50 focus-visible:ring-2 focus-visible:ring-blue-500/40 focus-visible:outline-none active:scale-[0.98] sm:gap-2 sm:pr-3 dark:border-gray-800 dark:bg-gray-950 dark:hover:border-gray-700 dark:hover:bg-gray-900',
        className
      )}
      title={t('projectedTooltip')}
      onClick={() => onOpenModal?.(currentYear)}
    >
      <span className="bg-primary/12 text-primary group-hover:bg-primary group-hover:text-primary-foreground inline-flex h-full shrink-0 items-center rounded-full px-2 text-[11px] font-semibold tracking-wide whitespace-nowrap transition-colors sm:px-2.5 sm:text-xs">
        {t('projectedTitle')}
      </span>
      <span className="inline-flex items-center gap-1.5">
        <span
          ref={valueRef}
          className="font-mono text-xs font-bold tracking-tight tabular-nums sm:text-base"
        >
          {initialValue}
        </span>
        <span className="text-muted-foreground text-[11px] font-semibold uppercase sm:text-xs">
          {DIST_UNIT}
        </span>
        <span className="relative ml-0.5 flex h-2 w-2">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
          <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
        </span>
      </span>
    </button>
  );
}
