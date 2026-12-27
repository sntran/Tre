// The hero between two boxes that stand close (#203: between the trough and the jar of the smith, the walk
// went around the trough on the side that the jar closes, and the button "put into the fire" did nothing).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { runHeadless } from './story-run.js';
import { STEP } from './restless.js';
import { addEntity, getEntity } from '../src/core/world/state.js';

// The boxes of the forge, from the place of the hero (half blocks).
const BOXES = [{ x0: -4.57, x1: -0.97, z0: -1.55, z1: 0.45 }, { x0: 0.18, x1: 1.78, z0: -1.4, z1: -0.9 }];
const SIDES = { west: [-12, -3], north: [0.5, -12], 'north-west': [-10, -10], east: [10, -3] };

test('from the corner between two boxes, the hero comes to each side', async () => {
  let session = null;
  await runHeadless({ name: 'corner-203', profile: { name: 'An', grade: 4, lang: 'vi', seed: 7, flags: { 'intro.seen': true, 'prologue.started': true } }, clock: 600, steps: [{ wait: 1 }] }, { onSession: (x) => { session = x; } });
  const hero = getEntity(session.state, 'hero');
  const free = (x, y) => session.tileMap.walkable(x, y) && !session.state.entities.some((e) => e.solid && e.position && Math.hypot(e.position.x / 2 - x, e.position.z / 2 - y) < 2);
  const cx = Math.floor(hero.position.x / 2);
  const cy = Math.floor(hero.position.z / 2);
  // Open ground of 15 by 11 cells near the start.
  let at = null;
  for (let r = 0; r < 90 && !at; r++) for (let a = 0; a < 48 && !at; a++) {
    const [x, y] = [Math.round(cx + r * Math.cos((a * Math.PI) / 24)), Math.round(cy + r * Math.sin((a * Math.PI) / 24))];
    let all = true;
    for (let i = -7; i <= 7 && all; i++) for (let j = -7; j <= 3 && all; j++) all = free(x + i, y + j);
    if (all) at = { x: x * 2 + 0.77, z: y * 2 + 1.15 };
  }
  assert.ok(at, 'open ground');
  BOXES.forEach((b, i) => addEntity(session.state, { id: `box:test:${i}`, keep: true, position: { x: at.x + (b.x0 + b.x1) / 2, y: hero.position.y, z: at.z + (b.z0 + b.z1) / 2 }, solid: { rect: { x0: at.x + b.x0, x1: at.x + b.x1, z0: at.z + b.z0, z1: at.z + b.z1 } } }));
  const bad = [];
  for (const [side, [dx, dz]] of Object.entries(SIDES)) {
    Object.assign(hero.position, { x: at.x, z: at.z });
    delete hero.route;
    const to = { x: (at.x + dx) / 2, y: (at.z + dz) / 2 };
    session.command({ type: 'tap', target: { ground: { ...to, h: 0, thing: false, object: null } } });
    for (let i = 0; i < 12 / STEP; i++) {
      session.step();
      session.events();
    }
    const left = Math.hypot(hero.position.x / 2 - to.x, hero.position.z / 2 - to.y);
    if (left > 1.5) bad.push(`${side}: ${left.toFixed(1)} blocks before the place`);
  }
  assert.deepEqual(bad, []);
});
