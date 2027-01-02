// In each work on the island, and at the tube, the bars of a wide screen cover no face (issues 243 to 249). The view counted
// from its first point, and that point was over the ground: so the picture was too low, and the king had no face when he said sorry.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { maiAfter } from './mai-child.js';
import { matFrame, VIEW } from '../src/world/view.js';

const [W, H, BAR] = [900, 680, 60]; // points: the screen of a small tablet, and the bars at its top
const TALL = 6.2; // half blocks: a person with the hair
const SMALL = 4.6; // and Sò
const WORKS = [
  ['call', 'npc:fisher', 9, ['phu-dong', 52, 61]], ['sea', 'npc:an-tiem', 20], ['meal', 'npc:mai-co', 9], ['stream', 'npc:so', 18], ['dawn', 'npc:an-tiem', 9], ['seeds', 'npc:an-tiem', 9],
  ['field', 'npc:an-tiem', 9], ['vine', 'npc:so', 9], ['bees', 'npc:an-tiem', 9], ['knock', 'npc:an-tiem', 10], ['sign', 'npc:an-tiem', 16], ['storm', 'npc:so', 7], ['morning', 'npc:so', 9], ['sail', 'npc:chu-lai', 9], ['trade', 'npc:so', 9],
];
// The top of a point on the screen, in points from the upper edge.
function topOf(f, p) {
  const e = VIEW.elevation;
  const away = -((p.x / 2 - f.focus.x) + (p.z / 2 - f.focus.z)) * Math.SQRT1_2;
  return H / 2 - (away * Math.sin(e) + (p.y / 2 - f.focus.y - 1.5) * Math.cos(e)) * (H / f.h);
}
const leftOf = (f, p) => W / 2 + ((p.x / 2 - f.focus.x) - (p.z / 2 - f.focus.z)) * Math.SQRT1_2 * (H / f.h);

for (const [last, who, hour, at = ['nga-son', 60, 60]] of WORKS) {
  test(`after "${last}" each person of the work has a face on a wide screen`, () => {
    const g = maiAfter(last, { grade: 3, at, hour });
    g.meet(who, () => g.s.matView());
    g.run(2);
    const f = matFrame(g.s.matView().map((p) => ({ x: p.x / 2, y: p.y / 2, z: p.z / 2 })), { az: Math.PI / 4, width: W, height: H });
    let n = 0;
    for (const e of g.s.state.entities) {
      if (!e.id.startsWith('npc:') || e.hidden || !e.position) continue;
      const [x, feet] = [leftOf(f, e.position), topOf(f, e.position)];
      if (x < 20 || x > W - 20 || feet < BAR + 40 || feet > H) continue; // not in the picture
      n += 1;
      const head = topOf(f, { ...e.position, y: e.position.y + (e.id === 'npc:so' ? SMALL : TALL) });
      assert.ok(head >= BAR, `${e.id}: the head is at ${head.toFixed(0)}`);
    }
    assert.ok(n, 'nobody is in the picture');
  });
}
