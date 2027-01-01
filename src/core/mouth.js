// The mouth of the game (#239): one line after the other, on each kind of device. A recorded file always wins. Then comes the
// voice of the device, but only a voice of this language: an English voice never reads a Vietnamese line. With no such voice
// the line is read: it stays on the screen until a touch, and nothing waits for ever. Pure logic: the browser comes in as
// parts (src/ui/speak.js), and the tests give other devices.
//   clock: { now() in ms, later(ms, fn) => id, forget(id) }
//   synth: { voices() => [{ name, lang, localService }], say({ text, code, voice, rate, pitch, began, ended }), cancel() } or null
//          ended(held): held is true when the browser held the voice back (no touch yet): the voice is not to blame
//   file:  { play(url, ended, failed), stop() }
import { chooseVoice } from './voices.js';

export const LIST_WAIT = 1500; // ms: some devices give the list of their voices a little late
const BEGIN_WAIT = 2500; // ms: a voice that did not begin by then is silent
const STRIKES = 2; // so many silent lines one after the other, and the device has no voice
// Reading, in ms: a line for a child who reads, the first touch that ends it, and the end with no touch.
export const readTime = (text) => 1200 + String(text).length * 70;
export const TOUCH_FROM = 0.35;
export const heldTime = (text) => Math.min(20000, Math.max(8000, readTime(text) * 3));
// A voice that sends no end: after this time the line is over.
const longest = (text, rate) => 4000 + (String(text).length * 200) / (rate || 1);
// A voice that ends before this time said nothing (the list has the language, and its data is not there).
const shortest = (text) => 40 + String(text).length * 2;

export function createMouth({ clock, synth = null, file = null }) {
  const queue = [];
  const told = {}; // code → 'yes' or 'no': what the parent heard
  const silent = {}; // code → the lines in a row that made no sound
  const mute = {}; // code → true: this voice makes no sound
  const since = clock.now();
  const changed = new Set();
  let now = null; // the turn of this moment: { line, how: 'file', 'voice', 'read', or 'wait', … }

  const list = () => synth?.voices() ?? [];
  const voiceFor = (code, gender = null) => (told[code] === 'no' || mute[code] ? null : chooseVoice(list(), code, gender));
  // Does this device say the lines of a language? 'yes', 'no', or 'wait' (the list of the voices is not there yet).
  function hears(code) {
    if (told[code] === 'no' || mute[code]) return 'no';
    if (voiceFor(code)) return 'yes';
    return synth && !list().length && clock.now() - since < LIST_WAIT ? 'wait' : 'no';
  }
  const tell = () => { for (const fn of changed) fn(); };

  function end(turn) {
    if (now !== turn) return;
    clock.forget(turn.timer);
    now = null;
    turn.line.onEnd?.();
    next();
  }
  function timer(turn, ms, fn) {
    clock.forget(turn.timer);
    turn.timer = clock.later(ms, () => { if (now === turn) fn(); });
  }
  function read(turn, past = 0) {
    const { text, hold } = turn.line;
    turn.how = 'read';
    turn.from = clock.now() + readTime(text) * TOUCH_FROM;
    timer(turn, Math.max(0, (hold ? heldTime(text) : readTime(text)) - past), () => end(turn));
  }
  // This line made no sound.
  function silence(turn) {
    const { code } = turn.line;
    silent[code] = (silent[code] ?? 0) + 1;
    if (silent[code] >= STRIKES && !mute[code]) { mute[code] = true; tell(); }
    read(turn);
  }
  function device(turn) {
    const { line } = turn;
    if (hears(line.code) === 'wait') {
      turn.how = 'wait';
      timer(turn, LIST_WAIT - (clock.now() - since), () => device(turn));
      return;
    }
    const voice = voiceFor(line.code, line.gender ?? null);
    if (!voice) return read(turn);
    turn.how = 'voice';
    const at = clock.now();
    let began = false;
    const over = (held = false) => {
      if (now !== turn || turn.how !== 'voice') return;
      if (held) return read(turn);
      if (clock.now() - at < shortest(line.text)) return silence(turn);
      silent[line.code] = 0;
      end(turn);
    };
    timer(turn, BEGIN_WAIT, () => {
      if (!began) { synth.cancel(); silence(turn); return; }
      timer(turn, longest(line.text, line.rate) - BEGIN_WAIT, () => { synth.cancel(); end(turn); });
    });
    synth.say({ text: line.text, code: line.code, voice, rate: line.rate, pitch: line.pitch, began: () => { began = true; }, ended: over });
  }
  function next() {
    if (now || !queue.length) return;
    const turn = { line: queue.shift(), how: null, timer: null };
    now = turn;
    if (!turn.line.file || !file) return device(turn);
    turn.how = 'file';
    file.play(turn.line.file, () => { if (turn.how === 'file') end(turn); }, () => { if (now === turn && turn.how === 'file') device(turn); });
  }

  return {
    // line: { text, code, file (an address, or null), gender, rate, pitch, hold (the line stays until a touch when nobody
    // says it), onEnd }
    say(line) { queue.push(line); next(); },
    // All lines end at once. Each one still gets its onEnd, a moment later.
    stop() {
      const gone = [...(now ? [now.line] : []), ...queue.splice(0)];
      if (now) clock.forget(now.timer);
      const how = now?.how;
      now = null;
      if (how === 'file') file.stop();
      synth?.cancel();
      for (const line of gone) if (line.onEnd) clock.later(0, line.onEnd);
    },
    busy: () => Boolean(now || queue.length),
    sounds: () => now?.how === 'file' || now?.how === 'voice',
    reads: () => now?.how === 'read',
    // The finger touched the screen: a line that is read is over.
    touch() { if (now?.how === 'read' && now.line.hold && clock.now() >= now.from) end(now); },
    // The list of the voices came, or it changed.
    listed() {
      for (const k of Object.keys(mute)) if (told[k] !== 'no') { delete mute[k]; silent[k] = 0; }
      if (now?.how === 'wait' && list().length) device(now);
      tell();
    },
    hears,
    // What the parent heard: 'yes', 'no', or null (nobody asked).
    told(code, answer) {
      if (answer) told[code] = answer; else delete told[code];
      if (answer !== 'no') { delete mute[code]; silent[code] = 0; }
      tell();
    },
    onChange(fn) { changed.add(fn); return () => changed.delete(fn); },
  };
}

// Which help a parent needs: 'android', 'ipad' (and iPhone), 'chromebook', 'windows', 'mac', or 'other'.
export function deviceOf({ userAgent = '', maxTouchPoints = 0 } = {}) {
  if (/iPad|iPhone|iPod/.test(userAgent) || (/Macintosh/.test(userAgent) && maxTouchPoints > 1)) return 'ipad';
  if (/Android/.test(userAgent)) return 'android';
  if (/CrOS/.test(userAgent)) return 'chromebook';
  if (/Windows/.test(userAgent)) return 'windows';
  if (/Macintosh/.test(userAgent)) return 'mac';
  return 'other';
}
