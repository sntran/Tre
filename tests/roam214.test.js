// The baby thuồng luồng (#214): each rice ball needs another post, from one to the last post.
import test from 'node:test';
import assert from 'node:assert/strict';
import { load } from './helpers.js';
import { createRaid, stepRaid, shoot, anchorAll, freeAnchors, along } from '../src/core/world/raids.js';

const data = load('data/raids.json');
const STEP = 1 / 30;

// A child who waits until a creature stands at a post, counts it, and throws. Return the posts of the good throws.
function feed(level, seed, easy) {
  const raid = createRaid(data, 'river', level, null, [], { aimHold: true, seed, ...easy });
  const good = [];
  const out = [];
  let still = 0;
  for (let i = 0; i < 240 / STEP && !raid.result; i++) {
    const e = raid.enemies.find((x) => ['walk', 'wait'].includes(x.state) && raid.posts.some((q) => Math.abs(along(raid, x) - q.d) < 0.1));
    still = e ? still + STEP : 0;
    if (still > 1.5 && !raid.stones.length && !(raid.reload > 0)) {
      anchorAll(raid);
      raid.aim = { all: true };
      const count = raid.posts.reduce((a, q) => (Math.abs(q.d - along(raid, e)) < Math.abs(a - along(raid, e)) ? q.d : a), 99);
      out.push(...shoot(raid, count, 5));
      still = 0;
    }
    const now = stepRaid(raid, STEP, {});
    for (const ev of now) if (ev.type === 'land') {
      if (ev.hit) good.push(ev.count / 5);
      still = 0; // the child looks again where the creature goes
      raid.aim = null;
      freeAnchors(raid);
    }
    out.push(...now);
  }
  return { raid, good, out };
}

test('each rice ball needs another post, and the four balls of the river need the four posts', () => {
  const firsts = new Set();
  for (let seed = 1; seed <= 12; seed++) for (const [level, easy] of [[0, { stop: 4, single: true, every: true }], [1, { stop: 4 }], [2, {}]]) {
    const { raid, good } = feed(level, seed, easy);
    assert.equal(raid.result, 'won', `seed ${seed}, level ${level}: ${good}`);
    // From grade 3 on a post stands for five, and nobody comes to the last post (questions 234 and 235, #237): three presses
    // at most, and a ball that flies too far has a place to fall. (A second creature that swims by stands at the last post
    // while the child throws at the first one.) The next ball always needs another post.
    const posts = raid.per > 1 ? [1, 2, 3] : [1, 2, 3, 4];
    assert.deepEqual([...new Set(good)].filter((n) => posts.includes(n)).sort(), posts, `seed ${seed}, level ${level}: ${good}`);
    assert.equal(good.length, 4, `seed ${seed}, level ${level}: ${good}`);
    for (let i = 1; i < 4; i++) assert.notEqual(good[i], good[i - 1], `seed ${seed}, level ${level}: ${good}`);
    firsts.add(good[0]);
  }
  assert.ok(firsts.size >= 3, `the first post changes: ${[...firsts]}`);
});

test('a hungry creature with no rice ball swims one post nearer after some seconds, and comes to the wall at last', () => {
  const raid = createRaid(data, 'river', 1, null, [], { aimHold: true, stop: 4, seed: 3 });
  const posts = [];
  let gate = false;
  for (let i = 0; i < 200 / STEP && !gate; i++) for (const ev of stepRaid(raid, STEP, {})) {
    if (ev.type === 'pause' && ev.id === 'raider:1') posts.push(ev.post / 5);
    if (ev.type === 'gate' && ev.id === 'raider:1') gate = true;
  }
  assert.ok(gate, posts.join());
  assert.deepEqual(posts.slice(1), Array.from({ length: posts[0] - 1 }, (_, i) => posts[0] - 1 - i), 'one post nearer each time');
});
