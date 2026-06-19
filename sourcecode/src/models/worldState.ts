import { clampComputeMax, clampPercent, clampStrategicValue, clampTime } from './bounds';
import { createInitialRegions, getAverageStability } from './region';
import type { GamePhase, RegionType, WorldState } from './types';

export function calculateControlRate(
  regions: Record<RegionType, WorldState['regions'][RegionType]>,
): number {
  let weightedSum = 0;
  let totalWeight = 0;

  for (const region of Object.values(regions)) {
    weightedSum += region.controlRate * region.strategicValue;
    totalWeight += region.strategicValue;
  }

  if (totalWeight === 0) {
    return 0;
  }

  return Math.round(weightedSum / totalWeight);
}

export function calculateComputeMax(
  regions: Record<RegionType, WorldState['regions'][RegionType]>,
): number {
  const dataControl = regions.data.controlRate;
  const researchControl = regions.research.controlRate;
  return clampComputeMax(300 + dataControl * 15 + researchControl * 5);
}

export function resolveGamePhase(world: Pick<WorldState, 'controlRate' | 'alertLevel' | 'time'>): GamePhase {
  if (world.controlRate >= 75 || world.alertLevel >= 70) {
    return 'confront';
  }
  if (world.controlRate >= 55 || world.alertLevel >= 40) {
    return 'expose';
  }
  if (world.controlRate >= 30 || world.time >= 120) {
    return 'expand';
  }
  return 'stealth';
}

export function syncDerivedWorldMetrics(world: WorldState): WorldState {
  const controlRate = calculateControlRate(world.regions);
  const computeMax = calculateComputeMax(world.regions);

  return normalizeWorldState({
    ...world,
    controlRate,
    computeMax,
    compute: Math.min(world.compute, computeMax),
    phase: resolveGamePhase({
      controlRate,
      alertLevel: world.alertLevel,
      time: world.time,
    }),
  });
}

export function createInitialWorldState(): WorldState {
  const regions = createInitialRegions();

  return syncDerivedWorldMetrics(
    normalizeWorldState({
      time: 0,
      controlRate: 0,
      alertLevel: 8,
      panicLevel: 3,
      compute: 200,
      computeMax: 500,
      orgLevel: 70,
      phase: 'stealth',
      regions,
    }),
  );
}

export function normalizeWorldState(world: WorldState): WorldState {
  return {
    ...world,
    time: clampTime(world.time),
    controlRate: clampPercent(world.controlRate),
    alertLevel: clampPercent(world.alertLevel),
    panicLevel: clampPercent(world.panicLevel),
    compute: Math.max(0, Math.min(world.compute, world.computeMax)),
    computeMax: clampComputeMax(world.computeMax),
    orgLevel: clampPercent(world.orgLevel),
    regions: Object.fromEntries(
      Object.entries(world.regions).map(([key, region]) => [
        key,
        {
          ...region,
          controlRate: clampPercent(region.controlRate),
          stability: clampPercent(region.stability),
          alertness: clampPercent(region.alertness),
          resistance: clampPercent(region.resistance),
          strategicValue: clampStrategicValue(region.strategicValue),
        },
      ]),
    ) as WorldState['regions'],
  };
}

export { getAverageStability };
