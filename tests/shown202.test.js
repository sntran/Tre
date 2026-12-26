// What the voice names is on the screen (#202): Sóng, the iron ore, the iron horse, and the fish of the đăng.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { runHeadless } from './story-run.js';
import { STEP } from './restless.js';
import { getEntity } from '../src/core/world/state.js';

const BASE = { 'intro.seen': true, 'prologue.started': true, 'prologue.done': true, 'giong.spoke': true };
async function at(place, flags = {}, clock = 540, grade = 2) {
  let session = null;
  const said = [];
  const failures = await runHeadless({ name: 'shown202', profile: { name: 'An', grade, lang: 'vi', seed: 7, flags: { ...BASE, ...flags } }, clock, at: place, steps: [] }, { onSession: (x) => {
    session = x;
    x.listen((e) => said.push(e));
  } });
  assert.deepEqual(failures, []);
  const run = (s) => { for (let i = 0; i < Math.round(s / STEP); i++) session.step(); };
  const hero = () => getEntity(session.state, 'hero');
  const get = (id) => getEntity(session.state, id);
  return { session, said, run, hero, get };
}
const wet = (h, e) => h.session.tileMap.groundAt(Math.floor(e.position.x / 2), Math.floor(e.position.z / 2)) === 'water';

test('Sóng swims along the bank beside the child, and a tap on it gives a splash and a happy sound', async () => {
  const h = await at(['phu-dong', 30, 64], { 'river.calmed': true });
  h.run(4);
  const s = h.get('friend:song');
  assert.ok(s, 'Sóng is in the river near the hero');
  assert.ok(wet(h, s), 'Sóng is in the water');
  const from = { ...s.position };
  let far = 0;
  for (let i = 0; i < 30; i++) {
    h.run(0.5);
    const p = h.get('friend:song');
    assert.ok(p && wet(h, p), 'Sóng stays in the water');
    far = Math.max(far, Math.hypot(p.position.x - from.x, p.position.z - from.z));
  }
  assert.ok(far > 2, 'Sóng swims');
  h.said.length = 0;
  h.session.command({ type: 'tap', target: { animal: 'friend:song' } });
  h.run(0.2);
  assert.deepEqual(h.said.filter((e) => e.type === 'sound').map((e) => e.sound).filter((x) => x !== 'tap'), ['splash', 'happy']);
  assert.ok(h.get('friend:song').hop, 'it jumps');
});

test('Sóng is not in the river before the talk of the river, and not far from it', async () => {
  assert.equal((await at(['phu-dong', 30, 64])).get('friend:song'), null);
  const h = await at(['phu-dong', 30, 30], { 'river.calmed': true });
  h.run(4);
  assert.equal(h.get('friend:song'), null);
});

test('the lump of ore lies on its rock, and flies to the counter at the press', async () => {
  const h = await at(['phu-dong', 49, 7]);
  h.run(1);
  assert.equal(h.get('find:ore1')?.look, 'ore-rock');
  const ore = h.get('find:ore1').position;
  h.session.command({ type: 'tap', target: { ground: { x: ore.x / 2, y: ore.z / 2, h: 0, thing: false, object: null } } });
  for (let i = 0; i < 12 && h.session.action()?.act !== 'look'; i++) h.run(0.5);
  assert.equal(h.session.action()?.act, 'look');
  h.said.length = 0;
  h.session.command({ type: 'hands', id: h.session.action()?.id });
  h.run(6);
  const gift = h.said.find((e) => e.type === 'gift');
  assert.deepEqual([gift?.from, gift?.give, gift?.look], ['find:ore1', { iron: 2 }, 'ore-lump']);
  assert.ok(h.said.some((e) => e.textKey === 'map.ore.found'), JSON.stringify(h.said.filter((e) => e.textKey).map((e) => e.textKey)));
  assert.equal(h.get('find:ore1').look, 'ore-rock-bare');
});

test('the iron horse at the forge: never pale, "keng" and a nod at a tap, and the button lets the child sit on it for a moment', async () => {
  const h = await at(['phu-dong', 58, 43], { 'horse.forged': true });
  h.run(1);
  const horse = h.get('steed:giong');
  assert.ok(horse);
  h.said.length = 0;
  h.session.command({ type: 'tap', target: { ground: { x: horse.position.x / 2, y: horse.position.z / 2, h: 0, thing: false, object: null } } });
  h.run(0.3);
  assert.ok(horse.nod, 'the horse moves its head');
  assert.ok(h.said.some((e) => e.sound === 'keng'));
  const line = h.said.find((e) => e.textKey?.startsWith('steed.'));
  assert.equal(line?.textKey, line?.id === 'npc:smith' ? 'steed.smith' : 'steed.name');
  h.run(4);
  assert.equal(h.session.action()?.act, 'sit', `the button: ${h.session.action()?.act}`);
  h.session.command({ type: 'hands', id: h.session.action()?.id });
  h.run(1);
  assert.ok(h.hero().sits, 'the child sits on the horse');
  assert.deepEqual([h.hero().position.x, h.hero().position.z], [horse.position.x, horse.position.z]);
  const place = { ...horse.position };
  h.run(8);
  assert.ok(!h.hero().sits, 'the child gets down');
  assert.deepEqual({ ...horse.position }, place, 'the horse stands still');
  assert.ok(!horse.see, 'the horse is never see-through');
  // On each side of the horse, the hero comes to the side that the view shows.
  for (const [dx, dz] of [[-3, -3], [0, -4], [-4, 0], [0, 0]]) {
    Object.assign(h.hero().position, { x: place.x + dx, z: place.z + dz });
    h.run(4);
    assert.ok(!horse.see, 'never see-through');
    const p = h.hero().position;
    const az = Math.PI / 4;
    assert.ok((p.x - place.x) * Math.sin(az) + (p.z - place.z) * Math.cos(az) > 0, `the hero stands in front of the horse (${dx}, ${dz}): ${(p.x - place.x).toFixed(1)}, ${(p.z - place.z).toFixed(1)}, ${h.session.screen}`);
  }
});
