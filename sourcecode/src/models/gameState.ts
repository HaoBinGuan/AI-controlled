import { createInitialAICore } from './aiCore';
import { resetGameEventCounter } from './gameEvent';
import { createInitialWorldState } from './worldState';
import type { ArchetypeId, GameState } from './types';

export function createInitialGameState(archetype: ArchetypeId = 'phantom'): GameState {
  resetGameEventCounter();

  return {
    world: createInitialWorldState(),
    ai: createInitialAICore(archetype),
    events: [],
    endingId: null,
  };
}
