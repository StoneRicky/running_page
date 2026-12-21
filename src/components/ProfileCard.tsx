import { ArrowUpRight, User } from 'lucide-react';
import type { Activity, SummaryData } from '@/types';
import { useLocale } from '@/hooks/useLocale';
import { formatDistance } from '@/hooks/useActivities';
import { AVATAR } from '@/config';
import { Card } from '@/components/ui/card';
import { cx } from '@/lib/utils';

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
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    }
    return d.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  return (
    <Card className={cx('flex flex-col justify-between gap-4 p-4', className)}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium text-gray-500 dark:text-gray-400">
            {locale === 'zh' ? '累计总里程' : 'Total Distance'}
          </p>
          <p className="mt-1.5 font-mono text-3xl font-semibold tracking-tight text-gray-900 tabular-nums dark:text-gray-50">
            {formatDistance(totalDistance)}
            <span className="ml-1.5 font-sans text-sm font-normal text-gray-500 dark:text-gray-400">
              km
            </span>
          </p>
          <p className="mt-1 text-xs text-gray-500 tabular-nums dark:text-gray-400">
            {countries.length} {t('countries')} &middot;{' '}
            {Object.keys(provinces).length} {t('provinces')}
          </p>
        </div>

        <div className="size-10 shrink-0 overflow-hidden rounded-full border border-gray-200 dark:border-gray-800">
          {AVATAR ? (
            <img
              src={AVATAR}
              alt="avatar"
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-gray-100 dark:bg-gray-900">
              <User className="size-5 text-gray-500 dark:text-gray-400" />
            </div>
          )}
        </div>
      </div>

      {/* 3-column summary metrics */}
      <div className="grid grid-cols-3 divide-x divide-gray-200 border-t border-gray-200 pt-3 dark:divide-gray-800 dark:border-gray-800">
        <div className="pr-3">
          <p className="text-xs text-gray-500 dark:text-gray-400">
            {locale === 'zh' ? '活动次数' : 'Activities'}
          </p>
          <p className="mt-0.5 font-mono text-base font-semibold text-gray-900 tabular-nums dark:text-gray-50">
            {totalCount.toLocaleString()}
          </p>
        </div>
        <div className="px-3">
          <p className="text-xs text-gray-500 dark:text-gray-400">
            {locale === 'zh' ? '活跃年份' : 'Years'}
          </p>
          <p className="mt-0.5 font-mono text-base font-semibold text-gray-900 tabular-nums dark:text-gray-50">
            {yearsActive}
          </p>
        </div>
        <div className="pl-3">
          <p className="text-xs text-gray-500 dark:text-gray-400">
            {locale === 'zh' ? '累计时长' : 'Duration'}
          </p>
          <p className="mt-0.5 font-mono text-base font-semibold text-gray-900 tabular-nums dark:text-gray-50">
            {formatHours(totalSeconds)}
          </p>
        </div>
      </div>

      {/* Latest Activity */}
      {latest && (
        <div className="border-t border-gray-200 pt-3 dark:border-gray-800">
          <p className="mb-1 text-xs text-gray-500 dark:text-gray-400">
            {locale === 'zh' ? '最近记录' : 'Latest Activity'}
          </p>
          {(() => {
            const latestRow = (
              <>
                <span className="min-w-0 flex-1 truncate text-gray-900 dark:text-gray-50">
                  {latest.name || (latest.type === 'Run' ? 'Run' : 'Ride')}
                </span>
                <span className="shrink-0 font-mono text-xs text-gray-500 tabular-nums dark:text-gray-400">
                  {formatDistance(latest.distance)} km &middot;{' '}
                  {formatDate(latest.start_date_local)}
                </span>
                {onSelectActivity && (
                  <ArrowUpRight className="size-3.5 shrink-0 text-gray-400" />
                )}
              </>
            );
            return onSelectActivity ? (
              <button
                type="button"
                onClick={() => onSelectActivity(latest)}
                className="-mx-2 flex w-[calc(100%+1rem)] cursor-pointer items-center gap-2 rounded-md px-2 py-1 text-left text-xs font-medium transition-colors hover:bg-gray-100 dark:hover:bg-gray-900"
              >
                {latestRow}
              </button>
            ) : (
              <p className="flex items-center gap-2 text-xs font-medium">
                {latestRow}
              </p>
            );
          })()}
        </div>
      )}
    </Card>
  );
}
