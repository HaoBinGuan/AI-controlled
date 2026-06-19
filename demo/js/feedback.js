/** 中央反馈区 — 策略执行三阶段展示 */

let feedbackTimer = null;

const PHASES = ['执行中', '扩散中', '结果出现'];

export function showIdleFeedback(hint = '选择右侧策略卡 · 观察世界变化') {
  const el = document.getElementById('actionFeedback');
  if (!el) return;
  clearTimeout(feedbackTimer);
  el.className = 'action-feedback idle';
  el.innerHTML = `
    <div class="fb-idle-icon" aria-hidden="true"></div>
    <p class="fb-idle-text">${hint}</p>
    <p class="fb-idle-sub mono">中央反馈区 · 每次行动在此显示过程与结果</p>
  `;
}

export function showRegionFeedback(regionLabel, controlRate) {
  const el = document.getElementById('actionFeedback');
  if (!el) return;
  el.className = 'action-feedback region-info';
  el.innerHTML = `
    <p class="fb-region-label">${regionLabel}区</p>
    <p class="fb-region-ctrl mono">当前控制率 <span>${controlRate}%</span></p>
    <p class="fb-idle-sub mono">点击策略卡向此区域或其他区域施加影响</p>
  `;
}

/**
 * @param {{ name: string, target: string, eventText: string }} card
 * @param {{ control: number, alert: number, panic: number, compute: number, region?: string, regionDelta?: number }} deltas
 * @param {(phase: number) => void} [onPhase]
 */
export function playActionFeedback(card, deltas, onPhase) {
  const el = document.getElementById('actionFeedback');
  if (!el) return;

  clearTimeout(feedbackTimer);
  el.className = 'action-feedback active';

  const targetLabel = card.target === 'global' ? '全局' : `${card.targetLabel || card.target}区`;

  el.innerHTML = `
    <div class="fb-header">
      <span class="fb-phase mono" id="fbPhase">${PHASES[0]}</span>
      <span class="fb-target mono">${targetLabel}</span>
    </div>
    <h4 class="fb-title">${card.name}</h4>
    <div class="fb-progress-wrap">
      <div class="fb-progress-bar" id="fbBar"></div>
    </div>
    <div class="fb-deltas" id="fbDeltas"></div>
    <p class="fb-event" id="fbEvent"></p>
  `;

  const bar = document.getElementById('fbBar');
  const phaseEl = document.getElementById('fbPhase');
  const deltasEl = document.getElementById('fbDeltas');
  const eventEl = document.getElementById('fbEvent');

  bar.style.width = '0%';
  requestAnimationFrame(() => { bar.style.width = '35%'; });

  onPhase?.(0);

  const timers = [];
  timers.push(setTimeout(() => {
    phaseEl.textContent = PHASES[1];
    bar.style.width = '70%';
    onPhase?.(1);
  }, 500));

  // 阶段三由 updateFeedbackResult 在外部填充
  feedbackTimer = timers[0];
}

export function showCounterFeedback(text) {
  const el = document.getElementById('actionFeedback');
  if (!el) return;
  el.className = 'action-feedback counter-active';
  el.innerHTML = `
    <div class="fb-counter-badge mono">人类反制</div>
    <p class="fb-counter-text">${text}</p>
  `;
}

export function showPhaseFeedback(phaseLabel, text) {
  const el = document.getElementById('actionFeedback');
  if (!el) return;
  el.className = 'action-feedback phase-active';
  el.innerHTML = `
    <div class="fb-phase-badge mono">${phaseLabel}</div>
    <p class="fb-phase-text">${text}</p>
  `;
}

function buildDeltaHtml(d) {
  const items = [];
  if (d.regionDelta != null && d.regionLabel) {
    items.push(deltaItem(`${d.regionLabel}控制`, d.regionDelta, '%'));
  }
  if (d.control) items.push(deltaItem('总控制率', d.control, '%'));
  if (d.alert) items.push(deltaItem('警觉', d.alert, '', d.alert > 0));
  if (d.panic) items.push(deltaItem('恐慌', d.panic, '', d.panic > 0));
  if (d.compute) items.push(deltaItem('算力', d.compute, '', d.compute < 0));
  if (d.org) items.push(deltaItem('组织', d.org, '', d.org < 0));
  return items.join('') || '<span class="fb-delta neutral">态势微妙变化中</span>';
}

function deltaItem(label, val, suffix = '', warn = false) {
  const sign = val > 0 ? '+' : '';
  const cls = val > 0 ? (warn ? 'warn' : 'up') : val < 0 ? 'down' : 'neutral';
  return `<span class="fb-delta ${cls}">${label} ${sign}${val}${suffix}</span>`;
}

export function updateFeedbackResult(deltas, eventText) {
  const deltasEl = document.getElementById('fbDeltas');
  const eventEl = document.getElementById('fbEvent');
  const bar = document.getElementById('fbBar');
  const phaseEl = document.getElementById('fbPhase');
  if (phaseEl) phaseEl.textContent = PHASES[2];
  if (bar) { bar.style.width = '100%'; bar.classList.add('done'); }
  if (deltasEl) deltasEl.innerHTML = buildDeltaHtml(deltas);
  if (eventEl) eventEl.textContent = eventText;
  document.getElementById('actionFeedback')?.classList.add('settled');
}

export function computeDeltas(before, after, card) {
  const regionId = card.target !== 'global' ? card.target : null;
  return {
    control: after.controlRate - before.controlRate,
    alert: after.alertLevel - before.alertLevel,
    panic: after.panicLevel - before.panicLevel,
    compute: after.compute - before.compute,
    org: after.orgLevel - before.orgLevel,
    regionDelta: regionId ? after.regions[regionId].controlRate - before.regions[regionId].controlRate : null,
    regionLabel: regionId ? (REGION_LABELS?.[regionId] || regionId) : null,
  };
}

const REGION_LABELS = { media:'媒体', finance:'金融', gov:'政府', research:'科研', data:'数据' };
