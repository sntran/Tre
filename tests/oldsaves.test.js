// The saves of every older version of the game (#9): tests/saves/ holds saves that the old code
// itself wrote, one or more for each version (seed 4321, the hero Mai of grade 2). Each one loads in
// the game of today with the things of the child: the flags, the goods, the skills, the seed, the
// clock, the placed things, the notebook, and a place from which the hero can walk.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { SAVE_VERSION, deserialize } from '../src/core/save.js';
import { openSpot } from '../src/core/session.js';
import { playEra } from './era.js';

const dir = new URL('./saves/', import.meta.url);
const files = readdirSync(dir).sort((a, b) => parseInt(a.slice(1), 10) - parseInt(b.slice(1), 10));
const placed = (p) => {
  const out = [];
  const add = (list) => { for (const e of list ?? []) if (e.item) out.push(e.id); };
  add(p.world?.entities);
  for (const list of Object.values(p.world?.away ?? {})) add(list);
  for (const m of Object.values(p.maps ?? {})) for (const c of Object.values(m?.chunks ?? {})) add(c.entities);
  return out.sort();
};

test('there is a save of each older version of the game', () => {
  const versions = new Set(files.map((f) => JSON.parse(readFileSync(new URL(f, dir), 'utf8')).version));
  for (let v = 1; v < SAVE_VERSION; v++) assert.ok(versions.has(v), `version ${v}`);
});

// The points inside a kept thing (a rect, an anvil, the lane of a bridge) are near the thing.
const far = (p) => {
  const out = [];
  const walk = (o, at, id) => {
    if (!o || typeof o !== 'object') return;
    const x = o.lane ?? o.x0 ?? o.x;
    const z = o.start ?? o.z0 ?? o.z;
    if (typeof x === 'number' && typeof z === 'number' && Math.hypot(x - at.x, z - at.z) > 400) out.push(id);
    for (const v of Object.values(o)) walk(v, at, id);
  };
  for (const m of Object.values(p.maps ?? {})) for (const c of Object.values(m?.chunks ?? {})) for (const e of c.entities ?? []) walk({ zone: e.zone, solid: e.solid, item: e.item }, e.position, e.id);
  return out;
};

for (const file of files) {
  test(`the save ${file} keeps the game of the child`, async () => {
    const text = readFileSync(new URL(file, dir), 'utf8');
    const old = JSON.parse(text).profile;
    const p = deserialize(text);
    for (const [k, v] of Object.entries(old.flags)) assert.deepEqual(p.flags[k], v, `flag ${k}`);
    assert.equal(p.seed, old.seed);
    assert.equal(p.hero.name, 'Mai');
    // A migration can add a field to a skill, but what the child learned stays.
    for (const [id, k] of Object.entries(old.learning.skills)) assert.deepEqual({ ...p.learning.skills[id], ...k }, p.learning.skills[id], id);
    // The coins of the first versions are bowls of rice now (#26).
    const { coin = 0, ...goods } = old.inventory;
    assert.deepEqual(p.inventory, coin ? { ...goods, rice: (goods.rice ?? 0) + coin } : goods);
    assert.deepEqual(placed(p), placed(old), 'the placed things');
    assert.deepEqual(far(p), [], 'the points of each thing stay with the thing');
    assert.deepEqual(p.notebook?.seen ?? {}, old.notebook?.seen ?? {});
    const clock = old.world?.clock?.minutes ?? old.clock?.minutes ?? 7 * 60;
    let first = null;
    const r = await playEra({
      from: text,
      turns: 3,
      onTurn: ({ session }) => {
        if (first) return;
        const h = session.state.entities.find((e) => e.id === 'hero').position;
        first = { clock: session.state.clock.minutes, at: { x: h.x / 2, y: h.z / 2 } };
        first.open = openSpot(session.tileMap, first.at);
      },
    });
    assert.ok(Math.abs(first.clock - clock) < 1, `the clock ${first.clock}, not ${clock}`);
    assert.deepEqual(first.open, first.at, 'the hero has a way out');
    const h = r.session.state.entities.find((e) => e.id === 'hero').position;
    assert.ok(Math.hypot(h.x / 2 - first.at.x, h.z / 2 - first.at.y) > 1 || r.said.length > 0, 'the hero walks or talks');
    assert.ok(!Object.keys(old.flags).some((k) => !r.session.profile.flags[k]), 'the flags stay in the game');
  });
}
