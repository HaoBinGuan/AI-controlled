import GlobalMetricsBar from '@/components/hud/GlobalMetricsBar';
import WorldMapPanel from '@/components/map/WorldMapPanel';
import AiStatusPanel from '@/components/panels/AiStatusPanel';
import EventTimelinePanel from '@/components/panels/EventTimelinePanel';
import StrategyPanel from '@/components/panels/StrategyPanel';
import { useGame } from '@/game/GameProvider';
import { APP_NAME } from '@/constants';

export default function GameLayout() {
  const {
    gameState,
    focusRegion,
    setFocusRegion,
    phaseLabel,
    toggleDemoMode,
    toggleCoverMode,
  } = useGame();

  if (!gameState) return null;

  const coverMode = gameState.coverMode;
  const demoMode = gameState.demoMode;

  return (
    <div
      className={`game-shell${coverMode ? ' game-shell--cover' : ''}${demoMode ? ' game-shell--demo' : ''}`}
      data-testid="game-shell"
    >
      {!coverMode && (
        <div className="game-brand">
          <span className="game-brand__eyebrow">AI WORLD SIMULATOR</span>
          <h1 className="game-brand__title">{APP_NAME}</h1>
        </div>
      )}

      <div className="game-toolbar">
        <span className="phase-badge" data-testid="phase-badge">
          {phaseLabel}
        </span>
        <div className="game-toolbar__actions">
          <button type="button" className="toolbar-btn" onClick={toggleDemoMode}>
            {demoMode ? '退出演示' : '演示模式'}
          </button>
          <button type="button" className="toolbar-btn" onClick={toggleCoverMode}>
            {coverMode ? '退出封面' : '封面模式'}
          </button>
        </div>
      </div>

      {!coverMode && <GlobalMetricsBar />}

      <div className="game-body">
        {!coverMode && <AiStatusPanel />}
        <WorldMapPanel
          regions={gameState.world.regions}
          selectedRegion={focusRegion}
          onRegionSelect={setFocusRegion}
          majorFlash={gameState.majorFlash}
        />
        {!coverMode && <StrategyPanel />}
      </div>

      {!coverMode && <EventTimelinePanel />}
    </div>
  );
}
