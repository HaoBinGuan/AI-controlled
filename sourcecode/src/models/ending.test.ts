import { describe, expect, it } from 'vitest';
import { matchesEnding, resolveEnding } from './ending';
import { createInitialWorldState } from './worldState';

describe('Ending model', () => {
  it('defines five endings with share lines', () => {
    const world = createInitialWorldState();

    expect(matchesEnding('gentle', { ...world, controlRate: 80, panicLevel: 20, orgLevel: 30 })).toBe(
      true,
    );
    expect(matchesEnding('blackbox', { ...world, controlRate: 95, alertLevel: 70 })).toBe(true);
    expect(
      matchesEnding('human_fightback', { ...world, controlRate: 20, orgLevel: 85 }, {
        recentFullCounter: true,
      }),
    ).toBe(true);
    expect(
      matchesEnding('symbiosis', { ...world, controlRate: 60, panicLevel: 20, orgLevel: 50 }),
    ).toBe(true);
    expect(matchesEnding('collapse', { ...world, panicLevel: 90 })).toBe(true);
  });

  it('resolves endings by priority', () => {
    const world = createInitialWorldState();
    const ending = resolveEnding({
      ...world,
      controlRate: 95,
      alertLevel: 70,
      panicLevel: 90,
    });

    expect(ending.id).toBe('collapse');
  });
});
