// Each soldier comes to another post (#241): "They all stand at 4, ha ha, easy." A child who counts one time and then presses
// the same number again does not count any more.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRaid, stepRaid, along, postAt } from '../src/core/world/raids.js';

const load = (f) => JSON.parse(readFileSync(new URL(`../${f}`, import.meta.url)));
const raids = load('data/raids.json');
const vi = load('i18n/vi.json');
const en = load('i18n/en.json');
const STEP = 1 / 30;
const ORDER = ['scouts', 'patrol', 'soldier1', 'soldier2', 'boss'];

// The place in the world where each enemy of a raid stands the first time (the number of the post), up to grade 3. An enemy
// that stood goes away, as after a right count.
function firstPosts(id, seed, lastPost) {
  const raid = createRaid(raids, id, 1, null, [], { stop: 8, every: true, single: true, aimHold: true, seed, lastPost });
  raid.hold = null;
  const list = [];
  for (let i = 0; i < 300 / STEP && !raid.result && raid.phase < 2; i++) {
    stepRaid(raid, STEP, { hero: raid.wall, nghe: null });
    for (const e of raid.enemies.filter((x) => x.state === 'wait' && !x.seen241)) {
      e.seen241 = true;
      list.push(raid.posts.indexOf(postAt(raid, along(raid, e))) + 1);
      e.state = 'gone';
    }
  }
  return { list, last: raid.lastFirst };
}

test('in each raid and in the battle, no two enemies in a row come to the same post, also from one raid to the next', () => {
  for (let seed = 1; seed <= 12; seed++) {
    let last = 0;
    const all = [];
    for (const id of ORDER) {
      const g = firstPosts(id, seed * 97, last);
      assert.ok(g.list.length >= (id === 'patrol' ? 2 : 3), `${id}: ${g.list}`);
      all.push(...g.list);
      last = g.last;
    }
    for (let i = 1; i < all.length; i++) assert.notEqual(all[i], all[i - 1], `seed ${seed}: ${all.join(' ')}`);
    assert.ok(new Set(all).size >= 3, `three posts: ${all.join(' ')}`);
    assert.ok(all.every((n) => n >= 2), 'nobody comes to the first post at once');
  }
});

test('from grade 3 on, a post of each raid stands for five, and the lines say it', () => {
  for (const id of [...ORDER, 'river']) {
    assert.equal(createRaid(raids, id, 2).per, 5, id);
    assert.equal(createRaid(raids, id, 0).per, 1, `${id}, a small child`);
  }
  for (const key of ['raid.rule', 'raid.posts.count', 'raid.tool.sling', 'raid.trap.where']) {
    const own = raids.own[`${key}.5`];
    assert.ok(vi[own] && en[own], `${key}: ${own}`);
  }
  assert.match(vi['raid.posts.five'], /năm, mười, mười lăm, hai mươi/);
});

test('a near first post gives no less time: the soldier stands there also for the far posts, and no torch flies before', () => {
  for (let seed = 1; seed <= 12; seed++) {
    const raid = createRaid(raids, 'scouts', 1, null, [], { stop: 8, every: true, single: true, aimHold: true, seed, lastPost: 0 });
    raid.hold = null;
    let stood = 0;
    let first = 0;
    let light = null;
    for (let i = 0; i < 120 / STEP && light === null; i++) {
      light = stepRaid(raid, STEP, { hero: raid.wall, nghe: null })?.find?.((e) => e.type === 'light') ?? null;
      const e = raid.enemies[0];
      if (!e) continue;
      first ||= e.state === 'wait' ? raid.posts.indexOf(postAt(raid, along(raid, e))) + 1 : 0;
      if (e.state === 'wait') stood += STEP;
    }
    assert.ok(light, 'the torch comes at last');
    const skipped = raid.posts.length - first;
    assert.ok(first >= 2 && stood >= 8 * (1 + skipped) - 0.5, `seed ${seed}: post ${first}, ${stood.toFixed(1)} s before the torch`);
  }
});
