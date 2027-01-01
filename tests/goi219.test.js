// Gói bánh, the wrap of the cakes with bà (#219): each grade finds one thing before the first leaf (or before the
// string), the world shows what does not fit, and each cake keeps its look.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runHeadless } from './story-run.js';
import { STEP } from '../src/core/story.js';
import { getEntity } from '../src/core/world/state.js';
import { createRng } from '../src/core/rng.js';
import { taskOf, offOf, covers, nextLayer, LAYERS, placeOf, nextPart, RULES, ruleCovers } from '../src/works/goi-banh/rules.js';
import { trayKey, fillKey, frameKey, cakeKey, roundKey, spillKey } from '../src/works/goi-banh/view.js';
import { LINES } from '../src/works/goi-banh/data.js';
import { tetLook, tetThing } from '../src/world/tetthings.js';
import { workUnder } from '../src/world/hit.js';
import { storyStars } from '../src/core/stars.js';

const vi = JSON.parse(readFileSync(new URL('../i18n/vi.json', import.meta.url), 'utf8'));
const en = JSON.parse(readFileSync(new URL('../i18n/en.json', import.meta.url), 'utf8'));
const words = (v) => (typeof v === 'string' ? [v] : Object.values(v).flatMap(words));

async function open(grade, seed = 7) {
  let s;
  const heard = [];
  const fails = await runHeadless({ name: 'goi', profile: { name: 'An', lang: 'vi', seed, grade, flags: { 'intro.seen': true, 'prologue.started': true } }, practice: 'goi-banh', steps: [] }, { onSession: (x) => { s = x; } });
  assert.deepEqual(fails, []);
  const run = (sec) => { for (let i = 0; i < sec / STEP; i++) { s.step(); heard.push(...s.events()); } };
  const st = () => s.workState('goi-banh');
  const tap = (id) => { s.command({ type: 'tap', target: { work: id } }); run(0.2); };
  const press = () => { s.command({ type: 'hands' }); run(0.5); };
  const until = (ok, sec = 15) => { for (let t = 0; t < sec && !ok(); t += 0.2) run(0.2); assert.ok(ok(), `in ${sec} s: ${JSON.stringify(st())}`); };
  run(1);
  return { s, heard, run, st, tap, press, until, said: (key) => heard.filter((e) => e.type === 'open' && e.textKey === key).length };
}
// Each way to cover the frame with some of these leaves: lists of their numbers, in the order in which they go in.
function waysOfLeaves(shapes) {
  const out = [];
  const go = (used, laid) => {
    if (covers(laid)) { out.push(used); return; }
    for (const [i, shape] of shapes.entries()) {
      const place = used.includes(i) ? -1 : placeOf(shape, laid);
      if (place >= 0) go([...used, i], [...laid, { shape, place }]);
    }
  };
  go([], []);
  return out;
}
// One cake with the right finds. Return the count of touches and presses.
function cake(g, wrong = false) {
  let n = 0;
  const act = (id) => { if (id) { g.tap(id); n += 1; } g.press(); n += 1; };
  const find = (part) => {
    const t = g.st().task;
    if (wrong) {
      act(t.choices.find((c) => c.id !== t.right).id);
      if (part === 'frame') act(null); // the only thing to do
      g.until(() => g.st().part === part);
    }
    act(t.right);
  };
  const { kind } = g.st().task;
  if (kind === 'square') find('frame');
  if (kind === 'parts') {
    const shapes = g.st().task.choices.map((c) => c.shape);
    for (const c of waysOfLeaves(shapes)[0]) act(`part${c}`);
    act(null); // the frame is covered: only the rice is next
  }
  if (['rows', 'cover', 'blocks'].includes(kind)) find(kind);
  g.until(() => g.st().part === 'layers');
  for (const l of LAYERS) act(l); // each layer is a choice of the child (#232)
  if (kind === 'string') {
    g.until(() => g.st().part === 'string');
    find('string');
  }
  g.until(() => g.st().part === 'ties');
  for (let i = 0; i < 3; i++) act(null);
  return n;
}

test('the numbers: each grade has one right find, the others are too small and too big, and two cakes have other numbers', () => {
  for (let grade = 0; grade <= 5; grade++) for (let seed = 1; seed <= 20; seed++) {
    const rng = createRng(seed);
    const [a, b] = [taskOf(grade, 0, rng), taskOf(grade, 1, rng)];
    assert.notDeepEqual([a.n, a.h, a.choices.map((c) => c.shape)], [b.n, b.h, b.choices.map((c) => c.shape)], `grade ${grade}, seed ${seed}`);
    for (const t of [a, b]) {
      if (t.kind === 'parts') {
        // The leaves cover the frame, and at most one simple rule (the largest first, the first one...) finds how (#232).
        const shapes = t.choices.map((c) => c.shape);
        assert.ok(nextPart(shapes, []) >= 0);
        assert.ok(Object.values(RULES).filter((rule) => ruleCovers(shapes, rule)).length <= 1, `${shapes}`);
        continue;
      }
      assert.ok(t.choices.some((c) => c.id === t.right));
      if (t.kind === 'square') assert.equal(t.choices.filter((c) => c.w === c.d).length, 1);
      else {
        assert.equal(t.choices.filter((c) => offOf(t, c.id) === 0).length, 1);
        // The two others have other sizes, and the right one is not always the largest (tests/choose232.test.js).
        assert.ok(t.choices.length === 3 && new Set(t.choices.map((c) => offOf(t, c.id))).size === 3);
      }
    }
  }
  assert.equal(taskOf(3, 0, createRng(3)).choices.find((c) => offOf(taskOf(3, 0, createRng(3)), c.id) === 0).count, taskOf(3, 0, createRng(3)).n ** 2, 'the squares of a square');
  assert.deepEqual(LAYERS, ['rice', 'bean', 'meat', 'bean', 'rice']);
  assert.equal(nextLayer(LAYERS), null);
});

test('each grade: two cakes with fingers only, at most 25 touches and presses for a cake, and the right finds are first tries', async () => {
  for (let grade = 0; grade <= 5; grade++) {
    const g = await open(grade);
    for (let c = 0; c < 2; c++) {
      g.until(() => g.st()?.cake === c && g.st().part !== 'wait');
      const n = cake(g);
      assert.ok(n <= 25, `grade ${grade}, cake ${c + 1}: ${n}`);
    }
    g.until(() => g.heard.some((e) => e.type === 'practice'));
    const skills = g.heard.filter((e) => e.type === 'skill');
    assert.ok(skills.length === 2 && skills.every((e) => e.solved && e.first), `grade ${grade}: ${JSON.stringify(skills)}`);
    assert.deepEqual(g.s.profile.tet['goi-banh'].cakes.map((x) => x.crook), [0, 0], 'neat cakes');
    assert.equal(g.said('dlg.grandma.practice.end.n1') + g.heard.filter((e) => e.screen === 'dialogue').length > 0, true);
  }
});

test('a find that does not fit: the world shows it, the child tries again, and it leaves no mark on the cake (#232)', async () => {
  const miss = { 0: [LINES.square.miss], 2: [LINES.rows.short, LINES.rows.over], 3: [LINES.cover.short, LINES.cover.over], 4: [LINES.string.short, LINES.string.over], 5: [LINES.blocks.short, LINES.blocks.over] };
  for (const [grade, keys] of Object.entries(miss)) {
    const g = await open(Number(grade));
    cake(g, true);
    assert.equal(keys.reduce((a, k) => a + g.said(k), 0), 1, `grade ${grade}: the line of the miss`);
    const skills = g.heard.filter((e) => e.type === 'skill');
    assert.ok(!skills[0].solved && skills[1].solved && !skills[1].first, `grade ${grade}`);
    assert.equal(g.s.profile.tet['goi-banh'].cakes[0].crook, 0, 'the pull was straight, so the cake is straight');
    assert.deepEqual([g.said(LINES.crooked), g.said(LINES.neat)], [0, 1]);
  }
});

test('grade 1: a leaf with no place stays on the mat, and only a true gap loses the rice (#227)', async () => {
  // Two large ones, two triangles, four small ones, and one large with two small ones: each is a square with no gap.
  const kinds = new Set();
  for (const list of [['small', 'corner', 'half', 'small', 'half'], ['small', 'corner', 'corner', 'small', 'half'], ['small', 'corner', 'small', 'half', 'small', 'small']]) {
    for (const way of waysOfLeaves(list)) kinds.add(way.map((i) => list[i]).sort().join());
  }
  assert.deepEqual([...kinds].sort(), ['corner,corner', 'half,half', 'half,small,small', 'small,small,small,small']);
  for (const seed of [7, 8, 9]) {
    const g = await open(1, seed);
    const shapes = g.st().task.choices.map((c) => c.shape);
    for (const way of waysOfLeaves(shapes)) {
      const h = await open(1, seed);
      for (const i of way) { h.tap(`part${i}`); h.press(); }
      h.tap('cake'); // covered: the first touch pours the rice
      h.until(() => h.st().part === 'layers');
      assert.deepEqual([h.said(LINES.parts.miss), h.said(LINES.parts.fit), h.said(LINES.parts.full)], [0, 0, 0], `${way.map((i) => shapes[i])}`);
      assert.ok(h.heard.find((e) => e.type === 'skill').first);
    }
    // One more leaf when the frame is covered.
    for (const i of waysOfLeaves(shapes)[0]) { g.tap(`part${i}`); g.press(); }
    const more = shapes.findIndex((_, i) => !waysOfLeaves(shapes)[0].includes(i));
    g.tap(`part${more}`);
    g.press();
    assert.deepEqual([g.said(LINES.parts.full), g.said(LINES.parts.miss)], [1, 0]);
  }
  // A true gap: a triangle and a small one, and no leaf fits any more.
  const g = await open(1);
  const t = g.st().task;
  g.tap(t.choices.find((c) => c.shape === 'corner').id);
  g.press();
  g.tap(t.choices.find((c) => c.shape === 'small').id);
  g.press();
  assert.equal(g.said(LINES.parts.miss), 0);
  g.tap('cake');
  g.press();
  g.run(1);
  assert.equal(g.said(LINES.parts.miss), 1);
  assert.ok(getEntity(g.s.state, 'goi-banh:spill'), 'the rice lies beside the frame');
  g.until(() => g.st().part === 'parts');
  g.run(1);
  assert.equal(g.s.workTargets().filter((q) => q.id !== 'cake').length, t.choices.length);
});

test('K: a layer that is not next hops back, and bà says so', async () => {
  const g = await open(0);
  g.tap('square');
  if (g.st().part === 'frame' && !g.st().chosen) g.tap(g.st().task.right);
  g.press();
  g.until(() => g.st().part === 'layers');
  g.tap('meat');
  g.press();
  assert.deepEqual(g.st().layers, []);
  assert.equal(g.said(LINES.wait), 1);
  g.tap('rice');
  g.press();
  assert.deepEqual(g.st().layers, ['rice']);
});

test('the mat: the child and bà sit, no animal is on it, the stick stands up, and a press at the mat goes on', async () => {
  const g = await open(2);
  const hero = () => getEntity(g.s.state, 'hero');
  assert.ok(hero().sits && getEntity(g.s.state, 'npc:grandma').sits);
  const mid = getEntity(g.s.state, 'goi-banh:cake').position;
  g.run(5);
  const near = g.s.state.entities.filter((e) => e.steer && !e.person && e.position && !e.hidden && Math.hypot(e.position.x - mid.x, e.position.z - mid.z) < 6);
  assert.deepEqual(near.map((e) => e.id), []);
  g.s.command({ type: 'move', id: 'hero', dx: 1, dz: 0 });
  g.run(1);
  g.s.command({ type: 'stop', id: 'hero' });
  g.run(0.2);
  assert.ok(!hero().sits && !g.s.workState('goi-banh').sits, 'the child stands');
  assert.ok(getEntity(g.s.state, 'goi-banh:cake'), 'the things stay');
  assert.equal(g.s.action()?.act, 'play');
  g.s.command({ type: 'hands' });
  g.run(1);
  assert.ok(g.s.workState('goi-banh').sits);
});

test('a finger on the ground: the child stays at the mat, on it and beside it (#232); only the stick stands the child up, and the star brings the child back', async () => {
  const g = await open(2);
  const hero = () => getEntity(g.s.state, 'hero');
  const at = { ...hero().position };
  const mid = getEntity(g.s.state, 'goi-banh:cake').position;
  const ground = (x, z) => { g.s.command({ type: 'tap', target: { ground: { x: x / 2, y: z / 2, h: 0, thing: false, object: null } } }); g.run(2); };
  ground(mid.x, mid.z);
  assert.ok(g.s.workState('goi-banh').sits, 'a finger that misses a thing of the mat changes nothing');
  assert.equal(g.s.seatLeft(), null);
  assert.ok(g.s.placeAt(mid.x / 2, mid.z / 2).startsWith('work:'));
  const spot = [[24, 0], [0, 24], [-24, 0], [0, -24], [18, 18], [-18, 18]].map(([x, z]) => ({ x: mid.x + x, z: mid.z + z })).find((p) => g.s.tileMap.walkable(Math.floor(p.x / 2), Math.floor(p.z / 2)));
  ground(spot.x, spot.z);
  assert.ok(g.s.workState('goi-banh').sits && hero().sits, 'the child stays');
  assert.deepEqual([hero().position.x, hero().position.z], [at.x, at.z]);
  const signs = g.heard.filter((e) => e.type === 'tapfx');
  assert.ok(signs.length >= 2, 'a small sign at each of the two touches');
  const away = () => { g.s.command({ type: 'move', id: 'hero', dx: 1, dz: 0 }); g.run(1); g.s.command({ type: 'stop', id: 'hero' }); g.run(0.2); ground(spot.x, spot.z); };
  away();
  assert.ok(!g.s.workState('goi-banh').sits && !hero().sits, 'the child stands');
  assert.ok(Math.hypot(hero().position.x - at.x, hero().position.z - at.z) > 2, 'the child walks');
  g.run(8);
  // One star, over the place of the child at the mat. A touch on it and a press bring the child back.
  const stars = () => storyStars({ data: g.s.data, profile: g.s.profile, state: g.s.state, session: g.s, mapData: g.s.map, groundY: () => 0, top: () => null });
  const [star, ...more] = stars();
  assert.deepEqual([star.name, more.length], ['star.thing.cakes', 0]);
  assert.ok(vi[star.name] && Math.hypot(star.x * 2 - at.x, star.y * 2 - at.z) < 1);
  g.s.command({ type: 'tap', target: { ground: { x: star.x, y: star.y, h: 0, thing: false, object: null, goal: true } } });
  g.until(() => g.s.action()?.act === 'play');
  g.press();
  g.until(() => g.s.workState('goi-banh').sits);
  assert.equal(stars().length, 0, 'no star at the mat');
  // A touch on a thing of the mat from far away brings the child back too.
  away();
  g.run(8);
  g.tap(g.st().task.right);
  g.until(() => g.s.workState('goi-banh').sits);
});

test('the finger: the nearest thing of the mat takes it, and a finger far from each thing takes none', () => {
  const cam = { project: (x, y, z) => ({ x: (x - z) * 40, y: (x + z) * 20 - y * 40 }) };
  const spots = [{ id: 'a', at: { x: 0, y: 0, z: 0 }, r: 2 }, { id: 'b', at: { x: 4, y: 0, z: -4 }, r: 2 }];
  assert.equal(workUnder({ x: 5, y: 5 }, cam, spots), 'a');
  assert.equal(workUnder({ x: 150, y: 3 }, cam, spots), 'b');
  assert.equal(workUnder({ x: 80, y: 300 }, cam, spots), null);
});

test('the looks: each state of the wrap has a picture, and a string that is too short shows the part that is missing', () => {
  const keys = [frameKey(4, 4), frameKey(4, 5, [], 0, true), frameKey(4, 4, LAYERS), cakeKey(4, 4, 1), spillKey()];
  for (let grade = 0; grade <= 5; grade++) for (let n = 0; n < 2; n++) {
    const t = taskOf(grade, n, createRng(5));
    if (['rows', 'cover', 'blocks'].includes(t.kind)) for (const c of t.choices) keys.push(trayKey(t, c), trayKey(t, c, false), fillKey(t, c, 1), fillKey(t, c, 9));
    if (t.kind === 'string') for (const c of t.choices) {
      keys.push(trayKey(t, c), roundKey(t, c));
      const red = tetThing(tetLook(roundKey(t, c))).parts.filter((p) => p.color === 'vermilion' || p.mat === 'vermilion' || JSON.stringify(p).includes('vermilion')).length;
      assert.equal(red > 0, offOf(t, c.id) < 0, `${c.count} marks around ${t.n}`);
    }
  }
  for (const k of keys) assert.ok(tetThing(tetLook(k)).parts.length > 0, k);
});

test('the lines: short up to grade 2, no name of a calculation, and in two languages', () => {
  const young = [LINES.start, LINES.next, LINES.order, LINES.orderHelp, LINES.ties, LINES.pull, LINES.neat, LINES.crooked, LINES.leans, ...LINES.layer, LINES.wait, ...words(LINES.word), ...words(LINES.square), ...words(LINES.parts), ...words(LINES.rows)];
  for (const k of words(LINES)) {
    assert.ok(vi[k] && en[k], k);
    assert.doesNotMatch(vi[k], /phép|nhân|chia|cộng|chu vi|diện tích|thể tích/i, k);
    // A line can have two short sentences; each one is short.
    if (young.includes(k)) for (const x of vi[k].split(/[.?!]\s/)) assert.ok(x.split(/\s+/).length <= 14, `${k}: ${x}`);
  }
});
