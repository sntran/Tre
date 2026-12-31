// The music of Tre (#222): our own tunes, in the five notes of the north (hò, xự, xang, xê, cống), and the hand that
// chooses which phrase comes next. Pure: no DOM and no Web Audio (src/sound/ plays the notes).
//
// A tune has four phrases. They come in a new order each time, and a row of four never comes again within three minutes.
// A line is a text: "0:1 2:1 3>4:2 .:1" is a note (0 is hò, 5 is hò one octave up), a colon, and its beats; 3>4 bends from
// one note to the other; a point is a rest. A drum line has one letter for each half beat: D the skin, d the skin softly,
// r the rim, a point is nothing, and it goes on to the end of the phrase.

const STEPS = [0, 2, 5, 7, 9]; // half tones of the five notes
export const INSTRUMENTS = Object.freeze(['sao', 'bau', 'tranh', 'trong', 'rim']);
export const AGAIN = 180; // seconds: no row of phrases comes again in this time
export const ROW = 4; // phrases in a row

export const TUNES = Object.freeze({
  // Mist on the paddies: a flute alone, and a string under it now and then.
  morning: { beat: 0.62, root: 392, volume: 0.8, rest: [2.5, 5], leads: ['sao', 'tranh'], phrases: [
    { line: '0:1 2:1 3:2 4:1 3:1 2:2 .:1 1:1 2:1 0:3', low: '-5:4 -2:4 -5:4' },
    { line: '5:2 4:1 3:1 4:3 .:1 3:1 2:1 1:1 2:1 3:3', low: '0:4 -1:4 -2:4' },
    { line: '2:1 3:1 5:2 6:1 5:1 4:2 .:1 3:1 2:1 3:1 0:3', low: '-3:4 -1:4 -5:5' },
    { line: '3:1 4:1 3:1 2:1 1:2 0:2 .:1 -1:1 0:1 2:1 1>2:3', low: '-2:4 -4:4 -3:4' },
  ] },
  // Work in the village: a plucked string that walks, and the one string answers.
  day: { beat: 0.5, root: 293.66, volume: 0.7, rest: [4, 8], leads: ['tranh', 'sao', 'bau'], phrases: [
    { line: '0:.5 1:.5 2:1 3:1 2:1 3:.5 4:.5 5:2 4:1 3:1 2:2', low: '-5:4 -2:4' },
    { line: '5:1 4:.5 3:.5 4:1 2:1 3:2 .:1 2:.5 1:.5 2:1 0:3', low: '0:4 -2:4 -5:4' },
    { line: '3:.5 4:.5 5:1 6:1 5:1 4:1 3:1 5:2 .:1 4:.5 3:.5 2:3', low: '-2:4 -1:4 -3:4' },
    { line: '2:1 1:.5 0:.5 1:1 2:1 3:1 2:1 1:2 .:1 -1:.5 0:.5 0:3', low: '-3:4 -4:4 -5:4' },
  ] },
  // Evening and night: one string, and almost no sound.
  night: { beat: 0.95, root: 220, volume: 0.42, rest: [14, 24], leads: ['bau', 'sao'], phrases: [
    { line: '3>4:3 3:1 2:3 .:1', low: '' },
    { line: '5>4:2 3:2 4>3:3 .:1', low: '-5:8' },
    { line: '0:1 2>3:3 2:1 1>0:3', low: '' },
    { line: '4:2 5:1 4>3:2 2:3', low: '-2:8' },
  ] },
  // The pot at night: warm and slow, with a low string as the fire.
  pot: { beat: 0.8, root: 261.63, volume: 0.6, rest: [6, 11], leads: ['bau', 'tranh', 'sao'], phrases: [
    { line: '0:1 2:1 3:2 2>3:2 1:2', low: '-5:2 -2:2 -5:4' },
    { line: '3:2 4:1 3:1 2:1 1:1 0:2 .:1', low: '-2:4 -5:4' },
    { line: '2:1 3:1 5>4:3 3:1 2:3', low: '-3:4 -1:4' },
    { line: '1:1 2:1 1:1 0:1 -1>0:4 .:1', low: '-4:4 -5:4' },
  ] },
  // Tết: a flute that dances over the drum.
  tet: { beat: 0.4, root: 392, volume: 0.75, rest: [2, 4], leads: ['sao', 'tranh'], phrases: [
    { line: '0:1 2:1 3:1 5:1 4:.5 3:.5 4:1 3:2 2:1 3:1 5:2 3:2 .:2', low: '-5:4 -2:4 -5:4', drums: 'D..rd.r.' },
    { line: '5:1 5:.5 6:.5 7:1 5:1 6:1 5:.5 4:.5 3:2 4:1 3:1 2:1 1:1 0:3 .:1', low: '0:4 -1:4 -5:4', drums: 'D.rrD.d.' },
    { line: '3:.5 4:.5 3:1 2:1 3:1 5:2 4:2 3:.5 4:.5 3:1 2:1 1:1 2:3 .:1', low: '-2:4 -1:4 -3:4', drums: 'D..rd.rr' },
    { line: '2:1 3:1 5:1 3:1 6:2 5:1 4:1 5:1 3:1 2:1 1:1 0:3 .:1', low: '-3:4 -1:4 -5:4', drums: 'D.d.D.rr' },
  ] },
  // The raid: the drums come first, and the string only calls.
  raid: { beat: 0.36, root: 196, volume: 0.85, rest: [0.6, 1.6], leads: ['bau', 'tranh', 'sao'], phrases: [
    { line: '.:8 0:2 3:2 2:1 3:3', low: '', drums: 'D.d.D.dd' },
    { line: '.:4 5:2 4:1 3:1 4:2 3:2 .:4', low: '-5:8 -5:8', drums: 'D..dD.r.' },
    { line: '.:8 3:1 4:1 5:2 3:4', low: '', drums: 'DdrdDdrr' },
    { line: '.:4 2:2 3:2 0:4 .:4', low: '-5:8 -2:8', drums: 'D.D.d.rr' },
  ] },
});

export const pitch = (root, n) => root * 2 ** ((STEPS[((n % 5) + 5) % 5] + 12 * Math.floor(n / 5)) / 12);

// The notes of a line: [{ at (beats), n, to (the note of a bend, or null), beats }], and its length in beats.
export function readLine(line) {
  const notes = [];
  let at = 0;
  for (const part of line.split(' ').filter(Boolean)) {
    const [head, beats] = part.split(':');
    const [n, to] = head.split('>');
    if (n !== '.') notes.push({ at, n: Number(n), to: to === undefined ? null : Number(to), beats: Number(beats) });
    at += Number(beats);
  }
  return { notes, beats: at };
}

// All that sounds in a phrase, in seconds from its start: [{ t, who, f, to, len, v }]. lead: an instrument of the tune;
// low: with the low string.
export function notesOf(name, { phrase, lead, low }) {
  const tune = TUNES[name];
  const p = tune.phrases[phrase];
  const out = [];
  const { notes, beats } = readLine(p.line);
  const b = tune.beat;
  for (const x of notes) {
    // The end of a phrase and a long note are a little softer: the player breathes.
    const v = tune.volume * (x.beats >= 3 ? 0.85 : 1) * (x.at === 0 ? 1.05 : 0.95);
    out.push({ t: x.at * b, who: lead, f: pitch(tune.root, x.n), to: x.to === null ? null : pitch(tune.root, x.to), len: x.beats * b, v });
  }
  if (low) for (const x of readLine(p.low).notes) out.push({ t: x.at * b, who: 'tranh', f: pitch(tune.root, x.n), to: null, len: x.beats * b, v: tune.volume * 0.5 });
  if (p.drums) for (let i = 0; i < beats * 2; i++) {
    const c = p.drums[i % p.drums.length];
    if (c !== '.') out.push({ t: (i * b) / 2, who: c === 'r' ? 'rim' : 'trong', f: 0, to: null, len: 0.4, v: tune.volume * (c === 'D' ? 1 : c === 'd' ? 0.55 : 0.5) });
  }
  return { notes: out.sort((x, y) => x.t - y.t), length: beats * b };
}

// The hand that chooses. next(name, t): the phrase that starts at the time t (seconds):
// { tune, phrase, lead, low, length, rest }.
export function createConductor(rng) {
  let played = []; // [{ t, tune, key }]
  return {
    next(name, t) {
      const tune = TUNES[name];
      const mine = played.filter((x) => x.tune === name);
      const last = mine[mine.length - 1] ?? null;
      const keyOf = (c) => `${c.phrase}${c.lead}${c.low ? '+' : ''}`;
      const rows = new Set();
      for (let i = 0; i + ROW <= mine.length; i++) if (t - mine[i + ROW - 1].t < AGAIN + 60) rows.add(mine.slice(i, i + ROW).map((x) => x.key).join(' '));
      const tail = mine.slice(1 - ROW).map((x) => x.key).join(' ');
      const all = [];
      for (let phrase = 0; phrase < tune.phrases.length; phrase++) for (const lead of tune.leads) for (const low of tune.phrases[phrase].low ? [true, false] : [false]) all.push({ phrase, lead, low });
      // Not the same phrase two times, each phrase before one comes again when that is possible, and no row again.
      const recent = mine.slice(-2).map((x) => x.phrase);
      const fits = all.filter((c) => c.phrase !== last?.phrase && !rows.has(`${tail} ${keyOf(c)}`));
      const fresh = fits.filter((c) => !recent.includes(c.phrase));
      const c = rng.pick(fresh.length ? fresh : fits);
      played = [...played.filter((x) => t - x.t < AGAIN * 2), { t, tune: name, key: keyOf(c), phrase: c.phrase }];
      const [a, b] = tune.rest;
      return { tune: name, ...c, length: notesOf(name, c).length, rest: a + (b - a) * rng.next() };
    },
  };
}

// The tune of a moment. raid: a raid goes on; hush: a great moment (Gióng speaks, the horse rides up, a dream), with no
// music; pot: the night by the pot; tet: the days of Tết or its works; hour: 0 to 24.
export function tuneFor({ raid = false, hush = false, tune = null, pot = false, tet = false, hour = 12 } = {}) {
  if (hush) return null;
  if (raid) return 'raid';
  if (tune) return tune;
  if (pot) return 'pot';
  const night = hour >= 18 || hour < 5;
  if (tet && !night) return 'tet';
  return night ? 'night' : hour < 10 ? 'morning' : 'day';
}

// How loud each part is. voice: a line is spoken now: the music goes far back, and the place and the acts go back a
// little, so that a child hears each word.
export const BEDS = Object.freeze({
  open: Object.freeze({ music: 0.5, place: 1.6, acts: 1 }),
  voice: Object.freeze({ music: 0.07, place: 0.5, acts: 0.2 }),
});
