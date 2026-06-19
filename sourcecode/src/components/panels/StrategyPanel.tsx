import { MOCK_STRATEGY_CARDS } from '@/data/mockGameLayout';

export default function StrategyPanel() {
  return (
    <aside className="game-panel game-panel--right" aria-label="策略卡">
      <div className="panel-header-row">
        <h2 className="panel-title">策略卡</h2>
        <span className="panel-meta">本轮 4 / 12</span>
      </div>

      <ul className="strategy-list">
        {MOCK_STRATEGY_CARDS.map((card) => (
          <li key={card.id}>
            <button type="button" className="strategy-card" disabled>
              <span className="strategy-card__name">{card.name}</span>
              <span className="strategy-card__meta">
                目标：{card.target} · {card.risk}
              </span>
              <span className="strategy-card__cost">消耗算力 {card.cost}</span>
              <span className="strategy-card__action">执行</span>
            </button>
          </li>
        ))}
      </ul>
    </aside>
  );
}
