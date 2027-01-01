// The iron ore of the way (#203): from each side of the rock, the child sees it while the voice says that
// iron was found: the hero steps to the side when the hero stands in front of it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { runHeadless } from './story-run.js';
import { STEP } from './restless.js';
import { createEye } from '../tools/robot/named.mjs';
import { getEntity } from '../src/core/world/state.js';

// early: before the smith asked for iron, the rock has its line too, and the child sees the rock then (#237).
for (const [name, dx, dz, rides, early] of [['in front', 2.2, 2.9], ['in front, early', 2.2, 2.9, false, true], ['in front, on Nghé', 2.2, 2.9, true], ['west', -3, 0.5], ['south', 0.5, 3.5], ['east', 3.5, 0], ['north', 0, -3]]) {
  test(`the ore, ${/front/.test(name) ? name : `from the ${name}`}: the rock is in sight at its line`, async () => {
    let session = null;
    const hidden = [];
    const said = [];
    let eye = null;
    const flags = { 'intro.seen': true, 'prologue.started': true, ...(early ? {} : { 'giong.spoke': true }) };
    await runHeadless({ name: 'find-203', profile: { name: 'An', grade: 3, lang: 'vi', seed: 7, flags }, clock: 600, at: ['phu-dong', 50, 7], steps: [{ wait: 1 }] }, { onSession: (x) => {
      session = x;
      eye = createEye(x, { found: (why) => hidden.push(why) });
      x.listen((e) => {
        eye.hear(e);
        if (e.textKey) said.push(e.textKey);
      });
    } });
    const ore = getEntity(session.state, 'find:ore1');
    assert.ok(ore, 'the ore is there');
    const run = (sec) => {
      for (let i = 0; i < sec / STEP; i++) {
        session.step();
        session.events();
        eye.step();
      }
    };
    const hero = getEntity(session.state, 'hero');
    // The child taps the rock (the woodcutter works near it, and a press alone can be the talk).
    const touch = () => session.command({ type: 'tap', target: { ground: { x: ore.position.x / 2, y: ore.position.z / 2, h: 0, thing: false, object: null } } });
    if (!early) touch();
    run(5);
    Object.assign(hero.position, { x: ore.position.x + dx, z: ore.position.z + dz });
    run(early ? 0 : 1);
    // Early, the button can offer a talk with the woodcutter first: the touch chooses the rock.
    if (early) { touch(); run(1.5); Object.assign(hero.position, { x: ore.position.x + dx, z: ore.position.z + dz }); run(0.1); }
    assert.equal(session.action()?.act, 'look');
    session.command({ type: 'hands', id: session.action().id });
    // After a talk, the hero goes back on Nghé by itself: also in the moment after the press.
    if (rides) {
      session.command({ type: 'ride', id: 'hero', mount: 'friend:nghe' });
      run(0.1);
      Object.assign(hero.position, { x: ore.position.x + dx, z: ore.position.z + dz });
      assert.ok(hero.riding, 'the hero sits on Nghé');
    }
    run(5);
    assert.ok(said.includes(early ? 'map.ore.look' : 'map.ore.found'), said.join(', '));
    assert.deepEqual(hidden, []);
  });
}
