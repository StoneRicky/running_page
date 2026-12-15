import './index.css';
import { Suspense, useCallback, useMemo, useState } from 'react';
import type { Activity } from '@/types';
import {
  useFilteredActivities,
  extractProvince,
  getInitialData,
  loadYearsActivities,
} from '@/hooks/useActivities';
import { LocaleProvider } from '@/hooks/useLocale';
import { useTheme } from '@/hooks/useTheme';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { Header } from '@/components/Header';
import { StatsCards } from '@/components/StatsCards';
import { ContributionHeatmap } from '@/components/ContributionHeatmap';
import { ActivityLog } from '@/components/ActivityLog';
import { RouteMap } from '@/components/RouteMap';
import { CalendarWidget } from '@/components/CalendarWidget';
import { ProfileCard } from '@/components/ProfileCard';
import { PersonalBest } from '@/components/PersonalBest';
import { TracksPage } from '@/components/TracksPage';
import { ChinaMap } from '@/components/ChinaMap';
import YearTargetModal from '@/components/YearTargetModal';

type Page = 'home' | 'tracks';

function Dashboard() {
  const { summary, initialActivitiesByYear } = getInitialData();
  const { dark, toggle } = useTheme();
  const [filter] = useState('all' as const);
  const [activitiesByYear, setActivitiesByYear] = useState<
    Record<number, Activity[]>
  >(initialActivitiesByYear);
  const [year, setYear] = useState<number | null>(summary.latestYear);
  const [selectedActivity, setSelectedActivity] = useState<Activity | null>(
    null
  );
  const [selectedProvince, setSelectedProvince] = useState<string | null>(null);
  const [page, setPage] = useState<Page>('home');
  const [yearTargetYear, setYearTargetYear] = useState<number | null>(null);

  const years = summary.years;

  const ensureYears = useCallback(
    (targetYears: number[]) => {
      const missing = targetYears.filter(
        (yr) => years.includes(yr) && !(yr in activitiesByYear)
      );
      if (missing.length === 0) return;
      loadYearsActivities(missing)
        .then((loaded) => {
          setActivitiesByYear((prev) => ({ ...prev, ...loaded }));
        })
        .catch((err) => {
          console.error('Failed to load year activities:', err);
        });
    },
    [years, activitiesByYear]
  );

  const handleYearChange = useCallback(
    (nextYear: number | null) => {
      setYear(nextYear);
      if (nextYear === null) {
        ensureYears(years);
      } else {
        ensureYears([nextYear, nextYear - 1]);
      }
    },
    [ensureYears, years]
  );

  const activities = useMemo(
    () => Object.values(activitiesByYear).flat(),
    [activitiesByYear]
  );

  const filtered = useFilteredActivities(activities, filter, year);
  const heatmapYear = year ?? summary.latestYear;

  const provinceFiltered = useMemo(() => {
    if (!selectedProvince) return filtered;
    return filtered.filter(
      (a) => extractProvince(a.location_country) === selectedProvince
    );
  }, [filtered, selectedProvince]);

  const currentYearActivities = activitiesByYear[summary.latestYear] ?? [];

  return (
    <div className="bg-background min-h-screen" data-filter={filter}>
      <Header
        dark={dark}
        toggleTheme={toggle}
        activities={currentYearActivities}
        page={page}
        onNavigate={setPage}
        onOpenYearTarget={setYearTargetYear}
      />

      {page === 'tracks' ? (
        <TracksPage
          activities={activities}
          availableYears={years}
          latestYear={summary.latestYear}
          filter={filter}
          dark={dark}
          onSelectActivity={setSelectedActivity}
          onBack={() => setPage('home')}
          onEnsureYears={ensureYears}
        />
      ) : (
        <main className="mx-auto max-w-[1400px] px-6 py-6">
          <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[1fr_360px] xl:grid-cols-[1fr_380px]">
            {/* Left column */}
            <div className="min-w-0 space-y-6 overflow-hidden">
              <StatsCards
                activities={filtered}
                allActivities={activities}
                summary={summary}
                year={year}
                filter={filter}
                onSelectActivity={setSelectedActivity}
                onOpenYearTarget={setYearTargetYear}
              />
              <ContributionHeatmap
                activities={activities}
                availableYears={years}
                year={heatmapYear}
                filter={filter}
                onSelectActivity={setSelectedActivity}
                onEnsureYears={ensureYears}
              />
              <ActivityLog
                activities={filtered}
                years={years}
                year={year}
                setYear={handleYearChange}
                selectedActivity={selectedActivity}
                onSelectActivity={setSelectedActivity}
                filter={filter}
              />
            </div>

            {/* Right column */}
            <div className="flex min-w-0 flex-col gap-6 overflow-hidden">
              <ProfileCard summary={summary} />
              <ChinaMap
                activities={filtered}
                filter={filter}
                summaryProvinces={summary.provinces}
                useSummary={year === null}
                selectedProvince={selectedProvince}
                onSelectProvince={(p) => {
                  setSelectedProvince(p);
                  setSelectedActivity(null);
                }}
              />
              <RouteMap
                activities={provinceFiltered}
                activeYear={year ?? summary.latestYear}
                selectedActivity={selectedActivity}
                dark={dark}
                onClearSelection={() => setSelectedActivity(null)}
              />
              <PersonalBest
                summary={summary}
                onSelectActivity={setSelectedActivity}
              />
              <CalendarWidget
                activities={filtered}
                onSelectActivity={setSelectedActivity}
              />
            </div>
          </div>
        </main>
      )}

      <footer className="border-border text-muted-foreground border-t py-6 text-center text-sm">
        &copy; {new Date().getFullYear()} Running Page 3.0
      </footer>

      {yearTargetYear !== null && (
        <YearTargetModal
          activities={activities}
          availableYears={years}
          initialYear={yearTargetYear}
          onClose={() => setYearTargetYear(null)}
          onEnsureYears={ensureYears}
        />
      )}
    </div>
  );
}

export default function App() {
  return (
    <LocaleProvider>
      <ErrorBoundary>
        <Suspense
          fallback={
            <div className="bg-background flex min-h-screen items-center justify-center">
              <div className="border-primary h-8 w-8 animate-spin rounded-full border-2 border-t-transparent" />
            </div>
          }
        >
          <Dashboard />
        </Suspense>
      </ErrorBoundary>
    </LocaleProvider>
  );
}
