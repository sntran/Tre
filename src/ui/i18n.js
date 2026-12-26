// Load the language files and put text into the DOM.
import { createI18n, otherLine } from '../core/i18n.js';
import { glossesOf } from '../core/speech.js';
import { wordList } from '../core/words.js';

const dicts = {};
let active = createI18n({}, 'vi');
const seenGloss = new Set();
// Values that all texts can use, for example the name of the hero.
let globals = {};
// The words of the way of speaking of the region of the map (#39): null for the whole country.
let speech = null;

export function setSpeech(table) {
  speech = table ?? null;
  active.setSpeech(speech);
}

// The words of a region in a line (the marks of its text): [{ word, local }], for the gloss.
export function regionalWords(key) {
  return glossesOf(active.raw(key) ?? '', speech);
}

export function setGlobalParams(values) {
  globals = { ...values };
}

async function loadDict(lang) {
  if (!dicts[lang]) {
    const response = await fetch(`i18n/${lang}.json`);
    dicts[lang] = await response.json();
  }
  return dicts[lang];
}

export async function setLanguage(lang) {
  const dict = await loadDict(lang);
  // Use the other language only when a key is missing. A test makes sure this does not occur.
  const other = lang === 'vi' ? 'en' : 'vi';
  // The other language is ready too: the child can hear one line in it (#82).
  await loadDict(other).catch(() => null);
  active = createI18n(dict, lang, dicts[other] ?? null);
  words = null;
  active.setSpeech(speech);
  document.documentElement.lang = lang;
  applyText(document.body);
  return active;
}

export function lang() {
  return active.lang;
}

// The words with a line of their own in the active language (src/core/words.js, #139).
let words = null;
export function wordsNow() {
  return (words ??= wordList(dicts[active.lang]));
}

export function t(key, params) {
  return active.t(key, { ...globals, ...(params ?? {}) });
}

export function has(key) {
  return active.has(key);
}

// From grade 3, the text on the screen shows a number as figures, and the voice reads the words (#203:
// "một phẩy hai mươi tám bó lớn" showed only words). Before grade 3, the text has the words too.
export const FIGURES_FROM = 3;
let figures = false;
export function setFigures(grade) {
  figures = grade >= FIGURES_FROM;
}
const shown = (key, params) => active.t(key, { ...globals, ...(params ?? {}) }, { figures });

// Text with glossary marks. In English, the first mark also shows the meaning.
export function tg(key, params) {
  return active.gloss(shown(key, params), seenGloss, chosenNames);
}

// Names that the player chose for friends, by glossary id (for example { nghecalf: 'Mít' }).
let chosenNames = {};
export function setChosenNames(names) {
  chosenNames = { ...(names ?? {}) };
}

// Short text with the glossary names only, with no meaning (for example for the quest bar).
export function tn(key, params) {
  return active.plain(shown(key, params), chosenNames);
}

// One line in the other language (#82): the language of the game stays. The names stay as they
// are, and a word of a count (num.*) stays in the language of the game.
export const otherLang = () => (active.lang === 'vi' ? 'en' : 'vi');
function otherOf() {
  const code = otherLang();
  const other = createI18n(dicts[code] ?? {}, code, dicts[active.lang] ?? null);
  other.setSpeech(null);
  return other;
}
// The text of a line in the other language, with the names only (for the box and the bubbles).
export function tOther(key, params) {
  return otherLine(active, otherOf(), key, { ...globals, ...(params ?? {}) }, chosenNames, false, figures);
}
// The text of a line in the other language, for the voice.
export function sayOther(key, params) {
  return otherLine(active, otherOf(), key, { ...globals, ...(params ?? {}) }, chosenNames, true);
}

// Text for the voice.
export function say(key, params) {
  const sayKey = `${key}.say`;
  const text = active.has(sayKey) ? t(sayKey, params) : t(key, params);
  return active.plain(text, chosenNames);
}

// Set the glossary ids that the player saw before (from the profile).
export function useSeenGloss(list) {
  seenGloss.clear();
  for (const id of list ?? []) seenGloss.add(id);
}

export function seenGlossList() {
  return [...seenGloss];
}

// Put text into elements that have data-i18n attributes.
export function applyText(root) {
  if (!root) return;
  for (const el of root.querySelectorAll('[data-i18n]')) el.textContent = t(el.dataset.i18n);
  for (const el of root.querySelectorAll('[data-i18n-label]')) {
    el.setAttribute('aria-label', t(el.dataset.i18nLabel));
    el.setAttribute('title', t(el.dataset.i18nLabel));
  }
}
