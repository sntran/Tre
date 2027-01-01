// After the monkeys there is a bed (#237): "Giờ ngủ thôi", and two children looked for it while the night passed over them.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getEntity } from '../src/core/world/state.js';
import { goalOfNow } from '../src/core/daywork.js';
import { conditionState } from '../src/core/game.js';
import { childAfter, playTo, village, flagsTo } from './lang-child.js';

test('after the monkeys: the mat and the button for the bed as in the first night, and the two wake up in the morning', () => {
  const g = childAfter('round', { grade: 0 });
  playTo(g, 'monkeys');
  // The child only reads on: no walk, and no other touch.
  for (let i = 0; i < 40 && !g.s.workState('ngu-lai'); i++) { if (g.box) g.read(); else g.run(0.5); }
  assert.equal(g.s.workState('ngu-lai')?.sits, true, 'the two are at the mat');
  g.run(12, () => g.s.action()?.act === 'rest');
  assert.deepEqual([g.s.action()?.act, g.s.action()?.icon], ['rest', 'mat']);
  // The night waits for the child: nothing goes on without the button.
  const then = g.s.state.clock.minutes;
  g.run(8);
  assert.ok(!g.done('slept'));
  assert.ok(g.s.state.clock.minutes - then < 30, 'the night does not pass');
  g.s.command({ type: 'hands' });
  g.run(1);
  const lies = ['hero', 'npc:lang-lieu'].map((id) => getEntity(g.s.state, id));
  assert.ok(lies.every((e) => e.asleep || e.lie || e.pose === 'sleep' || e.sleep), JSON.stringify(lies.map((e) => Object.keys(e))));
  g.run(20, () => g.done('slept'));
  assert.ok(g.done('slept'));
  const hour = (g.s.state.clock.minutes % 1440) / 60;
  assert.ok(hour > 5.5 && hour < 8, `the morning: ${hour}`);
  assert.ok(g.said('lang.sleep.morning'));
  g.run(1);
  assert.ok(!getEntity(g.s.state, 'hero').asleep);
  assert.equal(goalOfNow(g.data, conditionState(g.profile)).step.id, 'go');
});
test('a child who closes the game before the bed finds it again, and an old save on the hill needs no bed', () => {
  const g = childAfter('monkeys');
  assert.equal(goalOfNow(g.data, conditionState(g.profile)).step.id, 'sleep');
  playTo(g, 'slept');
  const old = village({ n: 4, clock: 4 * 1440 + 480, flags: { ...flagsTo('hill'), 'lang.slept': undefined }, at: ['nghia-linh', 29, 38] });
  assert.equal(goalOfNow(old.data, conditionState(old.profile)).step.id, 'court');
});
