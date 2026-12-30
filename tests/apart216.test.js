// No figure is inside another one in a scene that the game sets up (#216: "I am sitting inside the gray animal").
// The rules are here. The runner of the stories (storyTests in tests/story-run.js) holds them in each story: at each box
// of a talk the hero, Nghé, and the people near the hero stand apart.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { FACES, insideOf, hidden, spaceFor } from '../src/core/faces.js';
import { getEntity } from '../src/core/world/state.js';
import { sizeOf } from '../src/core/world/sight.js';
import { runHeadless } from './story-run.js';
import { storyFlags } from './days.js';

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

// A child who reads slowly: each box stays open for six seconds, and the figures move on in that time.
async function slowly(story, name, look) {
  let s = null;
  await runHeadless({ ...story, steps: [] }, { onSession: (x) => { s = x; } });
  let box = null;
  const boxes = [];
  const run = (sec) => {
    for (let i = 0; i < sec * 20; i++) {
      s.step(0.05);
      for (const e of s.events()) {
        if (e.type === 'open' && e.screen === 'dialogue') box = e;
        if (e.type === 'close') box = null;
      }
    }
  };
  const p = getEntity(s.state, `npc:${name}`).position;
  for (let i = 0; i < 20 && !box; i++) {
    s.command({ type: 'tap', target: { x: p.x / 2, y: p.z / 2, person: `npc:${name}` } });
    run(0.7);
    if (!box) s.command({ type: 'hands' });
    run(0.7);
  }
  assert.ok(box, `the talk with ${name} opens`);
  while (box) {
    boxes.push(box.textKey);
    for (let t = 0; t < 6; t++) {
      run(1);
      look(s, box, t);
    }
    s.command({ type: 'next' });
    run(0.2);
  }
  return boxes;
}

test('the mother of Gióng stays where she speaks, also when the child reads slowly', async () => {
  const flags = Object.fromEntries(Object.entries(storyFlags()).filter(([k]) => /^(intro|prologue|trial|hamlet|bridge|sword|call)/.test(k)));
  let first = null;
  const boxes = await slowly({ name: 'messenger', profile: { name: 'An', grade: 1, lang: 'vi', flags }, clock: 3 * 1440 + 540, at: ['phu-dong', 33.4, 24.5] }, 'messenger', (s, box) => {
    if (box.speaker !== 'mother') return;
    const [m, q] = ['mother', 'messenger'].map((id) => getEntity(s.state, `npc:${id}`).position);
    first ??= { ...m };
    assert.ok(Math.hypot(m.x - first.x, m.z - first.z) < 0.5, 'she does not walk home in her own line');
    assert.ok(!insideOf(m, q), 'not in the messenger');
  });
  assert.ok(first, boxes.join());
});

test('baby Gióng gets up and stands to the end of his lines, and he hides no face', async () => {
  const story = JSON.parse(readFileSync(new URL('./stories/giong-speaks.json', import.meta.url)));
  const boxes = await slowly(story, 'giong-boy', (s, box, t) => {
    const [g, h, m] = ['npc:giong-boy', 'hero', 'npc:mother'].map((id) => getEntity(s.state, id));
    assert.ok(!g.lie, `${box.textKey}: he stands`);
    const f = (e) => ({ ...e.position, size: sizeOf(e) });
    for (const o of [h, m]) if (t > 0) assert.ok(hidden(f(g), f(o), s.viewAz()) <= FACES.most, `${box.textKey}: Gióng and ${o.id}`);
  });
  assert.equal(boxes.length, 3);
});
