// A tap on a stem of the open staffs finds the stem, also when a person of the village walks past in
// front of it (#9). In a play of grade 4, the mother stood before the last stem: each tap on it chose her,
// and the knife went from the button. The woodcutter, who helps there, still gets the taps on his body.
import test from 'node:test';
import assert from 'node:assert/strict';
import { runHeadless } from './story-run.js';
import { STEP } from './restless.js';
import { load } from './helpers.js';
import { getEntity } from '../src/core/world/state.js';
import { tapTarget, sessionCamera, sessionScreen, bodiesOf } from '../src/world/hit.js';

const story = load('tests/stories/staffs-bamboo.json');

async function atClump(grade) {
  let session = null;
  const said = [];
  await runHeadless({ ...story, profile: { ...story.profile, grade }, steps: story.steps.slice(0, story.steps.findIndex((x) => x.read === true) + 1) }, { onSession: (x) => {
    session = x;
    x.listen((e) => { if (e.type === 'open' && e.textKey) said.push(e.textKey); });
  } });
  const run = (sec, until = () => false) => {
    for (let i = 0; i < sec / STEP && !until(); i++) {
      if (session.screen) session.command({ type: session.screen === 'dialogue' || session.screen === 'say' ? 'next' : 'close' });
      session.step();
      session.events();
    }
  };
  session.command({ type: 'tap', target: { thing: 'culm:staffs:0' } });
  run(40, () => said.includes('staffs.turn'));
  run(10, () => !session.state.entities.some((e) => e.script));
  return { session, run };
}

// The person stands one step before the stem, toward the camera; the finger is on the stem behind the body.
function fingerOn(session, culm, id) {
  const cam = sessionCamera(session);
  const q = getEntity(session.state, culm).position;
  const w = sessionScreen(session, cam);
  const at = { x: q.x / 2 + Math.SQRT1_2, z: q.z / 2 + Math.SQRT1_2 };
  const persons = [{ id, x: at.x, y: q.y / 2, z: at.z }]; // only this person: the woodcutter can stand at a stem
  const mark = getEntity(session.state, id);
  const bodies = bodiesOf({ state: { entities: [{ ...mark, hidden: false }] }, lookOf: session.lookOf, openThing: session.openThing }, () => persons[0]);
  return tapTarget(cam.project(q.x / 2, q.y / 2 + 1, q.z / 2), { ...w, persons, bodies });
}

for (const grade of [1, 4]) {
  test(`the staffs, grade ${grade}: a tap on each stem finds the stem while the mother stands before it`, async () => {
    const { session, run } = await atClump(grade);
    assert.equal(sessionScreen(session, sessionCamera(session)).helper, 'npc:woodcutter');
    const culms = session.state.entities.filter((e) => e.item?.kind === 'culm' && /^culm:staffs:\d+$/.test(e.id)).map((e) => e.id);
    assert.ok(culms.length > 1, `${culms.length} stems`);
    for (const id of culms) {
      assert.equal(fingerOn(session, id, 'npc:mother')?.thing, id);
      assert.equal(fingerOn(session, id, 'npc:woodcutter')?.person, 'npc:woodcutter');
    }
    // The knife stays on the button with the mother right beside the hero.
    const last = getEntity(session.state, culms.at(-1)).position;
    session.command({ type: 'tap', target: { thing: culms.at(-1) } });
    run(6);
    const mother = getEntity(session.state, 'npc:mother');
    delete mother.hidden;
    Object.assign(mother.position, { x: last.x + 1.5, z: last.z + 1.5 });
    run(0.1);
    assert.equal(session.action()?.act, 'slash');
  });
}
