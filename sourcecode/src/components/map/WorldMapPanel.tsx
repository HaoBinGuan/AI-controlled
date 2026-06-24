import MapBackgroundVideo from './MapBackgroundVideo';
import MapLinks from './MapLinks';
import MapRegion from './MapRegion';
import MapRegionGlowOverlay from './MapRegionGlowOverlay';
import { getRegionDisplayName, listRegionsInMapOrder } from './regionVisuals';
import { lazy, Suspense, useCallback, useMemo, useState } from 'react';
import { createInitialWorldState } from '@/models/worldState';
import type { RegionState, RegionType } from '@/models/types';

const WorldMapModelView = lazy(() => import('./WorldMapModelView'));

interface WorldMapPanelProps {
  regions?: Record<RegionType, RegionState>;
  selectedRegion?: RegionType | null;
  onRegionSelect?: (type: RegionType | null) => void;
  majorFlash?: boolean;
}

export default function WorldMapPanel({
  regions: regionsProp,
  selectedRegion = null,
  onRegionSelect,
  majorFlash = false,
}: WorldMapPanelProps) {
  const regions = useMemo(
    () => regionsProp ?? createInitialWorldState().regions,
    [regionsProp],
  );
  const [localSelected, setLocalSelected] = useState<RegionType | null>(null);
  const isControlled = onRegionSelect !== undefined;
  const activeSelected = isControlled ? selectedRegion : localSelected;
  const regionList = useMemo(() => listRegionsInMapOrder(regions), [regions]);
  const selectedRegionState = activeSelected ? regions[activeSelected] : null;

  const handleRegionSelect = useCallback(
    (type: RegionType) => {
      const next = activeSelected === type ? null : type;
      if (isControlled && onRegionSelect) onRegionSelect(next);
      else setLocalSelected(next);
    },
    [activeSelected, isControlled, onRegionSelect],
  );

  return (
    <section
      className={`game-map game-map--model${majorFlash ? ' game-map--flash' : ''}`}
      aria-label="2.5D 小世界地图"
    >
      <div className="game-map__viewport">
        <MapBackgroundVideo />
        <div className="game-map__viewport-shade" aria-hidden="true" />
        <MapLinks regions={regions} />
        <MapRegionGlowOverlay regions={regions} selectedRegion={activeSelected} />
        <Suspense
          fallback={
            <div className="game-map__model game-map__model--fallback" role="status">
              3D 小世界模型准备中...
            </div>
          }
        >
          <WorldMapModelView regions={regions} selectedRegion={activeSelected} />
        </Suspense>
      </div>

      <div className="game-map__region-dock" role="list">
        {regionList.map((region) => (
          <MapRegion
            key={region.type}
            region={region}
            selected={activeSelected === region.type}
            onSelect={handleRegionSelect}
          />
        ))}
      </div>

      <p className="game-map__hint">
        {activeSelected && selectedRegionState
          ? `已选中${getRegionDisplayName(activeSelected)}区 · 控制率 ${selectedRegionState.controlRate}% · 模型光效已联动`
          : '点击五区状态条，模型与光效将联动高亮对应区域'}
      </p>
    </section>
  );
}
