import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { Activity } from '@/types';
import { formatDistance } from '@/hooks/useActivities';
import { useLocale } from '@/hooks/useLocale';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { cx } from '@/lib/utils';

interface CalendarWidgetProps {
  activities: Activity[];
  onSelectActivity: (activity: Activity | null) => void;
  onEnsureYears?: (years: number[]) => void;
}

export function CalendarWidget({
  activities,
  onSelectActivity,
  onEnsureYears,
}: CalendarWidgetProps) {
  const { t } = useLocale();
  const now = new Date();
  const [viewYear, setViewYear] = useState(now.getFullYear());
  const [viewMonth, setViewMonth] = useState(now.getMonth());
  const [hoveredDay, setHoveredDay] = useState<number | null>(null);

  const { days, monthDistance, monthCount } = useMemo(() => {
    const firstDaySun = new Date(viewYear, viewMonth, 1).getDay();
    const firstDay = (firstDaySun + 6) % 7;
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

    const dayActivities = new Map<number, Activity[]>();
    for (const a of activities) {
      const d = new Date(a.start_date_local);
      if (d.getFullYear() === viewYear && d.getMonth() === viewMonth) {
        const day = d.getDate();
        const arr = dayActivities.get(day) || [];
        arr.push(a);
        dayActivities.set(day, arr);
      }
    }

    let totalDist = 0;
    let totalCount = 0;
    for (const acts of dayActivities.values()) {
      totalCount += acts.length;
      totalDist += acts.reduce((s, a) => s + a.distance, 0);
    }

    const days: { day: number; activities: Activity[]; distance: number }[] =
      [];
    for (let i = 0; i < firstDay; i++) {
      days.push({ day: 0, activities: [], distance: 0 });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const acts = dayActivities.get(d) || [];
      const dist = acts.reduce((s, a) => s + a.distance, 0);
      days.push({ day: d, activities: acts, distance: dist });
    }

    return { days, monthDistance: totalDist, monthCount: totalCount };
  }, [activities, viewYear, viewMonth]);

  const prevMonth = () => {
    if (viewMonth === 0) {
      const nextYear = viewYear - 1;
      setViewYear(nextYear);
      setViewMonth(11);
      onEnsureYears?.([nextYear]);
    } else {
      setViewMonth(viewMonth - 1);
    }
  };
  const nextMonth = () => {
    if (viewMonth === 11) {
      const nextYear = viewYear + 1;
      setViewYear(nextYear);
      setViewMonth(0);
      onEnsureYears?.([nextYear]);
    } else {
      setViewMonth(viewMonth + 1);
    }
  };

  const getCircleSize = (dist: number): number => {
    if (!dist) return 0;
    const km = dist / 1000;
    if (km < 5) return 20;
    if (km < 10) return 26;
    if (km < 20) return 32;
    return 38;
  };

  const dayNames = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
  const monthStr = `${String(viewMonth + 1).padStart(2, '0')}/${viewYear}`;

  return (
    <Card className="w-full min-w-0 gap-0 p-4">
      {/* Header */}
      <div className="mb-4 flex items-center justify-between">
        <div>
          <span className="font-mono text-lg font-bold tabular-nums">
            {monthStr}
          </span>
          <span className="text-muted-foreground ml-3 font-mono text-sm tabular-nums">
            {formatDistance(monthDistance)} km
          </span>
        </div>
        <div className="flex items-center gap-1">
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            onClick={prevMonth}
            aria-label="Previous month"
          >
            <ChevronLeft className="size-4" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            onClick={nextMonth}
            aria-label="Next month"
          >
            <ChevronRight className="size-4" />
          </Button>
        </div>
      </div>

      {/* Day headers */}
      <div className="mb-1 grid grid-cols-7 gap-1">
        {dayNames.map((d, i) => (
          <div
            key={i}
            className="text-muted-foreground py-1 text-center text-xs"
          >
            {d}
          </div>
        ))}
      </div>

      {/* Calendar grid — fixed height so 5-row and 6-row months are identical */}
      <div
        className="grid grid-cols-7 gap-0.5"
        style={{ height: '240px', gridAutoRows: '1fr' }}
      >
        {days.map((d, i) => {
          const circleSize = getCircleSize(d.distance);
          const isHovered = hoveredDay === i && d.distance > 0;
          return (
            <div
              key={i}
              onClick={() => {
                if (d.activities.length > 0) onSelectActivity(d.activities[0]);
              }}
              onMouseEnter={() => d.distance > 0 && setHoveredDay(i)}
              onMouseLeave={() => setHoveredDay(null)}
              className={cx(
                'relative flex items-center justify-center',
                d.day > 0 && d.activities.length > 0 && 'cursor-pointer'
              )}
            >
              {d.day > 0 && (
                <>
                  {circleSize > 0 && (
                    <div
                      className="bg-primary/20 absolute rounded-full transition-all duration-200"
                      style={{
                        width: `${circleSize}px`,
                        height: `${circleSize}px`,
                      }}
                    />
                  )}
                  <span
                    className={cx(
                      'relative text-[10px] leading-none font-medium tabular-nums transition-all',
                      isHovered
                        ? 'text-foreground'
                        : d.activities.length > 0
                          ? 'text-primary font-semibold'
                          : 'text-muted-foreground'
                    )}
                  >
                    {isHovered
                      ? d.day
                      : d.activities.length > 0
                        ? `${(d.distance / 1000).toFixed(0)}k`
                        : d.day}
                  </span>
                </>
              )}
            </div>
          );
        })}
      </div>

      {/* Summary */}
      <div className="border-border text-muted-foreground mt-3 flex items-center justify-between border-t pt-3 text-xs tabular-nums">
        <span>
          {monthCount} {t('calendarActivities')}
        </span>
        <span className="font-mono">{formatDistance(monthDistance)} km</span>
      </div>
    </Card>
  );
}
