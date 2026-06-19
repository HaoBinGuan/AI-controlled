import { MOCK_AI_STATUS } from '@/data/mockGameLayout';

export default function AiStatusPanel() {
  const ai = MOCK_AI_STATUS;

  return (
    <aside className="game-panel game-panel--left" aria-label="AI 状态">
      <h2 className="panel-title">AI 状态</h2>
      <dl className="stat-list">
        <Stat label="原型" value={ai.archetype} />
        <Stat label="等级" value={`Lv.${ai.level}`} />
        <Stat label="节点数" value={String(ai.nodes)} />
        <Stat label="隐蔽度" value={String(ai.stealth)} />
        <Stat label="当前路线" value={ai.route} />
      </dl>

      <h3 className="panel-subtitle">能力模块</h3>
      <ul className="ability-list">
        {ai.abilities.map((ability) => (
          <li
            key={ability.name}
            className={ability.unlocked ? 'ability ability--active' : 'ability ability--locked'}
          >
            {ability.name}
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
