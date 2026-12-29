// The folk games of the village children (#30): the court of nhảy lò cò, the throw, the hops (count
// on, over the shard, a line), and the rope of nhảy dây by groups (src/core/folkgames.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { courtPlan, courtOf, callSquare, throwPlace, judgeThrow, createHops, squareAt, beforeShard, hop, saidNumbers, ropePlan, createRope, stepRope, jumpRope, chantOf } from '../src/core/folkgames.js';
import { createRng } from '../src/core/rng.js';
import { load } from './helpers.js';

const data = load('data/world/folkgames.json');
const L = data.loCo;
const R = data.rope;

test('the court: ten squares in the Vietnamese order, 1 to 5 up and 6 to 10 down, and the courts of the other levels', () => {
  const court = courtOf({ start: 1, step: 1, squares: 10 });
  assert.deepEqual(court.map((s) => s.value), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  assert.deepEqual(court.map((s) => [s.side, s.row]), [[0, 0], [0, 1], [0, 2], [0, 3], [0, 4], [1, 4], [1, 3], [1, 2], [1, 1], [1, 0]]);
  // A start number, and steps of 2, 5, 10, 3, and 4.
  assert.deepEqual(courtOf({ start: 36, step: 1, squares: 10 }).map((s) => s.value).slice(0, 5), [36, 37, 38, 39, 40]);
  assert.deepEqual(courtOf({ start: 10, step: 10, squares: 10 }).map((s) => s.value).at(-1), 100);
  assert.deepEqual(courtOf({ start: 3, step: 3, squares: 12 }).map((s) => s.value).at(-1), 36);
  const steps = new Set();
  for (const [skill, list] of Object.entries(L.levels)) {
    for (const c of list) steps.add(c.step);
    for (let seed = 1; seed < 30; seed++) {
      const plan = courtPlan(L.levels, skill, createRng(seed), 1 + (seed % list.length));
      const top = courtOf(plan).at(-1).value;
      assert.ok(top <= 150, `${skill}: ${top} has a word in num.*`);
    }
  }
  assert.deepEqual([...steps].sort((a, b) => a - b), [1, 2, 3, 4, 5, 10]);
  // The level chooses the court (#99): the court from 1 at the first level of counting.
  for (let seed = 1; seed < 20; seed++) assert.equal(courtPlan(L.levels, 'math.count.120', createRng(seed), 1).start, 1);
  // A step between (#132): the courts of the second level start at 11 to 31; of the third, at 36.
  for (let seed = 1; seed < 20; seed++) {
    const s2 = courtPlan(L.levels, 'math.count.120', createRng(seed), 2).start;
    assert.ok(s2 >= 11 && s2 <= 31, `level 2 starts at ${s2}`);
    assert.ok(courtPlan(L.levels, 'math.count.120', createRng(seed), 3).start >= 36);
  }
});

test('the throw: the longer the hold, the farther the shard; in the called square, on a line, or out', () => {
  const court = courtOf({ start: 1, step: 1, squares: 10 });
  const at = (sq) => (sq + 0.5) * L.rate;
  assert.deepEqual(judgeThrow(court, 6, throwPlace(at(6), L), L), { result: 'in', square: 6 });
  assert.deepEqual(judgeThrow(court, 6, throwPlace(at(4), L), L), { result: 'other', square: 4 });
  assert.equal(judgeThrow(court, 6, 6.02, L).result, 'line');
  assert.equal(judgeThrow(court, 6, 10.5, L).result, 'out');
  assert.equal(judgeThrow(court, 6, 0, L).result, 'out');
  assert.ok(throwPlace(2, L) > throwPlace(1, L));
  // The called square is never the last one, and "two more than five" names a square before it.
  for (let seed = 1; seed < 40; seed++) {
    const c = callSquare(court, createRng(seed), 3, true);
    assert.ok(c.square < 9 && c.square !== 3);
    if (c.base !== null) assert.equal(c.base + c.more, c.square);
  }
});

// Hops at a calm pace (one each second); long: the presses that are long.
function play(court, shard, presses) {
  const st = createHops(court, shard);
  const events = [];
  presses.forEach((p, i) => events.push(...hop(st, { long: p === 'long', time: typeof p === 'number' ? p : i + 1 }, L)));
  return { st, events };
}

test('one turn is one way around the court (#212): up one side, a rest at the top, down the other side, and home beside the start; the children say the number of each square (count on)', () => {
  const court = courtOf({ start: 36, step: 1, squares: 10 });
  // The shard on the third square (38): two hops, then a long hop over it.
  const { st, events } = play(court, 2, ['hop', 'hop', 'long', 'hop', 'hop', ...Array(6).fill('hop')]);
  assert.equal(st.end, 'home', JSON.stringify(events.slice(-3)));
  assert.deepEqual(saidNumbers(st), [36, 37, 39, 40, 41, 42, 43, 44, 45], 'count on past the shard, never from one, and each square one time');
  assert.deepEqual(events.map((e) => e.type), ['land', 'land', 'land', 'land', 'rest', 'land', 'land', 'land', 'land', 'land', 'home'], 'the rest is after the first side');
  assert.deepEqual(events.filter((e) => e.type === 'land').map((e) => e.value), saidNumbers(st));
  // The squares of a hop are neighbors on the court: never from one end to the other.
  const place = (p) => (p === null ? { side: 0.5, row: 5 } : court[p]);
  let last = place(0);
  for (let pos = 1; pos <= 10; pos++) {
    const next = place(squareAt(st, pos));
    assert.ok(Math.abs(next.row - last.row) <= 1, `from row ${last.row} to row ${next.row}`);
    last = next;
  }
  assert.equal(last.row, 0, 'the last square is beside the first one');
  // For each square of the shard: at most twelve presses.
  for (let shard = 0; shard < 9; shard++) {
    const t = createHops(court, shard);
    let n = 0;
    while (!t.done && n < 20) hop(t, { long: beforeShard(t), time: (n += 1) }, L);
    assert.equal(t.end, 'home');
    assert.ok(n <= 11, `shard ${shard}: ${n} presses`);
  }
});

test('a slip costs one square and never the turn (#212): a press before the hero stands, or a short press at the shard; a long press at another square is one hop', () => {
  const court = courtOf({ start: 1, step: 1, squares: 10 });
  const short = play(court, 2, ['hop', 'hop', 'hop']);
  assert.deepEqual(short.events.at(-1), { type: 'shard', square: 2, back: 1 });
  assert.equal(short.st.end, null, 'the turn goes on');
  assert.equal(short.st.pos, 1, 'from the last good square');
  // Three fast presses: one hop, and one square back at most.
  const fast = play(court, 5, [1, 2, 3, 3.1, 3.2]);
  assert.deepEqual(fast.events.map((e) => e.type), ['land', 'land', 'land', 'line']);
  assert.equal(fast.st.pos, 1);
  assert.equal(fast.st.end, null);
  assert.deepEqual(hop(fast.st, { time: 3.2 + L.slip + L.settle }, L), [{ type: 'land', square: 2, value: 3 }], 'then the hero goes on');
  assert.equal(play(court, 5, ['hop', 'long']).st.pos, 1);
  assert.deepEqual(hop(createHops(court, 0), { long: true, time: 1 }, L)[0], { type: 'land', square: 1, value: 2 }, 'over the first square from the start line');
});

test('the rope: a jump on the beat counts one group, a miss stops the rope and the count stays; the chant goes by groups', () => {
  const plan = { group: 5, to: 10, target: 50 };
  assert.deepEqual(chantOf(plan).slice(0, 4), [5, 10, 15, 20]);
  const st = createRope(plan, 1);
  const run = (seconds) => { const out = []; for (let i = 0; i < Math.round(seconds * 100); i++) out.push(...stepRope(st, 0.01, R)); return out; };
  run(1);
  assert.deepEqual(jumpRope(st, R), [{ type: 'count', count: 5 }]);
  run(1);
  assert.deepEqual(jumpRope(st, R), [{ type: 'count', count: 10 }]);
  // A jump between two beats: a miss; the count stays at ten.
  run(0.5);
  assert.deepEqual(jumpRope(st, R), [{ type: 'miss', count: 10 }]);
  assert.ok(st.period > 1, 'the rope turns a little slower');
  // No jump at a beat with the hero in the rope: a miss too.
  const settle = () => { while (st.wait > 0) stepRope(st, 0.01, R); };
  const toBeat = () => { settle(); const k = Math.floor(st.time / st.period); while (Math.floor(st.time / st.period) === k) stepRope(st, 0.01, R); };
  toBeat();
  assert.deepEqual(jumpRope(st, R), [{ type: 'count', count: 15 }]);
  const missed = run(st.period * 1.5).filter((e) => e.type === 'miss');
  assert.deepEqual(missed, [{ type: 'miss', count: 15 }]);
  assert.equal(st.misses, 2);
  // The rest of the round, on the beat.
  let last = [];
  for (let k = 0; k < 7; k++) { toBeat(); last = jumpRope(st, R); }
  assert.deepEqual(last, [{ type: 'count', count: 50 }, { type: 'done', clean: false }]);
  // The levels: twos, fives, tens, then threes, fours, and more.
  const groups = new Set(Object.values(R.levels).flat().map((r) => r.group));
  assert.deepEqual([...groups].sort((a, b) => a - b), [2, 3, 4, 5, 6, 7, 8, 9, 10]);
  for (const skill of Object.keys(R.levels)) assert.ok(ropePlan(R.levels, skill, createRng(3)).target <= 150, skill);
});
