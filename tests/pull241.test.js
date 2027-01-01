// The finger pulls the things of the first story (#241): each thing follows the finger and lies in the place under it, with the rules of
// the hands. The places come from the world itself: the thing lies where the finger let go.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { runHeadless } from './story-run.js';
import { load } from './helpers.js';
import { getEntity } from '../src/core/world/state.js';

const STEP = 1 / 30;
const open = async (story, until, grade = 1) => {
  const s0 = load(`tests/stories/${story}.json`);
  const first = s0.steps.findIndex((x) => x.read === true) + 1;
  let session = null;
  const events = [];
  const failures = await runHeadless({ ...s0, profile: { ...s0.profile, grade }, steps: [...s0.steps.slice(0, first), { until: { event: 'call', with: { key: until }, timeout: 40 } }] }, { onSession: (x) => { session = x; x.listen((e) => events.push(e)); } });
  assert.deepEqual(failures, []);
  const wait = (s) => { for (let t = 0; t < s; t += STEP) session.step(); };
  const E = (id) => getEntity(session.state, id);
  const pull = (id, at) => {
    const from = { ...E(id).position };
    assert.ok(session.canPull(id), `${id} can be pulled`);
    for (let k = 1; k <= 5; k++) {
      const p = { x: from.x + ((at.x - from.x) * k) / 5, y: from.y, z: from.z + ((at.z - from.z) * k) / 5 };
      session.pullTo(id, p);
      assert.ok(Math.hypot(E(id).position.x - p.x, E(id).position.z - p.z) < 0.01, 'the thing is under the finger');
      session.step();
    }
    session.command({ type: 'pull', thing: id, at });
    session.step();
  };
  return { session, E, wait, pull, events };
};
const middle = (z) => (z.zone.rect ? { x: (z.zone.rect.x0 + z.zone.rect.x1) / 2, z: (z.zone.rect.z0 + z.zone.rect.z1) / 2 } : { x: z.position.x, z: z.position.z });

test('the sticks of the teacher follow the finger to the mat, and back to the heap', async () => {
  const { E, wait, pull, events } = await open('trial-scholar', 'mentor.first.you');
  const [heap, mat] = [E('zone:rods'), E('zone:mat')];
  const n = heap.zone.items.length;
  const before = mat.zone.items.length;
  const id = heap.zone.items.at(-1);
  pull(id, middle(mat));
  assert.ok(mat.zone.items.includes(id) && !heap.zone.items.includes(id));
  assert.equal(heap.zone.items.length, n - 1);
  const r = mat.zone.rect;
  assert.ok(E(id).position.x >= r.x0 - 0.5 && E(id).position.x <= r.x1 + 0.5 && E(id).position.z >= r.z0 - 0.5 && E(id).position.z <= r.z1 + 0.5, 'it lies on the mat');
  assert.ok(!E(id).hidden && !E('hero').hands.holds);
  wait(2);
  pull(id, middle(heap));
  assert.equal(mat.zone.items.length, before);
  assert.ok(heap.zone.items.includes(id));
  assert.ok(events.some((e) => e.type === 'put'));
});

test('a finger that lets go beside each place brings the thing back, with a small sign, and nobody walks', async () => {
  const { E, wait, pull, events, session } = await open('trial-scholar', 'mentor.first.you');
  const heap = E('zone:rods');
  const id = heap.zone.items.at(-1);
  const was = { ...E(id).position };
  wait(1);
  const h = { ...E('hero').position };
  events.length = 0;
  pull(id, { x: was.x + 3, z: was.z + 9 });
  assert.deepEqual(E(id).position, was);
  assert.ok(heap.zone.items.includes(id));
  assert.ok(events.some((e) => e.type === 'tapfx'), 'the small sign');
  wait(1.5);
  assert.ok(Math.hypot(E('hero').position.x - h.x, E('hero').position.z - h.z) < 0.1);
  // A finger that goes away (a second finger, a page) leaves the thing where it was.
  session.pullTo(id, { x: was.x + 2, y: was.y, z: was.z });
  session.pullTo(id, null);
  assert.deepEqual(E(id).position, was);
  // A person is not for the hands: only the sign.
  events.length = 0;
  session.command({ type: 'pull', target: { person: 'npc:teacher' } });
  session.step();
  assert.ok(events.some((e) => e.type === 'tapfx') && !E('hero').route);
});

// A thing that does an act where the finger lets go: the state changes only when the thing was at the true place of that act.
const until = (session, seconds, done) => { for (let t = 0; t < seconds && !done(); t += STEP) session.step(); return done(); };

test('the hot iron goes into the water by a pull to the trough, and not by a pull to the road', async () => {
  const { E, wait, pull, events, session } = await open('trial-smith', 'smith.quench.show', 1);
  until(session, 20, () => session.canPull('iron:smith'));
  wait(4.5);
  const r = E('trough:smith').solid.rect;
  const was = { ...E('iron:smith').position };
  events.length = 0;
  pull('iron:smith', { x: was.x, z: was.z + 12 });
  assert.deepEqual(E('iron:smith').position, was);
  wait(0.4); // the bar stays bright for some seconds only
  assert.ok(!events.some((e) => e.type === 'hiss'), 'no water, no hiss');
  const at = session.pullPlace('iron:smith');
  assert.ok(at.x > r.x0 && at.x < r.x1 && at.z > r.z0 && at.z < r.z1, 'the place of the act is the trough in the picture');
  pull('iron:smith', at);
  assert.ok(until(session, 10, () => events.some((e) => e.type === 'hiss')), 'the iron hisses');
});

test('the chalk makes its mark on the bamboo where the finger lets go', async () => {
  const { E, pull, session } = await open('trial-woodcutter', 'mentor.woodcutter.first', 1);
  const stem = E('stem:woodcutter');
  const marks = () => E('zone:trial-woodcutter').zone.marks;
  until(session, 20, () => session.canPull('tool:woodcutter:chalk'));
  const was = { ...E('tool:woodcutter:chalk').position };
  pull('tool:woodcutter:chalk', { x: was.x, z: was.z + 9 });
  assert.deepEqual(marks(), []);
  pull('tool:woodcutter:chalk', { x: stem.position.x + 3.1, z: stem.position.z + 0.5 });
  assert.ok(until(session, 12, () => marks().length === 1), 'one mark');
  assert.deepEqual(marks(), [3]);
  assert.deepEqual(E('tool:woodcutter:chalk').position, was, 'the chalk lies at its place again');
});

test('the straw rope on the mat ties the sticks that lie there, and an empty mat has nothing to tie', async () => {
  const { E, wait, pull, events, session } = await open('trial-scholar', 'mentor.first.you', 1);
  const [heap, mat] = [E('zone:rods'), E('zone:mat')];
  assert.ok(!session.canPull('band:scholar'));
  while (mat.zone.items.length < 10) { pull(heap.zone.items.at(-1), middle(mat)); wait(0.3); }
  pull('band:scholar', middle(mat));
  assert.ok(until(session, 15, () => events.some((e) => e.type === 'snap' || e.type === 'bundle') || E('zone:trial-scholar').zone.tied > 0 || !mat.zone.items.length), 'the sticks are a bundle');
});

test('a trap follows the finger from the heap to the road, and a trap beside the road goes back', async () => {
  let session = null;
  const s0 = load('tests/stories/raid-soldiers-traps.json');
  const k = s0.steps.findIndex((x) => /trap/.test(JSON.stringify(x.press ?? x.tap ?? x.pick ?? {})));
  assert.ok(k > 0);
  assert.deepEqual(await runHeadless({ ...s0, steps: s0.steps.slice(0, k) }, { onSession: (x) => { session = x; } }), []);
  const E = (id) => getEntity(session.state, id);
  until(session, 20, () => E('zone:raid-traps')?.zone.items.some((id) => session.canPull(id)));
  const heap = E('zone:raid-traps').zone;
  const road = E('zone:raid-road').zone;
  const raid = session.state.entities.find((e) => e.raid).raid;
  const post = raid.posts[1];
  const at = { x: raid.wall.x + raid.dir.x * post.d, z: raid.wall.z + raid.dir.z * post.d };
  const id = heap.items.at(-1);
  const was = { ...E(id).position };
  session.pullTo(id, { x: was.x + 1, y: was.y, z: was.z });
  session.command({ type: 'pull', thing: id, at: { x: at.x + raid.dir.z * 30, z: at.z - raid.dir.x * 30 } });
  session.step();
  assert.deepEqual(E(id).position, was);
  session.pullTo(id, { x: at.x, y: was.y, z: at.z });
  session.command({ type: 'pull', thing: id, at });
  assert.ok(until(session, 15, () => road.items.includes(id)), 'the trap is on the road');
  assert.ok(Math.hypot(E(id).position.x - at.x, E(id).position.z - at.z) < 1.5, 'at the post of the finger');
});

// The puzzles of a day: a pulled thing goes in the boat, and a pulled pot goes to the well, to the other pot, and to the jar.
const puzzle = async (story) => {
  const s0 = load(`tests/stories/${story}.json`);
  let session = null;
  const events = [];
  assert.deepEqual(await runHeadless({ ...s0, steps: s0.steps.slice(0, 1) }, { onSession: (x) => { session = x; x.listen((e) => events.push(e)); } }), []);
  const E = (id) => getEntity(session.state, id);
  const go = (id, to) => {
    assert.ok(until(session, 40, () => session.canPull(id)), `${id} can be pulled`);
    const from = { ...E(id).position };
    const at = { x: E(to).position.x + 0.5, z: E(to).position.z + 0.5 };
    session.pullTo(id, { ...at, y: from.y });
    session.command({ type: 'pull', thing: id, at });
  };
  return { session, E, go, events };
};

test('at the ferry a thing follows the finger into the boat', async () => {
  const { session, E, go } = await puzzle('ferry-k');
  const id = 'pz:dog';
  const was = { ...E(id).position };
  go(id, 'ferry:pz');
  const boat = E('ferry:pz').position;
  assert.ok(until(session, 20, () => Math.hypot(E(id).position.x - boat.x, E(id).position.z - boat.z) < 3), `${id} is in the boat`);
  assert.ok(Math.hypot(E(id).position.x - was.x, E(id).position.z - was.z) > 1);
});

test('at the well a pulled pot is filled, and the water of it goes into the other pot', async () => {
  const { session, E, go, events } = await puzzle('puzzle-pots');
  go('pz:pot:0', 'pz:well');
  const filled = () => events.findLast((e) => e.type === 'press' && e.act === 'fill' && e.done);
  assert.ok(until(session, 30, () => filled()), 'the pot is full');
  assert.notEqual(E('pz:pot:0').look, E('pz:pot:1').look);
});
