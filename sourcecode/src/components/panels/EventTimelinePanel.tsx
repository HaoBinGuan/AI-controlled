import { MOCK_EVENTS } from '@/data/mockGameLayout';

export default function EventTimelinePanel() {
  return (
    <footer className="game-timeline" aria-label="事件时间线">
      <h2 className="panel-title">事件时间线</h2>
      <ul className="timeline-list">
        {MOCK_EVENTS.map((event) => (
          <li
            key={`${event.time}-${event.text}`}
            className={event.highlight ? 'timeline-item timeline-item--alert' : 'timeline-item'}
          >
            <span className="timeline-time">[{event.time}]</span>
            <span className="timeline-text">{event.text}</span>
          </li>
        ))}
      </ul>
    </footer>
  );
}
