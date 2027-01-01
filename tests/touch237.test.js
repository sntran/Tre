// A touch on a person never does nothing (#237): a child of K, on the day after the sowing, touched bà at the river again and
// again. The big button had the thing beside her, and nobody answered.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { childAfter } from './lang-child.js';

test('the second touch on bà beside the hero is the talk, also by day and with no press of the button', () => {
  const g = childAfter('seed', { grade: 0 });
  g.s.state.clock.minutes = Math.floor(g.s.state.clock.minutes / 1440) * 1440 + 600;
  const touch = () => { g.s.command({ type: 'tap', target: { person: 'npc:grandma' } }); for (let i = 0; i < 20 && !g.box; i++) g.run(0.5); };
  touch();
  assert.equal(g.box, null, 'the first touch walks to her and shows the button');
  assert.equal(g.s.action()?.target, 'npc:grandma');
  touch();
  assert.equal(g.box?.textKey, 'dlg.lang.tet.n1');
});
