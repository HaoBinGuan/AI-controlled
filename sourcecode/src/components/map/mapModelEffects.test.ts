import { describe, expect, it } from 'vitest';
import { computeRegionEmissiveBlend, getRegionLightIntensity } from './mapModelEffects';
import { createInitialRegions } from '@/models/region';

describe('mapModelEffects', () => {
  it('blends region accent colors by control rate', () => {
    const regions = createInitialRegions();
    regions.data = { ...regions.data, controlRate: 60 };

    const blend = computeRegionEmissiveBlend(regions, null);
    expect(blend.intensity).toBeGreaterThan(0.2);
    expect(blend.emissive.g).toBeGreaterThan(0);
  });

  it('boosts emissive intensity for selected regions', () => {
    const regions = createInitialRegions();
    const base = computeRegionEmissiveBlend(regions, null).intensity;
    const selected = computeRegionEmissiveBlend(regions, 'media').intensity;

    expect(selected).toBeGreaterThan(base);
  });

  it('increases point light intensity when region is selected', () => {
    const regions = createInitialRegions();
    const media = regions.media;

    expect(getRegionLightIntensity(media, 'media')).toBeGreaterThan(
      getRegionLightIntensity(media, null),
    );
  });
});
