// One press takes a thing from its heap and puts it on its place, from each side of the heap (#9). A
// child came to the bed of bà lang from the outer side: the press only took the bunch, the next tap on the
// bed put it back, and nothing came into the basket.
import test from 'node:test';
import assert from 'node:assert/strict';
import { runHeadless } from './story-run.js';
import { STEP } from './restless.js';
import { load } from './helpers.js';
import { getEntity, query } from '../src/core/world/state.js';

const SIDES = 8;
const FAR = 13; // half blocks from the middle of the heaps to the start of the walk

for (const { scene, kind, grades, place } of [
  { scene: 'trial-healer', kind: 'herb-', grades: [0, 3, 4, 5], place: /^basket$/ },
  { scene: 'forge-horse', kind: 'ore', grades: [0, 3], place: /^hearth$/ },
]) {
  for (const grade of grades) {
    test(`${scene}, grade ${grade || 'K'}: from each side, one press puts the thing on its place`, async () => {
      const story = load(`tests/stories/${scene}.json`);
      let session = null;
      const first = story.steps.findIndex((s) => s.read === true) + 1;
      await runHeadless({ ...story, profile: { ...story.profile, grade }, steps: story.steps.slice(0, first) }, { onSession: (x) => { session = x; } });
      const E = (id) => getEntity(session.state, id);
      const run = (sec) => {
        for (let i = 0; i < sec / STEP; i++) {
          if (session.screen) session.command({ type: session.screen === 'dialogue' || session.screen === 'say' ? 'next' : 'close' });
          session.step();
          session.events();
        }
      };
      run(45); // the person shows the work first
      const free = query(session.state, 'item', 'position').filter((e) => String(e.item.kind).startsWith(kind) && String(e.item.task).startsWith('trial-') && !e.item.held && !e.item.fixed && !/^leaf-/.test(e.item.zone ?? '')); // the bunches on the leaves are the example of bà lang
      assert.ok(free.length > 3, 'the heaps have things');
      const mid = { x: free.reduce((a, e) => a + e.position.x, 0) / free.length, z: free.reduce((a, e) => a + e.position.z, 0) / free.length };
      // The things at the four outer sides of the heaps.
      const ends = new Set([['x', 1], ['x', -1], ['z', 1], ['z', -1]].map(([k, s]) => free.reduce((a, b) => (s * b.position[k] > s * a.position[k] ? b : a)).id));
      let tries = 0;
      for (const id of ends) {
        for (let n = 0; n < SIDES; n++) {
          const at = { x: mid.x + Math.cos((n * 2 * Math.PI) / SIDES) * FAR, z: mid.z + Math.sin((n * 2 * Math.PI) / SIDES) * FAR };
          if (!session.tileMap.walkable(Math.floor(at.x / 2), Math.floor(at.z / 2))) continue;
          Object.assign(E('hero').position, at);
          delete E('hero').route;
          run(0.1);
          session.command({ type: 'tap', target: { thing: id } });
          run(4);
          const act = session.action();
          assert.equal(act?.act, 'put', `${id} from side ${n}: the button is ${act?.act} at ${JSON.stringify(E('hero').position)}`);
          assert.match(String(act.target).replace('zone:', ''), place);
          tries += 1;
        }
      }
      assert.ok(tries > 8, `${tries} tries`);
      // The press puts the thing there, and the hands are free again.
      const count = () => query(session.state, 'zone').filter((z) => place.test(z.zone.id)).reduce((a, z) => a + z.zone.items.length, 0);
      const before = count();
      session.command({ type: 'hands', id: session.action()?.id });
      run(1.5);
      assert.equal(count(), before + 1, 'the thing is on its place');
      assert.equal(E('hero').hands?.holds ?? null, null);
    });
  }
}
