// A walk that ends beside a box (a bed of herbs, a mat): the hero comes there and does not go to and fro at the corner
// (#237: the walk to the healer stopped there, and the press was lost).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { route } from '../src/core/world/systems/route.js';

const STEP = 1 / 30;
const SPEED = 6; // half blocks in a second
// The box is 4 wide and 1.5 deep. The last point is beside the box, where the body of the hero just does not touch it.
const BOX = { x0: 0, x1: 4, z0: 0, z1: 1.5 };
const PLACES = {
  east: { from: { x: 5, z: 4 }, to: { x: 4.9, z: 0.2 } },
  west: { from: { x: -1, z: 4 }, to: { x: -0.9, z: 0.2 } },
  south: { from: { x: 7, z: 2.5 }, to: { x: 0.8, z: 2.4 } },
  north: { from: { x: 7, z: -1 }, to: { x: 0.8, z: -0.9 } },
};
for (const [side, { from, to }] of Object.entries(PLACES)) {
  test(`a walk to a point at the ${side} side of a box comes there`, () => {
    const hero = { id: 'hero', position: { ...from, y: 0, facing: 0 }, route: { points: [{ ...to }], token: 1, near: null } };
    const world = { entities: [hero, { id: 'bed', position: { x: 0, y: 0, z: 0 }, solid: { rect: BOX } }], events: [], paused: false };
    let way = 0;
    for (let i = 0; i < 4 / STEP && hero.route; i++) {
      route(world, STEP);
      const { intent } = hero;
      if (!intent) break;
      const p = hero.position;
      p.x += intent.dx * (intent.strength ?? 1) * SPEED * STEP;
      p.z += intent.dz * (intent.strength ?? 1) * SPEED * STEP;
      way += Math.hypot(intent.dx, intent.dz) * (intent.strength ?? 1) * SPEED * STEP;
    }
    assert.deepEqual(world.events.map((e) => e.type), ['arrived']);
    const line = Math.hypot(to.x - from.x, to.z - from.z);
    assert.ok(way <= line + 0.5, `the way is straight: ${way.toFixed(1)} of ${line.toFixed(1)}`);
  });
}

// The mat and the heap of the rods of the teacher (#241), and a point in the heap: nobody can come there. The walk must end.
test('a walk to a point in a box ends, also in a narrow way between two boxes', () => {
  const hero = { id: 'hero', position: { x: 4.48, z: 5.02, y: 0, facing: 0 }, motion: { vx: 0, vz: 0 }, route: { points: [{ x: 8.9, z: 6.7 }], token: 1, near: null, straight: 1, turn: { id: 'heap', side: 'west', d: -1 } } };
  const world = { entities: [hero, { id: 'mat', position: { x: 0, y: 0, z: 0 }, solid: { rect: { x0: 0.1, x1: 8.3, z0: 0.1, z1: 3.82 } } }, { id: 'heap', position: { x: 7, y: 0, z: 8 }, solid: { rect: { x0: 5.55, x1: 9.65, z0: 6.05, z1: 10.15 } } }], events: [], paused: false };
  const boxes = world.entities.slice(1).map((e) => e.solid.rect);
  const v = { x: 0, z: 0 };
  let seconds = 0;
  for (; seconds < 20 && hero.route; seconds += STEP) {
    route(world, STEP);
    const { intent } = hero;
    if (!intent) break;
    // The body needs some time to turn around, as in the game.
    v.x += (intent.dx * 8 - v.x) * 0.25;
    v.z += (intent.dz * 8 - v.z) * 0.25;
    // A box stops the body, as in the game.
    for (const a of ['x', 'z']) {
      const q = { ...hero.position, [a]: hero.position[a] + v[a] * STEP };
      if (boxes.some((b) => q.x > b.x0 - 0.85 && q.x < b.x1 + 0.85 && q.z > b.z0 - 0.85 && q.z < b.z1 + 0.85)) v[a] = 0;
      else hero.position[a] = q[a];
    }
  }
  assert.deepEqual(world.events.map((e) => e.type), ['stuck'], `after ${seconds.toFixed(1)} s`);
});
