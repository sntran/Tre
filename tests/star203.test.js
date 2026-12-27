// The star of the raid of the soldiers, with Gióng beside it (#203: in a play with a turned view, Gióng came
// to the star with the hero, and each tap on the star was a talk with him, for a hundred turns).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { runHeadless } from './story-run.js';
import { STEP } from './restless.js';
import { load, loadGameData } from './helpers.js';
import { storyStars } from '../src/core/stars.js';
import { getEntity } from '../src/core/world/state.js';

test('a tap on the star of the soldiers, with Gióng beside it, and the big button start the raid', async () => {
  const s0 = load('tests/stories/raid-soldiers.json');
  const flags = { ...s0.profile.flags, 'prologue.started': true, 'trial.scholar.done': true, 'trial.smith.done': true, 'trial.fisher.done': true, 'trial.healer.done': true, 'trial.woodcutter.done': true, 'prologue.done': true, 'giong.messenger': true, 'giong.spoke': true, 'horse.iron': true, 'horse.forged': true, 'giong.grown': true, 'giong.follow': true };
  let session = null;
  await runHeadless({ ...s0, profile: { ...s0.profile, flags }, steps: [{ wait: 1 }] }, { onSession: (x) => { session = x; } });
  const E = (id) => getEntity(session.state, id);
  const opened = [];
  session.listen((e) => { if (e.type === 'open') opened.push(e.id ?? e.textKey); });
  const run = (sec) => {
    for (let i = 0; i < sec / STEP; i++) {
      if (session.screen) session.command({ type: session.screen === 'dialogue' || session.screen === 'say' ? 'next' : 'close' });
      session.step();
      session.events();
    }
  };
  const enemy = session.map.encounters.find((e) => e.id === 'soldier1');
  assert.ok(enemy, 'the raid of the soldiers');
  // The star is on the place where the child stands: the crossroads.
  const data = await loadGameData();
  const story = storyStars({ data, profile: session.profile, state: session.state, session, mapData: session.map, groundY: () => 0, top: (id) => (E(id) ? 3 : null) });
  const { x, y } = story.find((m) => m.target === 'soldier1' || m.main);
  const hero = E('hero').position;
  for (const [dx, dz] of [[-8, 8], [-1, 3.2], [3, 3]]) {
    Object.assign(hero, { x: x * 2 + dx, z: y * 2 + dz });
    delete E('hero').route;
    const giong = E('npc:giong-hero');
    if (giong) Object.assign(giong.position, { x: x * 2 + 2.6, z: y * 2 + 0.4 });
    opened.length = 0;
    session.command({ type: 'tap', target: { ground: { x, y, h: 0, thing: false, object: null, goal: true } } });
    run(5);
    assert.ok(giong, 'Gióng is there');
    assert.notEqual(session.action()?.act, 'talk', `the button after the star, from ${dx}, ${dz}`);
    assert.ok(!opened.includes('giong.here'), 'no talk with Gióng');
  }
  assert.equal(session.action()?.act, 'raid');
});
