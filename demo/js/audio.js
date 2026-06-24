/** Web Audio 音效 — 纪录片式低频氛围 */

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

function tone(freq, dur, type = 'sine', vol = 0.06, when = 0, decay = 0.85) {
  if (muted) return;
  resume();
  const c = getCtx();
  const t = c.currentTime + when;
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(vol, t + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur * decay);
  osc.connect(gain);
  gain.connect(c.destination);
  osc.start(t);
  osc.stop(t + dur + 0.08);
}

function noiseBurst(dur = 0.12, vol = 0.025) {
  if (muted) return;
  resume();
  const c = getCtx();
  const bufferSize = c.sampleRate * dur;
  const buffer = c.createBuffer(1, bufferSize, c.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize) ** 2;
  const src = c.createBufferSource();
  const gain = c.createGain();
  const filter = c.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 800;
  src.buffer = buffer;
  gain.gain.setValueAtTime(vol, c.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + dur);
  src.connect(filter);
  filter.connect(gain);
  gain.connect(c.destination);
  src.start();
}

export const sfx = {
  click: () => tone(380, 0.05, 'sine', 0.04),
  select: () => { tone(220, 0.12, 'sine', 0.05); tone(293, 0.15, 'sine', 0.035, 0.06); },
  intro: () => { tone(82, 0.5, 'sine', 0.05); tone(123, 0.6, 'sine', 0.03, 0.2); },
  introHit: () => { tone(165, 0.25, 'sine', 0.04); noiseBurst(0.06, 0.015); },
  execute: () => {
    tone(130, 0.18, 'sine', 0.045);
    tone(196, 0.22, 'sine', 0.035, 0.08);
    noiseBurst(0.08, 0.018);
  },
  spread: () => {
    [262, 330, 392].forEach((f, i) => tone(f, 0.25, 'sine', 0.028, i * 0.09));
  },
  result: (positive = true) => {
    if (positive) {
      tone(440, 0.18, 'sine', 0.04);
      tone(554, 0.22, 'sine', 0.03, 0.1);
    } else {
      tone(147, 0.3, 'sine', 0.035);
    }
  },
  counter: () => {
    tone(98, 0.35, 'sine', 0.045);
    tone(73, 0.45, 'sine', 0.035, 0.12);
    noiseBurst(0.15, 0.02);
  },
  phase: () => {
    tone(220, 0.35, 'sine', 0.04);
    tone(277, 0.4, 'sine', 0.03, 0.14);
  },
  ending: () => {
    tone(98, 0.7, 'sine', 0.05);
    tone(73, 0.9, 'sine', 0.04, 0.25);
    tone(55, 1.1, 'sine', 0.03, 0.5);
  },
  metricUp: () => tone(520, 0.06, 'sine', 0.022),
  metricDown: () => tone(260, 0.08, 'sine', 0.022),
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
