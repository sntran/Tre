// The bridge tells the truth (#210): the child who follows the red circle and the big button ends the bridge at
// each grade, no circle marks a plank that failed, gold and the count come only for a row that fits, the bridge
// waits while the fisher has an open work, and each length of plank has its own wood.
import test from 'node:test';
import assert from 'node:assert/strict';
import { runHeadless } from './story-run.js';
import { playSigns, WORKS } from '../tools/robot/signs.mjs';
import { getEntity, query } from '../src/core/world/state.js';
import { figureOf, thingLook } from '../src/world/figures.js';

for (const grade of [0, 1, 2, 3, 4, 5]) {
  test(`grade ${grade || 'K'}: a child who only follows the red circle and the big button mends the bridge`, async () => {
    for (const seed of [7, 11]) {
      const r = await playSigns('bridge', grade, { seed, minutes: 5 });
      assert.deepEqual(r.findings, [], `seed ${seed}`);
      assert.ok(r.done && r.presses <= 25, `${r.presses} presses`);
      // Gold and numbers only after the row fits.
      const solid = r.heard.findIndex((e) => e.type === 'solid');
      const long = r.heard.findIndex((e) => e.type === 'long');
      if (long >= 0) assert.ok(!r.heard.slice(long, solid).some((e) => e.type === 'open' && e.textKey === 'num.12'), 'no count to twelve for a plank that is too long');
      // At K and grade 1 no row has a dead end: no plank must come back.
      if (grade <= 1) assert.ok(!r.heard.some((e) => e.type === 'stuck'), 'no dead end at K and grade 1');
    }
  });
}

for (const grade of [0, 2, 4]) {
  test(`grade ${grade || 'K'}: the child can come from each side of the gap and of the planks`, async () => {
    // From the far side of the planks, each press put the plank on the ground and took it again; on the west side of
    // the gap, the button was empty after the talk of the fisher.
    const { at } = WORKS.bridge;
    try {
      for (const [x, y] of [[48.4, 58.5], [49, 60], [50, 61], [51, 63], [46.5, 62], [44.5, 63], [45, 60]]) {
        WORKS.bridge.at = ['phu-dong', x, y];
        const r = await playSigns('bridge', grade, { seed: 7, minutes: 4 });
        assert.deepEqual(r.findings, [], `from ${x}, ${y}`);
        assert.ok(r.done && r.presses <= 25, `from ${x}, ${y}: ${r.presses} presses`);
      }
    } finally {
      WORKS.bridge.at = at;
    }
  });
}

test('a plank that is too long shows its red part at once, and no unit turns gold', async () => {
  let s = null;
  let gold = 0;
  const lines = [];
  const plank = (size, event = 'put') => [{ press: { plank: size } }, { until: { event: 'pick', timeout: 20 } }, { press: { screenOf: 'bridge-gap' } }, { until: { event, timeout: 20 } }];
  const failures = await runHeadless({
    name: 'bridge-red', profile: { name: 'An', grade: 2, lang: 'vi', seed: 7, flags: { 'intro.seen': true, 'trial.fisher.done': true } }, clock: 540, at: ['phu-dong', 46, 61],
    steps: [
      { until: { event: 'open', with: { screen: 'dialogue' }, timeout: 5 } }, { read: true }, { wait: 1 },
      ...plank(5), { wait: 1.5 }, ...plank(4), { wait: 1.5 }, ...plank(4, 'long'), { wait: 0.3 },
    ],
  }, {
    onSession: (x) => {
      s = x;
      x.listen((e) => { if (e.type === 'open') lines.push([e.textKey, e.params?.n?.key]); });
    },
  });
  assert.deepEqual(failures, []);
  assert.deepEqual(lines.at(-1), ['world.bridge.long', 'num.3'], 'the voice says how long the empty part is');
  const over = getEntity(s.state, 'why:bridge-gap:over');
  assert.ok(figureOf(thingLook(over.look)).parts.every((p) => p.color === 'vermilion'), 'the part that is too long is red');
  for (let i = 0; i < 30 * 15; i++) {
    s.step();
    s.events();
    gold = Math.max(gold, query(s.state, 'position').filter((q) => q.look === 'unit-glow').length);
  }
  assert.equal(gold, 0, 'no unit of a row that does not fit is gold');
});

test('the bridge waits while the fisher has an open work, also on the days after the story', async () => {
  let s = null;
  const lines = [];
  let from = null;
  const profile = { name: 'An', grade: 1, lang: 'vi', seed: 7, flags: { 'intro.seen': true, 'prologue.started': true } };
  await runHeadless({ name: 'fisher-open', profile, clock: 540, at: ['phu-dong', 27, 64.5], steps: [{ press: { entity: 'npc:fisher' } }, { until: { event: 'open', with: { screen: 'dialogue' }, timeout: 20 } }, { read: true }, { wait: 1 }] }, {
    onSession: (x) => {
      s = x;
      from = { ...getEntity(x.state, 'hero').position };
      x.listen((e) => { if (e.type === 'open') lines.push(e.textKey); });
    },
  });
  // As on a day after the story: the fisher has new work, and the first work is done.
  s.profile.flags['trial.fisher.done'] = true;
  const work = query(s.state, 'zone').find((z) => z.id === 'zone:trial-fisher');
  assert.ok(work && !work.zone.done, 'the work of the fisher is open');
  // The child walks to the pale planks in the middle of the work.
  const hero = getEntity(s.state, 'hero');
  Object.assign(hero.position, { x: from.x + (46 - 27) * 2, z: from.z + (61 - 64.5) * 2 });
  delete hero.route;
  for (let i = 0; i < 30 * 12; i++) {
    if (s.screen) s.command({ type: 'next' });
    s.step();
    s.events();
  }
  assert.ok(query(s.state, 'guess').length, 'the pale planks lie there');
  assert.ok(!lines.some((k) => /bridge/.test(k)), `no line of the bridge: ${lines.join(', ')}`);
  assert.notEqual(getEntity(s.state, s.action()?.target)?.item?.kind, 'plank', 'the big button has no plank');
});

test('each length of plank has its own wood and one band for each unit, and the empty part of the gap has the same bands', () => {
  const wood = new Map();
  for (const n of [1, 2, 3, 4, 5]) {
    const bands = figureOf({ kind: 'plank', n }).parts.filter((p) => /^unit\d/.test(p.name));
    assert.equal(bands.length, n, `a plank of ${n} has ${n} bands`);
    wood.set(n, bands[0].color);
  }
  assert.equal(new Set(wood.values()).size, 5, [...wood.values()].join(', '));
  assert.equal(figureOf({ kind: 'ruler', n: 12 }).parts.filter((p) => /^band/.test(p.name)).length, 12);
});

test('a child who presses the check again and again crosses the new row: each press goes on, and none goes back to the bank', async () => {
  let s = null;
  const heard = [];
  const plank = (size) => [{ press: { plank: size } }, { until: { event: 'pick', timeout: 20 } }, { press: { screenOf: 'bridge-gap' } }, { until: { event: 'put', timeout: 20 } }, { wait: 1.5 }];
  const failures = await runHeadless({
    name: 'bridge-presses', profile: { name: 'An', grade: 2, lang: 'vi', seed: 7, flags: { 'intro.seen': true, 'trial.fisher.done': true } }, clock: 540, at: ['phu-dong', 46, 61],
    steps: [{ until: { event: 'open', with: { screen: 'dialogue' }, timeout: 5 } }, { read: true }, { wait: 1 }, ...plank(5), ...plank(4), ...plank(3)],
  }, { onSession: (x) => { s = x; x.listen((e) => heard.push(e)); } });
  assert.deepEqual(failures, []);
  // "Enough" is the choice of the child (#215): a tap on the planks, and then the presses.
  s.command({ type: 'tap', target: { thing: getEntity(s.state, 'zone:bridge-gap').zone.items[0] } });
  let last = -Infinity;
  for (let k = 0; k < 24 && !heard.some((e) => e.type === 'solid'); k++) {
    const a = s.action();
    if (a?.act === 'cross') s.command({ type: 'hands', id: a.id });
    for (let i = 0; i < 15; i++) { s.step(); s.events(); }
    const { z } = getEntity(s.state, 'hero').position;
    if (last > getEntity(s.state, 'zone:bridge-gap').zone.from + 0.5) assert.ok(z >= last - 0.3, `the hero went back from ${last} to ${z}`);
    last = z;
  }
  assert.ok(heard.some((e) => e.type === 'solid'), 'solid after 12 s of presses');
});

test('at night the child mends the bridge too, and a press of the sleep during the last count ends the count', async () => {
  const r = await playSigns('bridge', 2, { clock: 1290 });
  assert.ok(r.done, 'the bridge at night');
  const s = r.session;
  const run = (sec, until = () => false) => { for (let i = 0; i < sec * 30 && !until(); i += 1) { s.step(); s.events(); } };
  const from = r.heard.length;
  run(8, () => r.heard.some((e) => e.type === 'open' && e.textKey === 'num.3') && s.action()?.act === 'sleep');
  assert.equal(s.action()?.act, 'sleep');
  s.command({ type: 'hands', id: s.action().id });
  run(20);
  const heard = r.heard.slice(from);
  const slept = heard.findIndex((e) => e.type === 'sleep');
  assert.ok(slept >= 0, 'the child sleeps');
  assert.deepEqual(heard.slice(slept).filter((e) => /^num\./.test(e.textKey ?? '')).map((e) => e.textKey), [], 'no number in the morning');
});

test('a child who lays planks with no guess: the view goes from the place of the pale rows back to the pile and the gap (#215)', async () => {
  let s = null;
  const views = [];
  assert.deepEqual(await runHeadless({ name: 'rows', profile: { name: 'An', grade: 2, lang: 'vi', seed: 7, flags: { 'intro.seen': true, 'prologue.started': true, ...WORKS.bridge.flags } }, clock: 540, at: ['phu-dong', 46, 61], steps: [] }, { onSession: (x) => { s = x; x.listen((e) => { if (e.type === 'workView' && e.key === 'bridge') views.push(e); }); } }), []);
  const run = (sec, until = () => false) => { for (let i = 0; i < sec * 20 && !until(); i += 1) { if (['say', 'dialogue'].includes(s.screen)) s.command({ type: 'next' }); s.step(); s.events(); } };
  run(20, () => views.some((e) => e.rows));
  assert.ok(views.some((e) => e.rows), 'the talk shows the rows');
  run(3);
  // The planks on the gap, with the big button only: no row was chosen.
  for (let i = 0; i < 12 && views.at(-1).rows; i += 1) { if (s.action()) s.command({ type: 'hands' }); run(2.5); }
  const { rows, points } = views.at(-1);
  assert.ok(!rows, 'the view of the rows ends');
  // The pile and the two ends of the gap: few cells from one side to the other.
  assert.equal(points.length, 3);
  assert.ok(Math.max(...points.map((p) => p.x)) - Math.min(...points.map((p) => p.x)) <= 20);
});
