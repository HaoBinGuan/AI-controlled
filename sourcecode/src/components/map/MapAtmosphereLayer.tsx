import type { CSSProperties } from 'react';

interface ParticleSpec {
  id: number;
  left: string;
  top: string;
  delay: string;
  duration: string;
  size: string;
  drift: string;
  tone: 'amber' | 'rose' | 'sage' | 'cream';
}

const PARTICLES: ParticleSpec[] = Array.from({ length: 32 }, (_, index) => ({
  id: index,
  left: `${(index * 19 + 11) % 94 + 3}%`,
  top: `${(index * 27 + 17) % 88 + 6}%`,
  delay: `${((index * 1.3) % 14).toFixed(1)}s`,
  duration: `${10 + (index % 7) * 1.8}s`,
  size: `${2 + (index % 3)}px`,
  drift: `${-12 + (index % 9) * 3}px`,
  tone: (['amber', 'rose', 'sage', 'cream'] as const)[index % 4],
}));

export default function MapAtmosphereLayer() {
  return (
    <div className="map-atmosphere" data-testid="map-atmosphere" aria-hidden="true">
      <div className="map-atmosphere__sky" />
      <div className="map-atmosphere__glow map-atmosphere__glow--amber" />
      <div className="map-atmosphere__glow map-atmosphere__glow--rose" />
      <div className="map-atmosphere__glow map-atmosphere__glow--sage" />
      <div className="map-atmosphere__mist" />
      <div className="map-atmosphere__particles">
        {PARTICLES.map((particle) => (
          <span
            key={particle.id}
            className={`map-atmosphere__particle map-atmosphere__particle--${particle.tone}`}
            style={
              {
                left: particle.left,
                top: particle.top,
                width: particle.size,
                height: particle.size,
                animationDelay: particle.delay,
                animationDuration: particle.duration,
                '--particle-drift': particle.drift,
              } as CSSProperties
            }
          />
        ))}
      </div>
      <div className="map-atmosphere__floor-glow" />
      <div className="map-atmosphere__vignette" />
    </div>
  );
}
