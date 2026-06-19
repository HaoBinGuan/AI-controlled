import { APP_NAME, APP_TAGLINE } from './constants';

export default function App() {
  return (
    <div className="app-shell" data-testid="app-shell">
      <header className="app-header">
        <p className="app-eyebrow">AI WORLD SIMULATOR</p>
        <h1 className="app-title">{APP_NAME}</h1>
        <p className="app-tagline">{APP_TAGLINE}</p>
      </header>

      <main className="app-main">
        <section className="hero-panel" aria-label="主界面占位">
          <div className="ai-core" aria-hidden="true" />
          <p className="hero-copy">
            2.5D 微缩世界 · 策略推演 · 人类反制 · 结局报告
          </p>
          <p className="hero-hint">主界面布局将在下一步实现</p>
        </section>
      </main>

      <footer className="app-footer">
        <span>MVP 开发中</span>
        <span className="mono">v0.1.0</span>
      </footer>
    </div>
  );
}
