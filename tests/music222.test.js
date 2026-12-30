// The music and the sounds of the place (#222): our own tunes in the five notes, a new order each time, sounds that come
// from their place, a voice that is always over them, and the checks of a recording.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runHeadless } from './story-run.js';
import { createRng } from '../src/core/rng.js';
import { TUNES, INSTRUMENTS, AGAIN, BEDS, pitch, readLine, notesOf, createConductor, tuneFor } from '../src/core/music.js';
import { PLACES, REACH, nearGround, placeLevels } from '../src/core/soundplaces.js';
import { PLAY } from '../src/sound/instruments.js';
import { BED_SOUNDS, CALLS } from '../src/sound/places.js';
import { createMixer, replay } from '../src/sound/mixer.js';
import { findClicks, loudnessOf, voiceTimes, repeats } from '../tools/sound-check.js';
import { SOUND_NAMES } from '../src/ui/audio.js';

const page = readFileSync(new URL('../docs/reference/sounds.html', import.meta.url), 'utf8');

// An audio context with no sound: it only remembers what starts and when.
function deaf() {
  const made = [];
  const param = () => new Proxy({ value: 0, set: [] }, { get: (o, k) => (k in o ? o[k] : (...a) => { for (const x of a) assert.ok(Number.isFinite(x), String(k)); o.set.push([k, ...a]); }), set: (o, k, v) => { assert.ok(Number.isFinite(v)); o[k] = v; return true; } });
  const node = (kind) => {
    const n = { kind, connect: (x) => x, disconnect() {}, start(t = 0) { n.from = t; made.push(n); }, stop(t) { assert.ok(t >= n.from); n.to = t; } };
    for (const k of ['gain', 'frequency', 'Q', 'pan', 'threshold', 'ratio', 'attack', 'release']) n[k] = param();
    return n;
  };
  return { made, sampleRate: 8000, currentTime: 0, destination: node('out'), createGain: () => node('gain'), createOscillator: () => node('wave'), createBiquadFilter: () => node('filter'), createStereoPanner: () => node('pan'), createDynamicsCompressor: () => node('press'), createBufferSource: () => node('buffer'), createBuffer: (c, size) => { const d = new Float32Array(size); return { getChannelData: () => d }; } };
}

test('six tunes of four phrases, in the five notes, with a rest after each phrase', () => {
  assert.deepEqual(Object.keys(TUNES), ['morning', 'day', 'night', 'pot', 'tet', 'raid']);
  const five = new Set([0, 2, 5, 7, 9]);
  for (const [name, tune] of Object.entries(TUNES)) {
    assert.ok(tune.phrases.length >= 3 && tune.rest[0] > 0, name);
    for (const lead of tune.leads) assert.ok(INSTRUMENTS.includes(lead), lead);
    tune.phrases.forEach((p, phrase) => {
      const { notes, beats } = readLine(p.line);
      assert.ok(notes.length && beats > 0);
      for (const x of notes) assert.ok(five.has(((Math.round(12 * Math.log2(pitch(1, x.n))) % 12) + 12) % 12), `${name}: ${x.n}`);
      const all = notesOf(name, { phrase, lead: tune.leads[0], low: true });
      assert.ok(all.notes.every((n) => n.t >= 0 && n.t < all.length && n.len > 0 && n.v > 0 && n.v <= 1), name);
      assert.ok(all.notes.every((n) => ['trong', 'rim'].includes(n.who) || (n.f > 60 && n.f < 1800)), name);
    });
  }
  // No phrase is there two times.
  const lines = Object.values(TUNES).flatMap((t) => t.phrases.map((p) => p.line));
  assert.equal(new Set(lines).size, lines.length);
  // The raid begins with the drums; the night has long rests.
  for (const [i] of TUNES.raid.phrases.entries()) assert.equal(notesOf('raid', { phrase: i, lead: 'bau', low: false }).notes[0].who, 'trong');
  assert.ok(TUNES.night.rest[0] >= 12 && TUNES.night.volume < 0.5);
});

test('a row of phrases does not come again within three minutes, with 200 seeds and for each tune', () => {
  for (const name of Object.keys(TUNES)) for (let seed = 1; seed <= 200; seed++) {
    const hand = createConductor(createRng(seed));
    const log = [];
    let last = null;
    for (let t = 0; t < 900;) {
      const p = hand.next(name, t);
      assert.notEqual(p.phrase, last, `${name}: a phrase two times`);
      last = p.phrase;
      log.push([t, 'phrase', p]);
      t += p.length + p.rest;
    }
    assert.deepEqual(repeats(log), [], `${name}, seed ${seed}`);
    assert.ok(new Set(log.map((x) => x[2].phrase)).size === TUNES[name].phrases.length);
  }
  const p = { tune: 'day', phrase: 0, lead: 'sao', low: false };
  assert.equal(repeats(Array.from({ length: 5 }, (_, i) => [i * 10, 'phrase', p])).length, 1, 'the check sees a row that comes again');
  assert.ok(AGAIN >= 180);
});

test('the tune of the moment: the hour, the pot, Tết, a raid, and silence at a great moment', () => {
  assert.deepEqual([6, 9, 12, 17, 19, 2].map((hour) => tuneFor({ hour })), ['morning', 'morning', 'day', 'day', 'night', 'night']);
  assert.equal(tuneFor({ hour: 21, pot: true, tet: true }), 'pot');
  assert.equal(tuneFor({ hour: 9, tet: true }), 'tet');
  assert.equal(tuneFor({ hour: 9, raid: true, tet: true }), 'raid');
  assert.equal(tuneFor({ hour: 9, raid: true, hush: true }), null);
});

test('the sounds of the place come from their place: louder when the hero comes near, and from the right side', () => {
  const river = (x) => (x < 0 ? 'water' : 'grass');
  const at = (x) => placeLevels({ hero: { x, z: 0 }, near: nearGround(river, { x, z: 0 }) }).river.v;
  assert.ok(at(3) > at(15) && at(15) > at(30) && at(30) > 0 && at(60) === 0);
  const base = { hero: { x: 0, z: 0 }, children: [{ x: 30, z: 0 }], roosters: [{ x: 5, z: 0 }], fires: [{ x: 5, z: 0 }], pots: [{ x: 0, z: 3 }] };
  const noon = placeLevels({ ...base, hour: 12 });
  const dawn = placeLevels({ ...base, hour: 5.5, night: 0.4 });
  const night = placeLevels({ ...base, near: { frogs: { d: 5, x: 0, z: 5 } }, hour: 22, night: 1 });
  assert.ok(noon.children.v > 0 && !night.children.v && !noon.rooster.v && dawn.rooster.v > 0);
  assert.ok(night.frogs.v > 0.8 && night.crickets.v === 1 && !night.cicadas.v && noon.cicadas.v === 1);
  assert.ok(placeLevels({ ...base, children: [{ x: 12, z: -12 }] }).children.pan > 0.3 && placeLevels({ ...base, children: [{ x: -12, z: 12 }] }).children.pan < -0.3);
  for (const l of [noon, dawn, night]) for (const k of PLACES) assert.ok(l[k].v >= 0 && l[k].v <= 1 && Math.abs(l[k].pan) <= 0.7, k);
  for (const k of PLACES) assert.ok(BED_SOUNDS[k] || CALLS[k], `${k} has a sound`);
  for (const r of Object.values(REACH)) assert.ok(r.near < r.far);
});

test('the mixer: a voice puts all the rest back, the music can be off alone, and a great moment stops it', () => {
  assert.ok(BEDS.voice.music <= BEDS.open.music / 5 && BEDS.voice.place < BEDS.open.place / 2 && BEDS.voice.acts <= BEDS.open.acts / 3);
  const ac = deaf();
  const acts = [];
  const m = createMixer(ac, { effects: (a, dest, name) => acts.push(name) });
  const log = m.record();
  const run = (from, to) => { for (let t = from; t < to; t += 0.1) m.tick(t); };
  m.music('day', 0);
  m.place({ river: { v: 1, pan: 0 } }, 0);
  run(0, 30);
  const phrases = () => log.filter((x) => x[1] === 'phrase').length;
  const before = phrases();
  assert.ok(before >= 2 && m.state().tune === 'day' && ac.made.length > 20);
  for (const n of ac.made) if (n.kind === 'wave' && n.frequency.set.length) assert.ok(n.to - n.from < 8, 'no wave goes on for ever');
  // A great moment: no phrase, and then the music comes back.
  m.music(null, 30, true);
  run(30, 60);
  assert.equal(phrases(), before);
  // Only the music is off: the place and the acts still sound.
  m.music('night', 60);
  m.options({ sound: true, music: false }, 60);
  const calls = ac.made.length;
  run(60, 90);
  m.act('tap', 1, 90);
  assert.equal(phrases(), before);
  assert.ok(ac.made.length > calls && acts.length === 1);
  m.options({ sound: false, music: false }, 90);
  m.act('tap', 1, 91);
  assert.equal(acts.length, 1);
});

test('a log plays again as it was: the same phrases at the same times', () => {
  const play = (use) => { const m = createMixer(deaf(), { effects: () => {}, seed: 4 }); const log = m.record(); use(m); return log.filter((x) => x[1] === 'phrase').map((x) => [x[0].toFixed(3), x[2].phrase, x[2].lead]); };
  const calls = [[0, 'music', 'morning', false], [40, 'voice', true], [44, 'voice', false], [70, 'music', 'raid', false], [71, 'act', 'drum', 1]];
  const once = play((m) => { const go = replay(m, calls); go(100); });
  const steps = play((m) => { const go = replay(m, calls); for (let t = 1; t <= 100; t++) go(t); });
  assert.deepEqual(once, steps);
  assert.ok(once.length > 5);
});

test('the checks of a recording: a jump of the wave is a click, a drum and a flute are not', () => {
  const rate = 44100;
  const wave = Float32Array.from({ length: rate }, (_, i) => 0.3 * Math.sin((i * 2 * Math.PI * 440) / rate) * Math.min(1, i / 800, (rate - i) / 800));
  assert.deepEqual(findClicks(wave, rate), []);
  const cut = wave.slice();
  cut.fill(0, 20040); // the wave stops in the middle of its way
  const c = findClicks(cut, rate);
  assert.ok(c.length === 1 && Math.abs(c[0] - 20040 / rate) < 0.001, String(c));
  let seed = 3;
  const drum = Float32Array.from({ length: rate }, (_, i) => { seed = (seed * 16807) % 2147483647; return i < 9000 ? 0 : ((seed / 1073741824) - 1) * 0.4 * Math.min(1, (i - 9000) / 130) * Math.exp(-(i - 9000) / 3000); });
  assert.deepEqual(findClicks(drum, rate), []);
  assert.ok(Math.abs(loudnessOf(wave, rate)[5] - 0.3 / Math.SQRT2) < 0.01);
  assert.deepEqual(voiceTimes([[1, 'voice', true], [3, 'voice', false], [5, 'voice', true]], 10, 0.5), [[1.5, 3], [5.5, 10]]);
});

test('the page of the sounds has each instrument, each tune, each place, and each act', () => {
  for (const who of Object.keys(PLAY)) assert.ok(page.includes(`line('${who}'`), who);
  for (const list of ['Object.keys(TUNES)', 'of PLACES', 'of SOUND_NAMES']) assert.ok(page.includes(list), list);
  assert.ok(SOUND_NAMES.length > 50 && Object.keys(PLAY).every((k) => INSTRUMENTS.includes(k)));
});

test('the session says the great moments and the sounds of an open work', async () => {
  let s = null;
  const story = JSON.parse(readFileSync(new URL('./stories/practice-noi-banh.json', import.meta.url), 'utf8'));
  await runHeadless({ ...story, steps: [] }, { onSession: (x) => { s = x; } });
  const run = (sec) => { for (let i = 0; i < sec * 20; i++) s.step(); };
  run(1);
  assert.equal(s.hush(), false);
  assert.ok(s.workSounds().tet && !s.workSounds().pot, 'no fire yet');
  for (let i = 0; i < 9; i++) { s.command({ type: 'hands' }); run(1); }
  const { pot, fire } = s.workSounds();
  assert.ok(Number.isFinite(pot.x) && fire.z === pot.z, 'the pot sings at its place');
  const talks = JSON.parse(readFileSync(new URL('../data/dialogue/giong.json', import.meta.url), 'utf8'));
  const source = readFileSync(new URL('../src/core/session.js', import.meta.url), 'utf8');
  for (const id of source.match(/NO_MUSIC = new Set\(\[([^\]]*)\]/)[1].match(/[\w.]+/g)) assert.ok(talks.dialogues.some((d) => d.id === id), id);
});
