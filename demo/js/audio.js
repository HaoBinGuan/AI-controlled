/** Web Audio 音效 — 无需外部文件 */

let ctx = null;
let muted = false;

function getCtx() {
  if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
  return ctx;
}

function resume() {
  const c = getCtx();
  if (c.state === 'suspended') c.resume();
}

function tone(freq, dur, type = 'sine', vol = 0.08, when = 0) {
  if (muted) return;
  resume();
  const c = getCtx();
  const t = c.currentTime + when;
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  gain.gain.setValueAtTime(vol, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
  osc.connect(gain);
  gain.connect(c.destination);
  osc.start(t);
  osc.stop(t + dur + 0.05);
}

function noiseBurst(dur = 0.15, vol = 0.04) {
  if (muted) return;
  resume();
  const c = getCtx();
  const bufferSize = c.sampleRate * dur;
  const buffer = c.createBuffer(1, bufferSize, c.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
  const src = c.createBufferSource();
  const gain = c.createGain();
  src.buffer = buffer;
  gain.gain.setValueAtTime(vol, c.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
  src.connect(gain);
  gain.connect(c.destination);
  src.start();
}

export const sfx = {
  click: () => tone(520, 0.06, 'sine', 0.05),
  select: () => { tone(330, 0.08, 'triangle', 0.06); tone(440, 0.1, 'triangle', 0.05, 0.05); },
  intro: () => { tone(110, 0.4, 'sine', 0.06); tone(165, 0.5, 'sine', 0.04, 0.15); },
  introHit: () => { tone(220, 0.2, 'square', 0.03); noiseBurst(0.08, 0.02); },
  execute: () => {
    tone(180, 0.12, 'sawtooth', 0.04);
    tone(360, 0.15, 'sine', 0.05, 0.06);
    noiseBurst(0.1, 0.025);
  },
  spread: () => {
    [440, 554, 659].forEach((f, i) => tone(f, 0.2, 'sine', 0.035, i * 0.07));
  },
  result: (positive = true) => {
    if (positive) {
      tone(523, 0.15, 'sine', 0.05);
      tone(659, 0.2, 'sine', 0.04, 0.1);
    } else {
      tone(200, 0.25, 'sawtooth', 0.04);
    }
  },
  counter: () => {
    tone(150, 0.3, 'square', 0.05);
    tone(120, 0.4, 'square', 0.04, 0.1);
    noiseBurst(0.2, 0.035);
  },
  phase: () => {
    tone(277, 0.3, 'triangle', 0.05);
    tone(349, 0.35, 'triangle', 0.04, 0.12);
  },
  ending: () => {
    tone(130, 0.6, 'sine', 0.06);
    tone(98, 0.8, 'sine', 0.05, 0.2);
    tone(65, 1.0, 'sine', 0.04, 0.4);
  },
  metricUp: () => tone(600, 0.08, 'sine', 0.03),
  metricDown: () => tone(300, 0.1, 'triangle', 0.03),
};

export function setMuted(v) {
  muted = v;
}

export function isMuted() {
  return muted;
}

export function initAudioOnGesture() {
  resume();
}
