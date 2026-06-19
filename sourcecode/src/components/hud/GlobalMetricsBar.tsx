import { MOCK_METRICS } from '@/data/mockGameLayout';

export default function GlobalMetricsBar() {
  const m = MOCK_METRICS;

  return (
    <header className="game-hud" aria-label="全局指标">
      <Metric label="控制率" value={`${m.controlRate}%`} tone="ai" />
      <Metric
        label="警觉值"
        value={m.alertTrend === 'up' ? `${m.alertLevel}↑` : `${m.alertLevel}`}
        tone="warn"
      />
      <Metric label="恐慌值" value={String(m.panicLevel)} tone="default" />
      <Metric label="算力" value={String(m.compute)} tone="ai" />
      <Metric label="组织值" value={String(m.orgLevel)} tone="good" />
      <Metric label="时间" value={`T+${m.time}`} tone="ai" />
    </header>
  );
}

function Metric({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone: 'ai' | 'warn' | 'good' | 'default';
}) {
  return (
    <div className="metric" data-tone={tone}>
      <span className="metric-label">{label}</span>
      <span className="metric-value">{value}</span>
    </div>
  );
}
