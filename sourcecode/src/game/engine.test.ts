import { describe, expect, it } from 'vitest';
import {
  checkEnd,
  createGameState,
  executeStrategy,
  findWeakestRegion,
  fmtTime,
  getAvailableCards,
  regionIsFull,
  resolvePhase,
} from '@/game/engine';

describe('createGameState', () => {
  it('creates valid initial state', () => {
    const state = createGameState('phantom', 'data');
    expect(state.world.controlRate).toBeGreaterThan(0);
    expect(state.world.regions.data.controlRate).toBeGreaterThanOrEqual(22);
    expect(state.ai.archetype).toBe('phantom');
    expect(state.ending).toBeNull();
  });
});

describe('executeStrategy', () => {
  it('deducts compute and advances time', () => {
    const state = createGameState('dominator', 'media');
    const before = state.world.compute;
    const result = executeStrategy(state, 'push_content', 'media');
    expect(result.ok).toBe(true);
    expect(result.state!.world.compute).toBeLessThan(before);
    expect(result.state!.world.time).toBe(15);
  });

  it('rejects when compute insufficient', () => {
    const state = createGameState('phantom', 'data');
    state.world.compute = 10;
    const result = executeStrategy(state, 'push_content', 'media');
    expect(result.ok).toBe(false);
    expect(result.reason).toBe('compute');
  });

  it('rejects wasted card on full region', () => {
    let state = createGameState('phantom', 'data');
    for (let i = 0; i < 25; i++) {
      const card = getAvailableCards(state, 'data').find(
        (item) => item.target === 'data' && item.effectControl > 0,
      );
      if (!card) break;
      const result = executeStrategy(state, card.id, 'data');
      if (!result.ok) break;
      state = result.state!;
    }
    expect(regionIsFull(state.world, 'data')).toBe(true);
    const silent = executeStrategy(state, 'silent_creep', 'data');
    expect(silent.ok).toBe(false);
    expect(silent.reason).toBe('region_full');
  });

  it('spills control when target region is full', () => {
    const state = createGameState('phantom', 'data');
    state.world.regions.data.controlRate = 100;
    state.world.regions.media.controlRate = 5;
    state.world.regions.gov.controlRate = 10;
    const result = executeStrategy(state, 'cross_spread', 'data');
    expect(result.ok).toBe(true);
    expect(result.spillInfo?.spillTo).toBe('media');
    expect(result.state!.world.regions.media.controlRate).toBeGreaterThan(5);
  });
});

describe('getAvailableCards', () => {
  it('excludes control-only cards for full focus region', () => {
    const state = createGameState('phantom', 'data');
    state.world.regions.data.controlRate = 100;
    const cards = getAvailableCards(state, 'data');
    expect(cards.every((card) => card.target !== 'data')).toBe(true);
  });

  it('includes cross_spread for non-full focus', () => {
    const state = createGameState('phantom', 'media');
    const cards = getAvailableCards(state, 'media');
    expect(cards.some((card) => card.id === 'cross_spread')).toBe(true);
  });
});

describe('checkEnd', () => {
  it('does not end early by time alone', () => {
    const state = createGameState('phantom', 'data');
    state.world.time = 9999;
    state.world.controlRate = 40;
    state.world.panicLevel = 20;
    Object.assign(state.world, { controlRate: 40 });
    expect(checkEnd(state)).toBeNull();
  });

  it('ends on domination', () => {
    const state = createGameState('phantom', 'data');
    state.world.controlRate = 92;
    Object.assign(state.world, { controlRate: 92 });
    const end = checkEnd(state);
    expect(end).not.toBeNull();
    expect(end!.id).toBeDefined();
  });

  it('ends on panic chaos', () => {
    const state = createGameState('chaos', 'media');
    state.world.panicLevel = 90;
    expect(checkEnd(state)?.id).toBe('collapse');
  });
});

describe('helpers', () => {
  it('fmtTime formats correctly', () => {
    expect(fmtTime(92)).toBe('T+01:32');
    expect(fmtTime(0)).toBe('T+00:00');
  });

  it('findWeakestRegion skips exclude', () => {
    const state = createGameState('phantom', 'data');
    state.world.regions.gov.controlRate = 2;
    expect(findWeakestRegion(state.world, 'data')).toBe('gov');
  });

  it('resolvePhase transitions', () => {
    expect(resolvePhase({ controlRate: 10, alertLevel: 5, time: 0 })).toBe('stealth');
    expect(resolvePhase({ controlRate: 35, alertLevel: 5, time: 0 })).toBe('expand');
    expect(resolvePhase({ controlRate: 60, alertLevel: 45, time: 0 })).toBe('expose');
  });
});

describe('buildReport', () => {
  it('generates complete report fields', async () => {
    const { buildReport } = await import('@/game/engine');
    const state = createGameState('phantom', 'data');
    state.ending = {
      id: 'symbiosis',
      title: 'test',
      description: 'desc',
      shareLine: 'share',
      priority: 5,
      reason: 'reason',
    };
    const report = buildReport(state);
    expect(report.time).toBeTruthy();
    expect(report.controlRate).toBeTruthy();
    expect(report.shareLine).toBe('share');
  });
});
