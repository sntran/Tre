// The sound of the game (#222): three parts (the music, the place, the acts) that go to one output. Each call has its own
// time, so that the same calls play in the game and in a recording (tools/sound-log.mjs). A log of the calls is a list of
// plain things: [t, name, ...].
import { createConductor, notesOf, BEDS } from '../core/music.js';
import { PLACES } from '../core/soundplaces.js';
import { createRng } from '../core/rng.js';
import { PLAY } from './instruments.js';
import { CALLS, BED_SOUNDS, startBed } from './places.js';

const AHEAD = 0.35; // seconds: the notes of the next moment are ready before their time
const SWAP = 1.4; // seconds: the end of a tune when another one comes
const HUSH = 0.35; // seconds: the end of a tune at a great moment

export function createMixer(ac, { dest = ac.destination, seed = 1, effects = null, start = 0 } = {}) {
  const out = ac.createDynamicsCompressor();
  out.threshold.value = -14;
  out.ratio.value = 4;
  out.attack.value = 0.004;
  out.release.value = 0.2;
  const master = ac.createGain();
  master.gain.value = 0.8;
  master.connect(out).connect(dest);
  const bus = {};
  for (const k of ['music', 'place', 'acts']) {
    bus[k] = ac.createGain();
    bus[k].gain.value = BEDS.open[k];
    bus[k].connect(master);
  }
  const rng = createRng(seed);
  const conductor = createConductor(createRng(seed + 1));
  let log = null;
  const note = (...x) => log?.push(x);
  let voice = false;
  const on = { sound: true, music: true };
  let want = null; // the tune of this moment
  let tune = null; // { name, gain, wait: the time of the next phrase, notes: what is not given yet }
  const spots = {}; // the places: { pan, bed, v, next }

  const level = (k) => (k === 'music' ? on.music : on.sound) ? (voice ? BEDS.voice : BEDS.open)[k] : 0;
  const levels = (t) => { for (const k of Object.keys(bus)) bus[k].gain.setTargetAtTime(level(k), t, voice ? 0.06 : 0.5); };

  function endTune(t, time) {
    if (!tune) return;
    const g = tune.gain;
    g.gain.setTargetAtTime(0, t, time / 3);
    tune = null;
  }

  const api = {
    get log() { return log; },
    record(value = []) { log = value; return log; },
    options(o, t) { note(t, 'options', o); Object.assign(on, o); levels(t); if (!on.music) endTune(t, HUSH); },
    // A line starts (true) or ends (false).
    voice(value, t) { if (value === voice) return; note(t, 'voice', value); voice = value; levels(t); },
    // The tune of this moment, or null. fast: a great moment: the music stops at once.
    music(name, t, fast = false) {
      if (name === want) return;
      note(t, 'music', name, fast);
      want = name;
      endTune(t, fast ? HUSH : name === 'raid' ? 0.6 : SWAP * 2);
      api.from = t + (fast ? 1 : name === 'raid' ? 0.3 : SWAP * 1.5);
    },
    from: start,
    // The place: { name: { v, pan } } from placeLevels(), or null for silence.
    place(values, t) {
      note(t, 'place', values);
      for (const name of PLACES) {
        const x = values?.[name] ?? { v: 0, pan: 0 };
        let s = spots[name];
        if (!s) {
          if (x.v < 0.02) continue;
          const pan = ac.createStereoPanner?.() ?? ac.createGain();
          pan.connect(bus.place);
          s = spots[name] = { pan, bed: BED_SOUNDS[name] ? startBed(ac, pan, name, t) : null, v: 0, next: t + 0.3 };
        }
        s.v = x.v;
        s.pan.pan?.setTargetAtTime(x.pan, t, 0.4);
        s.bed?.set(x.v, t);
      }
    },
    // An act or a thing of the world: a name of src/ui/audio.js, at a loudness.
    act(name, v, t) { note(t, 'act', name, v); if (on.sound) effects?.(ac, bus.acts, name, v, t); },
    // Give the notes and the calls of the next moment. now: the time of now.
    tick(now) {
      const until = now + AHEAD;
      if (want && on.music) {
        tune ??= (() => { const gain = ac.createGain(); gain.connect(bus.music); return { name: want, gain, wait: Math.max(api.from, now + 0.05), notes: [] }; })();
        if (tune.wait <= until) {
          const at = Math.max(tune.wait, now + 0.02);
          const p = conductor.next(tune.name, at);
          note(at, 'phrase', p);
          tune.notes.push(...notesOf(p.tune, p).notes.map((n) => ({ ...n, at: at + n.t })));
          tune.wait = at + p.length + p.rest;
        }
        while (tune.notes.length && tune.notes[0].at <= until) {
          const n = tune.notes.shift();
          PLAY[n.who](ac, tune.gain, Math.max(n.at, now), n);
        }
      }
      for (const [name, s] of Object.entries(spots)) {
        const c = CALLS[name];
        if (!c || s.v < 0.02 || !on.sound) continue;
        if (s.next < now) s.next = now + rng.next() * 0.3;
        while (s.next <= until) {
          const g = ac.createGain();
          g.gain.value = s.v;
          g.connect(s.pan);
          c.play(ac, g, s.next, rng);
          s.next += c.every[0] + (c.every[1] - c.every[0]) * rng.next();
        }
      }
    },
    state: () => ({ want, tune: tune?.name ?? null, voice, places: Object.fromEntries(Object.entries(spots).map(([k, s]) => [k, s.v])) }),
  };
  return api;
}

// Play a log again, for a recording: the same calls at the same times, and a look each tenth of a second. Return a
// function: play up to this time (seconds).
export function replay(mixer, log) {
  const calls = log.filter((x) => x[1] !== 'phrase').sort((a, b) => a[0] - b[0]);
  let i = 0;
  let look = 0;
  return (until) => {
    for (; look * 0.1 < until; look++) {
      const t = look * 0.1;
      while (i < calls.length && calls[i][0] < t + 0.1) {
        const [at, name, ...rest] = calls[i];
        if (name === 'act') mixer.act(rest[0], rest[1], at);
        else if (name === 'music') mixer.music(rest[0], at, rest[1]);
        else mixer[name](rest[0], at);
        i += 1;
      }
      mixer.tick(t);
    }
  };
}
