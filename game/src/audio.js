// Synthesised sound: rain, clicks, bells, locks. No audio files.
let ctx = null;
let rainGain = null;

export function ensureAudio(muted) {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    startRain(muted);
  } catch { ctx = null; }
}

function startRain(muted) {
  const len = ctx.sampleRate * 2;
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {
    const white = Math.random() * 2 - 1;
    last = last * 0.82 + white * 0.18; // soften into rainfall
    data[i] = last * 0.6;
  }
  const src = ctx.createBufferSource();
  src.buffer = buffer; src.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass'; filter.frequency.value = 1400;
  rainGain = ctx.createGain();
  rainGain.gain.value = muted ? 0 : 0.05;
  src.connect(filter).connect(rainGain).connect(ctx.destination);
  src.start();
}

export function setMuted(muted) {
  if (rainGain) rainGain.gain.value = muted ? 0 : 0.05;
}

function tone(freq, dur, type = 'sine', gain = 0.12, when = 0) {
  if (!ctx) return;
  const t = ctx.currentTime + when;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type; osc.frequency.value = freq;
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(ctx.destination);
  osc.start(t); osc.stop(t + dur + 0.05);
}

export function clickSound() { tone(660, 0.07, 'triangle', 0.06); }
export function pickupSound() { tone(880, 0.12, 'triangle', 0.08); tone(1320, 0.16, 'triangle', 0.06, 0.07); }
export function lockSound() { tone(180, 0.18, 'square', 0.05); tone(1200, 0.08, 'square', 0.04, 0.1); }
export function unlockSound() { tone(520, 0.1, 'triangle', 0.09); tone(780, 0.14, 'triangle', 0.09, 0.09); tone(1040, 0.22, 'triangle', 0.08, 0.18); }
export function bellSound(note) {
  const scale = [523.25, 587.33, 659.25, 783.99, 880];
  const f = scale[(note - 1) % 5];
  tone(f, 1.4, 'sine', 0.16);
  tone(f * 2.76, 0.5, 'sine', 0.04);
}
export function failSound() { tone(196, 0.25, 'sawtooth', 0.045); }
export function flameSound() { tone(392, 0.3, 'triangle', 0.07); tone(587, 0.45, 'triangle', 0.06, 0.12); }
