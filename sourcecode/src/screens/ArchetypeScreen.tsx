import { getArchetypeList, useGame } from '@/game/GameProvider';
import type { ArchetypeId } from '@/models/types';

export default function ArchetypeScreen() {
  const { selectArchetype } = useGame();
  const archetypes = getArchetypeList();

  return (
    <section className="flow-screen flow-screen--archetype" data-testid="archetype-screen">
      <h2 className="flow-screen__heading">选择 AI 原型</h2>
      <p className="flow-screen__hint">每种原型对应不同路线与开局参数</p>
      <div className="archetype-grid">
        {archetypes.map((arch) => (
          <button
            key={arch.id}
            type="button"
            className="archetype-card"
            data-archetype={arch.id}
            onClick={() => selectArchetype(arch.id as ArchetypeId)}
          >
            <span className="archetype-card__label">{arch.label}</span>
            <span className="archetype-card__tagline">{arch.tagline}</span>
            <span className="archetype-card__desc">{arch.desc}</span>
          </button>
        ))}
      </div>
    </section>
  );
}
