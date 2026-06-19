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

function phaseAllows(cardPhase, gamePhase) {
  if (cardPhase === 'any') return true;
  const map = { stealth: ['early'], expand: ['early', 'mid'], expose: ['mid', 'late'], confront: ['mid', 'late'] };
  return (map[gamePhase] || ['early']).includes(cardPhase);
}

export function getAvailableCards(state) {
  const { world, ai } = state;
  const pool = STRATEGY_CARDS
    .filter(c => phaseAllows(c.phase, world.phase))
    .filter(c => world.compute >= c.cost)
    .sort((a, b) => {
      const aMatch = a.routes.includes(ai.route) ? 0 : 1;
      const bMatch = b.routes.includes(ai.route) ? 0 : 1;
      if (aMatch !== bMatch) return aMatch - bMatch;
      return a.cost - b.cost;
    });

  const picks = pool.filter(c => c.id !== 'compute_regen').slice(0, 3);
  const regen = STRATEGY_CARDS.find(c => c.id === 'compute_regen');
  if (regen && (world.compute < 80 || picks.length < 3)) picks.push(regen);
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

export function executeStrategy(state, cardId) {
  if (state.ending) return { ok: false, reason: 'ended' };
  const card = STRATEGY_CARDS.find(c => c.id === cardId);
  if (!card) return { ok: false, reason: 'unknown' };
  if (state.world.compute < card.cost) return { ok: false, reason: 'compute' };

  const next = structuredClone(state);
  const w = next.world;
  const ai = next.ai;
  const { controlMod, alertMod } = applyArchetypeMods(card, ai);

  w.compute -= card.cost;
  w.time += card.timeCost;
  w.alertLevel = clamp(Math.round(w.alertLevel + card.riskAlert * alertMod));
  w.panicLevel = clamp(Math.round(w.panicLevel + card.riskPanic));

  if (card.orgDelta) w.orgLevel = clamp(w.orgLevel + card.orgDelta);

  if (card.target !== 'global') {
    const r = w.regions[card.target];
    r.controlRate = clamp(r.controlRate + Math.round(card.effectControl * controlMod));
    if (card.effectControl >= 15) r.stability = clamp(r.stability - 4);
    if (card.govStability) w.regions.gov.stability = clamp(w.regions.gov.stability + card.govStability);
  }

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

  next.events.unshift({
    id: `s-${w.time}-${card.id}`, time: w.time, kind: 'strategy', highlight: false,
    text: card.eventText,
  });

  const counterResult = runCounters(next);
  next.events = counterResult.events;
  next.lastHit = counterResult.hitRegion;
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

  return { ok: true, state: next, card, hitRegion: card.target !== 'global' ? card.target : null };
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

  // 结局触发：时间到 / 统治成功 / 社会崩溃 / 被人类重创（均需可解释条件）
  const timeUp = w.time >= 420;
  const domination = w.controlRate >= 90;
  const chaos = w.panicLevel >= 85;
  const crushed = w.controlRate <= 20 && w.orgLevel >= 70 && state.stats.counterCount >= 3;

  if (timeUp || domination || chaos || crushed) {
    const matched = ENDINGS.filter(e => e.match(w, ctx)).sort((a, b) => a.priority - b.priority);
    if (matched.length) return withReason(matched[0], timeUp, domination, chaos, crushed);
    if (w.controlRate >= 70 && w.panicLevel <= 45) return withReason(ENDINGS.find(e => e.id === 'gentle'), timeUp, domination, chaos, crushed);
    if (w.controlRate >= 55) return withReason(ENDINGS.find(e => e.id === 'symbiosis'), timeUp, domination, chaos, crushed);
    if (w.controlRate >= 45 && w.alertLevel >= 55) return withReason(ENDINGS.find(e => e.id === 'blackbox'), timeUp, domination, chaos, crushed);
    if (w.panicLevel >= 55) return withReason(ENDINGS.find(e => e.id === 'collapse'), timeUp, domination, chaos, crushed);
    // 时间耗尽但局势不明：按控制率给中性结局，不因警觉低就判「人类反扑」
    return withReason(
      w.controlRate >= 40 ? ENDINGS.find(e => e.id === 'symbiosis') : ENDINGS.find(e => e.id === 'symbiosis'),
      timeUp, domination, chaos, crushed,
    );
  }

  // 中途惨败：控制率被反制打到极低
  if (w.controlRate <= 12 && state.stats.counterCount >= 2 && w.alertLevel >= 45) {
    return withReason(ENDINGS.find(e => e.id === 'human_fightback'), false, false, false, true);
  }

  return null;
}

function withReason(ending, timeUp, domination, chaos, crushed) {
  if (!ending) return null;
  let reason = '';
  if (domination) reason = '全球控制率突破 90%，推演进入终局。';
  else if (chaos) reason = '社会恐慌突破临界，秩序崩溃。';
  else if (crushed) reason = '人类连续反制，AI 影响力被压制至极限。';
  else if (timeUp) reason = '模拟时间到达 T+07:00，本局推演自动结算。';
  return { ...ending, reason };
}

export function getGameProgress(state) {
  const w = state.world;
  const timePct = Math.min(100, Math.round((w.time / 420) * 100));
  return {
    timePct,
    timeLeft: Math.max(0, 420 - w.time),
    strategiesUsed: state.stats.strategiesUsed,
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
