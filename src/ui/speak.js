// Voice. speak(key) plays a recorded file from audio/<lang>/ when it exists (always before the voice of the device).
// If no file exists, it uses the Web Speech API. What happens on a device with no voice: src/core/mouth.js.
import { lang, say, sayOther, otherLang } from './i18n.js';
import { createMouth } from '../core/mouth.js';
import { getMeta, setMeta } from './storage.js';

const VOICE = 'voice'; // the key of the answers of the parents in the store

const recorded = {};
let enabled = true;
let player = null;

// The errors of a browser that holds the voice back: the child did not touch the page yet, or another line came.
const HELD = new Set(['not-allowed', 'interrupted', 'canceled', 'audio-busy']);

// The mouth of the game with the parts of this browser (src/core/mouth.js, #239).
const device = () => (typeof window !== 'undefined' && 'speechSynthesis' in window ? window.speechSynthesis : null);
const synth = {
  voices: () => device()?.getVoices() ?? [],
  say({ text, code, voice, rate, pitch, began, ended }) {
    const u = new SpeechSynthesisUtterance(text);
    Object.assign(u, { lang: code === 'vi' ? 'vi-VN' : 'en-US', voice, rate, pitch, onstart: began, onend: () => ended(), onerror: (e) => ended(HELD.has(e?.error)) });
    device().speak(u);
  },
  cancel: () => device()?.cancel(),
};
const file = {
  play(url, ended, failed) {
    const own = new Audio();
    player = own;
    own.onended = ended;
    own.onerror = failed;
    // The whole file, and not a part of it: then the offline copy (sw.js) has it too.
    (async () => {
      const response = await fetch(url);
      if (!response.ok) return failed();
      own.src = URL.createObjectURL(await response.blob());
      if (player === own) await own.play();
    })().catch(failed);
  },
  stop() {
    player?.pause();
    if (player?.src) URL.revokeObjectURL(player.src);
    player = null;
  },
};
const mouth = createMouth({ clock: { now: () => performance.now(), later: (ms, fn) => setTimeout(fn, ms), forget: (id) => clearTimeout(id) }, synth: device() ? synth : null, file });
if (device()) {
  synth.voices(); // some browsers make the list only after the first question
  device().addEventListener?.('voiceschanged', () => mouth.listed());
  window.addEventListener('pointerdown', () => mouth.touch(), true);
}

// Does this device say the lines of a language: 'yes', 'no', or 'wait'? 
export const voiceHears = (code = lang()) => mouth.hears(code);
export const onVoice = (fn) => mouth.onChange(fn);
// What the parents said about this device, by language (the page is src/ui/voicecheck.js).
export async function loadVoiceTold() {
  for (const [code, answer] of Object.entries((await getMeta(VOICE).catch(() => null)) ?? {})) mouth.told(code, answer);
}
export async function keepVoiceTold(code, answer) {
  mouth.told(code, answer);
  await setMeta(VOICE, { ...(await getMeta(VOICE).catch(() => null)), [code]: answer }).catch(() => {});
}
// The parent tries again: what was told before counts no more.
export const forgetVoice = (code) => { mouth.told(code, null); mouth.listed(); };
export const voiceAnswer = async (code = lang()) => (await getMeta(VOICE).catch(() => null))?.[code] ?? null;

// Load the list of recorded lines for a language: audio/<lang>/index.json, { files: { key: file name } }, which the recording page
// makes (docs/reference/record.html).
export async function loadRecordedKeys(code) {
  if (recorded[code]) return;
  try {
    const response = await fetch(`audio/${code}/index.json`);
    const data = response.ok ? await response.json() : {};
    recorded[code] = new Map(Object.entries(data.files ?? {}));
  } catch {
    recorded[code] = new Map();
  }
}

// iOS lets a page speak only after it speaks once in a tap. Speak an empty text in the first tap.
let speechUnlocked = false;
export function unlockSpeech() {
  if (speechUnlocked || !('speechSynthesis' in window)) return;
  speechUnlocked = true;
  try {
    const u = new SpeechSynthesisUtterance(' ');
    u.volume = 0;
    window.speechSynthesis.speak(u);
  } catch {
    speechUnlocked = false;
  }
}

export function setVoiceEnabled(value) {
  enabled = value;
  if (!value) stop();
}

export function voiceEnabled() {
  return enabled;
}

// The play diary hears the voice (#204, src/ui/playdiary.js): { line(key, text), which gives a function
// for the end of the line, and cut(), when the voice stops before the end }, or null.
let watch = null;
export function watchSpeech(value) {
  watch = value;
}
// The line key (or null) starts, or waits for its turn. Return its onEnd.
function told(key, text, onEnd) {
  const end = watch?.line(key, text ?? '');
  if (!end) return onEnd;
  return () => {
    end();
    onEnd?.();
  };
}

export function stop() {
  watch?.cut();
  mouth.stop();
}

// The voice profiles (data/config/game.json, "voices"). The app sets them after it loads the data.
let profiles = {};
export function setVoiceProfiles(value) {
  profiles = value ?? {};
}

// Speak a text key. A recorded file always wins; only a line with no name and no number that changes has one.
// opts: { force (speak also when the voice is off), queue (wait for the current speech;
// do not stop it), voice (a profile name, for example 'elderMan'), hold (with no voice on the device, the line
// stays until a touch), onEnd (called when the line ends, or at once when the voice is off) }
export function speak(key, params = null, { force = false, queue = false, voice = 'narrator', hold = false, onEnd: then = null } = {}) {
  if (!queue && (enabled || force)) stop();
  const onEnd = told(key, say(key, params), then);
  if (!enabled && !force) return ended(onEnd);
  const code = lang();
  give(say(key, params), code, { voice, hold, onEnd, file: recorded[code]?.has(key) ? `audio/${code}/${recorded[code].get(key)}` : null });
}

// Say one line in the other language (#82), in the voice of its speaker. onEnd: when it ends.
export function speakOther(key, params = null, { voice = 'narrator', onEnd = null } = {}) {
  stop();
  speakText(sayOther(key, params), otherLang(), { voice, force: true, onEnd });
}

// onEnd of a line that nothing speaks (the voice is off): soon.
function ended(onEnd) {
  if (onEnd) setTimeout(onEnd, 0);
}

// True while a line has its turn: a recorded file, the voice of the device, or a line that the child reads.
export const speaking = () => mouth.busy();
// True while a voice sounds: the music is softer.
export const sounding = () => mouth.sounds();
// True while a line stays for a child who reads (no voice on the device).
export const reading = () => mouth.reads();

// Speak a text. With queue: false, stop the current speech first.
export function speakText(text, code = lang(), { queue = false, voice = 'narrator', force = false, hold = false, onEnd = null } = {}) {
  if (!text) return ended(onEnd);
  const on = enabled || force;
  if (on && !queue) stop();
  const end = told(null, text, onEnd);
  if (!on) return ended(end);
  give(text, code, { voice, hold, onEnd: end });
}

function give(text, code, { voice = 'narrator', hold = false, onEnd = null, file: url = null } = {}) {
  if (!text) return ended(onEnd);
  const profile = profiles[voice] ?? profiles.narrator ?? {};
  mouth.say({ text, code, file: url, gender: profile.gender ?? null, rate: profile.rate ?? 0.9, pitch: profile.pitch ?? 1, hold, onEnd });
}

// Wait until the voice is quiet, or until maxMs.
export function whenQuiet(maxMs = 6000) {
  const start = Date.now();
  return new Promise((resolve) => {
    const check = () => {
      if (!speaking() || Date.now() - start >= maxMs) resolve();
      else setTimeout(check, 100);
    };
    // Wait a moment, so that a speech that starts now is seen.
    setTimeout(check, 150);
  });
}
