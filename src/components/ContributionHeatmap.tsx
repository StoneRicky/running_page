import { useEffect, useMemo, useRef, useState } from 'react';
import { toPng } from 'html-to-image';
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  Gauge,
  Loader2,
  TrendingUp,
  Zap,
} from 'lucide-react';
import type { Activity, SportFilter } from '@/types';
import {
  formatDistance,
  parseMovingTime,
  formatPace,
} from '@/hooks/useActivities';
import { useLocale } from '@/hooks/useLocale';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

const MAX_VISIBLE_YEARS = 10;

const BLUE_PALETTE = ['#bfdbfe', '#60a5fa', '#2563eb', '#1e40af'];

interface HeatmapProps {
  activities: Activity[];
  availableYears: number[];
  year: number;
  filter: SportFilter;
  onSelectActivity?: (a: Activity | null) => void;
  onEnsureYears?: (years: number[]) => void;
}

function toDisplayType(type: string): 'Run' | 'Ride' | 'Hike' | 'Training' {
  if (type === 'Run') return 'Run';
  if (type === 'Ride') return 'Ride';
  if (type === 'Hike') return 'Hike';
  return 'Training';
}

function getColorByIntensity(ratio: number): string {
  if (ratio <= 0)
    return 'color-mix(in srgb, var(--foreground) 8%, transparent)';
  const level = Math.ceil(Math.min(ratio, 1) * BLUE_PALETTE.length);
  return BLUE_PALETTE[level - 1] ?? BLUE_PALETTE[0];
}

function dominantDisplayType(
  acts: Activity[]
): 'Run' | 'Ride' | 'Hike' | 'Training' {
  if (acts.length === 0) return 'Training';
  const sorted = [...acts].sort((a, b) => b.distance - a.distance);
  return toDisplayType(sorted[0].type);
}

export function ContributionHeatmap({
  activities,
  availableYears: allYears,
  year: defaultYear,
  filter,
  onSelectActivity,
  onEnsureYears,
}: HeatmapProps) {
  const { t, locale } = useLocale();
  const [selectedYear, setSelectedYear] = useState<number | 'all'>(defaultYear);

  useEffect(() => {
    setSelectedYear(defaultYear);
  }, [defaultYear]);

  const [yearWindowEnd, setYearWindowEnd] = useState(
    Math.min(MAX_VISIBLE_YEARS - 1, allYears.length - 1)
  );
  const captureRef = useRef<HTMLDivElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    const el = scrollContainerRef.current;
    if (!el) return;
    if (selectedYear === new Date().getFullYear()) {
      el.scrollLeft = el.scrollWidth;
    } else {
      el.scrollLeft = 0;
    }
  }, [selectedYear]);

  const isAll = filter === 'all';

  function buildYearGrid(yr: number, acts: Activity[]) {
    const yearActivities = acts.filter(
      (a) => new Date(a.start_date_local).getFullYear() === yr
    );

    const totalDist = yearActivities.reduce((s, a) => s + a.distance, 0);
    const totalTime = yearActivities.reduce(
      (s, a) => s + parseMovingTime(a.moving_time),
      0
    );
    const runs = yearActivities.filter((a) => a.type === 'Run');
    const runDistance = runs.reduce((s, a) => s + a.distance, 0);
    const runTime = runs.reduce(
      (s, a) => s + parseMovingTime(a.moving_time),
      0
    );
    const avgPace = runTime > 0 && runDistance > 0 ? runDistance / runTime : 0;

    const dayMap = new Map<string, number>();
    const dayTimeMap = new Map<string, number>();
    const dayActivitiesMap = new Map<string, Activity[]>();
    for (const a of yearActivities) {
      const day = a.start_date_local.slice(0, 10);
      dayMap.set(
        day,
        (dayMap.get(day) || 0) + (a.distance > 0 ? a.distance : 1)
      );
      dayTimeMap.set(
        day,
        (dayTimeMap.get(day) || 0) + parseMovingTime(a.moving_time)
      );
      const arr = dayActivitiesMap.get(day) || [];
      arr.push(a);
      dayActivitiesMap.set(day, arr);
    }

    const typeMaxMap: Record<string, number> = {
      Run: 1,
      Ride: 1,
      Hike: 1,
      Training: 1,
    };
    if (isAll) {
      dayActivitiesMap.forEach((dayActs, day) => {
        const domType = dominantDisplayType(dayActs);
        const value =
          domType === 'Training'
            ? dayTimeMap.get(day) || 0
            : dayActs.reduce(
                (s, a) => s + (a.distance > 0 ? a.distance : 0),
                0
              );
        if (value > typeMaxMap[domType]) typeMaxMap[domType] = value;
      });
    }

    const maxVal = Math.max(...dayMap.values(), 1);

    type DayCell = {
      date: string;
      distance: number;
      timeSecs: number;
      activities: Activity[];
      domType: string;
      typeRatio: number;
    };

    const startDate = new Date(yr, 0, 1);
    const startDay = (startDate.getDay() + 6) % 7;
    const grid: (DayCell | null)[][] =
      startDay > 0 ? [Array<DayCell | null>(startDay).fill(null)] : [];
    const monthPositions: { label: string; weekIdx: number }[] = [];
    let currentMonth = -1;
    const totalDays =
      Math.round(
        (new Date(yr, 11, 31).getTime() - startDate.getTime()) / 86400000
      ) + 1;

    for (let d = 0; d < totalDays; d++) {
      const date = new Date(yr, 0, 1 + d);
      const weekIdx = Math.floor((d + startDay) / 7);
      while (grid.length <= weekIdx) grid.push([]);
      const key = `${yr}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
      const dayActs = dayActivitiesMap.get(key) || [];
      const dist = dayMap.get(key) || 0;
      const domType = dominantDisplayType(dayActs);
      const typeValue =
        domType === 'Training'
          ? dayTimeMap.get(key) || 0
          : dayActs.reduce((s, a) => s + (a.distance > 0 ? a.distance : 0), 0);
      const typeRatio = typeValue / (typeMaxMap[domType] ?? 1);
      grid[weekIdx].push({
        date: key,
        distance: dist,
        timeSecs: dayTimeMap.get(key) || 0,
        activities: dayActs,
        domType,
        typeRatio,
      });
      if (date.getMonth() !== currentMonth) {
        currentMonth = date.getMonth();
        monthPositions.push({ label: `${currentMonth + 1}`, weekIdx });
      }
    }

    return {
      grid,
      max: maxVal,
      monthPositions,
      stats: {
        count: yearActivities.length,
        distance: totalDist,
        time: totalTime,
        pace: avgPace,
      },
    };
  }

  const yearData = useMemo(() => {
    if (selectedYear === 'all') {
      return allYears.map((yr) => ({
        year: yr,
        ...buildYearGrid(yr, activities),
      }));
    }
    return [{ year: selectedYear, ...buildYearGrid(selectedYear, activities) }];
  }, [activities, selectedYear, filter]);

  const dayLabels =
    locale === 'zh'
      ? ['一', '', '三', '', '五', '', '日']
      : ['M', '', 'W', '', 'F', '', 'S'];

  const heatmapTitle =
    filter === 'Run'
      ? locale === 'zh'
        ? '跑步热力图'
        : 'Run Heatmap'
      : t('heatmapTitle');

  const handleSelectYear = (yr: number | 'all') => {
    setSelectedYear(yr);
    if (yr === 'all') {
      onEnsureYears?.(allYears);
    } else {
      onEnsureYears?.([yr]);
    }
  };

  const yearWindowStart = Math.max(0, yearWindowEnd - MAX_VISIBLE_YEARS + 1);
  const visibleYears = allYears.slice(yearWindowStart, yearWindowEnd + 1);
  const canScrollLeft = yearWindowStart > 0;
  const canScrollRight = yearWindowEnd < allYears.length - 1;

  const shiftWindow = (dir: -1 | 1) => {
    setYearWindowEnd((prev) =>
      Math.min(Math.max(prev + dir, MAX_VISIBLE_YEARS - 1), allYears.length - 1)
    );
  };

  const handleExport = async () => {
    if (!captureRef.current || exporting) return;
    setExporting(true);
    try {
      const el = captureRef.current;

      el.classList.add('exporting');
      const prevOverflow = el.style.overflow;
      el.style.overflow = 'visible';

      await new Promise((resolve) => requestAnimationFrame(resolve));

      const solidBg = document.documentElement.classList.contains('dark')
        ? '#16181d'
        : '#ffffff';
      const dataUrl = await toPng(el, {
        backgroundColor: solidBg,
        pixelRatio: 2,
        filter: (node) =>
          !(
            node instanceof HTMLElement &&
            node.hasAttribute('data-export-hidden')
          ),
        cacheBust: true,
      });

      el.classList.remove('exporting');
      el.style.overflow = prevOverflow;

      const link = document.createElement('a');
      link.download = `heatmap-${selectedYear === 'all' ? 'all' : selectedYear}.png`;
      link.href = dataUrl;
      link.click();
    } catch (err) {
      console.error('Export failed:', err);
    } finally {
      setExporting(false);
    }
  };

  const allStats = useMemo(() => {
    if (selectedYear !== 'all') return null;
    const count = yearData.reduce((s, d) => s + d.stats.count, 0);
    const distance = yearData.reduce((s, d) => s + d.stats.distance, 0);
    const time = yearData.reduce((s, d) => s + d.stats.time, 0);
    return { count, distance, time };
  }, [yearData, selectedYear]);

  const footerStats =
    selectedYear === 'all'
      ? allStats
        ? { ...allStats, pace: 0 }
        : null
      : (yearData[0]?.stats ?? null);

  return (
    <Card ref={captureRef} className="gap-0 p-4 sm:p-5">
      <style>{`
        @keyframes fadeSlideIn {
          from { opacity: 0; transform: translateY(8px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes expandDown {
          from { opacity: 0; transform: scaleY(0.92) translateY(-8px); }
          to { opacity: 1; transform: scaleY(1) translateY(0); }
        }
        .heatmap-all-years {
          transform-origin: top center;
          animation: expandDown 0.38s cubic-bezier(0.16, 1, 0.3, 1) both;
        }
        .heatmap-year-row {
          animation: fadeSlideIn 0.32s ease-out both;
        }
        .exporting,
        .exporting *,
        .exporting *::before,
        .exporting *::after {
          animation: none !important;
          transition: none !important;
        }
      `}</style>

      {/* Header */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-semibold">{heatmapTitle}</h2>
        <div className="flex items-center gap-1">
          <Button
            type="button"
            variant={selectedYear === 'all' ? 'default' : 'ghost'}
            size="sm"
            onClick={() => handleSelectYear('all')}
            className="h-7 px-2.5 text-xs"
          >
            {locale === 'zh' ? '全部' : 'ALL'}
          </Button>

          <span className="bg-border mx-1 h-3.5 w-px" />

          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            onClick={() => shiftWindow(-1)}
            disabled={!canScrollLeft}
            className="size-7"
            aria-label="Newer years"
          >
            <ChevronLeft className="size-3.5" />
          </Button>

          {visibleYears.map((y) => (
            <Button
              key={y}
              type="button"
              variant={selectedYear === y ? 'default' : 'ghost'}
              size="sm"
              onClick={() => handleSelectYear(y)}
              className="h-7 px-2.5 font-mono text-xs tabular-nums"
            >
              {y}
            </Button>
          ))}

          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            onClick={() => shiftWindow(1)}
            disabled={!canScrollRight}
            className="size-7"
            aria-label="Older years"
          >
            <ChevronRight className="size-3.5" />
          </Button>

          <span className="bg-border mx-1 h-3.5 w-px" />

          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            onClick={handleExport}
            disabled={exporting}
            data-export-hidden
            className="size-7"
            title={locale === 'zh' ? '导出图片' : 'Export as image'}
          >
            {exporting ? (
              <Loader2 className="size-3.5 animate-spin" />
            ) : (
              <Download className="size-3.5" />
            )}
          </Button>
        </div>
      </div>

      {/* Year grid(s) */}
      <div
        className={
          selectedYear === 'all' ? 'heatmap-all-years space-y-8' : 'space-y-6'
        }
        key={String(selectedYear)}
      >
        {yearData.map(({ year: yr, grid, max, monthPositions, stats }, idx) => (
          <div
            key={yr}
            className="heatmap-year-row"
            style={{ animationDelay: `${idx * 60}ms` }}
          >
            {selectedYear === 'all' && (
              <div className="mb-2 flex items-center gap-2">
                <span className="text-primary font-mono text-xs font-semibold tabular-nums">
                  {yr}
                </span>
                <span className="text-muted-foreground font-mono text-xs tabular-nums">
                  {stats.count} {locale === 'zh' ? '次' : 'sessions'} ·{' '}
                  {formatDistance(stats.distance)} km
                </span>
              </div>
            )}
            <div className="flex">
              {/* Pinned weekday labels */}
              <div className="mr-1.5 flex w-4 shrink-0 flex-col">
                <div className="h-4" aria-hidden="true" />
                <div className="relative mt-1 flex-1">
                  <div className="absolute inset-0 grid grid-rows-7 gap-[3px]">
                    {dayLabels.map((d, i) => (
                      <div
                        key={i}
                        className="text-muted-foreground flex items-center justify-center text-[10px] leading-none"
                      >
                        {d}
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Scrollable months + 53-week grid */}
              <div
                ref={idx === 0 ? scrollContainerRef : undefined}
                className="min-w-0 flex-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
              >
                <div className="min-w-[720px]">
                  <div
                    className="grid h-4 gap-[3px]"
                    style={{
                      gridTemplateColumns: `repeat(${grid.length}, minmax(0, 1fr))`,
                    }}
                  >
                    {monthPositions.map((m, i) => {
                      const nextStart =
                        monthPositions[i + 1]?.weekIdx ?? grid.length;
                      const span = nextStart - m.weekIdx;
                      return (
                        <div
                          key={i}
                          className="text-muted-foreground truncate text-xs leading-4"
                          style={{
                            gridColumn: `${m.weekIdx + 1} / span ${span}`,
                          }}
                        >
                          {locale === 'zh'
                            ? `${m.label}月`
                            : [
                                'Jan',
                                'Feb',
                                'Mar',
                                'Apr',
                                'May',
                                'Jun',
                                'Jul',
                                'Aug',
                                'Sep',
                                'Oct',
                                'Nov',
                                'Dec',
                              ][Number(m.label) - 1]}
                        </div>
                      );
                    })}
                  </div>
                  <div
                    className="mt-1 grid gap-[3px]"
                    style={{
                      gridTemplateColumns: `repeat(${grid.length}, minmax(0, 1fr))`,
                    }}
                  >
                    {grid.map((week, wi) => (
                      <div key={wi} className="grid grid-rows-7 gap-[3px]">
                        {week.map((day, di) => {
                          if (!day) {
                            return (
                              <div key={di} className="aspect-square w-full" />
                            );
                          }
                          const ratio =
                            day.distance === 0
                              ? 0
                              : isAll
                                ? day.typeRatio
                                : day.distance / max;
                          const bgColor = getColorByIntensity(ratio);
                          const titleText =
                            day.activities.length === 0
                              ? day.date
                              : day.domType === 'Training'
                                ? `${day.date}: ${Math.round(day.timeSecs / 60)}min`
                                : `${day.date}: ${(day.activities.reduce((s, a) => s + a.distance, 0) / 1000).toFixed(1)} km`;
                          return (
                            <div
                              key={di}
                              className="hover:ring-muted-foreground aspect-square w-full cursor-pointer rounded-[3px] transition-colors hover:ring-1"
                              style={{ backgroundColor: bgColor }}
                              title={titleText}
                              onClick={() => {
                                if (day.activities.length > 0)
                                  onSelectActivity?.(day.activities[0]);
                              }}
                            />
                          );
                        })}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Footer: Legend (bottom-left) + Stats (bottom-right) */}
      <div className="border-border mt-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t pt-4">
        <div className="flex items-center gap-1.5">
          <span className="text-muted-foreground text-xs">{t('less')}</span>
          <div
            className="h-3 w-3 rounded-[3px]"
            style={{
              backgroundColor:
                'color-mix(in srgb, var(--foreground) 8%, transparent)',
            }}
          />
          {BLUE_PALETTE.map((c, i) => (
            <div
              key={i}
              className="h-3 w-3 rounded-[3px]"
              style={{ backgroundColor: c }}
            />
          ))}
          <span className="text-muted-foreground text-xs">{t('more')}</span>
        </div>

        {footerStats && (
          <div className="text-muted-foreground ml-auto flex items-center gap-4 text-sm tabular-nums">
            <span className="flex items-center gap-1 font-mono">
              <Zap className="text-primary size-3.5" />
              {footerStats.count} {locale === 'zh' ? '次' : 'sessions'}
            </span>
            <span className="flex items-center gap-1 font-mono">
              <Clock className="size-3.5" />
              {(footerStats.time / 3600).toFixed(0)}h
            </span>
            <span className="flex items-center gap-1 font-mono">
              <TrendingUp className="size-3.5" />
              {formatDistance(footerStats.distance)} km
            </span>
            {selectedYear !== 'all' &&
              filter === 'Run' &&
              footerStats.pace > 0 && (
                <span className="flex items-center gap-1 font-mono">
                  <Gauge className="size-3.5" />
                  {formatPace(footerStats.pace)}
                </span>
              )}
          </div>
        )}
      </div>
    </Card>
  );
}
