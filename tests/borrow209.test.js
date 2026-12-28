// Two scenes can hold a person at the same time (#209): the well of the jars and a gathering, a raid, or a
// walk to a work. The own place comes back after both, in each order.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { borrow, giveBack } from '../src/core/world/systems/schedule.js';
import { runHeadless } from './story-run.js';
import { STEP } from './restless.js';
import { load } from './helpers.js';
import { getEntity } from '../src/core/world/state.js';

const home = { x: 10, z: 20 };
const well = { x: 40, z: 5 };
const talk = { x: 12, z: 60 };
const person = (hold) => ({ id: 'npc:healer', schedule: { plan: [], spot: home, ...(hold ? { hold } : {}) } });

for (const [first, second] of [['pots', 'come'], ['come', 'pots']]) {
  test(`two scenes hold a person, and ${first} ends first: the person goes home after both`, () => {
    const e = person();
    borrow(e, 'come', talk);
    borrow(e, 'pots', well);
    assert.deepEqual(e.schedule.spot, well, 'the last scene has the person');
    giveBack(e, first);
    assert.deepEqual(e.schedule.spot, first === 'pots' ? talk : well, 'the other scene has the person');
    assert.equal(e.schedule.hold, true);
    giveBack(e, second);
    assert.deepEqual(e, person(), 'nothing of a scene is left');
  });
}

test('a new place of the same scene, and a scene that ends two times, keep the own place', () => {
  const e = person(true);
  borrow(e, 'gather', talk);
  borrow(e, 'gather', well);
  giveBack(e, 'gather');
  giveBack(e, 'gather');
  assert.deepEqual(e, person(true), 'a hold of the work stays');
});

// A child at the well asks bà lang for work, and then the teacher, before the walk ends.
test('a second walk to a work gives the first person the own place back', async () => {
  let session = null;
  await runHeadless({ name: 'borrow-209', profile: { name: 'Vy', grade: 3, lang: 'vi', seed: 7, flags: { 'intro.seen': true, 'prologue.started': true } }, clock: 700, at: ['phu-dong', 33, 44], steps: [] }, { onSession: (s) => { session = s; } });
  const run = (seconds) => {
    for (let i = 0; i < seconds / STEP; i++) {
      if (session.screen) session.command({ type: session.screen === 'dialogue' || session.screen === 'say' ? 'next' : 'close' });
      session.step();
      session.events();
    }
  };
  const E = (id) => getEntity(session.state, id);
  const heard = [];
  session.listen((e) => { if (e.type === 'open') heard.push(e.textKey); });
  // The well of the jars is away from the beds, and the beds are away from the mat of the teacher.
  const beds = E('npc:healer').schedule.spot;
  const far = { healer: { x: beds.x + 14, z: beds.z - 30 }, teacher: { x: beds.x + 4, z: beds.z + 4 } };
  const own = { healer: structuredClone(E('npc:healer').schedule.spot), teacher: structuredClone(E('npc:teacher').schedule.spot) };
  for (const who of ['healer', 'teacher']) {
    const p = E(`npc:${who}`);
    delete p.hidden;
    delete p.route;
    delete E('hero').route;
    const { x, z } = far[who];
    Object.assign(p.position, { x, z });
    Object.assign(E('hero').position, { x: x + 1.5, z: z + 1.5 });
    session.command({ type: 'tap', target: { person: `npc:${who}` } });
    run(2);
    session.command({ type: 'hands', id: session.action()?.id });
    run(0.3);
  }
  assert.ok(heard.includes('dlg.healer.trial.come') && heard.includes('dlg.teacher.trial.come'), heard.join(', '));
  assert.deepEqual(E('npc:healer').schedule.spot, own.healer, 'bà lang has her own place');
  run(62);
  assert.deepEqual(E('npc:teacher').schedule.spot, own.teacher, 'the teacher has the own place after the walk');
});
