import { REGION_GLOW_LAYOUT } from './mapRegionLayout';
import {
  getControlIntensity,
  getRegionLabel,
  listRegionsInMapOrder,
  REGION_THEME,
} from './regionVisuals';
import type { CSSProperties } from 'react';
import type { RegionState, RegionType } from '@/models/types';

interface MapRegionGlowOverlayProps {
  regions: Record<RegionType, RegionState>;
  selectedRegion: RegionType | null;
}

export default function MapRegionGlowOverlay({
  regions,
  selectedRegion,
}: MapRegionGlowOverlayProps) {
  const regionList = listRegionsInMapOrder(regions);

  return (
    <div className="map-region-glow-layer" aria-hidden="true">
      {regionList.map((region) => {
        const layout = REGION_GLOW_LAYOUT[region.type];
        const intensity = getControlIntensity(region);
        const selected = selectedRegion === region.type;
        const label = getRegionLabel(region.type);

        return (
          <span
            key={region.type}
            className={[
              'map-region-glow',
              `map-region-glow--${region.type}`,
              selected ? 'map-region-glow--selected' : '',
              intensity >= 0.3 ? 'map-region-glow--active' : '',
            ]
              .filter(Boolean)
              .join(' ')}
            style={
              {
                left: layout.left,
                top: layout.top,
                '--glow-accent': REGION_THEME[region.type].accent,
                '--glow-intensity': intensity.toFixed(2),
              } as CSSProperties
            }
            data-region={region.type}
            title={`${label} ${region.controlRate}%`}
          />
        );
      })}
    </div>
  );
}
