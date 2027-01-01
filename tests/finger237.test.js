// The finger and the thing are at one place, in each work that takes a pull along a way (#237). The furrows of the seed bed
// lie on a bank of mud, over the ground, and the grains fell 50 pixels beside the finger.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createTable } from '../src/works/table.js';
import { matPoint, viewCamera, fingerWay } from '../src/world/hit.js';
import { SCREENS } from '../tools/robot/taps.mjs';
import { createWorldState, getEntity, addEntity } from '../src/core/world/state.js';
import { childAfter, alongFurrow } from './lang-child.js';

// The child with the seed bed open. cut: the rice is gold.
function bed(cut) {
  const g = cut ? childAfter('end', { tet: { lua: { day: -2 } } }) : childAfter('given');
  const [x, y] = g.data.world.at('phu-dong', 12.5, 42.5);
  for (let i = 0; i < 200 && !g.s.workState('gieo-thoc'); i++) {
    if (g.box) g.read();
    else if (/^(sow|cut)$/.test(g.s.action()?.act)) g.s.command({ type: 'hands' });
    else if (!getEntity(g.s.state, 'hero').route) g.s.command({ type: 'tap', target: g.s.targetAt(x, y) });
    g.run(0.5);
  }
  g.run(0.5);
  return g;
}
for (const cut of [false, true]) {
  test(`${cut ? 'the cut of the gold rice' : 'the seeds'}: a finger on the drawn furrow, and 10 pixels beside it, does this furrow and no other one`, () => {
    for (const size of SCREENS) for (const off of [[0, 0], [0, -10], [0, 10], [-10, 0], [10, 0]]) {
      const g = bed(cut);
      const left = () => g.s.workState('gieo-thoc')?.left ?? [];
      assert.equal(left().length, 9);
      for (const r of [0, 1]) {
        alongFurrow(g, r, { size, off });
        assert.deepEqual(left().filter((id) => id[1] <= r), [], `${size.width} pixels, ${off} beside: furrow ${r}`);
        assert.equal(left().length, 9 - 3 * (r + 1), `${size.width} pixels, ${off} beside: no other furrow`);
      }
    }
  });
}

test('a quick finger with only two events of the screen still does the whole furrow, with its first place', () => {
  const g = bed(false);
  assert.deepEqual(fingerWay(null, { x: 1, y: 2 }), [{ x: 1, y: 2 }]);
  const way = fingerWay({ x: 0, y: 0 }, { x: 30, y: 40 });
  assert.deepEqual(way.at(-1), { x: 30, y: 40 });
  for (const [i, q] of way.entries()) { const o = way[i - 1] ?? { x: 0, y: 0 }; assert.ok(Math.hypot(q.x - o.x, q.y - o.y) <= 8); }
  const left = () => g.s.workState('gieo-thoc')?.left ?? [];
  alongFurrow(g, 0, { quick: true });
  assert.deepEqual(left().filter((id) => id[1] === '0'), []);
  assert.equal(left().length, 6);
  // The view uses this way, from the place where the finger went down.
  assert.match(readFileSync(new URL('../src/ui/village.js', import.meta.url), 'utf8'), /function pullOn\(p\)[\s\S]{0,400}fingerWay\(workPull, p\)/);
});

// The law for each work of today and of later: whatever the height of a thing, the work gets the place of the thing that
// the finger is on, in each direction of the view.
test('a work gets the place of the thing under the finger, at each height and in each direction', () => {
  for (const turn of [0, 1, 2, 3]) for (const up of [0, 0.7, 1.6, 3]) for (const size of SCREENS) {
    const az = Math.PI / 4 + (turn * Math.PI) / 2;
    const state = createWorldState();
    addEntity(state, { id: 'hero', position: { x: 0, y: 0, z: 0, facing: 0 } });
    const ctx = { world: () => state, hero: () => getEntity(state, 'hero'), view: () => az, at: () => ({ x: 50, y: 50 }), env: () => ({ groundY: () => 4 }), add: (e) => addEntity(state, e), emit() {}, command() {}, callout() {}, goTo() {}, voice: () => false, profile: {} };
    const table = createTable(ctx, { id: 'test', person: 'npc:none', child: [0, 6], host: [4, 6], centre: { frame: 'x', at: [0, 0] } });
    table.open();
    const got = [];
    table.begin({ key: 'way', spots: () => [{ id: 'way', u: 0, v: 0, up, r: 3, fixed: true }], drag(id, p) { got.push(p); return true; }, pull(id, from, to) { got.push(from, to); return true; }, press() {} });
    const o = table.at(0, 0);
    const cam = viewCamera({ focus: { x: o.x / 2, y: o.y / 2, z: o.z / 2 }, az, ...size });
    for (const [u, v] of [[0, 0], [2, -1], [-3, 2]]) {
      const q = table.at(u, v, up);
      const p = matPoint(cam.project(q.x / 2, q.y / 2, q.z / 2), cam, table.targets()[0].floor);
      got.length = 0;
      table.drag('way', p);
      table.touch('way', { at: p, drop: p });
      assert.equal(got.length, 3);
      for (const [a, b] of got) assert.ok(Math.hypot(a - u, b - v) < 0.05, `up ${up}, turn ${turn}: [${a.toFixed(2)}, ${b.toFixed(2)}] for [${u}, ${v}]`);
    }
  }
});
