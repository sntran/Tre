// The birds from the west, and the test of the seeds (issue 245).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { maiAfter } from './mai-child.js';
import { BIRDS } from '../src/stories/mai-an-tiem/birds.js';
import { SEEDS, seedRound, teaches, grows, upOf } from '../src/stories/mai-an-tiem/seeds.js';
import { RICE } from '../src/stories/mai-an-tiem/rice.js';
import { ISLAND } from '../src/stories/mai-an-tiem/places.js';
import { BED } from '../src/world/gardenthings.js';

const at = (last, grade, hour = 8) => maiAfter(last, { grade, at: [ISLAND, 60, 62], hour });
const birds = (g) => g.meet('npc:so', () => g.s.workState(BIRDS));
const seeds = (g) => g.meet('npc:an-tiem', () => g.s.workState(SEEDS));
const st = (g) => g.s.workState(SEEDS);
const touch = (g, id) => g.s.command({ type: 'tap', target: { work: id } });

test('two beds tell something only when one thing is different, and when something comes up', () => {
  const bed = (wet, roof = false) => ({ wet, roof });
  assert.equal(teaches(bed(1), bed(0)), 'water');
  assert.equal(teaches(bed(1, true), bed(0, true)), 'water');
  assert.equal(teaches(bed(1), bed(1, true)), 'light');
  assert.equal(teaches(bed(0), bed(0, true)), 'dry');
  assert.equal(teaches(bed(1, true), bed(0)), 'both');
  assert.equal(teaches(bed(1), bed(1)), 'same');
  // True: a wet bed comes up in the shade too, and a dry one never.
  assert.deepEqual([grows(bed(1)), grows(bed(1, true)), grows(bed(0)), grows(bed(2))], ['green', 'pale', null, 'green']);
});

test('the numbers of each grade are the numbers of the plan', () => {
  for (const g of [0, 1, 2]) { const w = seedRound(g).water; assert.equal(w.n[0], w.n[1], 'the same number of seeds in each bed'); }
  assert.deepEqual([seedRound(0).water.up[1], seedRound(2).water.up[1]], [0, 0]);
  const [four, five] = [seedRound(4).water, seedRound(5).water];
  assert.deepEqual([four.up[0], four.n[0], four.up[1], four.n[1]], [3, 4, 5, 8]);
  assert.deepEqual([five.up[0], five.n[0], five.up[1], five.n[1]], [7, 10, 3, 5]);
  assert.notDeepEqual(five.again, five.up);
  for (const n of [4, 5, 8, 10]) assert.equal(new Set(upOf(n, n)).size, n);
});

test('soft steps bring the child to the birds; quick steps make them fly up, they come back, and nothing is lost', () => {
  const g = at('night', 1, 7);
  birds(g);
  g.run(1);
  for (let i = 0; i < 3; i++) { g.s.command({ type: 'hands' }); g.run(0.2); }
  assert.equal(st2(g).shy, 1);
  const before = st2(g).at;
  g.run(0.6);
  const high = () => g.s.state.entities.filter((e) => e.id.startsWith(`${BIRDS}:bird`)).map((e) => e.position.y);
  const sand = g.thing('hero').position.y;
  assert.ok(high().every((y) => y > sand + 3), 'all the birds are in the air');
  g.run(4);
  assert.ok(high().every((y) => y < sand + 0.5), 'they stand on the sand again');
  assert.equal(st2(g).at, before, 'the child did not go back');
  // Nobody eats before the grown-up: the fruit has no bite while the child comes near.
  assert.match(g.thing(`${BIRDS}:fruit`).look, /mieng-do:0/);
  for (let i = 0; i < 12 && st2(g).key === 'creep'; i++) { g.s.command({ type: 'hands' }); g.run(1.5); }
  g.work(BIRDS, () => st2(g)?.key === 'gather', { sec: 40 });
  assert.match(g.thing(`${BIRDS}:fruit`).look, /mieng-do:1/);
  assert.ok(g.said('mai.birds.stop') && g.said('mai.birds.small'));
  assert.equal(g.said('mai.birds.rule'), 1, 'the rule comes one time');
  g.work(BIRDS, () => st2(g)?.seeds === 6, { sec: 40 });
  g.run(0.8);
  const bowl = g.thing(`${BIRDS}:bowl`).position;
  for (let i = 0; i < 6; i++) { const p = g.thing(`${BIRDS}:seed${i}`).position; assert.ok(Math.hypot(p.x - bowl.x, p.z - bowl.z) < 0.9, `seed ${i + 1} lies in the bowl`); }
  g.work(BIRDS, () => g.is('birds'), { sec: 20 });
  g.work('bua-dao', () => g.is('dawn'), { sec: 60 });
  assert.ok(g.said('mai.birds.well'), 'in the evening An Tiêm is well');
});
function st2(g) { return g.s.workState(BIRDS); }

// The picture is the judge: what stands on a bed, and where.
function bed(g, k) {
  const b = g.thing(`${SEEDS}:bed-${k}`);
  const all = g.s.state.entities.filter((e) => e.id.startsWith(`${SEEDS}:plant-${k}`));
  for (const e of all) assert.ok(Math.abs(e.position.x - b.position.x) < BED.x / 2 && Math.abs(e.position.z - b.position.z) < BED.z / 2, `${e.id} stands on its bed`);
  const plants = all.filter((e) => e.look.startsWith('tet:mam'));
  return { wet: Number(b.look.split(':')[2]), seeds: all.length, up: plants.length, pale: plants.filter((e) => e.look.endsWith(':1')).length, high: Math.max(0, ...plants.map((e) => Number(e.look.split(':')[3]))) };
}
const until = (g, key) => g.work(SEEDS, () => st(g)?.key === key, { sec: 120 });

for (const grade of [0, 1, 2, 4, 5]) {
  test(`grade ${grade}: water and then light: what the child sees is true, and no plant is lost`, () => {
    const g = at('dawn', grade);
    seeds(g);
    const w = seedRound(grade).water;
    until(g, { 1: 'pairs', 4: 'better', 5: 'better' }[grade] ?? 'mend');
    const k = st(g).wetter;
    const o = k === 'a' ? 'b' : 'a';
    assert.deepEqual([bed(g, k).up, bed(g, o).up], w.up);
    assert.deepEqual([bed(g, k).seeds, bed(g, o).seeds], w.n, 'the seeds that sleep are still there');
    assert.equal(bed(g, k).wet, 1);
    if (grade === 1) {
      until(g, 'mend');
      assert.equal(g.s.state.entities.filter((e) => e.id.startsWith(`${SEEDS}:shell`)).length, w.up[0] - w.up[1], 'a shell for each plant with no friend');
    }
    until(g, 'mend');
    g.work(SEEDS, () => g.said('mai.seeds.mended'), { sec: 30 });
    assert.ok(bed(g, o).up >= w.then && bed(g, o).wet === 1, 'the dry bed comes up when it has water');
    until(g, 'sunny');
    const shade = g.thing(`${SEEDS}:roof`).position;
    const dark = ['a', 'b'].find((x) => Math.hypot(shade.x - g.thing(`${SEEDS}:bed-${x}`).position.x, shade.z - g.thing(`${SEEDS}:bed-${x}`).position.z) < 0.5);
    const sun = dark === 'a' ? 'b' : 'a';
    assert.deepEqual([bed(g, dark).up, bed(g, dark).pale], [4, 4], 'in the shade all come up, and all are pale');
    assert.deepEqual([bed(g, sun).up, bed(g, sun).pale], [4, 0]);
    g.work(SEEDS, () => g.said('mai.seeds.green'), { sec: 30 });
    assert.deepEqual([bed(g, dark).up, bed(g, dark).pale], [4, 0], 'in the sun they become green');
    g.work(SEEDS, () => g.is('seeds'), { sec: 30 });
    for (const id of ['mai:hat-nuoc', 'mai:hat-toi', 'mai:cay-nang']) assert.ok(JSON.stringify(g.profile.notebook).includes(id), `the page ${id}`);
  });
}

// A thing goes to a bed, as a finger pulls it there.
function pull(g, id, k) {
  const [p, b] = [g.thing(`${SEEDS}:${id}`).position, g.thing(`${SEEDS}:bed-${k}`).position];
  g.s.command({ type: 'tap', target: { work: id, at: { x: p.x, z: p.z }, drop: { x: b.x, z: b.z } } });
  g.run(1.6);
}
const guessed = (g) => { until(g, 'guess'); g.work(SEEDS, () => st(g)?.key !== 'guess', { sec: 10 }); };

test('grade 3: with two things that differ, Sò asks which one it was, and the child makes the beds again', () => {
  const g = at('dawn', 3);
  seeds(g);
  until(g, 'set');
  pull(g, 'tube0', 'a');
  pull(g, 'roof', 'b');
  pull(g, 'leaf', 'a');
  pull(g, 'leaf', 'b');
  guessed(g);
  g.run(9);
  assert.equal(g.said('mai.seeds.ask.both'), 1);
  assert.deepEqual([bed(g, 'a').up, bed(g, 'b').up], [4, 0]);
  until(g, 'set');
  assert.deepEqual(st(g).found, []);
  // Now both beds have water, and one has the roof.
  pull(g, 'tube0', 'a');
  pull(g, 'tube1', 'b');
  pull(g, 'roof', 'b');
  pull(g, 'leaf', 'a');
  pull(g, 'leaf', 'b');
  guessed(g);
  until(g, 'sunny');
  assert.deepEqual([bed(g, 'a').pale, bed(g, 'b').pale], [0, 4]);
  g.work(SEEDS, () => g.is('seeds'), { sec: 120 });
  const skill = g.heard.filter((e) => e.type === 'skill' && e.task === SEEDS).at(-1);
  assert.deepEqual([skill.skill, skill.solved, skill.first], ['sci.life.needs', true, false]);
});

test('grade 4: the larger number is not the better bed: a string parts the large bed, and the child looks again', () => {
  const g = at('dawn', 4);
  seeds(g);
  until(g, 'better');
  const o = st(g).wetter === 'a' ? 'b' : 'a';
  touch(g, `bed-${o}`);
  g.run(0.5);
  assert.equal(st(g).key, 'better');
  assert.ok(g.thing(`${SEEDS}:string`), 'the string lies over the large bed');
  assert.equal(g.said('mai.seeds.better.g4'), 0);
  touch(g, `bed-${st(g).wetter}`);
  g.run(0.5);
  assert.equal(g.said('mai.seeds.better.g4'), 1);
});

test('with the big button only each grade comes to the end, and a guess is then the guess of Sò, and not of the child', () => {
  for (const grade of [0, 1, 3, 5]) {
    const g = at('dawn', grade);
    seeds(g);
    g.button(SEEDS, () => g.is('seeds'), { sec: 300 });
    assert.ok(g.said('mai.seeds.guess.so') >= 1);
  }
  const g = at('meal', 2);
  g.meet('npc:mai-co', () => g.s.workState(RICE));
  g.button(RICE, () => g.is('rice'), { sec: 200 });
  assert.equal(g.said('mai.rice.guess.so'), 1);
});
