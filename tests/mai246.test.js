// The field, the vine, and the bees of the third story (issue 246).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { maiAfter, GRADES } from './mai-child.js';
import { FIELD_WORK as FIELD, fieldRound, fits } from '../src/stories/mai-an-tiem/field.js';
import { VINE, vineRound } from '../src/stories/mai-an-tiem/vine.js';
import { BEES, FLOWERS, FRUITS } from '../src/stories/mai-an-tiem/bees.js';
import { ISLAND, GARDEN_AT } from '../src/stories/mai-an-tiem/places.js';
import { fenceOf, EDGE } from '../src/world/fieldthings.js';
import { tetLook, tetThing } from '../src/world/tetthings.js';

const at = (last, grade, hour = 8) => maiAfter(last, { grade, at: [ISLAND, 60, 56], hour });
const open = (last, grade, hour) => { const g = at(last, grade, hour); const [who, id] = { seeds: ['npc:an-tiem', FIELD], field: ['npc:an-tiem', VINE], vine: ['npc:so', BEES] }[last]; g.meet(who, () => g.s.workState(id)); g.run(0.6); return g; };
// The middle of the mat in the world, in half blocks.
const middle = (g) => { const c = g.data.world.at(GARDEN_AT.frame, ...GARDEN_AT.at); return { x: (c.x ?? c[0]) * 2, z: (c.y ?? c[1]) * 2 }; };
const finger = (g, work, from, drop) => { g.s.command({ type: 'tap', target: { work, at: from, drop } }); g.run(0.9); };
const near = (a, b, d = 0.05) => Math.hypot(a.x - b.x, a.z - b.z) < d;
const all = (g, work, start) => g.s.state.entities.filter((e) => e.id.startsWith(`${work}:${start}`));

// The picture is the judge: each plant of a bed stands in a hole of its own, and the fence has its pieces.
function inHoles(g, k) {
  const b = g.s.workState(FIELD).beds[k];
  const m = middle(g);
  const taken = new Set(all(g, FIELD, `plant${k}-`).map((e) => {
    const [i, j] = [(e.position.x - m.x - b.x) / b.c - 0.5, (e.position.z - m.z - b.z) / b.c - 0.5];
    assert.ok(Math.abs(i - Math.round(i)) < 0.05 && Math.abs(j - Math.round(j)) < 0.05, `${e.id} stands in a hole`);
    assert.ok(i > -0.1 && i < b.w - 0.9 && j > -0.1 && j < b.h - 0.9, `${e.id} stands on its bed`);
    return `${Math.round(i)},${Math.round(j)}`;
  }));
  assert.equal(taken.size, all(g, FIELD, `plant${k}-`).length, 'no hole has two plants');
  return taken.size;
}
// The finger pulls a post by so many cells.
function pullPost(g, id, cells) {
  const p = g.thing(`${FIELD}:${id}`).position;
  const c = g.s.workState(FIELD).round.c;
  finger(g, id, { x: p.x, z: p.z }, { x: p.x + (id === 'wide' ? cells * c : 0), z: p.z + (id === 'deep' ? cells * c : 0) });
}
const toBed = (g, thing) => { const p = g.thing(`${FIELD}:${thing}`).position; const b = g.thing(`${FIELD}:bed${g.s.workState(FIELD).nth}`).position; finger(g, thing === 'heap' || thing === 'sign' ? thing : 'board', { x: p.x, z: p.z }, { x: b.x, z: b.z }); };

test('the numbers of the field are the numbers of the plan', () => {
  const four = fieldRound(4);
  const beds = [];
  for (let w = four.wide[0]; w <= four.wide[1]; w++) for (let h = four.deep[0]; h <= four.deep[1]; h++) if (w * h === four.plants) beds.push([w, h]);
  assert.deepEqual(beds.filter(([w, h]) => fits(four, w, h)), [[6, 8], [8, 6]], 'the fence is long enough for the bed that is nearly a square');
  assert.ok(beds.length >= 3, 'the plants fit into other beds too');
  const three = fieldRound(3);
  assert.equal(2 * three.sum, 20);
  assert.equal(three.wide[1] * (three.sum - three.wide[1]), 9);
  assert.equal(5 * (three.sum - 5), 25);
  assert.deepEqual(fieldRound(5).need, [4, 2.5]);
  assert.equal(fieldRound(1).plants, 24);
});

test('the fence goes around the bed, piece after piece, and the open place lies beside the child', () => {
  for (const [w, h] of [[9, 1], [5, 5], [6, 8], [5, 4]]) {
    const all2 = fenceOf(w, h, 1);
    assert.equal(all2.length, 2 * (w + h));
    all2.forEach((q, i) => { const next = all2[(i + 1) % all2.length]; assert.ok(Math.hypot(q[2] - next[0], q[3] - next[1]) < 1e-9, 'each piece starts where the last one ends'); });
    const last = all2.at(-1);
    assert.ok(last[0] === w / 2 + EDGE && last[3] === h / 2 + EDGE, 'the last piece ends at the corner next to the child');
  }
});

for (const grade of GRADES) {
  test(`grade ${grade || 'K'}: the child makes the field, each plant stands in its hole, and the crab takes only a leaf`, () => {
    const g = open('seeds', grade);
    assert.equal(g.thing('mai:bed0'), null, 'the beds of the test are not under the field');
    let most = 0;
    g.work(FIELD, () => { if (g.s.workState(FIELD)?.key === 'gate') { most = inHoles(g, 0) + (g.s.workState(FIELD).beds[1] ? inHoles(g, 1) : 0); return true; } return g.is('field'); }, { sec: 200 });
    assert.equal(most, [10, 24, 20, 34, 48, 0][grade]);
    if (grade === 5) {
      const leaves = all(g, FIELD, 'leaf');
      assert.equal(leaves.length, 12, 'eight whole cells and four halves');
      const area = leaves.reduce((a, e) => { const [w, h] = e.look.split(':').slice(2).map(Number); return a + (w * h) / 100; }, 0);
      assert.equal(area, 10);
    }
    // The gate closes the last open place.
    const b = g.s.workState(FIELD).beds.at(-1);
    const m = middle(g);
    g.work(FIELD, () => g.s.workState(FIELD)?.key !== 'gate', { sec: 20 });
    g.run(0.8);
    const gate = g.thing(`${FIELD}:gate`).position;
    assert.ok(Math.abs(gate.x - (m.x + b.x + b.w * b.c + EDGE)) < 0.05, 'the gate stands in the line of the fence');
    assert.ok(gate.z < m.z + b.z + b.h * b.c && gate.z > m.z + b.z + b.h * b.c - b.c, 'in the last cell');
    g.work(FIELD, () => g.is('field'), { sec: 20 });
    g.run(1.5);
    assert.ok(g.thing('mai:field'), 'the field stays on the land');
  });
  test(`grade ${grade || 'K'}: with the big button only the field and the vine come to their ends`, () => {
    const g = open('seeds', grade);
    g.button(FIELD, () => g.is('field'), { sec: 200 });
    const v = open('field', grade);
    v.button(VINE, () => v.is('vine'), { sec: 200 });
  });
}

test('the edge of the bed goes with the finger, one cell at a time, and the fence goes with it', () => {
  const g = open('seeds', 1);
  const post = { ...g.thing(`${FIELD}:deep`).position };
  for (let z = 0; z <= 3; z += 0.25) {
    g.s.workPull('deep', { x: post.x, z: post.z + z });
    g.run(0.05);
    const { h } = g.s.workState(FIELD).beds[0];
    assert.equal(h, 1 + Math.round(z), `the finger is ${z} cells down`);
    assert.equal(Number(g.thing(`${FIELD}:bed0`).look.split(':')[5]), 2 * (10 + h), 'so many pieces of fence');
  }
  g.s.workPull('deep', null);
  assert.ok(Math.abs(g.thing(`${FIELD}:deep`).position.z - post.z - 3) < 0.01, 'the post stands at the new edge');
});

test('grade 1: a bed that is too small gets more rows, and the plants stay', () => {
  const g = open('seeds', 1);
  toBed(g, 'heap');
  g.work(FIELD, () => g.said('mai.field.no.room') === 1, { sec: 30 });
  assert.equal(inHoles(g, 0), 10);
  g.run(2);
  pullPost(g, 'deep', -1);
  assert.equal(g.s.workState(FIELD).beds[0].h, 1, 'the bed is never smaller than its plants');
  pullPost(g, 'deep', 2);
  g.work(FIELD, () => g.s.workState(FIELD)?.set === 24, { sec: 60 });
  g.run(0.8);
  assert.equal(inHoles(g, 0), 24);
});

test('grade 2: too few plants leave empty rows, and plants that are left stay on the mat', () => {
  const few = open('seeds', 2);
  few.work(FIELD, () => few.s.workState(FIELD)?.took === 2, { sec: 60 });
  toBed(few, 'got1');
  few.run(4);
  assert.equal(inHoles(few, 0), 10);
  assert.equal(few.said('mai.field.rows.short'), 1);
  few.work(FIELD, () => few.is('field'), { sec: 120 });
  const many = open('seeds', 2);
  many.work(FIELD, () => many.s.workState(FIELD)?.took === 4, { sec: 60 });
  for (let i = 0; i < 9 && many.s.workState(FIELD).took < 6; i++) { many.s.command({ type: 'tap', target: { work: 'pile' } }); many.run(0.6); }
  assert.equal(many.s.workState(FIELD).took, 6);
  toBed(many, 'got5');
  many.run(6);
  assert.equal(many.said('mai.field.rows.over'), 1);
  assert.equal(all(many, FIELD, 'got').length, 2, 'two bunches are left');
  assert.equal(inHoles(many, 0), 20);
});

test('grade 3: the same bed again is no answer, each other shape is, and the child can go on to the square', () => {
  const g = open('seeds', 3);
  const st = () => g.s.workState(FIELD);
  g.work(FIELD, () => st()?.beds.length === 2 && st().key === 'size', { sec: 60 });
  assert.equal(inHoles(g, 0), 9);
  g.run(1);
  pullPost(g, 'wide', 1);
  toBed(g, 'sign');
  assert.equal(g.said('mai.field.other.same'), 1);
  pullPost(g, 'wide', -2);
  assert.deepEqual([st().beds[1].w, st().beds[1].h], [7, 3]);
  toBed(g, 'sign');
  g.work(FIELD, () => st()?.tries === 1, { sec: 60 });
  g.run(0.8);
  assert.equal(inHoles(g, 1), 21);
  for (const b of [0, 1]) assert.equal(g.thing(`${FIELD}:bed${b}`).look.split(':')[5], '20', 'the same fence');
  g.work(FIELD, () => st()?.tries === 2, { sec: 60 });
  g.run(0.8);
  assert.equal(inHoles(g, 1), 25);
  g.work(FIELD, () => g.is('field'), { sec: 60 });
});

test('grade 4: a bed of four rows holds all the plants, but the fence is too short, and a crab looks in', () => {
  const g = open('seeds', 4);
  const st = () => g.s.workState(FIELD);
  pullPost(g, 'wide', 8);
  assert.deepEqual([st().beds[0].w, st().beds[0].h], [12, 4]);
  toBed(g, 'heap');
  g.work(FIELD, () => st()?.tries === 1, { sec: 60 });
  g.run(1);
  assert.equal(inHoles(g, 0), 48);
  assert.equal(g.said('mai.field.fit.gap'), 1);
  assert.ok(g.thing(`${FIELD}:crab`));
  g.run(5);
  assert.equal(all(g, FIELD, 'plant').length, 0, 'the plants are back on their tray');
  g.work(FIELD, () => g.is('field'), { sec: 120 });
});

// ---------------------------------------------------------------- The vine
// The pieces lie end to end beside the vine, and together they are as long as it is.
function endToEnd(g) {
  const size = (e) => { const t = tetThing(tetLook(e.look)).parts; const [a, b] = [Math.min(...t.map((p) => p.at[0] - p.size[0] / 2)), Math.max(...t.map((p) => p.at[0] + p.size[0] / 2))]; return b - a; };
  const H = Math.SQRT1_2;
  const along = (e) => (e.position.x - e.position.z) * H; // to the right of the picture
  const pieces = all(g, VINE, 'piece').map((e) => ({ u: along(e), w: size(e) })).sort((a, b) => a.u - b.u);
  pieces.forEach((p, i) => { if (i) assert.ok(Math.abs(p.u - p.w / 2 - (pieces[i - 1].u + pieces[i - 1].w / 2)) < 0.1, 'no gap and nothing double'); });
  return pieces.length ? pieces.at(-1).u + pieces.at(-1).w / 2 : 0;
}
for (const grade of GRADES) {
  test(`grade ${grade || 'K'}: the vine is measured each morning, and the picture says the same`, () => {
    const g = open('field', grade);
    const { round } = g.s.workState(VINE);
    const ends = new Set();
    g.work(VINE, () => {
      const s = g.s.workState(VINE);
      if (s?.key === 'lay' && s.laid) endToEnd(g);
      if (round.days && s && !ends.has(s.day) && g.thing(`${VINE}:culm${s.day}`)) { ends.add(s.day); assert.equal(Number(g.thing(`${VINE}:culm${s.day}`).look.split(':')[2]), round.days[s.day] * 100, 'the culm is as long as the vine'); }
      return g.is('vine');
    }, { sec: 200 });
    if (round.days && !round.points) assert.equal(ends.size, round.days.length);
    assert.ok(g.said('mai.vine.days'), 'a real watermelon needs more time');
    if (grade) assert.equal(g.said('mai.vine.next.right'), 1);
  });
}

test('the vine grows by the same each day, and the last morning is not in sight before the child thought of it', () => {
  for (const g of [1, 2, 3, 4, 5]) { const { days } = vineRound(g); const d = days[1] - days[0]; for (let i = 1; i < days.length; i++) assert.ok(Math.abs(days[i] - days[i - 1] - d) < 1e-9); }
  const four = vineRound(4);
  assert.ok(four.days.slice(1, -1).includes(four.days[0] * four.times), 'one morning is three times the first one');
  const g = open('field', 2);
  g.work(VINE, () => g.s.workState(VINE)?.key === 'think', { sec: 120 });
  const long = Number(g.thing(`${VINE}:vine0`).look.split(':')[2]);
  assert.equal(long, Math.round(8 * vineRound(2).unit * 100), 'the vine is as it was today');
  // A guess that is not right: nobody says that it was wrong, and both stand side by side.
  const sun = () => { g.s.command({ type: 'tap', target: { work: 'sun' } }); };
  g.s.command({ type: 'tap', target: { work: 'think3' } });
  g.run(0.3);
  for (let i = 0; i < 3; i++) { g.s.command({ type: 'hands' }); g.run(0.3); }
  const { guess } = g.s.workState(VINE);
  assert.ok(guess < 11);
  sun();
  g.run(7);
  assert.equal(g.said('mai.vine.next.other'), 1);
  assert.equal(Number(g.thing(`${VINE}:think3`).look.split(':')[2]), guess * 100, 'the guess stays');
  assert.equal(Number(g.thing(`${VINE}:culm3`).look.split(':')[2]), 1100);
});

test('a span with a gap goes back, and a piece that is too long does not stay', () => {
  const g = open('field', 1);
  const h = { ...g.thing(`${VINE}:heap0`).position };
  const root = g.thing(`${VINE}:vine0`).position;
  const u = (d) => ({ x: root.x + d * Math.SQRT1_2, z: root.z - d * Math.SQRT1_2 });
  finger(g, 'heap0', h, u(5));
  assert.equal(g.s.workState(VINE).laid, 0);
  assert.equal(g.said('mai.vine.gap'), 1);
  finger(g, 'heap0', h, u(1));
  assert.equal(g.s.workState(VINE).laid, 1);
  const q = open('field', 3);
  for (let i = 0; i < 2; i++) { q.s.command({ type: 'tap', target: { work: 'heap0' } }); q.run(0.2); q.s.command({ type: 'hands' }); q.run(0.8); }
  assert.equal(q.s.workState(VINE).laid, 1, 'the vine is one span and a half');
  assert.equal(q.said('mai.vine.too.long'), 1);
});

// ---------------------------------------------------------------- The bees
test('only a flower with the small ball becomes a fruit, and only after a bee with dust was there', () => {
  const g = open('vine', 1, 9);
  const st = () => g.s.workState(BEES);
  g.run(3);
  const m = middle(g);
  const H = Math.SQRT1_2;
  const lead = (i) => { const f = FLOWERS[i]; const b = st().bee; const p = (u, v) => ({ x: m.x + (v + u) * H, z: m.z + (v - u) * H }); const low = (v) => v - 1.7 * 2; finger(g, 'bee', p(b.u, low(b.v)), p(f.u, low(f.v))); };
  const ball = FLOWERS.findIndex((f, i) => f.kind && st().flowers[i] === 1);
  const dusty = FLOWERS.findIndex((f, i) => !f.kind && st().flowers[i] === 1);
  lead(ball);
  assert.deepEqual([st().fruits, st().dust], [0, false]);
  assert.equal(g.said('mai.bees.no.dust'), 1);
  lead(dusty);
  assert.equal(st().dust, true);
  assert.match(g.thing(`${BEES}:bee`).look, /con-ong:1/);
  assert.ok(all(g, BEES, 'way').length > 3, 'the way of the bee is in the air');
  lead(ball);
  assert.deepEqual([st().fruits, st().dust, st().flowers[ball]], [1, false, 2]);
  assert.match(g.thing(`${BEES}:flower${ball}`).look, /hoa-dua:1:2/);
  g.run(4);
  assert.equal(all(g, BEES, 'way').length, 0, 'and then it goes');
  // A touch on a flower calls the bee.
  g.s.command({ type: 'tap', target: { work: `flower${dusty}` } });
  g.run(3);
  assert.equal(st().dust, true);
  g.button(BEES, () => g.is('bees'), { sec: 60 });
  assert.ok(g.said('mai.bees.why'));
  assert.ok(JSON.stringify(g.profile.notebook).includes('mai:hoa-dua'));
});

test('a flower with no visit falls, and the next one opens', () => {
  const g = open('vine', 1, 9);
  const st = () => g.s.workState(BEES).flowers;
  g.run(3);
  const first = FLOWERS.findIndex((f, i) => f.kind && st()[i] === 1);
  g.run(27);
  assert.equal(st()[first], 3);
  assert.ok(FLOWERS.some((f, i) => f.kind && st()[i] === 1), 'another one is open');
  assert.ok(FRUITS <= FLOWERS.filter((f) => f.kind).length);
});
