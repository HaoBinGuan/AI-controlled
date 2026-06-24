/** 中央反馈区 — 纪录片式三阶段展示 */

let feedbackTimers = [];

function clearFeedbackTimers() {
  feedbackTimers.forEach(clearTimeout);
  feedbackTimers = [];
}

const STEPS = [
  { n: '01', label: '部署' },
  { n: '02', label: '扩散' },
  { n: '03', label: '结算' },
];

export function showIdleFeedback(hint = '选择策略指令 · 观察世界响应') {
  const el = document.getElementById('actionFeedback');
  if (!el) return;
  clearFeedbackTimers();
  el.className = 'action-feedback idle';
  el.innerHTML = `
    <p class="fb-kicker mono">态势监视</p>
    <p class="fb-idle-text">${hint}</p>
  `;
}

export function showRegionFeedback(regionLabel, controlRate, isFull = false, suggestNextLabel = null) {
  const el = document.getElementById('actionFeedback');
  if (!el) return;
  clearFeedbackTimers();
  el.className = 'action-feedback region-info' + (isFull ? ' region-full' : '');
  const nextHint = isFull && suggestNextLabel
    ? `<p class="fb-full-hint mono">建议转向 · ${suggestNextLabel}区</p>`
    : '';
  el.innerHTML = `
    <p class="fb-kicker mono">区域态势 · ${regionLabel}</p>
    <p class="fb-region-ctrl">控制率 <span class="mono">${controlRate}%</span>${isFull ? ' · 已满编' : ''}</p>
    ${nextHint}
  `;
}

/**
 * @param {{ name: string, target: string, eventText: string, desc?: string }} card
 * @param {(phase: number) => void} [onPhase]
 */
export function playActionFeedback(card, _deltas, onPhase) {
  const el = document.getElementById('actionFeedback');
  if (!el) return;

  clearFeedbackTimers();
  el.className = 'action-feedback active';

  const targetLabel = card.target === 'global' ? '全局' : `${card.targetLabel || card.target}`;

  el.innerHTML = `
    <div class="fb-header">
      <span class="fb-kicker mono">行动执行</span>
      <span class="fb-target mono">${targetLabel}</span>
    </div>
    <h4 class="fb-title">${card.name}</h4>
    ${card.desc ? `<p class="fb-desc mono">${card.desc}</p>` : ''}
    <div class="fb-steps" id="fbSteps">
      ${STEPS.map((s, i) => `
        <span class="fb-step ${i === 0 ? 'active' : ''}" data-step="${i}">
          <span class="fb-step-n mono">${s.n}</span>${s.label}
        </span>`).join('')}
    </div>
    <div class="fb-scanline"><div class="fb-scan-bar" id="fbBar"></div></div>
    <div class="fb-deltas" id="fbDeltas"></div>
    <p class="fb-event" id="fbEvent"></p>
  `;

  const steps = el.querySelectorAll('.fb-step');
  const bar = document.getElementById('fbBar');

  onPhase?.(0);

  feedbackTimers.push(setTimeout(() => {
    steps[0]?.classList.add('done');
    steps[1]?.classList.add('active');
    if (bar) bar.style.width = '62%';
    onPhase?.(1);
  }, 480));

  feedbackTimers.push(setTimeout(() => {
    steps[1]?.classList.add('done');
    steps[2]?.classList.add('active');
    if (bar) bar.style.width = '88%';
  }, 980));
}

export function showCounterFeedback(text) {
  const el = document.getElementById('actionFeedback');
  if (!el) return;
  clearFeedbackTimers();
  el.className = 'action-feedback counter-active';
  el.innerHTML = `
    <p class="fb-kicker mono accent-red">人类反制</p>
    <p class="fb-counter-text">${text}</p>
  `;
}

export function showPhaseFeedback(phaseLabel, text) {
  const el = document.getElementById('actionFeedback');
  if (!el) return;
  clearFeedbackTimers();
  el.className = 'action-feedback phase-active';
  el.innerHTML = `
    <p class="fb-kicker mono accent-amber">阶段推进 · ${phaseLabel}</p>
    <p class="fb-phase-text">${text}</p>
  `;
}

function buildDeltaHtml(d) {
  const items = [];
  if (d.regionDelta != null && d.regionLabel) {
    items.push(deltaItem(`${d.regionLabel}`, d.regionDelta, '%'));
  }
  if (d.control) items.push(deltaItem('全球控制', d.control, '%'));
  if (d.alert) items.push(deltaItem('警觉', d.alert, '', d.alert > 0));
  if (d.panic) items.push(deltaItem('恐慌', d.panic, '', d.panic > 0));
  if (d.compute) items.push(deltaItem('算力', d.compute, '', d.compute < 0));
  if (d.org) items.push(deltaItem('组织', d.org, '', d.org < 0));
  return items.join('') || '<span class="fb-delta neutral">态势微妙变化</span>';
}

function deltaItem(label, val, suffix = '', warn = false) {
  const sign = val > 0 ? '+' : '';
  const cls = val > 0 ? (warn ? 'warn' : 'up') : val < 0 ? 'down' : 'neutral';
  return `<span class="fb-delta ${cls}"><span class="fb-delta-l">${label}</span><span class="fb-delta-v mono">${sign}${val}${suffix}</span></span>`;
}

export function updateFeedbackResult(deltas, eventText) {
  const deltasEl = document.getElementById('fbDeltas');
  const eventEl = document.getElementById('fbEvent');
  const bar = document.getElementById('fbBar');
  const steps = document.querySelectorAll('.fb-step');
  steps.forEach((s) => s.classList.add('done'));
  steps[2]?.classList.add('active');
  if (bar) { bar.style.width = '100%'; bar.classList.add('done'); }
  if (deltasEl) deltasEl.innerHTML = buildDeltaHtml(deltas);
  if (eventEl) eventEl.textContent = eventText;
  document.getElementById('actionFeedback')?.classList.add('settled');
}

export function computeDeltas(before, after, card, focusRegion = null) {
  const regionId = card.target === 'focus'
    ? focusRegion
    : card.target !== 'global' ? card.target : null;
  const spillRegion = regionId && before.regions[regionId]?.controlRate >= 100
    ? Object.keys(after.regions).find((id) =>
      id !== regionId && after.regions[id].controlRate > before.regions[id].controlRate)
    : null;
  const displayRegion = spillRegion || regionId;
  return {
    control: after.controlRate - before.controlRate,
    alert: after.alertLevel - before.alertLevel,
    panic: after.panicLevel - before.panicLevel,
    compute: after.compute - before.compute,
    org: after.orgLevel - before.orgLevel,
    regionDelta: displayRegion
      ? after.regions[displayRegion].controlRate - before.regions[displayRegion].controlRate
      : null,
    regionLabel: displayRegion ? (REGION_LABELS?.[displayRegion] || displayRegion) : null,
  };
}

const REGION_LABELS = { media:'媒体', finance:'金融', gov:'政府', research:'科研', data:'数据' };
