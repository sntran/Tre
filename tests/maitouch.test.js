// The third story for a child who touches and never pulls (issues 243 to 249): a touch on a thing, and a touch on the place
// where it goes. Before, the second touch did nothing on a bed or on a tray, and the child was there for ever.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { maiAfter } from './mai-child.js';
import { RICE } from '../src/stories/mai-an-tiem/rice.js';
import { MEAL } from '../src/stories/mai-an-tiem/meal.js';
import { FIELD_WORK } from '../src/stories/mai-an-tiem/field.js';
import { MORNING } from '../src/stories/mai-an-tiem/after.js';
import { TRADE } from '../src/stories/mai-an-tiem/trade.js';
import { KINGS } from '../src/stories/mai-an-tiem/king.js';

// The touches of this child until stop(); return the most touches in a row that changed nothing.
function touches(g, ids, stop, sec = 400) {
  const now = () => ids.find((id) => g.s.workState(id));
  const look = () => JSON.stringify([now(), now() && g.s.workState(now()), g.s.workHand(), g.heard.filter((e) => e.type === 'callout').length]);
  let [idle, worst] = [0, 0];
  for (let t = 0; t < sec && !stop(); t += 0.9) {
    if (g.box) { g.read(); continue; }
    const h = now() && g.s.workHand();
    if (!h) { g.run(0.9); continue; }
    const was = look();
    if (h.press) { if (g.s.action()) g.s.command({ type: 'hands' }); g.run(0.9); continue; }
    g.s.command({ type: 'tap', target: { work: h.id } });
    g.run(0.9);
    if (look() === was && h.drop) {
      const place = g.s.workTargets().filter((s) => s.id !== h.id).map((s) => ({ id: s.id, d: Math.hypot(s.at.x - h.drop.x, s.at.z - h.drop.z) })).sort((a, b) => a.d - b.d)[0];
      // A post of a bed has no place of its own: a second touch moves it by one step.
      g.s.command({ type: 'tap', target: { work: place?.d < 2.5 ? place.id : h.id } });
      g.run(0.9);
    }
    idle = look() === was ? idle + 1 : 0;
    worst = Math.max(worst, idle);
  }
  assert.ok(stop(), `${now()} ${JSON.stringify(now() && g.s.workState(now()))} ${JSON.stringify(g.s.workHand())}`);
  return worst;
}

const PLAYS = [
  ['rice', 'meal', 'npc:mai-co', 9, [RICE, MEAL], [0, 3, 4, 5]],
  ['field', 'seeds', 'npc:an-tiem', 9, [FIELD_WORK], [1, 2, 3, 4, 5]],
  ['morning', 'storm', 'npc:so', 7, [MORNING, MEAL], [1, 3, 5]],
  ['trade', 'ship3', 'npc:chu-lai', 9, [TRADE], [0, 4, 5]],
  ['king', 'trade', 'npc:so', 9, [KINGS], [1, 3]],
];
for (const [flag, last, who, hour, ids, grades] of PLAYS) {
  for (const grade of grades) {
    test(`with touches only, grade ${grade} comes to the end of "${flag}"`, () => {
      const g = maiAfter(last, { grade, at: ['nga-son', 60, 60], hour });
      g.meet(who, () => ids.some((id) => g.s.workState(id)));
      assert.ok(touches(g, ids, () => g.is(flag)) < 3, 'three touches in a row did nothing');
    });
  }
}

test('a touch on a heap brings one to the tray at once, and a touch on the tray does not take one away', () => {
  const g = maiAfter('storm', { grade: 3, at: ['nga-son', 60, 60], hour: 7 });
  g.meet('npc:so', () => g.s.workState(MORNING));
  touches(g, [MORNING], () => g.s.workState(MORNING)?.key === 'take');
  const took = () => g.s.workState(MORNING).took;
  for (const n of [1, 2, 3]) { g.s.command({ type: 'tap', target: { work: 'one' } }); g.run(0.9); assert.equal(took(), n); }
  g.s.command({ type: 'tap', target: { work: 'board' } });
  g.run(0.9);
  assert.equal(took(), 3);
  g.s.command({ type: 'tap', target: { work: 'one' } });
  g.run(0.9);
  assert.equal(took(), 4, 'after the tray, the heap still brings one');
});
