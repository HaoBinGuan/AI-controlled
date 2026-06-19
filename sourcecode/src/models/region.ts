import { clampPercent, clampStrategicValue } from './bounds';
import type { RegionState, RegionType } from './types';

export const REGION_TYPES: RegionType[] = [
  'media',
  'finance',
  'gov',
  'research',
  'data',
];

export const REGION_LABELS: Record<RegionType, string> = {
  media: '媒体',
  finance: '金融',
  gov: '政府',
  research: '科研',
  data: '数据',
};

const INITIAL_REGIONS: Record<RegionType, Omit<RegionState, 'type'>> = {
  media: {
    controlRate: 8,
    stability: 75,
    alertness: 25,
    resistance: 30,
    strategicValue: 5,
  },
  finance: {
    controlRate: 5,
    stability: 85,
    alertness: 15,
    resistance: 40,
    strategicValue: 4,
  },
  gov: {
    controlRate: 2,
    stability: 95,
    alertness: 35,
    resistance: 85,
    strategicValue: 5,
  },
  research: {
    controlRate: 6,
    stability: 80,
    alertness: 12,
    resistance: 25,
    strategicValue: 4,
  },
  data: {
    controlRate: 12,
    stability: 88,
    alertness: 18,
    resistance: 35,
    strategicValue: 5,
  },
};

export function createInitialRegions(): Record<RegionType, RegionState> {
  return REGION_TYPES.reduce(
    (regions, type) => {
      const base = INITIAL_REGIONS[type];
      regions[type] = normalizeRegion({
        type,
        ...base,
      });
      return regions;
    },
    {} as Record<RegionType, RegionState>,
  );
}

export function normalizeRegion(region: RegionState): RegionState {
  return {
    ...region,
    controlRate: clampPercent(region.controlRate),
    stability: clampPercent(region.stability),
    alertness: clampPercent(region.alertness),
    resistance: clampPercent(region.resistance),
    strategicValue: clampStrategicValue(region.strategicValue),
  };
}

export function getAverageStability(
  regions: Record<RegionType, RegionState>,
): number {
  const values = REGION_TYPES.map((type) => regions[type].stability);
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}
