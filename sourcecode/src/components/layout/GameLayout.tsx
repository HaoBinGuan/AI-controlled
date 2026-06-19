import GlobalMetricsBar from '@/components/hud/GlobalMetricsBar';
import WorldMapPanel from '@/components/map/WorldMapPanel';
import AiStatusPanel from '@/components/panels/AiStatusPanel';
import EventTimelinePanel from '@/components/panels/EventTimelinePanel';
import StrategyPanel from '@/components/panels/StrategyPanel';
import { APP_NAME } from '@/constants';

export default function GameLayout() {
  return (
    <div className="game-shell" data-testid="game-shell">
      <div className="game-brand">
        <span className="game-brand__eyebrow">AI WORLD SIMULATOR</span>
        <h1 className="game-brand__title">{APP_NAME}</h1>
      </div>

      <GlobalMetricsBar />

      <div className="game-body">
        <AiStatusPanel />
        <WorldMapPanel />
        <StrategyPanel />
      </div>

      <EventTimelinePanel />
    </div>
  );
}
