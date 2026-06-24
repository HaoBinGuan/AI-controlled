import { ARCHETYPE_LABELS } from '@/models/aiCore';
import { useGame } from '@/game/GameProvider';

export default function AiStatusPanel() {
  const { gameState, routeLabel } = useGame();
  if (!gameState) return null;

  const ai = gameState.ai;

  return (
    <aside className="game-panel game-panel--left" aria-label="AI 状态">
      <h2 className="panel-title">AI 状态</h2>
      <dl className="stat-list">
        <Stat label="原型" value={ARCHETYPE_LABELS[ai.archetype]} />
        <Stat label="等级" value={`Lv.${ai.level}`} />
        <Stat label="节点数" value={String(ai.nodes)} />
        <Stat label="隐蔽度" value={String(ai.stealth)} />
        <Stat label="当前路线" value={routeLabel} />
      </dl>

      <h3 className="panel-subtitle">能力模块</h3>
      <ul className="ability-list">
        {ai.abilities.map((ability) => (
          <li key={ability} className="ability ability--active">
            {ability}
          </li>
        ))}
      </ul>
    </aside>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="stat-row">
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}
