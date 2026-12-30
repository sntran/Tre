// At night with a thing in the hands, the button is still the sleep (#181: with a plank of the
// bridge in the hands, the star of rest led to the place of rest, and the button was empty there).
// A press puts the thing down and sleeps.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { runHeadless } from './story-run.js';
import { STEP } from './restless.js';
import { load } from './helpers.js';
import { getEntity } from '../src/core/world/state.js';

test('at night with a plank in the hands, a press puts the plank down, and then the button is the sleep (#207)', async () => {
  const s = load('tests/stories/raid-river-night.json');
  let session = null;
  const events = [];
  const failures = await runHeadless({ ...s, steps: [] }, { onSession: (x) => { session = x; x.listen((e) => events.push(e)); } });
  assert.deepEqual(failures, []);
  const run = (sec) => {
    for (let i = 0; i < sec / STEP; i++) {
      if (session.screen) session.command({ type: session.screen === 'dialogue' || session.screen === 'say' ? 'next' : 'close' });
      session.step();
      session.events();
    }
  };
  run(2);
  const hero = getEntity(session.state, 'hero');
  const plank = getEntity(session.state, 'plank:bridge-gap:0');
  const take = () => {
    hero.hands.holds = plank.id;
    plank.item.held = 'hero';
    plank.hidden = true;
  };
  // Far from the bridge the plank goes back to its pile by itself (#217), and the button is the sleep.
  take();
  run(1.2);
  assert.ok(!hero.hands.holds && !plank.item.held && !plank.hidden, 'far away the plank is on its pile');
  assert.equal(session.action()?.act, 'sleep', `far away the button: ${session.action()?.act}`);
  // On the way to the bridge, out of the work, the plank stays in the hands.
  const bridge = getEntity(session.state, 'zone:bridge-gap').position;
  const spot = [-39, 39].flatMap((d) => [-8, 0, 8].map((e) => ({ x: bridge.x + d, z: bridge.z + e }))).find((p) => session.tileMap.walkable(Math.floor(p.x / 2), Math.floor(p.z / 2)));
  Object.assign(hero.position, spot);
  take();
  run(1.2);
  assert.equal(hero.hands.holds, plank.id, 'the plank stays in the hands');
  assert.equal(session.action()?.act, 'drop', `the button: ${session.action()?.act}`);
  session.command({ type: 'hands', id: session.action().id });
  run(1.2);
  assert.ok(!events.some((e) => e.type === 'sleep'), 'the bed does not come with a thing in the hands');
  assert.equal(session.action()?.act, 'sleep', `the button: ${session.action()?.act}`);
  session.command({ type: 'hands', id: session.action().id });
  run(1);
  assert.ok(events.some((e) => e.type === 'sleep'), 'the hero sleeps');
  assert.ok(!hero.hands.holds, 'the hands are empty');
  assert.ok(!plank.item.held && !plank.hidden, 'the plank is on the ground');
});
