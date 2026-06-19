import { describe, expect, it } from 'vitest';
import {
  calculateComputeMax,
  calculateControlRate,
  createInitialWorldState,
  normalizeWorldState,
  resolveGamePhase,
  syncDerivedWorldMetrics,
} from './worldState';

describe('WorldState initialization', () => {
  it('creates all five regions with documented defaults', () => {
    const world = createInitialWorldState();

    expect(world.regions.media.controlRate).toBe(8);
    expect(world.regions.finance.controlRate).toBe(5);
    expect(world.regions.gov.controlRate).toBe(2);
    expect(world.regions.research.controlRate).toBe(6);
    expect(world.regions.data.controlRate).toBe(12);
  });

  it('derives initial global metrics from regions', () => {
    const world = createInitialWorldState();

    expect(world.controlRate).toBe(7);
    expect(world.computeMax).toBe(510);
    expect(world.alertLevel).toBe(8);
    expect(world.panicLevel).toBe(3);
    expect(world.orgLevel).toBe(70);
    expect(world.phase).toBe('stealth');
  });
});

describe('WorldState calculations', () => {
  it('calculates weighted control rate', () => {
    const world = createInitialWorldState();
    expect(calculateControlRate(world.regions)).toBe(7);
  });

  it('calculates compute max from data and research control', () => {
    const world = createInitialWorldState();
    expect(calculateComputeMax(world.regions)).toBe(510);
  });

  it('resolves game phases based on control and alert thresholds', () => {
    const world = createInitialWorldState();

    expect(resolveGamePhase(world)).toBe('stealth');
    expect(
      resolveGamePhase({ ...world, controlRate: 35, alertLevel: 10, time: 60 }),
    ).toBe('expand');
    expect(
      resolveGamePhase({ ...world, controlRate: 60, alertLevel: 20, time: 180 }),
    ).toBe('expose');
    expect(
      resolveGamePhase({ ...world, controlRate: 80, alertLevel: 75, time: 300 }),
    ).toBe('confront');
  });
});

describe('WorldState normalization', () => {
  it('clamps out-of-range values during normalization', () => {
    const world = createInitialWorldState();
    const normalized = normalizeWorldState({
      ...world,
      alertLevel: 150,
      panicLevel: -10,
      compute: 9999,
      computeMax: 400,
      regions: {
        ...world.regions,
        media: {
          ...world.regions.media,
          controlRate: 120,
          strategicValue: 9,
        },
      },
    });

    expect(normalized.alertLevel).toBe(100);
    expect(normalized.panicLevel).toBe(0);
    expect(normalized.compute).toBe(400);
    expect(normalized.regions.media.controlRate).toBe(100);
    expect(normalized.regions.media.strategicValue).toBe(5);
  });

  it('keeps derived metrics in sync after region updates', () => {
    const world = createInitialWorldState();
    const updated = syncDerivedWorldMetrics({
      ...world,
      regions: {
        ...world.regions,
        media: { ...world.regions.media, controlRate: 80 },
        data: { ...world.regions.data, controlRate: 70 },
      },
    });

    expect(updated.controlRate).toBeGreaterThan(world.controlRate);
    expect(updated.computeMax).toBeGreaterThan(world.computeMax);
  });
});
