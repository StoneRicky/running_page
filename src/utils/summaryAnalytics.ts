import type { Activity } from '@/types';
import { parseMovingTime } from '@/hooks/useActivities';
import {
  getMonthlyTargetKm,
  getTotalDaysInYear,
  getYearlyTargetKm,
} from '@/utils/yearTargetUtils';
import type { AvailableChartColorsKeys } from '@/components/ui/chart-utils';

export type Dimension = 'year' | 'month' | 'day';
export type ChartMetric = 'distance' | 'duration' | 'pace' | 'hr';

export interface PeriodRow {
  key: string;
  label: string;
  chartLabel: string;
  distanceMeters: number;
  distanceKm: number;
  targetKm: number;
  durationHours: number;
  avgPaceSec: number | null;
  count: number;
  totalSeconds: number;
  avgSpeed: number;
  avgHr: number | null;
  totalElevation: number;
  maxDistanceKm: number;
  activities: Activity[];
  drillYear?: number;
  drillMonth?: number;
}

export interface SummaryKpi {
  totalDistanceKm: number;
  avgPerActivePeriodKm: number;
  totalCount: number;
  activeDays: number;
  totalSeconds: number;
  avgSpeed: number;
  avgHr: number | null;
  totalElevation: number;
  maxSingleDistanceKm: number;
}

export interface PeriodComparison {
  compareLabel: string;
  distanceDiffKm: number;
  countDiff: number;
  secondsDiff: number;
  hrDiff: number | null;
}

export interface DistanceBucket {
  key: string;
  label: string;
  color: AvailableChartColorsKeys;
  count: number;
  percent: number;
}

export interface WeekdayStat {
  dayIndex: number;
  label: string;
  distanceKm: number;
  count: number;
}

export interface SummaryAnalyticsResult {
  chartRows: PeriodRow[];
  tableRows: PeriodRow[];
  maxRowDistanceKm: number;
  kpi: SummaryKpi;
  comparison: PeriodComparison | null;
  distanceBuckets: DistanceBucket[];
  weekdayStats: WeekdayStat[];
  topRuns: Activity[];
}

export type MonthlyGoalStatus = 'hit' | 'current' | 'miss' | 'future';

export interface MonthlyGoalItem {
  month: number;
  label: string;
  distanceKm: number;
  targetKm: number;
  status: MonthlyGoalStatus;
  diffKm: number;
}

export interface MonthlyGoalTrackerResult {
  items: MonthlyGoalItem[];
  hitCount: number;
  elapsedMonths: number;
  dailyTargetKm: number;
  bestMonth: MonthlyGoalItem | null;
  avgMonthlyKm: number;
}

export function formatTotalDuration(totalSeconds: number): string {
  if (totalSeconds <= 0) return '0m';
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m`;
}

export function formatPaceSeconds(paceSec: number): string {
  if (!Number.isFinite(paceSec) || paceSec <= 0) return '--';
  const total = Math.round(paceSec);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}'${String(s).padStart(2, '0')}"`;
}

export function parseLocalDateParts(startDateLocal: string) {
  const dateKey = startDateLocal.slice(0, 10);
  return {
    dateKey,
    year: Number(dateKey.slice(0, 4)),
    month: Number(dateKey.slice(5, 7)),
    day: Number(dateKey.slice(8, 10)),
  };
}

function aggregateMetrics(items: Activity[]) {
  let distanceMeters = 0;
  let totalSeconds = 0;
  let hrSum = 0;
  let hrCount = 0;
  let totalElevation = 0;
  let maxDistanceMeters = 0;

  for (const a of items) {
    distanceMeters += a.distance;
    totalSeconds += parseMovingTime(a.moving_time);
    if (a.average_heartrate && a.average_heartrate > 0) {
      hrSum += a.average_heartrate;
      hrCount += 1;
    }
    if (a.elevation_gain && a.elevation_gain > 0) {
      totalElevation += a.elevation_gain;
    }
    if (a.distance > maxDistanceMeters) {
      maxDistanceMeters = a.distance;
    }
  }

  const avgSpeed = totalSeconds > 0 ? distanceMeters / totalSeconds : 0;
  const avgPaceSec = avgSpeed > 0 ? Math.round(1000 / avgSpeed) : null;

  return {
    distanceMeters,
    totalSeconds,
    avgSpeed,
    avgPaceSec,
    avgHr: hrCount > 0 ? Math.round(hrSum / hrCount) : null,
    totalElevation: Math.round(totalElevation),
    maxDistanceMeters,
  };
}

function buildPeriodRow(params: {
  key: string;
  label: string;
  chartLabel: string;
  items: Activity[];
  targetKm: number;
  drillYear?: number;
  drillMonth?: number;
}): PeriodRow {
  const { key, label, chartLabel, items, targetKm, drillYear, drillMonth } =
    params;
  const sorted = [...items].sort((a, b) =>
    b.start_date_local.localeCompare(a.start_date_local)
  );
  const metrics = aggregateMetrics(sorted);
  const distanceKm = Number((metrics.distanceMeters / 1000).toFixed(1));

  return {
    key,
    label,
    chartLabel,
    distanceMeters: metrics.distanceMeters,
    distanceKm,
    targetKm,
    durationHours: Number((metrics.totalSeconds / 3600).toFixed(2)),
    avgPaceSec: metrics.avgPaceSec,
    count: sorted.length,
    totalSeconds: metrics.totalSeconds,
    avgSpeed: metrics.avgSpeed,
    avgHr: metrics.avgHr,
    totalElevation: metrics.totalElevation,
    maxDistanceKm: Number((metrics.maxDistanceMeters / 1000).toFixed(1)),
    activities: sorted,
    drillYear,
    drillMonth,
  };
}

function computeComparison(params: {
  activities: Activity[];
  availableYears: number[];
  dimension: Dimension;
  selectedYear: number;
  selectedMonth: number;
  currentKpi: SummaryKpi;
  isZh: boolean;
}): PeriodComparison | null {
  const {
    activities,
    availableYears,
    dimension,
    selectedYear,
    selectedMonth,
    currentKpi,
    isZh,
  } = params;

  if (dimension === 'year') return null;

  const now = new Date();
  const nowYear = now.getFullYear();
  const nowMonth = now.getMonth() + 1;
  const nowDay = now.getDate();

  let prevItems: Activity[];
  let compareLabel: string;

  if (dimension === 'month') {
    const prevYear = selectedYear - 1;
    if (!availableYears.includes(prevYear)) return null;
    const isCurrentYear = selectedYear === nowYear;
    const cutoffMonthDay = `${String(nowMonth).padStart(2, '0')}-${String(nowDay).padStart(2, '0')}`;

    prevItems = activities.filter((a) => {
      const { year, dateKey } = parseLocalDateParts(a.start_date_local);
      if (year !== prevYear) return false;
      if (isCurrentYear) return dateKey.slice(5, 10) <= cutoffMonthDay;
      return true;
    });

    compareLabel = isCurrentYear
      ? isZh
        ? 'vs 去年同期'
        : 'vs last year'
      : isZh
        ? `vs ${prevYear}年`
        : `vs ${prevYear}`;
  } else {
    const prevYear = selectedMonth === 1 ? selectedYear - 1 : selectedYear;
    const prevMonth = selectedMonth === 1 ? 12 : selectedMonth - 1;
    if (!availableYears.includes(prevYear)) return null;

    const isCurrentMonth =
      selectedYear === nowYear && selectedMonth === nowMonth;
    const daysInPrevMonth = new Date(prevYear, prevMonth, 0).getDate();
    const cutoffDay = Math.min(nowDay, daysInPrevMonth);

    prevItems = activities.filter((a) => {
      const { year, month, day } = parseLocalDateParts(a.start_date_local);
      if (year !== prevYear || month !== prevMonth) return false;
      if (isCurrentMonth) return day <= cutoffDay;
      return true;
    });

    compareLabel = isCurrentMonth
      ? isZh
        ? 'vs 上月同期'
        : 'vs last month'
      : isZh
        ? 'vs 上月'
        : 'vs prev mo';
  }

  const prev = aggregateMetrics(prevItems);
  const prevDistKm = prev.distanceMeters / 1000;

  return {
    compareLabel,
    distanceDiffKm: Number(
      (currentKpi.totalDistanceKm - prevDistKm).toFixed(1)
    ),
    countDiff: currentKpi.totalCount - prevItems.length,
    secondsDiff: currentKpi.totalSeconds - prev.totalSeconds,
    hrDiff:
      currentKpi.avgHr !== null && prev.avgHr !== null
        ? currentKpi.avgHr - prev.avgHr
        : null,
  };
}

export function computeSummaryAnalytics(params: {
  activities: Activity[];
  availableYears: number[];
  dimension: Dimension;
  selectedYear: number;
  selectedMonth: number;
  isZh: boolean;
}): SummaryAnalyticsResult {
  const {
    activities,
    availableYears,
    dimension,
    selectedYear,
    selectedMonth,
    isZh,
  } = params;

  let rows: PeriodRow[];
  let scopedActivities: Activity[] = [];

  if (dimension === 'year') {
    scopedActivities = activities;
    const byYear = new Map<number, Activity[]>();
    for (const yr of availableYears) {
      byYear.set(yr, []);
    }
    for (const a of activities) {
      const { year } = parseLocalDateParts(a.start_date_local);
      const list = byYear.get(year) ?? [];
      list.push(a);
      byYear.set(year, list);
    }
    const ascYears = Array.from(byYear.keys()).sort((a, b) => a - b);
    rows = ascYears.map((yr) =>
      buildPeriodRow({
        key: String(yr),
        label: isZh ? `${yr}年` : String(yr),
        chartLabel: String(yr),
        items: byYear.get(yr) ?? [],
        targetKm: getYearlyTargetKm(yr),
        drillYear: yr,
      })
    );
  } else if (dimension === 'month') {
    const byMonth = new Map<number, Activity[]>();
    for (let m = 1; m <= 12; m += 1) {
      byMonth.set(m, []);
    }
    for (const a of activities) {
      const { year, month } = parseLocalDateParts(a.start_date_local);
      if (year !== selectedYear) continue;
      scopedActivities.push(a);
      byMonth.get(month)?.push(a);
    }
    rows = Array.from({ length: 12 }, (_, idx) => {
      const m = idx + 1;
      return buildPeriodRow({
        key: `${selectedYear}-${String(m).padStart(2, '0')}`,
        label: isZh
          ? `${selectedYear}年${m}月`
          : `${selectedYear}-${String(m).padStart(2, '0')}`,
        chartLabel: isZh ? `${m}月` : `M${m}`,
        items: byMonth.get(m) ?? [],
        targetKm: Number(getMonthlyTargetKm(selectedYear, m).toFixed(1)),
        drillYear: selectedYear,
        drillMonth: m,
      });
    });
  } else {
    const daysInMonth = new Date(selectedYear, selectedMonth, 0).getDate();
    const dailyTargetKm = Number(
      (
        getYearlyTargetKm(selectedYear) / getTotalDaysInYear(selectedYear)
      ).toFixed(2)
    );
    const byDay = new Map<number, Activity[]>();
    for (let d = 1; d <= daysInMonth; d += 1) {
      byDay.set(d, []);
    }
    for (const a of activities) {
      const { year, month, day } = parseLocalDateParts(a.start_date_local);
      if (year !== selectedYear || month !== selectedMonth) continue;
      scopedActivities.push(a);
      byDay.get(day)?.push(a);
    }
    rows = Array.from({ length: daysInMonth }, (_, idx) => {
      const d = idx + 1;
      const dateStr = `${selectedYear}-${String(selectedMonth).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      return buildPeriodRow({
        key: dateStr,
        label: dateStr,
        chartLabel: String(d),
        items: byDay.get(d) ?? [],
        targetKm: dailyTargetKm,
      });
    });
  }

  const activeRowsDesc = [...rows]
    .reverse()
    .filter((r) => (dimension === 'year' ? true : r.count > 0));
  const maxDist = rows.reduce((max, r) => Math.max(max, r.distanceKm), 0);

  const scopeMetrics = aggregateMetrics(scopedActivities);
  const activeDayKeys = new Set<string>();
  const bucketCounts = [0, 0, 0, 0];
  const weekdayDist = [0, 0, 0, 0, 0, 0, 0];
  const weekdayCounts = [0, 0, 0, 0, 0, 0, 0];

  for (const a of scopedActivities) {
    const { year, month, day, dateKey } = parseLocalDateParts(
      a.start_date_local
    );
    activeDayKeys.add(dateKey);

    const km = a.distance / 1000;
    if (km < 5) bucketCounts[0] += 1;
    else if (km < 10) bucketCounts[1] += 1;
    else if (km < 20) bucketCounts[2] += 1;
    else bucketCounts[3] += 1;

    const jsDay = new Date(year, month - 1, day).getDay();
    const mondayFirstIdx = (jsDay + 6) % 7;
    weekdayDist[mondayFirstIdx] += km;
    weekdayCounts[mondayFirstIdx] += 1;
  }

  const activePeriodsCount = rows.filter((r) => r.count > 0).length;
  const totalDistanceKm = scopeMetrics.distanceMeters / 1000;
  const totalRuns = scopedActivities.length;

  const kpi: SummaryKpi = {
    totalDistanceKm,
    avgPerActivePeriodKm:
      activePeriodsCount > 0 ? totalDistanceKm / activePeriodsCount : 0,
    totalCount: totalRuns,
    activeDays: activeDayKeys.size,
    totalSeconds: scopeMetrics.totalSeconds,
    avgSpeed: scopeMetrics.avgSpeed,
    avgHr: scopeMetrics.avgHr,
    totalElevation: scopeMetrics.totalElevation,
    maxSingleDistanceKm: scopeMetrics.maxDistanceMeters / 1000,
  };

  const comparison = computeComparison({
    activities,
    availableYears,
    dimension,
    selectedYear,
    selectedMonth,
    currentKpi: kpi,
    isZh,
  });

  const bucketDefs: Array<{
    key: string;
    label: string;
    color: AvailableChartColorsKeys;
  }> = [
    { key: 'lt5', label: '< 5 km', color: 'cyan' },
    { key: '5to10', label: '5–10 km', color: 'blue' },
    { key: '10to20', label: '10–20 km', color: 'emerald' },
    { key: 'gte20', label: '20 km+', color: 'amber' },
  ];

  const distanceBuckets: DistanceBucket[] = bucketDefs.map((def, idx) => ({
    ...def,
    count: bucketCounts[idx],
    percent:
      totalRuns > 0 ? Math.round((bucketCounts[idx] / totalRuns) * 100) : 0,
  }));

  const weekdayLabels = isZh
    ? ['一', '二', '三', '四', '五', '六', '日']
    : ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

  const weekdayStats: WeekdayStat[] = weekdayLabels.map((label, idx) => ({
    dayIndex: idx,
    label,
    distanceKm: Number(weekdayDist[idx].toFixed(1)),
    count: weekdayCounts[idx],
  }));

  const topRuns = [...scopedActivities]
    .sort((a, b) => b.distance - a.distance)
    .slice(0, 5);

  return {
    chartRows: rows,
    tableRows: activeRowsDesc,
    maxRowDistanceKm: maxDist,
    kpi,
    comparison,
    distanceBuckets,
    weekdayStats,
    topRuns,
  };
}

export function computeMonthlyGoalTracker(params: {
  activities: Activity[];
  year: number;
  targetDistanceKm: number;
  isZh?: boolean;
}): MonthlyGoalTrackerResult {
  const { activities, year, targetDistanceKm, isZh = true } = params;
  const totalDays = getTotalDaysInYear(year);
  const dailyTargetKm = targetDistanceKm > 0 ? targetDistanceKm / totalDays : 0;

  const now = new Date();
  const nowYear = now.getFullYear();
  const nowMonth = now.getMonth() + 1;

  const monthMeters = Array.from({ length: 12 }, () => 0);
  const yearStr = String(year);
  for (const a of activities) {
    if (!a.start_date_local || a.start_date_local.slice(0, 4) !== yearStr) {
      continue;
    }
    const m = Number(a.start_date_local.slice(5, 7));
    if (m >= 1 && m <= 12) {
      monthMeters[m - 1] += a.distance || 0;
    }
  }

  let hitCount = 0;
  let elapsedMonths = 0;
  let elapsedDistanceSum = 0;
  let bestMonth: MonthlyGoalItem | null = null;

  const items: MonthlyGoalItem[] = monthMeters.map((meters, idx) => {
    const month = idx + 1;
    const daysInMonth = new Date(year, month, 0).getDate();
    const targetKm = Number(
      ((targetDistanceKm * daysInMonth) / totalDays).toFixed(1)
    );
    const distanceKm = Number((meters / 1000).toFixed(1));
    const diffKm = Number((distanceKm - targetKm).toFixed(1));

    let status: MonthlyGoalStatus;
    if (year < nowYear) {
      elapsedMonths += 1;
      elapsedDistanceSum += distanceKm;
      status = distanceKm >= targetKm ? 'hit' : 'miss';
    } else if (year > nowYear) {
      status = 'future';
    } else if (month < nowMonth) {
      elapsedMonths += 1;
      elapsedDistanceSum += distanceKm;
      status = distanceKm >= targetKm ? 'hit' : 'miss';
    } else if (month === nowMonth) {
      elapsedMonths += 1;
      elapsedDistanceSum += distanceKm;
      status = distanceKm >= targetKm ? 'hit' : 'current';
    } else {
      status = 'future';
    }

    if (status === 'hit') hitCount += 1;

    const item: MonthlyGoalItem = {
      month,
      label: isZh ? `${month}月` : `M${month}`,
      distanceKm,
      targetKm,
      status,
      diffKm,
    };

    if (
      distanceKm > 0 &&
      (bestMonth === null || distanceKm > bestMonth.distanceKm)
    ) {
      bestMonth = item;
    }

    return item;
  });

  const avgMonthlyKm =
    elapsedMonths > 0
      ? Number((elapsedDistanceSum / elapsedMonths).toFixed(1))
      : 0;

  return {
    items,
    hitCount,
    elapsedMonths,
    dailyTargetKm: Number(dailyTargetKm.toFixed(2)),
    bestMonth,
    avgMonthlyKm,
  };
}
