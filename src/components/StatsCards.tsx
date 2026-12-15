import {
  ArrowUpRight,
  BarChart3,
  Calendar,
  Clock,
  Flame,
  Sparkles,
  TrendingDown,
  TrendingUp,
  Zap,
} from 'lucide-react';
import type { Activity, SportFilter } from '@/types';
import { formatDistance, parseMovingTime } from '@/hooks/useActivities';
import { useLocale } from '@/hooks/useLocale';
import { GOALS, DEFAULT_GOAL } from '@/config';
import { Card } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { cn } from '@/lib/utils';

interface StatsCardsProps {
  activities: Activity[];
  allActivities: Activity[];
  year: number | null;
  filter: SportFilter;
  onSelectActivity: (a: Activity) => void;
  onOpenYearTarget?: (year: number) => void;
}

function toLocalDateStr(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function getWeekNumber(d: Date): number {
  const start = new Date(d.getFullYear(), 0, 1);
  return Math.floor(
    ((d.getTime() - start.getTime()) / 86400000 + start.getDay()) / 7
  );
}

function formatHours(secs: number): string {
  const h = (secs / 3600).toFixed(1);
  return `${h}h`;
}

export function StatsCards({
  activities,
  allActivities,
  year,
  filter,
  onSelectActivity,
  onOpenYearTarget,
}: StatsCardsProps) {
  const { t, locale } = useLocale();
  const goal = GOALS[filter] ?? DEFAULT_GOAL;

  // Current year stats (for yearly goal — 年份即目标)
  const now = new Date();
  const currentYear = year ?? now.getFullYear();
  const yearlyTargetKm = currentYear;
  const yearGoalMeters = goal.unit === 'time' ? 0 : yearlyTargetKm * 1000;
  const monthGoalMeters = goal.unit === 'time' ? 0 : goal.monthly * 1000;
  const weekGoalMeters = goal.unit === 'time' ? 0 : goal.weekly * 1000;
  const yearGoalMins = goal.unit === 'time' ? goal.yearly : 0;
  const monthGoalMins = goal.unit === 'time' ? goal.monthly : 0;
  const weekGoalMins = goal.unit === 'time' ? goal.weekly : 0;

  const yearActivities = activities.filter((a) => {
    const d = new Date(a.start_date_local);
    return d.getFullYear() === currentYear;
  });
  const yearDistance = yearActivities.reduce((s, a) => s + a.distance, 0);
  const yearCount = yearActivities.length;
  const yearSeconds = yearActivities.reduce(
    (s, a) => s + parseMovingTime(a.moving_time),
    0
  );

  // Last year same period comparison
  const dayOfYear = Math.floor(
    (now.getTime() - new Date(now.getFullYear(), 0, 1).getTime()) / 86400000
  );
  const lastYearActivities = allActivities.filter((a) => {
    const d = new Date(a.start_date_local);
    if (d.getFullYear() !== currentYear - 1) return false;
    if (filter !== 'all' && a.type !== filter) return false;
    const aDayOfYear = Math.floor(
      (d.getTime() - new Date(d.getFullYear(), 0, 1).getTime()) / 86400000
    );
    return aDayOfYear <= dayOfYear;
  });
  const lastYearDistance = lastYearActivities.reduce(
    (s, a) => s + a.distance,
    0
  );
  const lastYearSeconds = lastYearActivities.reduce(
    (s, a) => s + parseMovingTime(a.moving_time),
    0
  );
  const yearDiff =
    goal.unit === 'time'
      ? yearSeconds - lastYearSeconds
      : yearDistance - lastYearDistance;

  // Current month stats
  const monthActivities = allActivities.filter((a) => {
    const d = new Date(a.start_date_local);
    if (
      d.getFullYear() !== now.getFullYear() ||
      d.getMonth() !== now.getMonth()
    )
      return false;
    if (filter !== 'all' && a.type !== filter) return false;
    return true;
  });
  const monthDistance = monthActivities.reduce((s, a) => s + a.distance, 0);
  const monthCount = monthActivities.length;
  const monthSeconds = monthActivities.reduce(
    (s, a) => s + parseMovingTime(a.moving_time),
    0
  );

  // Last month same period comparison
  const lastMonthActivities = allActivities.filter((a) => {
    const d = new Date(a.start_date_local);
    const targetMonth = now.getMonth() === 0 ? 11 : now.getMonth() - 1;
    const targetYear =
      now.getMonth() === 0 ? now.getFullYear() - 1 : now.getFullYear();
    if (d.getFullYear() !== targetYear || d.getMonth() !== targetMonth)
      return false;
    if (filter !== 'all' && a.type !== filter) return false;
    return d.getDate() <= now.getDate();
  });
  const lastMonthDistance = lastMonthActivities.reduce(
    (s, a) => s + a.distance,
    0
  );
  const lastMonthSeconds = lastMonthActivities.reduce(
    (s, a) => s + parseMovingTime(a.moving_time),
    0
  );
  const monthDiff =
    goal.unit === 'time'
      ? monthSeconds - lastMonthSeconds
      : monthDistance - lastMonthDistance;

  // Current week stats — week starts on Monday
  const dayOfWeek = now.getDay();
  const daysSinceMon = (dayOfWeek + 6) % 7;
  const weekStart = new Date(now.getTime() - daysSinceMon * 86400000);
  weekStart.setHours(0, 0, 0, 0);
  const weekActivities = allActivities.filter((a) => {
    const d = new Date(a.start_date_local);
    if (d < weekStart) return false;
    if (filter !== 'all' && a.type !== filter) return false;
    return true;
  });
  const weekDistance = weekActivities.reduce((s, a) => s + a.distance, 0);
  const weekCount = weekActivities.length;
  const weekSeconds = weekActivities.reduce(
    (s, a) => s + parseMovingTime(a.moving_time),
    0
  );

  // Last week same period comparison
  const lastWeekStart = new Date(weekStart.getTime() - 7 * 86400000);
  const lastWeekSamePoint = new Date(now.getTime() - 7 * 86400000);
  const lastWeekActivities = allActivities.filter((a) => {
    const d = new Date(a.start_date_local);
    if (d < lastWeekStart || d > lastWeekSamePoint) return false;
    if (filter !== 'all' && a.type !== filter) return false;
    return true;
  });
  const lastWeekDistance = lastWeekActivities.reduce(
    (s, a) => s + a.distance,
    0
  );
  const lastWeekSeconds = lastWeekActivities.reduce(
    (s, a) => s + parseMovingTime(a.moving_time),
    0
  );
  const weekDiff =
    goal.unit === 'time'
      ? weekSeconds - lastWeekSeconds
      : weekDistance - lastWeekDistance;

  // Streak calculation (consecutive days with activity)
  const sortedDates = [
    ...new Set(activities.map((a) => a.start_date_local.slice(0, 10))),
  ]
    .sort()
    .reverse();

  let currentStreak = 0;
  if (sortedDates.length > 0) {
    const today = toLocalDateStr(now);
    const yesterday = toLocalDateStr(new Date(now.getTime() - 86400000));
    if (sortedDates[0] === today || sortedDates[0] === yesterday) {
      let expected = sortedDates[0];
      for (const dateStr of sortedDates) {
        if (dateStr === expected) {
          currentStreak++;
          const prev = new Date(expected + 'T12:00:00');
          prev.setDate(prev.getDate() - 1);
          expected = toLocalDateStr(prev);
        } else {
          break;
        }
      }
    }
  }

  const weekSet = new Set(
    activities.map((a) => {
      const d = new Date(a.start_date_local);
      return `${d.getFullYear()}-${getWeekNumber(d)}`;
    })
  );

  let currentWeekStreak = 0;
  {
    let d = new Date(now);
    const currKey = `${d.getFullYear()}-${getWeekNumber(d)}`;
    if (weekSet.has(currKey)) {
      const seen = new Set<string>();
      while (true) {
        const key = `${d.getFullYear()}-${getWeekNumber(d)}`;
        if (weekSet.has(key) && !seen.has(key)) {
          seen.add(key);
          currentWeekStreak++;
          d = new Date(d.getTime() - 7 * 86400000);
        } else {
          break;
        }
      }
    } else {
      d = new Date(now.getTime() - 7 * 86400000);
      if (weekSet.has(`${d.getFullYear()}-${getWeekNumber(d)}`)) {
        const seen = new Set<string>();
        while (true) {
          const key = `${d.getFullYear()}-${getWeekNumber(d)}`;
          if (weekSet.has(key) && !seen.has(key)) {
            seen.add(key);
            currentWeekStreak++;
            d = new Date(d.getTime() - 7 * 86400000);
          } else {
            break;
          }
        }
      }
    }
  }

  // Longest streak ever
  let longestStreak = 0;
  if (sortedDates.length > 0) {
    const ascending = [...sortedDates].reverse();
    let streak = 1;
    for (let i = 1; i < ascending.length; i++) {
      const prev = new Date(ascending[i - 1] + 'T00:00:00');
      const curr = new Date(ascending[i] + 'T00:00:00');
      const diff = (curr.getTime() - prev.getTime()) / 86400000;
      if (diff === 1) {
        streak++;
      } else {
        longestStreak = Math.max(longestStreak, streak);
        streak = 1;
      }
    }
    longestStreak = Math.max(longestStreak, streak);
  }

  // Longest week streak
  let longestWeekStreak = 0;
  if (activities.length > 0) {
    const earliest = new Date(
      Math.min(...activities.map((a) => new Date(a.start_date_local).getTime()))
    );
    const latest = new Date(
      Math.max(...activities.map((a) => new Date(a.start_date_local).getTime()))
    );
    let streak = 0;
    let d = new Date(earliest);
    while (d <= latest) {
      const key = `${d.getFullYear()}-${getWeekNumber(d)}`;
      if (weekSet.has(key)) {
        streak++;
        longestWeekStreak = Math.max(longestWeekStreak, streak);
      } else {
        streak = 0;
      }
      d = new Date(d.getTime() + 7 * 86400000);
    }
  }

  const unit = filter === 'Run' ? t('runs') : t('activities');

  const yearPercent = Math.min(
    goal.unit === 'time'
      ? (yearSeconds / (yearGoalMins * 60)) * 100
      : (yearDistance / yearGoalMeters) * 100,
    100
  );
  const monthPercent = Math.min(
    goal.unit === 'time'
      ? (monthSeconds / (monthGoalMins * 60)) * 100
      : (monthDistance / monthGoalMeters) * 100,
    100
  );
  const weekPercent = Math.min(
    goal.unit === 'time'
      ? (weekSeconds / (weekGoalMins * 60)) * 100
      : (weekDistance / weekGoalMeters) * 100,
    100
  );

  const todayIdx = (now.getDay() + 6) % 7;
  const weekLabels =
    locale === 'zh'
      ? ['一', '二', '三', '四', '五', '六', '日']
      : ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
  const weekDays = Array.from({ length: 7 }, (_, i) => {
    const date = new Date(weekStart.getTime() + i * 86400000);
    const key = toLocalDateStr(date);
    const dayActs = activities.filter(
      (a) => a.start_date_local.slice(0, 10) === key
    );
    return {
      day: date.getDate(),
      hasActivity: dayActs.length > 0,
      isToday: i === todayIdx,
      isPast: date <= now,
      acts: dayActs,
    };
  });

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-[1fr_1fr_1fr_1.6fr]">
      {/* Yearly Goal (clickable to open YearTargetModal) */}
      <Card
        className={cn(
          'hover:border-primary/40 hover:bg-accent/30 gap-0 p-5 transition-colors',
          onOpenYearTarget && 'cursor-pointer'
        )}
        onClick={() => onOpenYearTarget?.(currentYear)}
      >
        <div className="text-muted-foreground mb-2 flex items-center justify-between text-xs tracking-wider uppercase">
          <span className="flex items-center gap-1.5">
            <BarChart3 className="size-3.5" />
            {t('yearlyGoal')}
          </span>
          {onOpenYearTarget && (
            <ArrowUpRight className="text-muted-foreground/70 size-3.5" />
          )}
        </div>
        <p className="font-mono text-3xl font-bold whitespace-nowrap tabular-nums">
          {goal.unit === 'time'
            ? formatHours(yearSeconds)
            : formatDistance(yearDistance)}
          <span className="text-muted-foreground ml-1 text-base font-normal">
            /{' '}
            {goal.unit === 'time'
              ? `${Math.round(yearGoalMins / 60)}h`
              : `${yearlyTargetKm} km`}
          </span>
        </p>
        <Progress value={yearPercent} className="mt-3 h-1.5" />
        <div className="text-muted-foreground mt-3 flex items-center justify-between text-sm">
          <span className="flex items-center gap-1.5 tabular-nums">
            <Zap className="text-primary size-3.5" />
            {yearCount} {unit}
          </span>
          <span className="font-mono tabular-nums">
            {formatHours(yearSeconds)}
          </span>
        </div>
        <p
          className={cn(
            'mt-1.5 flex items-center gap-1 text-xs tabular-nums',
            yearDiff >= 0
              ? 'text-emerald-600 dark:text-emerald-400'
              : 'text-rose-500'
          )}
        >
          {yearDiff >= 0 ? (
            <TrendingUp className="size-3.5 shrink-0" />
          ) : (
            <TrendingDown className="size-3.5 shrink-0" />
          )}
          <span>
            {goal.unit === 'time'
              ? formatHours(Math.abs(yearDiff))
              : `${formatDistance(Math.abs(yearDiff))} km`}{' '}
            {t('vsLastYear')}
          </span>
        </p>
      </Card>

      {/* Monthly Goal */}
      <Card className="hover:border-primary/35 hover:bg-accent/25 gap-0 p-5 transition-colors">
        <p className="text-muted-foreground mb-2 flex items-center gap-1.5 text-xs tracking-wider uppercase">
          <Calendar className="size-3.5" />
          {t('monthlyGoal')}
        </p>
        <p className="font-mono text-3xl font-bold whitespace-nowrap tabular-nums">
          {goal.unit === 'time'
            ? formatHours(monthSeconds)
            : formatDistance(monthDistance)}
          <span className="text-muted-foreground ml-1 text-base font-normal">
            /{' '}
            {goal.unit === 'time'
              ? `${Math.round(monthGoalMins / 60)}h`
              : `${goal.monthly} km`}
          </span>
        </p>
        <Progress value={monthPercent} className="mt-3 h-1.5" />
        <div className="text-muted-foreground mt-3 flex items-center justify-between text-sm">
          <span className="flex items-center gap-1.5 tabular-nums">
            <Zap className="text-primary size-3.5" />
            {monthCount} {unit}
          </span>
          <span className="font-mono tabular-nums">
            {formatHours(monthSeconds)}
          </span>
        </div>
        <p
          className={cn(
            'mt-1.5 flex items-center gap-1 text-xs tabular-nums',
            monthDiff >= 0
              ? 'text-emerald-600 dark:text-emerald-400'
              : 'text-rose-500'
          )}
        >
          {monthDiff >= 0 ? (
            <TrendingUp className="size-3.5 shrink-0" />
          ) : (
            <TrendingDown className="size-3.5 shrink-0" />
          )}
          <span>
            {goal.unit === 'time'
              ? formatHours(Math.abs(monthDiff))
              : `${formatDistance(Math.abs(monthDiff))} km`}{' '}
            {t('vsLastMonth')}
          </span>
        </p>
      </Card>

      {/* Weekly Goal */}
      <Card className="hover:border-primary/35 hover:bg-accent/25 gap-0 p-5 transition-colors">
        <p className="text-muted-foreground mb-2 flex items-center gap-1.5 text-xs tracking-wider uppercase">
          <Clock className="size-3.5" />
          {locale === 'zh' ? '周目标' : 'WEEKLY GOAL'}
        </p>
        <p className="font-mono text-3xl font-bold whitespace-nowrap tabular-nums">
          {goal.unit === 'time'
            ? formatHours(weekSeconds)
            : formatDistance(weekDistance)}
          <span className="text-muted-foreground ml-1 text-base font-normal">
            / {goal.unit === 'time' ? `${weekGoalMins}m` : `${goal.weekly} km`}
          </span>
        </p>
        <Progress value={weekPercent} className="mt-3 h-1.5" />
        <div className="text-muted-foreground mt-3 flex items-center justify-between text-sm">
          <span className="flex items-center gap-1.5 tabular-nums">
            <Zap className="text-primary size-3.5" />
            {weekCount} {unit}
          </span>
          <span className="font-mono tabular-nums">
            {formatHours(weekSeconds)}
          </span>
        </div>
        <p
          className={cn(
            'mt-1.5 flex items-center gap-1 text-xs tabular-nums',
            weekDiff >= 0
              ? 'text-emerald-600 dark:text-emerald-400'
              : 'text-rose-500'
          )}
        >
          {weekDiff >= 0 ? (
            <TrendingUp className="size-3.5 shrink-0" />
          ) : (
            <TrendingDown className="size-3.5 shrink-0" />
          )}
          <span>
            {goal.unit === 'time'
              ? formatHours(Math.abs(weekDiff))
              : `${formatDistance(Math.abs(weekDiff))} km`}{' '}
            {locale === 'zh' ? 'vs 上周同期' : 'vs last week'}
          </span>
        </p>
      </Card>

      {/* Streak */}
      <Card className="hover:border-primary/35 hover:bg-accent/25 gap-0 p-5 transition-colors">
        <p className="text-muted-foreground mb-2 flex items-center gap-1.5 text-xs tracking-wider uppercase">
          <Flame className="size-3.5" />
          {t('streak')}
        </p>
        <div className="flex items-baseline gap-3">
          <p className="font-mono text-3xl font-bold tabular-nums">
            {currentStreak}
            <span className="text-muted-foreground ml-1 text-base font-normal">
              {t('days')}
            </span>
          </p>
        </div>

        {/* Week days visual */}
        <div className="mt-3 flex items-center gap-2">
          <div className="flex shrink-0 flex-col items-center">
            <div className="relative flex h-9 w-9 items-center justify-center">
              <Flame className="fill-primary text-primary size-8" />
              <span className="text-primary-foreground absolute bottom-[18%] text-[9px] leading-none font-bold tabular-nums">
                {currentWeekStreak}
              </span>
            </div>
            <span className="text-muted-foreground -mt-0.5 text-[11px] font-medium">
              {t('weeks')}
            </span>
          </div>
          <div className="flex flex-1 items-center gap-1.5">
            {weekDays.map((wd, i) => (
              <div
                key={i}
                className={cn(
                  'flex flex-col items-center gap-0.5',
                  wd.hasActivity && 'cursor-pointer'
                )}
                onClick={() => {
                  if (wd.acts.length > 0) onSelectActivity(wd.acts[0]);
                }}
              >
                <span className="text-muted-foreground text-[9px]">
                  {weekLabels[i]}
                </span>
                <div
                  className={cn(
                    'flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-medium tabular-nums transition-opacity',
                    wd.hasActivity
                      ? 'bg-primary text-primary-foreground hover:opacity-80'
                      : wd.isToday
                        ? 'text-foreground ring-primary ring-1'
                        : wd.isPast
                          ? 'bg-muted text-muted-foreground'
                          : 'text-muted-foreground'
                  )}
                >
                  {wd.day}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="text-muted-foreground mt-3 flex items-center gap-2 text-sm tabular-nums">
          <Sparkles className="text-primary size-3.5" />
          <span>
            {t('longest')}: {longestStreak} {t('days')} / {longestWeekStreak}{' '}
            {t('weeks')}
          </span>
        </div>
      </Card>
    </div>
  );
}
