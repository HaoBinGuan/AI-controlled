import { describe, expect, it } from 'vitest';
import {
  CONTROLLED_THRESHOLD,
  isLinkActive,
  isRegionControlled,
  isRegionDefense,
} from './regionVisuals';
import { createInitialRegions } from '@/models/region';

describe('regionVisuals', () => {
  it('uses a documented control threshold for visual takeover', () => {
    const regions = createInitialRegions();
    expect(CONTROLLED_THRESHOLD).toBe(30);
    expect(isRegionControlled({ ...regions.media, controlRate: 29 })).toBe(false);
    expect(isRegionControlled({ ...regions.media, controlRate: 30 })).toBe(true);
  });

  it('treats government as defense zone while resistance remains high', () => {
    const regions = createInitialRegions();
    expect(isRegionDefense(regions.gov)).toBe(true);
    expect(
      isRegionDefense({ ...regions.gov, controlRate: 25, resistance: 60 }),
    ).toBe(false);
  });

  it('activates links when either endpoint is controlled', () => {
    const regions = createInitialRegions();
    const controlledMedia = { ...regions.media, controlRate: 55 };

    expect(isLinkActive(regions.media, regions.finance)).toBe(false);
    expect(isLinkActive(controlledMedia, regions.finance)).toBe(true);
  });
});
