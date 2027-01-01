// A small page for the tests of the boxes (#237): elements, and a finger that goes down on one and up on another, as a
// browser does it. The browser gives the click of a touch to the element that lies under the finger at its end.
export class El {
  constructor(tag) { Object.assign(this, { tag, children: [], className: '', attrs: {}, on: {}, dataset: {}, style: {}, parentNode: null, disabled: false }); }
  get classList() {
    const names = () => this.className.split(' ').filter(Boolean);
    const set = (c, on) => { this.className = [...names().filter((x) => x !== c), ...(on ? [c] : [])].join(' '); };
    return { add: (c) => set(c, true), remove: (c) => set(c, false), contains: (c) => names().includes(c), toggle: (c, on = !names().includes(c)) => set(c, on) };
  }
  setAttribute(k, v) { this.attrs[k] = v; }
  removeAttribute(k) { delete this.attrs[k]; }
  put(list, at = this.children.length) { for (const c of list) if (c instanceof El) { c.remove(); c.parentNode = this; } this.children.splice(at, 0, ...list); }
  append(...c) { this.put(c); }
  prepend(...c) { this.put(c, 0); }
  replaceChildren(...c) { for (const x of [...this.children]) if (x instanceof El) x.parentNode = null; this.children = []; this.put(c); }
  remove() { const p = this.parentNode; if (!p) return; p.children = p.children.filter((x) => x !== this); this.parentNode = null; }
  get isConnected() { return Boolean(this.parentNode); }
  contains(o) { for (let x = o; x; x = x.parentNode) if (x === this) return true; return false; }
  is(sel) { return sel.startsWith('.') ? this.classList.contains(sel.slice(1)) : this.tag === sel; }
  closest(sel) { for (let x = this; x; x = x.parentNode) if (sel.split(',').some((q) => x.is(q.trim()))) return x; return null; }
  all() { return this.children.flatMap((c) => (c instanceof El ? [c, ...c.all()] : [])); }
  querySelectorAll(sel) { return this.all().filter((e) => sel.split(',').some((q) => e.is(q.trim()))); }
  querySelector(sel) { return this.querySelectorAll(sel)[0] ?? null; }
  getBoundingClientRect() { return { top: 0, bottom: 100, left: 0, right: 100, width: 100, height: 100 }; }
  addEventListener(type, fn) { (this.on[type] ??= []).push(fn); }
  get textContent() { return this.children.map((c) => (c instanceof El ? c.textContent : c.text)).join(''); }
  set textContent(v) { this.replaceChildren({ text: String(v) }); }
}

// Put the page in the place of the browser. time(): the clock of the page (ms).
export function openPage(time) {
  const heard = []; // the listeners of the window, which hear first
  const said = [];
  const win = {
    addEventListener: (type, fn) => heard.push({ type, fn }), removeEventListener() {}, getSelection: () => '',
    speechSynthesis: { speaking: false, pending: false, getVoices: () => [{ name: 'Linh', lang: 'vi-VN', localService: true }, { name: 'Samantha', lang: 'en-US', localService: true }], speak: (u) => said.push(u), cancel() {}, addEventListener() {} },
  };
  Object.assign(globalThis, {
    Node: El, HTMLElement: El, window: win, SpeechSynthesisUtterance: class { constructor(text) { this.text = text; } },
    document: { createElement: (t) => new El(t), createElementNS: (_, t) => new El(t), createTextNode: (text) => ({ text }) },
  });
  performance.now = time;
  const send = (type, target) => {
    const e = { type, target, timeStamp: time(), detail: type === 'click' ? 1 : 0, stopped: false, preventDefault() {}, stopPropagation() { this.stopped = true; }, stopImmediatePropagation() { this.stopped = true; } };
    for (const l of heard) if (l.type === type && !e.stopped) l.fn(e);
    for (let x = target; x && !e.stopped; x = x.parentNode) {
      for (const fn of x.on[type] ?? []) if (!e.stopped) fn(e);
      if (type === 'click' && !e.stopped) x.onclick?.(e);
    }
  };
  const page = new El('body');
  return { page, said, down: (el) => send('pointerdown', el), up: (el) => { send('pointerup', el); send('click', el); } };
}
