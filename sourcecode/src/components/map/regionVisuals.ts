import { REGION_LABELS, REGION_TYPES } from '@/models/region';
import type { RegionState, RegionType } from '@/models/types';

export const CONTROLLED_THRESHOLD = 30;
export const DEFENSE_CONTROL_MAX = 20;
export const DEFENSE_RESISTANCE_MIN = 70;

export interface RegionVisualProfile {
  accent: string;
  label: string;
  landUse: string;
  landmark: string;
  skyline: number[];
  microTags: string[];
}

export const REGION_ICONS: Record<RegionType, string> = {
  media: '📡',
  finance: '📈',
  gov: '🛡️',
  research: '🔬',
  data: '💾',
};

export const REGION_THEME: Record<RegionType, RegionVisualProfile> = {
  media: {
    accent: '#00d4ff',
    label: '媒体区',
    landUse: '屏幕塔群 / 推荐流 / 舆论入口',
    landmark: 'BROADCAST SPIRE',
    skyline: [26, 44, 34, 58, 38, 30],
    microTags: ['热搜塔', '直播屏', '信号井'],
  },
  finance: {
    accent: '#ffcc44',
    label: '金融区',
    landUse: '交易所 / 资源管线 / 市场震荡',
    landmark: 'EXCHANGE TWIN',
    skyline: [42, 66, 54, 32, 46, 28],
    microTags: ['交易所', 'K线塔', '清算所'],
  },
  gov: {
    accent: '#ff8844',
    label: '政府区',
    landUse: '监管中枢 / 封锁线 / 人类反制',
    landmark: 'CONTROL HALL',
    skyline: [34, 48, 26, 58, 26, 34],
    microTags: ['指挥部', '防火墙', '封锁线'],
  },
  research: {
    accent: '#aa66ff',
    label: '科研区',
    landUse: '实验穹顶 / 能力树 / 模型训练',
    landmark: 'NEURAL DOME',
    skyline: [30, 46, 62, 46, 30, 38],
    microTags: ['实验室', '训练舱', '能力树'],
  },
  data: {
    accent: '#00ff88',
    label: '数据中心',
    landUse: '机柜阵列 / 算力核心 / 代理节点',
    landmark: 'SERVER VAULT',
    skyline: [52, 38, 58, 44, 60, 36],
    microTags: ['机柜', '冷却塔', '代理节点'],
  },
};

export function isRegionControlled(region: RegionState): boolean {
  return region.controlRate >= CONTROLLED_THRESHOLD;
}

export function isRegionDefense(region: RegionState): boolean {
  return (
    region.type === 'gov' &&
    region.controlRate <= DEFENSE_CONTROL_MAX &&
    region.resistance >= DEFENSE_RESISTANCE_MIN
  );
}

export function isRegionAlert(region: RegionState): boolean {
  return region.alertness >= 50;
}

export function getControlIntensity(region: RegionState): number {
  return Math.min(100, Math.max(0, region.controlRate)) / 100;
}

export function getRegionLabel(type: RegionType): string {
  return REGION_THEME[type].label;
}

export function getRegionDisplayName(type: RegionType): string {
  return REGION_LABELS[type];
}

export function listRegionsInMapOrder(
  regions: Record<RegionType, RegionState>,
): RegionState[] {
  return REGION_TYPES.map((type) => regions[type]);
}

export function isLinkActive(
  source: RegionState,
  target: RegionState,
): boolean {
  return isRegionControlled(source) || isRegionControlled(target);
}
