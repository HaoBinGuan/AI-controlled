/** 中央战情合成层 — 星野、轨道、数据弧、扫描光 */

let raf = 0;
let running = false;
let ctx = null;
let canvas = null;
let phase = 0;
let stars = [];
let arcs = [];
let targetProvider = null;

function initStars(w, h) {
  stars = [];
  for (let i = 0; i < 120; i++) {
    stars.push({
      x: Math.random() * w,
      y: Math.random() * h,
      r: Math.random() * 1.2 + 0.3,
      tw: Math.random() * Math.PI * 2,
      sp: 0.002 + Math.random() * 0.004,
    });
  }
}

function center(w, h) {
  return { x: w * 0.5, y: h * 0.48 };
}

function drawStars(w, h) {
  for (const s of stars) {
    s.tw += s.sp;
    const a = 0.15 + Math.sin(s.tw) * 0.12;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(232,228,220,${a})`;
    ctx.fill();
  }
}

function drawHorizon(w, h, c) {
  const grad = ctx.createRadialGradient(c.x, c.y, 20, c.x, c.y, Math.min(w, h) * 0.48);
  grad.addColorStop(0, 'rgba(58,143,143,0.14)');
  grad.addColorStop(0.35, 'rgba(58,143,143,0.05)');
  grad.addColorStop(0.65, 'rgba(201,166,107,0.03)');
  grad.addColorStop(1, 'transparent');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.beginPath();
  ctx.ellipse(c.x, c.y, w * 0.38, h * 0.22, 0, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(58,143,143,0.08)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.restore();
}

function drawOrbitalRings(w, h, c) {
  ctx.save();
  ctx.translate(c.x, c.y);
  const rings = [
    { rx: w * 0.22, ry: h * 0.1, rot: phase * 0.3, a: 0.06 },
    { rx: w * 0.32, ry: h * 0.14, rot: -phase * 0.2, a: 0.05 },
    { rx: w * 0.42, ry: h * 0.18, rot: phase * 0.12, a: 0.04 },
  ];
  for (const ring of rings) {
    ctx.beginPath();
    ctx.ellipse(0, 0, ring.rx, ring.ry, ring.rot, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(201,166,107,${ring.a})`;
    ctx.setLineDash([4, 12]);
    ctx.lineWidth = 1;
    ctx.stroke();
  }
  ctx.restore();
}

function drawTacticalGrid(w, h, c) {
  ctx.save();
  ctx.strokeStyle = 'rgba(58,143,143,0.04)';
  ctx.lineWidth = 1;
  for (let i = 1; i <= 4; i++) {
    const r = (Math.min(w, h) * 0.12) * i;
    ctx.beginPath();
    ctx.arc(c.x, c.y, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  for (let a = 0; a < 8; a++) {
    const ang = (a / 8) * Math.PI * 2 + phase * 0.05;
    ctx.beginPath();
    ctx.moveTo(c.x, c.y);
    ctx.lineTo(c.x + Math.cos(ang) * w * 0.45, c.y + Math.sin(ang) * h * 0.38);
    ctx.stroke();
  }
  ctx.restore();
}

function drawArcs(w, h, c, targets) {
  arcs = targets.map((t, i) => {
    const weight = t.weight || 0.2;
    const col = t.color || '#3a8f8f';
    const mx = (c.x + t.x) / 2;
    const my = Math.min(c.y, t.y) - 30 - i * 8;
    return { c, t, mx, my, weight, col, pulse: (phase * 2 + i * 0.7) % 1 };
  });

  for (const a of arcs) {
    const { r, g, b } = parseHex(a.col);
    ctx.beginPath();
    ctx.moveTo(a.c.x, a.c.y);
    ctx.quadraticCurveTo(a.mx, a.my, a.t.x, a.t.y);
    ctx.strokeStyle = `rgba(${r},${g},${b},${0.08 + a.weight * 0.25})`;
    ctx.lineWidth = 0.8 + a.weight * 1.2;
    ctx.stroke();

    const px = a.c.x + (a.t.x - a.c.x) * a.pulse + (a.mx - a.c.x) * Math.sin(a.pulse * Math.PI) * 0.5;
    const py = a.c.y + (a.t.y - a.c.y) * a.pulse + (a.my - a.c.y) * Math.sin(a.pulse * Math.PI) * 0.5;
    ctx.beginPath();
    ctx.arc(px, py, 1.5 + a.weight * 2, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(${r},${g},${b},${0.5 + a.weight * 0.4})`;
    ctx.fill();
  }
}

function drawCoreBloom(w, h, c) {
  const pulse = 0.5 + Math.sin(phase * 1.5) * 0.5;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createRadialGradient(c.x, c.y, 0, c.x, c.y, 55 + pulse * 15);
  g.addColorStop(0, `rgba(58,143,143,${0.25 + pulse * 0.1})`);
  g.addColorStop(0.4, 'rgba(58,143,143,0.06)');
  g.addColorStop(1, 'transparent');
  ctx.fillStyle = g;
  ctx.fillRect(c.x - 80, c.y - 80, 160, 160);
  ctx.restore();
}

function drawScanSweep(w, h) {
  const y = ((phase * 0.15) % 1) * h;
  const g = ctx.createLinearGradient(0, y - 40, 0, y + 40);
  g.addColorStop(0, 'transparent');
  g.addColorStop(0.5, 'rgba(58,143,143,0.04)');
  g.addColorStop(1, 'transparent');
  ctx.fillStyle = g;
  ctx.fillRect(0, y - 40, w, 80);
}

function parseHex(hex) {
  const h = (hex || '#3a8f8f').replace('#', '');
  return {
    r: parseInt(h.slice(0, 2), 16),
    g: parseInt(h.slice(2, 4), 16),
    b: parseInt(h.slice(4, 6), 16),
  };
}

function tick() {
  if (!running || !ctx || !canvas) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    initStars(w, h);
  }

  phase += 0.016;
  ctx.clearRect(0, 0, w, h);

  const c = center(w, h);
  drawHorizon(w, h, c);
  drawTacticalGrid(w, h, c);
  drawStars(w, h);
  drawOrbitalRings(w, h, c);

  const targets = targetProvider?.() || [];
  if (targets.length) drawArcs(w, h, c, targets);

  drawCoreBloom(w, h, c);
  drawScanSweep(w, h);

  raf = requestAnimationFrame(tick);
}

export function setSceneTargetProvider(fn) {
  targetProvider = fn;
}

export function stopSceneComposer() {
  running = false;
  if (raf) cancelAnimationFrame(raf);
  raf = 0;
  ctx = canvas = null;
  stars = [];
}

export function startSceneComposer(sceneCanvas) {
  stopSceneComposer();
  if (!sceneCanvas) return;
  canvas = sceneCanvas;
  ctx = canvas.getContext('2d');
  if (!ctx) return;
  running = true;
  raf = requestAnimationFrame(tick);
}
