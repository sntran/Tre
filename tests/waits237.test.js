// A person with a star waits for the child (#237: "Bà walks away! I press talk and she says nothing.").
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getEntity } from '../src/core/world/state.js';
import { faceOf } from '../src/core/world/move.js';
import { childAfter, playTo, village, flagsTo } from './lang-child.js';

const far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const looksAt = (e, h) => Math.abs(((e.position.facing - faceOf(h.x - e.position.x, h.z - e.position.z) + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
// She stands for a minute, and looks at the child.
function stands(g, who) {
  const e = getEntity(g.s.state, who);
  const h = getEntity(g.s.state, 'hero').position;
  g.run(1.5);
  const at = { ...e.position };
  for (let i = 0; i < 20; i++) { if (g.box) g.read(); g.run(3); assert.ok(!e.hidden, 'the person is there'); assert.ok(far(e.position, at) < 2, `${who} walked ${far(e.position, at)} half blocks`); }
  assert.ok(looksAt(e, h) < 0.3, `looks at the child: ${looksAt(e, h)}`);
}
test('bà meets the child at the landing, and the star is on her: she does not walk away', () => {
  const g = childAfter('choice');
  playTo(g, 'back');
  g.run(20, () => g.lands > 0);
  for (let i = 0; i < 20 && !g.done('given'); i++) { if (g.box) g.read(); else g.run(0.5); }
  for (let i = 0; i < 12 && g.box; i++) g.read();
  delete g.profile.flags['lang.given']; // the star stays on her: the child did not take the seeds
  stands(g, 'npc:grandma');
});
for (const hour of [8, 11, 14]) test(`at ${hour} o'clock bà has the star at the house, and she looks at the child`, () => {
  const g = village({ grade: 0, n: 4, clock: 4 * 1440 + hour * 60, flags: flagsTo('back'), at: ['phu-dong', 12, 29] });
  g.run(3);
  stands(g, 'npc:grandma');
});
test('a person with a star whom the day calls away waits too, and goes when the child is far', () => {
  const g = village({ n: 4, clock: 4 * 1440 + 11 * 60, flags: flagsTo('back'), at: ['phu-dong', 12, 29] });
  const e = getEntity(g.s.state, 'npc:grandma');
  const place = { ...e.schedule.spot };
  e.schedule.spot = { x: place.x + 30, z: place.z }; // her day calls her to another place
  g.run(6, () => false);
  assert.ok(far(e.position, place) < 3);
  const h = getEntity(g.s.state, 'hero').position;
  h.z += 24;
  g.run(12);
  assert.ok(far(e.position, place) > 10, 'her day goes on');
});
