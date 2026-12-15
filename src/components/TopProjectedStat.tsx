import { useState, useMemo, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { useInterval } from '@/hooks/useInterval';
import { useLocale } from '@/hooks/useLocale';
import type { Activity } from '@/types';
import { DIST_UNIT, M_TO_DIST, isRunActivity } from '@/utils/yearTargetUtils';
import YearTargetModal from '@/components/YearTargetModal';

interface TopProjectedStatProps {
  activities: Activity[];
}

export default function TopProjectedStat({
  activities,
}: TopProjectedStatProps) {
  const { t } = useLocale();
  const [currentYear] = useState(() => new Date().getFullYear());
  const currentYearStr = currentYear.toString();
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);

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

  const handleClose = useCallback(() => {
    setIsModalOpen(false);
  }, []);

  return (
    <>
      <div
        className="group inline-flex h-9 cursor-pointer items-center gap-2 rounded-full border border-[var(--color-border)] bg-[var(--color-card)] p-1 pr-3 text-[var(--color-text)] shadow-sm transition-all duration-300 select-none hover:scale-[1.02] hover:border-[var(--color-accent)]/50 hover:shadow-md active:scale-[0.98]"
        title={t('projectedTooltip')}
        onClick={() => setIsModalOpen(true)}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            setIsModalOpen(true);
          }
        }}
      >
        <span className="inline-flex h-full items-center rounded-full bg-[var(--color-accent)]/12 px-2.5 text-xs font-bold tracking-wide text-[var(--color-accent)] transition-colors group-hover:bg-[var(--color-accent)] group-hover:text-white">
          {t('projectedTitle')}
        </span>
        <span className="font-mono text-sm font-extrabold tracking-tight tabular-nums sm:text-base">
          {projectedValue}
        </span>
        <span className="text-xs font-bold uppercase opacity-75">
          {DIST_UNIT}
        </span>
        <span className="relative ml-0.5 flex h-2 w-2">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
          <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500 shadow-sm" />
        </span>
      </div>

      {isModalOpen &&
        createPortal(
          <YearTargetModal
            activities={activities}
            initialYear={currentYear}
            onClose={handleClose}
          />,
          document.body
        )}
    </>
  );
}
