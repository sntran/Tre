// Two faces in each talk (#213): for each person of the village and of Xóm Ruộng, and from each side of the
// person, the hero covers 10 % of the person at most, and the person covers 10 % of the hero at most.
import test from 'node:test';
import assert from 'node:assert/strict';
import { runHeadless } from './story-run.js';
import { storyFlags } from './days.js';
import { load } from './helpers.js';
import { getEntity, query } from '../src/core/world/state.js';
import { STEP } from '../src/core/story.js';
import { sizeOf } from '../src/core/world/sight.js';
import { FACES, onScreen, coverOn, hidden, faceSpot, faceTo } from '../src/core/faces.js';

const AZ = Math.PI / 4;
const person = { r: 0.55, h: 2 };

test('a figure on the screen: what stands nearer to the camera covers what is behind it, and the places side by side cover nothing', () => {
  const front = { x: Math.sin(AZ), z: Math.cos(AZ) };
  const right = { x: Math.cos(AZ), z: -Math.sin(AZ) };
  const at = (r, f) => ({ x: right.x * r + front.x * f, z: right.z * r + front.z * f, y: 0 });
  const box = (p) => onScreen(p, person, AZ);
  assert.ok(coverOn(box(at(0, 2)), box(at(0, 0))) > 0.5);
  assert.equal(coverOn(box(at(0, 0)), box(at(0, 2))), 0);
  assert.equal(coverOn(box(at(3.4, 1)), box(at(0, 0))), 0);
  for (let i = 0; i < 24; i++) {
    const h = { ...at(Math.sin(i / 24 * 2 * Math.PI) * 2.4, Math.cos(i / 24 * 2 * Math.PI) * 2.4), size: person };
    const q = { ...at(0, 0), size: person };
    if (hidden(h, q, AZ) <= FACES.most) continue;
    const to = faceSpot(h, q, AZ, { free: () => true });
    assert.ok(to && hidden({ ...to, size: person }, q, AZ) <= FACES.most);
    assert.ok(Math.hypot(to.x - h.x, to.z - h.z) < 6, 'a short step');
  }
  assert.equal(faceSpot({ ...at(0, 2), size: person }, { ...at(0, 0), size: person }, AZ, { free: () => false }), null);
  // Each face looks to the other person and to the camera.
  for (const s of [1, -1]) {
    const f = faceTo(at(0, 0), at(3 * s, 0), AZ);
    const d = { x: Math.sin(f), z: Math.cos(f) };
    assert.ok((d.x * right.x + d.z * right.z) * s > 0.5 && d.x * front.x + d.z * front.z > 0.5);
  }
});

// A talk with the person from 8 sides: tap on the person, then the button when the walk does not open the talk.
async function talksOf(name, at, place) {
  const found = [];
  for (let i = 0; i < 8; i++) {
    let s = null;
    await runHeadless({ name: 'faces', profile: { name: 'An', grade: 2, lang: 'vi', seed: 7, calling: 'fisher', flags: { ...storyFlags(), 'calling.chosen': true }, days: { day: 0, n: 1, jobs: ['loco', 'cart'], done: [], last: {}, count: {}, gifts: {} } }, clock: 600, at: place, steps: [{ wait: 0.4 }] }, { onSession: (x) => { s = x; } });
    const run = (sec, until = () => false) => { for (let k = 0; k < sec / STEP && !until(); k++) { s.step(); s.events(); } };
    for (let k = 0; s.screen && k < 20; k++) { s.command({ type: 'next' }); run(0.3); }
    const q = getEntity(s.state, name);
    const h = getEntity(s.state, 'hero');
    if (!q || q.hidden) return null;
    const a = (i / 8) * 2 * Math.PI;
    let open = null;
    for (const d of [2.2, 2.8]) {
      const p = { x: q.position.x + Math.sin(a) * d, z: q.position.z + Math.cos(a) * d };
      if (s.tileMap.walkable(Math.floor(p.x / 2), Math.floor(p.z / 2))) { open = p; break; }
    }
    if (!open) continue;
    Object.assign(h.position, open);
    let opened = null;
    s.listen((e) => { if (e.type === 'open' && e.speaker && e.speaker !== 'narrator') opened ??= e; });
    run(0.1);
    s.command({ type: 'tap', target: { person: name } });
    run(6, () => s.screen || (s.action()?.act === 'talk' && s.action().target === name && !h.route));
    if (!s.screen) s.command({ type: 'hands', id: s.action()?.id });
    run(3, () => s.screen);
    run(0.6);
    if (!opened) continue;
    const box = (e) => onScreen(e.position, sizeOf(e), AZ);
    found.push({ side: i, key: opened.textKey, over: coverOn(box(h), box(q)), under: coverOn(box(q), box(h)), turn: [h, q].map((e) => Math.sin(e.position.facing) * Math.sin(AZ) + Math.cos(e.position.facing) * Math.cos(AZ)), d: Math.hypot(h.position.x - q.position.x, h.position.z - q.position.z) });
  }
  return found;
}

for (const [title, place] of [['the village', ['phu-dong', 50, 27]], ['Xóm Ruộng', ['xom-ruong', 20, 20]]]) test(`in ${title} each talk shows two faces, from each side`, async () => {
  let s = null;
  await runHeadless({ name: 'faces', profile: { name: 'An', grade: 2, lang: 'vi', seed: 7, calling: 'fisher', flags: { ...storyFlags(), 'calling.chosen': true } }, clock: 600, at: place, steps: [{ wait: 0.4 }] }, { onSession: (x) => { s = x; } });
  const here = getEntity(s.state, 'hero').position;
  const people = query(s.state, 'person', 'position').filter((e) => !e.hidden && !e.riding && /^npc:/.test(e.id) && Math.hypot(e.position.x - here.x, e.position.z - here.z) < 200).map((e) => e.id);
  let talks = 0;
  for (const id of people) {
    const list = await talksOf(id, here, place);
    assert.ok(list?.length >= 5, `${id}: a talk from ${list?.length} sides`);
    for (const x of list) {
      talks += 1;
      assert.ok(x.over <= 0.1 && x.under <= 0.1, `${id} from side ${x.side}: ${x.over.toFixed(2)} ${x.under.toFixed(2)}`);
      assert.ok(x.turn.every((t) => t > 0.4), `${id} from side ${x.side}: a face away from the view ${x.turn}`);
    }
  }
  assert.ok(talks > 20, `${talks} talks`);
});

test('in the row of the five helpers, the hero hides none of the people that the line names, from each side of the row', async () => {
  const row = load('data/callings.json').callings.map((c) => `npc:${c.person}`);
  let seen = 0;
  for (const id of row) for (let i = 0; i < 8; i += 1) {
    let s = null;
    await runHeadless({ name: 'row', profile: { name: 'An', grade: 2, lang: 'vi', seed: 7, flags: storyFlags() }, clock: 9 * 1440 + 420, at: ['phu-dong', 50, 27], steps: [{ wait: 0.5 }] }, { onSession: (x) => { s = x; } });
    const run = (sec, until = () => false) => { for (let k = 0; k < sec / STEP && !until(); k += 1) { s.step(); s.events(); } };
    while (s.screen) { s.command({ type: 'next' }); run(0.2); }
    const h = getEntity(s.state, 'hero');
    const p = getEntity(s.state, id).position;
    Object.assign(h.position, { x: p.x + Math.sin((i * Math.PI) / 4) * 4, z: p.z + Math.cos((i * Math.PI) / 4) * 4 });
    const keys = [];
    s.listen((e) => { if (e.type === 'open') keys.push(e.textKey); });
    s.command({ type: 'tap', target: { person: id } });
    run(6, () => keys.includes('calling.row'));
    run(0.6);
    if (!keys.includes('calling.row')) continue;
    seen += 1;
    const box = (e) => onScreen(e.position, sizeOf(e), AZ);
    for (const other of row) {
      const over = coverOn(box(h), box(getEntity(s.state, other)));
      assert.ok(over <= 0.1, `${id} from side ${i}: the hero hides ${other}: ${over.toFixed(2)}`);
    }
  }
  assert.ok(seen >= 20, `the line of the row: ${seen} times`);
});
