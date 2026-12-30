// The sounds of the place (#222), made in code: long beds (the river, the wind in the bamboo, the rain, the insects, the
// fire) and small calls now and then (a frog, a cricket, a crack of the fire, a bubble of the pot, children far away, a
// rooster). src/core/soundplaces.js says how loud each one is and from which side.
import { noiseSource, hit } from './instruments.js';

const glide = (ac, dest, t, { type = 'sine', from, to, len, v, rise = 0.02 }) => {
  const o = ac.createOscillator();
  const g = ac.createGain();
  o.type = type;
  o.frequency.setValueAtTime(from, t);
  o.frequency.exponentialRampToValueAtTime(to, t + len);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(v, t + Math.min(rise, len / 3));
  g.gain.setValueAtTime(v, t + len * 0.6);
  g.gain.linearRampToValueAtTime(0, t + len);
  o.connect(g).connect(dest);
  o.start(t);
  o.stop(t + len + 0.02);
};

// The calls: name: { every: [from, to] seconds between two, play(ac, dest, t, rng) }.
export const CALLS = Object.freeze({
  crickets: { every: [0.9, 2.4], play(ac, dest, t, rng) {
    const f = 3900 + rng.next() * 500;
    const n = 3 + Math.floor(rng.next() * 3);
    for (let i = 0; i < n; i++) glide(ac, dest, t + i * 0.075, { type: 'triangle', from: f, to: f * 1.02, len: 0.05, v: 0.045, rise: 0.012 });
  } },
  frogs: { every: [0.8, 2.6], play(ac, dest, t, rng) {
    const f = 105 + rng.next() * 60;
    const n = 1 + Math.floor(rng.next() * 3);
    for (let i = 0; i < n; i++) for (const [k, v] of [[1, 0.13], [2.02, 0.07], [4.1, 0.025]]) glide(ac, dest, t + i * 0.2, { type: 'triangle', from: f * k, to: f * k * 0.78, len: 0.13, v });
  } },
  river: { every: [0.6, 2.2], play(ac, dest, t, rng) {
    const f = 380 + rng.next() * 420;
    glide(ac, dest, t, { from: f, to: f * 1.7, len: 0.07, v: 0.05 });
    if (rng.next() < 0.5) glide(ac, dest, t + 0.09, { from: f * 1.2, to: f * 2, len: 0.05, v: 0.035 });
  } },
  fire: { every: [0.12, 0.7], play(ac, dest, t, rng) {
    hit(ac, dest, t, { f: 1200 + rng.next() * 2600, q: 1.5, v: 0.12 + rng.next() * 0.2, tail: 0.008 + rng.next() * 0.012 });
  } },
  // The pot sings: bubbles that come up in the five notes, and the lid that knocks.
  pot: { every: [0.25, 0.8], play(ac, dest, t, rng) {
    const f = rng.pick([196, 220, 261.6, 293.7, 329.6]);
    glide(ac, dest, t, { from: f, to: f * 1.35, len: 0.09, v: 0.11 });
    if (rng.next() < 0.16) hit(ac, dest, t + 0.12, { f: 640, q: 4, v: 0.22, tail: 0.03 });
  } },
  // Children who play far away: calls that go up and down, and a laugh.
  children: { every: [5, 13], play(ac, dest, t, rng) {
    const f = 440 + rng.next() * 160;
    if (rng.next() < 0.5) for (let i = 0; i < 4; i++) glide(ac, dest, t + i * 0.15, { type: 'triangle', from: f * (1.35 - i * 0.07), to: f * (1.12 - i * 0.07), len: 0.11, v: 0.05 });
    else {
      glide(ac, dest, t, { type: 'triangle', from: f, to: f * 1.4, len: 0.3, v: 0.05, rise: 0.06 });
      glide(ac, dest, t + 0.34, { type: 'triangle', from: f * 1.45, to: f * 1.05, len: 0.5, v: 0.05, rise: 0.06 });
    }
  } },
  rooster: { every: [16, 34], play(ac, dest, t) {
    for (const [at, from, to, len, v] of [[0, 480, 620, 0.16, 0.1], [0.2, 620, 760, 0.16, 0.12], [0.42, 760, 900, 0.22, 0.14], [0.66, 900, 520, 0.75, 0.13]]) {
      glide(ac, dest, t + at, { type: 'triangle', from, to, len, v, rise: 0.03 });
      glide(ac, dest, t + at, { from: from * 2, to: to * 2, len, v: v * 0.35, rise: 0.03 });
    }
  } },
});

// The beds: name: [the filter, its frequency, its q, the loudness, a slow swell (Hz) or 0].
export const BED_SOUNDS = Object.freeze({
  river: ['bandpass', 520, 0.5, 0.16, 0.23], bamboo: ['bandpass', 2600, 0.6, 0.075, 0.31], wind: ['bandpass', 420, 0.7, 0.07, 0.13],
  rain: ['lowpass', 900, 0.5, 0.12, 0], fire: ['lowpass', 340, 0.6, 0.2, 0.9], cicadas: ['bandpass', 4800, 6, 0.03, 7], pot: ['lowpass', 260, 1.2, 0.13, 1.7],
});
export function startBed(ac, dest, name, t) {
  const [type, freq, q, , swell] = BED_SOUNDS[name];
  const src = noiseSource(ac, { loop: true });
  const f = ac.createBiquadFilter();
  const g = ac.createGain();
  f.type = type;
  f.frequency.value = freq;
  f.Q.value = q;
  g.gain.value = 0;
  src.connect(f);
  if (swell) {
    const lfo = ac.createOscillator();
    const deep = ac.createGain();
    const wave = ac.createGain();
    lfo.frequency.value = swell;
    deep.gain.value = swell > 3 ? 0.5 : 0.3;
    wave.gain.value = swell > 3 ? 0.5 : 0.7;
    lfo.connect(deep).connect(wave.gain);
    lfo.start(t);
    f.connect(wave).connect(g);
  } else f.connect(g);
  g.connect(dest);
  src.start(t, (freq % 17) / 17);
  return { set: (v, at) => g.gain.setTargetAtTime(v * BED_SOUNDS[name][3], at, 0.6) };
}
