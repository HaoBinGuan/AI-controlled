import { OrbitControls, useGLTF } from '@react-three/drei';
import { Canvas } from '@react-three/fiber';
import { Suspense } from 'react';

export const WORLD_MAP_MODEL_PATH = '/models/world-map-original.glb';

function TripoWorldMapModel() {
  const { scene } = useGLTF(WORLD_MAP_MODEL_PATH);

  return (
    <primitive
      object={scene}
      position={[0, -0.52, 0]}
      rotation={[0, -0.38, 0]}
      scale={1.42}
    />
  );
}

function ModelFallback() {
  return (
    <div className="game-map__model-loading" role="status">
      3D 小世界模型加载中...
    </div>
  );
}

export default function WorldMapModelView() {
  if (import.meta.env.MODE === 'test') {
    return (
      <div
        className="game-map__model game-map__model--test"
        data-testid="world-map-3d-model"
        data-model-src={WORLD_MAP_MODEL_PATH}
        aria-label="Tripo 3D 小世界模型"
      />
    );
  }

  return (
    <div
      className="game-map__model"
      data-testid="world-map-3d-model"
      data-model-src={WORLD_MAP_MODEL_PATH}
      aria-label="Tripo 3D 小世界模型"
    >
      <Suspense fallback={<ModelFallback />}>
        <Canvas
          camera={{ position: [3.8, 2.65, 4.2], fov: 38 }}
          dpr={[1, 1.6]}
          gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
        >
          <ambientLight intensity={0.95} />
          <directionalLight position={[4, 6, 5]} intensity={1.6} />
          <directionalLight position={[-3, 2, -2]} intensity={0.45} color="#00d4ff" />
          <pointLight position={[0, 1.7, 0]} intensity={1.1} color="#00d4ff" />
          <TripoWorldMapModel />
          <OrbitControls
            enableDamping
            enablePan={false}
            maxDistance={6}
            minDistance={2.8}
            maxPolarAngle={Math.PI / 2.15}
            minPolarAngle={Math.PI / 4.8}
          />
        </Canvas>
      </Suspense>
    </div>
  );
}

if (import.meta.env.MODE !== 'test') {
  useGLTF.preload(WORLD_MAP_MODEL_PATH);
}
