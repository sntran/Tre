// The index of the world (#226): it finds each entity as a search through the whole list does, after each kind of change.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createWorldState, addEntity, removeEntity, getEntity, query } from '../src/core/world/state.js';
import { createRng } from '../src/core/rng.js';
import { rayHits } from '../src/world/fade.js';

test('the index finds what a search through the list finds, after many changes of each kind', () => {
  const w = createWorldState({ seed: 1 });
  const rng = createRng(3);
  const ids = Array.from({ length: 24 }, (_, i) => `thing:${i}`);
  const search = (id) => w.entities.find((e) => e.id === id) ?? null;
  const seen = new Set();
  for (let k = 0; k < 4000; k++) {
    const id = rng.pick(ids);
    const was = search(id);
    const what = rng.pick(['add', 'add', 'remove', 'push', 'splice', 'filter']);
    if (what === 'add' && was) assert.throws(() => addEntity(w, { id }), /already/);
    else if (what === 'add') assert.equal(addEntity(w, { id, ...(k % 2 ? { item: {} } : {}) }), search(id));
    else if (what === 'remove') assert.equal(removeEntity(w, id), was);
    // Changes with no function of the world, as a load of a save makes them.
    else if (what === 'push' && !was) w.entities.push({ id });
    else if (what === 'splice' && was) w.entities.splice(w.entities.indexOf(was), 1);
    else if (what === 'filter') w.entities = w.entities.filter((e) => e.id !== id);
    seen.add(`${what} ${Boolean(was)}`);
    for (const x of ids) assert.equal(getEntity(w, x), search(x), `step ${k}, ${what}: ${x}`);
    assert.deepEqual(query(w, 'item'), w.entities.filter((e) => e.item !== undefined));
  }
  assert.equal(seen.size, 10, 'each change, with the thing there and not there');
  assert.equal(getEntity(w, 'nothing'), null);
  assert.equal(getEntity(w, undefined), null);
});

test('the index is no part of the world: a copy of the world has its own things', () => {
  const w = createWorldState({ seed: 1 });
  addEntity(w, { id: 'hero', position: { x: 1 } });
  assert.ok(getEntity(w, 'hero'));
  const copy = structuredClone(w);
  assert.deepEqual(Object.keys(copy), Object.keys(createWorldState({ seed: 1 })));
  assert.equal(getEntity(copy, 'hero'), copy.entities[0]);
  assert.notEqual(getEntity(copy, 'hero'), getEntity(w, 'hero'));
});

test('a ray crosses a box: in each direction, along an axis, from inside, and not behind the start', () => {
  const box = { x0: 2, x1: 4, y0: 0, y1: 2, z0: 2, z1: 4 };
  assert.ok(rayHits(box, { x: 3, y: 1, z: 0 }, { x: 0, y: 0, z: 1 }));
  assert.ok(!rayHits(box, { x: 3, y: 1, z: 0 }, { x: 0, y: 0, z: -1 }), 'behind the start');
  assert.ok(!rayHits(box, { x: 1, y: 1, z: 0 }, { x: 0, y: 0, z: 1 }), 'beside the box');
  assert.ok(rayHits(box, { x: 3, y: 1, z: 3 }, { x: 0.6, y: 0.8, z: 0 }), 'from inside');
  // Random rays against small steps along the ray.
  const rng = createRng(5);
  let hits = 0;
  for (let k = 0; k < 1200; k++) {
    const o = { x: rng.next() * 8 - 1, y: rng.next() * 5 - 1, z: rng.next() * 8 - 1 };
    const [a, b] = [rng.next() * Math.PI * 2, rng.next() * Math.PI - Math.PI / 2];
    const d = { x: Math.cos(b) * Math.cos(a), y: Math.sin(b), z: Math.cos(b) * Math.sin(a) };
    let deep = false; // well in the box
    let near = false; // near the box
    for (let t = 0.3; t < 16; t += 0.02) {
      const out = Math.max(box.x0 - o.x - d.x * t, o.x + d.x * t - box.x1, box.y0 - o.y - d.y * t, o.y + d.y * t - box.y1, box.z0 - o.z - d.z * t, o.z + d.z * t - box.z1);
      if (out < 0) deep = true;
      if (out < 0.03) near = true;
    }
    if (deep) { hits += 1; assert.ok(rayHits(box, o, d), `ray ${k}`); }
    if (!near) assert.ok(!rayHits(box, o, d), `ray ${k} is outside`);
  }
  assert.ok(hits > 60, `${hits} rays`);
});
