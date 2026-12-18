import * as maplibregl from 'maplibre-gl';
import maplibreWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url';

maplibregl.setWorkerUrl(maplibreWorkerUrl);

const pendingCollapseHandlers = new WeakMap<maplibregl.Map, () => void>();

export function applyChineseMapLabels(map: maplibregl.Map): void {
  const style = map.getStyle();
  if (!style?.layers) return;

  for (const layer of style.layers) {
    if (layer.type === 'symbol' && layer.layout?.['text-field']) {
      map.setLayoutProperty(layer.id, 'text-field', [
        'coalesce',
        ['get', 'name'],
      ]);
      map.setLayoutProperty(layer.id, 'text-font', ['Noto Sans Regular']);
    }
  }
}

export function collapseMapAttribution(map: maplibregl.Map): void {
  const prev = pendingCollapseHandlers.get(map);
  if (prev) {
    map.off('sourcedata', prev);
    pendingCollapseHandlers.delete(map);
  }

  const tryCollapse = (): boolean => {
    const el = map.getContainer().querySelector('.maplibregl-ctrl-attrib');
    if (!el?.classList.contains('maplibregl-compact')) return false;
    el.classList.remove('maplibregl-compact-show');
    return true;
  };

  if (tryCollapse()) return;

  const onSourceData = () => {
    if (tryCollapse()) {
      map.off('sourcedata', onSourceData);
      pendingCollapseHandlers.delete(map);
    }
  };

  pendingCollapseHandlers.set(map, onSourceData);
  map.on('sourcedata', onSourceData);
}
