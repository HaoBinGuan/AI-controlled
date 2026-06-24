import { REGION_LABELS } from '@/game/archetypes';
import { useGame } from '@/game/GameProvider';
import type { RegionType } from '@/models/types';

const DROP_ZONES: RegionType[] = ['media', 'finance', 'gov', 'research', 'data'];

export default function DropScreen() {
  const { selectedDrop, selectDrop, startGame } = useGame();

  return (
    <section className="flow-screen flow-screen--drop" data-testid="drop-screen">
      <h2 className="flow-screen__heading">选择初始落点</h2>
      <p className="flow-screen__hint">AI 将从选定区域开始渗透</p>
      <div className="drop-grid">
        {DROP_ZONES.map((zone) => (
          <button
            key={zone}
            type="button"
            className={`drop-card${selectedDrop === zone ? ' drop-card--selected' : ''}`}
            onClick={() => selectDrop(zone)}
          >
            {REGION_LABELS[zone]}区
          </button>
        ))}
      </div>
      <button
        type="button"
        className="flow-btn flow-btn--primary"
        disabled={!selectedDrop}
        onClick={startGame}
      >
        启动模拟
      </button>
    </section>
  );
}
