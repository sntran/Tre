// Nồi bánh, the night by the pot (#220): the torch burns one notch in one hour, the child marks the hour that bà
// needs, a late mark makes the pot hiss, and the child can sleep.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runHeadless } from './story-run.js';
import { STEP, REAL_ASK } from '../src/core/story.js';
import { getEntity } from '../src/core/world/state.js';
import { createRng } from '../src/core/rng.js';
import { nightOf, fitOf, waterAt, smallOf, lcm, SMALL } from '../src/works/noi-banh/rules.js';
import { LINES, PLACES, PERSON, FISHER } from '../src/works/noi-banh/data.js';
import { tetLook, tetThing, torchStep } from '../src/world/tetthings.js';

const vi = JSON.parse(readFileSync(new URL('../i18n/vi.json', import.meta.url), 'utf8'));
const en = JSON.parse(readFileSync(new URL('../i18n/en.json', import.meta.url), 'utf8'));
const words = (v) => (typeof v === 'string' ? [v] : Object.values(v).flatMap(words));

async function open(grade, { seed = 7, flags = {}, tet = null } = {}) {
  let s;
  const heard = [];
  const profile = { name: 'An', lang: 'vi', seed, grade, flags: { 'intro.seen': true, 'prologue.started': true, ...flags }, ...(tet ? { tet } : {}) };
  assert.deepEqual(await runHeadless({ name: 'noi', profile, practice: 'noi-banh', steps: [] }, { onSession: (x) => { s = x; } }), []);
  let time = 0;
  const run = (sec) => { for (let i = 0; i < sec / STEP; i++) { s.step(); time += STEP; heard.push(...s.events()); } };
  const st = () => s.workState('noi-banh');
  const g = {
    s, heard, run, st, time: () => time,
    tap: (id) => { s.command({ type: 'tap', target: { work: id } }); run(0.2); },
    press: () => { s.command({ type: 'hands' }); run(0.5); },
    until: (ok, sec = 25) => { for (let t = 0; t < sec && !ok(); t += 0.2) run(0.2); assert.ok(ok(), `in ${sec} s: ${JSON.stringify(st())}`); },
    said: (key) => heard.filter((e) => e.type === 'open' && e.textKey === key).length,
  };
  run(1);
  return g;
}
// The cakes and the fire, up to the first need of bà.
function start(g) {
  for (let i = 0; i < 4; i++) g.press();
  g.until(() => g.st().part === 'fire');
  g.press();
  g.until(() => g.st().part === 'mark');
}
function mark(g, by = 0) {
  for (const k of g.st().need) g.tap(`n${k + by}`);
  g.press();
}
function finish(g) {
  g.until(() => g.st().part === 'take', 40);
  g.press();
  g.until(() => g.st().part === 'open');
  g.press();
  // The child tastes the first bite (#229).
  g.until(() => g.st().part === 'taste');
  g.press();
  g.until(() => g.heard.some((e) => e.type === 'practice'));
}

test('the hours of each grade fit the torch, and the first press is never the right notch', () => {
  for (let grade = 0; grade <= 5; grade++) for (let seed = 1; seed <= 40; seed++) {
    const night = nightOf(grade, createRng(seed));
    assert.ok(night.length >= 2 && night.length <= 3);
    for (const [i, r] of night.entries()) {
      const where = `grade ${grade}, seed ${seed}, round ${i + 1}`;
      assert.ok(r.need.every((k) => Number.isInteger(k) && k > r.from && k <= r.n), where);
      if (!r.cards) {
        assert.ok(r.all || r.need[0] > r.from + 1, `${where}: the notch next to the flame is not the right one`);
        // A late mark has its notch too (the last round of the ten hours has one more).
        assert.ok(r.all || r.n >= r.need[0], where);
        assert.ok(torchStep(r.n) >= 1, `${where}: a finger finds the notch`);
      }
      assert.equal(vi[r.ask.key] !== undefined && en[r.ask.key] !== undefined, true, r.ask.key);
    }
  }
  const [a, b, c] = nightOf(3, createRng(2));
  assert.ok(a.need[0] < 6 && b.need[0] >= 6 && c.need[0] === 10, 'an hour of the evening, an hour after midnight, and ten hours');
  for (const r of nightOf(4, createRng(1))) assert.equal(r.need[0], lcm(r.wood, r.water));
  assert.deepEqual(nightOf(5, createRng(1)).map((r) => r.need[0] / r.water), [4, nightOf(5, createRng(1))[1].need[0] / 1.5]);
  assert.equal(nightOf(5, createRng(1))[0].need[0], 10, 'two hours and a half, four times');
});

test('a mark is early, late, or right; the water goes to the red line at the need, and under it only when nobody comes', () => {
  const r = { need: [6], water: 3 };
  assert.deepEqual([2, 5, 6, 7].map((k) => fitOf(r, k, 2)), ['past', 'early', 'good', 'late']);
  assert.deepEqual([3, 4, 5, 6, 7].map((p) => waterAt(r, p, 3)), [4, 3, 2, 1, 0]);
  for (let seed = 0; seed < 20; seed++) {
    const last = ['owl', 'fisher'];
    const now = smallOf(2, last, createRng(seed));
    assert.ok(now.length === 2 && now.every((x) => SMALL.includes(x) && !last.includes(x)), 'none of the last night');
  }
});

test('each grade: right marks with fingers only, first tries, and less than three minutes for the night', async () => {
  for (let grade = 0; grade <= 5; grade++) {
    const g = await open(grade);
    start(g);
    for (let i = 0; i < nightOf(grade, createRng(1)).length; i++) {
      g.until(() => g.st().part === 'mark' && g.st().round === i, 40);
      mark(g);
    }
    finish(g);
    const skills = g.heard.filter((e) => e.type === 'skill');
    assert.ok(skills.length >= 2 && skills.every((e) => e.solved && e.first), `grade ${grade}: ${JSON.stringify(skills)}`);
    assert.ok(g.time() < 180, `grade ${grade}: ${g.time()} s`);
    assert.equal(g.said(LINES.rice), 1);
    assert.equal(g.said(LINES.iron), 0, 'the child did not do the smith');
    assert.equal(g.s.profile.tet['noi-banh'].small.length, 2);
    assert.equal(g.said(LINES.star), 1, 'each night bà shows the stars (#228)');
  }
});

test('a late mark: the pot hisses, bà adds water, no cake is lost, and she asks for the same time again (#227)', async () => {
  const g = await open(1);
  start(g);
  const need = g.st().need[0];
  mark(g, 1);
  g.until(() => g.st().water === 0);
  g.until(() => g.said(LINES.late.water) === 1);
  assert.ok(g.heard.some((e) => e.type === 'sound' && e.sound === 'sizzle'), 'the pot hisses');
  g.until(() => g.st().water === 4);
  assert.match(getEntity(g.s.state, 'noi-banh:pot')?.look ?? '', /tet:noi:4:4:2/, 'four cakes, high water, a high fire');
  assert.equal(g.said(LINES.good.water), 0);
  const late = g.st().minutes;
  g.until(() => g.st().part === 'mark');
  assert.deepEqual([g.st().round, g.st().need[0], g.st().pos, g.st().marks], [0, need, 0, []], 'the same time, from the same flame');
  mark(g);
  g.until(() => g.said(LINES.good.water) === 1);
  assert.ok(g.heard.some((e) => e.type === 'sound' && e.sound === 'pot-song'), 'the pot sings');
  assert.ok(g.st().minutes >= late, 'the hours of the world do not go back');
  g.until(() => g.st().round === 1 && g.st().part === 'mark');
});

test('with no mark, the button makes no check: it asks again, and after some presses the help comes (#227)', async () => {
  for (const grade of [0, 1, 2]) {
    const g = await open(grade);
    start(g);
    const ask = g.st().task.ask.key;
    const [pos, n] = [g.st().pos, g.said(ask)];
    g.press();
    if (grade) g.press(); // in K the second press brings the help (#232)
    assert.deepEqual([g.st().part, g.st().pos, g.st().marks, g.heard.filter((e) => e.type === 'skill').length], ['mark', pos, [], 0], `grade ${grade}`);
    assert.equal(g.said(ask), n + (grade ? 2 : 1));
    assert.ok(!g.st().helped);
    g.press();
    g.run(1);
    assert.ok(g.st().helped, `grade ${grade}: the help`);
  }
});

test('an early mark: the same need again from there, and after two misses the help shows the notch', async () => {
  const g = await open(1);
  start(g);
  const need = g.st().need[0];
  let n = 0;
  for (; n < 2 && g.st().pos + 1 < need; n++) {
    g.tap(`n${g.st().pos + 1}`);
    g.press();
    g.until(() => g.st().part === 'mark');
  }
  assert.deepEqual([g.st().round, g.st().need[0]], [0, need]);
  assert.ok(n > 0);
  if (n > 1) assert.equal(g.st().helped && g.said(LINES.help.notch), 1, 'the help');
  mark(g);
  g.until(() => g.st().round === 1 && g.st().part === 'mark', 30);
  const skills = g.heard.filter((e) => e.type === 'skill');
  assert.ok(skills.at(-1).solved && !skills.at(-1).first);
});

test('the child lies down beside the pot: bà keeps the fire, the morning comes, and the smith is in the last line', async () => {
  const g = await open(3, { flags: { 'trial.smith.done': true } });
  start(g);
  mark(g);
  g.until(() => g.st().round === 1 && g.st().part === 'mark', 30);
  g.tap('bed');
  g.press();
  const hero = () => getEntity(g.s.state, 'hero');
  g.run(0.5);
  assert.ok(hero().lie && hero().asleep, 'the child sleeps');
  assert.equal(g.said(LINES.sleeps), 1);
  finish(g);
  assert.ok(!hero().lie && !hero().asleep);
  assert.equal(g.said(LINES.iron), 1);
});

test('the sky: no moon in the last night of the year (#228), the stars turn with the torch, only fire and faces have light, and the clock comes back after the night', async () => {
  const g = await open(3);
  start(g);
  const before = g.s.workSky().turn;
  mark(g);
  g.until(() => g.st().round === 1 && g.st().part === 'mark', 30);
  assert.ok(g.s.workSky().turn > before && g.s.workSky().on > 0.5);
  assert.ok(!('moon' in g.s.workSky()));
  assert.ok(g.s.workLights().length >= 4);
  // The faces of the child and of bà are not behind the pot: they sit left and right of it.
  const half = 2.9 * Math.SQRT2;
  assert.ok(PLACES.child[0] < -half && PLACES.host[0] > half);
  assert.ok(getEntity(g.s.state, PERSON).sits);
});

test('the fisher brings wood and sits down with them', async () => {
  // Look for a night with the fisher.
  for (let seed = 1; seed < 12; seed++) {
    const g = await open(1, { seed, tet: { 'noi-banh': { small: ['owl', 'mother'], sets: 1 } } });
    start(g);
    mark(g);
    g.until(() => g.st().small.length === 1);
    if (g.st().small[0] !== 'fisher') continue;
    g.until(() => g.said(LINES.small.fisher[0]) === 1);
    g.run(0.5);
    assert.ok(getEntity(g.s.state, FISHER).sits);
    return;
  }
  assert.fail('no night with the fisher');
});

test('the lines: warm and short, both languages, no digit, no operation', () => {
  for (const key of words(LINES)) {
    // A real question of bà has the act of the child as its answer (#230, answer 165), in both languages.
    for (const t of [vi, en]) assert.ok(t[key] && !(REAL_ASK.test(key) ? /\d/ : /\d|[?]/).test(t[key]), key);
    assert.equal(vi[key].includes('?'), en[key].includes('?'), key);
    for (const sentence of vi[key].split(/[.!:?]/)) assert.ok(sentence.trim().split(/\s+/).length <= 14, vi[key]);
  }
  for (const look of ['duoc:12:3', 'dau', 'dau-tranh', 'chieu', 'canh:0', 'canh:3', 'cui', 'gao', 'hoi:2', 'banh-mo:4', 'noi:4:1:2']) assert.ok(tetThing(tetLook(`tet:${look}`))?.parts.length, look);
});
