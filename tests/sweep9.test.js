// What the long sweep of the robot child left open (#9): each fix has a test here.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { runHeadless } from './story-run.js';
import { STEP } from './restless.js';
import { load } from './helpers.js';
import { createDance, tapDance } from '../src/core/hamlet.js';
import { createRope, jumpRope } from '../src/core/folkgames.js';
import { playScene } from '../tools/robot/robot.mjs';
import { getEntity, query } from '../src/core/world/state.js';

function tools(session) {
  const said = [];
  const events = [];
  session.listen((e) => {
    events.push(e);
    if (e.type === 'open' && e.textKey) said.push(e.textKey);
  });
  const run = (sec, until = () => false) => {
    for (let i = 0; i < sec / STEP && !until(); i++) {
      if (session.screen) session.command({ type: session.screen === 'dialogue' || session.screen === 'say' ? 'next' : 'close' });
      session.step();
      session.events();
    }
  };
  const press = () => session.command({ type: 'hands', id: session.action()?.id });
  return { session, said, events, run, press };
}

async function playTo(name, upto, profile = {}) {
  const s0 = load(`tests/stories/${name}.json`);
  let session = null;
  const failures = await runHeadless({ ...s0, profile: { ...s0.profile, ...profile }, steps: upto(s0.steps) }, { onSession: (x) => { session = x; } });
  assert.deepEqual(failures.map((f) => `step ${f.step}: ${f.message}`), []);
  return tools(session);
}

test('Gióng rides on while the child walks to him: a press on the way still opens his talk', async () => {
  const story = load('tests/stories/way-trau-son.json');
  const out = await playScene(story, { scene: 'way-trau-son', kind: 'star', commands: 60 });
  assert.deepEqual(out.findings.filter((f) => f.law === 'silentTalk').map((f) => f.detail), []);
});

test('a slow count of grade 3 adds up: four presses, 3 s apart, put the trap at post four, and the next count throws one stone at the soldier', async () => {
  const story = load('tests/stories/raid-boss.json');
  const out = await playScene(story, { scene: 'raid-boss', kind: 'slow', commands: 16 });
  assert.equal(story.profile.grade, 3);
  assert.deepEqual(out.findings.map((f) => `${f.law}: ${f.detail}`), []);
  const keys = out.lines.map((l) => l.key);
  assert.ok(keys.includes('raid.trap.right'), keys.join(', '));
  assert.ok(!keys.includes('raid.trap.wrong') && !keys.includes('raid.miss.short.at'), keys.join(', '));
});

test('the lost ducks: presses alone never take a brown duck of another farm; a tap on it does, and after the line of the farmer the event still ends well', async () => {
  const h = await playTo('event-duck', (steps) => steps.slice(0, 6));
  const s = h.session;
  const hero = getEntity(s.state, 'hero');
  const ducks = query(s.state, 'item').filter((e) => e.item.kind === 'duck' && /event-duck/.test(e.item.zone ?? ''));
  const brown = ducks.find((e) => e.item.stray);
  assert.ok(brown, 'a brown duck');
  const pen = getEntity(s.state, 'zone:event-duck-place').zone;
  // The hero stands beside the brown duck with no tap on it: the button never takes it.
  Object.assign(hero.position, { x: brown.position.x + 1, z: brown.position.z });
  h.run(1);
  assert.notEqual(s.action()?.target, brown.id);
  // A tap on it, and a press: the brown duck is in the hands, then in the pen.
  s.command({ type: 'tap', target: { thing: brown.id } });
  h.run(2);
  assert.equal(s.action()?.target, brown.id);
  h.press();
  h.run(1);
  assert.equal(hero.hands?.holds, brown.id);
  const press = (n, until) => {
    for (let i = 0; i < n && !until(); i++) {
      if (s.action()) h.press();
      h.run(3);
    }
  };
  press(12, () => pen.items.includes(brown.id));
  assert.ok(pen.items.includes(brown.id), 'the brown duck is in the pen');
  // The farmer counts what is in the pen first, and then she says the answer.
  const call = (key) => {
    s.command({ type: 'tap', target: { person: 'event:duck' } });
    h.run(6);
    h.press();
    h.run(20, () => h.said.includes(key));
  };
  call('event.duck.over');
  assert.ok(h.said.includes('event.duck.over'), h.said.join(', '));
  assert.ok(!pen.items.includes(brown.id), 'the brown duck is back in its yard');
  // Presses alone bring the ducks of the farmer, and she counts them aloud.
  press(60, () => h.said.includes('event.duck.all'));
  assert.ok(h.said.includes('event.duck.all'), h.said.join(', '));
  assert.ok(!pen.items.some((id) => getEntity(s.state, id).item.stray), 'no brown duck in the pen');
  call('event.duck.counted');
  assert.ok(h.said.includes('event.duck.counted'), h.said.join(', '));
});

test('the drum and the jump rope: many presses off the beat never make the beat slower than the slowest one', () => {
  const drum = load('data/world/hamlet.json').drum;
  const task = { groups: [3], targets: [3, 6, 9] };
  const dance = createDance(task, drum.period);
  for (let i = 0; i < 60; i++) tapDance(dance, task, 0, drum);
  assert.equal(dance.misses, 60);
  assert.equal(dance.period, drum.slowest);
  // A dance of an old save has no slowest beat.
  const old = createDance(task, 40);
  tapDance(old, task, 0, { ...drum, slowest: undefined });
  assert.ok(old.period <= 2);
  const rope = load('data/world/folkgames.json').rope;
  const st = createRope({ group: 2, target: 10, to: 5 }, rope.period);
  for (let i = 0; i < 60; i++) {
    st.wait = 0;
    jumpRope(st, rope);
  }
  assert.equal(st.period, rope.slowest);
});
