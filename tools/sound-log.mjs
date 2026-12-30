// A log of the sounds of ten minutes of play (#49): the real session with no screen walks the hero
// through Phù Đổng (the grandma, the forge, the healer, the river of the fisher, the hut of the
// teacher) and stands at each place, as a child plays. Each sound of the world goes through the
// ears of the hero (src/core/hearing.js), as in the village view. The log counts each sound by
// name: the sounds that the world says, the sounds that the child hears, and the most that the
// child hears in one minute.
//   node tools/sound-log.mjs [minutes]
// With --check it makes a recording and checks it (#222): the log of a real play (tools/era/play.mjs --sound writes
// sound.json) goes through the same mixer into a browser with no loudspeaker, sample by sample. No click, no sound that is
// loud under a voice line, and no row of phrases that comes again within three minutes.
//   node tools/sound-log.mjs --check out/sound.json [--base http://127.0.0.1:8123/] [--minutes 10] [--wav file.wav]
// tests/hearing.test.js runs it for the rule: no sound plays more than a few times a minute.

import { runHeadless } from '../tests/story-run.js';
import { createHearing, HEAR, ownSound } from '../src/core/hearing.js';
import { STEP } from '../src/core/world/step.js';

const PROFILE = { name: 'An', grade: 1, lang: 'vi', seed: 7, flags: { 'intro.seen': true, 'prologue.started': true } };
// The places of the walk (map cells of Phù Đổng) and the seconds at each place.
export const ROUTE = [
  [[10.5, 31], 40],
  [[53, 45], 60],
  [[33, 44], 60],
  [[27, 64.5], 90],
  [[54, 27], 60],
];

// Play `minutes` of the walk. Return { said, heard, most, own } by sound name: said: the sounds of
// the world; heard: the sounds that play; most: the most that play in one minute; own: the names
// of the sounds of the acts of the child (the steps of the hero), which have no limit.
export async function soundLog(minutes = 10) {
  const said = {};
  const heard = {};
  const perMinute = {};
  const own = new Set();
  let session = null;
  const ears = createHearing();
  const steps = [];
  for (const [at, wait] of ROUTE) steps.push({ walk: { to: ['phu-dong', ...at] } }, { wait });
  steps.push({ wait: minutes * 60 });
  const end = minutes * 60;
  await runHeadless({ name: 'sound-log', profile: PROFILE, clock: 540, at: ['phu-dong', 10.5, 33], steps }, {
    onSession: (s) => {
      session = s;
      s.listen((ev) => {
        // The village view plays the sounds of the world events (not the sky, not the screens).
        if (!ev.sound || ev.id === 'sky' || ev.type === 'sound') return;
        const t = s.state.tick * STEP;
        if (t > end) return;
        said[ev.sound] = (said[ev.sound] ?? 0) + 1;
        if (ownSound(ev)) own.add(ev.sound);
        if (ears.hear(ev, s.state, t) <= 0) return;
        heard[ev.sound] = (heard[ev.sound] ?? 0) + 1;
        const key = `${ev.sound}:${Math.floor(t / 60)}`;
        perMinute[key] = (perMinute[key] ?? 0) + 1;
      });
    },
  });
  const most = {};
  for (const [key, n] of Object.entries(perMinute)) {
    const name = key.slice(0, key.lastIndexOf(':'));
    most[name] = Math.max(most[name] ?? 0, n);
  }
  return { said, heard, most, own, seconds: Math.min(end, session ? session.state.tick * STEP : 0) };
}

// The loudest place under a voice line (RMS of a tenth of a second). A voice of a phone is at about 0.1 to 0.2.
export const UNDER_VOICE = 0.04;

// Play a log into samples and check them. Return { seconds, clicks, peak, voice: { times, loudest, over }, open, repeats, tunes }.
export async function checkRecording(log, { base, minutes = 10, wav = null }) {
  const { createRequire } = await import('node:module');
  const require = createRequire(import.meta.url);
  let playwright;
  try { playwright = require('playwright'); } catch { playwright = require(`${process.env.NODE_PATH ?? '/usr/local/lib/node_modules'}/playwright`); }
  const browser = await playwright.chromium.launch();
  try {
    const page = await browser.newPage();
    page.on('pageerror', (e) => console.error(e.message));
    await page.goto(`${base}docs/reference/sounds.html`);
    const from = log[0]?.[0] ?? 0;
    const calls = log.map(([t, ...x]) => [Math.max(0, t - from), ...x]).filter((x) => x[0] < minutes * 60);
    return await page.evaluate(async ({ calls, seconds, wav }) => {
      const { createMixer, replay } = await import('/src/sound/mixer.js');
      const { drawSound } = await import('/src/ui/audio.js');
      const { findClicks, loudnessOf, voiceTimes, repeats } = await import('/tools/sound-check.js');
      const rate = 44100;
      const ac = new OfflineAudioContext(1, rate * seconds, rate);
      const mixer = createMixer(ac, { effects: drawSound, seed: 5 });
      const mine = mixer.record();
      const step = replay(mixer, calls);
      // One second at a time: the browser holds only the notes of now.
      for (let t = 1; t < seconds; t++) ac.suspend(t).then(() => { step(t + 1); ac.resume(); });
      step(1);
      const x = (await ac.startRendering()).getChannelData(0);
      const loud = loudnessOf(x, rate);
      const times = voiceTimes(mine, seconds);
      const under = times.flatMap(([a, b]) => loud.slice(Math.ceil(a * 10), Math.floor(b * 10)).map((v, i) => ({ v, t: Math.ceil(a * 10) / 10 + i / 10 })));
      const open = loud.filter((_, i) => !times.some(([a, b]) => i / 10 >= a - 0.5 && i / 10 <= b));
      const sorted = [...open].sort((a, b) => a - b);
      let peak = 0;
      for (let i = 0; i < x.length; i++) peak = Math.max(peak, Math.abs(x[i]));
      let sound = null;
      if (wav) { const s = new Int16Array(x.length); for (let i = 0; i < x.length; i++) s[i] = Math.max(-1, Math.min(1, x[i])) * 32767; let b = ''; const u = new Uint8Array(s.buffer); for (let i = 0; i < u.length; i += 32768) b += String.fromCharCode(...u.subarray(i, i + 32768)); sound = btoa(b); }
      const phrases = mine.filter((c) => c[1] === 'phrase');
      return {
        seconds, clicks: findClicks(x, rate), peak, repeats: repeats(mine), wav: sound,
        voice: { lines: times.length, seconds: times.reduce((a, [p, q]) => a + q - p, 0), loudest: under.reduce((a, b) => (b.v > a.v ? b : a), { v: 0, t: 0 }) },
        open: { middle: sorted[Math.floor(sorted.length / 2)] ?? 0, loudest: sorted[sorted.length - 1] ?? 0 },
        tunes: Object.fromEntries([...new Set(phrases.map((c) => c[2].tune))].map((k) => [k, phrases.filter((c) => c[2].tune === k).length])),
      };
    }, { calls, seconds: Math.round(minutes * 60), wav: Boolean(wav) });
  } finally { await browser.close(); }
}

if (import.meta.url === `file://${process.argv[1]}` && process.argv.includes('--check')) {
  const { readFileSync, writeFileSync } = await import('node:fs');
  const opt = (name, other) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : other);
  const wav = opt('--wav', null);
  const r = await checkRecording(JSON.parse(readFileSync(opt('--check'), 'utf8')), { base: opt('--base', 'http://127.0.0.1:8123/'), minutes: Number(opt('--minutes', 10)), wav });
  if (wav) {
    const data = Buffer.from(r.wav, 'base64');
    const head = Buffer.alloc(44);
    head.write('RIFF', 0); head.writeUInt32LE(36 + data.length, 4); head.write('WAVEfmt ', 8); head.writeUInt32LE(16, 16); head.writeUInt16LE(1, 20); head.writeUInt16LE(1, 22);
    head.writeUInt32LE(44100, 24); head.writeUInt32LE(88200, 28); head.writeUInt16LE(2, 32); head.writeUInt16LE(16, 34); head.write('data', 36); head.writeUInt32LE(data.length, 40);
    writeFileSync(wav, Buffer.concat([head, data]));
  }
  const n = (v) => v.toFixed(3);
  console.log(`${n(r.seconds / 60)} minutes; the phrases: ${Object.entries(r.tunes).map(([k, v]) => `${k} ${v}`).join(', ')}`);
  console.log(`clicks: ${r.clicks.length}${r.clicks.length ? ` at ${r.clicks.slice(0, 12).map(n).join(', ')} s` : ''}; the highest wave: ${n(r.peak)}`);
  console.log(`the voice: ${r.voice.lines} lines, ${r.voice.seconds.toFixed(0)} s; the loudest sound under a line: ${n(r.voice.loudest.v)} at ${n(r.voice.loudest.t)} s (the limit is ${UNDER_VOICE}); with no voice: ${n(r.open.middle)} in the middle, ${n(r.open.loudest)} at most`);
  console.log(`rows of phrases that come again within three minutes: ${r.repeats.length}`);
  if (r.clicks.length || r.peak >= 1 || r.voice.loudest.v > UNDER_VOICE || r.repeats.length) process.exitCode = 1;
} else if (import.meta.url === `file://${process.argv[1]}`) {
  const minutes = Number(process.argv[2] ?? 10);
  const { said, heard, most, own, seconds } = await soundLog(minutes);
  const names = Object.keys(said).sort((a, b) => said[b] - said[a]);
  console.log(`${Math.round(seconds / 60)} minutes of play; at most ${HEAR.perMinute} of a sound a minute, none past ${HEAR.far / 2} blocks`);
  console.log('| sound | said by the world | heard | most in a minute |');
  console.log('|---|---:|---:|---:|');
  for (const n of names) console.log(`| ${n}${own.has(n) ? ' (the child)' : ''} | ${said[n]} | ${heard[n] ?? 0} | ${most[n] ?? 0} |`);
}
