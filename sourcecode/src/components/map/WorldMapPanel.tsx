import MapLinks from './MapLinks';
import MapRegion from './MapRegion';
import { listRegionsInMapOrder } from './regionVisuals';
import { lazy, Suspense } from 'react';
import { createInitialWorldState } from '@/models/worldState';
import type { RegionState, RegionType } from '@/models/types';

const WorldMapModelView = lazy(() => import('./WorldMapModelView'));

interface WorldMapPanelProps {
  regions?: Record<RegionType, RegionState>;
}

export default function WorldMapPanel({ regions }: WorldMapPanelProps) {
  const mapRegions = regions ?? createInitialWorldState().regions;
  const regionList = listRegionsInMapOrder(mapRegions);

  return (
    <section className="game-map game-map--model" aria-label="2.5D 小世界地图">
      <div className="game-map__stage">
        <div className="game-map__terrain" aria-hidden="true">
          <span className="game-map__terrain-ring game-map__terrain-ring--outer" />
          <span className="game-map__terrain-ring game-map__terrain-ring--inner" />
          <span className="game-map__city-grid" />
        </div>
        <Suspense
          fallback={
            <div className="game-map__model game-map__model--fallback" role="status">
              3D 小世界模型准备中...
            </div>
          }
        >
          <WorldMapModelView />
        </Suspense>
        <MapLinks regions={mapRegions} />
        <div className="game-map__core" aria-hidden="true" title="AI 核心">
          <span className="game-map__core-orb" />
          <span className="game-map__core-label">AI CORE</span>
        </div>
        <div className="game-map__regions" role="list">
          {regionList.map((region) => (
            <MapRegion key={region.type} region={region} />
          ))}
        </div>
      </div>
      <p className="game-map__hint">
        Tripo 3D 小世界 · 五区状态覆盖层实时映射控制率与反制强度
      </p>
    </section>
  );
}
