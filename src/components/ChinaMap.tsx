import { useEffect, useMemo, useState } from 'react';
import { X } from 'lucide-react';
import type { Activity, SportFilter } from '@/types';
import { useLocale } from '@/hooks/useLocale';
import { extractProvince } from '@/hooks/useActivities';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { cx } from '@/lib/utils';

interface ChinaMapProps {
  activities: Activity[];
  filter: SportFilter;
  summaryProvinces?: Record<string, number>;
  useSummary?: boolean;
  onSelectProvince?: (province: string | null) => void;
  selectedProvince?: string | null;
}

type GeoFeature = {
  type: 'Feature';
  properties: { name: string; adcode: number };
  geometry: {
    type: 'Polygon' | 'MultiPolygon';
    coordinates: number[][][][];
  };
};

const BOUNDS = { minLng: 73, maxLng: 136, minLat: 15, maxLat: 54 };

function project(
  lng: number,
  lat: number,
  w: number,
  h: number
): [number, number] {
  const x = ((lng - BOUNDS.minLng) / (BOUNDS.maxLng - BOUNDS.minLng)) * w;
  const y = h - ((lat - BOUNDS.minLat) / (BOUNDS.maxLat - BOUNDS.minLat)) * h;
  return [x, y];
}

function ringToPath(ring: number[][], w: number, h: number): string {
  return (
    ring
      .map(([lng, lat], i) => {
        const [x, y] = project(lng, lat, w, h);
        return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ') + ' Z'
  );
}

function featureToPath(feature: GeoFeature, w: number, h: number): string {
  const { type, coordinates } = feature.geometry;
  if (type === 'Polygon') {
    return (coordinates as unknown as number[][][])
      .map((r) => ringToPath(r, w, h))
      .join(' ');
  }
  return (coordinates as unknown as number[][][][])
    .flatMap((poly) => poly.map((r) => ringToPath(r, w, h)))
    .join(' ');
}

export function ChinaMap({
  activities,
  filter,
  summaryProvinces,
  useSummary = false,
  onSelectProvince,
  selectedProvince,
}: ChinaMapProps) {
  const { locale } = useLocale();
  const [hoveredProvince, setHoveredProvince] = useState<string | null>(null);
  const [features, setFeatures] = useState<GeoFeature[]>([]);

  const SVG_W = 260;
  const SVG_H = 190;

  useEffect(() => {
    import('../assets/china-provinces.json').then((mod) => {
      setFeatures((mod.default as { features: GeoFeature[] }).features);
    });
  }, []);

  const provincePaths = useMemo(
    () =>
      features.map((feature) => ({
        adcode: feature.properties.adcode,
        name: feature.properties.name,
        d: featureToPath(feature, SVG_W, SVG_H),
      })),
    [features]
  );

  const provinceCount = useMemo(() => {
    if (useSummary && summaryProvinces) {
      return new Map<string, number>(Object.entries(summaryProvinces));
    }
    const map = new Map<string, number>();
    for (const a of activities) {
      const p = extractProvince(a.location_country);
      if (p) map.set(p, (map.get(p) ?? 0) + 1);
    }
    return map;
  }, [activities, summaryProvinces, useSummary]);

  const visitedCount = provinceCount.size;
  const displayProvince = hoveredProvince ?? selectedProvince;
  const displayCount = displayProvince
    ? (provinceCount.get(displayProvince) ?? 0)
    : 0;

  function handleClick(name: string) {
    if (!onSelectProvince) return;
    const visited = (provinceCount.get(name) ?? 0) > 0;
    if (!visited) return;
    onSelectProvince(selectedProvince === name ? null : name);
  }

  return (
    <Card className="gap-0 p-5">
      {/* Header */}
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-base font-semibold">
          {locale === 'zh' ? '足迹地图' : 'Footprint Map'}
        </h2>
        <div className="text-muted-foreground flex items-center gap-2 text-xs">
          {selectedProvince ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => onSelectProvince?.(null)}
              className="text-primary hover:text-primary h-7 gap-1 px-2 text-xs"
            >
              <X className="size-3" />
              {locale === 'zh' ? '清除筛选' : 'Clear'}
            </Button>
          ) : (
            <span className="font-mono tabular-nums">
              <span className="text-primary font-bold">{visitedCount}</span> /{' '}
              {features.length || 35} {locale === 'zh' ? '省份' : 'provinces'}
            </span>
          )}
        </div>
      </div>

      {/* SVG Map */}
      <div className="relative" style={{ aspectRatio: `${SVG_W} / ${SVG_H}` }}>
        <svg
          key={filter}
          viewBox={`0 0 ${SVG_W} ${SVG_H}`}
          preserveAspectRatio="xMidYMid meet"
          width="100%"
          height="100%"
          style={{ display: 'block', position: 'absolute', inset: 0 }}
        >
          {provincePaths.map(({ adcode, name, d }) => {
            const count = provinceCount.get(name) ?? 0;
            const visited = count > 0;
            const isHovered = hoveredProvince === name;
            const isSelected = selectedProvince === name;

            let fill: string;
            if (visited) {
              if (isSelected) {
                fill = 'var(--primary)';
              } else if (isHovered) {
                fill = 'color-mix(in srgb, var(--primary) 80%, transparent)';
              } else if (selectedProvince) {
                fill = 'color-mix(in srgb, var(--primary) 25%, transparent)';
              } else {
                fill = 'color-mix(in srgb, var(--primary) 55%, transparent)';
              }
            } else {
              fill = 'var(--muted)';
            }

            return (
              <path
                key={adcode}
                d={d}
                fill={fill}
                stroke="var(--background)"
                strokeWidth="0.5"
                className={cx(
                  'transition-all duration-150',
                  visited ? 'cursor-pointer' : 'cursor-default'
                )}
                onMouseEnter={() => setHoveredProvince(name)}
                onMouseLeave={() => setHoveredProvince(null)}
                onClick={() => handleClick(name)}
              />
            );
          })}
        </svg>
      </div>

      {/* Tooltip */}
      <div className="text-muted-foreground mt-1.5 h-4 text-xs tabular-nums">
        {displayProvince && (
          <>
            <span className="text-foreground font-medium">
              {displayProvince}
            </span>
            {displayCount > 0 && (
              <span className="ml-1.5 font-mono">
                {displayCount} {locale === 'zh' ? '次' : 'activities'}
              </span>
            )}
            {selectedProvince === displayProvince && !hoveredProvince && (
              <span className="text-primary ml-1.5">
                {locale === 'zh' ? '（已筛选）' : '(filtered)'}
              </span>
            )}
          </>
        )}
      </div>
    </Card>
  );
}
