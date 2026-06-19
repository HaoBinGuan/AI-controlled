import {
  getControlIntensity,
  getRegionDisplayName,
  getRegionLabel,
  isRegionAlert,
  isRegionControlled,
  isRegionDefense,
  REGION_ICONS,
  REGION_THEME,
} from './regionVisuals';
import type { CSSProperties } from 'react';
import type { RegionState } from '@/models/types';

interface MapRegionProps {
  region: RegionState;
  selected?: boolean;
  onSelect?: (type: RegionState['type']) => void;
}

export default function MapRegion({ region, selected = false, onSelect }: MapRegionProps) {
  const controlled = isRegionControlled(region);
  const defense = isRegionDefense(region);
  const alert = isRegionAlert(region);
  const intensity = getControlIntensity(region);
  const theme = REGION_THEME[region.type];
  const label = getRegionLabel(region.type);
  const displayName = getRegionDisplayName(region.type);
  const statusLabel = defense
    ? '人类反制中枢'
    : controlled
      ? 'AI 覆盖中'
      : '未完全接管';

  return (
    <button
      type="button"
      className={[
        'map-region',
        `map-region--${region.type}`,
        controlled ? 'map-region--controlled' : '',
        defense ? 'map-region--defense' : '',
        alert ? 'map-region--alert' : '',
        selected ? 'map-region--selected' : '',
      ]
        .filter(Boolean)
        .join(' ')}
      style={
        {
          '--region-accent': theme.accent,
          '--region-intensity': intensity.toFixed(2),
        } as CSSProperties
      }
      data-region={region.type}
      data-controlled={controlled ? 'true' : 'false'}
      data-selected={selected ? 'true' : 'false'}
      data-intensity={intensity.toFixed(2)}
      data-landmark={theme.landmark}
      aria-label={`${label}，控制率 ${region.controlRate}%`}
      aria-pressed={selected}
      onClick={() => onSelect?.(region.type)}
    >
      <span className="map-region__base" aria-hidden="true" />
      <span className="map-region__district" aria-hidden="true">
        <span className="map-region__roads" />
        <span className="map-region__skyline">
          {theme.skyline.map((height, index) => (
            <span
              // The skyline is decorative, so a stable index is sufficient.
              key={`${theme.landmark}-${index}`}
              className="map-region__building"
              style={{ '--building-height': `${height}px` } as CSSProperties}
            />
          ))}
        </span>
        <span className="map-region__landmark">{theme.landmark}</span>
      </span>
      <span className="map-region__readout">
        <span className="map-region__icon" aria-hidden="true">
          {REGION_ICONS[region.type]}
        </span>
        <span className="map-region__name">{displayName}</span>
        <span className="map-region__value">{region.controlRate}%</span>
      </span>
      <span className="map-region__landuse">{theme.landUse}</span>
      <span className="map-region__micro-tags" aria-hidden="true">
        {theme.microTags.map((tag) => (
          <span key={tag} className="map-region__micro-tag">
            {tag}
          </span>
        ))}
      </span>
      <span className="map-region__status">{statusLabel}</span>
      <span className="map-region__stats">
        <span
          className="map-region__bar map-region__bar--control"
          style={{ width: `${region.controlRate}%` }}
          aria-label={`控制率 ${region.controlRate}%`}
        />
        <span
          className="map-region__bar map-region__bar--stability"
          style={{ width: `${region.stability}%` }}
          aria-label={`稳定度 ${region.stability}%`}
        />
      </span>
    </button>
  );
}
