import { useEffect, useMemo, useRef } from 'react';
import * as maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import * as polyline from '@mapbox/polyline';
import { ArrowLeft, Loader2 } from 'lucide-react';
import type { Activity } from '@/types';
import { getMapStyleUrl } from '@/config';
import {
  applyChineseMapLabels,
  collapseMapAttribution,
} from '@/utils/mapStyle';
import {
  formatDuration,
  formatPace,
  useYearRoutes,
} from '@/hooks/useActivities';
import { useLocale } from '@/hooks/useLocale';
import { Button } from '@/components/ui/button';
import { cx } from '@/lib/utils';

interface RouteMapProps {
  activities: Activity[];
  availableYears: number[];
  activeYear: number;
  selectedYear?: number | null;
  selectedActivity?: Activity | null;
  dark?: boolean;
  onClearSelection?: () => void;
  className?: string;
}

const MAX_OVERVIEW_POINTS = 72;
const EMPTY_FC = {
  type: 'FeatureCollection' as const,
  features: [],
};
const overviewCoordsCache = new Map<number, [number, number][]>();
const fullCoordsCache = new Map<number, [number, number][]>();

function getFullCoords(runId: number, poly: string): [number, number][] {
  const cached = fullCoordsCache.get(runId);
  if (cached) return cached;
  const coords = polyline
    .decode(poly)
    .map(([lat, lng]): [number, number] => [lng, lat]);
  fullCoordsCache.set(runId, coords);
  return coords;
}

function getOverviewCoords(runId: number, poly: string): [number, number][] {
  const cached = overviewCoordsCache.get(runId);
  if (cached) return cached;
  const full = getFullCoords(runId, poly);
  if (full.length <= MAX_OVERVIEW_POINTS) {
    overviewCoordsCache.set(runId, full);
    return full;
  }
  const simplified: [number, number][] = [];
  const step = (full.length - 1) / (MAX_OVERVIEW_POINTS - 1);
  for (let i = 0; i < MAX_OVERVIEW_POINTS - 1; i++) {
    simplified.push(full[Math.round(i * step)]);
  }
  simplified.push(full[full.length - 1]);
  overviewCoordsCache.set(runId, simplified);
  return simplified;
}

function upsertLineLayer(
  m: maplibregl.Map,
  sourceId: string,
  layerId: string,
  data: Parameters<maplibregl.GeoJSONSource['setData']>[0],
  paint: maplibregl.LineLayerSpecification['paint']
) {
  const existing = m.getSource(sourceId) as
    maplibregl.GeoJSONSource | undefined;
  if (existing) {
    existing.setData(data);
    if (m.getLayer(layerId) && paint) {
      for (const [prop, val] of Object.entries(paint)) {
        m.setPaintProperty(layerId, prop, val);
      }
    }
    return;
  }
  m.addSource(sourceId, { type: 'geojson', data });
  m.addLayer({ id: layerId, type: 'line', source: sourceId, paint });
}

export function RouteMap({
  activities,
  availableYears,
  activeYear,
  selectedYear,
  selectedActivity,
  dark,
  onClearSelection,
  className,
}: RouteMapProps) {
  const { locale } = useLocale();
  const cardRef = useRef<HTMLDivElement>(null);
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);

  const isDark = dark !== false;
  const style = getMapStyleUrl(isDark);
  const appliedStyleRef = useRef(style);
  const styleReadyRef = useRef(false);
  const isChineseRef = useRef(locale === 'zh');

  const routeYears = useMemo(() => {
    if (selectedActivity) {
      return [new Date(selectedActivity.start_date_local).getFullYear()];
    }
    if (selectedYear === null) {
      return availableYears;
    }
    return [selectedYear ?? activeYear];
  }, [selectedActivity, selectedYear, activeYear, availableYears]);

  const { routes, loading } = useYearRoutes(routeYears);

  const updateRoutesRef = useRef<() => void>(() => {});
  useEffect(() => {
    updateRoutesRef.current = () => {
      const m = mapRef.current;
      if (!m || loading) return;

      if (selectedActivity) {
        const poly =
          selectedActivity.summary_polyline ??
          routes[String(selectedActivity.run_id)];
        if (!poly) return;

        const coords = getFullCoords(selectedActivity.run_id, poly);
        upsertLineLayer(m, 'routes', 'routes', EMPTY_FC, {
          'line-color': isDark ? '#3b82f6' : '#2563eb',
          'line-width': 1.8,
          'line-opacity': 0.68,
        });
        upsertLineLayer(
          m,
          'selected',
          'selected',
          {
            type: 'Feature',
            properties: {},
            geometry: { type: 'LineString', coordinates: coords },
          },
          {
            'line-color': isDark ? '#60a5fa' : '#2563eb',
            'line-width': 3.5,
            'line-opacity': 0.95,
          }
        );

        const bounds = new maplibregl.LngLatBounds();
        for (const c of coords) bounds.extend(c);
        m.fitBounds(bounds, { padding: 60, maxZoom: 14, duration: 350 });
        return;
      }

      upsertLineLayer(m, 'selected', 'selected', EMPTY_FC, {
        'line-color': isDark ? '#60a5fa' : '#2563eb',
        'line-width': 3.5,
        'line-opacity': 0.95,
      });

      const features = activities
        .map((a) => {
          const poly = a.summary_polyline ?? routes[String(a.run_id)];
          if (!poly) return null;
          const coords = getOverviewCoords(a.run_id, poly);
          return {
            type: 'Feature' as const,
            properties: { type: a.type },
            geometry: {
              type: 'LineString' as const,
              coordinates: coords,
            },
          };
        })
        .filter((f): f is NonNullable<typeof f> => f !== null);

      upsertLineLayer(
        m,
        'routes',
        'routes',
        {
          type: 'FeatureCollection',
          features,
        },
        {
          'line-color': isDark ? '#3b82f6' : '#2563eb',
          'line-width': 1.8,
          'line-opacity': 0.68,
        }
      );

      if (features.length === 0) return;

      const allCoords: [number, number][] = [];
      for (const f of features) {
        if (f.geometry.coordinates.length > 0) {
          allCoords.push(f.geometry.coordinates[0]);
        }
      }

      if (allCoords.length === 0) return;

      const trimPct = 0.1;
      const trimCount = Math.floor(allCoords.length * trimPct);

      const lngs = allCoords.map((c) => c[0]).sort((a, b) => a - b);
      const lats = allCoords.map((c) => c[1]).sort((a, b) => a - b);

      const bounds = new maplibregl.LngLatBounds(
        [lngs[trimCount], lats[trimCount]],
        [lngs[lngs.length - 1 - trimCount], lats[lats.length - 1 - trimCount]]
      );

      m.fitBounds(bounds, { padding: 40, maxZoom: 13, duration: 350 });
    };
  });

  useEffect(() => {
    isChineseRef.current = locale === 'zh';
  });

  useEffect(() => {
    if (!mapContainerRef.current) return;

    styleReadyRef.current = false;
    const m = new maplibregl.Map({
      container: mapContainerRef.current,
      style: appliedStyleRef.current,
      center: [121.4, 31.2],
      zoom: 10,
      attributionControl: { compact: true },
    });
    mapRef.current = m;

    m.addControl(new maplibregl.NavigationControl(), 'top-right');
    m.addControl(
      new maplibregl.FullscreenControl({
        container: cardRef.current ?? undefined,
      }),
      'top-right'
    );

    m.on('style.load', () => {
      if (isChineseRef.current) {
        applyChineseMapLabels(m);
      }
      collapseMapAttribution(m);
      styleReadyRef.current = true;
      updateRoutesRef.current();
    });

    return () => {
      m.remove();
      mapRef.current = null;
      styleReadyRef.current = false;
    };
  }, []);

  useEffect(() => {
    if (appliedStyleRef.current === style) return;
    appliedStyleRef.current = style;
    styleReadyRef.current = false;
    mapRef.current?.setStyle(style);
  }, [style]);

  useEffect(() => {
    if (styleReadyRef.current) {
      updateRoutesRef.current();
    }
  }, [activities, selectedActivity, routes, loading]);

  return (
    <div
      ref={cardRef}
      className={cx(
        'relative h-[360px] overflow-hidden rounded-lg border border-gray-200 bg-white shadow-xs sm:h-[460px] lg:h-[560px] dark:border-gray-800 dark:bg-[#090E1A]',
        className
      )}
    >
      {selectedActivity && (
        <div className="absolute top-3 left-3 z-10 max-w-[calc(100%-4.5rem)] rounded-lg border border-gray-200 bg-white/95 px-3.5 py-2.5 shadow-md backdrop-blur-xs dark:border-gray-800 dark:bg-[#090E1A]/95">
          <div className="mb-1 flex items-center justify-between gap-3">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={onClearSelection}
              className="text-primary hover:text-primary -ml-1.5 h-6 gap-1 px-1.5 text-xs"
            >
              <ArrowLeft className="size-3.5" />
              {locale === 'zh' ? '返回总览' : 'Overview'}
            </Button>
            <span className="text-muted-foreground font-mono text-[11px] tabular-nums">
              {selectedActivity.start_date_local.slice(0, 10)}
            </span>
          </div>
          <p className="truncate text-sm font-semibold">
            {selectedActivity.name || (locale === 'zh' ? '跑步' : 'Run')}
          </p>
          <div className="text-muted-foreground mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 font-mono text-xs tabular-nums">
            <span className="text-primary font-bold">
              {(selectedActivity.distance / 1000).toFixed(2)} km
            </span>
            <span>{formatDuration(selectedActivity.moving_time)}</span>
            {selectedActivity.average_speed > 0 && (
              <span>{formatPace(selectedActivity.average_speed)}/km</span>
            )}
          </div>
        </div>
      )}

      {loading && (
        <div className="bg-background/80 text-muted-foreground pointer-events-none absolute top-3 right-12 z-10 flex items-center gap-1 rounded-md px-2 py-1 text-[11px] shadow-xs backdrop-blur-xs">
          <Loader2 className="size-3 animate-spin" />
        </div>
      )}
      <div ref={mapContainerRef} className="h-full w-full" />
    </div>
  );
}
