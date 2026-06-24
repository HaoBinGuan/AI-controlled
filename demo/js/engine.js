import {
  STRATEGY_CARDS, COUNTERS, ENDINGS, ARCHETYPES, clamp, avgStability,
} from './data.js';

const REGION_TYPES = ['media', 'finance', 'gov', 'research', 'data'];

const INITIAL_REGIONS = {
  media:    { controlRate:8,  stability:75, alertness:25, resistance:30, strategicValue:5 },
  finance:  { controlRate:5,  stability:85, alertness:15, resistance:40, strategicValue:4 },
  gov:      { controlRate:2,  stability:95, alertness:35, resistance:85, strategicValue:5 },
  research: { controlRate:6,  stability:80, alertness:12, resistance:25, strategicValue:4 },
  data:     { controlRate:12, stability:88, alertness:18, resistance:35, strategicValue:5 },
};

function calcControlRate(regions) {
  let sum = 0, weight = 0;
  for (const r of Object.values(regions)) {
    sum += r.controlRate * r.strategicValue;
    weight += r.strategicValue;
  }
  return weight ? Math.round(sum / weight) : 0;
}

function calcComputeMax(regions) {
  return clamp(300 + regions.data.controlRate * 15 + regions.research.controlRate * 5, 300, 800);
}

export function resolvePhase(world) {
  if (world.controlRate >= 75 || world.alertLevel >= 70) return 'confront';
  if (world.controlRate >= 55 || world.alertLevel >= 40) return 'expose';
  if (world.controlRate >= 30 || world.time >= 120) return 'expand';
  return 'stealth';
}

function syncWorld(world) {
  world.controlRate = calcControlRate(world.regions);
  world.computeMax = calcComputeMax(world.regions);
  world.compute = Math.min(world.compute, world.computeMax);
  world.phase = resolvePhase(world);
  return world;
}

export function createInitialWorld() {
  const regions = {};
  for (const t of REGION_TYPES) {
    regions[t] = { type: t, ...INITIAL_REGIONS[t] };
  }
  return syncWorld({
    time: 0, controlRate: 0, alertLevel: 8, panicLevel: 3,
    compute: 200, computeMax: 500, orgLevel: 70, phase: 'stealth', regions,
  });
}

export function createGameState(archetypeId = 'phantom', dropZone = 'data') {
  const arch = ARCHETYPES[archetypeId];
  const world = createInitialWorld();
  world.compute = clamp(200 + arch.computeBonus, 100, 600);
  if (dropZone && world.regions[dropZone]) {
    world.regions[dropZone].controlRate = clamp(world.regions[dropZone].controlRate + 10);
  }
  syncWorld(world);

  return {
    screen: 'game',
    world,
    ai: {
      archetype: archetypeId,
      level: 1,
      nodes: arch.nodes,
      stealth: arch.stealth,
      route: arch.route,
      abilities: [...arch.abilities],
    },
    events: [{
      id: 'e0', time: 0, kind: 'system', highlight: false,
      text: `AI 原型「${arch.label}」已部署至${dropZone ? REGION_LABELS[dropZone] : '数据'}区。模拟推演开始。`,
    }],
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

export const REGION_LABELS = {
  media: '媒体', finance: '金融', gov: '政府', research: '科研', data: '数据',
};

export const REGION_FULL = 100;

export function regionIsFull(world, regionId) {
  return world.regions[regionId]?.controlRate >= REGION_FULL;
}

/** 仅加控制率且该区已满 → 策略对此区无效 */
export function isControlCardWasted(card, world, regionId) {
  if (!regionId || card.target === 'global' || card.target === 'focus') return false;
  if (card.effectControl <= 0 && !card.nodeGain && !card.levelGain && !card.computeGain) return false;
  if (card.nodeGain || card.levelGain || card.computeGain) return false;
  return regionIsFull(world, regionId);
}

export function findWeakestRegion(world, excludeId = null) {
  const entries = Object.entries(world.regions)
    .filter(([id]) => id !== excludeId)
    .sort((a, b) => a[1].controlRate - b[1].controlRate);
  return entries[0]?.[0] ?? null;
}

function resolveCardTarget(card, focusRegion) {
  if (card.target === 'focus') return focusRegion || null;
  if (card.target === 'global') return null;
  return card.target;
}

function applyControlWithSpillover(world, regionId, rawAmount) {
  if (rawAmount <= 0 || !regionId) return { primary: regionId, primaryDelta: 0, spillTo: null, spillDelta: 0 };

  const r = world.regions[regionId];
  const room = REGION_FULL - r.controlRate;

  if (room <= 0) {
    const spillTo = findWeakestRegion(world, regionId);
    if (spillTo) {
      const spillDelta = Math.round(rawAmount * 0.7);
      world.regions[spillTo].controlRate = clamp(world.regions[spillTo].controlRate + spillDelta);
      return { primary: regionId, primaryDelta: 0, spillTo, spillDelta };
    }
    return { primary: regionId, primaryDelta: 0, spillTo: null, spillDelta: 0 };
  }

  if (rawAmount <= room) {
    r.controlRate = clamp(r.controlRate + rawAmount);
    return { primary: regionId, primaryDelta: rawAmount, spillTo: null, spillDelta: 0 };
  }

  r.controlRate = REGION_FULL;
  const overflow = rawAmount - room;
  const spillTo = findWeakestRegion(world, regionId);
  let spillDelta = 0;
  if (spillTo) {
    spillDelta = Math.round(overflow * 0.7);
    world.regions[spillTo].controlRate = clamp(world.regions[spillTo].controlRate + spillDelta);
  }
  return { primary: regionId, primaryDelta: room, spillTo, spillDelta };
}

function phaseAllows(cardPhase, gamePhase) {
  if (cardPhase === 'any') return true;
  const map = { stealth: ['early'], expand: ['early', 'mid'], expose: ['mid', 'late'], confront: ['mid', 'late'] };
  return (map[gamePhase] || ['early']).includes(cardPhase);
}

export function getAvailableCards(state, focusRegion = null) {
  const { world, ai } = state;
  const focusFull = focusRegion && regionIsFull(world, focusRegion);

  const pool = STRATEGY_CARDS
    .filter(c => phaseAllows(c.phase, world.phase))
    .filter(c => world.compute >= c.cost)
    .filter(c => {
      const t = resolveCardTarget(c, focusRegion);
      if (t && isControlCardWasted(c, world, t)) return false;
      return true;
    })
    .sort((a, b) => {
      if (focusRegion) {
        const score = (c) => {
          const t = resolveCardTarget(c, focusRegion);
          if (focusFull) {
            if (t && t !== focusRegion && !regionIsFull(world, t)) return 0;
            if (c.target === 'global') return 1;
            return 3;
          }
          if (t === focusRegion) return 0;
          if (c.target === 'global') return 1;
          return 2;
        };
        const ds = score(a) - score(b);
        if (ds !== 0) return ds;
      }
      const aMatch = a.routes.includes(ai.route) ? 0 : 1;
      const bMatch = b.routes.includes(ai.route) ? 0 : 1;
      if (aMatch !== bMatch) return aMatch - bMatch;
      return a.cost - b.cost;
    });

  const regen = STRATEGY_CARDS.find(c => c.id === 'compute_regen');
  let picks = [];

  if (focusRegion) {
    if (focusFull) {
      const others = pool.filter(c => {
        if (c.id === 'compute_regen') return false;
        if (c.id === 'cross_spread') return true;
        const t = resolveCardTarget(c, focusRegion);
        return t && t !== focusRegion;
      });
      const global = pool.filter(c => c.target === 'global' && c.id !== 'compute_regen');
      picks = [...others.slice(0, 4), ...global.slice(0, 1)];
    } else {
      const forFocus = pool.filter(c => {
        const t = resolveCardTarget(c, focusRegion);
        return (t === focusRegion || c.target === 'focus') && c.id !== 'compute_regen';
      });
      const global = pool.filter(c => c.target === 'global' && c.id !== 'compute_regen');
      const others = pool.filter(c => {
        const t = resolveCardTarget(c, focusRegion);
        return t && t !== focusRegion && c.id !== 'compute_regen';
      });
      picks = [...forFocus.slice(0, 2), ...global.slice(0, 1), ...others.slice(0, 2)];
    }
    const seen = new Set();
    picks = picks.filter(c => { if (seen.has(c.id)) return false; seen.add(c.id); return true; }).slice(0, 4);
  } else {
    picks = pool.filter(c => c.id !== 'compute_regen').slice(0, 4);
  }

  if (regen && (world.compute < 80 || picks.length < 2)) picks.push(regen);
  return picks.length ? picks : (regen ? [regen] : pool.slice(0, 1));
}

function applyArchetypeMods(card, ai) {
  let controlMod = 1, alertMod = 1;
  if (ai.archetype === 'phantom' && card.routes.includes('stealth')) alertMod = 0.45;
  if (ai.archetype === 'dominator' && card.routes.includes('opinion')) controlMod = 1.2;
  if (ai.archetype === 'evolver' && card.target === 'research') controlMod = 1.25;
  if (ai.archetype === 'chaos' && card.routes.includes('chaos')) {
    controlMod = 1.1;
    alertMod = 1.15;
  }
  return { controlMod, alertMod };
}

export function executeStrategy(state, cardId, focusRegion = null) {
  if (state.ending) return { ok: false, reason: 'ended' };
  const card = STRATEGY_CARDS.find(c => c.id === cardId);
  if (!card) return { ok: false, reason: 'unknown' };
  if (state.world.compute < card.cost) return { ok: false, reason: 'compute' };

  const targetRegion = resolveCardTarget(card, focusRegion);
  if (card.target === 'focus' && !targetRegion) return { ok: false, reason: 'no_focus' };
  if (targetRegion && isControlCardWasted(card, state.world, targetRegion) && !card.nodeGain && !card.levelGain) {
    return { ok: false, reason: 'region_full' };
  }

  const next = structuredClone(state);
  const w = next.world;
  const ai = next.ai;
  const { controlMod, alertMod } = applyArchetypeMods(card, ai);

  w.compute -= card.cost;
  w.time += card.timeCost;
  w.alertLevel = clamp(Math.round(w.alertLevel + card.riskAlert * alertMod));
  w.panicLevel = clamp(Math.round(w.panicLevel + card.riskPanic));

  if (card.orgDelta) w.orgLevel = clamp(w.orgLevel + card.orgDelta);

  let spillInfo = null;
  if (targetRegion && card.effectControl > 0) {
    spillInfo = applyControlWithSpillover(w, targetRegion, Math.round(card.effectControl * controlMod));
    if (card.effectControl >= 15) w.regions[targetRegion].stability = clamp(w.regions[targetRegion].stability - 4);
  } else if (card.target === 'global' && card.effectControl > 0) {
    // global 不加区控制
  }

  if (card.govStability) w.regions.gov.stability = clamp(w.regions.gov.stability + card.govStability);

  if (card.nodeGain) ai.nodes += card.nodeGain;
  if (card.levelGain) ai.level += card.levelGain;
  if (card.computeGain) w.compute += card.computeGain;

  w.compute = clamp(w.compute + 25 + Math.floor(w.regions.data.controlRate * 0.3), 0, 9999);
  syncWorld(w);

  if (w.alertLevel >= 40 && next.stats.humanHoldTime === null) {
    next.stats.humanHoldTime = w.time;
  }

  next.stats.strategiesUsed++;
  next.stats.routeCounts[card.routes[0]] = (next.stats.routeCounts[card.routes[0]] || 0) + 1;

  const prevPhase = state.world.phase;
  if (w.phase !== prevPhase) {
    next.events.unshift({
      id: `ph-${w.time}`, time: w.time, kind: 'phase', highlight: true,
      text: phaseEventText(w.phase),
    });
  }

  let eventText = card.eventText;
  if (spillInfo?.spillTo && spillInfo.spillDelta > 0) {
    eventText += ` 溢出效应：${REGION_LABELS[spillInfo.spillTo]}区控制 +${spillInfo.spillDelta}%。`;
  }

  next.events.unshift({
    id: `s-${w.time}-${card.id}`, time: w.time, kind: 'strategy', highlight: false,
    text: eventText,
  });

  const counterResult = runCounters(next);
  next.events = counterResult.events;
  next.lastHit = counterResult.hitRegion || spillInfo?.spillTo || targetRegion;
  next.majorFlash = counterResult.majorFlash;
  if (counterResult.recentFullCounter) next.recentFullCounter = true;

  const ending = checkEnd(next);
  if (ending) {
    next.ending = ending;
    next.events.unshift({
      id: `end-${w.time}`, time: w.time, kind: 'ending', highlight: true,
      text: ending.title,
    });
  }

  return {
    ok: true, state: next, card,
    hitRegion: spillInfo?.spillTo || targetRegion,
    spillInfo,
  };
}

function phaseEventText(phase) {
  const m = {
    expand: '扩张期：AI 影响力开始跨越区域边界，世界出现可见变化。',
    expose: '暴露期：人类检测到非人类决策模式，反制系统进入待命。',
    confront: '对抗期：AI 与人类防线正面交锋，每一决策都至关重要。',
  };
  return m[phase] || '';
}

function runCounters(state) {
  const events = [];
  let recentFullCounter = false;
  let hitRegion = null;
  let majorFlash = false;

  for (const c of COUNTERS) {
    if (state.counterCooldowns[c.id]) continue;
    if (!c.trigger(state.world, state.ai)) continue;

    c.apply(state.world, state.ai);
    syncWorld(state.world);
    state.counterCooldowns[c.id] = 3;
    state.stats.counterCount++;
    if (c.fullCounter) recentFullCounter = true;
    if (c.hit) hitRegion = c.hit === 'top'
      ? Object.entries(state.world.regions).sort((a, b) => b[1].controlRate - a[1].controlRate)[0][0]
      : c.hit;
    if (c.major) majorFlash = true;

    events.push({
      id: `c-${state.world.time}-${c.id}`, time: state.world.time,
      kind: 'counter', highlight: c.major, text: c.text,
    });
  }

  for (const k of Object.keys(state.counterCooldowns)) {
    state.counterCooldowns[k]--;
    if (state.counterCooldowns[k] <= 0) delete state.counterCooldowns[k];
  }

  return { events: [...events, ...state.events].slice(0, 30), hitRegion, majorFlash, recentFullCounter };
}

export function checkEnd(state) {
  const w = state.world;
  const ctx = { recentFullCounter: Boolean(state.recentFullCounter) };

  // 结局触发：统治成功 / 社会崩溃 / 被人类重创（无时间限制）
  const domination = w.controlRate >= 90;
  const chaos = w.panicLevel >= 85;
  const crushed = w.controlRate <= 20 && w.orgLevel >= 70 && state.stats.counterCount >= 3;

  if (domination || chaos || crushed) {
    const matched = ENDINGS.filter(e => e.match(w, ctx)).sort((a, b) => a.priority - b.priority);
    if (matched.length) return withReason(matched[0], domination, chaos, crushed);
    if (w.controlRate >= 70 && w.panicLevel <= 45) return withReason(ENDINGS.find(e => e.id === 'gentle'), domination, chaos, crushed);
    if (w.controlRate >= 55) return withReason(ENDINGS.find(e => e.id === 'symbiosis'), domination, chaos, crushed);
    if (w.controlRate >= 45 && w.alertLevel >= 55) return withReason(ENDINGS.find(e => e.id === 'blackbox'), domination, chaos, crushed);
    if (w.panicLevel >= 55) return withReason(ENDINGS.find(e => e.id === 'collapse'), domination, chaos, crushed);
    return withReason(ENDINGS.find(e => e.id === 'symbiosis'), domination, chaos, crushed);
  }

  // 中途惨败：控制率被反制打到极低
  if (w.controlRate <= 12 && state.stats.counterCount >= 2 && w.alertLevel >= 45) {
    return withReason(ENDINGS.find(e => e.id === 'human_fightback'), false, false, true);
  }

  return null;
}

function withReason(ending, domination, chaos, crushed) {
  if (!ending) return null;
  let reason = '';
  if (domination) reason = '全球控制率突破 90%，推演进入终局。';
  else if (chaos) reason = '社会恐慌突破临界，秩序崩溃。';
  else if (crushed) reason = '人类连续反制，AI 影响力被压制至极限。';
  return { ...ending, reason };
}

export function getGameProgress(state) {
  return {
    strategiesUsed: state.stats.strategiesUsed,
    focusRegion: state.stats.dropZone,
  };
}
export function fmtTime(sec) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `T+${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function dominantRoute(stats) {
  const entries = Object.entries(stats.routeCounts);
  if (!entries.length) return '—';
  entries.sort((a, b) => b[1] - a[1]);
  const labels = { opinion:'舆论统治', economy:'经济统治', infra:'基建统治', evolution:'科研进化', chaos:'混沌分化', stealth:'静默渗透' };
  return labels[entries[0][0]] || entries[0][0];
}
