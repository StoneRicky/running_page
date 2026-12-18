import { useCallback } from 'react';
import type { Activity, SportFilter, SummaryData } from '@/types';
import { SummaryPage } from '@/components/SummaryPage';
import YearTargetModal from '@/components/YearTargetModal';
import { MobileTabBar, type MobileTab } from './MobileTabBar';
import {
  MobileOverviewTab,
  MobileStatsTab,
  MobileTracksTab,
} from './MobileTabViews';

type Page = 'home' | 'summary' | 'tracks' | 'target';

interface MobileShellProps {
  page: Page;
  onNavigate: (p: Page) => void;
  activeTab: MobileTab;
  onChangeTab: (tab: MobileTab) => void;
  dark: boolean;
  summary: SummaryData;
  activities: Activity[];
  filteredActivities: Activity[];
  provinceFilteredActivities: Activity[];
  currentYearActivities: Activity[];
  years: number[];
  selectedYear: number | null;
  onSelectYear: (year: number | null) => void;
  filter: SportFilter;
  selectedActivity: Activity | null;
  selectedProvince: string | null;
  onSelectProvince: (province: string | null) => void;
  onSelectActivity: (a: Activity | null) => void;
  onClearSelection: () => void;
  onEnsureYears: (years: number[]) => void;
  onOpenYearTarget: (year: number) => void;
  yearTargetYear: number;
  onSelectActivityFromSummary: (a: Activity) => void;
}

export function MobileShell({
  page,
  onNavigate,
  activeTab,
  onChangeTab,
  dark,
  summary,
  activities,
  filteredActivities,
  provinceFilteredActivities,
  currentYearActivities,
  years,
  selectedYear,
  onSelectYear,
  filter,
  selectedActivity,
  selectedProvince,
  onSelectProvince,
  onSelectActivity,
  onClearSelection,
  onEnsureYears,
  onOpenYearTarget,
  yearTargetYear,
  onSelectActivityFromSummary,
}: MobileShellProps) {
  const handleTabChange = useCallback(
    (nextTab: MobileTab) => {
      if (nextTab === activeTab) {
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      onChangeTab(nextTab);
      window.scrollTo(0, 0);
    },
    [activeTab, onChangeTab]
  );

  const handleNavigate = useCallback(
    (nextPage: Page) => {
      onNavigate(nextPage);
      window.scrollTo(0, 0);
    },
    [onNavigate]
  );

  const handleOpenYearTarget = useCallback(
    (yr: number) => {
      onOpenYearTarget(yr);
      window.scrollTo(0, 0);
    },
    [onOpenYearTarget]
  );

  const statusBarScrim = (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 top-0 z-50 h-[env(safe-area-inset-top)] bg-gradient-to-b from-black/38 via-black/14 to-transparent dark:from-black/55 dark:via-black/20"
    />
  );

  if (page === 'summary') {
    return (
      <div className="pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]">
        {statusBarScrim}
        <SummaryPage
          activities={activities}
          availableYears={years}
          latestYear={summary.latestYear}
          onBack={() => handleNavigate('home')}
          onSelectActivity={onSelectActivityFromSummary}
          onEnsureYears={onEnsureYears}
        />
      </div>
    );
  }

  return (
    <>
      {statusBarScrim}
      <main className="mx-auto max-w-2xl px-4 pt-[calc(0.75rem+env(safe-area-inset-top))] pb-[calc(5.25rem+max(0.75rem,env(safe-area-inset-bottom)))]">
        {activeTab === 'overview' && (
          <MobileOverviewTab
            summary={summary}
            activities={activities}
            currentYearActivities={currentYearActivities}
            filter={filter}
            onSelectActivity={onSelectActivity}
            onOpenYearTarget={handleOpenYearTarget}
          />
        )}

        {activeTab === 'target' && (
          <YearTargetModal
            key={yearTargetYear}
            embedded
            activities={activities}
            availableYears={years}
            initialYear={yearTargetYear}
            onEnsureYears={onEnsureYears}
          />
        )}

        {activeTab === 'tracks' && (
          <MobileTracksTab
            activities={filteredActivities}
            provinceFilteredActivities={provinceFilteredActivities}
            summary={summary}
            years={years}
            year={selectedYear}
            filter={filter}
            dark={dark}
            selectedActivity={selectedActivity}
            selectedProvince={selectedProvince}
            onSelectYear={onSelectYear}
            onSelectActivity={onSelectActivity}
            onClearSelection={onClearSelection}
            onSelectProvince={onSelectProvince}
          />
        )}

        {activeTab === 'stats' && (
          <MobileStatsTab
            activities={activities}
            years={years}
            heatmapYear={summary.latestYear}
            filter={filter}
            onSelectActivity={onSelectActivity}
            onEnsureYears={onEnsureYears}
            onOpenSummary={() => handleNavigate('summary')}
          />
        )}
      </main>

      <MobileTabBar activeTab={activeTab} onChangeTab={handleTabChange} />
    </>
  );
}
