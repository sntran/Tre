// A child who is shut in (#215): at grade 5 the teacher stood in the only way out between the wall and a post, a pot
// stood on the other side, and the big button did nothing for 406 presses. The person steps aside, and the walk of the
// touch goes on by itself.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runHeadless } from './story-run.js';
import { addEntity, getEntity } from '../src/core/world/state.js';

const story = JSON.parse(readFileSync(new URL('./stories/trial-scholar.json', import.meta.url)));
const WAY = { x: 18824.4, z: 12541.4 }; // the middle of the way out, between the wall and the post: no body goes past the teacher (#241)
const IN = { x: 18828.41, z: 12540.31 }; // the small place

test('a person who shuts the child in steps aside, and one touch on a bundle brings the child to it', async () => {
  let s = null;
  await runHeadless({ ...story, profile: { ...story.profile, grade: 5 }, steps: story.steps.slice(0, 2) }, { onSession: (x) => { s = x; } });
  const run = (sec) => {
    for (let i = 0; i < sec * 20; i++) {
      s.step(0.05);
      s.events();
    }
  };
  const open = () => s.state.entities.some((e) => e.zone?.trial === 'scholar');
  for (let i = 0; i < 36 && (!open() || s.screen); i++) {
    s.command({ type: s.screen ? 'next' : 'hands' });
    run(1);
  }
  assert.ok(open(), 'the work of the teacher is open');
  const hero = getEntity(s.state, 'hero');
  const teacher = getEntity(s.state, 'npc:teacher');
  const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  addEntity(s.state, { id: 'post:test', position: { x: 18825, y: 6, z: 12543 }, solid: { rect: { x0: 18824.3, x1: 18825.7, z0: 12542.9, z1: 12544.4 } } });
  Object.assign(teacher.position, WAY);
  teacher.schedule.scene = { ...WAY, until: s.state.tick + 4000 };
  Object.assign(hero.position, IN);
  const rod = s.state.entities.filter((e) => /^rodbundle:/.test(e.id) && e.position.x < 18820).sort((a, b) => b.position.x - a.position.x)[0];
  assert.ok(dist(rod.position, hero.position) > 8, 'the bundle is on the other side of the teacher');
  s.command({ type: 'tap', target: { thing: rod.id } });
  run(9);
  assert.ok(dist(teacher.position, WAY) > 1.5, 'the teacher stepped aside');
  assert.ok(dist(hero.position, rod.position) <= 5, `the child is ${dist(hero.position, rod.position).toFixed(1)} half blocks from the bundle`);
});
