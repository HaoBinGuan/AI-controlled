import { Bounds, OrbitControls, useGLTF } from '@react-three/drei';
import { Canvas } from '@react-three/fiber';
import { Suspense } from 'react';
import TripoWorldMapModel from './TripoWorldMapModel';
import { WORLD_MAP_MODEL_PATH } from './worldMapAssets';
import type { RegionState, RegionType } from '@/models/types';

export { WORLD_MAP_MODEL_PATH };

interface WorldMapModelViewProps {
  regions: Record<RegionType, RegionState>;
  selectedRegion: RegionType | null;
}

function WorldMapScene({ regions, selectedRegion }: WorldMapModelViewProps) {
  return (
    <>
      <ambientLight intensity={1.05} />
      <directionalLight position={[6, 10, 6]} intensity={1.45} color="#fff5ea" />
      <directionalLight position={[-5, 4, -4]} intensity={0.55} color="#d4b8cc" />
      <directionalLight position={[0, -4, 2]} intensity={0.35} color="#8eb5aa" />
      <Bounds fit observe margin={1.04}>
        <TripoWorldMapModel regions={regions} selectedRegion={selectedRegion} />
      </Bounds>
      <OrbitControls
        makeDefault
        enableDamping
        enablePan={false}
        maxDistance={12}
        minDistance={2}
        maxPolarAngle={Math.PI / 2.05}
        minPolarAngle={Math.PI / 6}
      />
    </>
  );
}

function ModelFallback() {
  return (
    <div className="game-map__model-loading" role="status">
      3D 小世界模型加载中...
    </div>
  );
}

export default function WorldMapModelView({
  regions,
  selectedRegion,
}: WorldMapModelViewProps) {
  if (import.meta.env.MODE === 'test') {
    return (
      <div
        className="game-map__model game-map__model--test"
        data-testid="world-map-3d-model"
        data-model-src={WORLD_MAP_MODEL_PATH}
        data-selected-region={selectedRegion ?? 'none'}
        aria-label="Tripo 3D 小世界模型"
      />
    );
  }

  return (
    <div
      className="game-map__model"
      data-testid="world-map-3d-model"
      data-model-src={WORLD_MAP_MODEL_PATH}
      data-selected-region={selectedRegion ?? 'none'}
      aria-label="Tripo 3D 小世界模型"
    >
      <Suspense fallback={<ModelFallback />}>
        <Canvas
          camera={{ position: [0, 4, 8], fov: 42, near: 0.1, far: 200 }}
          dpr={[1, 1.75]}
          gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
        >
          <WorldMapScene regions={regions} selectedRegion={selectedRegion} />
        </Canvas>
      </Suspense>
    </div>
  );
}

if (import.meta.env.MODE !== 'test') {
  useGLTF.preload(WORLD_MAP_MODEL_PATH);
}
