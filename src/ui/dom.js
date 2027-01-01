// Small helpers to build the DOM.
import { FRAC_BAR } from '../core/i18n.js';
import { createPresses } from '../core/presses.js';

// The one guard of all buttons (#237, src/core/presses.js). It hears each touch and each click before all others. A click of
// a key or of the code (detail 0) is no touch, and it goes on.
const presses = createPresses();
if (typeof window !== 'undefined') {
  window.addEventListener('pointerdown', (e) => presses.touch(e.target, e.timeStamp), true);
  window.addEventListener('click', (e) => {
    if (!e.detail || presses.counts(e.target.closest?.('button') ?? e.target)) return;
    e.stopImmediatePropagation();
    e.preventDefault();
  }, true);
}
// The element shows a new question or a new line: a touch counts on it only when the child has seen it.
export const showsNew = (el) => presses.shows(el, performance.now());

// Put a text into an element. A fraction as figures ("1⁄3", FRAC_BAR) shows one number over the other
// (#209); the text has no other mark.
const FRACTION = new RegExp(`(\\d+)${FRAC_BAR}(\\d+)`);
const texts = new WeakMap(); // an element > its text
export const shownText = (el) => texts.get(el) ?? el.textContent;
export function putText(el, text) {
  texts.set(el, text);
  const parts = String(text ?? '').split(FRACTION);
  if (parts.length === 1) {
    el.textContent = parts[0];
    return el;
  }
  // split gives: the text before, the two numbers, the text after, …
  const nodes = [];
  for (let i = 0; i < parts.length; i += 3) {
    if (parts[i]) nodes.push(document.createTextNode(parts[i]));
    if (i + 1 < parts.length) nodes.push(h('span', { class: 'frac', role: 'img', 'aria-label': `${parts[i + 1]}/${parts[i + 2]}` }, [h('span', {}, [parts[i + 1]]), h('span', {}, [parts[i + 2]])]));
  }
  el.replaceChildren(...nodes);
  return el;
}

// h('div', { class: 'x', onclick: fn }, [children...])
export function h(tag, attrs = {}, children = []) {
  const el = document.createElement(tag);
  if (tag === 'button') showsNew(el);
  for (const [k, v] of Object.entries(attrs ?? {})) {
    if (v === null || v === undefined || v === false) continue;
    if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
    else if (k === 'class') el.className = v;
    else if (k === 'text') putText(el, v);
    else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
    else if (k === 'dataset') Object.assign(el.dataset, v);
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const c of [].concat(children)) {
    if (c === null || c === undefined || c === false) continue;
    el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
  return el;
}

export function img(path, cls = '', alt = '') {
  return h('img', { src: `art/${path}.svg`, class: cls, alt, draggable: 'false' });
}

// A button that reacts on pointer up (fast on touch screens).
export function button(label, onPress, { cls = 'btn', icon = null, aria = null, disabled = false } = {}) {
  const el = h('button', { class: cls, type: 'button', 'aria-label': aria, title: aria, disabled }, [
    icon ? img(icon, 'btn-icon') : null,
    label ? h('span', { class: 'btn-label', text: label }) : null,
  ]);
  el.addEventListener('click', (e) => {
    e.preventDefault();
    if (!el.disabled) onPress(e);
  });
  return el;
}

export function clear(el) {
  while (el.firstChild) el.firstChild.remove();
  return el;
}

// Wait some milliseconds.
export const wait = (ms) => new Promise((r) => setTimeout(r, ms));
