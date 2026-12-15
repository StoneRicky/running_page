import { useState, useEffect } from 'react';
import {
  Activity as ActivityIcon,
  ChevronLeft,
  ChevronRight,
  Footprints,
} from 'lucide-react';
import type { Activity, SportFilter } from '@/types';
import { formatDuration, formatPace } from '@/hooks/useActivities';
import { useLocale } from '@/hooks/useLocale';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { cn } from '@/lib/utils';

interface ActivityLogProps {
  activities: Activity[];
  years: number[];
  year: number | null;
  setYear: (y: number | null) => void;
  selectedActivity?: Activity | null;
  onSelectActivity?: (a: Activity | null) => void;
  filter?: SportFilter;
}

const PAGE_SIZE = 16;

type DistanceFilter = 'all' | '10' | '20' | '40';

export function ActivityLog({
  activities,
  years,
  year,
  setYear,
  selectedActivity,
  onSelectActivity,
}: ActivityLogProps) {
  const { t } = useLocale();
  const [page, setPage] = useState(0);
  const [distFilter, setDistFilter] = useState<DistanceFilter>('all');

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

  const sorted = [...distFiltered].sort(
    (a, b) =>
      new Date(b.start_date_local).getTime() -
      new Date(a.start_date_local).getTime()
  );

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
  const pageData = sorted.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);

  return (
    <Card className="gap-0 p-6">
      {/* Header */}
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-lg font-bold">{t('activityLog')}</h2>
        <span className="font-mono text-sm text-muted-foreground tabular-nums">
          {t('showing')} {sorted.length === 0 ? 0 : page * PAGE_SIZE + 1}-
          {Math.min((page + 1) * PAGE_SIZE, sorted.length)} {t('of')}{' '}
          {sorted.length}
        </span>
      </div>

      {/* Year tabs */}
      <div className="mb-3 flex flex-wrap items-center gap-1.5">
        <Button
          type="button"
          variant={year === null ? 'default' : 'secondary'}
          size="sm"
          onClick={() => {
            setYear(null);
            setPage(0);
          }}
          className="h-7 rounded-full px-3 text-xs"
        >
          All
        </Button>
        {years.map((y) => (
          <Button
            key={y}
            type="button"
            variant={year === y ? 'default' : 'secondary'}
            size="sm"
            onClick={() => {
              setYear(y);
              setPage(0);
            }}
            className="h-7 rounded-full px-3 font-mono text-xs tabular-nums"
          >
            {y}
          </Button>
        ))}
      </div>

      {/* Distance filter */}
      <div className="mb-5 flex flex-wrap items-center gap-1.5">
        {(
          [
            ['all', t('all')],
            ['10', '10km+'],
            ['20', '20km+'],
            ['40', '40km+'],
          ] as [DistanceFilter, string][]
        ).map(([val, label]) => (
          <Button
            key={val}
            type="button"
            variant={distFilter === val ? 'default' : 'outline'}
            size="sm"
            onClick={() => {
              setDistFilter(val);
              setPage(0);
            }}
            className="h-7 rounded-full px-3 text-xs"
          >
            {label}
          </Button>
        ))}
      </div>

      {/* Table */}
      <Table>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead className="text-muted-foreground">{t('date')}</TableHead>
            <TableHead className="text-muted-foreground">{t('type')}</TableHead>
            <TableHead className="text-muted-foreground">{t('name')}</TableHead>
            <TableHead className="text-muted-foreground">
              {t('distance')}
            </TableHead>
            <TableHead className="text-muted-foreground">
              {t('duration')}
            </TableHead>
            <TableHead className="text-muted-foreground">{t('pace')}</TableHead>
            <TableHead className="text-muted-foreground">{t('hr')}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {pageData.map((a) => {
            const isSelected = selectedActivity?.run_id === a.run_id;
            return (
              <TableRow
                key={a.run_id}
                onClick={() => onSelectActivity?.(isSelected ? null : a)}
                className={cn(
                  'cursor-pointer',
                  isSelected &&
                    'border-l-2 border-l-primary bg-primary/10 hover:bg-primary/15'
                )}
              >
                <TableCell className="py-3 font-mono text-xs text-muted-foreground tabular-nums">
                  {a.start_date_local.slice(0, 16).replace('T', ' ')}
                </TableCell>
                <TableCell className="py-3">
                  <Badge variant="secondary" className="gap-1 font-normal">
                    {a.type === 'Run' ? (
                      <Footprints className="size-3 text-primary" />
                    ) : (
                      <ActivityIcon className="size-3 text-muted-foreground" />
                    )}
                    {a.type}
                  </Badge>
                </TableCell>
                <TableCell className="py-3 font-medium">
                  {a.name || t('run')}
                </TableCell>
                <TableCell className="py-3 font-mono font-medium tabular-nums">
                  {(a.distance / 1000).toFixed(1)}
                  <span className="ml-1 text-xs font-normal text-muted-foreground">
                    km
                  </span>
                </TableCell>
                <TableCell className="py-3 font-mono text-muted-foreground tabular-nums">
                  {formatDuration(a.moving_time)}
                </TableCell>
                <TableCell className="py-3 font-mono text-muted-foreground tabular-nums">
                  {formatPace(a.average_speed)}
                </TableCell>
                <TableCell className="py-3 font-mono text-muted-foreground tabular-nums">
                  {a.average_heartrate ? Math.round(a.average_heartrate) : '--'}
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>

      {/* Pagination */}
      <div className="mt-4 flex items-center justify-between border-t border-border pt-4">
        <Button
          type="button"
          variant="outline"
          size="icon-sm"
          onClick={() => setPage((p) => Math.max(0, p - 1))}
          disabled={page === 0}
          aria-label="Previous page"
        >
          <ChevronLeft className="size-4" />
        </Button>
        <span className="font-mono text-sm text-muted-foreground tabular-nums">
          {t('page')} {totalPages === 0 ? 0 : page + 1} {t('pageOf')}{' '}
          {totalPages} {t('pages')}
        </span>
        <Button
          type="button"
          variant="outline"
          size="icon-sm"
          onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
          disabled={page >= totalPages - 1}
          aria-label="Next page"
        >
          <ChevronRight className="size-4" />
        </Button>
      </div>
    </Card>
  );
}
