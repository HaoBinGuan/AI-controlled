import {
  ARCHETYPES, REGION_META, ROUTE_LABELS, PHASE_LABELS, INTRO_LINES,
} from './data.js';
import {
  createGameState, executeStrategy, getAvailableCards, fmtTime,
  dominantRoute, REGION_LABELS,
} from './engine.js';

/** @type {ReturnType<typeof createGameState> | null} */
let state = null;
let selectedArchetype = null;
let selectedDrop = null;
let selectedRegion = 'media';
let introTimer = null;

const $ = (id) => document.getElementById(id);

// ── Screen helpers ──
function showScreen(id) {
  document.querySelectorAll('.screen').forEach((el) => {
    el.classList.toggle('hidden', el.id !== id);
  });
}

function fadeToScreen(fromId, toId) {
  const from = $(fromId);
  from.classList.add('fade-out');
  setTimeout(() => {
    from.classList.remove('fade-out');
    showScreen(toId);
  }, 500);
}

// ── ① Intro ──
function runIntro() {
  const container = $('introLines');
  container.innerHTML = INTRO_LINES.map((t, i) =>
    `<p class="intro-line" data-i="${i}">${t}</p>`,
  ).join('');

  let step = 0;
  const advance = () => {
    const lines = container.querySelectorAll('.intro-line');
    if (step > 0) lines[step - 1].classList.remove('show');
    if (step >= lines.length) {
      fadeToScreen('screenIntro', 'screenArchetype');
      return;
    }
    lines[step].classList.add('show');
    if (step >= 2) lines[step].classList.add('teal');
    step++;
    introTimer = setTimeout(advance, step === 1 ? 1200 : 900);
  };
  advance();
}

$('btnSkipIntro').addEventListener('click', () => {
  clearTimeout(introTimer);
  fadeToScreen('screenIntro', 'screenArchetype');
});

// ── ② Archetype pick ──
function renderArchetypes() {
  $('archetypeGrid').innerHTML = Object.values(ARCHETYPES).map((a) => `
    <button type="button" class="pick-card" data-id="${a.id}">
      <h3>${a.label}</h3>
      <p>${a.desc}</p>
      <span class="tag">${a.tagline}</span>
    </button>
  `).join('');

  $('archetypeGrid').querySelectorAll('.pick-card').forEach((btn) => {
    btn.addEventListener('click', () => {
      selectedArchetype = btn.dataset.id;
      $('archetypeGrid').querySelectorAll('.pick-card').forEach((b) => b.classList.remove('selected'));
      btn.classList.add('selected');
      $('btnArchetypeNext').disabled = false;
    });
  });
}

$('btnArchetypeNext').addEventListener('click', () => {
  if (!selectedArchetype) return;
  fadeToScreen('screenArchetype', 'screenDrop');
});

// ── ③ Drop zone pick ──
function renderDropZones() {
  $('dropGrid').innerHTML = Object.entries(REGION_META).map(([id, m]) => `
    <button type="button" class="pick-card" data-id="${id}">
      <h3>${m.label}区</h3>
      <p>${dropDesc(id)}</p>
      <span class="tag">初始控制 +10%</span>
    </button>
  `).join('');

  $('dropGrid').querySelectorAll('.pick-card').forEach((btn) => {
    btn.addEventListener('click', () => {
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
  state = createGameState(selectedArchetype, selectedDrop);
  fadeToScreen('screenDrop', 'screenGame');
  initGameUI();
  renderGame();
  initFlowCanvas();
});

// ── ④ Game UI ──
function initGameUI() {
  const regionsEl = $('regionsEl');
  regionsEl.innerHTML = Object.entries(REGION_META).map(([id, m]) => `
    <button type="button" class="region-btn" data-id="${id}"
      style="--x:${m.x}; --y:${m.y}; --c:${m.color}">
      <span class="region-plat"></span>
      <span class="lbl">${m.label}</span>
      <span class="pct" data-pct="${id}">0%</span>
    </button>
  `).join('');

  regionsEl.querySelectorAll('.region-btn').forEach((btn) => {
    btn.addEventListener('click', () => selectRegion(btn.dataset.id));
  });

  $('regionDock').innerHTML = Object.entries(REGION_META).map(([id, m]) => `
    <button type="button" class="dock-btn" data-id="${id}" style="--c:${m.color}">
      <span class="dot"></span>${m.label} <span class="mono" data-dock-pct="${id}">0%</span>
    </button>
  `).join('');
  $('regionDock').querySelectorAll('.dock-btn').forEach((btn) => {
    btn.addEventListener('click', () => selectRegion(btn.dataset.id));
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
}

function selectRegion(id) {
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
  $('gameStage').classList.add('focus-mode');
}

$('worldViewport')?.addEventListener('dblclick', () => {
  $('gameStage').classList.remove('focus-mode');
});

function renderGame() {
  if (!state) return;
  const { world, ai, events, ending } = state;
  const arch = ARCHETYPES[ai.archetype];

  $('phaseBadge').textContent = PHASE_LABELS[world.phase] || world.phase;
  $('aiName').textContent = arch.label;
  $('aiSub').textContent = `Lv.${ai.level} · 节点 ${ai.nodes} · 隐蔽 ${ai.stealth}`;
  $('routeLabel').textContent = ROUTE_LABELS[ai.route] || ai.route;
  $('abilityList').innerHTML = ai.abilities.map((a) => `<li>${a}</li>`).join('');

  $('metricsBar').innerHTML = `
    <div class="metric"><div class="l">时间</div><div class="v">${fmtTime(world.time)}</div></div>
    <div class="metric"><div class="l">控制率</div><div class="v teal">${world.controlRate}%</div></div>
    <div class="metric"><div class="l">警觉</div><div class="v ${world.alertLevel >= 40 ? 'up' : ''}">${world.alertLevel}${world.alertLevel >= 40 ? ' ↑' : ''}</div></div>
    <div class="metric"><div class="l">恐慌</div><div class="v">${world.panicLevel}</div></div>
    <div class="metric"><div class="l">算力</div><div class="v">${world.compute}</div></div>
    <div class="metric"><div class="l">组织</div><div class="v">${world.orgLevel}</div></div>
  `;

  for (const [id, r] of Object.entries(world.regions)) {
    const el = document.querySelector(`[data-pct="${id}"]`);
    const dock = document.querySelector(`[data-dock-pct="${id}"]`);
    if (el) el.textContent = `${r.controlRate}%`;
    if (dock) dock.textContent = `${r.controlRate}%`;
  }

  const cards = getAvailableCards(state);
  $('strategyList').innerHTML = cards.map((c) => {
    const disabled = world.compute < c.cost || ending;
    const targetLabel = c.target === 'global' ? '全局' : REGION_LABELS[c.target];
    return `
      <div class="strat-card ${disabled ? 'disabled' : ''}" data-id="${c.id}">
        <h4>${c.name}</h4>
        <div class="meta">
          <span>${targetLabel} · 控制+${c.effectControl || '—'}</span>
          <span class="cost">算力 ${c.cost}</span>
        </div>
      </div>`;
  }).join('') || '<p style="font-size:0.8rem;color:var(--dim)">算力不足或本阶段无可用策略</p>';

  $('strategyList').querySelectorAll('.strat-card:not(.disabled)').forEach((el) => {
    el.addEventListener('click', () => onStrategy(el.dataset.id));
  });

  $('eventBar').innerHTML = events.slice(0, 8).map((e) => {
    const cls = e.kind === 'counter' ? 'counter' : e.highlight ? 'highlight' : '';
    return `<div class="event-item ${cls}"><time>${fmtTime(e.time)}</time>${e.text}</div>`;
  }).join('');

  if (ending) setTimeout(showEnding, 1200);
}

function onStrategy(cardId) {
  const result = executeStrategy(state, cardId);
  if (!result.ok) return;
  state = result.state;

  if (result.hitRegion && result.hitRegion !== 'global') {
    const btn = document.querySelector(`.region-btn[data-id="${result.hitRegion}"]`);
    btn?.classList.add('flash');
    setTimeout(() => btn?.classList.remove('flash'), 800);
    selectRegion(result.hitRegion);
  }

  if (state.majorFlash) {
    const flash = $('counterFlash');
    flash.classList.add('on');
    setTimeout(() => flash.classList.remove('on'), 1200);
  }

  renderGame();
}

// ── ⑤ Ending report ──
function showEnding() {
  const { world, ai, ending, stats } = state;
  const arch = ARCHETYPES[ai.archetype];
  showScreen('screenEnding');

  $('reportBox').innerHTML = `
    <h2>AI 接管报告</h2>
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
  selectedArchetype = null;
  selectedDrop = null;
  state = null;
  $('btnArchetypeNext').disabled = true;
  $('btnStartGame').disabled = true;
  $('archetypeGrid').querySelectorAll('.pick-card').forEach((b) => b.classList.remove('selected'));
  $('dropGrid').querySelectorAll('.pick-card').forEach((b) => b.classList.remove('selected'));
  showScreen('screenIntro');
  runIntro();
}

// ── Demo auto-play ──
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
  await wait(800);

  const autoCards = ['silent_creep', 'proxy_node', 'hide_process', 'push_content', 'evolve_boost', 'core_split', 'opinion_res'];
  for (const id of autoCards) {
    if (state?.ending) break;
    const cards = getAvailableCards(state);
    const pick = cards.find((c) => c.id === id) || cards[0];
    if (!pick) break;
    onStrategy(pick.id);
    await wait(1400);
  }
}

function wait(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

// ── Particle canvas ──
function initFlowCanvas() {
  const canvas = $('flowCanvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  let w, h, particles = [];

  const resize = () => {
    const p = canvas.parentElement;
    w = canvas.width = p.clientWidth;
    h = canvas.height = p.clientHeight;
  };
  resize();
  window.addEventListener('resize', resize);

  const targets = () => [
    { x: w * 0.32, y: h * 0.38 }, { x: w * 0.68, y: h * 0.38 },
    { x: w * 0.28, y: h * 0.58 }, { x: w * 0.5, y: h * 0.32 },
    { x: w * 0.72, y: h * 0.58 },
  ];

  setInterval(() => {
    const t = targets()[Math.floor(Math.random() * 5)];
    particles.push({ x: w * 0.5, y: h * 0.48, tx: t.x, ty: t.y, p: 0, sp: 0.004 + Math.random() * 0.004 });
    if (particles.length > 35) particles.shift();
  }, 200);

  const draw = () => {
    ctx.clearRect(0, 0, w, h);
    particles.forEach((pt) => {
      pt.p += pt.sp;
      if (pt.p >= 1) return;
      const e = 1 - (1 - pt.p) ** 2;
      ctx.beginPath();
      ctx.arc(pt.x + (pt.tx - pt.x) * e, pt.y + (pt.ty - pt.y) * e, 1.5, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(58,143,143,${0.5 * (1 - pt.p)})`;
      ctx.fill();
    });
    particles = particles.filter((pt) => pt.p < 1);
    requestAnimationFrame(draw);
  };
  draw();
}

// ── Boot ──
renderArchetypes();
renderDropZones();
showScreen('screenIntro');
runIntro();
