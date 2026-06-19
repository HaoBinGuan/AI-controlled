import { useState } from 'react';
import { WORLD_MAP_BG_VIDEO_PATH } from './worldMapAssets';

export default function MapBackgroundVideo() {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div className="game-map__bg-fallback" data-testid="map-background-fallback" aria-hidden="true" />
    );
  }

  return (
    <div className="game-map__bg-video-wrap">
      <video
        className="game-map__bg-video"
        data-testid="map-background-video"
        src={WORLD_MAP_BG_VIDEO_PATH}
        autoPlay
        loop
        muted
        playsInline
        preload="auto"
        aria-hidden="true"
        onError={() => setFailed(true)}
      />
      <div className="game-map__bg-video-mask" aria-hidden="true" />
    </div>
  );
}
