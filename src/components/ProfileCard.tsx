import {
  Calendar,
  Clock,
  Footprints,
  Globe,
  MapPin,
  User,
  Zap,
} from 'lucide-react';
import type { Activity, SummaryData } from '@/types';
import { useLocale } from '@/hooks/useLocale';
import { formatDistance } from '@/hooks/useActivities';
import { AVATAR } from '@/config';
import { Card } from '@/components/ui/card';
import { cn } from '@/lib/utils';

interface ProfileCardProps {
  summary: SummaryData;
  onSelectActivity?: (a: Activity | null) => void;
  className?: string;
}

export function ProfileCard({
  summary,
  onSelectActivity,
  className,
}: ProfileCardProps) {
  const { t, locale } = useLocale();

  const {
    totalDistance,
    totalCount,
    totalSeconds,
    yearsActive,
    countries,
    provinces,
    latestActivity: latest,
  } = summary;

  const formatHours = (secs: number) => `${(secs / 3600).toFixed(1)}h`;

  const formatDate = (dateStr: string) => {
    const d = new Date(dateStr);
    if (locale === 'zh') {
      return `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日`;
    }
    return d.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  return (
    <Card
      className={cn(
        'glass-regular-hover hover:border-primary/35 gap-0 p-4 transition-colors',
        className
      )}
    >
      {/* Avatar top-left + Distance */}
      <div className="flex items-center gap-3.5">
        <div className="border-border h-12 w-12 shrink-0 overflow-hidden rounded-full border-2">
          {AVATAR ? (
            <img
              src={AVATAR}
              alt="avatar"
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="bg-primary/15 flex h-full w-full items-center justify-center">
              <User className="text-primary size-7" />
            </div>
          )}
        </div>
        <div className="flex-1 text-center">
          <p className="font-mono text-3xl font-bold tabular-nums">
            {formatDistance(totalDistance)}
            <span className="text-muted-foreground ml-1 text-base font-normal">
              km
            </span>
          </p>
          <p className="text-muted-foreground mt-0.5 flex items-center justify-center gap-1.5 text-sm tabular-nums">
            <Globe className="size-3.5" />
            <span>
              {countries.length} {t('countries')}
            </span>
            <span>·</span>
            <MapPin className="size-3.5" />
            <span>
              {Object.keys(provinces).length} {t('provinces')}
            </span>
          </p>
        </div>
      </div>

      {/* Stats row */}
      <div className="border-border mt-3 grid grid-cols-3 gap-2 border-t pt-3 text-center">
        <div>
          <p className="text-muted-foreground flex items-center justify-center gap-1 text-xs">
            <Zap className="text-fitness-streak size-3" />
            {t('activities')}
          </p>
          <p className="mt-0.5 font-mono text-lg font-bold tabular-nums">
            {totalCount.toLocaleString()}
          </p>
        </div>
        <div className="border-border border-x">
          <p className="text-muted-foreground flex items-center justify-center gap-1 text-xs">
            <Calendar className="text-fitness-exercise size-3" />
            {t('years')}
          </p>
          <p className="mt-0.5 font-mono text-lg font-bold tabular-nums">
            {yearsActive}
          </p>
        </div>
        <div>
          <p className="text-muted-foreground flex items-center justify-center gap-1 text-xs">
            <Clock className="text-fitness-stand size-3" />
            {locale === 'zh' ? '时间' : 'Time'}
          </p>
          <p className="mt-0.5 font-mono text-lg font-bold tabular-nums">
            {formatHours(totalSeconds)}
          </p>
        </div>
      </div>

      {/* Latest Activity */}
      {latest && (
        <div className="border-border mt-3 border-t pt-3">
          <p className="text-muted-foreground mb-1 text-xs">
            {locale === 'zh' ? '最近活动' : 'Latest Activity'}
          </p>
          {(() => {
            const latestRow = (
              <>
                <Footprints className="text-primary size-3.5 shrink-0" />
                <span className="min-w-0 flex-1 truncate">
                  {latest.name || (latest.type === 'Run' ? 'Run' : 'Ride')}
                </span>
                <span className="text-muted-foreground shrink-0 font-normal tabular-nums">
                  · {formatDistance(latest.distance)} km ·{' '}
                  {formatDate(latest.start_date_local)}
                </span>
              </>
            );
            return onSelectActivity ? (
              <button
                type="button"
                onClick={() => onSelectActivity(latest)}
                className="hover:bg-accent active:bg-accent/80 -mx-2 flex w-[calc(100%+1rem)] cursor-pointer items-center gap-1.5 rounded-lg px-2 py-1 text-left text-sm font-medium transition-colors"
              >
                {latestRow}
              </button>
            ) : (
              <p className="flex items-center gap-1.5 text-sm font-medium">
                {latestRow}
              </p>
            );
          })()}
        </div>
      )}
    </Card>
  );
}
