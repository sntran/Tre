// The rules of a count in a raid (#194): the stops at the posts, the walk back to the wall after the
// trap, and the line of a miss.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { raidAt } from './raid194.js';
import { ioOf } from './era.js';
import { playStory, STEP } from '../src/core/story.js';
import { getEntity } from '../src/core/world/state.js';
import { along } from '../src/core/world/raids.js';

// Since #241 each enemy has its own first post, and no two in a row the same: from there on it stops at each post.
test('up to grade 3 an enemy stops at each post from its first one on, at least 2 s, also when each tool was used many times', async () => {
  const h = await raidAt('raid-soldiers', { grade: 3, seed: 4, later: true });
  await h.trap();
  const r = h.raid();
  const stood = {}; // the enemy and the post -> seconds
  for (let i = 0; i < 60 / STEP && !r.result; i++) {
    h.run(STEP);
    for (const e of r.enemies) if (e.state === 'wait') for (const q of r.posts) if (Math.abs(along(r, e) - q.d) < 0.3) stood[`${e.id}:${q.d}`] = (stood[`${e.id}:${q.d}`] ?? 0) + STEP;
  }
  const first = Math.max(...Object.keys(stood).filter((k) => k.startsWith('raider:1:')).map((k) => Number(k.split(':')[2])));
  assert.ok(first >= 10, `the first post of the first soldier: ${first}`);
  for (const d of [20, 15, 10].filter((x) => x <= first)) assert.ok(stood[`raider:1:${d}`] >= 1.9 || r.traps.some((t) => t.sprung), JSON.stringify(stood));
  assert.ok(Object.values(stood).filter((t) => t >= 1.9).length >= 3, JSON.stringify(stood));
});

test('after the trap the hero walks back to the wall by himself, and before that no enemy passes post 3', async () => {
  for (const name of ['raid-soldiers', 'raid-boss']) {
    const h = await raidAt(name, { grade: 0, seed: 3, later: true });
    const r = h.raid();
    const hero = () => getEntity(h.session.state, 'hero').position;
    const far = () => Math.hypot(hero().x - r.wall.x, hero().z - r.wall.z);
    // The trap at its post, after a tap on the post: the hero stands on the road.
    const io = ioOf(() => h.session);
    await playStory({ name: 'trap', steps: [{ press: { item: 'trap' } }, { wait: 1 }, { tap: { thing: `post:${r.posts.findIndex((q) => q.d === r.trapPost) + 1}` } }, { wait: 5 }] }, io);
    h.run(6, () => !getEntity(h.session.state, 'hero').route);
    if (!r.trapDone) h.press();
    h.run(6, () => r.trapDone);
    assert.ok(r.trapDone, `${name}: the trap`);
    h.run(14, () => {
      if (far() > 3) for (const e of r.enemies) assert.ok(along(r, e) >= 14, `${name}: ${e.id} at ${along(r, e)}, the hero ${far().toFixed(1)} from the wall`);
      return far() <= 3;
    });
    assert.ok(far() <= 3, `${name}: ${far().toFixed(1)} half blocks from the wall`);
  }
});

test('a miss names the post of the enemy at the count', async () => {
  const h = await raidAt('raid-soldiers', { grade: 2, seed: 2, later: true });
  await h.trap();
  const r = h.raid();
  h.run(40, () => h.session.action()?.act === 'sling' && r.enemies.some((e) => e.state === 'wait' && Math.abs(along(r, e) - 20) < 1));
  const from = h.lines.length;
  h.press();
  h.run(0.2);
  const his = Math.min(...r.enemies.filter((e) => e.anchor != null).map((e) => e.anchor));
  h.run(8, () => h.lines.slice(from).some((l) => /^raid\.miss/.test(l.textKey)));
  const miss = h.lines.slice(from).find((l) => /^raid\.miss/.test(l.textKey));
  assert.equal(miss?.textKey, 'raid.miss.short.at', h.lines.slice(from).map((l) => l.textKey).join(', '));
  assert.equal(miss.params.n.key, 'num.1');
  assert.equal(miss.params.m.key, `num.${r.posts.findIndex((q) => q.d === his) + 1}`);
});
