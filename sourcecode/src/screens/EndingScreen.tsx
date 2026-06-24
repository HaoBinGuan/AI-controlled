import { buildReport } from '@/game/engine';
import { useGame } from '@/game/GameProvider';

export default function EndingScreen() {
  const { gameState, restart } = useGame();
  if (!gameState?.ending) return null;

  const report = buildReport(gameState);

  return (
    <section className="flow-screen flow-screen--ending" data-testid="ending-screen">
      <h2 className="flow-screen__heading">AI 接管报告</h2>
      <p className="ending-title">{gameState.ending.title}</p>
      <p className="ending-reason">{gameState.ending.reason}</p>
      <p className="ending-desc">{gameState.ending.description}</p>

      <dl className="report-grid">
        <ReportRow label="推演用时" value={report.time} />
        <ReportRow label="最终控制率" value={report.controlRate} />
        <ReportRow label="人类坚持" value={report.humanHoldTime} />
        <ReportRow label="主路线" value={report.dominantRoute} />
        <ReportRow label="人类反制" value={`${report.counterCount} 次`} />
        <ReportRow label="策略执行" value={`${report.strategiesUsed} 次`} />
      </dl>

      <blockquote className="ending-share">{gameState.ending.shareLine}</blockquote>

      <button type="button" className="flow-btn flow-btn--primary" onClick={restart}>
        再来一局
      </button>
    </section>
  );
}

function ReportRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="report-row">
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}
