// A side work never takes the way of the story from a child (#203: a child at K pressed the button on the
// way, bà lang said the puzzle of the pots again and again, and no star showed any more).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { runHeadless } from './story-run.js';
import { STEP } from './restless.js';
import { load } from './helpers.js';
import { getEntity } from '../src/core/world/state.js';
import { STAR_WAIT } from '../src/core/puzzles.js';

async function start(name, steps, profile = {}) {
  const s = load(`tests/stories/${name}.json`);
  let session = null;
  const said = [];
  const failures = await runHeadless({ ...s, profile: { ...s.profile, ...profile }, steps: s.steps.slice(0, steps).map((x) => (x.until && profile.grade >= 3 ? { wait: 1 } : x)) }, { onSession: (x) => {
    session = x;
    x.listen((e) => { if (e.type === 'open' && e.textKey) said.push(e.textKey); });
  } });
  assert.deepEqual(failures.map((f) => f.message), []);
  const run = (sec) => {
    for (let i = 0; i < sec / STEP; i++) {
      if (session.screen) session.command({ type: session.screen === 'dialogue' || session.screen === 'say' ? 'next' : 'close' });
      session.step();
      session.events();
    }
  };
  const press = () => {
    const a = session.action();
    session.command({ type: 'hands', id: a?.id ?? null });
    run(1.5);
    return `${a?.act}|${a?.target}`;
  };
  return { session, said, run, press };
}

for (const grade of [0, 1, 4]) {
  test(`the pots of bà lang at grade ${grade}: the offer hides no star, and the presses follow her words`, async () => {
    const h = await start('puzzle-pots', 2, { grade });
    for (let t = 0; t < 40 && !h.session.puzzleHere(); t++) h.run(1);
    assert.equal(h.session.puzzleHere(), true, 'the offer is there');
    h.run(6);
    assert.equal(h.session.taskHere(), null, 'the stars of the story show after the offer');
    // From the far side of bà lang, where the pots and the well are out of reach.
    const healer = getEntity(h.session.state, 'npc:healer').position;
    Object.assign(getEntity(h.session.state, 'hero').position, { x: healer.x + 1.5, z: healer.z + 2.5 });
    h.run(1);
    const acts = [];
    for (let i = 0; i < 6; i++) acts.push(h.press());
    // She says to take water at the well: the big pot, the well, and then her jar.
    assert.deepEqual(acts.slice(0, 4), ['talk|npc:healer', 'take|pz:pot:0', 'fill|pz:well', 'give|pz:jar']);
    assert.ok(!h.said.includes('puzzle.pots.short'), 'no press gives her an empty pot');
    // Presses with no tap are no work: the way of the story shows again.
    for (let t = 0; t < STAR_WAIT * 2 && h.session.taskHere(); t += 3.5) h.press();
    assert.equal(h.session.taskHere(), null, 'the stars show again during presses only');
  });
}

test('on the back of Nghé, the offer of bà lang does not stop the ride', async () => {
  const h = await start('puzzle-pots', 2, { grade: 0 });
  const healer = getEntity(h.session.state, 'npc:healer').position;
  const hero = getEntity(h.session.state, 'hero');
  const nghe = h.session.state.entities.find((e) => e.follow);
  Object.assign(hero.position, { x: healer.x + 1.5, z: healer.z + 2.5 });
  Object.assign(nghe.position, { x: healer.x + 2.5, z: healer.z + 2.5 });
  h.session.command({ type: 'tap', target: { person: nghe.id } });
  h.session.command({ type: 'pet', id: nghe.id });
  h.run(1);
  h.press();
  assert.equal(hero.riding, nghe.id, 'on Nghé');
  h.run(1);
  for (let i = 0; i < 4 && hero.riding; i++) assert.notEqual(h.press(), 'talk|npc:healer');
});

test('a child who works at the pots with taps sees no star there, and who goes away leaves the pot at its place', async () => {
  const h = await start('puzzle-pots', 2);
  h.session.command({ type: 'tap', target: { thing: 'pz:pot:0' } });
  h.run(2);
  assert.match(h.press(), /^take\|pz:pot:0/);
  h.run(1);
  assert.equal(h.session.taskHere(), 'puzzle', 'at work');
  const pot = getEntity(h.session.state, 'pz:pot:0');
  const hero = getEntity(h.session.state, 'hero');
  hero.position.x += 40;
  h.run(1);
  assert.equal(h.session.taskHere(), null);
  assert.ok(Math.hypot(pot.position.x - hero.position.x, pot.position.z - hero.position.z) > 20, 'the pot is back at the well');
});

test('a bridge that the child leaves alone shows the way of the story again', async () => {
  const h = await start('bridge', 0, {});
  for (let t = 0; t < 10 && !h.session.taskHere(); t++) h.run(1);
  assert.equal(h.session.taskHere(), 'bridge', 'at the bridge');
  h.run(STAR_WAIT + 2);
  assert.equal(h.session.taskHere(), null);
});
