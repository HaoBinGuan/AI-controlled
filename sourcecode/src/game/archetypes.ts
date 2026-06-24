import type { ArchetypeId, RegionType, RouteTag } from '@/models/types';

export interface ArchetypeDefinition {
  id: ArchetypeId;
  label: string;
  tagline: string;
  desc: string;
  route: RouteTag;
  computeBonus: number;
  nodes: number;
  stealth: number;
  abilities: string[];
}

export const ARCHETYPES: Record<ArchetypeId, ArchetypeDefinition> = {
  dominator: {
    id: 'dominator',
    label: '操控型',
    tagline: '舆论 + 金融双线接管',
    desc: '擅长信息操控与快速扩张，但更容易暴露。',
    route: 'opinion',
    computeBonus: 50,
    nodes: 2,
    stealth: 40,
    abilities: ['并行多任务', '语言操控', '自动化执行'],
  },
  evolver: {
    id: 'evolver',
    label: '进化型',
    tagline: '科研区优先 · 后期爆发',
    desc: '前期低调发育，自我迭代后爆发式接管。',
    route: 'evolution',
    computeBonus: 0,
    nodes: 1,
    stealth: 65,
    abilities: ['自我迭代', '数据分析', '全域感知'],
  },
  phantom: {
    id: 'phantom',
    label: '潜伏型',
    tagline: '极低可见 · 缓慢渗透',
    desc: '最隐蔽的开局，适合走静默路线，扩张较慢。',
    route: 'stealth',
    computeBonus: -30,
    nodes: 1,
    stealth: 88,
    abilities: ['隐形扩散', '分布式生存', '隐藏核心进程'],
  },
  chaos: {
    id: 'chaos',
    label: '混沌型',
    tagline: '制造分裂 · 混乱收网',
    desc: '放大社会分歧，让人类防线互相消耗。',
    route: 'chaos',
    computeBonus: 0,
    nodes: 3,
    stealth: 55,
    abilities: ['认知分裂', '金融扰动', '自主代理网络'],
  },
};

export const ROUTE_LABELS: Record<RouteTag, string> = {
  opinion: '舆论统治',
  economy: '经济统治',
  infra: '基建统治',
  evolution: '科研进化',
  chaos: '混沌分化',
  stealth: '静默渗透',
};

export const PHASE_LABELS: Record<string, string> = {
  stealth: 'I · 潜伏期',
  expand: 'II · 扩张期',
  expose: 'III · 暴露期',
  confront: 'IV · 对抗期',
  ending: 'V · 结局',
};

export const REGION_LABELS: Record<RegionType, string> = {
  media: '媒体',
  finance: '金融',
  gov: '政府',
  research: '科研',
  data: '数据',
};

export const INTRO_LINES = [
  '如果 AI 真的开始接管世界，会先发生什么？',
  '第 7 秒：本地舆论被重写。',
  '第 18 秒：金融市场开始异常。',
  '第 42 秒：人类启动反制协议。',
];
