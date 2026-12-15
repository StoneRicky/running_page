import { useEffect, useRef } from 'react';
import mapboxgl from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';
import * as polyline from '@mapbox/polyline';
import { ArrowLeft } from 'lucide-react';
import type { Activity } from '@/types';
import { MAPBOX_TOKEN } from '@/config';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

interface RouteMapProps {
  activities: Activity[];
  selectedActivity?: Activity | null;
  dark?: boolean;
  onClearSelection?: () => void;
}

export function RouteMap({
  activities,
  selectedActivity,
  dark,
  onClearSelection,
}: RouteMapProps) {
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<mapboxgl.Map | null>(null);

  const isDark = dark !== false;
  const style = isDark
    ? 'mapbox://styles/mapbox/dark-v11'
    : 'mapbox://styles/mapbox/light-v11';

  function updateRoutes() {
    if (!map.current) return;

    if (map.current.getLayer('routes')) map.current.removeLayer('routes');
    if (map.current.getSource('routes')) map.current.removeSource('routes');
    if (map.current.getLayer('selected')) map.current.removeLayer('selected');
    if (map.current.getSource('selected')) map.current.removeSource('selected');

    if (selectedActivity?.summary_polyline) {
      const coords = polyline
        .decode(selectedActivity.summary_polyline)
        .map(([lat, lng]) => [lng, lat]);

      map.current.addSource('selected', {
        type: 'geojson',
        data: {
          type: 'Feature',
          properties: {},
          geometry: { type: 'LineString', coordinates: coords },
        },
      });

      map.current.addLayer({
        id: 'selected',
        type: 'line',
        source: 'selected',
        paint: {
          'line-color': isDark ? '#60a5fa' : '#2563eb',
          'line-width': 3,
          'line-opacity': 0.9,
        },
      });

      const bounds = new mapboxgl.LngLatBounds();
      for (const c of coords) bounds.extend(c as [number, number]);
      map.current.fitBounds(bounds, { padding: 50, maxZoom: 14 });
      return;
    }

    const features = activities
      .filter((a) => a.summary_polyline)
      .map((a) => {
        const coords = polyline
          .decode(a.summary_polyline!)
          .map(([lat, lng]) => [lng, lat]);
        return {
          type: 'Feature' as const,
          properties: { type: a.type },
          geometry: {
            type: 'LineString' as const,
            coordinates: coords,
          },
        };
      });

    if (features.length === 0) return;

    map.current.addSource('routes', {
      type: 'geojson',
      data: {
        type: 'FeatureCollection',
        features,
      },
    });

    map.current.addLayer({
      id: 'routes',
      type: 'line',
      source: 'routes',
      paint: {
        'line-color': isDark ? '#3b82f6' : '#2563eb',
        'line-width': 1.5,
        'line-opacity': 0.65,
      },
    });

    const allCoords: [number, number][] = [];
    for (const f of features) {
      if (f.geometry.coordinates.length > 0) {
        allCoords.push(f.geometry.coordinates[0] as [number, number]);
      }
    }

    if (allCoords.length === 0) return;

    const trimPct = 0.1;
    const trimCount = Math.floor(allCoords.length * trimPct);

    const lngs = allCoords.map((c) => c[0]).sort((a, b) => a - b);
    const lats = allCoords.map((c) => c[1]).sort((a, b) => a - b);

    const bounds = new mapboxgl.LngLatBounds(
      [lngs[trimCount], lats[trimCount]],
      [lngs[lngs.length - 1 - trimCount], lats[lats.length - 1 - trimCount]]
    );

    map.current.fitBounds(bounds, { padding: 30, maxZoom: 13 });
  }

  useEffect(() => {
    if (!mapContainer.current) return;

    if (map.current) {
      map.current.setStyle(style);
      return;
    }

    mapboxgl.accessToken = MAPBOX_TOKEN;
    map.current = new mapboxgl.Map({
      container: mapContainer.current,
      style,
      center: [121.4, 31.2],
      zoom: 10,
    });

    map.current.addControl(new mapboxgl.NavigationControl(), 'top-right');
    map.current.addControl(new mapboxgl.FullscreenControl(), 'top-right');

    map.current.on('style.load', () => {
      updateRoutes();
    });

    return () => {
      map.current?.remove();
      map.current = null;
    };
  }, [dark]);

  useEffect(() => {
    if (map.current?.isStyleLoaded()) {
      updateRoutes();
    } else {
      map.current?.once('style.load', () => updateRoutes());
    }
  }, [activities, selectedActivity]);

  return (
    <Card className="relative h-[280px] gap-0 overflow-hidden p-0">
      {selectedActivity && (
        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={onClearSelection}
          className="absolute top-3 left-3 z-10 h-8 gap-1.5 shadow-md"
        >
          <ArrowLeft className="size-3.5" />
          Overview
        </Button>
      )}
      <div ref={mapContainer} className="h-full w-full" />
    </Card>
  );
}
