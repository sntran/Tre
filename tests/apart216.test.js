// No figure is inside another one in a scene that the game sets up (#216: "I am sitting inside the gray animal").
// The rules are here. The runner of the stories (storyTests in tests/story-run.js) holds them in each story: at each box
// of a talk the hero, Nghé, and the people near the hero stand apart.
import test from 'node:test';
import assert from 'node:assert/strict';
import { FACES, insideOf, hidden, spaceFor } from '../src/core/faces.js';

const AZ = Math.PI / 4;
const person = { r: 0.55, h: 2 };

test('the body of Nghé is long, and the body of a person is round', () => {
  const p = (x, z) => ({ x, z });
  assert.ok(insideOf(p(0, 0), p(1, 0)));
  assert.ok(!insideOf(p(0, 0), p(1.6, 0)));
  const nghe = { x: 0, z: 0, facing: 0, long: true };
  assert.ok(insideOf(nghe, p(0, 2.6)), 'at her nose');
  assert.ok(!insideOf(nghe, p(2.6, 0)), 'at her side');
});

test('a crowd at one place gets room: each figure goes to its own free spot, and none hides another one', () => {
  const at = (id, x, z) => ({ id, x, y: 0, z, facing: 0, size: person });
  const fixed = [at('hero', 0, 0), at('mother', 3.4 * Math.cos(AZ), -3.4 * Math.sin(AZ))];
  const crowd = [at('a', 0.4, 0.3), at('b', 0.2, -0.8), { ...at('nghe', 0, 0.2), size: { r: 1, h: 1.6 }, long: true }];
  const moves = spaceFor(fixed, crowd, AZ, { free: () => true, ground: () => 0 });
  assert.equal(moves.length, 3);
  const all = [...fixed, ...crowd.map((f) => ({ ...f, ...moves.find((m) => m.id === f.id) }))];
  for (const [i, a] of all.entries()) for (const b of all.slice(i + 1)) {
    assert.ok(!insideOf(a, b), `${a.id} in ${b.id}`);
    assert.ok(hidden(a, b, AZ) <= FACES.most, `${a.id} hides ${b.id}`);
  }
  assert.deepEqual(spaceFor(fixed, [at('far', 9, 9)], AZ, { free: () => true, ground: () => 0 }), [], 'who has room does not move');
});
