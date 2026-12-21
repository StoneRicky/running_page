import { useCallback, useRef, useState } from 'react';
import {
  ArrowUpRight,
  BarChart3,
  Calendar,
  ChevronRight,
  X,
} from 'lucide-react';
import type { Activity, SportFilter, SummaryData } from '@/types';
import { BLOG_URL, GITHUB_URL } from '@/config';
import { useLocale } from '@/hooks/useLocale';
import { ActivityLog } from '@/components/ActivityLog';
import { CalendarWidget } from '@/components/CalendarWidget';
import { ChinaMap } from '@/components/ChinaMap';
import { ContributionHeatmap } from '@/components/ContributionHeatmap';
import { PersonalBest } from '@/components/PersonalBest';
import { ProfileCard } from '@/components/ProfileCard';
import { RouteMap } from '@/components/RouteMap';
import { StatsCards } from '@/components/StatsCards';
import { Card } from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

interface MobileOverviewTabProps {
  summary: SummaryData;
  activities: Activity[];
  currentYearActivities: Activity[];
  filter: SportFilter;
  onSelectActivity: (a: Activity | null) => void;
  onOpenYearTarget: (year: number) => void;
}

export function MobileOverviewTab({
  summary,
  activities,
  currentYearActivities,
  filter,
  onSelectActivity,
  onOpenYearTarget,
}: MobileOverviewTabProps) {
  const { locale } = useLocale();

  return (
    <div className="space-y-4">
      <ProfileCard summary={summary} onSelectActivity={onSelectActivity} />

      <StatsCards
        activities={currentYearActivities}
        allActivities={activities}
        summary={summary}
        year={summary.latestYear}
        filter={filter}
        onSelectActivity={onSelectActivity}
        onOpenYearTarget={onOpenYearTarget}
      />

      <PersonalBest summary={summary} onSelectActivity={onSelectActivity} />

      {(BLOG_URL || GITHUB_URL) && (
        <div className="flex items-center justify-center gap-3 pt-1">
          {BLOG_URL && (
            <a
              href={BLOG_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-md border border-gray-200 bg-white px-3.5 py-1.5 text-xs font-medium text-gray-600 shadow-xs transition-colors hover:bg-gray-50 hover:text-gray-900 dark:border-gray-800 dark:bg-[#090E1A] dark:text-gray-400 dark:hover:bg-gray-900 dark:hover:text-gray-50"
            >
              {locale === 'zh' ? '博客' : 'Blog'}
              <ArrowUpRight className="size-3 opacity-70" />
            </a>
          )}
          {GITHUB_URL && (
            <a
              href={GITHUB_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-md border border-gray-200 bg-white px-3.5 py-1.5 text-xs font-medium text-gray-600 shadow-xs transition-colors hover:bg-gray-50 hover:text-gray-900 dark:border-gray-800 dark:bg-[#090E1A] dark:text-gray-400 dark:hover:bg-gray-900 dark:hover:text-gray-50"
            >
              GitHub
              <ArrowUpRight className="size-3 opacity-70" />
            </a>
          )}
        </div>
      )}
    </div>
  );
}

interface MobileTracksTabProps {
  activities: Activity[];
  provinceFilteredActivities: Activity[];
  summary: SummaryData;
  years: number[];
  year: number | null;
  filter: SportFilter;
  dark: boolean;
  selectedActivity: Activity | null;
  selectedProvince: string | null;
  onSelectYear: (year: number | null) => void;
  onSelectActivity: (a: Activity | null) => void;
  onClearSelection: () => void;
  onSelectProvince: (province: string | null) => void;
}

export function MobileTracksTab({
  activities,
  provinceFilteredActivities,
  summary,
  years,
  year,
  filter,
  dark,
  selectedActivity,
  selectedProvince,
  onSelectYear,
  onSelectActivity,
  onClearSelection,
  onSelectProvince,
}: MobileTracksTabProps) {
  const { locale, t } = useLocale();
  const [subTab, setSubTab] = useState<'logs' | 'footprint'>('logs');
  const mapWrapperRef = useRef<HTMLDivElement>(null);

  const handleSelectFromList = useCallback(
    (a: Activity | null) => {
      onSelectActivity(a);
      if (a && mapWrapperRef.current) {
        const rect = mapWrapperRef.current.getBoundingClientRect();
        if (rect.top < 24) {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      }
    },
    [onSelectActivity]
  );

  return (
    <div className="space-y-4">
      <div ref={mapWrapperRef}>
        <RouteMap
          activities={provinceFilteredActivities}
          availableYears={years}
          activeYear={year ?? summary.latestYear}
          selectedYear={year}
          selectedActivity={selectedActivity}
          dark={dark}
          onClearSelection={onClearSelection}
          className="h-[340px] sm:h-[420px]"
        />
      </div>

      {selectedProvince && (
        <div className="flex items-center justify-between gap-2">
          <div className="bg-primary/10 text-primary inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium">
            <span>
              {locale === 'zh'
                ? `已筛选：${selectedProvince}`
                : `Filtered: ${selectedProvince}`}
            </span>
            <button
              type="button"
              onClick={() => {
                onSelectProvince(null);
                onClearSelection();
              }}
              aria-label={locale === 'zh' ? '清除省份筛选' : 'Clear province'}
              className="hover:bg-primary/15 rounded-full p-0.5 transition-colors"
            >
              <X className="size-3" />
            </button>
          </div>
        </div>
      )}

      <Tabs
        value={subTab}
        onValueChange={(v) => setSubTab(v as 'logs' | 'footprint')}
        className="gap-3"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <TabsList variant="solid" className="h-9 p-1">
            <TabsTrigger value="logs" className="px-3 text-xs">
              {t('activityLog')}
            </TabsTrigger>
            <TabsTrigger value="footprint" className="px-3 text-xs">
              {t('footprint')}
            </TabsTrigger>
          </TabsList>

          <Select
            value={year === null ? 'all' : String(year)}
            onValueChange={(val) =>
              onSelectYear(val === 'all' ? null : Number(val))
            }
          >
            <SelectTrigger
              size="sm"
              aria-label={locale === 'zh' ? '选择年份' : 'Select year'}
              className="h-9 gap-1.5 rounded-md border-gray-200 bg-white px-2.5 font-mono text-xs font-semibold tabular-nums dark:border-gray-800 dark:bg-[#090E1A]"
            >
              <Calendar className="text-primary size-3.5" />
              <SelectValue />
            </SelectTrigger>
            <SelectContent align="end">
              <SelectItem value="all" className="text-xs font-medium">
                {locale === 'zh' ? '全部年份' : 'All Years'}
              </SelectItem>
              {years.map((yr) => (
                <SelectItem
                  key={yr}
                  value={String(yr)}
                  className="font-mono text-xs tabular-nums"
                >
                  {yr}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <TabsContent value="logs">
          <ActivityLog
            activities={activities}
            years={years}
            year={year}
            setYear={onSelectYear}
            selectedActivity={selectedActivity}
            onSelectActivity={handleSelectFromList}
            filter={filter}
          />
        </TabsContent>

        <TabsContent value="footprint">
          <ChinaMap
            activities={activities}
            filter={filter}
            summaryProvinces={summary.provinces}
            useSummary={year === null}
            selectedProvince={selectedProvince}
            onSelectProvince={(p) => {
              onSelectProvince(p);
              onClearSelection();
            }}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}

interface MobileStatsTabProps {
  activities: Activity[];
  years: number[];
  heatmapYear: number;
  filter: SportFilter;
  onSelectActivity: (a: Activity | null) => void;
  onEnsureYears: (years: number[]) => void;
  onOpenSummary: () => void;
}

export function MobileStatsTab({
  activities,
  years,
  heatmapYear,
  filter,
  onSelectActivity,
  onEnsureYears,
  onOpenSummary,
}: MobileStatsTabProps) {
  const { locale, t } = useLocale();

  return (
    <div className="space-y-4">
      <button
        type="button"
        onClick={onOpenSummary}
        className="block w-full text-left active:scale-[0.98]"
      >
        <Card className="flex flex-row items-center justify-between gap-2 px-4 py-3.5 transition-all hover:border-gray-300 hover:bg-gray-50/70 dark:hover:border-gray-700 dark:hover:bg-gray-900/60">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="bg-primary/12 text-primary inline-flex size-8 shrink-0 items-center justify-center rounded-full">
              <BarChart3 className="size-4" />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-semibold">{t('summaryReport')}</p>
              <p className="text-muted-foreground truncate text-xs">
                {locale === 'zh'
                  ? '查看年 / 月 / 日跑量报表对比'
                  : 'Yearly, monthly & daily breakdown'}
              </p>
            </div>
          </div>
          <ChevronRight className="text-muted-foreground size-4 shrink-0" />
        </Card>
      </button>

      <ContributionHeatmap
        activities={activities}
        availableYears={years}
        year={heatmapYear}
        filter={filter}
        onSelectActivity={onSelectActivity}
        onEnsureYears={onEnsureYears}
      />

      <CalendarWidget
        activities={activities}
        onSelectActivity={onSelectActivity}
        onEnsureYears={onEnsureYears}
      />
    </div>
  );
}
