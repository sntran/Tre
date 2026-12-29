// No dead touch (#211): from the boat and from the deep water a touch starts a walk, Nghé does not stay in the
// boat, and the box of rods is a target as each desk is.
import test from 'node:test';
import assert from 'node:assert/strict';
import { playTouches } from '../tools/robot/touch.mjs';
import { runHeadless } from './story-run.js';
import { load } from './helpers.js';
import { getEntity } from '../src/core/world/state.js';
import { STEP } from '../src/core/story.js';
import { playSigns } from '../tools/robot/signs.mjs';
import { bodyIn } from '../src/core/world/systems/follow.js';

const far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

// The place where Na of the play test stood after the crossing (half blocks): in the boat at the far bank.
async function atFerry() {
  let s = null;
  const failures = await runHeadless({ name: 'boat-211', profile: { name: 'Na', grade: 1, lang: 'vi', seed: 7, flags: { 'intro.seen': true } }, clock: 600, at: ['phu-dong', 41, 30], steps: [{ wait: 1 }] }, { onSession: (x) => { s = x; } });
  assert.deepEqual(failures, []);
  const h = getEntity(s.state, 'hero');
  const nghe = getEntity(s.state, 'friend:nghe');
  const boat = getEntity(s.state, 'ferry:pz');
  assert.ok(boat, 'the boat of the riddle is there');
  boat.ferry.side = 'b';
  Object.assign(boat.position, { x: boat.ferry.b.x, z: boat.ferry.b.z });
  const run = (sec) => { for (let i = 0; i < sec / STEP; i++) { s.step(); s.events(); } };
  const inBoat = (e) => { delete e.route; Object.assign(e.position, { x: boat.position.x, y: 2, z: boat.position.z - 1 }); };
  return { s, h, nghe, boat, run, inBoat };
}

for (const riding of [true, false]) {
  test(`from the boat after the crossing, ${riding ? 'on Nghé' : 'on foot'}, a touch on the ground starts a walk to that place`, async () => {
    const { s, h, nghe, run, inBoat } = await atFerry();
    for (const [x, y] of [[9355, 6325], [9350, 6330], [9366, 6326]]) {
      inBoat(h);
      inBoat(nghe);
      if (riding) h.riding = nghe.id;
      run(0.2);
      s.command({ type: 'tap', target: { ground: { x, y, h: 3, thing: false, object: null } } });
      run(6);
      assert.ok(far(h.position, { x: x * 2, z: y * 2 }) < 4, `the hero is at ${h.position.x}, ${h.position.z} after a touch on ${x}, ${y}`);
      if (riding) assert.equal(h.riding, nghe.id, 'still on Nghé');
    }
  });
}

test('Nghé does not stay in the boat when the hero is on the bank', async () => {
  const { s, h, nghe, boat, run, inBoat } = await atFerry();
  inBoat(nghe);
  Object.assign(h.position, { x: boat.ferry.landB.x, z: boat.ferry.landB.z });
  run(4);
  assert.ok(nghe.position.z > boat.position.z + 2 && far(nghe.position, h.position) < 6, `Nghé is at ${nghe.position.x}, ${nghe.position.z}`);
});

// The browser play of #211: a touch on Nghé on the other bank calls her, and she comes through the water, over the
// boat. She stopped in the boat, and the ride put the hero there too.
test('Nghé, called over the river, goes on out of the boat, and a ride never puts the hero into the boat', async () => {
  for (const early of [false, true]) {
    const played = await playSigns('ferry', 1, { seed: 7 });
    assert.ok(played.done, 'the riddle is done');
    const s = played.session;
    const [h, nghe, boat] = ['hero', 'friend:nghe', 'ferry:pz'].map((id) => getEntity(s.state, id));
    const run = (sec) => { for (let i = 0; i < sec / STEP; i++) { if (s.screen) s.command({ type: 'next' }); s.step(); s.events(); } };
    run(1);
    assert.ok(far(h.position, boat.ferry.landB) < 3 && far(nghe.position, h.position) > 15, 'Nghé is on the other bank');
    s.command({ type: 'pet', id: nghe.id });
    if (early) for (let i = 0; i < 80 && s.action()?.act !== 'ride'; i++) run(0.1);
    else {
      run(7);
      assert.equal(bodyIn(s.state, s.env, nghe.position), null, `Nghé stands in no thing: ${nghe.position.x}, ${nghe.position.z}`);
    }
    assert.equal(s.action()?.act, 'ride', 'the button shows the ride');
    s.command({ type: 'hands', id: s.action().id });
    run(1);
    assert.equal(h.riding, nghe.id, 'the press got the hero on');
    assert.ok(h.position.z > boat.position.z + 2.5, `the hero is on the bank: ${h.position.x}, ${h.position.z}`);
  }
});

test('on Nghé, a touch on the face of the man at the ferry ends with his talk, and not with "get off"', async () => {
  const played = await playSigns('ferry', 1, { seed: 7 });
  const s = played.session;
  const [h, nghe] = ['hero', 'friend:nghe'].map((id) => getEntity(s.state, id));
  const run = (sec) => { for (let i = 0; i < sec / STEP; i++) { if (s.screen) s.command({ type: 'next' }); s.step(); s.events(); } };
  const man = getEntity(s.state, 'pz:traveler');
  const far8 = [[12, 6], [-12, 6], [6, 12], [-6, 12]].map(([x, z]) => ({ x: man.position.x + x, z: man.position.z + z })).find((q) => s.tileMap.walkable(Math.floor(q.x / 2), Math.floor(q.z / 2)));
  Object.assign(h.position, far8);
  Object.assign(nghe.position, far8);
  h.riding = nghe.id;
  run(0.5);
  s.command({ type: 'tap', target: { person: man.id } });
  run(8);
  assert.deepEqual([s.action()?.act, s.action()?.target], ['talk', man.id]);
});

const s0 = load('tests/stories/trial-scholar.json');
const first = s0.steps.findIndex((x) => x.read === true) + 1;

// The share of grade 4: the bundles are on the desks, and `rest` rods are in the box.
async function atShare(rest) {
  let s = null;
  const failures = await runHeadless({ ...s0, profile: { ...s0.profile, grade: 4 }, steps: [...s0.steps.slice(0, first), { until: { event: 'call', with: { key: 'mentor.first.you' }, timeout: 80 } }, { wait: 2 }] }, { onSession: (x) => { s = x; } });
  assert.deepEqual(failures, []);
  const zone = (id) => getEntity(s.state, `zone:${id}`).zone;
  const { k } = getEntity(s.state, 'zone:trial-scholar').zone.plan;
  const to = (id, z) => {
    const e = getEntity(s.state, id);
    zone('rods').items = zone('rods').items.filter((x) => x !== id);
    if (!z) return s.state.entities.splice(s.state.entities.indexOf(e), 1);
    z.items.push(id);
    e.item.zone = z.id;
    return Object.assign(e.position, { x: z.x, z: z.z });
  };
  const of = (kind) => zone('rods').items.filter((id) => getEntity(s.state, id).item.kind === kind);
  const tens = of('rodbundle');
  tens.forEach((id, i) => to(id, i < tens.length - (tens.length % k) ? zone(`desk-${i % k}`) : null));
  const ones = of('rod');
  const want = rest === 'round' ? k : k - 1;
  assert.ok(ones.length >= want);
  ones.forEach((id, i) => to(id, i < want ? zone('box') : null));
  const h = getEntity(s.state, 'hero');
  const run = (sec) => { for (let i = 0; i < sec / STEP; i++) { if (s.screen) s.command({ type: ['dialogue', 'say'].includes(s.screen) ? 'next' : 'close' }); s.step(); s.events(); } };
  run(1);
  return { s, h, k, zone, run };
}

test('the box has one more rod for each desk: a touch on any part of it, and one press, take one rod for each desk', async () => {
  const { s, h, k, zone, run } = await atShare('round');
  const { rect } = zone('box');
  for (const [x, z] of [[rect.x0 + 0.2, rect.z0 + 0.2], [rect.x1 - 0.2, rect.z1 - 0.2], [zone('box').x, zone('box').z]]) {
    s.command({ type: 'tap', target: s.targetAt(x / 2, z / 2) });
    run(4);
    assert.equal(s.action()?.act, 'pick', `the button beside the box: ${s.action()?.act}`);
  }
  s.command({ type: 'hands', id: s.action().id });
  run(1.5);
  assert.equal(zone('box').items.length, 0, 'the box is empty');
  assert.equal(1 + (getEntity(s.state, h.hands.holds)?.item.with?.length ?? 0), k, 'one rod for each desk in the hands');
  const before = zone('desk-0').items.length;
  for (let i = 0; i < 4 && h.hands.holds; i++) { s.command({ type: 'hands', id: s.action()?.id }); run(4); }
  for (let i = 0; i < k; i++) assert.equal(zone(`desk-${i}`).items.length, before + 1, `desk ${i} has one more`);
});

test('beside the box with empty hands and with no touch, the press takes the rods too', async () => {
  const { s, h, zone, run } = await atShare('round');
  Object.assign(h.position, { x: zone('box').rect.x1 + 1.5, z: zone('box').z });
  run(1);
  s.command({ type: 'hands', id: s.action()?.id });
  run(1.5);
  assert.equal(zone('box').items.length, 0);
});

test('the share is right: no press takes the rest out of the box, only a touch on the box does', async () => {
  const { s, h, k, zone, run } = await atShare('rest');
  Object.assign(h.position, { x: zone('box').rect.x1 + 1.5, z: zone('box').z });
  run(1);
  assert.notEqual(s.action()?.act, 'pick');
  s.command({ type: 'tap', target: s.targetAt(zone('box').x / 2, zone('box').z / 2) });
  run(4);
  assert.equal(s.action()?.act, 'pick');
  s.command({ type: 'hands', id: s.action().id });
  run(1.5);
  assert.ok(zone('box').items.length < k - 1);
});

test('a child who only presses at the share of grade 4 never puts the same thing into the box again and again', async () => {
  for (const seed of [1, 3, 4, 10]) {
    let s = null;
    const failures = await runHeadless({ ...s0, profile: { ...s0.profile, grade: 4, seed }, steps: s0.steps.slice(0, first) }, { onSession: (x) => { s = x; } });
    assert.deepEqual(failures, []);
    const into = {}; // how many times each thing went into the box
    s.listen((e) => { if (e.type === 'put' && e.zone === 'box') into[e.item] = (into[e.item] ?? 0) + 1; });
    let asks = 0;
    for (let i = 0; i < 40 && !asks; i++) {
      const a = s.action();
      if (a?.target === 'npc:teacher') asks += 1;
      else if (a) s.command({ type: 'hands', id: a.id });
      for (let t = 0; t < 2.4 / STEP; t++) { if (s.screen) s.command({ type: 'next' }); s.step(); s.events(); }
    }
    assert.ok(Object.values(into).every((n) => n <= 1), `seed ${seed}: ${JSON.stringify(into)}`);
    assert.ok(Object.keys(into).every((id) => !id.startsWith('rodbundle')), `seed ${seed}: no bundle goes into the box by itself`);
    assert.ok(asks, `seed ${seed}: all rods are out, and the button is the teacher`);
  }
});

test('from the bank of the bridge, a touch on the boat of the fisher starts a walk to it, on foot and on Nghé', async () => {
  // The straight line from the bank to the boat goes only over water.
  const r = await playTouches('fisher', 5, { only: ['the bridge'], most: 1 });
  assert.deepEqual(r.findings, []);
  assert.ok(r.touches >= 2, `${r.touches} touches`);
});
