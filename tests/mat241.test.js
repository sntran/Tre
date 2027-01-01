// The first work of the game, done again (#241): ten large sticks on a large mat. Each stick that lies down is counted aloud, and its
// place shows the number. At K and grade 1 the child makes both bundles, and then sees them side by side: "Hai bó, hai chục que."
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runHeadless } from './story-run.js';
import { getEntity } from '../src/core/world/state.js';
import { matSlot, matNumbers } from '../src/core/world/systems/work.js';
import { sessionCamera } from '../src/world/hit.js';

const load = (path) => JSON.parse(readFileSync(new URL(`../${path}`, import.meta.url), 'utf8'));
const vi = load('i18n/vi.json');
const STEP = 1 / 30;

async function atMat(grade) {
  const story = load('tests/stories/trial-scholar.json');
  const first = story.steps.findIndex((x) => x.read === true);
  let s = null;
  const failures = await runHeadless({ ...story, profile: { ...story.profile, grade }, steps: story.steps.slice(0, first + 1) }, { onSession: (x) => { s = x; } });
  assert.deepEqual(failures, []);
  const g = { s, said: [], ent: (id) => getEntity(s.state, id) };
  s.listen((e) => { if (e.type === 'open' && e.screen === 'callout') g.said.push({ key: e.textKey, id: e.id, params: e.params }); });
  g.run = (sec, until = () => false) => { for (let i = 0; i < sec / STEP && !until(); i++) { if (s.screen) s.command({ type: ['dialogue', 'say'].includes(s.screen) ? 'next' : 'close' }); s.step(); s.events(); } };
  g.run(12);
  g.mat = () => g.ent('zone:mat').zone;
  g.press = () => { s.command({ type: 'hands', id: s.action()?.id ?? null }); g.run(1); };
  // The picture is the judge: each stick that the state has on the mat lies at its place on the drawn mat, and the places
  // with a number are the places with a stick.
  g.judge = () => {
    const { items, x, z } = g.mat();
    const at = items.map((id) => g.ent(id).position);
    at.forEach((p, i) => {
      const q = matSlot(g.mat(), i);
      assert.ok(Math.hypot(p.x - q.x, p.z - q.z) < 0.05, `stick ${i + 1} lies at its place`);
      assert.ok(p.x > x && p.x < x + 9 && p.z > z - 0.5 && p.z < z + 5, `stick ${i + 1} lies on the mat`);
    });
    const nums = matNumbers(s.state);
    assert.deepEqual(nums.map((q) => q.n), items.slice(0, 10).map((_, i) => i + 1));
    nums.forEach((q, i) => {
      const near = at.map((p, k) => ({ k, d: Math.hypot(p.x - q.x, p.z - q.z) })).sort((a, b) => a.d - b.d)[0];
      assert.equal(near.k, i, `number ${q.n} is beside its own stick`);
    });
  };
  return g;
}

for (const grade of [0, 1]) {
  test(`grade ${grade || 'K'}: each stick is counted aloud, the child makes both bundles, and then hears how many tens they are`, async () => {
    const g = await atMat(grade);
    const total = g.ent('zone:rods').zone.items.length;
    const bundles = Math.floor(total / 10);
    let tied = 0;
    g.s.listen((e) => { if (e.type === 'tie') tied += 1; });
    for (let b = 0; b < bundles; b++) {
      for (let n = 1; n <= 10; n++) {
        g.said.length = 0;
        const before = { ...g.ent('hero').position };
        g.press();
        assert.equal(g.mat().items.length, n, `bundle ${b + 1}, press ${n}: one stick`);
        assert.ok(g.said.some((l) => l.key === `num.${n}`), `bundle ${b + 1}: "${vi[`num.${n}`]}" is heard: ${g.said.map((l) => l.key)}`);
        g.judge();
        if (b || n > 1) assert.ok(Math.hypot(before.x - g.ent('hero').position.x, before.z - g.ent('hero').position.z) < 0.5, 'no step between two sticks');
      }
      const was = tied;
      for (let k = 0; k < 4 && tied === was; k++) g.press();
      assert.equal(tied, was + 1, 'the tie is a press of the child');
      g.run(1);
    }
    g.run(6);
    const line = g.said.find((l) => l.key === 'scholar.tens');
    assert.ok(line, `the tens: ${g.said.map((l) => l.key)}`);
    assert.equal(line.params.n.key, `num.${bundles}`);
  });
}

test('from grade 2 on, one press may still take a whole bundle, and the mat is the mat of before', async () => {
  const g = await atMat(2);
  assert.ok(!(g.mat().big > 1));
  assert.deepEqual(matNumbers(g.s.state), []);
});

test('on a phone each stick of the heap and of the mat is a good size for a finger, and all of them are in the view', async () => {
  const g = await atMat(1);
  for (let n = 0; n < 5; n++) g.press();
  const cam = sessionCamera(g.s, { az: g.s.viewAngle(), width: 390, height: 844 });
  const px = (p) => cam.project(p.x / 2, p.y / 2, p.z / 2);
  for (const e of g.s.state.entities.filter((x) => x.item?.kind === 'rod' && !x.hidden && x.position)) {
    const a = px({ ...e.position, z: e.position.z - 0.84 });
    const b = px({ ...e.position, z: e.position.z + 0.84 });
    const q = px(e.position);
    assert.ok(Math.hypot(a.x - b.x, a.y - b.y) > 24, `${e.id}: ${Math.hypot(a.x - b.x, a.y - b.y).toFixed(0)} px long`);
    assert.ok(q.x > 0 && q.x < 390 && q.y > 130 && q.y < 844, `${e.id} at ${q.x.toFixed(0)}, ${q.y.toFixed(0)}`);
  }
});
