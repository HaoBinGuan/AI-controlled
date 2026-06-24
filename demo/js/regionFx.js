/** 区域视觉与悬停交互 — 控制率分级、循环动效、提示 */

import { REGION_META } from './data.js';

const TIERS = [
  { id: 'dormant', min: 0, label: '未渗透', hint: '尚未建立有效影响力' },
  { id: 'infiltrate', min: 15, label: '渗透中', hint: '代理节点正在扩散' },
  { id: 'occupied', min: 30, label: '已占领', hint: '区域决策链部分接管' },
  { id: 'dominant', min: 60, label: '主导区', hint: 'AI 影响力占绝对优势' },
  { id: 'full', min: 100, label: '完全控制', hint: '该区已纳入 AI 子网' },
];

export function getControlTier(rate) {
  let tier = TIERS[0];
  for (const t of TIERS) {
    if (rate >= t.min) tier = t;
  }
  return tier;
}

export function updateRegionVisuals(world) {
  for (const [id, r] of Object.entries(world.regions)) {
    const btn = document.querySelector(`.region-btn[data-id="${id}"]`);
    const link = document.querySelector(`.link-path[data-to="${id}"]`);
    if (!btn) continue;

    const rate = r.controlRate;
    const tier = getControlTier(rate);

    btn.style.setProperty('--ctrl', String(rate));
    btn.dataset.tier = tier.id;
    btn.classList.remove('ctrl-dormant', 'ctrl-infiltrate', 'ctrl-occupied', 'ctrl-dominant', 'ctrl-full');
    btn.classList.add(`ctrl-${tier.id}`);

    btn.classList.toggle('occupied', rate >= 30 && rate < 100);
    btn.classList.toggle('full', rate >= 100);

    if (link) {
      const opacity = 0.1 + (rate / 100) * 0.55;
      link.style.strokeOpacity = String(opacity);
      link.classList.toggle('link-active', rate >= 30);
      link.classList.toggle('link-dominant', rate >= 60);
    }
  }
}

export function getRegionCanvasTargets(state) {
  const area = document.getElementById('worldMapArea');
  if (!area) return [];

  return Object.entries(REGION_META).map(([id, meta]) => {
    const btn = document.querySelector(`.region-btn[data-id="${id}"]`);
    if (!btn) return null;
    const br = btn.getBoundingClientRect();
    const ar = area.getBoundingClientRect();
    const rate = state?.world?.regions?.[id]?.controlRate ?? 0;
    return {
      id,
      x: br.left + br.width / 2 - ar.left,
      y: br.top + br.height / 2 - ar.top,
      weight: 0.15 + (rate / 100) * 0.85,
      color: meta.color,
    };
  }).filter(Boolean);
}

let tooltipEl = null;
let hoverRingEl = null;

function positionHoverRing(btn) {
  if (!hoverRingEl || !btn) return;
  const plat = btn.querySelector('.region-plat');
  const area = document.getElementById('worldMapArea');
  if (!plat || !area) return;
  const pr = plat.getBoundingClientRect();
  const ar = area.getBoundingClientRect();
  const size = Math.max(pr.width, pr.height) * 1.8;
  hoverRingEl.style.width = hoverRingEl.style.height = `${size}px`;
  hoverRingEl.style.left = `${pr.left + pr.width / 2 - ar.left}px`;
  hoverRingEl.style.top = `${pr.top + pr.height / 2 - ar.top}px`;
  hoverRingEl.style.setProperty('--hc', btn.style.getPropertyValue('--c') || '#3a8f8f');
  hoverRingEl.classList.add('visible');
}

function hideHoverRing() {
  hoverRingEl?.classList.remove('visible');
}

function showTooltip(btn, id, world) {
  if (!tooltipEl || !world) return;
  const r = world.regions[id];
  const meta = REGION_META[id];
  const tier = getControlTier(r.controlRate);
  tooltipEl.innerHTML = `
    <span class="rt-label">${meta.label}区 · ${tier.label}</span>
    <span class="rt-ctrl mono">${r.controlRate}%</span>
    <span class="rt-hint">${tier.hint}</span>
  `;
  tooltipEl.style.setProperty('--tc', meta.color);
  tooltipEl.classList.remove('hidden');

  const area = document.getElementById('worldMapArea');
  const br = btn.getBoundingClientRect();
  const ar = area.getBoundingClientRect();
  const tx = br.left + br.width / 2 - ar.left;
  const ty = br.top - ar.top - 8;
  tooltipEl.style.left = `${tx}px`;
  tooltipEl.style.top = `${ty}px`;
  tooltipEl.style.transform = 'translate(-50%, -100%)';
}

function hideTooltip() {
  tooltipEl?.classList.add('hidden');
}

export function bindRegionInteractions(getState) {
  tooltipEl = document.getElementById('regionTooltip');
  hoverRingEl = document.getElementById('regionHoverRing');

  document.querySelectorAll('.region-btn').forEach((btn) => {
    const id = btn.dataset.id;

    btn.addEventListener('mouseenter', () => {
      const s = getState();
      if (!s) return;
      btn.classList.add('hover-preview');
      document.querySelector(`.link-path[data-to="${id}"]`)?.classList.add('link-hover');
      positionHoverRing(btn);
      showTooltip(btn, id, s.world);
    });

    btn.addEventListener('mouseleave', () => {
      btn.classList.remove('hover-preview');
      document.querySelector(`.link-path[data-to="${id}"]`)?.classList.remove('link-hover');
      hideHoverRing();
      hideTooltip();
    });
  });

  document.querySelectorAll('.dock-btn').forEach((btn) => {
    const id = btn.dataset.id;
    btn.addEventListener('mouseenter', () => {
      document.querySelector(`.region-btn[data-id="${id}"]`)?.classList.add('hover-preview');
      document.querySelector(`.link-path[data-to="${id}"]`)?.classList.add('link-hover');
    });
    btn.addEventListener('mouseleave', () => {
      document.querySelector(`.region-btn[data-id="${id}"]`)?.classList.remove('hover-preview');
      document.querySelector(`.link-path[data-to="${id}"]`)?.classList.remove('link-hover');
    });
  });
}
