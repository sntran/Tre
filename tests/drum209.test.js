// The bronze drums of the dance answer the finger (#209): with two drums, the button beat the drum of the
// last tap, so each jump of the other drum was a wrong beat, and the dance began again and again.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runHeadless } from './story-run.js';
import { STEP } from './restless.js';
import { getEntity } from '../src/core/world/state.js';
import { fingerOn } from '../tools/robot/finger.mjs';

async function dance() {
  const story = JSON.parse(readFileSync(new URL('./stories/practice-mua-trong.json', import.meta.url), 'utf8'));
  let session = null;
  const events = [];
  const failures = await runHeadless({ ...story, name: 'drum-209', steps: story.steps.slice(0, 4) }, { onSession: (s) => {
    session = s;
    s.listen((e) => events.push(e));
  } });
  assert.deepEqual(failures.map((f) => f.message), []);
  const E = (id) => getEntity(session.state, id);
  // The dance of two groups: each has its drum.
  const r = E('zone:trial-drum').zone.round;
  Object.assign(r, { form: 'two', groups: [2, 3], targets: [2, 3, 4, 6, 8, 9], dance: null });
  const one = E('hamlet:drum:0');
  session.state.entities.push({ ...one, id: 'hamlet:drum:1', hamletTap: { ...one.hamletTap, which: 1 }, position: { ...one.position, x: one.position.x + 4 } });
  const run = (seconds, until = () => false) => {
    for (let i = 0; i < seconds / STEP && !until(); i++) {
      if (session.screen) session.command({ type: 'next' });
      session.step();
      session.events();
    }
  };
  // A finger on the picture of the drum.
  const touch = (g) => {
    const id = `hamlet:drum:${g}`;
    const p = E(id).position;
    const t = fingerOn(session, { hamlet: { ...E(id).hamletTap, id }, ground: { x: p.x / 2, y: p.z / 2 } });
    assert.equal(t.hamlet?.id, id, JSON.stringify(t));
    session.command({ type: 'tap', target: t });
    session.events();
  };
  touch(0);
  run(6, () => Boolean(r.dance));
  if (!r.dance) touch(0);
  run(1, () => Boolean(r.dance));
  assert.ok(r.dance, 'the dance runs');
  const at = () => r.dance.start + r.dance.time / r.dance.period;
  return { session, r, run, touch, at };
}

test('two drums: a finger on each drum at its beat makes each jump, and no beat is wrong', async () => {
  const { r, run, touch, at } = await dance();
  for (const beat of r.targets) {
    run(20, () => at() >= beat);
    touch(beat % 2 === 0 ? 0 : 1);
    run(0.1);
    if (!r.done) assert.ok(r.dance.hit.includes(beat), `beat ${beat}: ${r.dance.hit}`);
  }
  assert.equal(r.dance.misses, 0);
});

test('a fast hand that beats two times on one jump makes no wrong beat, and the wrong drum still does', async () => {
  const { r, run, touch, at } = await dance();
  run(20, () => at() >= 2);
  touch(0);
  touch(0);
  assert.equal(r.dance.misses, 0);
  run(20, () => at() >= 3);
  touch(0); // three is for the other drum
  run(0.1);
  assert.equal(r.dance.misses, 1);
});
