// The four instruments of Tre, made in code with the Web Audio API (#222): sáo trúc (a bamboo flute: breath and a soft
// start), đàn bầu (one string that bends from a note to the next), đàn tranh (a plucked string), and trống (a drum with a
// deep skin and a rim). Each one is play(ac, dest, t, { f, to, len, v }): the note f (Hz) at the time t for len seconds,
// with the loudness v; to: the note of a bend. docs/reference/sounds.html plays each one alone.

// One buffer of noise for all: a new one for each sound costs time on an old phone.
const buffers = new WeakMap(); // audio context: { noise, strings }
function stock(ac) {
  let s = buffers.get(ac);
  if (!s) {
    const noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
    const data = noise.getChannelData(0);
    let seed = 7; // the same noise each time, so that a recording can be made again
    for (let i = 0; i < data.length; i++) { seed = (seed * 16807) % 2147483647; data[i] = (seed / 1073741824) - 1; }
    s = { noise, strings: new Map() };
    buffers.set(ac, s);
  }
  return s;
}
export function noiseSource(ac, { loop = false } = {}) {
  const src = ac.createBufferSource();
  src.buffer = stock(ac).noise;
  src.loop = loop;
  return src;
}

const gainAt = (ac, dest) => { const g = ac.createGain(); g.gain.value = 0; g.connect(dest); return g; };

function sao(ac, dest, t, { f, to = null, len, v }) {
  const g = gainAt(ac, dest);
  const end = t + Math.max(0.25, len * 0.96);
  // The breath comes first, then the tone. The end is soft too.
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(v * 0.3, t + Math.min(0.09, len * 0.3));
  g.gain.setTargetAtTime(v * 0.22, t + 0.12, 0.3);
  g.gain.setTargetAtTime(0, end - 0.1, 0.05);
  const stop = end + 0.3;
  const shake = ac.createOscillator();
  const deep = ac.createGain();
  shake.frequency.value = 5.2;
  deep.gain.setValueAtTime(0, t);
  deep.gain.linearRampToValueAtTime(len > 0.7 ? f * 0.007 : 0, t + Math.min(len, 0.7));
  shake.connect(deep);
  for (const [k, vol] of [[1, 1], [2, 0.18], [3, 0.06]]) {
    const o = ac.createOscillator();
    const og = ac.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(f * k * 0.985, t);
    o.frequency.linearRampToValueAtTime(f * k, t + 0.07);
    if (to) { o.frequency.setValueAtTime(f * k, t + len * 0.45); o.frequency.linearRampToValueAtTime(to * k, t + len * 0.62); }
    deep.connect(o.frequency);
    og.gain.value = vol;
    o.connect(og).connect(g);
    o.start(t);
    o.stop(stop);
  }
  const air = noiseSource(ac, { loop: true });
  const band = ac.createBiquadFilter();
  const ag = gainAt(ac, dest);
  band.type = 'bandpass';
  band.frequency.value = f * 2.1;
  band.Q.value = 1.6;
  ag.gain.setValueAtTime(0, t);
  ag.gain.linearRampToValueAtTime(v * 0.05, t + 0.035);
  ag.gain.setTargetAtTime(v * 0.014, t + 0.05, 0.06);
  ag.gain.setTargetAtTime(0, end - 0.1, 0.05);
  air.connect(band).connect(ag);
  air.start(t, (f % 7) / 7);
  air.stop(stop);
  shake.start(t);
  shake.stop(stop);
}

function bau(ac, dest, t, { f, to = null, len, v }) {
  // One string: a clear touch, a long tail, and the rod that bends it.
  const ring = Math.max(1.1, len * 1.25);
  const g = gainAt(ac, dest);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(v * 0.34, t + 0.012);
  g.gain.setTargetAtTime(0, t + 0.012, ring / 3.2);
  g.gain.setTargetAtTime(0, t + ring, 0.06);
  const stop = t + ring + 0.4;
  const shake = ac.createOscillator();
  const deep = ac.createGain();
  shake.frequency.value = 5.8;
  deep.gain.setValueAtTime(0, t);
  deep.gain.linearRampToValueAtTime(f * 0.012, t + Math.min(0.6, len * 0.6));
  shake.connect(deep);
  for (const [k, vol, type] of [[1, 1, 'sine'], [2, 0.24, 'sine'], [3, 0.1, 'triangle']]) {
    const o = ac.createOscillator();
    const og = ac.createGain();
    o.type = type;
    // The string starts a little low and slides in.
    o.frequency.setValueAtTime(f * k * 0.965, t);
    o.frequency.exponentialRampToValueAtTime(f * k, t + 0.09);
    if (to) { o.frequency.setValueAtTime(f * k, t + len * 0.3); o.frequency.exponentialRampToValueAtTime(to * k, t + len * 0.58); }
    deep.connect(o.frequency);
    og.gain.value = vol;
    o.connect(og).connect(g);
    o.start(t);
    o.stop(stop);
  }
  shake.start(t);
  shake.stop(stop);
}

// A plucked string (Karplus and Strong 1983): a short noise that goes around and gets softer. It is made one time for
// each note and kept.
const PLUCK = 1.7; // seconds
function pluckBuffer(ac, f) {
  const { strings } = stock(ac);
  const key = Math.round(f * 10);
  if (strings.has(key)) return strings.get(key);
  const rate = ac.sampleRate;
  const size = Math.floor(rate * PLUCK);
  const b = ac.createBuffer(1, size, rate);
  const d = b.getChannelData(0);
  const period = rate / f - 0.5;
  const n = Math.floor(period);
  const frac = period - n;
  let seed = 11;
  let low = 0;
  for (let i = 0; i <= n; i++) { seed = (seed * 16807) % 2147483647; low += ((seed / 1073741824) - 1 - low) * 0.55; d[i] = low; }
  let mean = 0;
  for (let i = 0; i <= n; i++) mean += d[i] / (n + 1);
  for (let i = 0; i <= n; i++) d[i] -= mean;
  const keep = 0.996 ** (220 / f + 0.4);
  for (let i = n + 2; i < size; i++) d[i] = keep * (d[i - n] * (0.5 - frac / 2) + d[i - n - 1] * 0.5 + d[i - n - 2] * (frac / 2));
  // The ends are soft: no jump at the start or at the stop.
  const a = Math.floor(rate * 0.003);
  const z = Math.floor(rate * 0.25);
  for (let i = 0; i < a; i++) d[i] *= i / a;
  for (let i = 0; i < z; i++) d[size - 1 - i] *= i / z;
  strings.set(key, b);
  return b;
}
function tranh(ac, dest, t, { f, len, v }) {
  const src = ac.createBufferSource();
  src.buffer = pluckBuffer(ac, f);
  const g = gainAt(ac, dest);
  const stop = t + Math.min(PLUCK, Math.max(0.6, len * 1.6));
  g.gain.setValueAtTime(v * 0.75, t);
  g.gain.setValueAtTime(v * 0.75, stop - 0.18);
  g.gain.linearRampToValueAtTime(0, stop - 0.01);
  src.connect(g);
  src.start(t);
  src.stop(stop);
}

function trong(ac, dest, t, { v }) {
  const g = gainAt(ac, dest);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(v * 0.75, t + 0.006);
  g.gain.setTargetAtTime(0, t + 0.006, 0.13);
  const o = ac.createOscillator();
  o.type = 'sine';
  o.frequency.setValueAtTime(128, t);
  o.frequency.exponentialRampToValueAtTime(62, t + 0.16);
  o.connect(g);
  o.start(t);
  o.stop(t + 1);
  // The stick on the skin.
  hit(ac, dest, t, { f: 520, q: 0.8, v: v * 0.3, tail: 0.02 });
}
function rim(ac, dest, t, { v }) {
  hit(ac, dest, t, { f: 1900, q: 3, v: v * 0.75, tail: 0.018 });
  hit(ac, dest, t, { f: 820, q: 5, v: v * 0.6, tail: 0.03 });
}
// A short noise in one band: a stick, a rim, a crack of wood.
export function hit(ac, dest, t, { f, q = 1, v, tail = 0.03 }) {
  const src = noiseSource(ac);
  const band = ac.createBiquadFilter();
  const g = gainAt(ac, dest);
  band.type = 'bandpass';
  band.frequency.value = f;
  band.Q.value = q;
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(v, t + 0.003);
  g.gain.setTargetAtTime(0, t + 0.003, tail);
  src.connect(band).connect(g);
  src.start(t, (f % 13) / 13);
  src.stop(t + tail * 9 + 0.02);
}

export const PLAY = Object.freeze({ sao, bau, tranh, trong, rim });
