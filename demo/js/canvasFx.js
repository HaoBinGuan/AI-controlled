/** 可启停的 canvas 特效 — 区域感知粒子 + 核心环境循环 */

let flowRaf = 0;
let flowTimer = 0;
let burstRaf = 0;
let flowParticles = [];
let burstParticles = [];
let flowCtx = null;
let burstCtx = null;
let flowSize = { w: 0, h: 0 };
let burstSize = { w: 0, h: 0 };
let running = false;
let regionTargetProvider = null;
let ambientPhase = 0;

function onResize(flowCanvas, burstCanvas) {
  if (flowCanvas?.parentElement) {
    flowSize.w = flowCanvas.width = flowCanvas.parentElement.clientWidth;
    flowSize.h = flowCanvas.height = flowCanvas.parentElement.clientHeight;
  }
  if (burstCanvas?.parentElement) {
    burstSize.w = burstCanvas.width = burstCanvas.parentElement.clientWidth;
    burstSize.h = burstCanvas.height = burstCanvas.parentElement.clientHeight;
  }
}

function defaultTargets() {
  const { w, h } = flowSize;
  return [
    { x: w * 0.28, y: h * 0.32, weight: 1, color: '#7a6b9a' },
    { x: w * 0.72, y: h * 0.32, weight: 1, color: '#8a7a4a' },
    { x: w * 0.22, y: h * 0.62, weight: 1, color: '#4a6a8a' },
    { x: w * 0.5, y: h * 0.22, weight: 1, color: '#4a8a7a' },
    { x: w * 0.78, y: h * 0.62, weight: 1, color: '#6a5a8a' },
  ];
}

function pickTarget() {
  const list = regionTargetProvider?.() || defaultTargets();
  if (!list.length) return defaultTargets()[0];
  const total = list.reduce((s, t) => s + (t.weight || 1), 0);
  let roll = Math.random() * total;
  for (const t of list) {
    roll -= t.weight || 1;
    if (roll <= 0) return t;
  }
  return list[list.length - 1];
}

function parseColor(hex) {
  const h = (hex || '#3a8f8f').replace('#', '');
  return {
    r: parseInt(h.slice(0, 2), 16),
    g: parseInt(h.slice(2, 4), 16),
    b: parseInt(h.slice(4, 6), 16),
  };
}

function drawAmbientCore(ctx, w, h, phase) {
  const cx = w * 0.5;
  const cy = h * 0.48;
  const pulse = 0.5 + Math.sin(phase * 1.2) * 0.5;

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 3; i++) {
    const r = 28 + i * 18 + pulse * 6;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(58,143,143,${0.04 + (2 - i) * 0.02})`;
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  ctx.beginPath();
  ctx.arc(cx, cy, 4 + pulse * 2, 0, Math.PI * 2);
  ctx.fillStyle = `rgba(58,143,143,${0.15 + pulse * 0.1})`;
  ctx.fill();
  ctx.restore();
}

function tickFlow() {
  if (!running || !flowCtx) return;
  const { w, h } = flowSize;
  ambientPhase += 0.016;
  flowCtx.clearRect(0, 0, w, h);
  drawAmbientCore(flowCtx, w, h, ambientPhase);

  for (const pt of flowParticles) {
    pt.p += pt.sp;
    if (pt.p >= 1) continue;
    const e = 1 - (1 - pt.p) ** 2;
    const x = pt.x + (pt.tx - pt.x) * e;
    const y = pt.y + (pt.ty - pt.y) * e;
    const a = pt.a * (1 - pt.p);
    flowCtx.beginPath();
    flowCtx.arc(x, y, pt.size, 0, Math.PI * 2);
    flowCtx.fillStyle = `rgba(${pt.rgb},${a})`;
    flowCtx.fill();
  }
  flowParticles = flowParticles.filter((pt) => pt.p < 1);
  flowRaf = requestAnimationFrame(tickFlow);
}

function tickBurst() {
  if (!running || !burstCtx) return;
  const { w, h } = burstSize;
  burstCtx.clearRect(0, 0, w, h);
  for (const pt of burstParticles) {
    pt.p += pt.sp;
    if (pt.p >= 1) continue;
    const e = 1 - (1 - pt.p) ** 2;
    const x = pt.x + (pt.tx - pt.x) * e;
    const y = pt.y + (pt.ty - pt.y) * e;
    burstCtx.beginPath();
    burstCtx.arc(x, y, pt.size * (1 - pt.p * 0.5), 0, Math.PI * 2);
    burstCtx.fillStyle = `rgba(${pt.rgb},${0.65 * (1 - pt.p)})`;
    burstCtx.fill();
  }
  burstParticles = burstParticles.filter((pt) => pt.p < 1);
  burstRaf = requestAnimationFrame(tickBurst);
}

export function setRegionTargetProvider(fn) {
  regionTargetProvider = fn;
}

export function stopCanvasFx() {
  running = false;
  if (flowRaf) cancelAnimationFrame(flowRaf);
  if (burstRaf) cancelAnimationFrame(burstRaf);
  if (flowTimer) clearInterval(flowTimer);
  flowRaf = burstRaf = flowTimer = 0;
  flowParticles = [];
  burstParticles = [];
  ambientPhase = 0;
}

export function startCanvasFx(flowCanvas, burstCanvas) {
  stopCanvasFx();
  if (!flowCanvas || !burstCanvas) return;

  flowCtx = flowCanvas.getContext('2d');
  burstCtx = burstCanvas.getContext('2d');
  onResize(flowCanvas, burstCanvas);

  const resizeHandler = () => onResize(flowCanvas, burstCanvas);
  window.addEventListener('resize', resizeHandler);

  running = true;
  flowTimer = setInterval(() => {
    if (!running || flowSize.w === 0) return;
    const t = pickTarget();
    const { r, g, b } = parseColor(t.color);
    flowParticles.push({
      x: flowSize.w * 0.5,
      y: flowSize.h * 0.48,
      tx: t.x,
      ty: t.y,
      p: 0,
      sp: 0.003 + Math.random() * 0.0025,
      rgb: `${r},${g},${b}`,
      a: 0.35 + (t.weight || 0.5) * 0.25,
      size: 1 + (t.weight || 0.5) * 1.2,
    });
    if (flowParticles.length > 28) flowParticles.shift();
  }, 240);

  flowRaf = requestAnimationFrame(tickFlow);
  burstRaf = requestAnimationFrame(tickBurst);

  return resizeHandler;
}

export function spawnBurst(from, to, color) {
  if (!running) return;
  const { r, g, b } = parseColor(color);
  const rgb = `${r},${g},${b}`;
  for (let i = 0; i < 14; i++) {
    burstParticles.push({
      x: from.x, y: from.y,
      tx: to.x + (Math.random() - 0.5) * 16,
      ty: to.y + (Math.random() - 0.5) * 16,
      p: (i / 14) * 0.12,
      sp: 0.02 + Math.random() * 0.01,
      rgb,
      size: 1.2 + Math.random() * 1.5,
    });
  }
  if (burstParticles.length > 80) burstParticles.splice(0, burstParticles.length - 80);
}
