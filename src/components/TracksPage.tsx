import { useEffect, useMemo, useRef, useState } from 'react';
import { toPng } from 'html-to-image';
import * as polyline from '@mapbox/polyline';
import * as maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Download,
  Loader2,
  X,
} from 'lucide-react';
import type { Activity } from '@/types';
import {
  formatDistance,
  parseMovingTime,
  formatPace,
  useYearRoutes,
} from '@/hooks/useActivities';
import { useLocale } from '@/hooks/useLocale';
import { getMapStyleUrl } from '@/config';
import {
  applyChineseMapLabels,
  collapseMapAttribution,
} from '@/utils/mapStyle';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { cx } from '@/lib/utils';

type SportType = 'Run';

interface TracksPageProps {
  activities: Activity[];
  availableYears: number[];
  latestYear: number;
  filter: string;
  dark?: boolean;
  onBack: () => void;
  onSelectActivity?: (a: Activity | null) => void;
  onEnsureYears?: (years: number[]) => void;
}

function renderTrackSVG(summaryPolyline: string, size = 80): string {
  try {
    const coords = polyline.decode(summaryPolyline);
    if (coords.length < 2) return '';
    const lats = coords.map((c) => c[0]);
    const lngs = coords.map((c) => c[1]);
    const minLat = Math.min(...lats),
      maxLat = Math.max(...lats);
    const minLng = Math.min(...lngs),
      maxLng = Math.max(...lngs);
    const latRange = maxLat - minLat || 0.001;
    const lngRange = maxLng - minLng || 0.001;
    const scale = Math.min((size - 8) / lngRange, (size - 8) / latRange);
    const offsetX = (size - lngRange * scale) / 2;
    const offsetY = (size - latRange * scale) / 2;
    return coords
      .map(([lat, lng]) => {
        const x = (lng - minLng) * scale + offsetX;
        const y = size - ((lat - minLat) * scale + offsetY);
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
  } catch {
    return '';
  }
}

function TrackThumb({
  activity,
  color,
  selected,
  onClick,
}: {
  activity: Activity;
  color: string;
  selected: boolean;
  onClick: () => void;
}) {
  const size = 80;
  const points = activity.summary_polyline
    ? renderTrackSVG(activity.summary_polyline, size)
    : '';
  if (!points) return null;
  return (
    <div
      className={cx(
        'group relative cursor-pointer rounded transition-all',
        selected && 'ring-primary ring-offset-background ring-2 ring-offset-1'
      )}
      onClick={onClick}
      title={`${activity.name} — ${(activity.distance / 1000).toFixed(1)} km`}
    >
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className={cx(
          'transition-opacity',
          selected ? 'opacity-100' : 'opacity-65 group-hover:opacity-100'
        )}
      >
        <polyline
          points={points}
          fill="none"
          stroke={color}
          strokeWidth={selected ? '2' : '1.5'}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
}

function TrackMap({
  activity,
  activities,
  dark,
  isChinese,
}: {
  activity: Activity | null;
  activities: Activity[];
  dark?: boolean;
  isChinese?: boolean;
}) {
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<maplibregl.Map | null>(null);
  const mapReady = useRef(false);
  const activityRef = useRef(activity);
  const activitiesRef = useRef(activities);
  const isDarkRef = useRef(dark !== false);
  const isChineseRef = useRef(Boolean(isChinese));

  const isDark = dark !== false;
  const style = getMapStyleUrl(isDark);
  const appliedStyleRef = useRef(style);

  useEffect(() => {
    activityRef.current = activity;
    activitiesRef.current = activities;
    isDarkRef.current = dark !== false;
    isChineseRef.current = Boolean(isChinese);
  });

  const updateRoutes = useRef(() => {
    const m = map.current;
    if (!m || !mapReady.current) return;
    const act = activityRef.current;
    const acts = activitiesRef.current;
    const darkMode = isDarkRef.current;

    ['selected', 'all-routes'].forEach((id) => {
      if (m.getLayer(id)) m.removeLayer(id);
      if (m.getSource(id)) m.removeSource(id);
    });

    if (act?.summary_polyline) {
      const coords = polyline
        .decode(act.summary_polyline)
        .map(([lat, lng]) => [lng, lat]);
      m.addSource('selected', {
        type: 'geojson',
        data: {
          type: 'Feature',
          properties: {},
          geometry: { type: 'LineString', coordinates: coords },
        },
      });
      m.addLayer({
        id: 'selected',
        type: 'line',
        source: 'selected',
        paint: {
          'line-color': getColor(act),
          'line-width': 3,
          'line-opacity': 0.9,
        },
      });
      const bounds = new maplibregl.LngLatBounds();
      coords.forEach((c) => bounds.extend(c as [number, number]));
      m.fitBounds(bounds, { padding: 50, maxZoom: 14 });
      return;
    }

    const features = acts
      .filter((a) => a.summary_polyline)
      .map((a) => ({
        type: 'Feature' as const,
        properties: { type: a.type },
        geometry: {
          type: 'LineString' as const,
          coordinates: polyline
            .decode(a.summary_polyline!)
            .map(([lat, lng]) => [lng, lat]),
        },
      }));
    if (!features.length) return;

    m.addSource('all-routes', {
      type: 'geojson',
      data: { type: 'FeatureCollection', features },
    });
    m.addLayer({
      id: 'all-routes',
      type: 'line',
      source: 'all-routes',
      paint: {
        'line-color': darkMode ? '#3b82f6' : '#2563eb',
        'line-width': 1.2,
        'line-opacity': 0.55,
      },
    });
    const allCoords = features.flatMap(
      (f) => f.geometry.coordinates as [number, number][]
    );
    if (!allCoords.length) return;
    const lngs = allCoords.map((c) => c[0]).sort((a, b) => a - b);
    const lats = allCoords.map((c) => c[1]).sort((a, b) => a - b);
    const t = Math.floor(lngs.length * 0.1);
    m.fitBounds(
      new maplibregl.LngLatBounds(
        [lngs[t], lats[t]],
        [lngs[lngs.length - 1 - t], lats[lats.length - 1 - t]]
      ),
      { padding: 30, maxZoom: 13 }
    );
  });

  useEffect(() => {
    if (!mapContainer.current) return;
    mapReady.current = false;
    const m = new maplibregl.Map({
      container: mapContainer.current,
      style: appliedStyleRef.current,
      center: [108, 35],
      zoom: 3,
      attributionControl: { compact: true },
    });
    map.current = m;
    m.addControl(new maplibregl.NavigationControl(), 'top-right');
    m.on('style.load', () => {
      if (isChineseRef.current) {
        applyChineseMapLabels(m);
      }
      collapseMapAttribution(m);
      mapReady.current = true;
      updateRoutes.current();
    });
    return () => {
      m.remove();
      map.current = null;
      mapReady.current = false;
    };
  }, []);

  useEffect(() => {
    if (appliedStyleRef.current === style) return;
    appliedStyleRef.current = style;
    mapReady.current = false;
    map.current?.setStyle(style);
  }, [style]);

  useEffect(() => {
    if (mapReady.current) updateRoutes.current();
  }, [activity, activities]);

  return <div ref={mapContainer} className="h-full w-full" />;
}

function getColor(a: Activity): string {
  if (a.type === 'Run') {
    const km = a.distance / 1000;
    return km >= 20 ? '#1d4ed8' : '#3b82f6';
  }
  return '#60a5fa';
}

export function TracksPage({
  activities,
  availableYears: allYears,
  latestYear,
  dark,
  onBack,
  onSelectActivity,
  onEnsureYears,
}: TracksPageProps) {
  const { locale } = useLocale();
  const [selectedYear, setSelectedYear] = useState<number | null>(latestYear);
  const [sportFilter, setSportFilter] = useState<SportType | null>(null);
  const [selectedActivity, setSelectedActivity] = useState<Activity | null>(
    null
  );
  const [sortBy, setSortBy] = useState<'date' | 'distance'>('date');

  useEffect(() => {
    if (selectedYear === null) {
      onEnsureYears?.(allYears);
    } else {
      onEnsureYears?.([selectedYear]);
    }
  }, [selectedYear, allYears, onEnsureYears]);

  const routeYears = useMemo(
    () => (selectedYear === null ? allYears : [selectedYear]),
    [selectedYear, allYears]
  );
  const { routes, loading: routesLoading } = useYearRoutes(routeYears);

  const captureRef = useRef<HTMLDivElement>(null);
  const [exporting, setExporting] = useState(false);

  const MAX_YEARS = 10;
  const [yearPage, setYearPage] = useState(0);
  const totalYearPages = Math.ceil(allYears.length / MAX_YEARS);
  const visibleYears = allYears.slice(
    yearPage * MAX_YEARS,
    yearPage * MAX_YEARS + MAX_YEARS
  );

  const hasSport = (t: SportType) => activities.some((a) => a.type === t);

  const base = activities.filter((a) => {
    if (
      selectedYear !== null &&
      new Date(a.start_date_local).getFullYear() !== selectedYear
    )
      return false;
    if (sportFilter !== null && a.type !== sportFilter) return false;
    return true;
  });

  const withPolyline = useMemo(
    () =>
      base
        .map((a) => {
          const poly = a.summary_polyline ?? routes[String(a.run_id)];
          return poly && poly.length > 20
            ? { ...a, summary_polyline: poly }
            : null;
        })
        .filter((a): a is Activity => a !== null),
    [base, routes]
  );

  const totalDist = base.reduce((s, a) => s + a.distance, 0);
  const totalTime = base.reduce(
    (s, a) => s + parseMovingTime(a.moving_time),
    0
  );
  const runs = base.filter((a) => a.type === 'Run' && a.average_speed > 0);
  const avgPace =
    runs.length > 0
      ? runs.reduce((s, a) => s + a.average_speed, 0) / runs.length
      : 0;

  type Cluster = { representative: Activity; count: number; color: string };
  const [clusteredTracks, setClusteredTracks] = useState<Cluster[]>([]);
  const [clustering, setClustering] = useState(true);

  useEffect(() => {
    setClustering(true);
    const id = setTimeout(() => {
      const acts = [...withPolyline].sort(
        (a, b) =>
          new Date(b.start_date_local).getTime() -
          new Date(a.start_date_local).getTime()
      );
      type Decoded = {
        start: [number, number];
        end: [number, number];
        distBucket: number;
      };
      const decoded: (Decoded | null)[] = acts.map((a) => {
        try {
          const coords = polyline.decode(a.summary_polyline!);
          if (coords.length < 2) return null;
          return {
            start: coords[0] as [number, number],
            end: coords[coords.length - 1] as [number, number],
            distBucket: Math.round(a.distance / 2000),
          };
        } catch {
          return null;
        }
      });
      const clusters: Cluster[] = [];
      const used = new Set<number>();
      for (let i = 0; i < acts.length; i++) {
        if (used.has(i)) continue;
        const di = decoded[i];
        if (!di) continue;
        let count = 1;
        for (let j = i + 1; j < acts.length; j++) {
          if (used.has(j)) continue;
          const dj = decoded[j];
          if (!dj || di.distBucket !== dj.distBucket) continue;
          const startClose =
            Math.abs(di.start[0] - dj.start[0]) < 0.005 &&
            Math.abs(di.start[1] - dj.start[1]) < 0.005;
          const endClose =
            Math.abs(di.end[0] - dj.end[0]) < 0.005 &&
            Math.abs(di.end[1] - dj.end[1]) < 0.005;
          if (startClose && endClose) {
            used.add(j);
            count++;
          }
        }
        used.add(i);
        clusters.push({
          representative: acts[i],
          count,
          color: getColor(acts[i]),
        });
      }
      setClusteredTracks(clusters);
      setClustering(false);
    }, 0);
    return () => clearTimeout(id);
  }, [withPolyline.length, selectedYear, sportFilter, routesLoading]);

  const handleSelectTrack = (a: Activity) => {
    setSelectedActivity((prev) => (prev?.run_id === a.run_id ? null : a));
    onSelectActivity?.(a);
  };

  const allSportTabs: { label: string; value: SportType }[] = [
    { label: locale === 'zh' ? '跑步' : 'Run', value: 'Run' },
  ];

  return (
    <div className="mx-auto max-w-[1400px] px-4 py-5 sm:px-6 sm:py-6">
      {/* Top bar: back + title */}
      <div className="mb-5 flex items-center">
        <div className="inline-flex items-center gap-2 rounded-md border border-gray-200 bg-white py-1 pr-3.5 pl-1.5 shadow-xs dark:border-gray-800 dark:bg-[#090E1A]">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onBack}
            className="text-foreground h-7 gap-1.5 rounded-md px-2.5 text-xs font-medium hover:bg-blue-50 hover:text-blue-600 dark:hover:bg-blue-950/50 dark:hover:text-blue-400"
          >
            <ArrowLeft className="size-3.5" />
            {locale === 'zh' ? '返回' : 'Back'}
          </Button>
          <span className="bg-border/80 h-4 w-px" aria-hidden="true" />
          <h1 className="text-foreground shrink-0 text-sm font-bold tracking-tight">
            {locale === 'zh' ? '轨迹墙' : 'Track Wall'}
          </h1>
        </div>
      </div>

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[340px_1fr]">
        {/* Left: stats + map */}
        <div className="flex flex-col gap-4">
          {/* Stats card */}
          <Card className="gap-0 p-4">
            <p className="text-muted-foreground mb-3 font-mono text-[10px] tracking-wider uppercase tabular-nums">
              {selectedYear ?? (locale === 'zh' ? '全部' : 'Total')}
            </p>
            <div className="space-y-3">
              <div>
                <p className="text-muted-foreground text-[10px] tracking-wider uppercase">
                  {locale === 'zh' ? '活动' : 'Activities'}
                </p>
                <p className="text-primary font-mono text-2xl font-bold tabular-nums">
                  {base.length}
                </p>
              </div>
              <div>
                <p className="text-muted-foreground text-[10px] tracking-wider uppercase">
                  {locale === 'zh' ? '距离' : 'Distance'}
                </p>
                <p className="font-mono text-2xl font-bold tabular-nums">
                  {formatDistance(totalDist)}{' '}
                  <span className="text-muted-foreground text-sm font-normal">
                    km
                  </span>
                </p>
              </div>
              <div>
                <p className="text-muted-foreground text-[10px] tracking-wider uppercase">
                  {locale === 'zh' ? '时间' : 'Time'}
                </p>
                <p className="font-mono text-lg font-bold tabular-nums">
                  {Math.floor(totalTime / 3600)}h{' '}
                  {Math.floor((totalTime % 3600) / 60)}m
                </p>
              </div>
              {avgPace > 0 && (
                <div>
                  <p className="text-muted-foreground text-[10px] tracking-wider uppercase">
                    {locale === 'zh' ? '均配速' : 'Avg Pace'}
                  </p>
                  <p className="font-mono text-lg font-bold tabular-nums">
                    {formatPace(avgPace)}
                  </p>
                </div>
              )}
            </div>
          </Card>

          {/* Activity detail */}
          {selectedActivity && (
            <Card className="gap-0 px-4 py-3">
              <div className="mb-2 flex items-center justify-between gap-2">
                <p className="text-muted-foreground text-[10px] tracking-wider uppercase">
                  {locale === 'zh' ? '已选记录' : 'Selected'}
                </p>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  onClick={() => setSelectedActivity(null)}
                  className="text-muted-foreground hover:text-foreground size-6"
                  aria-label="Close selection"
                >
                  <X className="size-3.5" />
                </Button>
              </div>
              <p className="mb-0.5 truncate text-xs font-semibold">
                {selectedActivity.name}
              </p>
              <p className="text-muted-foreground mb-2 text-[10px] tabular-nums">
                {new Date(selectedActivity.start_date_local).toLocaleDateString(
                  locale === 'zh' ? 'zh-CN' : 'en-US',
                  { year: 'numeric', month: 'short', day: 'numeric' }
                )}{' '}
                {new Date(selectedActivity.start_date_local).toLocaleTimeString(
                  locale === 'zh' ? 'zh-CN' : 'en-US',
                  { hour: '2-digit', minute: '2-digit' }
                )}
              </p>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <p className="text-muted-foreground text-[9px] tracking-wider uppercase">
                    {locale === 'zh' ? '距离' : 'Distance'}
                  </p>
                  <p className="font-mono text-base leading-tight font-bold tabular-nums">
                    {(selectedActivity.distance / 1000).toFixed(2)}{' '}
                    <span className="text-muted-foreground text-[10px] font-normal">
                      km
                    </span>
                  </p>
                </div>
                <div>
                  <p className="text-muted-foreground text-[9px] tracking-wider uppercase">
                    {locale === 'zh' ? '时间' : 'Time'}
                  </p>
                  <p className="font-mono text-base leading-tight font-bold tabular-nums">
                    {(() => {
                      const s = parseMovingTime(selectedActivity.moving_time);
                      return `${Math.floor(s / 3600) ? Math.floor(s / 3600) + 'h ' : ''}${Math.floor((s % 3600) / 60)}m`;
                    })()}
                  </p>
                </div>
                {selectedActivity.average_speed > 0 && (
                  <div>
                    <p className="text-muted-foreground text-[9px] tracking-wider uppercase">
                      {locale === 'zh' ? '配速' : 'Pace'}
                    </p>
                    <p className="font-mono text-base leading-tight font-bold tabular-nums">
                      {formatPace(selectedActivity.average_speed)}{' '}
                      <span className="text-muted-foreground text-[10px] font-normal">
                        /km
                      </span>
                    </p>
                  </div>
                )}
                {selectedActivity.elevation_gain != null &&
                  selectedActivity.elevation_gain > 0 && (
                    <div>
                      <p className="text-muted-foreground text-[9px] tracking-wider uppercase">
                        {locale === 'zh' ? '爬升' : 'Elev'}
                      </p>
                      <p className="font-mono text-base leading-tight font-bold tabular-nums">
                        {Math.round(selectedActivity.elevation_gain)}{' '}
                        <span className="text-muted-foreground text-[10px] font-normal">
                          m
                        </span>
                      </p>
                    </div>
                  )}
                {selectedActivity.average_heartrate != null &&
                  selectedActivity.average_heartrate > 0 && (
                    <div>
                      <p className="text-muted-foreground text-[9px] tracking-wider uppercase">
                        {locale === 'zh' ? '心率' : 'HR'}
                      </p>
                      <p className="font-mono text-base leading-tight font-bold tabular-nums">
                        {Math.round(selectedActivity.average_heartrate)}{' '}
                        <span className="text-muted-foreground text-[10px] font-normal">
                          bpm
                        </span>
                      </p>
                    </div>
                  )}
              </div>
            </Card>
          )}

          {/* Map */}
          <Card className="h-[260px] gap-0 overflow-hidden p-0">
            <TrackMap
              activity={selectedActivity}
              activities={withPolyline}
              dark={dark}
              isChinese={locale === 'zh'}
            />
          </Card>
        </div>

        {/* Right: track grid */}
        <div className="min-w-0">
          <Card ref={captureRef} className="gap-0 p-4">
            {/* Year pills + sport filter */}
            <div className="border-border mb-4 flex flex-wrap items-center gap-1.5 border-b pb-3">
              {totalYearPages > 1 && (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  onClick={() => setYearPage((p) => Math.max(0, p - 1))}
                  disabled={yearPage === 0}
                  className="size-7"
                  aria-label="Previous years"
                >
                  <ChevronLeft className="size-3.5" />
                </Button>
              )}
              <Button
                type="button"
                variant={selectedYear === null ? 'primary' : 'ghost'}
                size="sm"
                onClick={() => setSelectedYear(null)}
                className="h-7 rounded-md px-3 text-xs"
              >
                {locale === 'zh' ? '全部' : 'All'}
              </Button>
              {visibleYears.map((yr) => (
                <Button
                  key={yr}
                  type="button"
                  variant={selectedYear === yr ? 'primary' : 'ghost'}
                  size="sm"
                  onClick={() =>
                    setSelectedYear(selectedYear === yr ? null : yr)
                  }
                  className="h-7 rounded-md px-3 font-mono text-xs tabular-nums"
                >
                  {yr}
                </Button>
              ))}
              {totalYearPages > 1 && (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  onClick={() =>
                    setYearPage((p) => Math.min(totalYearPages - 1, p + 1))
                  }
                  disabled={yearPage === totalYearPages - 1}
                  className="size-7"
                  aria-label="Next years"
                >
                  <ChevronRight className="size-3.5" />
                </Button>
              )}

              {/* Sport filter — right side */}
              <div className="ml-auto flex items-center gap-1.5">
                <Button
                  type="button"
                  variant={sportFilter === null ? 'primary' : 'secondary'}
                  size="sm"
                  onClick={() => setSportFilter(null)}
                  className="h-7 rounded-md px-3 text-xs"
                >
                  {locale === 'zh' ? '全部' : 'All'}
                </Button>
                {allSportTabs
                  .filter((t) => hasSport(t.value))
                  .map(({ label, value }) => (
                    <Button
                      key={value}
                      type="button"
                      variant={sportFilter === value ? 'primary' : 'secondary'}
                      size="sm"
                      onClick={() =>
                        setSportFilter(sportFilter === value ? null : value)
                      }
                      className="h-7 rounded-md px-3 text-xs"
                    >
                      {label}
                    </Button>
                  ))}
                <span className="bg-border mx-1 h-3.5 w-px" />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  data-export-hidden
                  onClick={async () => {
                    if (!captureRef.current || exporting) return;
                    setExporting(true);
                    try {
                      const el = captureRef.current;
                      const prevOverflow = el.style.overflow;
                      el.style.overflow = 'visible';
                      await new Promise((resolve) =>
                        requestAnimationFrame(resolve)
                      );
                      const solidBg =
                        document.documentElement.classList.contains('dark')
                          ? '#16181d'
                          : '#ffffff';
                      const dataUrl = await toPng(el, {
                        backgroundColor: solidBg,
                        pixelRatio: 2,
                        filter: (node) =>
                          !(
                            node instanceof HTMLElement &&
                            node.hasAttribute('data-export-hidden')
                          ),
                        cacheBust: true,
                      });
                      el.style.overflow = prevOverflow;
                      const link = document.createElement('a');
                      const label = selectedYear ?? 'all';
                      link.download = `tracks-${label}.png`;
                      link.href = dataUrl;
                      link.click();
                    } catch (err) {
                      console.error('Export failed:', err);
                    } finally {
                      setExporting(false);
                    }
                  }}
                  disabled={exporting}
                  className="size-7"
                  title={locale === 'zh' ? '导出图片' : 'Export as image'}
                >
                  {exporting ? (
                    <Loader2 className="size-3.5 animate-spin" />
                  ) : (
                    <Download className="size-3.5" />
                  )}
                </Button>
              </div>
            </div>

            {clustering || routesLoading ? (
              <div className="flex flex-wrap gap-1">
                {Array.from({ length: 40 }).map((_, i) => (
                  <div
                    key={i}
                    className="bg-muted h-[80px] w-[80px] animate-pulse rounded"
                    style={{ animationDelay: `${i * 20}ms` }}
                  />
                ))}
              </div>
            ) : clusteredTracks.length === 0 ? (
              <p className="text-muted-foreground py-8 text-center text-sm">
                {locale === 'zh' ? '暂无轨迹数据' : 'No tracks found'}
              </p>
            ) : (
              <div className="flex flex-wrap gap-1">
                {[...clusteredTracks]
                  .sort((a, b) =>
                    sortBy === 'distance'
                      ? b.representative.distance - a.representative.distance
                      : new Date(b.representative.start_date_local).getTime() -
                        new Date(a.representative.start_date_local).getTime()
                  )
                  .map(({ representative: a, count, color }) => (
                    <div key={a.run_id} className="relative">
                      <TrackThumb
                        activity={a}
                        color={color}
                        selected={selectedActivity?.run_id === a.run_id}
                        onClick={() => handleSelectTrack(a)}
                      />
                      {count > 1 && (
                        <span className="bg-background/85 text-muted-foreground pointer-events-none absolute right-1 bottom-1 rounded px-1 py-0.5 font-mono text-[9px] leading-none font-bold tabular-nums">
                          ×{count}
                        </span>
                      )}
                    </div>
                  ))}
              </div>
            )}

            {/* Legend + sort */}
            {!clustering && !routesLoading && clusteredTracks.length > 0 && (
              <div className="border-border text-muted-foreground mt-4 flex flex-wrap items-center gap-4 border-t pt-3 text-xs">
                {(sportFilter === null || sportFilter === 'Run') && (
                  <>
                    <span className="flex items-center gap-1.5">
                      <span className="inline-block h-0.5 w-3 rounded bg-[#3b82f6]" />
                      {locale === 'zh' ? '跑步' : 'Run'}
                    </span>
                    <span className="flex items-center gap-1.5">
                      <span className="inline-block h-0.5 w-3 rounded bg-[#1d4ed8]" />
                      {locale === 'zh' ? '跑步 >20km' : 'Run >20km'}
                    </span>
                  </>
                )}
                <div className="ml-auto flex items-center gap-1 font-mono tabular-nums">
                  <span>
                    {clusteredTracks.length}{' '}
                    {locale === 'zh' ? '条路线' : 'routes'}
                  </span>
                  <span className="text-border mx-1.5">·</span>
                  <button
                    type="button"
                    onClick={() => setSortBy('date')}
                    className={cx(
                      'cursor-pointer transition-colors',
                      sortBy === 'date'
                        ? 'text-foreground font-semibold'
                        : 'hover:text-foreground'
                    )}
                  >
                    {locale === 'zh' ? '时间' : 'Date'}
                  </button>
                  <span className="text-border">/</span>
                  <button
                    type="button"
                    onClick={() => setSortBy('distance')}
                    className={cx(
                      'cursor-pointer transition-colors',
                      sortBy === 'distance'
                        ? 'text-foreground font-semibold'
                        : 'hover:text-foreground'
                    )}
                  >
                    {locale === 'zh' ? '距离' : 'Dist'}
                  </button>
                </div>
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
