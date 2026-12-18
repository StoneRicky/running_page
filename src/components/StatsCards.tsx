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
import { useId, useState, type ReactNode } from 'react';
import type { Activity, SportFilter, SummaryData } from '@/types';
import { formatDistance, parseMovingTime } from '@/hooks/useActivities';
import { useLocale } from '@/hooks/useLocale';
import { GOALS, DEFAULT_GOAL } from '@/config';
import { Card } from '@/components/ui/card';
import TopProjectedStat from '@/components/TopProjectedStat';
import { cn } from '@/lib/utils';

interface StatsCardsProps {
  activities: Activity[];
  allActivities: Activity[];
  summary: SummaryData;
  year: number | null;
  filter: SportFilter;
  onSelectActivity: (a: Activity) => void;
  onOpenYearTarget?: (year: number) => void;
  className?: string;
}

function toLocalDateStr(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function formatHours(secs: number): string {
  const h = (secs / 3600).toFixed(1);
  return `${h}h`;
}

interface GoalRingProps {
  percent: number;
  colorStart: string;
  colorEnd: string;
  size?: number;
  strokeWidth?: number;
  textClassName?: string;
}

function GoalRing({
  percent,
  colorStart,
  colorEnd,
  size = 82,
  strokeWidth = 7.5,
  textClassName,
}: GoalRingProps) {
  const gradientId = useId();
  const clamped = Math.max(
    0,
    Math.min(100, Number.isFinite(percent) ? percent : 0)
  );
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - clamped / 100);

  return (
    <div
      className="relative flex items-center justify-center"
      style={{ width: size, height: size }}
    >
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="-rotate-90 overflow-visible"
      >
        <defs>
          <linearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={colorStart} />
            <stop offset="100%" stopColor={colorEnd} />
          </linearGradient>
        </defs>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={colorStart}
          strokeOpacity={0.18}
          strokeWidth={strokeWidth}
        />
        {clamped > 0 && (
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={`url(#${gradientId})`}
            strokeWidth={strokeWidth}
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            strokeLinecap="round"
            style={{
              filter: `drop-shadow(0 0 4px color-mix(in srgb, ${colorStart} 42%, transparent))`,
            }}
            className="transition-[stroke-dashoffset] duration-500 ease-out"
          />
        )}
      </svg>
      <span
        className={cn(
          'text-foreground absolute font-mono text-lg font-bold tracking-tight tabular-nums',
          textClassName
        )}
      >
        {Math.round(clamped)}%
      </span>
    </div>
  );
}

interface GoalRingCardProps {
  icon: ReactNode;
  title: string;
  percent: number;
  colorStart: string;
  colorEnd: string;
  accentClass: string;
  hoverBorderClass: string;
  currentText: string;
  targetText: string;
  countText: string;
  hoursText: string;
  diffPositive: boolean;
  diffText: string;
  onClick?: () => void;
}

function GoalRingCard({
  icon,
  title,
  percent,
  colorStart,
  colorEnd,
  accentClass,
  hoverBorderClass,
  currentText,
  targetText,
  countText,
  hoursText,
  diffPositive,
  diffText,
  onClick,
}: GoalRingCardProps) {
  return (
    <Card
      className={cn(
        'glass-regular-hover hidden flex-col justify-between gap-2 p-3.5 transition-colors md:flex',
        hoverBorderClass,
        onClick && 'cursor-pointer'
      )}
      onClick={onClick}
    >
      <div className="text-muted-foreground flex items-center justify-between text-xs tracking-wider uppercase">
        <span className="flex items-center gap-1.5">
          {icon}
          {title}
        </span>
        {onClick && (
          <ArrowUpRight className="text-muted-foreground/70 size-3.5" />
        )}
      </div>

      <div className="flex flex-1 flex-col items-center justify-center py-0.5">
        <GoalRing
          percent={percent}
          colorStart={colorStart}
          colorEnd={colorEnd}
        />
        <p className="mt-1.5 font-mono text-base font-bold whitespace-nowrap tabular-nums">
          {currentText}
          <span className="text-muted-foreground ml-1 text-xs font-normal">
            / {targetText}
          </span>
        </p>
      </div>

      <div className="border-border/50 border-t pt-2">
        <div className="text-muted-foreground flex items-center justify-between text-xs">
          <span className="flex items-center gap-1 tabular-nums">
            <Zap className={cn('size-3.5', accentClass)} />
            {countText}
          </span>
          <span className="font-mono tabular-nums">{hoursText}</span>
        </div>
        <p
          className={cn(
            'mt-1 flex items-center gap-1 text-[11px] tabular-nums',
            diffPositive
              ? 'text-emerald-600 dark:text-emerald-400'
              : 'text-rose-500'
          )}
        >
          {diffPositive ? (
            <TrendingUp className="size-3 shrink-0" />
          ) : (
            <TrendingDown className="size-3 shrink-0" />
          )}
          <span>{diffText}</span>
        </p>
      </div>
    </Card>
  );
}

export function StatsCards({
  activities,
  allActivities,
  summary,
  year,
  filter,
  onSelectActivity,
  onOpenYearTarget,
  className,
}: StatsCardsProps) {
  const { t, locale } = useLocale();
  const goal = GOALS[filter] ?? DEFAULT_GOAL;

  // Current year stats (for yearly goal — 年份即目标)
  const [now] = useState(() => new Date());
  const refDate = (() => {
    if (!summary.exportedAt) return now;
    const parsed = new Date(summary.exportedAt);
    return Number.isNaN(parsed.getTime()) ? now : parsed;
  })();
  const currentYear = year ?? refDate.getFullYear();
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

  // Last year same period comparison (aligned to refDate)
  const isComparingCurrentYear = currentYear === refDate.getFullYear();
  const lastYearCutoff = new Date(
    currentYear - 1,
    refDate.getMonth(),
    refDate.getDate(),
    refDate.getHours(),
    refDate.getMinutes(),
    refDate.getSeconds()
  );
  const lastYearActivities = allActivities.filter((a) => {
    const d = new Date(a.start_date_local);
    if (d.getFullYear() !== currentYear - 1) return false;
    if (filter !== 'all' && a.type !== filter) return false;
    return isComparingCurrentYear ? d <= lastYearCutoff : true;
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

  // Current month stats (aligned to refDate)
  const monthActivities = allActivities.filter((a) => {
    const d = new Date(a.start_date_local);
    if (
      d.getFullYear() !== refDate.getFullYear() ||
      d.getMonth() !== refDate.getMonth()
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

  // Last month same period comparison (aligned to refDate)
  const targetMonth = refDate.getMonth() === 0 ? 11 : refDate.getMonth() - 1;
  const targetMonthYear =
    refDate.getMonth() === 0
      ? refDate.getFullYear() - 1
      : refDate.getFullYear();
  const daysInTargetMonth = new Date(
    targetMonthYear,
    targetMonth + 1,
    0
  ).getDate();
  const lastMonthCutoff = new Date(
    targetMonthYear,
    targetMonth,
    Math.min(refDate.getDate(), daysInTargetMonth),
    refDate.getHours(),
    refDate.getMinutes(),
    refDate.getSeconds()
  );
  const lastMonthActivities = allActivities.filter((a) => {
    const d = new Date(a.start_date_local);
    if (d.getFullYear() !== targetMonthYear || d.getMonth() !== targetMonth)
      return false;
    if (filter !== 'all' && a.type !== filter) return false;
    return d <= lastMonthCutoff;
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

  // Current week stats — week starts on Monday (aligned to refDate)
  const dayOfWeek = refDate.getDay();
  const daysSinceMon = (dayOfWeek + 6) % 7;
  const weekStart = new Date(refDate.getTime() - daysSinceMon * 86400000);
  weekStart.setHours(0, 0, 0, 0);
  const weekActivities = allActivities.filter((a) => {
    const d = new Date(a.start_date_local);
    if (d < weekStart || d > refDate) return false;
    if (filter !== 'all' && a.type !== filter) return false;
    return true;
  });
  const weekDistance = weekActivities.reduce((s, a) => s + a.distance, 0);
  const weekCount = weekActivities.length;
  const weekSeconds = weekActivities.reduce(
    (s, a) => s + parseMovingTime(a.moving_time),
    0
  );

  // Last week same period comparison (aligned to refDate)
  const lastWeekStart = new Date(weekStart.getTime() - 7 * 86400000);
  const lastWeekSamePoint = new Date(refDate.getTime() - 7 * 86400000);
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

  // Streak values from pre-aggregated summary (accurate across all years)
  const { currentStreak, longestStreak, currentWeekStreak, longestWeekStreak } =
    summary.streaks;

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

  const todayKey = toLocalDateStr(now);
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
      dateKey: key,
      day: date.getDate(),
      hasActivity: dayActs.length > 0,
      isToday: key === todayKey,
      isPast: date <= now,
      acts: dayActs,
    };
  });

  const goalCards = [
    {
      key: 'yearly',
      icon: <BarChart3 className="text-fitness-move size-3.5" />,
      title: t('yearlyGoal'),
      percent: yearPercent,
      colorStart: 'var(--fitness-move)',
      colorEnd: 'var(--fitness-move-end)',
      accentClass: 'text-fitness-move',
      hoverBorderClass: 'hover:border-fitness-move/45',
      currentText:
        goal.unit === 'time'
          ? formatHours(yearSeconds)
          : formatDistance(yearDistance),
      targetText:
        goal.unit === 'time'
          ? `${Math.round(yearGoalMins / 60)}h`
          : `${yearlyTargetKm} km`,
      countText: `${yearCount} ${unit}`,
      hoursText: formatHours(yearSeconds),
      diffPositive: yearDiff >= 0,
      diffText: `${
        goal.unit === 'time'
          ? formatHours(Math.abs(yearDiff))
          : `${formatDistance(Math.abs(yearDiff))} km`
      } ${t('vsLastYear')}`,
      onClick: onOpenYearTarget
        ? () => onOpenYearTarget(currentYear)
        : undefined,
    },
    {
      key: 'monthly',
      icon: <Calendar className="text-fitness-exercise size-3.5" />,
      title: t('monthlyGoal'),
      percent: monthPercent,
      colorStart: 'var(--fitness-exercise)',
      colorEnd: 'var(--fitness-exercise-end)',
      accentClass: 'text-fitness-exercise',
      hoverBorderClass: 'hover:border-fitness-exercise/45',
      currentText:
        goal.unit === 'time'
          ? formatHours(monthSeconds)
          : formatDistance(monthDistance),
      targetText:
        goal.unit === 'time'
          ? `${Math.round(monthGoalMins / 60)}h`
          : `${goal.monthly} km`,
      countText: `${monthCount} ${unit}`,
      hoursText: formatHours(monthSeconds),
      diffPositive: monthDiff >= 0,
      diffText: `${
        goal.unit === 'time'
          ? formatHours(Math.abs(monthDiff))
          : `${formatDistance(Math.abs(monthDiff))} km`
      } ${t('vsLastMonth')}`,
    },
    {
      key: 'weekly',
      icon: <Clock className="text-fitness-stand size-3.5" />,
      title: locale === 'zh' ? '周目标' : 'WEEKLY GOAL',
      percent: weekPercent,
      colorStart: 'var(--fitness-stand)',
      colorEnd: 'var(--fitness-stand-end)',
      accentClass: 'text-fitness-stand',
      hoverBorderClass: 'hover:border-fitness-stand/45',
      currentText:
        goal.unit === 'time'
          ? formatHours(weekSeconds)
          : formatDistance(weekDistance),
      targetText:
        goal.unit === 'time' ? `${weekGoalMins}m` : `${goal.weekly} km`,
      countText: `${weekCount} ${unit}`,
      hoursText: formatHours(weekSeconds),
      diffPositive: weekDiff >= 0,
      diffText: `${
        goal.unit === 'time'
          ? formatHours(Math.abs(weekDiff))
          : `${formatDistance(Math.abs(weekDiff))} km`
      } ${locale === 'zh' ? 'vs 上周同期' : 'vs last week'}`,
    },
  ];

  return (
    <div
      className={cn(
        'grid h-full grid-cols-1 gap-4 md:grid-cols-[1fr_1fr_1fr_1.5fr]',
        className
      )}
    >
      {/* Mobile: combined 3-ring goals card + projected footer row */}
      <Card className="gap-0 overflow-hidden p-0 md:hidden">
        <div className="divide-border/50 grid grid-cols-3 gap-0 divide-x px-1.5 py-3.5">
          {goalCards.map((item) => (
            <div
              key={item.key}
              onClick={item.onClick}
              className={cn(
                'flex flex-col items-center justify-between gap-2 px-1.5 text-center',
                item.onClick && 'cursor-pointer'
              )}
            >
              <span className="text-muted-foreground flex items-center justify-center gap-0.5 text-[11px] font-medium whitespace-nowrap">
                {item.title}
                {item.onClick && (
                  <ArrowUpRight className="text-fitness-move/80 size-3 shrink-0" />
                )}
              </span>
              <GoalRing
                percent={item.percent}
                colorStart={item.colorStart}
                colorEnd={item.colorEnd}
                size={70}
                strokeWidth={6.5}
                textClassName="text-sm"
              />
              <div className="leading-tight">
                <p className="font-mono text-sm font-bold whitespace-nowrap tabular-nums">
                  {item.currentText}
                </p>
                <p className="text-muted-foreground mt-0.5 font-mono text-[10px] whitespace-nowrap tabular-nums">
                  / {item.targetText}
                </p>
              </div>
            </div>
          ))}
        </div>
        <TopProjectedStat
          activities={allActivities}
          onOpenModal={onOpenYearTarget}
          variant="row"
        />
      </Card>

      {/* Desktop: 3 separate goal ring cards */}
      {goalCards.map(({ key, ...cardProps }) => (
        <GoalRingCard key={key} {...cardProps} />
      ))}

      {/* Streak */}
      <Card className="glass-regular-hover hover:border-fitness-streak/40 flex flex-col justify-between gap-2 p-3.5 transition-colors">
        <p className="text-muted-foreground flex items-center gap-1.5 text-xs tracking-wider uppercase">
          <Flame className="text-fitness-streak size-3.5" />
          {t('streak')}
        </p>

        <div className="flex flex-1 flex-col justify-center gap-3">
          <div className="flex items-center justify-between gap-3">
            <p className="font-mono text-3xl leading-none font-bold tabular-nums">
              {currentStreak}
              <span className="text-muted-foreground ml-1 text-sm font-normal">
                {t('days')}
              </span>
            </p>
            <div className="bg-fitness-streak/15 text-fitness-streak flex items-center gap-1.5 rounded-lg px-2.5 py-1.5">
              <Flame className="fill-fitness-streak text-fitness-streak size-4 shrink-0" />
              <span className="font-mono text-lg leading-none font-bold tabular-nums">
                {currentWeekStreak}
              </span>
              <span className="text-xs font-medium">{t('weeks')}</span>
            </div>
          </div>

          <div className="glass-thin grid grid-cols-7 gap-1 rounded-xl border px-2 py-2">
            {weekDays.map((wd, i) => (
              <div
                key={wd.dateKey}
                className={cn(
                  'flex flex-col items-center gap-1',
                  wd.hasActivity && 'cursor-pointer'
                )}
                onClick={() => {
                  if (wd.acts.length > 0) onSelectActivity(wd.acts[0]);
                }}
              >
                <span className="text-muted-foreground text-[10px]">
                  {weekLabels[i]}
                </span>
                <div
                  className={cn(
                    'flex h-7 w-7 items-center justify-center rounded-full text-[11px] font-medium tabular-nums transition-opacity',
                    wd.hasActivity
                      ? 'bg-fitness-streak text-white hover:opacity-85'
                      : wd.isToday
                        ? 'text-foreground ring-fitness-streak ring-1.5'
                        : wd.isPast
                          ? 'bg-background/60 text-muted-foreground'
                          : 'text-muted-foreground/70'
                  )}
                >
                  {wd.day}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="border-border/50 text-muted-foreground flex items-center gap-1.5 border-t pt-2 text-xs tabular-nums">
          <Sparkles className="text-fitness-gold size-3.5 shrink-0" />
          <span>
            {t('longest')}: {longestStreak} {t('days')} / {longestWeekStreak}{' '}
            {t('weeks')}
          </span>
        </div>
      </Card>
    </div>
  );
}
