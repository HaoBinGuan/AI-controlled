import { describe, expect, it } from 'vitest';
import { createInitialGameState } from './gameState';

describe('GameState', () => {
  it('creates a full initial game state bundle', () => {
    const game = createInitialGameState('dominator');

    expect(game.world.controlRate).toBe(7);
    expect(game.ai.archetype).toBe('dominator');
    expect(game.events).toEqual([]);
    expect(game.endingId).toBeNull();
  });
});
