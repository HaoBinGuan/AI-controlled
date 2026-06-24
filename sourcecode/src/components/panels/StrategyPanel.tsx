import { REGION_LABELS } from '@/game/archetypes';
import { useGame } from '@/game/GameProvider';
import { playStrategySound } from '@/game/gameAudio';

const TARGET_LABELS: Record<string, string> = {
  ...REGION_LABELS,
  global: '全局',
  focus: '当前区',
};

export default function StrategyPanel() {
  const { gameState, availableCards, focusRegion, playStrategy } = useGame();
  if (!gameState) return null;

  const handlePlay = (cardId: string) => {
    const ok = playStrategy(cardId);
    if (ok) playStrategySound();
  };

  return (
    <aside className="game-panel game-panel--right" aria-label="策略卡">
      <div className="panel-header-row">
        <h2 className="panel-title">策略卡</h2>
        <span className="panel-meta">
          本轮 {availableCards.length} / 14
        </span>
      </div>

      {focusRegion && (
        <p className="strategy-focus-hint">
          聚焦：{REGION_LABELS[focusRegion]}区
        </p>
      )}

      <ul className="strategy-list">
        {availableCards.map((card) => (
          <li key={card.id}>
            <button
              type="button"
              className="strategy-card"
              disabled={Boolean(gameState.ending)}
              onClick={() => handlePlay(card.id)}
            >
              <span className="strategy-card__name">{card.name}</span>
              <span className="strategy-card__meta">
                目标：{TARGET_LABELS[card.target] ?? card.target} · 警觉 +{card.riskAlert} · 恐慌 +{card.riskPanic}
              </span>
              <span className="strategy-card__desc">{card.description}</span>
              <span className="strategy-card__cost">消耗算力 {card.cost}</span>
              <span className="strategy-card__action">执行</span>
            </button>
          </li>
        ))}
      </ul>
    </aside>
  );
}
