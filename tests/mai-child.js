// A child in the third story (issues 243 to 249): the village of tests/lang-child.js after the end of the second story.
import assert from 'node:assert/strict';
import { village, FLAGS as LANG } from './lang-child.js';
import { getEntity } from '../src/core/world/state.js';

// The flags of the story in their order.
export const MAI = Object.freeze(['call', 'tube', 'way', 'sea', 'meal', 'rice', 'shell', 'stream', 'salt', 'night', 'birds', 'dawn', 'seeds', 'field', 'vine', 'bees', 'knock', 'sign', 'storm', 'morning', 'sail', 'ship2', 'ship3', 'trade', 'king', 'gift', 'back', 'end']);
export const GRADES = Object.freeze([0, 1, 2, 3, 4, 5]);

// A child who came so far. at: the place; clock: the hour of the ninth day.
export function maiAfter(last, { grade = 2, at = ['phu-dong', 52, 61], hour = 8, flags = {}, now = 0 } = {}) {
  const have = last ? MAI.slice(0, MAI.indexOf(last) + 1) : [];
  const all = { ...Object.fromEntries([...LANG, 'end'].map((f) => [`lang.${f}`, true])), ...Object.fromEntries(have.map((f) => [`mai.${f}`, true])), ...flags };
  const g = village({ grade, n: 9, clock: 9 * 1440 + hour * 60, flags: all, at, now });
  g.is = (flag) => Boolean(g.profile.flags[`mai.${flag}`]);
  g.thing = (id) => getEntity(g.s.state, id);
  // Only the big button: no touch on the world. Return the count of presses.
  g.button = (id, stop, { sec = 200 } = {}) => {
    let n = 0;
    for (let t = 0; t < sec && !stop(); t += 0.5) {
      if (g.box) { g.read(); continue; }
      if (g.s.action()) { g.s.command({ type: 'hands' }); n += 1; }
      g.run(0.5);
    }
    assert.ok(stop(), `the button alone at ${id}: ${JSON.stringify(g.s.workState(id))}`);
    return n;
  };
  return g;
}
// The place of a thing of a mat on the mat itself: u to the right, v down, in half blocks.
export const onMat = (g, id, centre) => {
  const e = getEntity(g.s.state, id);
  const c = g.data.world.at(centre.frame, ...centre.at);
  const [x, z] = [e.position.x - (c.x ?? c[0]) * 2, e.position.z - (c.y ?? c[1]) * 2];
  return { x, z, y: e.position.y };
};
