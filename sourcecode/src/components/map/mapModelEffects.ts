import { REGION_TYPES } from '@/models/region';
import { getControlIntensity, REGION_THEME } from './regionVisuals';
import type { RegionState, RegionType } from '@/models/types';
import * as THREE from 'three';

export interface RegionEmissiveBlend {
  emissive: THREE.Color;
  intensity: number;
}

export function computeRegionEmissiveBlend(
  regions: Record<RegionType, RegionState>,
  selectedRegion: RegionType | null,
): RegionEmissiveBlend {
  const blended = new THREE.Color(0, 0, 0);
  let weightedControl = 0;
  let totalWeight = 0;

  for (const type of REGION_TYPES) {
    const region = regions[type];
    const weight = Math.max(region.controlRate, 1);
    const accent = new THREE.Color(REGION_THEME[type].accent);

    blended.r += accent.r * weight;
    blended.g += accent.g * weight;
    blended.b += accent.b * weight;
    weightedControl += region.controlRate * weight;
    totalWeight += weight;
  }

  if (totalWeight > 0) {
    blended.r /= totalWeight;
    blended.g /= totalWeight;
    blended.b /= totalWeight;
  }

  const averageControl = weightedControl / totalWeight / 100;
  let intensity = 0.18 + averageControl * 0.62;

  if (selectedRegion) {
    const selectedAccent = new THREE.Color(REGION_THEME[selectedRegion].accent);
    blended.lerp(selectedAccent, 0.28);
    intensity += getControlIntensity(regions[selectedRegion]) * 0.35;
  }

  return { emissive: blended, intensity: Math.min(intensity, 1.15) };
}

export function getRegionLightIntensity(
  region: RegionState,
  selectedRegion: RegionType | null,
): number {
  const base = 0.15 + getControlIntensity(region) * 1.35;
  return selectedRegion === region.type ? base + 0.95 : base;
}
