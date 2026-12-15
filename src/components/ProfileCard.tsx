import {
  Calendar,
  Clock,
  Footprints,
  Globe,
  MapPin,
  User,
  Zap,
} from 'lucide-react';
import type { Activity, SportFilter } from '@/types';
import { useLocale } from '@/hooks/useLocale';
import {
  formatDistance,
  parseMovingTime,
  extractProvince,
} from '@/hooks/useActivities';
import { AVATAR } from '@/config';
import { Card } from '@/components/ui/card';

interface ProfileCardProps {
  activities: Activity[];
  filter?: SportFilter;
}

export function ProfileCard({ activities, filter = 'all' }: ProfileCardProps) {
  const { t, locale } = useLocale();

  const filteredActivities =
    filter === 'all' ? activities : activities.filter((a) => a.type === filter);

  const totalDistance = filteredActivities.reduce((s, a) => s + a.distance, 0);
  const totalCount = filteredActivities.length;
  const totalSeconds = filteredActivities.reduce(
    (s, a) => s + parseMovingTime(a.moving_time),
    0
  );

  const allDates = activities.map((a) =>
    new Date(a.start_date_local).getFullYear()
  );
  const yearsActive =
    allDates.length > 0 ? Math.max(...allDates) - Math.min(...allDates) + 1 : 0;

  const countries = new Set<string>();
  const provinces = new Set<string>();
  for (const a of activities) {
    const loc = a.location_country;
    if (!loc || loc === 'None') continue;
    if (loc.startsWith('{')) {
      try {
        const d = JSON.parse(loc.replace(/'/g, '"').replace(/None/g, 'null'));
        if (d.country) countries.add(d.country);
      } catch {
        /* ignore */
      }
    } else if (loc.includes('泰国')) {
      countries.add('泰国');
    } else if (loc.includes('日本')) {
      countries.add('日本');
    } else {
      countries.add('中国');
    }
    const p = extractProvince(loc);
    if (p) provinces.add(p);
  }

  const formatHours = (secs: number) => `${(secs / 3600).toFixed(1)}h`;

  const latest =
    activities.length > 0
      ? [...activities].sort(
          (a, b) =>
            new Date(b.start_date_local).getTime() -
            new Date(a.start_date_local).getTime()
        )[0]
      : null;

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
    <Card className="hover:border-primary/35 hover:bg-accent/20 gap-0 p-5 transition-colors">
      {/* Avatar top-left + Distance */}
      <div className="flex items-center gap-4">
        <div className="border-border h-14 w-14 shrink-0 overflow-hidden rounded-full border-2">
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
              {countries.size} {t('countries')}
            </span>
            <span>·</span>
            <MapPin className="size-3.5" />
            <span>
              {provinces.size} {t('provinces')}
            </span>
          </p>
        </div>
      </div>

      {/* Stats row */}
      <div className="border-border mt-4 grid grid-cols-3 gap-2 border-t pt-4 text-center">
        <div>
          <p className="text-muted-foreground flex items-center justify-center gap-1 text-xs">
            <Zap className="size-3" />
            {t('activities')}
          </p>
          <p className="mt-0.5 font-mono text-lg font-bold tabular-nums">
            {totalCount.toLocaleString()}
          </p>
        </div>
        <div className="border-border border-x">
          <p className="text-muted-foreground flex items-center justify-center gap-1 text-xs">
            <Calendar className="size-3" />
            {t('years')}
          </p>
          <p className="mt-0.5 font-mono text-lg font-bold tabular-nums">
            {yearsActive}
          </p>
        </div>
        <div>
          <p className="text-muted-foreground flex items-center justify-center gap-1 text-xs">
            <Clock className="size-3" />
            {locale === 'zh' ? '时间' : 'Time'}
          </p>
          <p className="mt-0.5 font-mono text-lg font-bold tabular-nums">
            {formatHours(totalSeconds)}
          </p>
        </div>
      </div>

      {/* Latest Activity */}
      {latest && (
        <div className="border-border mt-4 border-t pt-4">
          <p className="text-muted-foreground mb-1 text-xs">
            {locale === 'zh' ? '最近活动' : 'Latest Activity'}
          </p>
          <p className="flex items-center gap-1.5 text-sm font-medium">
            <Footprints className="text-primary size-3.5 shrink-0" />
            <span className="truncate">
              {latest.name || (latest.type === 'Run' ? 'Run' : 'Ride')}
            </span>
            <span className="text-muted-foreground shrink-0 font-normal tabular-nums">
              · {formatDistance(latest.distance)} km ·{' '}
              {formatDate(latest.start_date_local)}
            </span>
          </p>
        </div>
      )}
    </Card>
  );
}
