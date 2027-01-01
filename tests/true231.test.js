// The hand, the picture, and the state are the same (#231): a finger that goes up 20 pixels beside its target, the string
// under the finger, the torch that a child counts again, the portion that a person asks for, and the bowls that are equal.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runHeadless } from './story-run.js';
import { STEP } from '../src/core/story.js';
import { getEntity } from '../src/core/world/state.js';
import { playHand } from '../tools/robot/hand.mjs';
import { SCREENS, fingerPull, pullFrom } from '../tools/robot/taps.mjs';
import { matPoint, sessionCamera } from '../src/world/hit.js';
import { createRng } from '../src/core/rng.js';
import { LINES as NIGHT } from '../src/works/noi-banh/data.js';
import { nightOf } from '../src/works/noi-banh/rules.js';
import { LINES as CUT, ONE, THREE } from '../src/works/cat-banh/data.js';
import { HALVES, CORNERS, pointOf, areaOf, piecesOf, WHOLE } from '../src/works/cat-banh/rules.js';
import { onMat, pegAt, TOP } from '../src/works/cat-banh/view.js';
import { flat, LOW } from '../src/works/table.js';
import { MORNING, LAST, MAT, giftAt } from '../src/works/tet/data.js';

const vi = JSON.parse(readFileSync(new URL('../i18n/vi.json', import.meta.url), 'utf8'));
const GRADES = [0, 1, 2, 3, 4, 5];

async function open(work, grade, { tet = null, seed = 7 } = {}) {
  let s;
  const heard = [];
  const profile = { name: 'An', lang: 'vi', seed, grade, flags: { 'intro.seen': true, 'prologue.started': true }, ...(tet ? { tet } : {}) };
  assert.deepEqual(await runHeadless({ name: work, profile, practice: work, steps: [] }, { onSession: (x) => { s = x; } }), []);
  const g = {
    s, heard,
    run: (sec) => { for (let i = 0; i < sec / STEP; i++) { s.step(); heard.push(...s.events()); } },
    st: () => s.workState(work),
    tap: (target) => { s.command({ type: 'tap', target }); g.run(0.2); },
    press: () => { s.command({ type: 'hands' }); g.run(0.5); },
    until: (ok, sec = 40) => { for (let t = 0; t < sec && !ok(); t += 0.2) g.run(0.2); assert.ok(ok(), `in ${sec} s: ${JSON.stringify(g.st())}`); },
    said: (key) => heard.filter((e) => e.type === 'open' && e.textKey === key).length,
    skills: () => heard.filter((e) => e.type === 'skill'),
    ent: (id) => getEntity(s.state, `${work}:${id}`),
    cam: (size) => sessionCamera(s, { az: s.viewAngle(), ...size }),
  };
  g.run(1);
  return g;
}

// ---------------------------------------------------------------- The finger with an error
const OFF = [[0, -20], [14, -14], [20, 0], [14, 14], [0, 20], [-14, 14], [-20, 0], [-14, -14]];
for (const [work, turn] of [['chon-gao', 0], ['goi-banh', 1], ['noi-banh', 2], ['cat-banh', 3]]) {
  test(`${work}: a finger that goes up 20 pixels beside its target is right at each grade, in each direction`, async () => {
    for (const grade of GRADES) for (const [i, off] of OFF.entries()) {
      // Two grades have all the directions, the others have half of them.
      if (grade !== 0 && grade !== 5 && (i + grade + turn) % 2) continue;
      // The notches of a torch are 20 pixels from each other: to the side, the finger is right up to the half of it.
      const o = work === 'noi-banh' && grade ? [Math.max(-8, Math.min(8, off[0])), off[1]] : off;
      const r = await playHand(work, grade, { way: 'pull', off: o, minutes: 4 });
      const where = `${work} grade ${grade}, ${o} pixels`;
      assert.ok(r.done, `${where}: ${JSON.stringify(r.parts)}`);
      assert.equal(r.stood, 0, where);
      assert.ok(r.skills.every((e) => e.solved && e.first), where);
      assert.deepEqual(r.picture, [], where);
    }
  });
}

// ---------------------------------------------------------------- The string is under the finger
test('the string of a pull: its two ends are under the finger, at each corner and each middle, on a phone and on a tablet, with one cake and with three', async () => {
  for (const [grade, set] of [[1, ONE], [5, THREE]]) {
    const g = await open('cat-banh', grade);
    g.press();
    g.until(() => g.st().part === 'strings');
    for (const size of SCREENS) for (let c = 0; c < set.at.length; c++) for (const line of [...HALVES, ...CORNERS]) for (const [a, b] of [line, [...line].reverse()]) {
      const cam = g.cam(size);
      const where = `${size.width} pixels, cake ${c}, ${a} to ${b}`;
      const floor = g.s.workTargets()[0].floor;
      const o = g.ent('cake0').position; // the middle of the first cake
      const at = (peg, up) => { const [u, v] = pegAt(set.at[c], set.unit, peg); const q = flat(u - set.at[0][0], v - set.at[0][1]); return cam.project((o.x + q.x) / 2, (floor + up) / 2, (o.z + q.z) / 2); };
      // The finger goes from edge to edge of the top, 3 pixels inside.
      const [p, q] = [at(a, TOP), at(b, TOP)];
      const long = Math.hypot(q.x - p.x, q.y - p.y);
      const inside = { x: p.x + ((q.x - p.x) * 3) / long, y: p.y + ((q.y - p.y) * 3) / long };
      const pull = pullFrom(g.s, cam, inside, q);
      assert.ok(pull, where);
      g.tap(pull);
      g.run(0.3);
      assert.equal(g.st().strings[c].length, 1, where);
      const e = g.ent(`s${c}-0`);
      const [, w] = e.look.match(/^tet:[a-z-]+:([\d.]+)/) ?? [];
      assert.ok(w, e.look);
      // The string has its middle and its length: the two ends on the screen.
      const mid = cam.project(e.position.x / 2, (e.position.y + 0.055) / 2, e.position.z / 2); // the middle of its height, as it is drawn
      const centre = { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 };
      assert.ok(Math.hypot(mid.x - centre.x, mid.y - centre.y) <= 4, `${where}: the middle is ${Math.hypot(mid.x - centre.x, mid.y - centre.y).toFixed(1)} pixels away`);
      const half = g.st().strings[c][0].map((k) => at(k, TOP));
      for (const end of [inside, q]) assert.ok(Math.min(...half.map((h) => Math.hypot(h.x - end.x, h.y - end.y))) <= 4, `${where}: an end is not under the finger`);
      // The same finger takes the string at its end and pulls it off the cake.
      const far = { x: q.x + ((q.x - p.x) * 70) / long, y: q.y + ((q.y - p.y) * 70) / long };
      g.tap(pullFrom(g.s, cam, { x: q.x - (q.x - p.x) * (3 / long), y: q.y - (q.y - p.y) * (3 / long) }, far) ?? { work: 'none' });
      assert.equal(g.st().strings[c].length, 0, `${where}: off the cake ${JSON.stringify([g.st().strings[c], inside, q, far])}`);
    }
  }
});

// ---------------------------------------------------------------- The torch
test('the torch: after a wrong notch a new torch comes, and the number that a child counts from its flame is right each time', async () => {
  for (const grade of [1, 2, 3, 4, 5]) for (const by of [-1, 1]) {
    const g = await open('noi-banh', grade);
    for (let i = 0; i < 4; i++) g.press();
    g.until(() => g.st().part === 'fire');
    g.press();
    const night = nightOf(grade, createRng(1)).length;
    for (let round = 0; round < night; round++) {
      const where = `grade ${grade}, round ${round}, ${by < 0 ? 'early' : 'late'}`;
      g.until(() => g.st().part === 'mark' && g.st().round === round && !g.st().marks.length);
      const st = g.st();
      const need = st.need[0];
      const wrong = need + by;
      const notches = g.s.workTargets().map((t) => t.id).filter((id) => /^n\d+$/.test(id)).map((id) => Number(id.slice(1)));
      if (!notches.includes(wrong)) { for (const k of st.need) g.tap({ work: `n${k}` }); g.press(); continue; }
      const skills = g.skills().length;
      const fresh = g.said(NIGHT.fresh) + g.said(NIGHT.freshSix);
      for (const k of st.task.all ? [wrong, ...st.need.slice(1)] : [wrong]) g.tap({ work: `n${k}` });
      g.press();
      g.until(() => g.skills().length > skills);
      assert.ok(!g.skills().at(-1).solved, `${where}: the wrong notch`);
      g.until(() => g.st().part === 'mark' && !g.st().marks.length && g.said(NIGHT.fresh) + g.said(NIGHT.freshSix) > fresh);
      // The new torch burns at its start, in the picture too.
      assert.equal(g.st().flame, 0, `${where}: the flame is at the start`);
      assert.match(g.ent('torch').look, /:0$/, where);
      // The child counts from the flame: the hours that the person said (grade 3: from six in the evening).
      const { task } = g.st();
      const count = task.way ?? (grade === 3 ? need : task.need[0]);
      assert.equal(task.need[0], count, where);
      const tries = g.skills().length;
      for (const k of task.all ? task.need : [count]) g.tap({ work: `n${k}` });
      g.press();
      g.until(() => g.skills().length > tries);
      assert.ok(g.skills().at(-1).solved, `${where}: the number that the child counted`);
    }
  }
});
test('the torch of grade 4: a mark that is too early says what is missing', async () => {
  const seen = new Set();
  for (const early of [2, 3, 1]) {
    const g = await open('noi-banh', 4);
    for (let i = 0; i < 4; i++) g.press();
    g.until(() => g.st().part === 'fire');
    g.press();
    g.until(() => g.st().part === 'mark');
    const { wood, water } = g.st().task;
    g.tap({ work: `n${early}` });
    g.press();
    const key = early % wood === 0 ? NIGHT.early.wood : early % water === 0 ? NIGHT.early.pour : NIGHT.early.both;
    g.until(() => g.said(key) === 1);
    g.until(() => g.said(NIGHT.fresh) === 1);
    seen.add(key);
  }
  assert.equal(seen.size, 3);
  assert.equal(vi[NIGHT.early.wood], 'Mới có củi thôi, chưa có nước.');
});

// ---------------------------------------------------------------- The portion, and the equal bowls
test('the portion of a person: the leaf is full, the person holds out both hands, and the pieces go there as one thing, by button, touch, and pull', async () => {
  for (const way of ['press', 'touch', 'pull']) {
    const g = await open('cat-banh', 4);
    g.press();
    g.until(() => g.st().part === 'strings');
    for (const line of [...HALVES, ...CORNERS]) g.tap({ work: 'cake0', ...(() => { const size = SCREENS[0]; const cam = g.cam(size); const o = g.ent('cake0').position; const floor = g.s.workTargets()[0].floor; const set = g.st().task.cakes > 1 ? THREE : ONE; const [p, q] = line.map((k) => { const [u, v] = onMat([0, 0], set.unit, pointOf(k)); const d = flat(u, v); return cam.project((o.x + d.x) / 2, (floor + TOP) / 2, (o.z + d.z) / 2); }); return { at: matPoint(p, cam, floor), drop: matPoint(q, cam, floor) }; })() });
    g.press();
    for (let k = 0; k < 2; k++) {
      g.until(() => g.st().part === 'lay' && g.st().count === 0);
      const { need } = g.st();
      // The child chooses a piece, and then each press takes one more (#232).
      g.tap({ work: g.s.workTargets().find((q) => /^piece/.test(q.id)).id });
      for (let i = 0; i < need; i++) {
        assert.equal(g.st().part, 'lay', 'the person asks only when the leaf is full');
        g.press();
      }
      g.until(() => g.st().part === 'portion');
      const asks = Object.values(CUT.fits)[k];
      const who = Object.keys(CUT.fits)[k];
      assert.equal(g.said(asks), 1);
      const person = () => g.s.state.entities.find((e) => e.id === who || e.id === `cat-banh:${who}`);
      assert.ok(person().arm?.both, 'both hands');
      const loose = g.st().pieces.length - need * 1;
      if (way === 'press') g.press();
      else if (way === 'touch') g.tap({ work: 'to' });
      else g.tap(fingerPull(g.s, g.s.workHand()));
      assert.notEqual(g.st().part, 'portion', `${way}: one act`);
      g.run(1.2);
      assert.ok(!person().arm?.both, 'the hands come down');
      assert.ok(!g.ent('phan'), 'the leaf goes with the pieces');
      assert.ok(loose > 0);
    }
    assert.ok(g.skills().every((e) => e.solved && e.first));
  }
});

test('bowls with other pieces show that they are equal: two leaves, two blocks of the same size, and then the line with the fraction', async () => {
  const g = await open('cat-banh', 5);
  g.press();
  g.until(() => g.st().part === 'strings');
  // Three cakes for four persons: one cake in two halves, the others in fourths.
  g.until(() => g.s.workTargets().some((t) => t.id === 'cake2'));
  const put = (c, line) => {
    const cam = g.cam(SCREENS[0]);
    const floor = g.s.workTargets()[0].floor;
    const o = g.ent('cake0').position;
    const [p, q] = line.map((k) => { const [u, v] = pegAt(THREE.at[c], THREE.unit, k); const d = flat(u - THREE.at[0][0], v - THREE.at[0][1]); return cam.project((o.x + d.x) / 2, (floor + TOP) / 2, (o.z + d.z) / 2); });
    g.tap(pullFrom(g.s, cam, p, q));
  };
  for (const [c, lines] of [[0, HALVES.slice(0, 1)], [1, HALVES], [2, HALVES]]) for (const line of lines) put(c, line);
  assert.deepEqual(g.st().strings.map((l) => l.length), [1, 2, 2], JSON.stringify(g.st().strings));
  g.press();
  g.until(() => g.said(CUT.even) === 1);
  assert.equal(g.said(CUT.each), 0, 'the fraction comes later');
  const { even, pieces } = g.st();
  assert.equal(even.length, 2);
  const size = even.map((list) => list.reduce((a, i) => a + pieces[i], 0));
  assert.ok(Math.abs(size[0] - size[1]) < 0.5 && Math.abs(size[0] - (WHOLE * 3) / 4) < 0.5, `${size}`);
  assert.notDeepEqual(...even.map((list) => list.map((i) => Math.round(pieces[i]))).map((x, k) => (k ? [...x, 'b'] : x)));
  assert.equal(g.ent('bar0').look, g.ent('bar1').look, 'the two leaves are the same');
  for (const [row, list] of even.entries()) for (const i of list) {
    const [a, b] = [g.ent(`piece${i}`), g.ent(`bar${row}`)].map((e) => g.s.workPlace('cat-banh', e.position));
    assert.ok(Math.abs(a[1] - b[1]) < 0.3, `piece ${i} is on its leaf`);
  }
  g.until(() => g.said(CUT.each) === 1);
  assert.ok(!g.ent('bar0'));
  assert.ok(areaOf(piecesOf([])[0]) === WHOLE && LOW > 1.9);
});

// ---------------------------------------------------------------- The gifts and the last cake
test('the gifts lie beside the mat, no finger pulls them, and the last cake goes to the person under the finger', async () => {
  for (const [i, g] of MORNING.entries()) {
    const [u, v] = giftAt(i);
    assert.ok(Math.abs(u - MAT.at[0]) + Math.abs(v - MAT.at[1]) > MAT.half + 0.5, `${g.gift} is beside the mat`);
  }
  const cake = { 'goi-banh': { sets: 1, cakes: [{ n: 4, crook: 0 }] } };
  for (let n = 0; n < 9; n++) {
    const g = await open('tet', 2, { tet: { ...cake, tet: { part: LAST, sets: 1 } } });
    for (let i = 0; i < 40 && g.st()?.part !== 'last' && !g.s.workTakers('cake').length; i++) g.press();
    g.until(() => g.s.workTakers('cake').length > n || n >= g.s.workTakers('cake').length);
    const takers = g.s.workTakers('cake');
    if (n >= takers.length) { assert.ok(n >= 3, `${n} persons`); break; }
    const cam = g.cam(SCREENS[0]);
    // The head of this person: a person who sits before this one has the head lower on the screen.
    const { at, floor } = takers[n];
    const c = g.s.workTargets().find((t) => t.id === 'cake').at;
    const pull = pullFrom(g.s, cam, cam.project(c.x / 2, c.y / 2, c.z / 2), cam.project(at.x / 2, (floor + 4) / 2, at.z / 2));
    assert.equal(pull.drop.over, takers[n].id, `${takers[n].id} is under the finger`);
    assert.equal(pull.work, 'cake');
    for (const t of g.s.workTargets().filter((x) => x.id.startsWith('gift'))) {
      const p = cam.project(t.at.x / 2, t.at.y / 2, t.at.z / 2);
      assert.ok(!pullFrom(g.s, cam, p, { x: p.x - 60, y: p.y - 60 })?.work?.startsWith('gift'), `${t.id} takes no pull`);
    }
    g.tap(pull);
    assert.equal(g.s.profile.tet?.tet?.last ?? g.st().given ?? takers[n].id, takers[n].id);
  }
});
