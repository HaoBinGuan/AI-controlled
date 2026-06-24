import { useGame } from '@/game/GameProvider';
import { fmtTime } from '@/game/engine';

export default function EventTimelinePanel() {
  const { gameState } = useGame();
  if (!gameState) return null;

  return (
    <footer className="game-timeline" aria-label="事件时间线">
      <h2 className="panel-title">事件时间线</h2>
      <ul className="timeline-list">
        {gameState.events.map((event) => (
          <li
            key={event.id}
            className={event.highlight ? 'timeline-item timeline-item--alert' : 'timeline-item'}
            data-kind={event.kind}
          >
            <span className="timeline-time">[{fmtTime(event.time)}]</span>
            <span className="timeline-text">{event.text}</span>
          </li>
        ))}
      </ul>
    </footer>
  );
}
