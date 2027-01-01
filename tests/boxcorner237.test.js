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
