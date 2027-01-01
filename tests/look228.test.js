// The look of the evening of Tết (#228): a dry evening with no moon, hours that go only forward, bà in sight from all
// four sides of the view, and a work that fills the picture of a phone and of a tablet.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { playHand } from '../tools/robot/hand.mjs';
import { getEntity } from '../src/core/world/state.js';
import { sky } from '../src/core/world/systems/sky.js';
import { VIEW, matFrame } from '../src/world/view.js';
import { beforeMat, toCamera, hidesHero, BUILDINGS } from '../src/world/fade.js';
import { extentOf, heightOf, tetLook, tetThing, pieceKey } from '../src/world/tetthings.js';
import { WHOLE, CORNERS, EIGHTHS, piecesOf } from '../src/works/cat-banh/rules.js';

const SCREENS = [[390, 844], [1180, 820]];
const FILL = 0.6; // of the short side of the screen
const QUARTER = Math.PI / 2;
const EAR = 0.55; // blocks: half of the head of a person
const parts = (s) => { const w = ['goi-banh', 'noi-banh', 'cat-banh', 'tet'].find((id) => s.workState(id)?.sits); return w ? `${w}:${s.workState(w).part ?? s.workState(w).key}` : null; };

// The screen of a phone or a tablet at the mat now: (x, y, z) in half blocks -> points.
function screenOf(s, az, [width, height]) {
  const f = matFrame(s.matView().map((p) => ({ x: p.x / 2, y: p.y / 2, z: p.z / 2 })), { az, width, height });
  const e = VIEW.elevation;
  const k = height / f.h;
  return (x, y, z) => {
    const [dx, dy, dz] = [x / 2 - f.focus.x, y / 2 - f.focus.y, z / 2 - f.focus.z];
    const back = dx * Math.sin(az) + dz * Math.cos(az); // toward the camera
    return { x: width / 2 + (dx * Math.cos(az) - dz * Math.sin(az)) * k, y: height / 2 - ((dy - 1.5) * Math.cos(e) - back * Math.sin(e)) * k };
  };
}
const boxOf = (points) => ({ x0: Math.min(...points.map((p) => p.x)), x1: Math.max(...points.map((p) => p.x)), y0: Math.min(...points.map((p) => p.y)), y1: Math.max(...points.map((p) => p.y)) });
// The box on the screen of a thing of the work.
function thingBox(e, screen) {
  const parts = tetThing(tetLook(e.look)).parts;
  const [c, d] = [Math.cos(e.position.facing ?? 0), Math.sin(e.position.facing ?? 0)];
  return boxOf(parts.flatMap((q) => [-1, 1].flatMap((i) => [-1, 1].flatMap((j) => [-1, 1].map((h) => {
    const [x, z] = [q.at[0] + (i * q.size[0]) / 2, q.at[2] + (j * q.size[2]) / 2];
    return screen(e.position.x + x * c + z * d, e.position.y + q.at[1] + (h * q.size[1]) / 2, e.position.z - x * d + z * c);
  })))));
}
const middle = (s) => { const v = s.matView(); return { x: v.reduce((a, p) => a + p.x, 0) / v.length, z: v.reduce((a, p) => a + p.z, 0) / v.length }; };
const things = (s) => s.state.entities.filter((e) => s.matHas(e.id) && !e.hidden && extentOf(e.look) && !/:(mat|here|puff\d|loose)$/.test(e.id));

// The parts in which the child decides.
const WORK = /^(goi-banh:(frame|parts|layers|rows|cover|blocks|string)|noi-banh:(load|mark)|cat-banh:(strings|give|lay))$/;

// A watcher of a play: what is wrong at each line and in each second.
function watcher(az) {
  const bad = new Set();
  let last = -Infinity;
  let covered = new Set(); // what was before her face one second ago
  const seen = { lines: 0, pauses: 0, parts: new Set(), least: {} };
  const look = (s, e) => {
    const part = parts(s);
    const say = (t) => bad.add(`${part}: ${t}`);
    if (s.state.sky?.rain || s.state.sky?.raining || s.state.sky?.flood) say('rain');
    if (s.workSky() && 'moon' in s.workSky()) say('a moon');
    if (s.state.clock.minutes < last - 1e-6) say(`the hours go back: ${last} ${s.state.clock.minutes}`);
    last = s.state.clock.minutes;
    if (!part || !s.matView()) { covered = new Set(); return; }
    seen[e ? 'lines' : 'pauses'] += 1;
    seen.parts.add(part);
    const grandma = getEntity(s.state, 'npc:grandma');
    assert.ok(grandma && !grandma.hidden, `${part}: bà is there`);
    const { x, y, z } = grandma.position;
    const mid = middle(s);
    // The things of the terrain that stay in the picture do not cover her.
    const mat = { mid, points: [...s.matView().map((p) => ({ x: p.x / 2, y: p.y / 2, z: p.z / 2 })), ...[0.4, 1.4, 2.2].map((h) => ({ x: x / 2, y: y / 2 + h, z: z / 2 }))] };
    for (const o of s.terrain.objects) {
      if (o.gone || Math.hypot(o.x - x / 2, o.y - z / 2) > 30) continue;
      const b = s.terrain.boxOf(o);
      if (beforeMat(b, BUILDINGS.has(o.kind), mat, az, VIEW.elevation)) continue;
      if (hidesHero(b, { x: x / 2, y: y / 2, z: z / 2 }, az, VIEW.elevation, (...p) => s.terrain.hits(o.who, ...p))) say(`${o.kind} covers bà`);
      if (BUILDINGS.has(o.kind) && ((b.x0 + b.x1) / 2 - mid.x) * Math.sin(az) + ((b.z0 + b.z1) / 2 - mid.z) * Math.cos(az) > 6) say(`a roof stands in front of the mat: ${o.kind}`);
    }
    // No thing of the work before her face.
    const d = toCamera(az, VIEW.elevation);
    const list = things(s);
    const before = new Set();
    for (const t of list) {
      const r = Math.max(...extentOf(t.look)) / 2;
      const high = heightOf(t.look) / 2;
      for (let k = 0.5; k < 12; k += 0.25) {
        const p = { x: x / 2 + d.x * k, y: y / 2 + 1.6 + d.y * k, z: z / 2 + d.z * k };
        if (Math.hypot(p.x - t.position.x / 2, p.z - t.position.z / 2) < r * 0.8 && p.y > t.position.y / 2 && p.y < t.position.y / 2 + high) before.add(t.id);
      }
    }
    // No person before the face of bà or of the child.
    const people = s.state.entities.filter((q) => q.position && !q.hidden && /(^|:)npc:|^hero$/.test(q.id) && Math.hypot(q.position.x - mid.x, q.position.z - mid.z) < 20);
    for (const q of people.filter((p) => p.id === 'hero' || p === grandma)) {
      const [w, h] = SCREENS[0];
      const screen = screenOf(s, az, [w, h]);
      const near = (p) => p.x * Math.sin(az) + p.z * Math.cos(az);
      const face = screen(q.position.x, q.position.y + (q.sits ? 1.4 : 2.2), q.position.z); // the mouth
      for (const p of people) {
        if (p === q || near(p.position) <= near(q.position)) continue;
        const [foot, top] = [screen(p.position.x, p.position.y, p.position.z), screen(p.position.x, p.position.y + 4.4, p.position.z)];
        if (Math.abs(face.x - foot.x) < (foot.y - top.y) * 0.35 && face.y > top.y && face.y < foot.y) before.add(`${p.id} (${q.id})`);
      }
    }
    // A piece that flies past her face is there for less than a second.
    for (const id of before) if (covered.has(id)) say(`${id} covers a face`);
    if (!e) covered = before;
    for (const size of SCREENS) {
      const [w, h] = size;
      const screen = screenOf(s, az, size);
      const head = screen(x, y + 3, z);
      const px = Math.abs(screen(0, 0, 0).y - screen(0, 2, 0).y) * EAR;
      if (head.x - px < 0 || head.x + px > w || head.y - px < (w > h ? 66 : 128) || head.y + px > h) say(`the head of bà is not on the screen of ${w} x ${h}: ${Math.round(head.x)} ${Math.round(head.y)}`);
      if (!WORK.test(part) || e || !list.length) continue;
      const boxes = list.filter((t) => !t.position.fly).map((t) => thingBox(t, screen));
      const all = { x0: Math.min(...boxes.map((b) => b.x0)), x1: Math.max(...boxes.map((b) => b.x1)) };
      const fill = (Math.min(w, all.x1) - Math.max(0, all.x0)) / Math.min(w, h);
      seen.least[`${part} ${w}`] = Math.min(seen.least[`${part} ${w}`] ?? 9, fill);
      if (fill < FILL) say(`the work fills ${Math.round(fill * 100)} % at ${w} x ${h}`);
    }
  };
  return { look, bad, seen };
}

// Four evenings: each side of the view, and another grade at each one.
for (const [turn, grade] of [[0, 0], [1, 1], [2, 3], [3, 5]]) {
  test(`the evening of Tết at grade ${grade || 'K'}, with the view turned ${turn} times: dry, no moon, the hours go forward, bà in sight, and a close view`, async () => {
    const az = Math.PI / 4 + turn * QUARTER;
    const w = watcher(az);
    const r = await playHand('tet', grade, { way: turn % 2 ? 'pull' : 'press', az, look: w.look });
    assert.ok(r.done);
    assert.deepEqual([...w.bad], []);
    if (process.env.SEEN) console.log(w.seen.least);
    assert.ok(w.seen.lines > 20 && w.seen.pauses > 60 && w.seen.parts.size >= 9, JSON.stringify([w.seen.lines, w.seen.pauses, [...w.seen.parts]]));
  });
}

test('the open cake alone fills 60 % of the short side of a phone and of a tablet', async () => {
  let n = 0;
  // One touch lays a string now (#236), so one play shows the open cake only for a short time: four plays.
  for (const grade of [1, 3]) for (const way of ['press', 'pull']) await playHand('cat-banh', grade, { way, look: (s, e) => {
    const cake = getEntity(s.state, 'cat-banh:cake0');
    if (e || !cake || !s.matView()) return;
    n += 1;
    for (const [w, h] of SCREENS) {
      const b = thingBox(cake, screenOf(s, Math.PI / 4, [w, h]));
      assert.ok((b.x1 - b.x0) / Math.min(w, h) >= FILL, `${w} x ${h}: ${Math.round(b.x1 - b.x0)} points`);
    }
  } });
  assert.ok(n > 3);
});

test('no rain falls in a dry time, and the rain of the other days stays', () => {
  const events = [];
  const world = { seed: 3, tick: 0, clock: { minutes: 0 }, events };
  let wet = 0;
  for (let m = 0; m < 20 * 1440; m += 20) { world.clock.minutes = m; sky(world, 0.05, null, {}); wet += world.sky.rain > 0.5 ? 1 : 0; }
  assert.ok(wet > 5, 'the days have rain');
  events.length = 0;
  for (let m = 20 * 1440; m < 40 * 1440; m += 20) { world.dry = true; world.clock.minutes = m; sky(world, 0.05, null, {}); assert.ok(!world.sky.rain && !world.sky.flood && !world.sky.high); }
  assert.ok(!events.some((e) => e.type === 'dry'), 'no wet land after a rain that did not fall');
});

test('a cut is a straight line: each piece has the corners of its shape and no steps', () => {
  for (const strings of [[], [CORNERS[0]], CORNERS, EIGHTHS]) for (const p of piecesOf(strings)) {
    const { parts } = tetThing(tetLook(pieceKey(p.map ? p.map(([x, z]) => [x / 6, z / 6]) : p)));
    const sides = parts.filter((q) => !q.mark);
    assert.ok(sides.every((q) => q.tri), 'the body is made of slices with straight sides');
    assert.equal(new Set(sides.map((q) => q.color)).size, 3, 'rice, beans, and meat');
    assert.ok(parts.some((q) => q.name.startsWith('grain')), 'grains on the top');
  }
  assert.ok(WHOLE);
});

test('the pot is round with eight sides, dark bronze, with soot, a rim, and two rings; a crooked cake leans', () => {
  const { parts } = tetThing(tetLook('tet:noi:4:4:1'));
  const some = (re) => parts.filter((q) => re.test(q.name));
  assert.equal(some(/^wall/).length, 8);
  assert.ok(some(/^wall/).every((q) => q.color === 'bronze') && some(/^soot/).every((q) => q.color === 'ink'));
  assert.equal(some(/^rim/).length, 8);
  assert.ok(some(/^ringA/).length >= 4 && some(/^ringB/).length >= 4);
  assert.ok(!tetThing(tetLook('tet:goi:4:4:0')).skew);
  const [x, z] = tetThing(tetLook('tet:goi:4:4:1')).skew;
  assert.ok(Math.hypot(x, z) >= 0.35, 'a child sees it');
});

test('a person of the village who is not part of the work goes around the mat, and never stands before the things', async () => {
  for (const turn of [0, 1, 2, 3]) {
    const az = Math.PI / 4 + turn * QUARTER;
    const near = [];
    await playHand('noi-banh', 1, { az, look: (s, e) => {
      if (e || !s.matView()) return;
      const boy = getEntity(s.state, 'npc:giong-boy');
      const mid = middle(s);
      // The boy wants to stand in front of the mat, near its lower edge.
      const front = [Math.sin(az), Math.cos(az)].map((k) => k * 17);
      const d = Math.hypot(boy.position.x - mid.x - front[0], boy.position.z - mid.z - front[1]);
      near.push(near.length ? d : 9);
      Object.assign(boy.position, { x: mid.x + front[0], z: mid.z + front[1] });
      delete boy.hidden;
      s.step();
      near.push(Math.hypot(boy.position.x - mid.x - front[0], boy.position.z - mid.z - front[1]));
    } });
    assert.ok(near.length > 20 && Math.min(...near) > 4, `${turn}: ${near.length} ${Math.min(...near)}`);
  }
});
