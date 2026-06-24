import { useEffect, useState } from 'react';
import { INTRO_LINES } from '@/game/archetypes';
import { useGame } from '@/game/GameProvider';
import { APP_NAME } from '@/constants';

export default function IntroScreen() {
  const { finishIntro } = useGame();
  const [lineIndex, setLineIndex] = useState(0);

  useEffect(() => {
    if (lineIndex >= INTRO_LINES.length) {
      finishIntro();
      return undefined;
    }
    const delay = lineIndex === 0 ? 1200 : 900;
    const timer = window.setTimeout(() => setLineIndex((i) => i + 1), delay);
    return () => window.clearTimeout(timer);
  }, [lineIndex, finishIntro]);

  return (
    <section className="flow-screen flow-screen--intro" data-testid="intro-screen">
      <div className="flow-screen__vignette" aria-hidden="true" />
      <p className="flow-screen__eyebrow">AI WORLD SIMULATOR</p>
      <h1 className="flow-screen__title">{APP_NAME}</h1>
      <div className="intro-lines">
        {INTRO_LINES.slice(0, lineIndex + 1).map((line, index) => (
          <p key={line} className={`intro-line${index === lineIndex ? ' intro-line--active' : ''}`}>
            {line}
          </p>
        ))}
      </div>
      <button type="button" className="flow-btn flow-btn--ghost" onClick={finishIntro}>
        跳过开场
      </button>
    </section>
  );
}
