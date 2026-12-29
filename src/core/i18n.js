// Text lookup by key. This module has no DOM code.
// A dictionary is a flat object: { "key.name": "Text with {param}" }.
// A parameter value can be a number, a string, a list (joined with ui.list.sep and ui.list.and), or
// a nested key in the form { key: "other.key", params: {...} }. A key "<key>.one" is the text for
// the param n equal to 1 (the plural of English).
// The text "[[id]]" is a glossary mark. It shows the name "gloss.<id>.name".
// In English mode, the first mark of an id also shows "gloss.<id>.meaning".
// The text "{f:1/3}" is a fraction: its words, or its figures (FRAC_BAR).
// The text "{w:đâu}" in a line of a person is a word that can change: it shows the word of the way
// of speaking of the region (setSpeech; src/core/speech.js), or the word itself.
import { speak as speakWay } from './speech.js';
import { fracWord } from './fracword.js';

const PARAM = /\{(?:([a-zA-Z0-9_]+)|f:(\d+)\/(\d+))\}/g;
// Between the two numbers of a fraction as figures: the screen draws them one over the other (putText in
// src/ui/dom.js).
export const FRAC_BAR = '\u2044';
const GLOSS = /\[\[([a-z0-9_-]+)\]\]/g;

// Show a number in the style of the language.
// Vietnamese uses a comma for decimals and a dot for thousands. style: 'comma' or 'point', the way of the school of the
// child (src/core/numberstyle.js), or null: the way of the language.
const commaOf = (lang, style) => (style ? style === 'comma' : lang === 'vi');
export function formatNumber(value, lang, style = null) {
  if (typeof value !== 'number' || !Number.isFinite(value)) return String(value);
  const negative = value < 0;
  const text = String(Math.abs(value));
  const [whole, part] = text.split('.');
  const comma = commaOf(lang, style);
  const group = comma ? '.' : ',';
  const point = comma ? ',' : '.';
  // Do not group numbers of 4 digits, so that children read "1000" and years easily.
  const grouped = whole.length > 4 ? whole.replace(/\B(?=(\d{3})+(?!\d))/g, group) : whole;
  return (negative ? '-' : '') + grouped + (part ? point + part : '');
}

// Is the text at this offset the start of a sentence?
export function startsSentence(text, offset) {
  const before = text.slice(0, offset).trimEnd();
  return before === '' || /[.!?…]$/.test(before);
}

// The text with a capital first letter. Glossary marks and numbers stay the same.
export function capitalize(text) {
  if (!text || text.startsWith('[[')) return text;
  return text.charAt(0).toLocaleUpperCase() + text.slice(1);
}

// One line in the other language (#82): game and other are two texts (createI18n). The whole
// sentence is in the other language, also a number in it (#89: "Hai pieces of the same length."
// mixed two languages); the names stay as they are (plain, with the names that the child chose).
// The words of a count, said one by one while a person counts, have no line in the other language
// (the view gives them no button). forVoice: the text for the voice (<key>.say).
export function otherLine(game, other, key, params = {}, names = null, forVoice = false, figures = false, fractions = null) {
  const sayKey = `${key}.say`;
  return other.plain(other.t(forVoice && other.has(sayKey) ? sayKey : key, params ?? {}, { figures: figures && !forVoice, fractions: forVoice ? null : fractions, voice: forVoice }), names);
}

// The number of a parameter that is a word (num.7, or the words of a decimal), or null (#203).
function figureOf(v) {
  const digits = (x) => /^num\.(\d+)$/.exec(x?.key ?? '')?.[1];
  if (digits(v)) return Number(digits(v));
  if (!['decimal.words', 'decimal.small'].includes(v.key)) return null;
  const [a, b] = [digits(v.params?.a), digits(v.params?.b)];
  return a && b ? { a, b: b.padStart(2, '0') } : null;
}

// The two numbers of a parameter that is a fraction (fracWord), or null.
function fractionOf(v) {
  const own = /^frac\.(\d+)\.(\d+)$/.exec(v.key);
  if (own) return { a: Number(own[1]), b: Number(own[2]) };
  if (v.key !== 'frac.say') return null;
  const [a, b] = [v.params?.n, v.params?.d].map((x) => /^num\.(\d+)/.exec(x?.key ?? '')?.[1]);
  return a && b ? { a: Number(a), b: Number(b) } : null;
}

// The sign of the division between two numbers, in the style of the school.
const DIVIDE = /(\{\w+\}) [:÷] (?=\{\w+\})/g;
export function createI18n(dict, lang, fallback = null) {
  let numbers = null; // the style of the numbers on the screen
  let speech = null; // the words of the way of speaking of the region of the map (null: the whole country)
  function has(key) {
    return Object.prototype.hasOwnProperty.call(dict, key) ||
      (fallback !== null && Object.prototype.hasOwnProperty.call(fallback, key));
  }

  function raw(key) {
    if (Object.prototype.hasOwnProperty.call(dict, key)) return dict[key];
    if (fallback && Object.prototype.hasOwnProperty.call(fallback, key)) return fallback[key];
    return null;
  }

  function value(v, how = {}) {
    if (v === null || v === undefined) return '';
    if (typeof v === 'number') return formatNumber(v, lang, how.style);
    // A list: "3, 4 và 5" ("3, 4, and 5" has no comma before "and" here: "3, 4 and 5").
    if (Array.isArray(v)) {
      const items = v.map((x) => value(x, how));
      if (items.length < 2) return items.join('');
      return `${items.slice(0, -1).join(raw('ui.list.sep') ?? ', ')}${raw('ui.list.and') ?? ' & '}${items[items.length - 1]}`;
    }
    if (typeof v === 'object' && typeof v.key === 'string') {
      const f = how.fractions ? fractionOf(v) : null;
      if (f) {
        // The words of the fraction, its figures, or both ("một phần ba (1/3)", #209).
        const show = how.fractions(f.a, f.b);
        const figure = `${f.a}${FRAC_BAR}${f.b}`;
        const words = () => translate(v.key, v.params, true, { style: how.style });
        return show === 'figure' ? figure : show === 'both' ? `${words()} (${figure})` : words();
      }
      const n = how.figures ? figureOf(v) : null;
      if (typeof n === 'number') return formatNumber(n, lang, how.style);
      if (n) return `${n.a}${commaOf(lang, how.style) ? ',' : '.'}${n.b}`;
      // A fraction with no way of its own keeps its words ("một phần ba").
      return translate(v.key, v.params, true, v.key.startsWith('frac.') ? { style: how.style } : how);
    }
    return String(v);
  }

  // Translate a key. Return the key itself when the text is missing,
  // so that a missing key is easy to see.
  // A parameter at the start of a sentence (at the start of the text, or after ".", "!",
  // "?", or "…") starts with a capital letter, for example "{name} is calm." -> "The scout is calm."
  // The plural: with the param n equal to 1, the text of "<key>.one" when it is there (English has
  // two forms, Vietnamese has one), so that "1 times" never shows (#42). The form for one comes
  // only from the language of the text, never from the fallback: "1 time" in a Vietnamese line
  // came from the English text (#58).
  // A text in a parameter of another text (inner) is not a sentence: a parameter at its start
  // gets no capital, and the outer text says if it starts a sentence ("Thành không phẩy mười một.",
  // not "Thành Không phẩy mười một.", #101).
  // figures (#203): a number that is a word in the parameters shows as figures ("1,28"). The voice reads
  // the words, so its text never has them.
  // fractions (#209): (a, b) => 'words', 'figure', or 'both', the way of each fraction on the screen.
  // voice (#217): the text is for the voice, so its numbers and signs stay as in the language.
  const t = (key, params, { figures = false, fractions = null, voice = false } = {}) => translate(key, params, false, { figures, fractions, style: voice ? null : numbers });
  function translate(key, params, inner, how) {
    params = params ?? {};
    const one = params.n === 1 && Object.prototype.hasOwnProperty.call(dict, `${key}.one`) ? dict[`${key}.one`] : null;
    const marked = one || raw(key);
    if (marked === null) return key;
    const text = how.style ? speakWay(marked, speech).replace(DIVIDE, `$1 ${how.style === 'comma' ? ':' : '÷'} `) : speakWay(marked, speech);
    return text.replace(PARAM, (all, name, a, b, offset) => {
      if (name && !Object.prototype.hasOwnProperty.call(params, name)) return all;
      const v = value(name ? params[name] : fracWord(Number(a), Number(b)), how);
      if (startsSentence(text, offset) && !(inner && !text.slice(0, offset).trim())) return capitalize(v);
      // In the middle of an English sentence, a name with an article has a small article: "Nam
      // likes the drum dance most", not "The drum dance" (#42).
      return lang === 'en' ? v.replace(/^(The|A|An) /, (a) => a.toLowerCase()) : v;
    });
  }

  // The name of a glossary id. names: names that the player chose (for example for a friend).
  const nameOf = (id, names) => names?.[id] || raw(`gloss.${id}.name`) || id;

  // Replace glossary marks. "seen" is a Set of ids that the player saw before.
  // The function adds new ids to "seen".
  function gloss(text, seen = null, names = null) {
    return text.replace(GLOSS, (all, id, offset) => {
      // A name at the start of a sentence starts with a capital letter.
      const own = nameOf(id, names);
      const name = startsSentence(text, offset) ? capitalize(own) : own;
      if (lang !== 'en' || seen === null || seen.has(id)) return name;
      seen.add(id);
      const meaning = raw(`gloss.${id}.meaning`);
      return meaning ? `${name} (${meaning})` : name;
    });
  }

  // Text for the voice: the names only, with no glossary marks.
  function plain(text, names = null) {
    return text.replace(GLOSS, (all, id, offset) => {
      const own = nameOf(id, names);
      return startsSentence(text, offset) ? capitalize(own) : own;
    });
  }

  // The way of speaking of the region of the map: a table of words (null: the whole country).
  const setSpeech = (table) => { speech = table && Object.keys(table).length ? table : null; };

  const setNumbers = (style) => { numbers = style; };

  return { lang, t, has, gloss, plain, raw, setSpeech, setNumbers };
}
