// The checks of a recording of the sound (#222). Pure functions of samples and of the log of the mixer
// (src/sound/mixer.js), for tools/sound-log.mjs, which runs them in a browser, and for tests/music222.test.js.
import { AGAIN, ROW } from '../src/core/music.js';

// A click is a jump of the wave: one sample is far from where the two before it go, and the wave around it is smooth.
// Return the times (seconds). A stick on a drum is many big changes in a row, so it is no click.
export function findClicks(x, rate, { least = 0.03, times = 14 } = {}) {
  const out = [];
  const half = Math.round(rate * 0.003);
  // A running sum of the changes: the mean of the places around a sample costs nothing then.
  const change = (i) => Math.abs(x[i] - 2 * x[i - 1] + x[i - 2]);
  let sum = 0;
  let n = 0;
  for (let i = 2; i < Math.min(x.length, half * 2 + 2); i++) { sum += change(i); n += 1; }
  for (let i = half + 2; i < x.length - half - 2; i++) {
    const c = change(i);
    // The jump makes two or three big changes: they do not count in the mean.
    const near = c + change(i + 1) + change(i - 1);
    if (c > least && c > times * Math.max(1e-6, (sum - near) / Math.max(1, n - 3))) {
      const t = i / rate;
      if (!out.length || t - out[out.length - 1] > 0.02) out.push(t);
    }
    sum += change(i + half + 1) - (i - half >= 2 ? change(i - half) : 0);
    if (i - half < 2) n += 1;
  }
  return out;
}

// The loudness (RMS) of each piece of so many seconds.
export function loudnessOf(x, rate, piece = 0.1) {
  const size = Math.round(rate * piece);
  const out = [];
  for (let i = 0; i + size <= x.length; i += size) {
    let s = 0;
    for (let k = i; k < i + size; k++) s += x[k] * x[k];
    out.push(Math.sqrt(s / size));
  }
  return out;
}

// The times of the voice in a log: [[from, to], …]. The first moment of a line is not counted: the sound goes down then.
export function voiceTimes(log, seconds, wait = 0.4) {
  const out = [];
  let from = null;
  for (const [t, name, value] of [...log].sort((a, b) => a[0] - b[0])) {
    if (name !== 'voice') continue;
    if (value) from ??= t + wait;
    else if (from !== null) { if (t > from) out.push([from, t]); from = null; }
  }
  if (from !== null && from < seconds) out.push([from, seconds]);
  return out;
}

// The rows of phrases that come again too soon: [{ tune, t, after (seconds) }].
export function repeats(log, again = AGAIN) {
  const out = [];
  const by = {};
  for (const [t, name, p] of log) if (name === 'phrase') (by[p.tune] ??= []).push({ t, key: `${p.phrase}${p.lead}${p.low}` });
  for (const [tune, list] of Object.entries(by)) {
    const seen = new Map();
    for (let i = 0; i + ROW <= list.length; i++) {
      const row = list.slice(i, i + ROW).map((x) => x.key).join(' ');
      if (seen.has(row) && list[i].t - seen.get(row) < again) out.push({ tune, t: list[i].t, after: list[i].t - seen.get(row) });
      seen.set(row, list[i].t);
    }
  }
  return out;
}
