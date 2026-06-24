/**
 * WebGL 粒子地球 — 借鉴 webgl-digital-globe 的点云 FUI 美学
 * @see https://github.com/e-Nicko/webgl-digital-globe
 */

import { REGION_META } from './data.js';

const REGION_IDS = ['media', 'finance', 'gov', 'research', 'data'];

const VS = `#version 300 es
precision highp float;
in vec3 aPos;
in float aSeed;
uniform mat4 uMatrix;
uniform vec2 uMouse;
uniform float uScatter;
uniform float uTime;
uniform float uGlobalCtrl;
uniform vec4 uRegions[5];
uniform vec3 uRegionColors[5];
out float vAlpha;
out vec3 vColor;
out float vHeat;

void main() {
  vec3 n = normalize(aPos);
  vec3 pos = aPos;

  vec4 clip = uMatrix * vec4(pos, 1.0);
  vec2 ndc = clip.xy / max(abs(clip.w), 0.001);
  float mDist = distance(ndc, uMouse);
  float push = uScatter * exp(-mDist * mDist * 10.0);
  pos += n * push * 0.14;

  float heat = 0.0;
  vec3 tint = vec3(0.12, 0.14, 0.16);
  for (int i = 0; i < 5; i++) {
    vec3 rd = normalize(uRegions[i].xyz);
    float ctrl = uRegions[i].w;
    if (ctrl < 0.01) continue;
    float align = dot(n, rd);
    float band = smoothstep(0.76, 0.996, align);
    heat += band * ctrl;
    tint = mix(tint, uRegionColors[i], band * ctrl * 0.92);
  }

  float night = smoothstep(-0.35, 0.55, n.y);
  float twinkle = 0.5 + 0.5 * sin(aSeed * 38.0 + uTime * 2.0);
  float rim = pow(1.0 - max(0.0, dot(n, normalize(vec3(0.15, 0.4, 1.0)))), 3.0);

  vHeat = heat;
  vColor = tint * (0.25 + night * 0.75);
  vColor += uRegionColors[0] * heat * 0.35;
  vColor += vec3(0.06, 0.16, 0.18) * rim * (0.35 + uGlobalCtrl * 0.4);
  vColor += vec3(0.15, 0.28, 0.28) * heat * twinkle * 0.25;

  vAlpha = (0.18 + night * 0.12 + heat * 0.82 + push * 0.4 + rim * 0.08) * (0.82 + twinkle * 0.18);
  vAlpha *= 0.85 + uGlobalCtrl * 0.15;

  gl_Position = uMatrix * vec4(pos, 1.0);
  gl_PointSize = (1.6 + heat * 3.8 + push * 2.8 + rim * 1.2) * (320.0 / -clip.z);
}
`;

const FS = `#version 300 es
precision highp float;
in float vAlpha;
in vec3 vColor;
in float vHeat;
out vec4 fragColor;
void main() {
  vec2 uv = gl_PointCoord - 0.5;
  float d = length(uv);
  if (d > 0.5) discard;
  float core = exp(-d * d * 10.0);
  float halo = exp(-d * d * 3.0) * 0.45;
  float bloom = exp(-d * d * 1.5) * vHeat * 0.35;
  vec3 col = vColor * (core + halo) + vColor * bloom;
  float a = (core + halo * 0.55 + bloom) * vAlpha;
  fragColor = vec4(col, a);
}
`;

function parseRgb(hex) {
  const h = (hex || '#3a8f8f').replace('#', '');
  return [
    parseInt(h.slice(0, 2), 16) / 255,
    parseInt(h.slice(2, 4), 16) / 255,
    parseInt(h.slice(4, 6), 16) / 255,
  ];
}

function regionDir(id) {
  const m = REGION_META[id];
  const lon = (parseFloat(m.x) / 100) * Math.PI * 1.15;
  const lat = (parseFloat(m.y) / 100) * Math.PI * 0.55;
  const cl = Math.cos(lat);
  return [cl * Math.sin(lon), Math.sin(lat), cl * Math.cos(lon)];
}

function fibonacciSphere(count, radius) {
  const pts = [];
  const ga = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < count; i++) {
    const y = 1 - (i / (count - 1)) * 2;
    const r = Math.sqrt(Math.max(0, 1 - y * y));
    const t = ga * i;
    pts.push({
      x: Math.cos(t) * r * radius,
      y: y * radius,
      z: Math.sin(t) * r * radius,
      seed: Math.random(),
    });
  }
  return pts;
}

function mat4Perspective(out, fovy, aspect, near, far) {
  const f = 1 / Math.tan(fovy / 2);
  out[0] = f / aspect; out[1] = 0; out[2] = 0; out[3] = 0;
  out[4] = 0; out[5] = f; out[6] = 0; out[7] = 0;
  out[8] = 0; out[9] = 0; out[10] = (far + near) / (near - far); out[11] = -1;
  out[12] = 0; out[13] = 0; out[14] = (2 * far * near) / (near - far); out[15] = 0;
  return out;
}

function mat4Multiply(out, a, b) {
  const o = new Float32Array(16);
  for (let c = 0; c < 4; c++) {
    for (let r = 0; r < 4; r++) {
      o[c * 4 + r] =
        a[0 * 4 + r] * b[c * 4 + 0] +
        a[1 * 4 + r] * b[c * 4 + 1] +
        a[2 * 4 + r] * b[c * 4 + 2] +
        a[3 * 4 + r] * b[c * 4 + 3];
    }
  }
  out.set(o);
  return out;
}

function mat4RotateY(out, a, rad) {
  const c = Math.cos(rad), s = Math.sin(rad);
  const r = new Float32Array([
    c, 0, s, 0,
    0, 1, 0, 0,
    -s, 0, c, 0,
    0, 0, 0, 1,
  ]);
  return mat4Multiply(out, a, r);
}

function mat4RotateX(out, a, rad) {
  const c = Math.cos(rad), s = Math.sin(rad);
  const r = new Float32Array([
    1, 0, 0, 0,
    0, c, -s, 0,
    0, s, c, 0,
    0, 0, 0, 1,
  ]);
  return mat4Multiply(out, a, r);
}

function mat4Identity() {
  return new Float32Array([
    1, 0, 0, 0,
    0, 1, 0, 0,
    0, 0, 1, 0,
    0, 0, 0, 1,
  ]);
}

let gl = null;
let program = null;
let raf = 0;
let running = false;
let canvas = null;
let posBuf = null;
let seedBuf = null;
let pointCount = 0;
let angleY = 0;
let angleX = -0.28;
let mouse = { x: 0, y: 0, active: false };
let scatter = 0;
let regionControls = REGION_IDS.map(() => 0);
let globalCtrl = 0;
let timeSec = 0;
let resizeHandler = null;
let mouseMoveHandler = null;
let mouseLeaveHandler = null;

function compile(type, src) {
  const s = gl.createShader(type);
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    console.warn('globeFx shader', gl.getShaderInfoLog(s));
    return null;
  }
  return s;
}

function buildProgram() {
  const vs = compile(gl.VERTEX_SHADER, VS);
  const fs = compile(gl.FRAGMENT_SHADER, FS);
  if (!vs || !fs) return null;
  const p = gl.createProgram();
  gl.attachShader(p, vs);
  gl.attachShader(p, fs);
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
    console.warn('globeFx link', gl.getProgramInfoLog(p));
    return null;
  }
  return p;
}

function uploadPoints(surface, shell) {
  const all = [...surface, ...shell];
  pointCount = all.length;
  const pos = new Float32Array(pointCount * 3);
  const seed = new Float32Array(pointCount);
  all.forEach((p, i) => {
    pos[i * 3] = p.x;
    pos[i * 3 + 1] = p.y;
    pos[i * 3 + 2] = p.z;
    seed[i] = p.seed;
  });
  posBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
  gl.bufferData(gl.ARRAY_BUFFER, pos, gl.STATIC_DRAW);
  seedBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, seedBuf);
  gl.bufferData(gl.ARRAY_BUFFER, seed, gl.STATIC_DRAW);
}

function drawFrame() {
  if (!running || !gl || !program) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    gl.viewport(0, 0, canvas.width, canvas.height);
  }

  angleY += 0.0018;
  timeSec += 0.016;
  const targetScatter = mouse.active ? 1 : 0;
  scatter += (targetScatter - scatter) * 0.06;

  const proj = mat4Perspective(new Float32Array(16), Math.PI / 4, w / Math.max(h, 1), 0.1, 100);
  let mv = mat4Identity();
  mat4RotateX(mv, mv, angleX);
  mat4RotateY(mv, mv, angleY);
  const mvp = mat4Multiply(new Float32Array(16), proj, mv);

  gl.clearColor(0, 0, 0, 0);
  gl.clear(gl.COLOR_BUFFER_BIT);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
  gl.useProgram(program);

  gl.uniformMatrix4fv(gl.getUniformLocation(program, 'uMatrix'), false, mvp);
  gl.uniform2f(gl.getUniformLocation(program, 'uMouse'), mouse.x, mouse.y);
  gl.uniform1f(gl.getUniformLocation(program, 'uScatter'), scatter);
  gl.uniform1f(gl.getUniformLocation(program, 'uTime'), timeSec);
  gl.uniform1f(gl.getUniformLocation(program, 'uGlobalCtrl'), globalCtrl);

  for (let i = 0; i < 5; i++) {
    const id = REGION_IDS[i];
    const dir = regionDir(id);
    const ctrl = regionControls[i];
    gl.uniform4f(
      gl.getUniformLocation(program, `uRegions[${i}]`),
      dir[0], dir[1], dir[2], ctrl,
    );
    const rgb = parseRgb(REGION_META[id].color);
    gl.uniform3f(
      gl.getUniformLocation(program, `uRegionColors[${i}]`),
      rgb[0], rgb[1], rgb[2],
    );
  }

  const aPos = gl.getAttribLocation(program, 'aPos');
  const aSeed = gl.getAttribLocation(program, 'aSeed');
  gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
  gl.enableVertexAttribArray(aPos);
  gl.vertexAttribPointer(aPos, 3, gl.FLOAT, false, 0, 0);
  gl.bindBuffer(gl.ARRAY_BUFFER, seedBuf);
  gl.enableVertexAttribArray(aSeed);
  gl.vertexAttribPointer(aSeed, 1, gl.FLOAT, false, 0, 0);
  gl.drawArrays(gl.POINTS, 0, pointCount);

  raf = requestAnimationFrame(drawFrame);
}

export function updateGlobeRegions(world) {
  if (!world?.regions) return;
  regionControls = REGION_IDS.map((id) => (world.regions[id]?.controlRate ?? 0) / 100);
  globalCtrl = world.controlRate / 100;
}

export function stopGlobeFx() {
  running = false;
  if (raf) cancelAnimationFrame(raf);
  raf = 0;
  if (resizeHandler) window.removeEventListener('resize', resizeHandler);
  if (mouseMoveHandler) canvas?.parentElement?.removeEventListener('mousemove', mouseMoveHandler);
  if (mouseLeaveHandler) canvas?.parentElement?.removeEventListener('mouseleave', mouseLeaveHandler);
  resizeHandler = mouseMoveHandler = mouseLeaveHandler = null;
  if (gl && posBuf) gl.deleteBuffer(posBuf);
  if (gl && seedBuf) gl.deleteBuffer(seedBuf);
  if (gl && program) gl.deleteProgram(program);
  gl = program = posBuf = seedBuf = canvas = null;
  scatter = 0;
  mouse.active = false;
}

export function startGlobeFx(globeCanvas) {
  stopGlobeFx();
  if (!globeCanvas) return null;

  canvas = globeCanvas;
  gl = canvas.getContext('webgl2', { alpha: true, antialias: true });
  if (!gl) {
    console.warn('globeFx: WebGL2 unavailable');
    return null;
  }

  program = buildProgram();
  if (!program) return null;

  const surface = fibonacciSphere(6200, 1);
  const shell = fibonacciSphere(1800, 1.12).map((p) => ({ ...p, seed: Math.random() }));
  uploadPoints(surface, shell);

  const area = canvas.parentElement;
  mouseMoveHandler = (e) => {
    const r = area.getBoundingClientRect();
    mouse.x = ((e.clientX - r.left) / r.width) * 2 - 1;
    mouse.y = -(((e.clientY - r.top) / r.height) * 2 - 1);
    mouse.active = true;
  };
  mouseLeaveHandler = () => { mouse.active = false; };
  area?.addEventListener('mousemove', mouseMoveHandler);
  area?.addEventListener('mouseleave', mouseLeaveHandler);

  running = true;
  raf = requestAnimationFrame(drawFrame);
  return () => stopGlobeFx();
}
