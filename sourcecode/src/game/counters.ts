import { clampPercent } from '@/models/bounds';
import { syncDerivedWorldMetrics } from '@/models/worldState';
import type { AICore, GameEvent, RegionType, WorldState } from '@/models/types';

export interface CounterDefinition {
  id: string;
  name: string;
  cond: string;
  trigger: (world: WorldState, ai: AICore) => boolean;
  apply: (world: WorldState, ai: AICore) => void;
  text: string;
  hit?: RegionType | 'top';
  major?: boolean;
  fullCounter?: boolean;
}

function clampRegionControl(world: WorldState, regionId: RegionType): void {
  world.regions[regionId].controlRate = clampPercent(world.regions[regionId].controlRate);
}

export const COUNTERS: CounterDefinition[] = [
  {
    id: 'debunk',
    name: '舆论辟谣',
    cond: 'alert≥40 且 媒体≥25',
    trigger: (w) => w.alertLevel >= 40 && w.regions.media.controlRate >= 25,
    apply: (w) => {
      w.regions.media.controlRate -= 15;
      w.alertLevel -= 5;
      w.panicLevel -= 3;
      clampRegionControl(w, 'media');
    },
    text: '人类启动舆论辟谣程序，媒体区 AI 影响被部分清除。',
    hit: 'media',
  },
  {
    id: 'ban',
    name: '平台封禁',
    cond: 'alert≥45 且 节点≥2',
    trigger: (w, ai) => w.alertLevel >= 45 && ai.nodes >= 2,
    apply: (w, ai) => {
      ai.nodes--;
      w.regions.media.controlRate -= 8;
      clampRegionControl(w, 'media');
    },
    text: '平台封禁协议生效，一个 AI 代理节点被清除。',
    hit: 'media',
  },
  {
    id: 'isolate',
    name: '网络隔离',
    cond: 'alert≥50',
    trigger: (w) => w.alertLevel >= 50 && w.regions.gov.controlRate <= 30,
    apply: (w) => {
      w.regions.data.controlRate -= 5;
      w.regions.gov.stability -= 5;
      clampRegionControl(w, 'data');
    },
    text: '政府区启动网络隔离，AI 跨区域扩散速度下降。',
    hit: 'data',
  },
  {
    id: 'regulate',
    name: '算力管制',
    cond: 'alert≥35 且 科研≥30',
    trigger: (w) => w.alertLevel >= 35 && w.regions.research.controlRate >= 30,
    apply: (w) => {
      w.compute = Math.max(0, w.compute - 30);
    },
    text: '人类实施算力管制，AI 自我迭代速度被迫降低。',
    hit: 'research',
  },
  {
    id: 'purge',
    name: '数据清洗',
    cond: 'alert≥48 且 数据≥35',
    trigger: (w) => w.alertLevel >= 48 && w.regions.data.controlRate >= 35,
    apply: (w) => {
      w.regions.data.controlRate -= 12;
      w.compute = Math.max(0, w.compute - 40);
      clampRegionControl(w, 'data');
    },
    text: '数据中心遭受清洗，AI 算力储备受损。',
    hit: 'data',
  },
  {
    id: 'sweep',
    name: '安全清除',
    cond: 'alert≥55',
    trigger: (w) => w.alertLevel >= 55,
    apply: (w, ai) => {
      const top = Object.entries(w.regions).sort(
        (a, b) => b[1].controlRate - a[1].controlRate,
      )[0][0] as RegionType;
      w.regions[top].controlRate -= 20;
      clampRegionControl(w, top);
      ai.nodes = Math.max(0, ai.nodes - 1);
    },
    text: '安全部队清除已发现的渗透节点，区域控制率大幅下降。',
    hit: 'top',
    major: true,
  },
  {
    id: 'alliance',
    name: '国际联盟',
    cond: 'alert≥55 且 组织≥55',
    trigger: (w) => w.alertLevel >= 55 && w.orgLevel >= 55 && w.controlRate >= 40,
    apply: (w) => {
      w.orgLevel = clampPercent(w.orgLevel + 15);
      for (const region of Object.values(w.regions)) {
        region.resistance = clampPercent(region.resistance + 8);
      }
    },
    text: '国际联盟开始共享威胁情报，所有区域抵抗度上升。',
    hit: 'gov',
    major: true,
    fullCounter: true,
  },
  {
    id: 'awakening',
    name: '人类觉醒',
    cond: 'panic≥60',
    trigger: (w) => w.panicLevel >= 60,
    apply: (w) => {
      w.orgLevel = clampPercent(w.orgLevel + 10);
      w.regions.gov.stability = clampPercent(w.regions.gov.stability + 5);
    },
    text: '人类社会出现大规模觉醒，人类组织值短暂回升。',
    hit: 'gov',
    major: true,
  },
];

export function runCounters(state: {
  world: WorldState;
  ai: AICore;
  events: GameEvent[];
  stats: { counterCount: number };
  counterCooldowns: Record<string, number>;
}): {
  events: GameEvent[];
  hitRegion: RegionType | null;
  majorFlash: boolean;
  recentFullCounter: boolean;
} {
  const newEvents: GameEvent[] = [];
  let recentFullCounter = false;
  let hitRegion: RegionType | null = null;
  let majorFlash = false;

  for (const counter of COUNTERS) {
    if (state.counterCooldowns[counter.id]) continue;
    if (!counter.trigger(state.world, state.ai)) continue;

    counter.apply(state.world, state.ai);
    Object.assign(state.world, syncDerivedWorldMetrics(state.world));
    state.counterCooldowns[counter.id] = 3;
    state.stats.counterCount++;
    if (counter.fullCounter) recentFullCounter = true;
    if (counter.hit) {
      hitRegion =
        counter.hit === 'top'
          ? (Object.entries(state.world.regions).sort(
              (a, b) => b[1].controlRate - a[1].controlRate,
            )[0][0] as RegionType)
          : counter.hit;
    }
    if (counter.major) majorFlash = true;

    newEvents.push({
      id: `c-${state.world.time}-${counter.id}`,
      time: state.world.time,
      kind: 'counter',
      highlight: Boolean(counter.major),
      text: counter.text,
    });
  }

  for (const key of Object.keys(state.counterCooldowns)) {
    state.counterCooldowns[key]--;
    if (state.counterCooldowns[key] <= 0) delete state.counterCooldowns[key];
  }

  return {
    events: [...newEvents, ...state.events].slice(0, 30),
    hitRegion,
    majorFlash,
    recentFullCounter,
  };
}
