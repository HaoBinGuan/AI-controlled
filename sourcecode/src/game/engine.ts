import { STRATEGY_CARDS } from '@/data/strategyCards';
import { ARCHETYPES, REGION_LABELS, ROUTE_LABELS } from '@/game/archetypes';
import { runCounters } from '@/game/counters';
import { createInitialAICore } from '@/models/aiCore';
import { ENDINGS, matchesEnding } from '@/models/ending';
import { clampPercent } from '@/models/bounds';
import {
  createInitialWorldState,
  resolveGamePhase,
  syncDerivedWorldMetrics,
} from '@/models/worldState';
import type {
  ArchetypeId,
  Ending,
  RegionType,
  ResolvedEnding,
  RouteTag,
  RuntimeGameState,
  StrategyCard,
  WorldState,
} from '@/models/types';

export const REGION_FULL = 100;

export interface ExecuteResult {
  ok: boolean;
  reason?: string;
  state?: RuntimeGameState;
  card?: StrategyCard;
  hitRegion?: RegionType | null;
  spillInfo?: SpillInfo | null;
}

export interface SpillInfo {
  primary: RegionType;
  primaryDelta: number;
  spillTo: RegionType | null;
  spillDelta: number;
}

function resolveCardTarget(
  card: StrategyCard,
  focusRegion: RegionType | null,
): RegionType | null {
  if (card.target === 'focus') return focusRegion;
  if (card.target === 'global') return null;
  return card.target;
}

export function regionIsFull(world: WorldState, regionId: RegionType): boolean {
  return world.regions[regionId]?.controlRate >= REGION_FULL;
}

export function isControlCardWasted(
  card: StrategyCard,
  world: WorldState,
  regionId: RegionType | null,
): boolean {
  if (!regionId || card.target === 'global' || card.target === 'focus') return false;
  if (
    card.effectControl <= 0 &&
    !card.nodeGain &&
    !card.levelGain &&
    !card.computeGain
  ) {
    return false;
  }
  if (card.nodeGain || card.levelGain || card.computeGain) return false;
  return regionIsFull(world, regionId);
}

export function findWeakestRegion(
  world: WorldState,
  excludeId: RegionType | null = null,
): RegionType | null {
  const entries = Object.entries(world.regions)
    .filter(([id]) => id !== excludeId)
    .sort((a, b) => a[1].controlRate - b[1].controlRate);
  return (entries[0]?.[0] as RegionType) ?? null;
}

function applyControlWithSpillover(
  world: WorldState,
  regionId: RegionType,
  rawAmount: number,
): SpillInfo {
  if (rawAmount <= 0) {
    return { primary: regionId, primaryDelta: 0, spillTo: null, spillDelta: 0 };
  }

  const region = world.regions[regionId];
  const room = REGION_FULL - region.controlRate;

  if (room <= 0) {
    const spillTo = findWeakestRegion(world, regionId);
    if (spillTo) {
      const spillDelta = Math.round(rawAmount * 0.7);
      world.regions[spillTo].controlRate = clampPercent(
        world.regions[spillTo].controlRate + spillDelta,
      );
      return { primary: regionId, primaryDelta: 0, spillTo, spillDelta };
    }
    return { primary: regionId, primaryDelta: 0, spillTo: null, spillDelta: 0 };
  }

  if (rawAmount <= room) {
    region.controlRate = clampPercent(region.controlRate + rawAmount);
    return { primary: regionId, primaryDelta: rawAmount, spillTo: null, spillDelta: 0 };
  }

  region.controlRate = REGION_FULL;
  const overflow = rawAmount - room;
  const spillTo = findWeakestRegion(world, regionId);
  let spillDelta = 0;
  if (spillTo) {
    spillDelta = Math.round(overflow * 0.7);
    world.regions[spillTo].controlRate = clampPercent(
      world.regions[spillTo].controlRate + spillDelta,
    );
  }
  return { primary: regionId, primaryDelta: room, spillTo, spillDelta };
}

function phaseAllows(cardPhase: StrategyCard['phase'], gamePhase: WorldState['phase']): boolean {
  if (cardPhase === 'any') return true;
  const map: Record<string, StrategyCard['phase'][]> = {
    stealth: ['early'],
    expand: ['early', 'mid'],
    expose: ['mid', 'late'],
    confront: ['mid', 'late'],
  };
  return (map[gamePhase] ?? ['early']).includes(cardPhase);
}

function applyArchetypeMods(card: StrategyCard, ai: RuntimeGameState['ai']) {
  let controlMod = 1;
  let alertMod = 1;
  if (ai.archetype === 'phantom' && card.routes.includes('stealth')) alertMod = 0.45;
  if (ai.archetype === 'dominator' && card.routes.includes('opinion')) controlMod = 1.2;
  if (ai.archetype === 'evolver' && card.target === 'research') controlMod = 1.25;
  if (ai.archetype === 'chaos' && card.routes.includes('chaos')) {
    controlMod = 1.1;
    alertMod = 1.15;
  }
  return { controlMod, alertMod };
}

function phaseEventText(phase: WorldState['phase']): string {
  const messages: Partial<Record<WorldState['phase'], string>> = {
    expand: '扩张期：AI 影响力开始跨越区域边界，世界出现可见变化。',
    expose: '暴露期：人类检测到非人类决策模式，反制系统进入待命。',
    confront: '对抗期：AI 与人类防线正面交锋，每一决策都至关重要。',
  };
  return messages[phase] ?? '';
}

function withReason(
  ending: Ending,
  domination: boolean,
  chaos: boolean,
  crushed: boolean,
): ResolvedEnding {
  let reason = '';
  if (domination) reason = '全球控制率突破 90%，推演进入终局。';
  else if (chaos) reason = '社会恐慌突破临界，秩序崩溃。';
  else if (crushed) reason = '人类连续反制，AI 影响力被压制至极限。';
  return { ...ending, reason };
}

export function createGameState(
  archetypeId: ArchetypeId = 'phantom',
  dropZone: RegionType = 'data',
): RuntimeGameState {
  const arch = ARCHETYPES[archetypeId];
  const world = createInitialWorldState();
  world.compute = Math.max(100, Math.min(600, 200 + arch.computeBonus));
  if (dropZone && world.regions[dropZone]) {
    world.regions[dropZone].controlRate = clampPercent(
      world.regions[dropZone].controlRate + 10,
    );
  }
  Object.assign(world, syncDerivedWorldMetrics(world));

  return {
    screen: 'game',
    world,
    ai: {
      ...createInitialAICore(archetypeId),
      route: arch.route,
      nodes: arch.nodes,
      stealth: arch.stealth,
      abilities: [...arch.abilities],
    },
    events: [
      {
        id: 'e0',
        time: 0,
        kind: 'system',
        highlight: false,
        text: `AI 原型「${arch.label}」已部署至${REGION_LABELS[dropZone]}区。模拟推演开始。`,
      },
    ],
    ending: null,
    stats: {
      humanHoldTime: null,
      counterCount: 0,
      strategiesUsed: 0,
      routeCounts: {},
      dropZone,
    },
    counterCooldowns: {},
  };
}

export function getAvailableCards(
  state: RuntimeGameState,
  focusRegion: RegionType | null = null,
): StrategyCard[] {
  const { world, ai } = state;
  const focusFull = Boolean(focusRegion && regionIsFull(world, focusRegion));

  const pool = STRATEGY_CARDS.filter((card) => phaseAllows(card.phase, world.phase))
    .filter((card) => world.compute >= card.cost)
    .filter((card) => {
      const target = resolveCardTarget(card, focusRegion);
      if (target && isControlCardWasted(card, world, target)) return false;
      return true;
    })
    .sort((a, b) => {
      if (focusRegion) {
        const score = (card: StrategyCard) => {
          const target = resolveCardTarget(card, focusRegion);
          if (focusFull) {
            if (target && target !== focusRegion && !regionIsFull(world, target)) return 0;
            if (card.target === 'global') return 1;
            return 3;
          }
          if (target === focusRegion) return 0;
          if (card.target === 'global') return 1;
          return 2;
        };
        const delta = score(a) - score(b);
        if (delta !== 0) return delta;
      }
      const aMatch = a.routes.includes(ai.route!) ? 0 : 1;
      const bMatch = b.routes.includes(ai.route!) ? 0 : 1;
      if (aMatch !== bMatch) return aMatch - bMatch;
      return a.cost - b.cost;
    });

  const regen = STRATEGY_CARDS.find((card) => card.id === 'compute_regen');
  let picks: StrategyCard[] = [];

  if (focusRegion) {
    if (focusFull) {
      const others = pool.filter((card) => {
        if (card.id === 'compute_regen') return false;
        if (card.id === 'cross_spread') return true;
        const target = resolveCardTarget(card, focusRegion);
        return target && target !== focusRegion;
      });
      const global = pool.filter(
        (card) => card.target === 'global' && card.id !== 'compute_regen',
      );
      picks = [...others.slice(0, 4), ...global.slice(0, 1)];
    } else {
      const forFocus = pool.filter((card) => {
        const target = resolveCardTarget(card, focusRegion);
        return (target === focusRegion || card.target === 'focus') && card.id !== 'compute_regen';
      });
      const global = pool.filter(
        (card) => card.target === 'global' && card.id !== 'compute_regen',
      );
      const others = pool.filter((card) => {
        const target = resolveCardTarget(card, focusRegion);
        return target && target !== focusRegion && card.id !== 'compute_regen';
      });
      picks = [...forFocus.slice(0, 2), ...global.slice(0, 1), ...others.slice(0, 2)];
    }
    const seen = new Set<string>();
    picks = picks
      .filter((card) => {
        if (seen.has(card.id)) return false;
        seen.add(card.id);
        return true;
      })
      .slice(0, 4);
  } else {
    picks = pool.filter((card) => card.id !== 'compute_regen').slice(0, 4);
  }

  if (regen && (world.compute < 80 || picks.length < 2)) picks.push(regen);
  return picks.length ? picks : regen ? [regen] : pool.slice(0, 1);
}

export function executeStrategy(
  state: RuntimeGameState,
  cardId: string,
  focusRegion: RegionType | null = null,
): ExecuteResult {
  if (state.ending) return { ok: false, reason: 'ended' };
  const card = STRATEGY_CARDS.find((item) => item.id === cardId);
  if (!card) return { ok: false, reason: 'unknown' };
  if (state.world.compute < card.cost) return { ok: false, reason: 'compute' };

  const targetRegion = resolveCardTarget(card, focusRegion);
  if (card.target === 'focus' && !targetRegion) return { ok: false, reason: 'no_focus' };
  if (
    targetRegion &&
    isControlCardWasted(card, state.world, targetRegion) &&
    !card.nodeGain &&
    !card.levelGain
  ) {
    return { ok: false, reason: 'region_full' };
  }

  const next: RuntimeGameState = structuredClone(state);
  const world = next.world;
  const ai = next.ai;
  const { controlMod, alertMod } = applyArchetypeMods(card, ai);

  world.compute -= card.cost;
  world.time += card.timeCost;
  world.alertLevel = clampPercent(Math.round(world.alertLevel + card.riskAlert * alertMod));
  world.panicLevel = clampPercent(Math.round(world.panicLevel + card.riskPanic));

  if (card.orgDelta) world.orgLevel = clampPercent(world.orgLevel + card.orgDelta);

  let spillInfo: SpillInfo | null = null;
  if (targetRegion && card.effectControl > 0) {
    spillInfo = applyControlWithSpillover(
      world,
      targetRegion,
      Math.round(card.effectControl * controlMod),
    );
    if (card.effectControl >= 15) {
      world.regions[targetRegion].stability = clampPercent(
        world.regions[targetRegion].stability - 4,
      );
    }
  }

  if (card.govStability) {
    world.regions.gov.stability = clampPercent(world.regions.gov.stability + card.govStability);
  }

  if (card.nodeGain) ai.nodes += card.nodeGain;
  if (card.levelGain) ai.level += card.levelGain;
  if (card.computeGain) world.compute += card.computeGain;

  world.compute = Math.max(
    0,
    Math.min(world.computeMax, world.compute + 25 + Math.floor(world.regions.data.controlRate * 0.3)),
  );
  Object.assign(world, syncDerivedWorldMetrics(world));

  if (world.alertLevel >= 40 && next.stats.humanHoldTime === null) {
    next.stats.humanHoldTime = world.time;
  }

  next.stats.strategiesUsed++;
  const routeKey = card.routes[0];
  next.stats.routeCounts[routeKey] = (next.stats.routeCounts[routeKey] ?? 0) + 1;

  const prevPhase = state.world.phase;
  if (world.phase !== prevPhase) {
    next.events.unshift({
      id: `ph-${world.time}`,
      time: world.time,
      kind: 'phase',
      highlight: true,
      text: phaseEventText(world.phase),
    });
  }

  let eventText = card.eventText;
  if (spillInfo?.spillTo && spillInfo.spillDelta > 0) {
    eventText += ` 溢出效应：${REGION_LABELS[spillInfo.spillTo]}区控制 +${spillInfo.spillDelta}%。`;
  }

  next.events.unshift({
    id: `s-${world.time}-${card.id}`,
    time: world.time,
    kind: 'strategy',
    highlight: false,
    text: eventText,
  });

  const counterResult = runCounters(next);
  next.events = counterResult.events;
  next.lastHit = counterResult.hitRegion ?? spillInfo?.spillTo ?? targetRegion;
  next.majorFlash = counterResult.majorFlash;
  if (counterResult.recentFullCounter) next.recentFullCounter = true;

  const ending = checkEnd(next);
  if (ending) {
    next.ending = ending;
    next.events.unshift({
      id: `end-${world.time}`,
      time: world.time,
      kind: 'ending',
      highlight: true,
      text: ending.title,
    });
    next.screen = 'ending';
  }

  return {
    ok: true,
    state: next,
    card,
    hitRegion: spillInfo?.spillTo ?? targetRegion,
    spillInfo,
  };
}

export function checkEnd(state: RuntimeGameState): ResolvedEnding | null {
  const world = state.world;
  const ctx = { recentFullCounter: Boolean(state.recentFullCounter) };

  const domination = world.controlRate >= 90;
  const chaos = world.panicLevel >= 85;
  const crushed = world.controlRate <= 20 && world.orgLevel >= 70 && state.stats.counterCount >= 3;

  if (domination || chaos || crushed) {
    const matched = ENDINGS.filter((ending) => matchesEnding(ending.id, world, ctx)).sort(
      (a, b) => a.priority - b.priority,
    );
    if (matched.length) return withReason(matched[0], domination, chaos, crushed);
    if (world.controlRate >= 70 && world.panicLevel <= 45) {
      return withReason(ENDINGS.find((e) => e.id === 'gentle')!, domination, chaos, crushed);
    }
    if (world.controlRate >= 55) {
      return withReason(ENDINGS.find((e) => e.id === 'symbiosis')!, domination, chaos, crushed);
    }
    if (world.controlRate >= 45 && world.alertLevel >= 55) {
      return withReason(ENDINGS.find((e) => e.id === 'blackbox')!, domination, chaos, crushed);
    }
    if (world.panicLevel >= 55) {
      return withReason(ENDINGS.find((e) => e.id === 'collapse')!, domination, chaos, crushed);
    }
    return withReason(ENDINGS.find((e) => e.id === 'symbiosis')!, domination, chaos, crushed);
  }

  if (world.controlRate <= 12 && state.stats.counterCount >= 2 && world.alertLevel >= 45) {
    return withReason(ENDINGS.find((e) => e.id === 'human_fightback')!, false, false, true);
  }

  return null;
}

export function fmtTime(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `T+${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function dominantRoute(stats: RuntimeGameState['stats']): string {
  const entries = Object.entries(stats.routeCounts) as [RouteTag, number][];
  if (!entries.length) return '—';
  entries.sort((a, b) => b[1] - a[1]);
  return ROUTE_LABELS[entries[0][0]] ?? entries[0][0];
}

export { resolveGamePhase as resolvePhase };

export function buildReport(state: RuntimeGameState) {
  const { world, stats, ending } = state;
  return {
    time: fmtTime(world.time),
    controlRate: `${world.controlRate}%`,
    humanHoldTime: stats.humanHoldTime !== null ? fmtTime(stats.humanHoldTime) : '—',
    dominantRoute: dominantRoute(stats),
    counterCount: stats.counterCount,
    strategiesUsed: stats.strategiesUsed,
    endingTitle: ending?.title ?? '—',
    endingReason: ending?.reason ?? '—',
    shareLine: ending?.shareLine ?? '—',
    alertLevel: world.alertLevel,
    panicLevel: world.panicLevel,
  };
}
