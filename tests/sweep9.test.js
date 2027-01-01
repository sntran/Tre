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
import { putLine } from '../src/works/cart/rules.js';
import { LINES } from '../src/works/cart/data.js';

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
  // The story before this raid is done, so that the star is at the raid. Without that, the star is far away in the
  // village, and the button is Nghé for the long way (#201).
  const steps = load('data/quests.json').quests.filter((q) => ['trials', 'giong', 'horse'].includes(q.id)).flatMap((q) => q.steps);
  const before = steps.flatMap((x) => x.done.flags ?? x.done.any.flatMap((a) => a.flags ?? []));
  Object.assign(story.profile.flags, Object.fromEntries(before.map((k) => [k, true])));
  const out = await playScene(story, { scene: 'raid-boss', kind: 'slow', commands: 24 });
  assert.equal(story.profile.grade, 3);
  assert.deepEqual(out.findings.map((f) => `${f.law}: ${f.detail}`), []);
  const keys = out.lines.map((l) => l.key);
  assert.ok(keys.includes('raid.trap.right'), keys.join(', '));
  assert.ok(!keys.includes('raid.trap.wrong') && !keys.includes('raid.miss.short.at'), keys.join(', '));
});

test('the lost ducks: the button takes the nearest duck, also a brown one of another farm, and after the line of the farmer the event still ends well', async () => {
  const h = await playTo('event-duck', (steps) => steps.slice(0, 6));
  const s = h.session;
  const hero = getEntity(s.state, 'hero');
  const ducks = query(s.state, 'item').filter((e) => e.item.kind === 'duck' && /event-duck/.test(e.item.zone ?? ''));
  const brown = ducks.find((e) => e.item.stray);
  assert.ok(brown, 'a brown duck');
  const pen = getEntity(s.state, 'zone:event-duck-place').zone;
  // The hero stands beside the brown duck: the button offers the nearest duck and does not say whose it is (#215).
  Object.assign(hero.position, { x: brown.position.x + 1, z: brown.position.z });
  h.run(1);
  assert.equal(s.action()?.target, brown.id);
  // Beside a duck of the farmer, the button is that duck.
  const own = ducks.find((e) => !e.item.stray && !e.item.held);
  Object.assign(hero.position, { x: own.position.x + 1, z: own.position.z });
  h.run(1);
  assert.equal(s.action()?.target, own.id);
  Object.assign(hero.position, { x: brown.position.x + 1, z: brown.position.z });
  h.run(1);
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
  const browns = ducks.filter((e) => e.item.stray).map((e) => e.id);
  assert.ok(browns.length > 0 && !pen.items.some((id) => browns.includes(id)), 'no brown duck in the pen');
  // The next press is her count, with no tap on her (#203).
  press(3, () => h.said.includes('event.duck.counted'));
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
  // Early presses: after some of them the jump waits for the right moment (#210), and the rope is no slower.
  for (let i = 0; i < 60; i++) {
    st.wait = 0;
    jumpRope(st, rope);
    assert.ok(st.period <= rope.slowest);
  }
  assert.ok(st.ready, 'an early press waits');
  // Presses between two turns are misses for ever: the rope comes to its slowest turn and not further.
  for (let i = 0; i < 60; i++) {
    st.wait = 0;
    st.time = st.period * 1.5;
    assert.equal(jumpRope(st, rope)[0].type, 'miss');
  }
  assert.equal(st.period, rope.slowest);
});

test('the cart: when the child puts more stones during the count of the carter, he does not say an answer that is not true any more', async () => {
  const h = await playTo('event-cart', (steps) => steps.slice(0, 8));
  const s = h.session;
  h.run(12, () => getEntity(s.state, 'script:event-cart'));
  assert.ok(getEntity(s.state, 'script:event-cart'), 'the carter counts');
  const place = getEntity(s.state, 'zone:event-cart-place').zone;
  const pile = getEntity(s.state, 'zone:event-cart-pile').zone;
  const need = getEntity(s.state, 'zone:trial-event-cart').zone.need;
  while (place.items.length < need) {
    const id = pile.items.pop();
    getEntity(s.state, id).item.zone = place.id;
    place.items.push(id);
  }
  h.run(20);
  assert.ok(!h.said.includes('event.cart.short'), h.said.join(', '));
});

test('the cart and the flood: a put says only the number before the help, and with the help it says that it is too many', async () => {
  assert.equal(load('i18n/vi.json')['event.cart.put.over'], '{n} hòn. Thừa rồi!');
  assert.equal(load('i18n/vi.json')['event.flood.put.over'], '{n} thùng. Thừa rồi!');
  assert.equal(putLine(LINES, 5, 4, true), 'event.cart.put.over');
  assert.equal(putLine(LINES, 5, 4, false), 'event.cart.put');
  // The story brings three stones, and then one more for a hole of four: the fourth stone is the end, with the help and
  // with no help (#230, #236). Only with the help does the carter say that it is enough.
  for (const helped of [false, true]) {
    const keys = [];
    assert.deepEqual(await runHeadless(load('tests/stories/event-cart.json'), { onSession: (x) => x.listen((e) => {
      if (helped && e.type === 'pick') getEntity(x.state, 'zone:trial-event-cart').zone.helped = true;
      if (e.type === 'open' && /^event\.cart\.(put|done)/.test(e.textKey ?? '')) keys.push(e.textKey);
    }) }), []);
    assert.deepEqual(keys.slice(-2), [helped ? 'event.cart.put.enough' : 'event.cart.put', 'event.cart.done']);
    assert.ok(keys.length >= 5 && keys.slice(0, -2).every((k) => k === 'event.cart.put'), keys.join(' '));
  }
});

test('the full ferry riddle: a press with nothing in the boat takes the nearest thing, with the help the thing of the next move, and never crosses empty', async () => {
  const h = await playTo('puzzle-ferry', () => [], { grade: 2 });
  const s = h.session;
  const ferry = () => s.puzzles.state().ferry;
  const boat = () => getEntity(s.state, 'ferry:pz').ferry;
  const hero = () => getEntity(s.state, 'hero');
  const wait = () => h.run(25, () => boat().state === 'wait' && !ferry().scene);
  const tap = (id) => {
    s.command({ type: 'tap', target: id === 'ferry:pz' ? { ground: { x: getEntity(s.state, id).position.x / 2, y: getEntity(s.state, id).position.z / 2, h: 0, thing: false, object: id } } : { thing: id } });
    h.run(5);
  };
  h.run(12);
  tap('pz:chicken');
  h.press();
  h.run(1.5);
  h.press();
  h.run(1);
  wait();
  h.run(2);
  // On the other bank a press takes the chicken again (#215: the nearest thing, not the next right move). A tap on the
  // boat and a press cross with nothing.
  assert.deepEqual([s.action()?.act, s.action()?.target], ['take', 'pz:chicken']);
  tap('ferry:pz');
  h.press();
  h.run(1);
  wait();
  h.run(2);
  assert.deepEqual(ferry().where, { dog: 'a', chicken: 'b', rice: 'a' });
  assert.equal(boat().side, 'a');
  const things = () => ['dog', 'chicken', 'rice'].filter((q) => ferry().where[q] === 'a').map((q) => getEntity(s.state, `pz:${q}`));
  const far = (e) => Math.hypot(e.position.x - hero().position.x, e.position.z - hero().position.z);
  // The hero stands at each of the two things, and at the boat: the press is the nearest one.
  for (const p of [...things().map((e) => ({ ...e.position })), { x: boat().landA.x, z: boat().landA.z }]) {
    Object.assign(hero().position, { x: p.x, z: p.z });
    h.run(1);
    assert.equal(s.action()?.act, 'take');
    assert.equal(s.action()?.target, things().sort((a, b) => far(a) - far(b))[0].id);
  }
  const { target } = s.action();
  h.press();
  h.run(1);
  assert.equal(boat().side, 'a', 'the boat waits');
  assert.equal(ferry().where[target.slice(3)], 'boat', h.said.join(', '));
  assert.deepEqual(h.events.filter((e) => e.type === 'cue').at(-1)?.ids ?? [], [], 'no ring shows the move before the help');
  // With the help on, the press is the move that the traveler names (#193): the chicken comes first.
  const again = await playTo('puzzle-ferry', () => [], { grade: 2 });
  again.run(12);
  again.session.puzzles.state().ferry.helped = true;
  again.run(1);
  assert.deepEqual([again.session.action()?.act, again.session.action()?.target], ['take', 'pz:chicken']);
  for (const p of ['pz:dog', 'pz:rice']) {
    const at = getEntity(again.session.state, p).position;
    Object.assign(getEntity(again.session.state, 'hero').position, { x: at.x, z: at.z });
    again.run(1);
    assert.equal(again.session.action()?.target, 'pz:chicken', `at ${p}`);
  }
});

test('the staffs: the presser, who listens to the count after two same answers, makes the staffs with no loop of fails', async () => {
  const story = load('tests/stories/staffs-star.json');
  // Three robots with other cuts (#236: one robot with 80 presses was a matter of luck).
  for (const seed of [1, 2, 3]) {
    const out = await playScene(story, { scene: 'staffs-star', kind: 'presser', seed });
    assert.deepEqual(out.findings.map((f) => `${f.law}: ${f.detail}`), []);
    assert.ok(out.lines.some((l) => /^dlg\.woodcutter\.staffs\.done/.test(l.key)), `the staffs are done, robot ${seed}`);
  }
});
