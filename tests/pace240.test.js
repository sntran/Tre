// The picture gets simpler by itself on a slow tablet (#240), and never with fewer things of a work.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createPace, PACE, PICTURES } from '../src/core/pace.js';

const run = (p, ms, seconds) => { const out = []; for (let t = 0; t < seconds * 1000; t += ms) { const r = p.frame(ms); if (r !== null) out.push(r); } return out; };

test('a slow tablet gets a simpler picture within a few seconds, step by step, and a fast one never', () => {
  const slow = createPace();
  assert.deepEqual(run(slow, 60, 4.2), [1]);
  assert.deepEqual(run(slow, 55, 10), [2]);
  assert.deepEqual(run(slow, 100, 60), [], 'there is no simpler one');
  const good = createPace();
  assert.deepEqual(run(good, 1000 / 30, 300), []);
  assert.equal(good.level, 0);
});

test('a load, a page that was away, and one slow moment change nothing', () => {
  const p = createPace();
  for (let i = 0; i < 30; i++) { p.frame(4000); run(p, 20, 1); }
  assert.equal(p.level, 0);
  run(p, 20, 3);
  for (let i = 0; i < 6; i++) p.frame(120); // a print of a card
  run(p, 20, 3);
  assert.equal(p.level, 0);
});

test('the picture comes back one time when the device is fast again, and it does not go up and down', () => {
  const p = createPace(2);
  assert.deepEqual(run(p, 16, PACE.long - 8), []);
  assert.deepEqual(run(p, 16, 16), [1]);
  assert.deepEqual(run(p, 16, 300), [], 'one time in a visit');
  assert.deepEqual(run(p, 60, 5), [2]);
});

test('a bad note of the last visit is no level', () => {
  for (const bad of [null, undefined, 'x', -3, NaN, {}]) assert.equal(createPace(bad).level, 0);
  assert.equal(createPace(9).level, PACE.top);
});

test('a simple picture takes dots, shadows, and plants of the fields, and nothing of a work', () => {
  assert.equal(PICTURES.length, PACE.top + 1);
  for (const o of PICTURES) assert.deepEqual(Object.keys(o).sort(), ['dots', 'flies', 'plants', 'shadows']);
  PICTURES.slice(1).forEach((o, i) => { assert.ok(o.dots < PICTURES[i].dots && o.plants < PICTURES[i].plants); assert.ok(o.dots >= 1 && o.plants > 0); });
  const src = (f) => readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8');
  // The shadow of the hero and of each thing to touch stays, and only the seedlings of the fields (no entity of the world) are fewer.
  assert.match(src('render/figure3d.js'), /\(allShadows \|\| f\.control \|\| glow\)/);
  assert.match(src('render/voxel.js'), /if \(m\.material === seedMat\) m\.count = plantsOf\(m\)/);
});
