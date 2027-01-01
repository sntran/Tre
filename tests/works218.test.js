// The works in their own folders (#218, src/works): one interface for all of them, and the cart as the first one.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { FOLDERS, createWorks } from '../src/works/index.js';
import { putLine } from '../src/works/cart/rules.js';
import { wayOut } from '../src/works/cart/view.js';
import { ROLL } from '../src/works/cart/data.js';
import { createSkillGraph } from '../src/core/skills.js';
import { examSkills } from '../src/core/exam.js';
import { chapterOf } from '../src/core/examiners.js';
import { notebookSkills } from '../src/core/notebook.js';
import { createProfile } from '../src/core/profile.js';
import { serialize, deserialize } from '../src/core/save.js';
import { figureOf } from '../src/world/figures.js';
import { worldOf } from './helpers.js';

const METHODS = ['arrive', 'open', 'active', 'act', 'targets', 'touch', 'commit', 'event', 'help', 'tick', 'view', 'end', 'save', 'load', 'sits', 'drag', 'state', 'after', 'festive', 'person', 'marks', 'lights', 'sky', 'sounds', 'covers', 'seatLeft', 'hand', 'holds', 'stay', 'frames', 'takers', 'place', 'glows', 'full'];
const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

test('each folder of src/works is a work of the game, with its rules, its data, and its view, and only the methods of the interface', () => {
  const dirs = readdirSync(new URL('../src/works', import.meta.url), { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name);
  const made = Object.entries(FOLDERS).map(([id, create]) => [id, create({})]);
  assert.ok(made.length);
  for (const [id, w] of made) {
    assert.equal(typeof w.open, 'function', id);
    for (const [k, f] of Object.entries(w)) assert.ok(METHODS.includes(k) && typeof f === 'function', `${id}.${k}`);
  }
  // The text of the interface has a line for each method, so a new method cannot come without words.
  const text = read('src/works/index.js').split('\n').filter((l) => l.startsWith('//')).join('\n');
  for (const m of METHODS) assert.match(text, new RegExp(`\\b${m}\\([a-z, ]*\\) `), `${m}: a line in the text of the interface`);
  for (const d of dirs) {
    const files = readdirSync(new URL(`../src/works/${d}`, import.meta.url));
    for (const f of ['index.js', 'rules.js', 'data.js', 'view.js']) assert.ok(files.includes(f), `${d}/${f}`);
    for (const f of files) assert.doesNotMatch(read(`src/works/${d}/${f}`), /document\.|window\.|from 'three'|session\.js'/, `${d}/${f}: no DOM, no WebGL, no session`);
  }
});

test('the session calls the works by the interface, and it does not name a work', () => {
  const session = read('src/core/session.js');
  assert.match(session, /createWorks\(/);
  for (const word of ['cartAt', 'rollStep', 'rollAway', ':cart`']) assert.ok(!session.includes(word), word);
});

test('the manager: one open work gets the button, the finger, the help, and the save', () => {
  const calls = [];
  const make = (id, on) => () => ({
    open: (o) => { calls.push(`open ${id} ${o.n}`); return true; }, active: () => on, act: (add) => add({ act: id }), targets: () => [{ id: `t:${id}` }],
    touch: (t) => t === `t:${id}`, commit: () => ({ act: 'check' }), help: (by) => { calls.push(`help ${id} ${by}`); return true; }, tick: () => calls.push(`tick ${id}`), save: () => ({ at: id }), load: (s) => calls.push(`load ${s.at}`),
  });
  const w = createWorks({}, { a: make('a', false), b: make('b', true) });
  assert.equal(w.active(), 'b');
  assert.ok(w.has('a') && !w.has('c'));
  assert.equal(w.open('a', { n: 1 }), true);
  assert.equal(w.open('c', {}), false);
  const acts = [];
  w.act((x) => acts.push(x.act), 5);
  assert.deepEqual(acts, ['b']);
  assert.deepEqual(w.targets().map((t) => t.id), ['t:b']);
  assert.equal(w.touch('t:b'), true);
  assert.equal(w.touch('t:a'), false, 'a closed work takes no finger');
  assert.equal(w.help('hand'), true);
  w.tick(0.05);
  assert.deepEqual(w.save(), { a: { at: 'a' }, b: { at: 'b' } });
  w.load({ b: { at: 'x' } });
  assert.deepEqual(calls, ['open a 1', 'help b hand', 'tick a', 'tick b', 'load x']);
});

test('the cart: the man says the sum, and with the help on he says enough and too much; the cart goes the most open way', () => {
  const lines = { put: 'event.cart.put' };
  assert.equal(putLine(lines, 5, 5, false), 'event.cart.put', 'he does not say that it is enough');
  assert.equal(putLine(lines, 5, 5, true), 'event.cart.put.enough');
  assert.equal(putLine(lines, 6, 5, true), 'event.cart.put.over');
  assert.equal(putLine(lines, 4, 5, true), 'event.cart.put');
  // A wall in front of the cart: it turns, and the way is free for the whole roll.
  const wall = (x, y) => !(y > 2 && y < 5 && Math.abs(x) < 3);
  const way = wayOut({ x: 0, z: 0, facing: 0 }, wall);
  assert.equal(way.d, ROLL.far);
  assert.ok(way.turn > 0 && way.turn < Math.PI);
});

test('the skills of the second story: each has its place in the graph, a print that the game can draw, and its words; no exam asks one yet', () => {
  const json = (p) => JSON.parse(read(p));
  const graph = createSkillGraph(json('data/skills.json'));
  const learning = json('data/config/learning.json');
  assert.deepEqual(graph.check(learning.grades ?? null), []);
  const figures = json('data/figures.json').figures;
  const mine = graph.all().filter((s) => s.chapter === 3);
  assert.equal(mine.length, 11);
  const [vi, en, notes, titles] = ['i18n/vi.json', 'i18n/en.json', 'data/notebook.json', 'data/titles.json'].map(json);
  for (const s of mine) {
    assert.ok(s.pre.length, `${s.id}: skills before it`);
    const print = notes.skills[s.id];
    assert.ok(figureOf(figures[print.look], 'fine').parts.length, `${s.id}: a picture`);
    for (const key of [print.titleKey, `skill.${s.id}`, `exam.do.${s.id}`, `practice.do.${s.id}`]) assert.ok(vi[key] && en[key], key);
  }
  const placement = examSkills(graph, { subject: 'math' }, titles.titles).map((s) => s.id);
  assert.ok(placement.includes('math.area') && !mine.some((s) => placement.includes(s.id)), 'not in the placement test');
  // The notebook: no gap that no work can fill now, and a print when the child met it.
  const ids = (learned) => notebookSkills(notes, graph.all(), 5, learned).map((s) => s.id);
  assert.ok(!ids({}).includes('math.volume'));
  assert.ok(ids({ 'math.volume': { n: 1 } }).includes('math.volume'));
});

test('Thánh Gióng is chapter 2 and the peace of the Hùng Kings is chapter 3; an old save keeps its place', () => {
  const world = worldOf();
  assert.deepEqual(['lac-long', 'giong', 'van-lang'].map((id) => world.region(id).chapter), [1, 2, 3]);
  // A save has the name of the land and no number of a chapter.
  const p = createProfile({ id: 'old', name: 'An', grade: 2 });
  p.world = { ...(p.world ?? {}), map: 'soc-son' };
  const back = deserialize(serialize(p));
  assert.equal(back.world.map, 'soc-son');
  assert.equal(world.regionOf(back.world.map), 'giong');
  assert.equal(chapterOf(world, back), 2);
  assert.doesNotMatch(JSON.stringify(back), /"chapter":\d/);
});
