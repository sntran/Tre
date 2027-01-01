// The test of the messenger (#241): five tasks at the grade of the child, each with things that one sees and moves, and it
// starts with what the child did well in the village.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRng } from '../src/core/rng.js';
import { createSkillGraph } from '../src/core/skills.js';
import { gradeBase } from '../src/core/rating.js';
import { bestKnown, createExam, eraExam, eraSettings } from '../src/core/exam.js';
import { generate } from '../src/core/generators.js';
import { TABLE, tableOf, thingsAt, put, wayOf, layout, spotAt, thingAt } from '../src/core/table.js';
import { skillsData, learningConfig as cfg } from './helpers.js';

const graph = createSkillGraph(skillsData);
const GRADES = [0, 1, 2, 3, 4, 5];
const VALUE = { stick: 1, bundle: 10, slice: 1, tube: 10, fruit: 1 };
const sum = (list) => list.reduce((a, t) => a + VALUE[t.kind], 0);
function* problems(runs = 40) {
  for (const grade of GRADES) {
    const { ladder, params } = eraExam(graph, cfg.exam.era1, grade, cfg.rating);
    for (const it of ladder) {
      const skill = params[it.skill] ? { ...graph.get(it.skill), exam: params[it.skill] } : graph.get(it.skill);
      const rng = createRng(`table:${grade}:${it.skill}`);
      for (let i = 0; i < runs; i++) yield { grade, skill: it.skill, p: generate(skill, 1, rng, { exam: true }) };
    }
  }
}

test('each task of the test has a table, and the things on it are the numbers of the task', () => {
  for (const { grade, skill, p } of problems()) {
    const t = tableOf(p);
    const name = `grade ${grade}, ${skill}: ${JSON.stringify(p.expr)}`;
    assert.ok(t && t.things.length, name);
    const e = p.expr;
    const at = (id) => sum(thingsAt(t, id));
    if (e.op === 'add') assert.deepEqual([at('mat'), at('mat2')], [e.a, e.b], name);
    if (e.op === 'decimal') assert.equal(at('mat') + at('mat2'), e.sub ? e.a : e.a + e.b, name);
    if (e.op === 'sub' || ['next', 'prev', 'plus10', 'digit'].includes(e.op)) assert.equal(at('mat'), e.n ?? e.a, name);
    if (e.op === 'max') assert.deepEqual([at('mat'), at('mat2')], e.values, name);
    if (e.op === 'share') assert.ok(at('pile') === e.n && t.spots.filter((s) => s.plate).length === e.k, name);
    if (e.op === 'div') assert.ok(at('pile') === e.a && t.spots.filter((s) => s.plate).length === e.b, name);
    if (e.op === 'mul') assert.equal(sum(t.things), e.a * e.b, name);
    if (e.op.startsWith('frac')) assert.ok(t.things.every((x) => x.kind === 'piece' && x.part > 0), name);
  }
});

test('the child who deals one to each friend again and again sees the answer and the rest', () => {
  let rests = 0;
  for (const { grade, p } of problems()) {
    if (!['share', 'div'].includes(p.expr.op)) continue;
    const t = tableOf(p);
    const k = p.expr.k ?? p.expr.b;
    while (thingsAt(t, 'pile').length >= k) for (let i = 0; i < k; i++) put(t, thingsAt(t, 'pile')[0].id, wayOf(t, thingsAt(t, 'pile')[0].id));
    for (let i = 0; i < k; i++) assert.equal(thingsAt(t, `plate${i}`).length, p.answer, `grade ${grade}: ${JSON.stringify(p.expr)}`);
    assert.equal(thingsAt(t, 'pile').length, p.rest ?? 0);
    if (p.rest) rests += 1;
  }
  assert.ok(rests > 20, 'there are tasks with a rest');
});

test('on the long bamboo the pieces end at the mark of the answer', () => {
  for (const { p } of problems()) {
    if (!['fracEquiv', 'fracUnlike'].includes(p.expr.op)) continue;
    const t = tableOf(p);
    for (const x of [...t.things]) put(t, x.id, 'ruler');
    const ruler = t.spots.find((s) => s.id === 'ruler');
    const end = Math.max(...Object.values(layout(t)).map((q) => q.x + q.w / 2));
    assert.ok(end <= ruler.x + ruler.w + 0.01, `on the long bamboo: ${JSON.stringify(p.expr)}`);
    assert.ok(Math.abs((end - ruler.x) / (ruler.w / ruler.marks) - p.answer) < 1e-6, JSON.stringify(p.expr));
  }
});

test('each thing lies on its place, no thing lies over another one, and a finger takes it, also when all lie on one place', () => {
  for (const { grade, skill, p } of problems(12)) {
    const first = tableOf(p);
    for (const all of [null, ...first.spots.filter((s) => !s.marks && !s.plate).map((s) => s.id)]) {
      const t = structuredClone(first);
      if (all) for (const x of [...t.things]) put(t, x.id, all);
      const at = layout(t);
      const name = `grade ${grade}, ${skill}, all at ${all}: ${JSON.stringify(p.expr)}`;
      for (const x of t.things) {
        const q = at[x.id];
        assert.ok(q, name);
        assert.ok(q.x - q.w / 2 >= 0 && q.x + q.w / 2 <= TABLE.w + 0.5 && q.y - q.h / 2 >= 0 && q.y + q.h / 2 <= TABLE.h, name);
        assert.equal(spotAt(t, q.x, q.y)?.id, x.spot, name);
        assert.equal(thingAt(t, q.x, q.y), x.id, name);
      }
    }
  }
});

test('five tasks for each grade, and the first is what the child did well in the village', () => {
  for (const grade of GRADES) {
    const { ladder } = eraExam(graph, cfg.exam.era1, grade, cfg.rating);
    for (const it of ladder) {
      const exam = createExam({ ladder, settings: eraSettings(cfg.exam), rng: createRng(`f${grade}`), start: gradeBase(grade, cfg.rating), first: bestKnown(ladder, (id) => (id === it.skill ? 0.9 : id === ladder[0].skill ? 0.4 : null)) });
      const asked = [];
      while (!exam.done) {
        asked.push(exam.next().skill);
        exam.answer(false);
      }
      assert.equal(asked.length, 5, `grade ${grade}`);
      assert.equal(asked[0], it.skill);
      assert.ok(new Set(asked).size === 5, `grade ${grade}: ${asked}`);
    }
  }
  assert.equal(bestKnown([{ skill: 'a' }], () => null), null);
});
