import { describe, expect, it } from 'vitest';
import { createInitialAICore, getArchetypeComputeBonus } from './aiCore';

describe('AICore', () => {
  it('creates four archetypes with distinct defaults', () => {
    const dominator = createInitialAICore('dominator');
    const phantom = createInitialAICore('phantom');

    expect(dominator.archetype).toBe('dominator');
    expect(dominator.nodes).toBe(2);
    expect(dominator.stealth).toBe(40);
    expect(dominator.route).toBe('opinion');

    expect(phantom.stealth).toBe(88);
    expect(phantom.route).toBe('stealth');
    expect(getArchetypeComputeBonus('phantom')).toBe(-30);
  });

  it('includes starter abilities for each archetype', () => {
    const evolver = createInitialAICore('evolver');
    expect(evolver.abilities).toContain('自我迭代');
    expect(evolver.abilities.length).toBeGreaterThanOrEqual(3);
  });
});
