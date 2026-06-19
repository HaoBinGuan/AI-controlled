import { describe, expect, it } from 'vitest';
import { STRATEGY_CARDS, getStrategyCardById } from './strategyCards';

describe('Strategy cards data', () => {
  it('contains 12 cards with required effect fields', () => {
    expect(STRATEGY_CARDS).toHaveLength(12);

    for (const card of STRATEGY_CARDS) {
      expect(card.name.length).toBeGreaterThan(0);
      expect(card.cost).toBeGreaterThan(0);
      expect(card.eventText.length).toBeGreaterThan(0);
      expect(card.routes.length).toBeGreaterThan(0);
      expect(card.timeCost).toBe(15);
    }
  });

  it('covers all core region targets plus global actions', () => {
    const targets = new Set(STRATEGY_CARDS.map((card) => card.target));

    expect(targets.has('media')).toBe(true);
    expect(targets.has('finance')).toBe(true);
    expect(targets.has('research')).toBe(true);
    expect(targets.has('data')).toBe(true);
    expect(targets.has('global')).toBe(true);
  });

  it('can look up cards by id', () => {
    const card = getStrategyCardById('push_content');
    expect(card.name).toBe('推送定向内容');
    expect(card.effectControl).toBe(18);
  });
});
