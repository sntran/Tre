// Nothing chooses for the child (#232): before a choice there is no ring and no thing in the button, a press with no
// choice only asks, the help comes soon, no simple rule finds the right thing, the cake leans only from the pull, and only
// the stick stands the child up.
import test from 'node:test';
import assert from 'node:assert/strict';
import { runHeadless } from './story-run.js';
import { STEP } from '../src/core/story.js';
import { getEntity } from '../src/core/world/state.js';
import { createRng } from '../src/core/rng.js';
import { taskOf, RULES, ruleCovers } from '../src/works/goi-banh/rules.js';
import { nightOf } from '../src/works/noi-banh/rules.js';
import { roundOf } from '../src/stories/lang-lieu/chon-gao/rules.js';
import { foodsOf } from '../src/stories/lang-lieu/dream.js';
import { LINES } from '../src/works/goi-banh/data.js';
import { cakeKey } from '../src/works/goi-banh/view.js';
import { tetLook, tetThing } from '../src/world/tetthings.js';
import { MAT, workOf } from '../tools/robot/signs.mjs';
import { CAKES } from '../tools/robot/hand.mjs';

const MANY = 300;
const most = (things) => (things > 2 ? 0.45 : 0.6) * MANY;
const seeds = Array.from({ length: MANY }, (_, i) => i + 1);

// ---------------------------------------------------------------- No simple rule
test('the wrap: a child who always takes the largest, the smallest, the first, or the last thing is not often right', () => {
  const size = (c) => c.count ?? (c.r ? c.r * c.c : c.w * c.d);
  for (let grade = 0; grade <= 5; grade++) for (const n of [0, 1]) {
    const right = { largest: 0, smallest: 0, first: 0, last: 0, middle: 0 };
    let things = 9;
    for (const seed of seeds) {
      const t = taskOf(grade, n, createRng(seed));
      things = Math.min(things, t.choices.length);
      if (t.kind === 'parts') { for (const [k, rule] of Object.entries(RULES)) right[k] += ruleCovers(t.choices.map((c) => c.shape), rule); continue; }
      const by = [...t.choices].sort((a, b) => size(a) - size(b));
      assert.equal(new Set(by.map(size)).size, by.length, 'no two things have one size');
      for (const [k, c] of Object.entries({ largest: by.at(-1), smallest: by[0], first: t.choices[0], last: t.choices.at(-1), ...(by.length > 2 ? { middle: by[1] } : {}) })) right[k] += c.id === t.right;
    }
    for (const [k, r] of Object.entries(right)) assert.ok(r <= most(things), `grade ${grade}, cake ${n + 1}, ${k}: ${r} of ${MANY}`);
  }
});

test('the sacks, the torch, and the plates: no place and no size is the right one', () => {
  for (let grade = 0; grade <= 5; grade++) {
    const right = { largest: 0, smallest: 0, first: 0, last: 0 };
    let things = 0;
    for (const seed of seeds) {
      const { sacks, best } = roundOf(grade, createRng(seed));
      const sizes = sacks.map((s) => s.size);
      things = sacks.length;
      assert.equal(new Set(sizes).size, things);
      for (const [k, i] of Object.entries({ largest: sizes.indexOf(Math.max(...sizes)), smallest: sizes.indexOf(Math.min(...sizes)), first: 0, last: things - 1 })) right[k] += i === best;
    }
    for (const [k, r] of Object.entries(right)) assert.ok(r <= most(things), `the sacks at grade ${grade}, ${k}: ${r}`);
    // One need of the night after the other: the first or the last notch (or picture) that is still free.
    const night = { first: 0, last: 0, all: 0 };
    for (const seed of seeds) for (const r of nightOf(grade, createRng(seed))) {
      if (r.all) { assert.ok(r.need.length > 1); continue; }
      night.all += 1;
      night.first += r.need[0] === (r.cards ? 0 : Math.floor(r.from) + 1);
      night.last += r.need[0] === r.n;
    }
    for (const k of ['first', 'last']) assert.ok(night[k] <= 0.45 * night.all, `the torch at grade ${grade}, ${k}: ${night[k]} of ${night.all}`);
  }
  for (let i = 0; i < 4; i++) assert.ok(seeds.filter((seed) => foodsOf(createRng(seed))[i] === 'rice-bowl').length <= most(4), `plate ${i}`);
});

// ---------------------------------------------------------------- The child who only presses
// Play a work with the big button only. Before each press: is something chosen for the child?
async function onlyPresses(work, grade, { minutes = 14 } = {}) {
  const def = workOf(work);
  let s;
  await runHeadless(def.scene ? { ...def.scene, name: work, profile: { ...def.scene.profile, grade } } : { name: work, profile: { name: 'An', lang: 'vi', seed: 7, grade, flags: { 'intro.seen': true, 'prologue.started': true } }, practice: work, steps: [] }, { onSession: (x) => { s = x; } });
  const heard = [];
  const over = () => def.done(s, heard);
  let circle = [];
  const run = (sec) => { for (let i = 0; i < sec / STEP && !over(); i++) { s.step(); for (const e of s.events()) { heard.push(e); if (e.type === 'cue') circle = e.ids; } } };
  const now = () => { const w = CAKES.find((id) => s.workState(id)?.sits); return w ? { w, ...s.workState(w) } : null; };
  // What a press must not change: all but the help, the thing of the touch, and the time.
  const face = (st) => { const { helped, chosen, pos, water, minutes: m, flame, ...rest } = st; return JSON.stringify(rest); };
  const asks = {};
  for (let t = 0; t < minutes * 60 && !over(); t += 0.5) {
    if (s.screen) { for (const c of [{ type: 'next' }, { type: 'choose', n: def.answer ?? 0 }, { type: 'close' }]) if (s.screen) { s.command(c); run(0.2); } continue; }
    const st = now();
    const a = s.action();
    if (!st || a?.act !== 'ask') {
      if (st && a && !st.helped && a.act !== 'look') asks[`${st.w}:${st.part ?? st.key}:${a.act}`] ??= 0;
      if (a) s.command({ type: 'hands', id: a.id });
      run(0.5);
      continue;
    }
    const where = `${work}, grade ${grade}: ${st.w} ${st.part ?? st.key}`;
    assert.ok(!st.chosen && !st.helped, where);
    assert.ok(!getEntity(s.state, `${st.w}:ring`), `${where}: a ring with no choice`);
    // "This sack has seven good grains", "this row has more", "for whom is this one?": the circle shows the sack, the
    // row, or the cake of the line, and the child finds how many or for whom.
    assert.ok(!circle.some((id) => MAT.test(id) && !['lay', 'more', 'last'].includes(st.key)), `${where}: the circle is at ${circle}`);
    assert.ok(a.icon === 'talk' && !a.thing, `${where}: the button has a thing in it`);
    let n = 0;
    while (s.action()?.act === 'ask' && !now().helped && n < 9) {
      const before = face(now());
      s.command({ type: 'hands', id: s.action().id });
      run(0.1);
      assert.equal(face(now() ?? {}), before, `${where}: the press did an act`);
      n += 1;
      run(0.9);
    }
    assert.equal(n, grade ? 3 : 2, `${where}: the help comes after so many presses`);
    assert.ok(now()?.helped, where);
    asks[`${st.w}:${st.part ?? st.key}`] = (asks[`${st.w}:${st.part ?? st.key}`] ?? 0) + 1;
  }
  return { done: over(), asks, heard };
}
for (const [work, grades] of Object.entries({ 'goi-banh': [0, 1, 2, 3, 4, 5], 'noi-banh': [0, 1, 2, 3, 4, 5], 'cat-banh': [0, 1, 2, 3, 4, 5], 'chon-gao': [0, 1, 2, 3, 4, 5], 'lang-dream': [0, 3], 'lang-first': [0, 3], 'lang-offer': [0, 3], tet: [1] })) {
  test(`${work}: a press with no choice only asks, and after three presses (two in K) the help ends the work`, { timeout: 600000 }, async () => {
    for (const grade of grades) {
      const r = await onlyPresses(work, grade);
      assert.ok(r.done, `grade ${grade}: ${JSON.stringify(r.asks)}`);
      assert.ok(Object.values(r.asks).some((n) => n > 0), `grade ${grade}: nobody asked: ${JSON.stringify(r.asks)}`);
      const first = r.heard.filter((e) => e.type === 'skill' && MAT.test(`${e.task}:`) && e.solved && e.first);
      assert.deepEqual(first.map((e) => `${e.task} ${e.skill}`), [], `grade ${grade}: right at the first try`);
    }
  });
}

// ---------------------------------------------------------------- The wrap by hand
async function open(grade, seed = 7) {
  let s;
  const heard = [];
  await runHeadless({ name: 'goi', profile: { name: 'An', lang: 'vi', seed, grade, flags: { 'intro.seen': true, 'prologue.started': true } }, practice: 'goi-banh', steps: [] }, { onSession: (x) => { s = x; } });
  const run = (sec) => { for (let i = 0; i < sec / STEP; i++) { s.step(); heard.push(...s.events()); } };
  const st = () => s.workState('goi-banh');
  const tap = (id, more = {}) => { s.command({ type: 'tap', target: { work: id, ...more } }); run(0.3); };
  const press = () => { s.command({ type: 'hands' }); run(0.5); };
  const until = (ok, sec = 20) => { for (let t = 0; t < sec && !ok(); t += 0.2) run(0.2); assert.ok(ok(), JSON.stringify(st())); };
  run(1);
  return { s, heard, run, st, tap, press, until, said: (key) => heard.filter((e) => e.type === 'open' && e.textKey === key).length };
}
// The child wraps the cake with no slip (or with one wrong layer), up to the strings.
async function toStrings(g, slip = false) {
  g.tap(g.st().task.right);
  g.press();
  g.until(() => g.st().part === 'layers');
  if (slip) { g.tap('meat'); g.press(); }
  for (const l of ['rice', 'bean', 'meat', 'bean', 'rice']) { g.tap(l); g.press(); }
  g.until(() => g.st().part === 'ties');
}
const pullTo = (g, du, dv, id = 'cake') => {
  // u to the right and v down the picture, on the ground.
  const at = g.s.workTargets().find((q) => q.id === id).at;
  const k = Math.SQRT1_2;
  g.tap(id, { at: { x: at.x, z: at.z }, drop: { x: at.x + (dv + du) * k, z: at.z + (dv - du) * k } });
};

test('the cake leans to the side of the pull, and only because of the pull', async () => {
  for (const [du, dv, side] of [[4, 0.5, 1], [-4, 0.5, -1], [0.5, 4, 0], [-1, -4, 0]]) {
    const g = await open(2);
    await toStrings(g, true); // the wrong layer leaves no mark
    g.tap('cake');
    g.tap('cake');
    assert.equal(g.st().ties, 2);
    pullTo(g, du, dv);
    assert.equal(g.st().lean, side, `${du}, ${dv}`);
    const look = () => getEntity(g.s.state, 'goi-banh:cake')?.look.key ?? getEntity(g.s.state, 'goi-banh:cake')?.look;
    if (!side) { g.run(0.5); assert.deepEqual([g.st().cakes.at(-1).crook, g.said(LINES.neat), g.said(LINES.leans)], [0, 1, 0]); continue; }
    assert.equal(look(), cakeKey(g.st().task.n, 4, side));
    assert.deepEqual([g.st().part, g.said(LINES.leans), g.st().cakes.length], ['lean', 1, 0]);
    pullTo(g, du, dv);
    assert.equal(g.st().lean, side, 'the same side again');
    pullTo(g, -du, dv);
    g.run(0.3);
    assert.deepEqual([g.st().cakes.at(-1).crook, g.said(LINES.neat), g.said(LINES.crooked)], [0, 1, 0]);
  }
});

test('a child who likes the crooked cake keeps it, and a touch on it makes it straight', async () => {
  const g = await open(2);
  await toStrings(g);
  g.press();
  g.press();
  pullTo(g, -5, 0);
  g.press();
  assert.deepEqual([g.st().cakes.at(-1).crook, g.said(LINES.crooked)], [-1, 1]);
  const h = await open(2);
  await toStrings(h);
  h.press();
  h.press();
  pullTo(h, 5, 0);
  h.tap('cake');
  assert.deepEqual([h.st().cakes.at(-1).crook, h.said(LINES.neat)], [0, 1]);
  // The two looks are the two sides of a mirror, and the strings show it.
  const [l, r] = [-1, 1].map((k) => tetThing(tetLook(cakeKey(4, 4, k))));
  assert.deepEqual(l.skew, [r.skew[1], r.skew[0]]);
  assert.ok(r.skew[0] > r.skew[1]);
  assert.ok(r.parts.filter((p) => /^t[xz]/.test(p.name)).some((p) => p.turn), 'a string is not straight');
});

test('only one thing to do: it glows with no circle, and the first touch or the first press does it', async () => {
  for (const way of ['touch', 'press']) {
    let s;
    const heard = [];
    await runHeadless({ name: 'noi', profile: { name: 'An', lang: 'vi', seed: 7, grade: 1, flags: { 'intro.seen': true, 'prologue.started': true } }, practice: 'noi-banh', steps: [] }, { onSession: (x) => { s = x; } });
    const run = (sec) => { for (let i = 0; i < sec / STEP; i++) { s.step(); heard.push(...s.events()); } };
    run(1);
    const cue = heard.findLast((e) => e.type === 'cue' && e.glows?.length);
    assert.ok(cue.glows.every((id) => id.startsWith('noi-banh:cake')) && cue.glows.length > 1 && !cue.ids.length, JSON.stringify(cue));
    if (way === 'touch') s.command({ type: 'tap', target: { work: 'cake2' } });
    else s.command({ type: 'hands' });
    run(1);
    assert.deepEqual(s.workState('noi-banh').gone, [way === 'touch' ? 'cake2' : 'cake0'], way);
  }
});

test('at a mat only the round stick stands the child up: the ground, the pot, a person, and a star make a small sign', async () => {
  const g = await open(3);
  const hero = () => getEntity(g.s.state, 'hero');
  const at = { ...hero().position };
  const ground = (dx, dz, goal) => ({ ground: { x: (at.x + dx) / 2, y: (at.z + dz) / 2, h: 0, thing: false, object: null, ...(goal ? { goal } : {}) } });
  const others = g.s.persons().map((p) => p.entity).filter((id) => id !== 'npc:grandma').slice(0, 3);
  assert.ok(others.length);
  for (const target of [ground(0, 3), ground(20, 0), ground(-16, 12), ground(30, 30, true), ...others.map((person) => ({ person })), { pet: 'friend:nghe' }]) {
    g.heard.length = 0;
    g.s.command(target.pet ? { type: 'pet', id: target.pet } : { type: 'tap', target });
    g.run(1);
    assert.ok(g.st().sits && !hero().route, JSON.stringify(target));
    assert.ok(g.heard.some((e) => e.type === 'tapfx'), `a small sign: ${JSON.stringify(target)}`);
  }
  assert.deepEqual([hero().position.x, hero().position.z], [at.x, at.z]);
  g.s.command({ type: 'move', id: 'hero', dx: 1, dz: 0, strength: 1 });
  g.run(1);
  assert.ok(!g.st().sits, 'the stick');
});

// ---------------------------------------------------------------- The place of a box that closed
test('the place of a talk box stays closed for 0.8 seconds, with its height, and then it goes', async (t) => {
  class El {
    constructor(tag) { Object.assign(this, { tag, children: [], style: {}, dataset: {}, attrs: {}, className: '', isConnected: true, classList: { add() {}, remove() {}, toggle() {}, contains: () => false } }); }
    append(...list) { for (const x of list) { this.children.push(x); if (x && typeof x === 'object') x.up = this; } }
    prepend(x) { this.children.unshift(x); }
    replaceChildren(...list) { this.children = list; }
    remove() { const { up } = this; if (up) up.children = up.children.filter((x) => x !== this); }
    setAttribute(k, v) { this.attrs[k] = v; }
    addEventListener() {}
    querySelector() { return null; }
    // The box is 180 high, and its buttons stand 30 over it.
    getBoundingClientRect() { return { top: this.className === 'dialogue-tools' ? 634 : 664, bottom: 844 }; }
    querySelectorAll() { return [Object.assign(new El('div'), { className: 'dialogue-tools' })]; }
  }
  const was = [globalThis.document, globalThis.Node, globalThis.HTMLElement, globalThis.window];
  Object.assign(globalThis, { Node: El, HTMLElement: El, document: { createElement: (x) => new El(x), createElementNS: (_, x) => new El(x), createTextNode: (text) => ({ text }) }, window: { addEventListener() {}, removeEventListener() {} } });
  t.after(() => Object.assign(globalThis, { document: was[0], Node: was[1], HTMLElement: was[2], window: was[3] }));
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const { createDialogueBox, KEEP_BOX } = await import('../src/ui/dialogue.js');
  const ui = new El('div');
  const box = createDialogueBox({ ui }, { next() {}, choose() {} });
  box.close();
  assert.equal(KEEP_BOX, 800);
  for (const ms of [100, 300, 300]) {
    t.mock.timers.tick(ms);
    assert.deepEqual(ui.children.map((e) => [e.className, e.style.height, e.children.length]), [['closed-box', '226px', 0]], 'the place of the box and of its buttons takes the touch');
  }
  t.mock.timers.tick(150);
  assert.equal(ui.children.length, 0);
});
