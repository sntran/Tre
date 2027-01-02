// The first red fruit, the sign of the child, the storm, and the sail (issue 247).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { maiAfter, GRADES } from './mai-child.js';
import { KNOCK, FRUITS, fruitsOf, isRipe } from '../src/stories/mai-an-tiem/knock.js';
import { SIGN_WORK, pointOf, placeOf } from '../src/stories/mai-an-tiem/sign.js';
import { STORM } from '../src/stories/mai-an-tiem/storm.js';
import { MORNING, MORNINGS, morningOf, goneOf } from '../src/stories/mai-an-tiem/after.js';
import { SAIL } from '../src/stories/mai-an-tiem/sail.js';
import { ISLAND } from '../src/stories/mai-an-tiem/places.js';
import { SIGN, SIGN_LENGTH, emptySign, isBlank, isSign, runsOf, scratch, scratchLine, signOf, starSign } from '../src/core/sign.js';
import { validate } from '../src/core/save.js';
import { MELON_THINGS } from '../src/world/melonthings.js';

const WAY = { knock: ['bees', 'npc:an-tiem', KNOCK, 9], sign: ['knock', 'npc:an-tiem', SIGN_WORK, 10], storm: ['sign', 'npc:an-tiem', STORM, 16.5], morning: ['storm', 'npc:so', MORNING, 7], sail: ['morning', 'npc:so', SAIL, 9] };
function open(step, grade = 1, sign = null) {
  const [last, who, id, hour] = WAY[step];
  const g = maiAfter(last, { grade, at: [ISLAND, 60, 56], hour });
  if (sign) g.profile.mai = { sign };
  g.meet(who, () => g.s.workState(id));
  g.run(0.5);
  return g;
}
const all = (g, work, start) => g.s.state.entities.filter((e) => e.id.startsWith(`${work}:${start}`));
const upTo = (g, id, key) => { for (let t = 0; t < 30 && g.s.workState(id)?.key !== key; t += 0.25) g.run(0.25); assert.equal(g.s.workState(id)?.key, key); };
const touch = (g, work) => { g.s.command({ type: 'tap', target: { work } }); g.run(0.3); };

// ---------------------------------------------------------------- The fruits
test('in K one sign is enough, in grade 1 two, and above it a fruit can have two signs and is not ripe', () => {
  const [k, one, more] = FRUITS;
  for (let s = 0; s < 3; s++) assert.ok(k.every((f) => Boolean(f[s]) === isRipe(f)), 'in K each sign alone tells it');
  for (const s of [0, 1]) assert.ok(one.some((f) => f[s] && !isRipe(f)), 'one sign is not enough');
  assert.ok(one.every((f) => Boolean(f[0] && f[1]) === isRipe(f)), 'two are');
  for (const [a, b] of [[0, 1], [0, 2], [1, 2]]) assert.ok(more.some((f) => f[a] && f[b] && !isRipe(f)), 'two signs are not enough');
  for (const grade of GRADES) assert.ok(fruitsOf(grade).some(isRipe));
});

test('a touch knocks, as often as the child wants, and never opens a fruit', () => {
  const g = open('knock', 2);
  upTo(g, KNOCK, 'ripe');
  const was = g.said('mai.knock.deep');
  for (let i = 0; i < 8; i++) touch(g, 'fruit0');
  assert.equal(g.said('mai.knock.deep') - was, 8);
  assert.equal(g.s.workState(KNOCK).tries, 0);
  assert.equal(g.s.workState(KNOCK).turned[0], true, 'the second knock turned it: one sees its belly');
  // What one hears and sees is true for each fruit.
  fruitsOf(2).forEach(([deep, belly, curl], i) => {
    const [d, l] = [g.said('mai.knock.deep'), g.said('mai.knock.light')];
    touch(g, `fruit${i}`);
    touch(g, `fruit${i}`);
    assert.deepEqual([g.said('mai.knock.deep') - d, g.said('mai.knock.light') - l], deep ? [2, 0] : [0, 2]);
    assert.equal(g.thing(`${KNOCK}:fruit${i}`).look, `tet:qua-dua:${1 + belly}:${curl}`);
  });
});

test('a fruit that is not ripe is pale, Nghé eats it, and the play goes on', () => {
  const g = open('knock', 3);
  upTo(g, KNOCK, 'ripe');
  const f = g.thing(`${KNOCK}:fruit0`).position;
  const b = g.thing(`${KNOCK}:board`).position;
  g.s.command({ type: 'tap', target: { work: 'fruit0', at: { x: f.x, z: f.z }, drop: { x: b.x, z: b.z } } });
  g.run(1.2);
  assert.equal(g.thing(`${KNOCK}:halfA`).look, 'tet:nua-dua:0');
  assert.equal(MELON_THINGS['nua-dua'](0).parts.find((p) => p.name === 'flesh').color, 'diep', 'pale inside');
  g.run(6);
  assert.equal(g.said('mai.knock.not.yet'), 1);
  assert.equal(all(g, KNOCK, 'half').length, 0);
  assert.equal(all(g, KNOCK, 'fruit').length, 4);
  assert.equal(g.s.workState(KNOCK).key, 'ripe');
});

test('the first cut: the knife goes slowly with the finger, it is red, and for two seconds nobody says a word', () => {
  const g = open('knock', 1);
  g.work(KNOCK, () => g.s.workState(KNOCK)?.key === 'cut', { sec: 40 });
  const big = { ...g.thing(`${KNOCK}:big`).position };
  for (let i = 0; i <= 10; i++) { g.s.workPull('knife', { x: big.x - 2.9 + i * 0.58, z: big.z }); g.run(0.01); }
  assert.ok(g.s.workState(KNOCK).cut < 6, 'a quick finger does not make a quick cut');
  g.s.workPull('knife', null);
  let t = 0;
  while (g.s.workState(KNOCK).key === 'cut' && t < 8) { g.run(0.1); t += 0.1; if (t > 3) { g.s.command({ type: 'hands' }); } }
  assert.equal(g.s.workState(KNOCK).key, 'red');
  assert.equal(g.thing(`${KNOCK}:half`).look, 'tet:dua-do');
  assert.equal(MELON_THINGS['dua-do']().parts.find((p) => p.name === 'flesh').color, 'vermilion');
  const n = g.heard.length;
  assert.equal(g.s.workSounds().hush, true, 'and no music');
  g.run(1.8);
  assert.deepEqual(g.heard.slice(n).filter((e) => e.type === 'open').map((e) => e.textKey), [], 'not a word');
  g.run(0.4);
  assert.equal(g.said('mai.knock.red'), 1);
});

test('a finger that stops just before the end has opened the fruit too', () => {
  const g = open('knock', 1);
  g.work(KNOCK, () => g.s.workState(KNOCK)?.key === 'cut', { sec: 40 });
  const { x, z } = g.thing(`${KNOCK}:big`).position;
  g.s.command({ type: 'tap', target: { work: 'knife', at: { x: x - 2.8, z }, drop: { x: x + 2.8, z } } });
  g.run(3);
  assert.equal(g.s.workState(KNOCK).key, 'red');
});

test('all taste it: five pieces, one for each, and the juice runs down', () => {
  const g = open('knock', 0);
  let most = 0;
  g.work(KNOCK, () => { most = Math.max(most, all(g, KNOCK, 'drop').length); return g.is('knock'); }, { sec: 90 });
  assert.ok(most >= 3, 'drops on the mat');
  for (const key of ['sweet', 'drips', 'end']) assert.equal(g.said(`mai.knock.${key}`), 1);
  assert.ok('mai:dua-do' in g.profile.notebook.seen);
});

// ---------------------------------------------------------------- The sign
test('a sign is a picture of lines: one line, a full one, and the star', () => {
  const a = scratch(emptySign(), 10, 5);
  assert.deepEqual(runsOf(a), [[5, 10, 12], [6, 10, 12]]);
  assert.equal(scratch(a, 10, 5), a);
  assert.equal(scratch(a, -5, 99), a, 'beside the fruit there is nothing');
  const line = scratchLine(emptySign(), [2, 2], [40, 18]);
  for (let y = 2; y < 19; y++) assert.ok(runsOf(line).some(([r]) => r === y), 'the line has no gap');
  let full = emptySign();
  for (let y = 0; y < SIGN.h; y++) full = scratchLine(full, [0, y], [SIGN.w, y]);
  assert.equal(full, 'f'.repeat(SIGN_LENGTH));
  assert.equal(MELON_THINGS['dua-ve'](full).parts.filter((p) => /^sign/.test(p.name)).length, SIGN.h, 'one bar for each row');
  for (const s of [a, line, full, starSign()]) assert.ok(isSign(s) && !isBlank(s));
  assert.ok(isBlank(emptySign()) && !isSign('12') && !isSign(null));
  for (const p of [[0, 0], [13, 7], [47, 20]]) { const q = pointOf(placeOf(p)); assert.ok(Math.hypot(q[0] - p[0], q[1] - p[1]) < 1e-9); }
});

test('the scratch lies where the finger went on the skin, and the save keeps it', async () => {
  const g = open('sign', 1);
  upTo(g, SIGN_WORK, 'draw');
  const c = g.thing(`${SIGN_WORK}:fruit`).position;
  const H = Math.SQRT1_2;
  const world = (p) => { const [u, v] = placeOf(p); return { x: c.x + (u + v - 1.6) * H, z: c.z + (v - 1.6 - u) * H }; };
  const way = [[5, 4], [20, 4], [20, 16], [30, 10]];
  for (let i = 1; i < way.length; i++) for (let k = 0; k <= 6; k++) g.s.workPull('fruit', world([0, 1].map((j) => way[i - 1][j] + ((way[i][j] - way[i - 1][j]) * k) / 6)));
  g.s.command({ type: 'tap', target: { work: 'fruit', at: world(way[0]), drop: world(way.at(-1)) } });
  g.run(0.2);
  const { sign } = g.s.workState(SIGN_WORK);
  const at = (x, y) => runsOf(sign).some(([r, a, b]) => r === y && x >= a && x < b);
  for (const [x, y] of [[6, 4], [14, 4], [20, 10], [20, 16], [29, 10]]) assert.ok(at(x, y), `a mark at ${x}, ${y}`);
  for (const [x, y] of [[10, 14], [2, 2], [36, 6]]) assert.ok(!at(x, y), 'and none where the finger was not: the pull to the end draws nothing twice');
  // The rows that one sees are the rows of the sign.
  for (const e of all(g, SIGN_WORK, 'row')) assert.ok(sign.includes(e.look.split(':')[2]));
  assert.equal(all(g, SIGN_WORK, 'row').length, new Set(runsOf(sign).map(([y]) => y)).size);
  g.s.command({ type: 'hands' });
  g.run(1);
  assert.equal(signOf(g.profile), sign);
  assert.equal(g.profile.mai.star, false);
  validate(g.profile);
  assert.throws(() => validate({ ...g.profile, mai: { sign: 'x' } }));
});

test('another fruit gives a clean skin, and nobody says a word about the sign before', () => {
  const g = open('sign', 0);
  upTo(g, SIGN_WORK, 'draw');
  g.work(SIGN_WORK, () => !isBlank(g.s.workState(SIGN_WORK)?.sign), { sec: 10 });
  touch(g, 'other');
  assert.ok(isBlank(g.s.workState(SIGN_WORK).sign));
  assert.equal(all(g, SIGN_WORK, 'row').length, 0);
  assert.equal(g.s.workState(SIGN_WORK).key, 'draw');
});

test('with no sign An Tiêm says that he makes a star, and only then he makes it', () => {
  const g = open('sign', 0);
  upTo(g, SIGN_WORK, 'draw');
  g.run(1);
  g.s.command({ type: 'hands' });
  g.run(0.5);
  assert.equal(g.said('mai.sign.offer'), 1);
  assert.ok(isBlank(g.s.workState(SIGN_WORK).sign), 'not yet');
  g.run(1.5);
  g.s.command({ type: 'hands' });
  g.run(2.5);
  assert.equal(g.profile.mai.sign, starSign());
  assert.equal(g.profile.mai.star, true);
});

// ---------------------------------------------------------------- The storm and the morning
for (const grade of [0, 3, 5]) {
  test(`grade ${grade || 'K'}: each of the five plays goes to its end with the big button only`, () => {
    for (const step of Object.keys(WAY)) { const g = open(step, grade, starSign()); g.button(WAY[step][2], () => g.is(step), { sec: 120 }); }
  });
}
for (const grade of GRADES) {
  test(`grade ${grade || 'K'}: with the finger the storm passes, and each empty root has water and a leaf`, () => {
    const s = open('storm', grade, starSign());
    s.work(STORM, () => s.is('storm'), { sec: 90 });
    const g = open('morning', grade, starSign());
    const r = morningOf(grade);
    let seen = 0;
    g.work(MORNING, () => { const e = all(g, MORNING, 'at'); if (e.length && g.said('mai.after.leaf')) { seen = e.filter((x) => /goc-trong:2/.test(x.look)).length; assert.equal(e.filter((x) => /dua-nho/.test(x.look)).length, r.stay.reduce((a, b) => a + b, 0)); } return g.is('morning'); }, { sec: 90 });
    assert.equal(seen, goneOf(r));
  });
}

test('the storm takes the same in each play, never all, and never the same word for a fault', () => {
  for (const r of MORNINGS) assert.ok(goneOf(r) > 0 && goneOf(r) < r.rows * r.wide);
  assert.deepEqual(MORNINGS.map(goneOf), [3, 8, 12, 17, 34, 36]);
});

test('too few shells leave dry roots, and the child takes some more', () => {
  const g = open('morning', 2);
  upTo(g, MORNING, 'take');
  // The touch brings five at once, and a press brings five more (before, the first touch only chose the heap).
  touch(g, 'ten');
  assert.equal(g.s.workState(MORNING).took, 5);
  g.s.command({ type: 'hands' });
  g.run(0.5);
  assert.equal(g.s.workState(MORNING).took, 10);
  touch(g, 'board');
  g.s.command({ type: 'hands' });
  g.run(6);
  assert.equal(g.said('mai.after.short'), 1);
  assert.equal(all(g, MORNING, 'at').filter((e) => /goc-trong:1/.test(e.look)).length, 10);
  assert.equal(all(g, MORNING, 'at').filter((e) => /goc-trong:0/.test(e.look)).length, 2);
  g.work(MORNING, () => g.is('morning'), { sec: 60 });
});

test('the door waits for a slow child, and it never falls', () => {
  const g = open('storm', 0, starSign());
  g.work(STORM, () => g.s.workState(STORM)?.key === 'door', { sec: 60 });
  g.run(25);
  const { gap, gust } = g.s.workState(STORM);
  assert.ok(gap > 0 && gap <= 14 && gust === 1, 'open by a hand, and nothing more');
  const e = g.thing(`${STORM}:door`).position;
  g.s.workPull('door', { x: e.x, z: e.z });
  g.run(2);
  assert.equal(g.s.workState(STORM).gap, 0, 'the finger that lies on the door closes it');
});

// ---------------------------------------------------------------- The sail
test('the fruit that comes back has the sign of this child: a line, a full one, or the star', () => {
  const line = scratchLine(emptySign(), [3, 3], [40, 15]);
  for (const sign of [line, 'f'.repeat(SIGN_LENGTH), starSign()]) {
    const g = open('sail', 1, sign);
    g.work(SAIL, () => g.s.workState(SAIL)?.key === 'mine', { sec: 40 });
    assert.equal(g.thing(`${SAIL}:big`).look, `tet:dua-ve:${sign}`);
    // The sign looks at the child, and nobody stands before it.
    const big = g.thing(`${SAIL}:big`).position;
    const v = (p) => (p.x - big.x + p.z - big.z) * Math.SQRT1_2;
    for (const who of ['hero', 'npc:so']) assert.ok(v(g.thing(who).position) > 9, `${who} stands far enough below`);
    g.work(SAIL, () => g.is('sail'), { sec: 30 });
  }
});
