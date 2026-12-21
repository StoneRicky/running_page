import { useState, useEffect, useMemo } from 'react';
import { ChevronLeft, ChevronRight, Heart } from 'lucide-react';
import type { Activity, SportFilter } from '@/types';
import { formatPace } from '@/hooks/useActivities';
import { useLocale } from '@/hooks/useLocale';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cx } from '@/lib/utils';

interface ActivityLogProps {
  activities: Activity[];
  years?: number[];
  year: number | null;
  setYear?: (y: number | null) => void;
  selectedActivity?: Activity | null;
  onSelectActivity?: (a: Activity | null) => void;
  filter?: SportFilter;
}

const PAGE_SIZE = 16;

type DistanceFilter = 'all' | '10' | '20' | '40';

export function ActivityLog({
  activities,
  year,
  selectedActivity,
  onSelectActivity,
}: ActivityLogProps) {
  const { t, locale } = useLocale();
  const [page, setPage] = useState(0);
  const [distFilter, setDistFilter] = useState<DistanceFilter>('all');

  const sorted = useMemo(() => {
    const distFiltered = activities.filter((a) => {
      const km = a.distance / 1000;
      switch (distFilter) {
        case '10':
          return km >= 10 && km < 20;
        case '20':
          return km >= 20 && km < 40;
        case '40':
          return km >= 40;
        default:
          return true;
      }
    });
    return [...distFiltered].sort((a, b) =>
      b.start_date_local.localeCompare(a.start_date_local)
    );
  }, [activities, distFilter]);

  useEffect(() => {
    if (selectedActivity) {
      const idx = sorted.findIndex((a) => a.run_id === selectedActivity.run_id);
      if (idx >= 0) {
        setPage(Math.floor(idx / PAGE_SIZE));
      } else {
        setDistFilter('all');
      }
    }
  }, [selectedActivity?.run_id, sorted]);

  const totalPages = Math.ceil(sorted.length / PAGE_SIZE);
  const safePage = totalPages === 0 ? 0 : Math.min(page, totalPages - 1);
  const pageData = sorted.slice(
    safePage * PAGE_SIZE,
    (safePage + 1) * PAGE_SIZE
  );

  return (
    <Card className="flex flex-col gap-0 p-4 sm:p-5">
      {/* Header */}
      <div className="mb-3 flex shrink-0 items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h2 className="text-base font-bold sm:text-lg">{t('activityLog')}</h2>
          <Badge
            variant="neutral"
            className="font-mono text-[11px] font-medium tabular-nums"
          >
            {year === null ? t('all') : year}
          </Badge>
        </div>
        <span className="text-muted-foreground font-mono text-xs tabular-nums">
          {sorted.length === 0 ? 0 : safePage * PAGE_SIZE + 1}-
          {Math.min((safePage + 1) * PAGE_SIZE, sorted.length)} {t('of')}{' '}
          {sorted.length}
        </span>
      </div>

      {/* Distance filter */}
      <Tabs
        value={distFilter}
        onValueChange={(val) => {
          setDistFilter(val as DistanceFilter);
          setPage(0);
        }}
        className="mb-3 shrink-0"
      >
        <TabsList variant="solid" className="grid w-full grid-cols-4">
          {(
            [
              ['all', t('all')],
              ['10', '10km+'],
              ['20', '20km+'],
              ['40', '40km+'],
            ] as [DistanceFilter, string][]
          ).map(([val, label]) => (
            <TabsTrigger key={val} value={val} className="text-xs">
              {label}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      {/* Single-row aligned activity list */}
      {pageData.length === 0 ? (
        <div className="text-muted-foreground flex items-center justify-center py-12 text-sm">
          {locale === 'zh' ? '暂无匹配记录' : 'No matching activities'}
        </div>
      ) : (
        <div>
          <div className="border-border/60 text-muted-foreground mb-1 grid grid-cols-[1fr_4.5rem_4rem_2.75rem] items-center gap-1.5 border-b px-2 pb-1.5 text-[11px] font-medium">
            <span>{locale === 'zh' ? '时间' : 'Date'}</span>
            <span className="text-right">
              {locale === 'zh' ? '距离' : 'Dist'}
            </span>
            <span className="text-right">
              {locale === 'zh' ? '配速' : 'Pace'}
            </span>
            <span className="text-right">
              {locale === 'zh' ? '心率' : 'HR'}
            </span>
          </div>
          <div className="divide-border/40 divide-y">
            {pageData.map((a) => {
              const isSelected = selectedActivity?.run_id === a.run_id;
              const dateTimeStr = a.start_date_local
                .slice(0, 16)
                .replace('T', ' ');
              return (
                <button
                  key={a.run_id}
                  type="button"
                  title={a.name ? `${a.name} · ${dateTimeStr}` : dateTimeStr}
                  onClick={() => onSelectActivity?.(isSelected ? null : a)}
                  className={cx(
                    'grid w-full cursor-pointer grid-cols-[1fr_4.5rem_4rem_2.75rem] items-center gap-1.5 rounded-md px-2 py-2 text-left transition-colors',
                    isSelected
                      ? 'bg-primary/12 ring-primary/35 ring-1'
                      : 'hover:bg-primary/8'
                  )}
                >
                  <span className="text-foreground/90 font-mono text-xs whitespace-nowrap tabular-nums">
                    {dateTimeStr}
                  </span>
                  <span className="text-primary text-right font-mono text-sm font-bold whitespace-nowrap tabular-nums">
                    {(a.distance / 1000).toFixed(1)}
                    <span className="text-muted-foreground ml-0.5 text-[10px] font-normal">
                      km
                    </span>
                  </span>
                  <span className="text-muted-foreground text-right font-mono text-xs whitespace-nowrap tabular-nums">
                    {formatPace(a.average_speed)}/km
                  </span>
                  <span className="text-muted-foreground inline-flex items-center justify-end gap-0.5 font-mono text-xs whitespace-nowrap tabular-nums">
                    {a.average_heartrate != null && a.average_heartrate > 0 ? (
                      <>
                        <Heart className="size-3 shrink-0 text-rose-500/80" />
                        {Math.round(a.average_heartrate)}
                      </>
                    ) : (
                      '--'
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Pagination */}
      <div className="border-border/80 mt-3 flex shrink-0 items-center justify-between border-t pt-3">
        <Button
          type="button"
          variant="secondary"
          size="icon-sm"
          onClick={() => setPage((p) => Math.max(0, p - 1))}
          disabled={safePage === 0}
          aria-label="Previous page"
        >
          <ChevronLeft className="size-4" />
        </Button>
        <span className="text-muted-foreground font-mono text-xs tabular-nums sm:text-sm">
          {t('page')} {totalPages === 0 ? 0 : safePage + 1} {t('pageOf')}{' '}
          {totalPages} {t('pages')}
        </span>
        <Button
          type="button"
          variant="secondary"
          size="icon-sm"
          onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
          disabled={safePage >= totalPages - 1}
          aria-label="Next page"
        >
          <ChevronRight className="size-4" />
        </Button>
      </div>
    </Card>
  );
}
