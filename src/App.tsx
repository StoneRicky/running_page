import './index.css';
import {
  Suspense,
  startTransition,
  useCallback,
  useMemo,
  useRef,
  useState,
} from 'react';
import { ArrowUpRight } from 'lucide-react';
import type { Activity } from '@/types';
import { BLOG_URL, GITHUB_URL } from '@/config';
import {
  useFilteredActivities,
  extractProvince,
  getInitialData,
  loadYearsActivities,
} from '@/hooks/useActivities';
import { LocaleProvider } from '@/hooks/useLocale';
import { useIsMobile } from '@/hooks/useMobileLayout';
import { useTheme } from '@/hooks/useTheme';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { Header } from '@/components/Header';
import { MobileShell } from '@/components/mobile/MobileShell';
import type { MobileTab } from '@/components/mobile/MobileTabBar';
import { StatsCards } from '@/components/StatsCards';
import { ContributionHeatmap } from '@/components/ContributionHeatmap';
import { ActivityLog } from '@/components/ActivityLog';
import { RouteMap } from '@/components/RouteMap';
import { CalendarWidget } from '@/components/CalendarWidget';
import { ProfileCard } from '@/components/ProfileCard';
import { PersonalBest } from '@/components/PersonalBest';
import { TracksPage } from '@/components/TracksPage';
import { SummaryPage } from '@/components/SummaryPage';
import { ChinaMap } from '@/components/ChinaMap';
import YearTargetModal from '@/components/YearTargetModal';

type Page = 'home' | 'summary' | 'tracks' | 'target';

function Dashboard() {
  const { summary, initialActivitiesByYear } = getInitialData();
  const { dark, toggle } = useTheme();
  const isMobile = useIsMobile();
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
  const [mobileTab, setMobileTab] = useState<MobileTab>('overview');
  const [yearTargetYear, setYearTargetYear] = useState<number>(
    summary.latestYear
  );
  const mapSectionRef = useRef<HTMLDivElement>(null);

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
      if (nextYear === null) {
        ensureYears(years);
      } else {
        ensureYears([nextYear, nextYear - 1]);
      }
      startTransition(() => {
        setYear(nextYear);
        setSelectedActivity(null);
      });
    },
    [ensureYears, years]
  );

  const handleSelectAndFocusMap = useCallback(
    (a: Activity | null) => {
      setSelectedActivity(a);
      if (!a) return;

      if (isMobile) {
        const actYear = Number(a.start_date_local.slice(0, 4));
        ensureYears([actYear, actYear - 1]);
        if (year !== null && year !== actYear) {
          setYear(actYear);
          setSelectedProvince(null);
        }
        setPage('home');
        if (mobileTab !== 'tracks') {
          setMobileTab('tracks');
          window.scrollTo(0, 0);
        }
        return;
      }

      if (mapSectionRef.current) {
        const rect = mapSectionRef.current.getBoundingClientRect();
        const inView = rect.top >= 64 && rect.bottom <= window.innerHeight;
        if (!inView) {
          mapSectionRef.current.scrollIntoView({
            behavior: 'smooth',
            block: 'center',
          });
        }
      }
    },
    [isMobile, mobileTab, year, ensureYears]
  );

  const handleOpenYearTarget = useCallback(
    (yr: number) => {
      setYearTargetYear(yr);
      ensureYears([yr]);
      if (isMobile) {
        setPage('home');
        setMobileTab('target');
        window.scrollTo(0, 0);
        return;
      }
      setPage('target');
    },
    [ensureYears, isMobile]
  );
  const handleSelectActivityFromSummary = useCallback(
    (a: Activity) => {
      const actYear = Number(a.start_date_local.slice(0, 4));
      ensureYears([actYear, actYear - 1]);
      setYear(actYear);
      setSelectedProvince(null);
      setSelectedActivity(a);
      setPage('home');
      if (isMobile) {
        setMobileTab('tracks');
        window.scrollTo(0, 0);
      }
    },
    [ensureYears, isMobile]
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
  const bgImageUrl = `${import.meta.env.BASE_URL}images/${dark ? 'bg-dark.jpg' : 'bg-light.jpg'}`;

  return (
    <div
      className="relative isolate min-h-lvh overflow-clip"
      data-filter={filter}
    >
      {/* Sticky full-viewport background layer (paints beneath iOS 26 floating Safari toolbar) */}
      <div
        aria-hidden="true"
        className="pointer-events-none sticky top-0 z-0 h-0 overflow-visible"
      >
        <div
          className="absolute inset-x-0 -top-16 h-[calc(100lvh+12rem)] bg-cover bg-center bg-no-repeat"
          style={{
            backgroundImage: `linear-gradient(${
              dark
                ? 'rgba(0, 0, 0, 0.35), rgba(0, 0, 0, 0.35)'
                : 'rgba(255, 255, 255, 0.25), rgba(255, 255, 255, 0.25)'
            }), url('${bgImageUrl}')`,
          }}
        />
      </div>

      <div className="relative z-10">
        {isMobile ? (
          <MobileShell
            page={page}
            onNavigate={setPage}
            activeTab={mobileTab}
            onChangeTab={setMobileTab}
            dark={dark}
            summary={summary}
            activities={activities}
            filteredActivities={filtered}
            provinceFilteredActivities={provinceFiltered}
            currentYearActivities={currentYearActivities}
            years={years}
            selectedYear={year}
            onSelectYear={handleYearChange}
            filter={filter}
            selectedActivity={selectedActivity}
            selectedProvince={selectedProvince}
            onSelectProvince={setSelectedProvince}
            onSelectActivity={handleSelectAndFocusMap}
            onClearSelection={() => setSelectedActivity(null)}
            onEnsureYears={ensureYears}
            onOpenYearTarget={handleOpenYearTarget}
            yearTargetYear={yearTargetYear}
            onSelectActivityFromSummary={handleSelectActivityFromSummary}
          />
        ) : (
          <>
            <Header
              dark={dark}
              toggleTheme={toggle}
              activities={currentYearActivities}
              years={years}
              selectedYear={year}
              onSelectYear={handleYearChange}
              page={page}
              onNavigate={setPage}
              onOpenYearTarget={handleOpenYearTarget}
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
            ) : page === 'summary' ? (
              <SummaryPage
                activities={activities}
                availableYears={years}
                latestYear={summary.latestYear}
                onBack={() => setPage('home')}
                onSelectActivity={handleSelectActivityFromSummary}
                onEnsureYears={ensureYears}
              />
            ) : page === 'target' ? (
              <YearTargetModal
                key={yearTargetYear}
                activities={activities}
                availableYears={years}
                initialYear={yearTargetYear}
                onBack={() => setPage('home')}
                onEnsureYears={ensureYears}
              />
            ) : (
              <main className="mx-auto max-w-[1400px] space-y-6 px-4 py-6 sm:px-6">
                {/* Tier 1: StatsCards + ProfileCard on the same top row */}
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_380px] xl:grid-cols-[1fr_420px]">
                  <StatsCards
                    activities={filtered}
                    allActivities={activities}
                    summary={summary}
                    year={year}
                    filter={filter}
                    onSelectActivity={handleSelectAndFocusMap}
                    onOpenYearTarget={handleOpenYearTarget}
                    className="order-2 lg:order-1"
                  />
                  <ProfileCard
                    summary={summary}
                    onSelectActivity={handleSelectAndFocusMap}
                    className="order-1 lg:order-2"
                  />
                </div>

                {/* Tier 2: Balanced 2-column layout (Left: Hero Map + Heatmap + Footprint/Calendar; Right: ActivityLog + PB at bottom) */}
                <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[1fr_380px] xl:grid-cols-[1fr_420px]">
                  <div className="min-w-0 space-y-6">
                    <div ref={mapSectionRef}>
                      <RouteMap
                        activities={provinceFiltered}
                        availableYears={years}
                        activeYear={year ?? summary.latestYear}
                        selectedYear={year}
                        selectedActivity={selectedActivity}
                        dark={dark}
                        onClearSelection={() => setSelectedActivity(null)}
                      />
                    </div>
                    <ContributionHeatmap
                      activities={activities}
                      availableYears={years}
                      year={heatmapYear}
                      filter={filter}
                      onSelectActivity={handleSelectAndFocusMap}
                      onEnsureYears={ensureYears}
                    />
                    <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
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
                      <CalendarWidget
                        activities={activities}
                        onSelectActivity={handleSelectAndFocusMap}
                        onEnsureYears={ensureYears}
                      />
                    </div>
                  </div>

                  <div className="flex min-w-0 flex-col gap-6">
                    <ActivityLog
                      activities={filtered}
                      years={years}
                      year={year}
                      setYear={handleYearChange}
                      selectedActivity={selectedActivity}
                      onSelectActivity={handleSelectAndFocusMap}
                      filter={filter}
                    />
                    <PersonalBest
                      summary={summary}
                      onSelectActivity={handleSelectAndFocusMap}
                    />
                  </div>
                </div>
              </main>
            )}

            <footer className="border-border/70 bg-background/45 text-muted-foreground border-t pt-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] text-center text-sm backdrop-blur-sm">
              {(BLOG_URL || GITHUB_URL) && (
                <div className="mb-2 flex items-center justify-center gap-4">
                  {BLOG_URL && (
                    <a
                      href={BLOG_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hover:text-foreground inline-flex items-center gap-0.5 transition-colors"
                    >
                      博客
                      <ArrowUpRight className="size-3 opacity-70" />
                    </a>
                  )}
                  {GITHUB_URL && (
                    <a
                      href={GITHUB_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hover:text-foreground inline-flex items-center gap-0.5 transition-colors"
                    >
                      GitHub
                      <ArrowUpRight className="size-3 opacity-70" />
                    </a>
                  )}
                </div>
              )}
              &copy; {new Date().getFullYear()} Running Page 3.0
            </footer>
          </>
        )}
      </div>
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
