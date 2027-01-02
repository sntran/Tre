// The trade on the sand, and the island that fills (issue 248).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { maiAfter, GRADES } from './mai-child.js';
import { TRADE, TRADES, PRICE, rowsOf } from '../src/stories/mai-an-tiem/trade.js';
import { MEAL } from '../src/stories/mai-an-tiem/meal.js';
import { ISLAND, GOT } from '../src/stories/mai-an-tiem/places.js';
import { WANTS, TRADE_THINGS } from '../src/world/tradethings.js';

const LAST = ['sail', 'ship2', 'ship3'];
function open(visit, grade) {
  const g = maiAfter(LAST[visit], { grade, at: [ISLAND, 64, 66], hour: 9 });
  g.meet('npc:chu-lai', () => g.s.workState(TRADE));
  g.run(0.5);
  return g;
}
const upTo = (g, key, sec = 40) => { for (let t = 0; t < sec && g.s.workState(TRADE)?.key !== key; t += 0.25) g.run(0.25); assert.equal(g.s.workState(TRADE)?.key, key); };
const pull = (g, id, to) => { const [a, b] = [g.thing(`${TRADE}:${id}`).position, g.thing(`${TRADE}:${to}`).position]; g.s.command({ type: 'tap', target: { work: id, at: { x: a.x, z: a.z }, drop: { x: b.x, z: b.z } } }); g.run(0.6); };
const have = (g) => WANTS.filter((w) => g.is(GOT(w).slice(4)));
// (the flags of GOT start with 'mai.', and g.is adds it)
// The number of the things in a row of the mat, as one sees them.
const seen = (g, i) => { const e = g.thing(`${TRADE}:beside${i}`); return e ? Number(e.look.split(':')[2]) : 0; };

test('the rounds are the ones of the plan', () => {
  const [k, one, two, three, four, five] = TRADES;
  assert.ok(k.every((r) => r.per === 2), 'K: two tubes beside each fruit');
  assert.deepEqual([one[0].per, one[0].fruits], [2, 3]);
  assert.deepEqual(two.map((r) => r.per), [2, 5, 10], 'grade 2 counts in steps');
  assert.ok(two.every((r) => r.units[0] === r.per));
  assert.deepEqual([three[0].per, three[0].fruits], [6, 4]);
  assert.ok(three[1].turn, 'grade 3 turns the question round');
  assert.equal(PRICE.vai, 2 * PRICE.ga, 'a cloth costs two hens');
  assert.deepEqual(four[2].wants, ['vai', 'ga', 'ga']);
  assert.ok(five[2].table.includes(7), 'a ship asks for a number that is not in the table');
  for (const rounds of TRADES) for (const r of rounds) {
    const need = r.turn ? r.fruits - 1 : r.table ? Math.max(...rowsOf(r).map((x) => x.need - x.has)) : rowsOf(r).reduce((a, x) => a + x.need - x.has, 0);
    assert.ok(need > 0 && need <= 40, `${need} things are in reach of the hand`);
  }
});

test('the first row shows the price, in things', () => {
  for (const grade of GRADES) for (let visit = 0; visit < 3; visit++) {
    const r = rowsOf(TRADES[grade][visit])[0];
    assert.ok(r.need && r.has === r.need, `grade ${grade}, ship ${visit}`);
  }
  const g = open(0, 3);
  assert.equal(seen(g, 0), 6);
});

test('too little: the man asks for more, and what lies there stays', () => {
  const g = open(0, 1);
  upTo(g, 'take');
  pull(g, 'one', 'board');
  g.run(0.5);
  pull(g, 'board', 'left1');
  g.run(2);
  assert.ok(g.said('mai.trade.short') > 0);
  assert.equal(seen(g, 1), 1, 'one tube lies beside the second fruit');
  upTo(g, 'take');
  assert.equal(g.s.workState(TRADE).tries, 1);
  assert.equal(g.is('mai.ship2'), false);
});

test('too much: the people of the ship laugh, and the rest goes back', () => {
  const g = open(0, 1);
  upTo(g, 'take');
  for (let i = 0; i < 6; i++) { pull(g, 'one', 'board'); g.run(0.3); }
  assert.equal(g.s.workState(TRADE).took, 6);
  pull(g, 'board', 'left1');
  g.run(3.5);
  assert.ok(g.said('mai.trade.over') > 0);
  assert.deepEqual([seen(g, 0), seen(g, 1), seen(g, 2)], [2, 2, 2], 'each fruit has its two tubes, and no more');
});

test('in grade 4 the things show that a cloth costs six fruits', () => {
  const g = open(1, 4);
  upTo(g, 'take');
  assert.match(g.thing(`${TRADE}:hens1`).look, /ga-xep:2/, 'two hens lie beside the cloth');
  assert.equal(seen(g, 0), 3);
  g.work(TRADE, () => g.s.workState(TRADE)?.key === 'want', { sec: 60 });
  assert.equal(g.is(GOT('ga').slice(4)), false, 'the child has chosen nothing yet');
});

test('in grade 5 the table grows row by row, and the last ship asks for seven', () => {
  const g = open(2, 5);
  upTo(g, 'take');
  assert.ok(g.said('mai.trade.ask.table') > 0);
  assert.equal(seen(g, 4), 0);
  g.work(TRADE, () => g.s.workState(TRADE)?.key === 'want', { sec: 60 });
  assert.deepEqual(g.s.workState(TRADE).rows.map(([has]) => has), [3, 6, 15, 30, 21]);
});

test('after three ships the family has all six things, they stand on the land, and the order is the one of the child', () => {
  for (const grade of [0, 3, 5]) {
    const g = open(0, grade);
    g.work(TRADE, () => g.s.workState(TRADE)?.key === 'want', { sec: 90 });
    // The child takes the last two pictures first.
    for (const w of ['thuyen', 'ga']) { for (let i = 0; i < 2; i++) { g.s.command({ type: 'tap', target: { work: `want-${w}` } }); g.run(0.6); } g.run(1); }
    assert.deepEqual(have(g), ['ga', 'thuyen']);
    for (const [flag, n] of [['ship2', 2], ['ship3', 4], ['trade', 6]]) {
      if (n > 2) g.meet('npc:chu-lai', () => g.s.workState(TRADE));
      for (let i = 0; i < 4 && !g.is(flag); i++) { const id = g.s.workState(TRADE) ? TRADE : MEAL; g.work(id, () => g.is(flag) || !g.s.workState(id), { sec: 300 }); g.run(1); }
      assert.ok(g.is(flag), `${grade}: ${flag}`);
      assert.equal(have(g).length, n);
      g.run(2);
      for (const w of WANTS) assert.equal(g.s.state.entities.some((e) => e.id.startsWith(`mai:got-${w}`)), g.is(GOT(w).slice(4)), `${w} stands on the land when the family has it`);
    }
    assert.ok(g.said('mai.trade.court') > 0, 'the man tells what people say at the court');
    assert.ok('mai:court' in g.profile.notebook.seen, 'and the page of the court is in the notebook');
  }
});

test('with the big button only, the trade goes to its end at each grade', () => {
  for (const grade of GRADES) { const g = open(2, grade); g.button(TRADE, () => g.is('trade'), { sec: 300 }); assert.ok(g.is('trade')); }
});

test('the looks show the number that they name', () => {
  for (const [look, part] of [['ong-xep', 'a'], ['dua-xep', 's'], ['ga-xep', 'k']]) for (const n of [1, 2, 5, 7, 10]) assert.equal(TRADE_THINGS[look](n).parts.filter((p) => new RegExp(`^t\\d+${part}$`).test(p.name)).length, n);
});
