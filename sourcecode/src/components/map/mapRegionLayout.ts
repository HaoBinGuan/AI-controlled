import type { RegionType } from '@/models/types';

export interface RegionScreenAnchor {
  left: string;
  top: string;
}

/** 与 Tripo 五区星形布局对应的屏幕锚点（viewport 百分比） */
export const REGION_GLOW_LAYOUT: Record<RegionType, RegionScreenAnchor> = {
  media: { left: '50%', top: '16%' },
  finance: { left: '16%', top: '46%' },
  research: { left: '84%', top: '46%' },
  gov: { left: '28%', top: '78%' },
  data: { left: '72%', top: '78%' },
};

/** 模型局部空间中的区域光位（相对中心） */
export const REGION_LIGHT_OFFSETS: Record<RegionType, [number, number, number]> = {
  media: [0, 2.4, -2.1],
  finance: [-3.1, 0.5, -0.4],
  research: [3.1, 0.5, -0.4],
  gov: [-2.0, -0.3, 2.2],
  data: [2.0, -0.3, 2.2],
};
