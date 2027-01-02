// The rice of the days, and the water of the island (issue 244).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { maiAfter, onMat } from './mai-child.js';
import { RICE, riceRound, riceCell } from '../src/stories/mai-an-tiem/rice.js';
import { STREAM, SHELL, STONES, reachOf, leadOf } from '../src/stories/mai-an-tiem/water.js';
import { ISLAND, RICE_AT } from '../src/stories/mai-an-tiem/places.js';
import { ISLAND_THINGS } from '../src/world/islandthings.js';

const at = (last, grade, hour = 8) => maiAfter(last, { grade, at: [ISLAND, 60, 64], hour });
const open = (g, who, id) => g.meet(who, () => g.s.workState(id));
const near = (a, b, d, why) => assert.ok(Math.abs(a - b) < d, `${why}: ${a.toFixed(2)}, and not ${b.toFixed(2)}`);

test('the rice of each grade: how many days, and what is left', () => {
  assert.deepEqual([1, 2, 3, 4, 5].map((g) => { const r = riceRound(g); return [r.full, r.rest]; }), [[4, 0], [5, 0], [8, 0], [12, 2], [12, 0]]);
  // The mat always has more days than rice, so that the mat does not tell the number.
  for (const g of [1, 2, 3, 4, 5]) assert.ok(riceRound(g).strips > riceRound(g).full + 1);
  // The heap shows each tube.
  for (const n of [1, 12, 15, 24, 50]) assert.equal(ISLAND_THINGS['dong-ong'](n).parts.filter((p) => p.color === 'greenPale').length, n);
});

// The picture is the judge: each tube lies in its strip, and a sun shines only on a day where each person has rice.
function seeStrips(g, people, count) {
  const r = g.s.workState(RICE).round;
  const lie = g.s.state.entities.filter((e) => e.id.startsWith(`${RICE}:rice`));
  assert.equal(lie.length, count);
  for (let j = 0; j < count; j++) {
    const p = onMat(g, `${RICE}:rice${j}`, RICE_AT);
    const [x, z] = riceCell(r, people, j);
    near(p.x, x, 0.1, `tube ${j + 1}`);
    near(p.z, z, 0.1, `tube ${j + 1}`);
  }
  for (let i = 0; i < r.strips; i++) {
    const lit = !g.thing(`${RICE}:sign${i}`).look.endsWith(':0');
    const here = lie.filter((e) => { const p = onMat(g, e.id, RICE_AT); return Math.floor((p.x + (r.strips * 1.06) / 2) / 1.06) === i; }).length;
    assert.equal(lit, here === people, `day ${i + 1} has ${here} of ${people}`);
  }
}
const laid = (g, n) => () => g.s.workState(RICE)?.key !== 'lay' && g.s.workState(RICE)?.laid === n;

for (const grade of [1, 2, 3, 4, 5]) {
  test(`grade ${grade}: the child guesses, lays the rice day by day, and sees where it ends`, () => {
    const g = at('meal', grade);
    open(g, 'npc:mai-co', RICE);
    const r = riceRound(grade);
    g.work(RICE, laid(g, r.full * r.people), { sec: 200 });
    g.run(1);
    seeStrips(g, r.people, r.full * r.people);
    assert.ok(g.thing(`${RICE}:flag0`), 'the flag of the guess stays there');
    if (r.then) {
      g.work(RICE, () => g.s.workState(RICE)?.nth === 1, { sec: 30 });
      g.work(RICE, laid(g, 24), { sec: 200 });
      g.run(1);
      seeStrips(g, 4, 24);
      // The flag of the first guess and the shell of the first end still stand there: the child sees both.
      assert.ok(g.thing(`${RICE}:before`) && g.thing(`${RICE}:flag0`) && g.thing(`${RICE}:flag1`));
      const end = onMat(g, `${RICE}:before`, RICE_AT).x;
      const last = onMat(g, `${RICE}:rice23`, RICE_AT).x;
      near((end - last) / 1.06, 2, 0.1, 'the rice ends two days earlier');
    }
    g.work(RICE, () => g.is('rice'), { sec: 120 });
    assert.ok(g.said('mai.rice.knows'));
    assert.equal(g.heard.filter((e) => e.type === 'sound' && e.sound === 'thud').length, 0);
  });
}

test('a child of K gives each one a tube with the finger, and with the big button alone', () => {
  for (const way of ['hand', 'button']) {
    const g = at('meal', 0);
    open(g, 'npc:mai-co', RICE);
    if (way === 'hand') g.work(RICE, () => g.said('mai.rice.enough'), { sec: 60 }); else g.button(RICE, () => g.said('mai.rice.enough'), { sec: 60 });
    const tubes = [0, 1, 2, 3].map((i) => g.thing(`${RICE}:tube${i}`).position);
    for (const who of ['npc:an-tiem', 'npc:mai-co', 'npc:so', 'hero']) assert.equal(tubes.filter((t) => Math.hypot(t.x - g.thing(who).position.x, t.z - g.thing(who).position.z) < 2.6).length, 1, `${who} has one tube`);
    g.work(RICE, () => g.is('rice'), { sec: 30 });
  }
});

test('the button alone lays the rice, and it never guesses for the child: after some presses Sò makes his own guess', () => {
  const g = at('meal', 4);
  open(g, 'npc:mai-co', RICE);
  g.run(2);
  for (let i = 0; i < 2; i++) { g.s.command({ type: 'hands' }); g.run(0.8); }
  assert.equal(g.s.workState(RICE).key, 'guess');
  assert.equal(g.said('mai.rice.guess.so'), 0);
  g.button(RICE, () => g.s.workState(RICE).key === 'lay', { sec: 40 });
  assert.equal(g.said('mai.rice.guess.so'), 1, 'the guess is a guess of Sò, and he says so');
  const n = g.button(RICE, () => g.s.workState(RICE).key === 'rest', { sec: 120 });
  assert.ok(n <= 24, `${n} presses`);
  for (let i = 0; i < 2; i++) { g.s.command({ type: 'hands' }); g.run(0.8); }
  assert.equal(g.s.workState(RICE).key, 'rest');
  g.button(RICE, () => g.is('rice'), { sec: 60 });
  assert.equal(g.said('mai.rice.rest.jar'), 2, 'Mai cô keeps both tubes for guests');
});

test('a tube for a day that is full, or for a day after an empty one, goes back, and the person says why', () => {
  const g = at('meal', 2);
  open(g, 'npc:mai-co', RICE);
  g.work(RICE, () => g.s.workState(RICE).laid === 4, { sec: 60 });
  const c = g.data.world.at(RICE_AT.frame, ...RICE_AT.at);
  const strip = (i) => ({ x: (c.x ?? c[0]) * 2 - (8 * 1.06) / 2 + (i + 0.5) * 1.06, z: (c.y ?? c[1]) * 2 });
  const pull = (i) => { const p = g.thing(`${RICE}:take`).position; g.s.command({ type: 'tap', target: { work: 'take', at: { x: p.x, z: p.z }, drop: strip(i) } }); g.run(0.8); };
  pull(0);
  assert.equal(g.s.workState(RICE).laid, 4);
  assert.equal(g.said('mai.rice.day.full'), 1);
  pull(4);
  assert.equal(g.s.workState(RICE).laid, 4);
  assert.equal(g.said('mai.rice.day.short'), 1);
  pull(1);
  assert.equal(g.s.workState(RICE).laid, 5);
});

test('the stones of the stream: from each stone one can jump on, and from the sand one comes to the fall', () => {
  for (let from = -1; from < STONES.length - 1; from++) assert.ok(reachOf(from).some((i) => i > from), `from ${from}`);
  // Sò never stands on the only stone that leads on.
  for (let at = 0; at < STONES.length - 1; at++) {
    const so = leadOf(at, 0);
    assert.ok(so > at && (so === STONES.length - 1 || reachOf(at).some((i) => i > at && i !== so)), `${at}: Sò on ${so}`);
  }
});

test('the water: the shell fills, the sun takes the water, and the salt stays; the stream is sweet', () => {
  const g = at('rice', 1);
  open(g, 'npc:so', SHELL);
  g.work(SHELL, () => g.is('shell'), { sec: 90 });
  assert.ok(g.said('mai.water.salty'));
  g.run(2);
  assert.match(g.thing('mai:shell').look, /vo-lon:2/);
  open(g, 'npc:so', STREAM);
  // The child and Sò are never on the same stone, and both stand on a stone.
  const seen = new Set();
  for (let t = 0; t < 120 && !g.is('stream'); t += 0.5) {
    const h = g.s.workHand();
    if (h?.press) g.s.command({ type: 'hands' }); else if (h?.id) g.s.command({ type: 'tap', target: { work: h.id, ...(h.drop ? { at: h.at, drop: h.drop } : {}) } });
    g.run(0.5);
    const st = g.s.workState(STREAM);
    if (st) { assert.notEqual(st.at, st.so); seen.add(st.at); }
  }
  assert.ok(g.is('stream') && seen.has(STONES.length - 1), [...seen].join());
  g.run(2);
  const hour = (g.s.state.clock.minutes % 1440) / 60;
  assert.ok(hour > 17 && hour < 19, `the evening: ${hour.toFixed(1)}`);
  assert.match(g.thing('mai:shell').look, /vo-lon:6/, 'only the salt is left');
  open(g, 'npc:so', SHELL);
  g.work(SHELL, () => g.is('salt'), { sec: 60 });
  g.work('bua-dao', () => g.is('night'), { sec: 60 });
  assert.ok((g.s.state.clock.minutes % 1440) / 60 > 6 && (g.s.state.clock.minutes % 1440) / 60 < 9, 'the next morning');
});
