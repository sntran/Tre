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
