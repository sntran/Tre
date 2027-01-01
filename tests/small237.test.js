// The small things of issue 237 and the answers to questions 212 to 245.
import test from 'node:test';
import assert from 'node:assert/strict';
import { runHeadless } from './story-run.js';
import { STEP } from '../src/core/story.js';
import { planDay, openJobs } from '../src/core/daywork.js';
import { tetLook, tetThing } from '../src/world/tetthings.js';
import { underVoice } from '../src/core/soundplaces.js';
import { load } from './helpers.js';

const vi = load('i18n/vi.json');
const defs = load('data/world/daywork.json');

async function practice(work, grade) {
  let s;
  await runHeadless({ name: work, profile: { name: 'An', lang: 'vi', seed: 7, grade, flags: { 'intro.seen': true, 'prologue.started': true } }, practice: work, steps: [] }, { onSession: (x) => { s = x; } });
  const heard = [];
  s.listen((e) => heard.push(e));
  const run = (sec) => { for (let i = 0; i < sec / STEP; i++) { s.step(); s.events(); } };
  return { s, heard, run, st: () => s.workState(work) };
}

test('a promise of the goal bar holds for three evenings, then it gives way; a child who was away has the works that are due first, and after one week no promise', () => {
  for (let seed = 1; seed < 25; seed++) {
    let days = planDay(defs, { seed, day: 1, grade: 1, calling: 'smith' });
    const first = openJobs(days)[0];
    if (defs.jobs[first].where !== 'village') continue;
    // The child never does it: it is the first job on the two mornings after, and then another job comes.
    const firsts = [first];
    for (let day = 2; day <= 4; day++) { days = planDay(defs, { seed, day, grade: 1, calling: 'smith', days }); firsts.push(days.jobs[0]); }
    assert.deepEqual(firsts.slice(0, 3), [first, first, first], `seed ${seed}`);
    assert.ok(!days.jobs.includes(first), `seed ${seed}: ${days.jobs}`);
    // Another job gets three evenings of its own.
    const next = planDay(defs, { seed, day: 5, grade: 1, calling: 'smith', days });
    assert.equal(next.jobs[0], days.jobs[0]);
    // Away.
    const one = planDay(defs, { seed, day: 1, grade: 1, calling: 'smith' });
    const due = Object.keys(defs.jobs).find((id) => defs.jobs[id].where === 'village' && !one.jobs.includes(id));
    const back = planDay(defs, { seed, day: 2, grade: 1, calling: null, days: one, due: (id) => id === due, back: true });
    assert.equal(back.jobs[0], due, 'the work that is due is first');
    assert.ok(back.jobs.includes(first), 'and then the promise');
    const late = planDay(defs, { seed, day: 2, grade: 1, calling: null, days: one, due: (id) => id === due, back: true, late: true });
    assert.ok(!late.promise);
  }
});

test('the torch: the notches that burned stay in the picture, pale, and the person says which notch the child marked', async () => {
  const parts = tetThing(tetLook('tet:duoc:9:6')).parts;
  const old = parts.filter((p) => p.color === 'ash');
  assert.equal(old.length, 7);
  for (const p of old) assert.ok(p.size[1] >= 0.5, JSON.stringify(p));
  for (const grade of [2, 3]) {
    const g = await practice('noi-banh', grade);
    for (let t = 0; t < 30 && g.st()?.part !== 'mark'; t += 0.5) { g.s.command({ type: 'hands' }); g.run(0.5); }
    g.run(1);
    const from = g.heard.length;
    const pos = Math.floor(g.st().pos ?? 0);
    const spot = g.s.workTargets().find((x) => /^notch|^k\d|^n\d/.test(x.id) && Number(x.id.replace(/\D/g, '')) === pos + 1);
    assert.ok(spot, JSON.stringify(g.s.workTargets().map((x) => x.id)));
    g.s.command({ type: 'tap', target: { work: spot.id } });
    g.run(0.5);
    g.s.command({ type: 'hands' });
    g.run(4);
    const line = g.heard.slice(from).find((e) => e.textKey === 'tet.noi.marked');
    assert.ok(line, `grade ${grade}: ${g.heard.slice(from).map((e) => e.textKey).filter(Boolean)}`);
    assert.equal(line.params.n.key, 'num.1');
  }
});

test('the drum is soft while somebody speaks, and every other sound stays as it is', () => {
  assert.deepEqual(underVoice('bronze', false), 'bronze');
  assert.ok(underVoice('bronze', true).volume < 0.4);
  assert.equal(underVoice('win', true), 'win');
});

test('kindergarten: the child chooses each grain of the sacks; the button alone puts no second grain', async () => {
  const g = await practice('chon-gao', 0);
  for (let t = 0; t < 30 && g.st()?.part !== 'sort' && g.st()?.key !== 'sort'; t += 0.5) { g.s.command({ type: 'hands' }); g.run(0.5); }
  const grains = () => g.s.workTargets().filter((x) => /^h\d/.test(x.id)).length;
  g.run(2);
  const all = grains();
  assert.equal(all, 10);
  g.s.command({ type: 'tap', target: { work: g.s.workTargets().find((x) => /^h\d/.test(x.id)).id } });
  g.run(0.5);
  for (let i = 0; i < 8; i++) { g.s.command({ type: 'hands' }); g.run(0.7); }
  assert.ok(grains() >= all - 1, `${all} → ${grains()}`);
});

test('the child says "em" to Lang Liêu, and never "cháu"', () => {
  const box = [];
  const walk = (x, speaker = null) => {
    if (!x || typeof x !== 'object') return;
    const who = x.speaker ?? speaker;
    if (Array.isArray(x.choices) && /^lang-lieu/.test(who ?? '')) for (const c of x.choices) box.push(c.textKey);
    for (const v of Object.values(x)) walk(v, who);
  };
  walk(load('data/dialogue/village.json'));
  for (const id of ['lang-lieu']) try { walk(load(`data/dialogue/${id}.json`)); } catch { /* one file for all */ }
  const own = Object.keys(vi).filter((k) => /^dlg\.lang\.hill\.(go|later)$/.test(k));
  assert.equal(own.length, 2);
  for (const k of [...box, ...own]) assert.doesNotMatch(vi[k], /cháu/i, k);
});

test('the dish of the brother from the sea is a fish: long, thin, with a tail like a fork and a fin', () => {
  const { parts } = tetThing(tetLook('tet:tiec:1'));
  const fish = parts.filter((p) => ['sea', 'indigoPale'].includes(p.color));
  const reach = (k) => Math.max(...fish.map((p) => p.at[k] + p.size[k] / 2)) - Math.min(...fish.map((p) => p.at[k] - p.size[k] / 2));
  assert.ok(reach(0) > 2.5 && reach(0) > 3.5 * reach(2), `${reach(0)} long, ${reach(2)} wide`);
  assert.ok(!parts.some((p) => p.color === 'vermilionPale'), 'nothing of it is pink');
});
