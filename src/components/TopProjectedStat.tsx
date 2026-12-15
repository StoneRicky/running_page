import { useState, useMemo, useCallback } from 'react';
import { useInterval } from '@/hooks/useInterval';
import { useLocale } from '@/hooks/useLocale';
import type { Activity } from '@/types';
import { DIST_UNIT, M_TO_DIST, isRunActivity } from '@/utils/yearTargetUtils';

interface TopProjectedStatProps {
  activities: Activity[];
  onOpenModal: (year: number) => void;
}

export default function TopProjectedStat({
  activities,
  onOpenModal,
}: TopProjectedStatProps) {
  const { t } = useLocale();
  const [currentYear] = useState(() => new Date().getFullYear());
  const currentYearStr = currentYear.toString();

  const currentYearDistance = useMemo(() => {
    return (
      activities
        .filter(
          (a) =>
            a.start_date_local &&
            a.start_date_local.slice(0, 4) === currentYearStr &&
            isRunActivity(a)
        )
        .reduce((sum, a) => sum + (a.distance || 0), 0) / M_TO_DIST
    );
  }, [activities, currentYearStr]);

  const getProjected = useCallback(() => {
    const startOfYear = new Date(currentYear, 0, 1, 0, 0, 0, 0).getTime();
    const endOfYear = new Date(currentYear + 1, 0, 1, 0, 0, 0, 0).getTime();
    const now = Date.now();
    const totalMs = endOfYear - startOfYear;
    const elapsedMs = Math.max(0, now - startOfYear);
    const progress = totalMs > 0 ? elapsedMs / totalMs : 0;

    if (progress <= 0 || currentYearDistance <= 0) {
      return currentYearDistance.toFixed(5);
    }
    const projected = currentYearDistance / progress;
    return projected.toFixed(5);
  }, [currentYear, currentYearDistance]);

  const [projectedValue, setProjectedValue] = useState<string>(getProjected);

  useInterval(() => {
    setProjectedValue(getProjected());
  }, 100);

  return (
    <button
      type="button"
      className="group border-border bg-card text-foreground hover:border-primary/50 hover:bg-accent/40 focus-visible:ring-ring inline-flex h-9 cursor-pointer items-center gap-2 rounded-full border p-1 pr-3 shadow-xs transition-all duration-200 select-none focus-visible:ring-2 focus-visible:outline-none active:scale-[0.98]"
      title={t('projectedTooltip')}
      onClick={() => onOpenModal(currentYear)}
    >
      <span className="bg-primary/10 text-primary group-hover:bg-primary group-hover:text-primary-foreground inline-flex h-full items-center rounded-full px-2.5 text-xs font-semibold tracking-wide transition-colors">
        {t('projectedTitle')}
      </span>
      <span className="font-mono text-sm font-bold tracking-tight tabular-nums sm:text-base">
        {projectedValue}
      </span>
      <span className="text-muted-foreground text-xs font-semibold uppercase">
        {DIST_UNIT}
      </span>
      <span className="relative ml-0.5 flex h-2 w-2">
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
        <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
      </span>
    </button>
  );
}
