import { startCanvasFx, stopCanvasFx, spawnBurst, setRegionTargetProvider } from './canvasFx.js';
import { startGlobeFx, stopGlobeFx, updateGlobeRegions } from './globeFx.js';
import { startSceneComposer, stopSceneComposer, setSceneTargetProvider } from './sceneComposer.js';
import {
  ARCHETYPES, REGION_META, ROUTE_LABELS, PHASE_LABELS, INTRO_LINES,
} from './data.js';
import {
  createGameState, executeStrategy, getAvailableCards, fmtTime,
  dominantRoute, REGION_LABELS, getGameProgress, findWeakestRegion, regionIsFull,
} from './engine.js';
import { sfx, setMuted, isMuted, initAudioOnGesture } from './audio.js';
import {
  showIdleFeedback, showRegionFeedback, playActionFeedback,
  showCounterFeedback, showPhaseFeedback, computeDeltas, updateFeedbackResult,
} from './feedback.js';
import {
  focusCamera, resetCamera, animateValue, renderEventTicker,
} from './interactions.js';
import {
  updateRegionVisuals, bindRegionInteractions, getRegionCanvasTargets,
} from './regionFx.js';

/** @type {ReturnType<typeof createGameState> | null} */
let state = null;
let selectedArchetype = null;
let selectedDrop = null;
let selectedRegion = 'media';
let introTimer = null;
let prevMetrics = null;
let prevPhase = null;
let isExecuting = false;
let suppressMetricSfx = false;
let metricsReady = false;
let canvasResizeHandler = null;
let globeStopHandler = null;

const $ = (id) => document.getElementById(id);

// ── Screen helpers ──
function showScreen(id) {
  document.querySelectorAll('.screen').forEach((el) => {
    el.classList.toggle('hidden', el.id !== id);
  });
}

function fadeToScreen(fromId, toId) {
  const from = $(fromId);
  const to = $(toId);
  from.classList.add('fade-out');
  setTimeout(() => {
    from.classList.remove('fade-out');
    showScreen(toId);
    to?.classList.add('fade-in');
    setTimeout(() => to?.classList.remove('fade-in'), 600);
  }, 480);
}

// ── Mute toggle ──
$('btnMute')?.addEventListener('click', () => {
  initAudioOnGesture();
  setMuted(!isMuted());
  $('btnMute').textContent = isMuted() ? '🔇' : '🔊';
  $('btnMute').classList.toggle('muted', isMuted());
});

document.body.addEventListener('click', initAudioOnGesture, { once: true });

// ── ① Intro ──
function runIntro() {
  const container = $('introLines');
  container.innerHTML = INTRO_LINES.map((t) =>
    `<p class="intro-line">${t}</p>`,
  ).join('');

  let step = 0;
  const lines = container.querySelectorAll('.intro-line');
  const advance = () => {
    if (step > 0) lines[step - 1].classList.remove('show');
    if (step >= lines.length) {
      fadeToScreen('screenIntro', 'screenArchetype');
      return;
    }
    lines[step].classList.add('show');
    if (step >= 2) {
      lines[step].classList.add('teal');
      sfx.introHit();
    } else if (step === 0) {
      sfx.intro();
    }
    step++;
    introTimer = setTimeout(advance, step === 1 ? 1200 : 900);
  };
  advance();
}

$('btnSkipIntro').addEventListener('click', () => {
  initAudioOnGesture();
  clearTimeout(introTimer);
  fadeToScreen('screenIntro', 'screenArchetype');
});

// ── ② Archetype pick ──
function renderArchetypes() {
  $('archetypeGrid').innerHTML = Object.values(ARCHETYPES).map((a, i) => `
    <button type="button" class="pick-card" data-id="${a.id}" style="--i:${i}">
      <span class="pick-index mono">${String(i + 1).padStart(2, '0')}</span>
      <h3>${a.label}</h3>
      <p>${a.desc}</p>
      <span class="tag">${a.tagline}</span>
    </button>
  `).join('');

  $('archetypeGrid').querySelectorAll('.pick-card').forEach((btn) => {
    btn.addEventListener('click', () => {
      initAudioOnGesture();
      sfx.select();
      selectedArchetype = btn.dataset.id;
      $('archetypeGrid').querySelectorAll('.pick-card').forEach((b) => b.classList.remove('selected'));
      btn.classList.add('selected');
      $('btnArchetypeNext').disabled = false;
    });
  });
}

$('btnArchetypeNext').addEventListener('click', () => {
  if (!selectedArchetype) return;
  sfx.click();
  fadeToScreen('screenArchetype', 'screenDrop');
});

// ── ③ Drop zone pick ──
function renderDropZones() {
  $('dropGrid').innerHTML = Object.entries(REGION_META).map(([id, m], i) => `
    <button type="button" class="pick-card" data-id="${id}" style="--i:${i}">
      <span class="pick-index mono">${String(i + 1).padStart(2, '0')}</span>
      <h3>${m.label}区</h3>
      <p>${dropDesc(id)}</p>
      <span class="tag">初始控制 +10%</span>
    </button>
  `).join('');

  $('dropGrid').querySelectorAll('.pick-card').forEach((btn) => {
    btn.addEventListener('click', () => {
      initAudioOnGesture();
      sfx.select();
      selectedDrop = btn.dataset.id;
      $('dropGrid').querySelectorAll('.pick-card').forEach((b) => b.classList.remove('selected'));
      btn.classList.add('selected');
      $('btnStartGame').disabled = false;
    });
  });
}

function dropDesc(id) {
  const d = {
    media: '从信息流切入，适合舆论统治路线。',
    finance: '从资本网络切入，适合经济统治路线。',
    gov: '高风险高回报，政府区抵抗最强。',
    research: '从算力池切入，适合科研进化路线。',
    data: '最均衡的落点，适合潜伏与基建路线。',
  };
  return d[id] || '';
}

$('btnStartGame').addEventListener('click', () => {
  if (!selectedArchetype || !selectedDrop) return;
  initAudioOnGesture();
  sfx.execute();
  stopCanvasFx();
  stopGlobeFx();
  stopSceneComposer();
  if (canvasResizeHandler) {
    window.removeEventListener('resize', canvasResizeHandler);
    canvasResizeHandler = null;
  }
  state = createGameState(selectedArchetype, selectedDrop);
  prevMetrics = null;
  prevPhase = state.world.phase;
  fadeToScreen('screenDrop', 'screenGame');
  initGameUI();
  ensureMetricsBar();
  bindStrategyDelegation();
  renderGame();
  focusCamera(selectedDrop || selectedRegion);
  setRegionTargetProvider(() => (state ? getRegionCanvasTargets(state) : []));
  setSceneTargetProvider(() => (state ? getRegionCanvasTargets(state) : []));
  startSceneComposer($('sceneCanvas'));
  globeStopHandler = startGlobeFx($('globeCanvas'));
  if (state) updateGlobeRegions(state.world);
  canvasResizeHandler = startCanvasFx($('flowCanvas'), $('burstCanvas'));
  showIdleFeedback();
});

// ── ④ Game UI ──
function initGameUI() {
  const regionsEl = $('regionsEl');
  regionsEl.innerHTML = Object.entries(REGION_META).map(([id, m]) => `
    <button type="button" class="region-btn ctrl-dormant" data-id="${id}"
      style="--x:${m.x}; --y:${m.y}; --c:${m.color}; --ctrl:0">
      <span class="region-aura" aria-hidden="true"></span>
      <span class="region-plat">
        <span class="region-fill" aria-hidden="true"></span>
        <span class="region-beacon" aria-hidden="true"></span>
      </span>
      <span class="lbl">${m.label}</span>
      <span class="pct" data-pct="${id}">0%</span>
    </button>
  `).join('');

  regionsEl.querySelectorAll('.region-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      sfx.click();
      selectRegion(btn.dataset.id);
    });
  });

  $('regionDock').innerHTML = Object.entries(REGION_META).map(([id, m]) => `
    <button type="button" class="dock-btn" data-id="${id}" style="--c:${m.color}">
      <span class="dot"></span>${m.label} <span class="mono" data-dock-pct="${id}">0%</span>
    </button>
  `).join('');
  $('regionDock').querySelectorAll('.dock-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      sfx.click();
      selectRegion(btn.dataset.id);
    });
  });

  $('linksSvg').innerHTML = Object.keys(REGION_META).map((id) => {
    const paths = {
      media: 'M200,200 Q170,160 140,130',
      finance: 'M200,200 Q230,160 260,130',
      gov: 'M200,200 Q160,210 120,240',
      research: 'M200,200 Q200,150 200,100',
      data: 'M200,200 Q240,210 280,240',
    };
    return `<path class="link-path" data-to="${id}" d="${paths[id]}"/>`;
  }).join('');

  selectRegion(selectedDrop || 'media');

  $('worldViewport')?.addEventListener('dblclick', () => {
    resetCamera();
    sfx.click();
  });

  bindRegionInteractions(() => state);
}

function ensureMetricsBar() {
  if (metricsReady) return;
  $('metricsBar').innerHTML = `
    <div class="metric"><div class="l">时间</div><div class="v" data-m="time">T+00:00</div></div>
    <div class="metric"><div class="l">控制率</div><div class="v teal" data-m="control">0%</div></div>
    <div class="metric"><div class="l">警觉</div><div class="v" data-m="alert">0</div></div>
    <div class="metric"><div class="l">恐慌</div><div class="v" data-m="panic">0</div></div>
    <div class="metric"><div class="l">算力</div><div class="v" data-m="compute">0</div></div>
    <div class="metric"><div class="l">组织</div><div class="v" data-m="org">0</div></div>
  `;
  metricsReady = true;
}

function bindStrategyDelegation() {
  const list = $('strategyList');
  if (!list || list.dataset.bound) return;
  list.dataset.bound = '1';
  list.addEventListener('click', (e) => {
    const card = e.target.closest('.strat-card:not(.disabled)');
    if (card?.dataset.id) onStrategy(card.dataset.id);
  });
}

function selectRegion(id) {
  if (!id) return;
  selectedRegion = id;
  document.querySelectorAll('.region-btn').forEach((el) => {
    el.classList.toggle('sel', el.dataset.id === id);
  });
  document.querySelectorAll('.dock-btn').forEach((el) => {
    el.classList.toggle('on', el.dataset.id === id);
  });
  document.querySelectorAll('.link-path').forEach((el) => {
    el.classList.toggle('on', el.dataset.to === id);
  });

  focusCamera(id);

  if (state) {
    const r = state.world.regions[id];
    const weakest = findWeakestRegion(state.world, id);
    showRegionFeedback(REGION_META[id].label, r.controlRate, r.controlRate >= 100, REGION_META[weakest]?.label);
    renderStrategyPanel();
  }
}

function renderStrategyPanel() {
  if (!state) return;
  const { world, ending } = state;
  const regionLabel = REGION_META[selectedRegion]?.label || selectedRegion;
  const r = world.regions[selectedRegion];
  const isFull = regionIsFull(world, selectedRegion);
  const weakest = findWeakestRegion(world, selectedRegion);
  const weakestLabel = weakest ? REGION_META[weakest]?.label : '—';
  const cards = getAvailableCards(state, selectedRegion);

  let hintExtra = '';
  if (isFull) {
    hintExtra = `<p class="target-warn mono">⚠ ${regionLabel}区已满 100% · 请点选<strong>${weakestLabel}区</strong>等未控区域，或使用下方针对其他区的策略</p>`;
  }

  $('strategyList').innerHTML = `
    <p class="target-hint mono">目标区域 · <span>${regionLabel}</span>${isFull ? ' · 已满编' : ''}</p>
    ${hintExtra}
    <div class="strat-cards">${cards.map((c, i) => {
      const disabled = world.compute < c.cost || ending || isExecuting;
      const targetKey = c.target === 'focus' ? selectedRegion : c.target;
      const targetLabel = c.target === 'global' ? '全局' : c.target === 'focus' ? regionLabel : REGION_LABELS[c.target];
      const isFocus = targetKey === selectedRegion;
      return `
        <div class="strat-card ${disabled ? 'disabled' : ''} ${isFocus ? 'focus-target' : ''}"
          data-id="${c.id}" style="--i:${i}">
          <div class="strat-head">
            <h4>${c.name}</h4>
            <span class="strat-cost mono">${c.cost}</span>
          </div>
          <p class="strat-desc mono">${c.desc || ''}</p>
          <div class="strat-meta mono">
            <span>${targetLabel}${c.effectControl ? ` · +${c.effectControl}%` : ''}</span>
            <span class="strat-action">执行 →</span>
          </div>
        </div>`;
    }).join('') || '<p class="strat-empty mono">算力不足 · 可选「算力整编」恢复</p>'}</div>`;
}

function renderGame() {
  if (!state) return;
  const { world, ai, events, ending } = state;
  const arch = ARCHETYPES[ai.archetype];

  $('phaseBadge').textContent = PHASE_LABELS[world.phase] || world.phase;
  const progress = getGameProgress(state);
  const progressHint = document.getElementById('progressHint');
  if (progressHint) {
    progressHint.textContent = `无时间限制 · 已执行 ${progress.strategiesUsed} 次策略`;
  }
  $('aiName').textContent = arch.label;
  $('aiSub').textContent = `Lv.${ai.level} · 节点 ${ai.nodes} · 隐蔽 ${ai.stealth}`;
  $('routeLabel').textContent = ROUTE_LABELS[ai.route] || ai.route;
  $('abilityList').innerHTML = ai.abilities.map((a) => `<li>${a}</li>`).join('');

  const metrics = {
    time: fmtTime(world.time),
    control: world.controlRate,
    alert: world.alertLevel,
    panic: world.panicLevel,
    compute: world.compute,
    org: world.orgLevel,
  };

  updateMetricText('time', metrics.time);
  const prev = prevMetrics || metrics;
  animateMetric('control', prev.control, metrics.control, '%');
  animateMetric('alert', prev.alert, metrics.alert, metrics.alert >= 40 ? ' ↑' : '');
  animateMetric('panic', prev.panic, metrics.panic);
  animateMetric('compute', prev.compute, metrics.compute);
  animateMetric('org', prev.org, metrics.org);

  if (prevMetrics && !suppressMetricSfx) {
    if (metrics.control !== prevMetrics.control) sfx.metricUp();
    if (metrics.alert > prevMetrics.alert || metrics.panic > prevMetrics.panic) sfx.metricDown();
  }
  prevMetrics = { ...metrics };

  const weakest = findWeakestRegion(world);

  for (const [id, r] of Object.entries(world.regions)) {
    const el = document.querySelector(`[data-pct="${id}"]`);
    const dock = document.querySelector(`[data-dock-pct="${id}"]`);
    const btn = document.querySelector(`.region-btn[data-id="${id}"]`);
    if (el) el.textContent = `${r.controlRate}%`;
    if (dock) dock.textContent = `${r.controlRate}%`;
    if (weakest === id) btn?.classList.add('suggest');
    else btn?.classList.remove('suggest');
  }
  updateRegionVisuals(world);
  updateGlobeRegions(world);

  renderStrategyPanel();

  renderEventTicker(events);

  if (ending) setTimeout(showEnding, 1800);
}

function animateMetric(key, from, to, suffix = '') {
  const el = document.querySelector(`[data-m="${key}"]`);
  if (!el) return;
  const fromNum = typeof from === 'number' ? from : parseInt(String(from), 10) || 0;
  const toNum = typeof to === 'number' ? to : parseInt(String(to), 10) || 0;
  if (key === 'time') {
    el.textContent = to;
    return;
  }
  el.classList.remove('pop-up', 'pop-down', 'pop-warn');
  if (toNum !== fromNum) {
    void el.offsetWidth;
    el.classList.add(key === 'control' ? 'pop-up' : (key === 'alert' || key === 'panic') && toNum > fromNum ? 'pop-warn' : 'pop-up');
  }
  if (key === 'control') el.className = 'v teal';
  else if (key === 'alert' && toNum >= 40) el.className = 'v up';
  else el.className = 'v';
  animateValue(el, fromNum, toNum, { suffix });
}

function updateMetricText(key, text, extraClass = null) {
  const el = document.querySelector(`[data-m="${key}"]`);
  if (!el) return;
  el.textContent = text;
  el.className = 'v' + (extraClass ? ` ${extraClass}` : key === 'control' ? ' teal' : '');
}

function onStrategy(cardId) {
  if (isExecuting || !state) return;
  const card = getAvailableCards(state, selectedRegion).find((c) => c.id === cardId);
  if (!card) return;

  initAudioOnGesture();
  isExecuting = true;
  suppressMetricSfx = true;
  sfx.click();

  document.querySelectorAll('.strat-card').forEach((el) => el.classList.remove('executing'));
  document.querySelector(`.strat-card[data-id="${cardId}"]`)?.classList.add('executing');

  const before = structuredClone(state.world);
  const prevPhaseLocal = state.world.phase;

  const targetRegion = card.target === 'focus' ? selectedRegion : card.target;
  const targetLabel = card.target === 'global' ? '全局' : REGION_LABELS[targetRegion] || REGION_META[targetRegion]?.label;

  playActionFeedback({ ...card, targetLabel }, {}, (phase) => {
    if (phase === 0) sfx.execute();
    if (phase === 1) {
      sfx.spread();
      pulseCoreAndLink(targetRegion);
      if (targetRegion && targetRegion !== 'global') {
        spawnBurst(getCorePos(), getRegionPos(targetRegion), REGION_META[targetRegion]?.color || '#3a8f8f');
      }
    }
  });

  setTimeout(() => {
    const result = executeStrategy(state, cardId, selectedRegion);
    if (!result.ok) {
      isExecuting = false;
      suppressMetricSfx = false;
      document.querySelectorAll('.strat-card').forEach((el) => el.classList.remove('executing'));
      if (result.reason === 'region_full') {
        const w = findWeakestRegion(state.world, selectedRegion);
        showIdleFeedback(`该区已满 · 请切换至${REGION_META[w]?.label || '其他'}区`);
      } else {
        showIdleFeedback('算力不足，可选择「算力整编」恢复');
      }
      renderStrategyPanel();
      return;
    }

    state = result.state;
    const deltas = computeDeltas(before, state.world, card, selectedRegion);

    setTimeout(() => {
      updateFeedbackResult(deltas, card.eventText);
      sfx.result(card.effectControl > 0);
    }, 650);

    const hitRegion = result.hitRegion || (targetRegion !== 'global' ? targetRegion : null);
    if (hitRegion) {
      document.querySelector(`.region-btn[data-id="${hitRegion}"]`)?.classList.add('flash');
      setTimeout(() => document.querySelector(`.region-btn[data-id="${hitRegion}"]`)?.classList.remove('flash'), 800);
    }

    setTimeout(() => {
      if (state && !state.ending) {
        const r = state.world.regions[selectedRegion];
        showRegionFeedback(
          REGION_META[selectedRegion].label, r.controlRate, r.controlRate >= 100,
          REGION_META[findWeakestRegion(state.world, selectedRegion)]?.label,
        );
      }
    }, 1700);

    const counterEvent = state.events.find((e) => e.kind === 'counter' && e.time === state.world.time);
    if (counterEvent || state.majorFlash) {
      setTimeout(() => {
        sfx.counter();
        showCounterFeedback(counterEvent?.text || '人类防线正在响应');
        $('counterFlash')?.classList.add('on');
        setTimeout(() => $('counterFlash')?.classList.remove('on'), 1200);
      }, 600);
    }

    if (state.world.phase !== prevPhaseLocal) {
      setTimeout(() => {
        sfx.phase();
        showPhaseFeedback(
          PHASE_LABELS[state.world.phase],
          state.events.find((e) => e.kind === 'phase')?.text || '局势进入新阶段',
        );
      }, 900);
      prevPhase = state.world.phase;
    }

    isExecuting = false;
    suppressMetricSfx = false;
    document.querySelectorAll('.strat-card').forEach((el) => el.classList.remove('executing'));
    renderGame();
  }, 300);
}

function pulseCoreAndLink(target) {
  document.querySelector('.core-hub')?.classList.add('pulse');
  setTimeout(() => document.querySelector('.core-hub')?.classList.remove('pulse'), 800);

  const linkId = target !== 'global' ? target : selectedRegion;
  const link = document.querySelector(`.link-path[data-to="${linkId}"]`);
  link?.classList.add('flow');
  setTimeout(() => link?.classList.remove('flow'), 800);
}

function getCorePos() {
  const scene = $('worldScene');
  const vp = $('worldViewport');
  if (!scene || !vp) return { x: 0, y: 0 };
  const sr = scene.getBoundingClientRect();
  const vr = vp.getBoundingClientRect();
  return { x: sr.left + sr.width / 2 - vr.left, y: sr.top + sr.height / 2 - vr.top };
}

function getRegionPos(regionId) {
  const btn = document.querySelector(`.region-btn[data-id="${regionId}"]`);
  const vp = $('worldViewport');
  if (!btn || !vp) return getCorePos();
  const br = btn.getBoundingClientRect();
  const vr = vp.getBoundingClientRect();
  return { x: br.left + br.width / 2 - vr.left, y: br.top + br.height / 2 - vr.top };
}

// ── ⑤ Ending report ──
function showEnding() {
  const { world, ai, ending, stats } = state;
  const arch = ARCHETYPES[ai.archetype];
  sfx.ending();
  showScreen('screenEnding');

  $('reportBox').innerHTML = `
    <h2>AI 接管报告</h2>
    ${ending.reason ? `<p class="end-reason mono">${ending.reason}</p>` : ''}
    <div class="end-title">${ending.title}</div>
    <div class="end-desc">${ending.desc}</div>
    <div class="report-grid">
      <div>本局用时<span>${fmtTime(world.time)}</span></div>
      <div>最终控制率<span>${world.controlRate}%</span></div>
      <div>人类坚持时长<span>${stats.humanHoldTime != null ? fmtTime(stats.humanHoldTime) : '未暴露'}</span></div>
      <div>触发反制<span>${stats.counterCount} 次</span></div>
      <div>AI 原型<span>${arch.label}</span></div>
      <div>主导路线<span>${dominantRoute(stats)}</span></div>
      <div>执行策略<span>${stats.strategiesUsed} 次</span></div>
      <div>初始落点<span>${REGION_LABELS[stats.dropZone]}区</span></div>
    </div>
    <div class="share-line">${ending.share}</div>
    <div class="report-actions">
      <button type="button" class="primary" id="btnRestart">再来一局</button>
      <button type="button" id="btnDemoMode">演示模式（自动播放）</button>
    </div>
  `;

  $('btnRestart').addEventListener('click', restart);
  $('btnDemoMode').addEventListener('click', runDemoMode);
}

function restart() {
  stopCanvasFx();
  stopGlobeFx();
  stopSceneComposer();
  clearTimeout(introTimer);
  resetCamera();
  if (canvasResizeHandler) {
    window.removeEventListener('resize', canvasResizeHandler);
    canvasResizeHandler = null;
  }
  selectedArchetype = null;
  selectedDrop = null;
  state = null;
  prevMetrics = null;
  isExecuting = false;
  $('btnArchetypeNext').disabled = true;
  $('btnStartGame').disabled = true;
  $('archetypeGrid').querySelectorAll('.pick-card').forEach((b) => b.classList.remove('selected'));
  $('dropGrid').querySelectorAll('.pick-card').forEach((b) => b.classList.remove('selected'));
  showScreen('screenIntro');
  runIntro();
}

async function runDemoMode() {
  restart();
  await wait(3500);
  selectedArchetype = 'phantom';
  $('archetypeGrid').querySelector('[data-id="phantom"]')?.click();
  await wait(400);
  $('btnArchetypeNext').click();
  await wait(600);
  selectedDrop = 'data';
  $('dropGrid').querySelector('[data-id="data"]')?.click();
  await wait(400);
  $('btnStartGame').click();
  await wait(2000);

  for (let i = 0; i < 16; i++) {
    if (state?.ending || isExecuting) { await wait(500); continue; }
    const cards = getAvailableCards(state, selectedRegion);
    const pick = cards.find((c) => c.id !== 'compute_regen' && c.effectControl > 0) || cards[0];
    if (!pick) break;
    const el = document.querySelector(`.strat-card[data-id="${pick.id}"]`);
    if (pick) onStrategy(pick.id);
    await wait(2200);
  }
}

function wait(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

// ── Boot ──
bindStrategyDelegation();
renderArchetypes();
renderDropZones();
showScreen('screenIntro');
runIntro();
