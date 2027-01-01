// The frame of leaves shows its rows (issue 237, fault 9), and the hand button shows how, and then where (fault 10): "The
// first press does nothing that one sees, and the second press gives the answer."
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runHeadless } from './story-run.js';
import { STEP } from '../src/core/story.js';
import { frameKey } from '../src/works/goi-banh/view.js';
import { tetLook, tetThing } from '../src/world/tetthings.js';
import { taskOf } from '../src/works/goi-banh/rules.js';
import { createRng } from '../src/core/rng.js';

const [vi, en] = ['vi', 'en'].map((l) => JSON.parse(readFileSync(new URL(`../i18n/${l}.json`, import.meta.url), 'utf8')));

async function open(work, grade) {
  let s;
  await runHeadless({ name: work, profile: { name: 'An', lang: 'vi', seed: 7, grade, flags: { 'intro.seen': true, 'prologue.started': true } }, practice: work, steps: [] }, { onSession: (x) => { s = x; } });
  const heard = [];
  const seen = [];
  const run = (sec) => { for (let i = 0; i < sec / STEP; i++) { s.step(); heard.push(...s.events()); const h = hand(); if (h) seen.push([Math.round(h.position.x * 10), Math.round(h.position.z * 10)].join()); } };
  const hand = () => s.state.entities.find((e) => e.id === `${work}:way-hand`) ?? null;
  return { s, heard, seen, run, hand, st: () => s.workState(work), wave() { s.command({ type: 'wave' }); } };
}
const marksOf = (key) => tetThing(tetLook(key)).parts.filter((p) => p.mark);

test('grade 2 sees rows and squares on the floor of the frame; grade 3 sees the lines only at two sides, and they are large enough to count', () => {
  for (const [grade, grid] of [[2, 4], [3, 2]]) {
    const task = taskOf(grade, 0, createRng('frame'));
    const marks = marksOf(frameKey(task.n, task.n, [], grid));
    assert.equal(marks.length, (task.n - 1) * 2, `grade ${grade}`);
  }
  // On the floor: each line is as long as the frame. At the sides: each line goes from the floor to the edge.
  for (const p of marksOf(frameKey(4, 4, [], 4))) assert.ok(Math.max(...p.size) > 3, JSON.stringify(p));
  for (const p of marksOf(frameKey(4, 4, [], 2))) assert.ok(p.size[1] > 1.4, JSON.stringify(p));
});

test('the game uses this frame: rows at grade 2, two sides at grade 3', async () => {
  for (const [grade, grid] of [[2, 4], [3, 2]]) {
    const g = await open('goi-banh', grade);
    g.run(6);
    const { n } = g.st().task;
    assert.equal(g.s.state.entities.find((e) => e.id === 'goi-banh:cake')?.tet ?? g.s.state.entities.find((e) => e.id === 'goi-banh:cake')?.look, frameKey(n, n, [], grid), `grade ${grade}`);
  }
});

for (const work of ['goi-banh', 'noi-banh', 'cat-banh', 'chon-gao']) {
  test(`${work}: the first press of the hand button shows how, with a pale hand and words, and gives nothing away; the second one shows the thing`, async () => {
    for (const grade of [0, 1, 2, 3, 4, 5]) {
      const g = await open(work, grade);
      // The first question of the child: a part that the help has a place for.
      const ready = () => { const p = g.s.workState(work); return p && p.sits !== false && !p.helped && !['load', 'fire', 'open', 'wait', null, undefined].includes(p.key ?? p.part); };
      for (let t = 0; t < 30 && !ready(); t += 0.5) { if (['load', 'fire', 'open'].includes(g.st()?.part)) g.s.command({ type: 'hands' }); g.run(0.5); }
      assert.ok(ready(), `${work} ${grade}: ${JSON.stringify(g.st())}`);
      g.run(1);
      const from = g.heard.length;
      g.seen.length = 0;
      g.wave();
      g.run(0.4);
      assert.ok(g.hand(), `${work}, grade ${grade}: no hand`);
      assert.equal(g.st().helped, false, `${work}, grade ${grade}: the first press gives the answer`);
      g.run(7);
      assert.equal(g.hand(), null, 'the hand goes');
      assert.ok(g.seen.length > 20);
      const keys = g.heard.slice(from).filter((e) => e.type === 'open' && e.textKey).map((e) => e.textKey);
      assert.ok(keys.some((k) => /\.how(\.|$)|^tet\.goi\.order$/.test(k)), `${work}, grade ${grade}: ${keys}`);
      assert.equal(g.st().helped, false);
      g.wave();
      g.run(0.4);
      assert.equal(g.st().helped, true, `${work}, grade ${grade}: the second press shows the thing`);
    }
  });
}

test('a touch of the child ends the pale hand at once', async () => {
  const g = await open('goi-banh', 2);
  g.run(6);
  g.wave();
  g.run(0.5);
  assert.ok(g.hand());
  g.s.command({ type: 'tap', target: { work: g.s.workTargets()[0].id } });
  g.run(0.1);
  assert.equal(g.hand(), null);
});

test('the words of the first help: short, in two languages, and no answer in them', () => {
  const keys = Object.keys(vi).filter((k) => /^(tet|lang)\..*\.how(\.|$)/.test(k));
  assert.ok(keys.length >= 15, String(keys.length));
  for (const k of keys) {
    for (const t of [vi, en]) assert.ok(t[k] && !/\d/.test(t[k]), k);
    for (const sentence of vi[k].split(/(?<=[.!?])\s+/)) assert.ok(sentence.split(/\s+/).length <= 14, `${k}: ${sentence}`);
    assert.doesNotMatch(vi[k], /này này/, k);
  }
});
