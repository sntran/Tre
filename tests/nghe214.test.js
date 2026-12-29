// Nghé stays out of each thing that the hero cannot walk through (#214): a stone of the ford, the boat, and the
// stairs of the village hall.
import test from 'node:test';
import assert from 'node:assert/strict';
import { runHeadless } from './story-run.js';
import { STEP } from '../src/core/story.js';
import { getEntity, query } from '../src/core/world/state.js';
import { bodyIn } from '../src/core/world/systems/follow.js';

async function village(at) {
  let s = null;
  await runHeadless({ name: 'nghe', profile: { name: 'An', grade: 1, lang: 'vi', seed: 7, flags: { 'intro.seen': true, 'prologue.started': true } }, clock: 540, at, steps: [{ wait: 1 }] }, { onSession: (x) => { s = x; } });
  const run = (sec) => { for (let i = 0; i < sec / STEP; i++) { if (s.screen) s.command({ type: 'next' }); s.step(); s.events(); } };
  const hero = getEntity(s.state, 'hero');
  const nghe = getEntity(s.state, 'friend:nghe');
  // The hero stands at a cell, and Nghé comes from the cell behind.
  const stand = (x, y, from) => {
    delete hero.route;
    delete hero.riding;
    Object.assign(hero.position, { x: x * 2 + 1, z: y * 2 + 1 });
    Object.assign(nghe.position, { x: from.x * 2 + 1, z: from.y * 2 + 1 });
    delete nghe.follow.aside;
    delete nghe.follow.way;
    nghe.follow.trail = [[nghe.position.x, nghe.position.z], [hero.position.x, hero.position.z]];
    run(4);
    return bodyIn(s.world?.state ?? s.state, s.env, nghe.position);
  };
  return { s, hero, nghe, stand };
}

test('at rest beside each closed cell of the village, the ford, and the boat, the body of Nghé is in no thing', { timeout: 600000 }, async () => {
  const { s, hero, nghe, stand } = await village(['phu-dong', 41, 30]);
  const c = { x: Math.floor(hero.position.x / 2) - 41, y: Math.floor(hero.position.z / 2) - 30 };
  const map = s.tileMap;
  const open = (x, y) => map.inside(x, y) && map.walkable(x, y);
  const spots = [];
  for (let y = 4; y < 76; y++) for (let x = 14; x < 76; x++) {
    const q = { x: c.x + x, y: c.y + y };
    if (!open(q.x, q.y)) continue;
    const side = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([dx, dy]) => !open(q.x + dx, q.y + dy) || map.heightAt(q.x + dx, q.y + dy) !== map.heightAt(q.x, q.y));
    if (side.length) spots.push(q);
  }
  // One of seven: the walls, the banks, the stones, the boat, the stairs.
  const bad = [];
  let n = 0;
  for (let i = 0; i < spots.length; i += 7) {
    const q = spots[i];
    const from = [[2, 0], [0, 2], [-2, 0], [0, -2], [1, 1], [0, 1], [1, 0], [0, -1], [-1, 0]].map(([dx, dy]) => ({ x: q.x + dx, y: q.y + dy })).find((f) => open(f.x, f.y));
    if (!from) continue;
    n += 1;
    const thing = stand(q.x, q.y, from);
    if (thing) bad.push(`hero ${q.x - c.x},${q.y - c.y}: ${thing}, Nghé ${(nghe.position.x / 2 - c.x).toFixed(1)},${(nghe.position.z / 2 - c.y).toFixed(1)}`);
  }
  console.log(`# ${n} places, ${bad.length} bad`);
  assert.deepEqual(bad, []);
});
