import MapBackgroundVideo from './MapBackgroundVideo';
import MapRegion from './MapRegion';
import MapRegionGlowOverlay from './MapRegionGlowOverlay';
import { getRegionDisplayName, listRegionsInMapOrder } from './regionVisuals';
import { lazy, Suspense, useCallback, useMemo, useState } from 'react';
import { createInitialWorldState } from '@/models/worldState';
import type { RegionState, RegionType } from '@/models/types';

const WorldMapModelView = lazy(() => import('./WorldMapModelView'));

interface WorldMapPanelProps {
  regions?: Record<RegionType, RegionState>;
}

export default function WorldMapPanel({ regions: initialRegions }: WorldMapPanelProps) {
  const [selectedRegion, setSelectedRegion] = useState<RegionType | null>(null);
  const regions = useMemo(
    () => initialRegions ?? createInitialWorldState().regions,
    [initialRegions],
  );

  const regionList = useMemo(() => listRegionsInMapOrder(regions), [regions]);
  const selectedRegionState = selectedRegion ? regions[selectedRegion] : null;

  const handleRegionSelect = useCallback((type: RegionType) => {
    setSelectedRegion((current) => (current === type ? null : type));
  }, []);

  return (
    <section className="game-map game-map--model" aria-label="2.5D 小世界地图">
      <div className="game-map__viewport">
        <MapBackgroundVideo />
        <div className="game-map__viewport-shade" aria-hidden="true" />
        <MapRegionGlowOverlay regions={regions} selectedRegion={selectedRegion} />
        <Suspense
          fallback={
            <div className="game-map__model game-map__model--fallback" role="status">
              3D 小世界模型准备中...
            </div>
          }
        >
          <WorldMapModelView regions={regions} selectedRegion={selectedRegion} />
        </Suspense>
      </div>

      <div className="game-map__region-dock" role="list">
        {regionList.map((region) => (
          <MapRegion
            key={region.type}
            region={region}
            selected={selectedRegion === region.type}
            onSelect={handleRegionSelect}
          />
        ))}
      </div>

      <p className="game-map__hint">
        {selectedRegion && selectedRegionState
          ? `已选中${getRegionDisplayName(selectedRegion)}区 · 控制率 ${selectedRegionState.controlRate}% · 模型光效已联动`
          : '点击五区状态条，模型与光效将联动高亮对应区域'}
      </p>
    </section>
  );
}
