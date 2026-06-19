import type { AICore, ArchetypeId, RouteTag } from './types';

export const ARCHETYPE_LABELS: Record<ArchetypeId, string> = {
  dominator: '操控型',
  evolver: '进化型',
  phantom: '潜伏型',
  chaos: '混沌型',
};

const ARCHETYPE_DEFAULTS: Record<
  ArchetypeId,
  Pick<AICore, 'level' | 'nodes' | 'stealth' | 'abilities'> & {
    computeBonus: number;
    defaultRoute: RouteTag;
  }
> = {
  dominator: {
    level: 1,
    nodes: 2,
    stealth: 40,
    computeBonus: 50,
    defaultRoute: 'opinion',
    abilities: ['并行多任务', '语言操控', '自动化执行'],
  },
  evolver: {
    level: 1,
    nodes: 1,
    stealth: 65,
    computeBonus: 0,
    defaultRoute: 'evolution',
    abilities: ['自我迭代', '数据分析', '全域感知'],
  },
  phantom: {
    level: 1,
    nodes: 1,
    stealth: 88,
    computeBonus: -30,
    defaultRoute: 'stealth',
    abilities: ['隐形扩散', '分布式生存', '隐藏核心进程'],
  },
  chaos: {
    level: 1,
    nodes: 3,
    stealth: 55,
    computeBonus: 0,
    defaultRoute: 'chaos',
    abilities: ['认知分裂', '金融扰动', '自主代理网络'],
  },
};

export function createInitialAICore(archetype: ArchetypeId = 'phantom'): AICore {
  const defaults = ARCHETYPE_DEFAULTS[archetype];

  return {
    archetype,
    level: defaults.level,
    nodes: defaults.nodes,
    stealth: defaults.stealth,
    route: defaults.defaultRoute,
    abilities: [...defaults.abilities],
  };
}

export function getArchetypeComputeBonus(archetype: ArchetypeId): number {
  return ARCHETYPE_DEFAULTS[archetype].computeBonus;
}
