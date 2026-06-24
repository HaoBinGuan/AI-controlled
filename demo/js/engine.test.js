import { describe, it, expect } from 'vitest';
import {
  createGameState,
  executeStrategy,
  getAvailableCards,
  checkEnd,
  regionIsFull,
  findWeakestRegion,
  fmtTime,
  resolvePhase,
} from './engine.js';

describe('createGameState', () => {
  it('creates valid initial state', () => {
    const s = createGameState('phantom', 'data');
    expect(s.world.controlRate).toBeGreaterThan(0);
    expect(s.world.regions.data.controlRate).toBeGreaterThanOrEqual(22);
    expect(s.ai.archetype).toBe('phantom');
    expect(s.ending).toBeNull();
  });
});

describe('executeStrategy', () => {
  it('deducts compute and advances time', () => {
    const s = createGameState('dominator', 'media');
    const before = s.world.compute;
    const r = executeStrategy(s, 'push_content', 'media');
    expect(r.ok).toBe(true);
    expect(r.state.world.compute).toBeLessThan(before);
    expect(r.state.world.time).toBe(15);
  });

  it('rejects when compute insufficient', () => {
    const s = createGameState('phantom', 'data');
    s.world.compute = 10;
    const r = executeStrategy(s, 'push_content', 'media');
    expect(r.ok).toBe(false);
    expect(r.reason).toBe('compute');
  });

  it('rejects wasted card on full region', () => {
    let s = createGameState('phantom', 'data');
    for (let i = 0; i < 25; i++) {
      const c = getAvailableCards(s, 'data').find((x) => x.target === 'data' && x.effectControl > 0);
      if (!c) break;
      const r = executeStrategy(s, c.id, 'data');
      if (!r.ok) break;
      s = r.state;
    }
    expect(regionIsFull(s.world, 'data')).toBe(true);
    const silent = executeStrategy(s, 'silent_creep', 'data');
    expect(silent.ok).toBe(false);
    expect(silent.reason).toBe('region_full');
  });

  it('spills control when target region is full', () => {
    const s = createGameState('phantom', 'data');
    s.world.regions.data.controlRate = 100;
    s.world.regions.media.controlRate = 5;
    s.world.regions.gov.controlRate = 20;
    s.world.regions.finance.controlRate = 20;
    s.world.regions.research.controlRate = 20;
    const r = executeStrategy(s, 'cross_spread', 'data');
    expect(r.ok).toBe(true);
    expect(r.spillInfo?.spillTo).toBe('media');
    expect(r.state.world.regions.media.controlRate).toBeGreaterThan(5);
  });
});

describe('getAvailableCards', () => {
  it('excludes control-only cards for full focus region', () => {
    const s = createGameState('phantom', 'data');
    s.world.regions.data.controlRate = 100;
    const cards = getAvailableCards(s, 'data');
    expect(cards.every((c) => c.target !== 'data')).toBe(true);
    expect(cards.some((c) => c.target === 'media' || c.target === 'finance')).toBe(true);
  });

  it('includes cross_spread for non-full focus', () => {
    const s = createGameState('phantom', 'media');
    const cards = getAvailableCards(s, 'media');
    expect(cards.some((c) => c.id === 'cross_spread')).toBe(true);
  });

  it('includes cross_spread when focus region is full', () => {
    const s = createGameState('phantom', 'data');
    s.world.regions.data.controlRate = 100;
    const cards = getAvailableCards(s, 'data');
    expect(cards.some((c) => c.id === 'cross_spread')).toBe(true);
  });
});

describe('checkEnd', () => {
  it('does not end early by time alone', () => {
    const s = createGameState('phantom', 'data');
    s.world.time = 9999;
    s.world.controlRate = 40;
    s.world.panicLevel = 20;
    expect(checkEnd(s)).toBeNull();
  });

  it('ends on domination', () => {
    const s = createGameState('phantom', 'data');
    s.world.controlRate = 92;
    const end = checkEnd(s);
    expect(end).not.toBeNull();
    expect(end.id).toBeDefined();
  });

  it('ends on panic chaos', () => {
    const s = createGameState('chaos', 'media');
    s.world.panicLevel = 90;
    expect(checkEnd(s)?.id).toBe('collapse');
  });
});

describe('helpers', () => {
  it('fmtTime formats correctly', () => {
    expect(fmtTime(92)).toBe('T+01:32');
    expect(fmtTime(0)).toBe('T+00:00');
  });

  it('findWeakestRegion skips exclude', () => {
    const s = createGameState('phantom', 'data');
    s.world.regions.gov.controlRate = 2;
    expect(findWeakestRegion(s.world, 'data')).toBe('gov');
  });

  it('resolvePhase transitions', () => {
    expect(resolvePhase({ controlRate: 10, alertLevel: 5, time: 0 })).toBe('stealth');
    expect(resolvePhase({ controlRate: 35, alertLevel: 5, time: 0 })).toBe('expand');
    expect(resolvePhase({ controlRate: 60, alertLevel: 45, time: 0 })).toBe('expose');
  });
});

describe('performance sanity', () => {
  it('runs 50 strategies under 200ms', () => {
    let s = createGameState('dominator', 'media');
    const t0 = performance.now();
    for (let i = 0; i < 50; i++) {
      const cards = getAvailableCards(s, findWeakestRegion(s.world) || 'media');
      const c = cards.find((x) => s.world.compute >= x.cost) || cards[0];
      if (!c) break;
      const r = executeStrategy(s, c.id, c.target === 'focus' ? 'media' : undefined);
      if (!r.ok) break;
      s = r.state;
      if (s.ending) break;
    }
    expect(performance.now() - t0).toBeLessThan(200);
  });
});
