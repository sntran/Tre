// The hand decides at a mat (#227): each work with a touch and a press, with a second touch, with a touch on the place,
// and with a finger that pulls; each help with its red circle; and a pull that is never a walk.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { playHand, WAYS, POINTS } from '../tools/robot/hand.mjs';
import { matFinger, matPoint, tapTarget } from '../src/world/hit.js';
import { LINES as CUT } from '../src/works/cat-banh/data.js';
import { LINES as WRAP } from '../src/works/goi-banh/data.js';
import { LINES as NIGHT } from '../src/works/noi-banh/data.js';
import { extentOf } from '../src/world/tetthings.js';
import { frameKey } from '../src/works/goi-banh/view.js';

const vi = JSON.parse(readFileSync(new URL('../i18n/vi.json', import.meta.url), 'utf8'));
const GRADES = [0, 1, 2, 3, 4, 5];
const words = (v) => (typeof v === 'string' ? [v] : Object.values(v).flatMap(words));

for (const work of ['goi-banh', 'noi-banh', 'cat-banh']) {
  for (const way of WAYS) {
    test(`${work}, the hand that knows (${way}): right at the first try at each grade, and the child never stands up`, async () => {
      for (const grade of GRADES) {
        const r = await playHand(work, grade, { way });
        const where = `${work} ${way} grade ${grade}`;
        assert.ok(r.done, `${where}: ${JSON.stringify(r.parts)}`);
        assert.equal(r.stood, 0, where);
        assert.ok(r.looks > 20, `${where}: the eye looked ${r.looks} times`);
        assert.deepEqual(r.picture, [], `${where}: the picture and the state are not the same`);
        assert.ok(r.skills.length >= 2 && r.skills.every((e) => e.solved && e.first), `${where}: ${JSON.stringify(r.skills.map((e) => [e.solved, e.first]))}`);
        assert.deepEqual(r.blind, [], `${where}: a line points at nothing`);
        // The cut: so many touches for a child who knows.
        for (const [part, n] of Object.entries(r.parts)) {
          const m = /^cat-banh:(\d):strings$/.exec(part);
          if (!m) continue;
          const most = grade === 5 ? 14 : grade === 0 || (grade === 1 && m[1] === '0') ? 6 : grade >= 3 ? 14 : 8;
          assert.ok(n <= most, `${where}, cake ${m[1]}: ${n} touches, at most ${most}`);
        }
      }
    });
  }
  test(`${work}, two wrong tries in each part: each line of a help has the red circle on a thing in sight, and the play ends`, async () => {
    const lines = { 'goi-banh': WRAP, 'noi-banh': NIGHT, 'cat-banh': CUT }[work];
    const helps = new Set();
    for (const grade of GRADES) {
      const r = await playHand(work, grade, { wrong: 2 });
      const where = `${work} grade ${grade}`;
      assert.ok(r.done, where);
      assert.ok(r.skills.some((e) => !e.solved) || work === 'goi-banh', `${where}: a wrong try`);
      assert.deepEqual(r.blind, [], where);
      assert.deepEqual(r.picture, [], where);
      const told = r.lines.filter((k) => /\.help/.test(k ?? ''));
      assert.ok(told.length, `${where}: the help comes`);
      for (const k of told) helps.add(k);
    }
    // All the helps of the work were there, but the ones of a wave only.
    const all = words(lines).filter((k) => /\.help/.test(k));
    assert.deepEqual(all.filter((k) => !helps.has(k)), [], `${work}: a help that no wrong try shows`);
    assert.ok([...helps].filter((k) => POINTS.test(vi[k])).length >= 1);
  });
}
for (const way of ['press', 'pull']) {
  test(`the evening of Tết with the hand that knows (${way}): all first tries, and the child never stands up`, async () => {
    for (const grade of way === 'press' ? [0, 5] : [1, 4]) {
      const r = await playHand('tet', grade, { way });
      assert.ok(r.done && r.stood === 0, `grade ${grade}`);
      assert.ok(r.skills.length >= 6 && r.skills.every((e) => e.solved && e.first), `grade ${grade}`);
      assert.deepEqual(r.blind, [], `grade ${grade}`);
    }
  });
}

// A camera with no perspective, as in the game.
const cam = { project: (x, y, z) => ({ x: 200 + (x - z) * 40, y: 300 + (x + z) * 20 - y * 32 }) };

test('a finger at the mat: only the drawn round stick makes the child stand up; each other pull is no walk', () => {
  const spots = [{ id: 'rice', at: { x: 2, y: 1, z: 2 }, r: 2, floor: 0 }];
  const stick = { x: 74, y: 700, r: 58 };
  assert.equal(matFinger({ x: 80, y: 710 }, cam, spots, stick), 'stick');
  assert.deepEqual(matFinger({ x: 205, y: 330 }, cam, spots, stick), { pull: 'rice' });
  // The corner at the lower left, beside the stick: in the open world a stick starts there, at the mat it does not.
  assert.equal(matFinger({ x: 74, y: 600 }, cam, spots, stick), 'still');
  assert.equal(matFinger({ x: 80, y: 710 }, cam, spots, null), 'still', 'a mouse has no stick');
});

test('the place under a finger on the mat, and the touch that has it', () => {
  for (const [x, z] of [[0, 0], [3, -5], [20.5, 58]]) for (const floor of [0, 2]) {
    const p = cam.project(x / 2, floor / 2, z / 2);
    const q = matPoint(p, cam, floor);
    assert.ok(Math.hypot(q.x - x, q.z - z) < 1e-6, `${x} ${z} ${floor}`);
  }
  const t = tapTarget({ x: 205, y: 330 }, { cam, spots: [{ id: 'rice', at: { x: 2, y: 1, z: 2 }, r: 2, floor: 0 }] });
  assert.equal(t.work, 'rice');
  assert.ok(Number.isFinite(t.at.x) && Number.isFinite(t.at.z));
});

// #225: at the mat of the king the view has another angle, and a pull from the corner of the cake took no string.
test('the circle of a thing has one size at each angle of the view: a finger at the corner of a cake has the cake', async () => {
  const { VIEW } = await import('../src/world/view.js');
  const { SIDE } = await import('../src/works/cat-banh/rules.js');
  const e = VIEW.elevation;
  const r = SIDE * 0.72; // as the spot of the cake in the work (unit 1)
  const corner = (SIDE / 2) * Math.SQRT2;
  for (let turn = 0; turn < 4; turn++) {
    const az = Math.PI / 4 + (turn * Math.PI) / 2;
    const turned = { project: (x, y, z) => ({ x: 200 + 12 * (x * Math.cos(az) - z * Math.sin(az)), y: 400 + 12 * ((x * Math.sin(az) + z * Math.cos(az)) * Math.sin(e) - y * Math.cos(e)) }) };
    const spots = [{ id: 'cake0', at: { x: 0, y: 0, z: 0 }, r, floor: 0 }];
    for (const [x, z] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      // The corners of the cake on the screen: left, right, up, and down.
      const q = turned.project((corner / 2) * (x * Math.cos(az) + z * Math.sin(az)), 0, (corner / 2) * (z * Math.cos(az) - x * Math.sin(az)));
      assert.deepEqual(matFinger(q, turned, spots, null), { pull: 'cake0' }, `angle ${turn}, corner ${x} ${z}`);
    }
    assert.equal(matFinger({ x: 200 + 6 * corner * 1.6, y: 400 }, turned, spots, null), 'still', `angle ${turn}: far outside`);
  }
});

test('the pale ring lies outside the thing: it is larger than a frame', () => {
  for (const key of [frameKey(4, 4), frameKey(4, 6)]) {
    const [x, z] = extentOf(key);
    const ring = extentOf(`tet:vanh:${Math.round((x + 0.35) * 8)}:${Math.round((z + 0.35) * 8)}`);
    assert.ok(ring[0] > x + 0.1 && ring[1] > z + 0.1, `${key}: ${ring}`);
  }
  assert.equal(extentOf('rice-bowl'), null);
});

test('a tray that a finger pulls to the frame goes back to its place, for the next layer', async () => {
  const home = {};
  let pulls = 0;
  await playHand('goi-banh', 1, { way: 'pull', look: (s, e) => {
    if (e || s.workState('goi-banh')?.part !== 'layers') return;
    for (const k of ['rice', 'bean', 'meat']) {
      const t = s.state.entities.find((x) => x.id === `goi-banh:${k}`);
      if (!t || t.hidden) continue;
      home[k] ??= { ...t.position };
      if (Math.hypot(t.position.x - home[k].x, t.position.z - home[k].z) < 0.3) { pulls += 1; home[k].now = 0; } else {
        home[k].now = (home[k].now ?? 0) + 1; // seconds away from its place in one go
        home[k].away = Math.max(home[k].away ?? 0, home[k].now);
      }
    }
  } });
  assert.ok(pulls > 6);
  assert.ok(Object.values(home).every((h) => (h.away ?? 0) <= 2), JSON.stringify(home));
});
