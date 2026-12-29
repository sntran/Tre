// No figure is inside another one in a scene that the game sets up (#216: "I am sitting inside the gray animal").
// Each story of the tests opens its talks; at each box of a talk the hero, Nghé, and the people near the hero stand
// apart, on the ground and on the screen.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { runHeadless } from './story-run.js';
import { STEP } from './restless.js';
import { load } from './helpers.js';
import { getEntity, query } from '../src/core/world/state.js';
import { sizeOf } from '../src/core/world/sight.js';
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

// The pairs of figures that are too near now: the hero, Nghé, and the people near the hero.
function pairs(session) {
  const S = session.state;
  const hero = getEntity(S, 'hero');
  const figs = S.entities.filter((e) => (e === hero || e.person || e.follow) && e.position && !e.hidden && !e.riding && e.id !== hero.riding && !String(e.id).startsWith('mount:') && sizeOf(e) && Math.hypot(e.position.x - hero.position.x, e.position.z - hero.position.z) <= 7)
    .map((e) => ({ id: e.id, ...e.position, size: sizeOf(e), long: Boolean(e.follow) }));
  const out = [];
  for (const [i, a] of figs.entries()) for (const b of figs.slice(i + 1)) if (insideOf(a, b)) out.push(`${a.id} in ${b.id}`);
  return out;
}

const NAMES = readdirSync(new URL('./stories', import.meta.url)).filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5));
for (const name of NAMES) {
  test(`${name}: at each box of a talk, no figure is inside another one`, async () => {
    const story = load(`tests/stories/${name}.json`);
    const bad = [];
    let session = null;
    let open = null;
    await runHeadless(story, { onSession: (x) => {
      session = x;
      const step = x.step;
      x.listen((e) => { if (e.type === 'open' && e.screen === 'dialogue') open = { key: e.textKey, at: x.state.tick }; if (e.type === 'close') open = null; });
      x.step = (...a) => {
        const r = step(...a);
        if (open && (x.state.tick - open.at) * STEP >= 1) {
          for (const p of pairs(x)) bad.push(`${open.key}: ${p}`);
          open = null;
        }
        return r;
      };
    } });
    assert.ok(session);
    assert.deepEqual([...new Set(bad)], []);
  });
}
