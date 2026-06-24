/** 高级交互：镜头聚焦、数值缓动、事件 ticker */

import { REGION_META } from './data.js';
import { fmtTime } from './engine.js';

const EASE = (t) => 1 - (1 - t) ** 3;

export function focusCamera(regionId) {
  const meta = REGION_META[regionId];
  const scene = document.getElementById('worldScene');
  if (!meta || !scene) return;
  const nx = -parseFloat(meta.x) * 0.12;
  const ny = -parseFloat(meta.y) * 0.12;
  scene.style.transform = `translate(${nx}%, ${ny}%) scale(1.04)`;
  document.getElementById('screenGame')?.classList.add('focus-mode');
}

export function resetCamera() {
  const scene = document.getElementById('worldScene');
  if (scene) scene.style.transform = '';
  document.getElementById('screenGame')?.classList.remove('focus-mode');
}

export function animateValue(el, from, to, { suffix = '', duration = 520, decimals = 0 } = {}) {
  if (!el || from === to) {
    if (el) el.textContent = `${to}${suffix}`;
    return;
  }
  const start = performance.now();
  const diff = to - from;
  const step = (now) => {
    const p = Math.min(1, (now - start) / duration);
    const v = from + diff * EASE(p);
    el.textContent = `${decimals ? v.toFixed(decimals) : Math.round(v)}${suffix}`;
    if (p < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

function tickerClass(e) {
  if (e.kind === 'counter') return 'accent-red';
  if (e.kind === 'phase' || e.highlight) return 'accent-amber';
  if (e.kind === 'strategy') return 'accent-teal';
  return '';
}

export function renderEventTicker(events) {
  const track = document.getElementById('tickerTrack');
  if (!track) return;

  const items = (events.length ? events.slice(0, 12) : [{ time: 0, text: '模拟推演已启动 · 等待首次行动指令' }])
    .map((e) => {
      const cls = tickerClass(e);
      const time = e.time != null ? fmtTime(e.time) : '—';
      return `<span class="ticker-item ${cls}"><time>${time}</time>${e.text}</span>`;
    });

  const html = [...items, ...items].join('<span class="ticker-sep" aria-hidden="true">◆</span>');
  track.innerHTML = html;
  track.style.animation = 'none';
  void track.offsetWidth;
  track.style.animation = '';
}
