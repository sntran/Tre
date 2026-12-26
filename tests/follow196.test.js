// The view follows the hero, also at the gallop of Nghé (#196: on a phone the hero rode out of the
// picture, because the view was five blocks behind).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { followFocus, viewSize } from '../src/world/view.js';

// The hero goes along x at the speed (blocks a second) for 4 s; return the most that the view is behind.
function most(speed, dt) {
  let focus = { x: 0, z: 0 };
  let last = { x: 0, z: 0 };
  let far = 0;
  for (let t = 0; t < 4; t += dt) {
    const now = { x: last.x + speed * dt, z: 0 };
    focus = followFocus(focus, last, now, dt);
    last = now;
    far = Math.max(far, now.x - focus.x);
  }
  return far;
}

test('at each speed up to the gallop, the hero stays near the middle of a phone, at 60 and at 20 pictures a second', () => {
  const half = (viewSize(390, 844, 0).h * 390) / 844 / 2;
  for (const dt of [1 / 60, 1 / 20]) {
    for (const speed of [3, 5, 8, 14, 20, 25]) assert.ok(most(speed, dt) < half * 0.4, `${speed} blocks a second, ${dt.toFixed(3)} s: ${most(speed, dt).toFixed(2)} of ${half.toFixed(2)}`);
  }
});

test('to another place (a jump of the hero, or a work that ends), the view goes with an ease', () => {
  const next = followFocus({ x: 0, z: 0 }, { x: 0, z: 0 }, { x: 30, z: 0 }, 1 / 60);
  assert.ok(next.x > 0 && next.x < 4);
  const first = followFocus({ x: 0, z: 0 }, null, { x: 6, z: 0 }, 1 / 60);
  assert.ok(first.x > 0 && first.x < 1);
});
