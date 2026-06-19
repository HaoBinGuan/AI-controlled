import { Center, useGLTF } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { REGION_LIGHT_OFFSETS } from './mapRegionLayout';
import {
  computeRegionEmissiveBlend,
  getRegionLightIntensity,
} from './mapModelEffects';
import { REGION_THEME } from './regionVisuals';
import { REGION_TYPES } from '@/models/region';
import type { RegionState, RegionType } from '@/models/types';
import { WORLD_MAP_MODEL_PATH } from './worldMapAssets';

interface TripoWorldMapModelProps {
  regions: Record<RegionType, RegionState>;
  selectedRegion: RegionType | null;
}

function applyModelStyling(
  root: THREE.Object3D,
  regions: Record<RegionType, RegionState>,
  selectedRegion: RegionType | null,
) {
  const { emissive, intensity } = computeRegionEmissiveBlend(regions, selectedRegion);
  const baseColor = new THREE.Color('#b8c6da');

  root.traverse((child) => {
    if (!(child instanceof THREE.Mesh)) {
      return;
    }

    const materials = Array.isArray(child.material) ? child.material : [child.material];

    for (const material of materials) {
      if (!(material instanceof THREE.MeshStandardMaterial)) {
        continue;
      }

      material.emissive.copy(emissive);
      material.emissiveIntensity = intensity;
      material.color.copy(baseColor);
      material.metalness = Math.min(material.metalness, 0.35);
      material.roughness = Math.max(material.roughness * 0.78, 0.32);
      material.needsUpdate = true;
    }
  });
}

export default function TripoWorldMapModel({
  regions,
  selectedRegion,
}: TripoWorldMapModelProps) {
  const { scene } = useGLTF(WORLD_MAP_MODEL_PATH);
  const model = useMemo(() => scene.clone(true), [scene]);
  const lightsRef = useRef<Record<RegionType, THREE.PointLight | null>>({
    media: null,
    finance: null,
    gov: null,
    research: null,
    data: null,
  });

  useLayoutEffect(() => {
    applyModelStyling(model, regions, selectedRegion);
  }, [model, regions, selectedRegion]);

  useFrame(({ clock }) => {
    if (!selectedRegion) {
      return;
    }

    const light = lightsRef.current[selectedRegion];
    if (!light) {
      return;
    }

    const pulse = 0.85 + Math.sin(clock.elapsedTime * 2.4) * 0.15;
    light.intensity =
      getRegionLightIntensity(regions[selectedRegion], selectedRegion) * pulse;
  });

  return (
    <Center>
      <group rotation={[0, -0.35, 0]}>
        <primitive object={model} />
        {REGION_TYPES.map((type) => (
          <pointLight
            key={type}
            ref={(node) => {
              lightsRef.current[type] = node;
            }}
            position={REGION_LIGHT_OFFSETS[type]}
            color={REGION_THEME[type].accent}
            intensity={getRegionLightIntensity(regions[type], selectedRegion)}
            distance={9}
            decay={2}
          />
        ))}
      </group>
    </Center>
  );
}
