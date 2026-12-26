// What a child hits on a phone (#44): a tap always walks (never a talk or a text in place of a
// walk), the button acts at things with a text or a find, a thing goes to its place and not to the
// ground, and the button never offers a ride in a task.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runHeadless, data } from './story-run.js';
import { getEntity } from '../src/core/world/state.js';

const story = (name) => JSON.parse(readFileSync(new URL(`./stories/${name}.json`, import.meta.url), 'utf8'));
const steps = (session, seconds) => {
  for (let k = 0; k < Math.round(seconds * 30); k++) {
    session.step();
    session.events();
  }
};
// A session in Phù Đổng by day, at a cell of the plane (or of the hand-made map: [place, x, y]),
// with flags.
async function phuDong(at = ['phu-dong', 48, 8], flags = {}, clock = 540) {
  let session = null;
  const s = { name: 'taps', profile: { name: 'An', flags: { 'intro.seen': true, 'prologue.started': true, ...flags } }, clock, at, steps: [] };
  const failures = await runHeadless(s, { onSession: (x) => { session = x; } });
  assert.deepEqual(failures, []);
  return session;
}
const heroCell = (session) => {
  const h = getEntity(session.state, 'hero').position;
  return { x: h.x / 2, y: h.z / 2 };
};

test('a tap on a house walks the hero toward it and opens no talk (the đình, the house of Gióng, home, the school, the forge)', async () => {
  const houses = data.world.map('phu-dong').layers.objects.filter((o) => ['dinh', 'giong-house', 'home', 'school', 'forge'].includes(o.id));
  assert.equal(houses.length, 5);
  for (const o of houses) {
    const session = await phuDong();
    const opened = [];
    session.listen((ev) => {
      if (ev.type === 'open') opened.push(ev.screen);
    });
    // The objects and the zones of the world data are in cells of the plane.
    const [px, py] = [o.x + o.w / 2, o.y + o.h / 2];
    const before = heroCell(session);
    const d0 = Math.hypot(before.x - px, before.y - py);
    session.command({ type: 'tap', target: session.targetAt(px, py) });
    steps(session, 12);
    const after = heroCell(session);
    assert.ok(Math.hypot(after.x - px, after.y - py) < d0 - 3, `${o.id}: the hero walks toward it`);
    assert.ok(!opened.includes('dialogue'), `${o.id}: no talk opens`);
  }
});

test('a tap on a roof walks the hero around the house to the free cell nearest to the ground under the finger, the side past the house (#53)', async () => {
  const houses = data.world.map('phu-dong').layers.objects.filter((o) => ['dinh', 'giong-house', 'home', 'school', 'forge'].includes(o.id));
  for (const o of houses) {
    // The hero stands on the south side of the house; the finger is on the roof, and the ground
    // under the finger is on the north side, behind the house.
    const session = await phuDong([o.x + o.w / 2, o.y + o.h + 2]);
    const before = heroCell(session);
    const under = { x: o.x + o.w / 2, y: o.y - 2.5 };
    const roof = { x: o.x + o.w / 2, y: o.y + o.h / 2 };
    assert.ok(!session.tileMap.walkable(Math.floor(roof.x), Math.floor(roof.y)), `${o.id}: the roof is over the house`);
    session.command({ type: 'tap', target: { ground: { x: roof.x, y: roof.y, h: 4, thing: true, object: o.id, under } } });
    steps(session, 20);
    const after = heroCell(session);
    assert.ok(Math.hypot(after.x - before.x, after.y - before.y) > 3, `${o.id}: the hero moves`);
    assert.ok(Math.hypot(after.x - under.x, after.y - under.y) < 3, `${o.id}: the hero goes around the house to the north side: ${JSON.stringify(after)}`);
  }
});

test('a held finger behind a house walks the hero around the house, as a tap does (#53)', async () => {
  const houses = data.world.map('phu-dong').layers.objects.filter((o) => ['dinh', 'giong-house', 'home', 'school', 'forge'].includes(o.id));
  for (const o of houses) {
    const session = await phuDong([o.x + o.w / 2, o.y + o.h + 2]);
    const finger = { x: o.x + o.w / 2, y: o.y - 2.5 };
    // The village sends the move of the held finger in each frame.
    for (let k = 0; k < 30 * 20; k++) {
      const dir = session.holdToward(finger.x, finger.y);
      session.command({ type: 'move', ...(dir ?? { dx: 0, dz: 0, strength: 0 }) });
      session.step();
      session.events();
    }
    const after = heroCell(session);
    assert.ok(Math.hypot(after.x - finger.x, after.y - finger.y) < 3, `${o.id}: the hero goes around the house to the finger: ${JSON.stringify(after)}`);
  }
});

test('from the đình, taps on a star at the west end of the road over the Red River alone take the hero there: along the roads, and on the ferry over the Red River (#53)', async () => {
  const dinh = data.world.map('phu-dong').layers.objects.find((o) => o.id === 'dinh');
  // The west end of the road (no Văn Miếu there in Era 1, #134).
  const [gx, gy] = data.world.at('road-thanglong', 1.5, 40);
  let session = null;
  const s = { name: 'far', profile: { name: 'An', grade: 2, seed: 7, flags: { 'intro.seen': true, 'prologue.done': true } }, clock: 540, at: [dinh.x + dinh.w / 2, dinh.y + dinh.h + 2], steps: [] };
  await runHeadless(s, { onSession: (x) => { session = x; } });
  const hero = () => getEntity(session.state, 'hero');
  // The hero is at the end: within 3 cells of the star.
  const there = () => Math.hypot(heroCell(session).x - gx, heroCell(session).y - gy) < 3;
  let gate = false;
  let taps = 0;
  let idle = 0;
  for (let k = 0; k < 30 * 60 * 8 && !gate; k++) {
    gate = there();
    const screen = session.screen;
    if (screen === 'dialogue' || screen === 'say') session.command({ type: 'next' });
    else if (screen) session.command({ type: 'close' });
    // A child taps the star again when the hero stands still for two seconds.
    idle = hero().route || hero().aboard || screen ? 0 : idle + 1;
    if (idle > 60) {
      session.command({ type: 'tap', target: { ground: { x: gx, y: gy, h: 3, thing: false, object: null, goal: true } } });
      taps += 1;
      idle = 0;
    }
    session.step();
    session.events();
  }
  assert.ok(gate, `the hero comes to the west end of the road: ${JSON.stringify(heroCell(session))}, ${taps} taps`);
  assert.ok(taps <= 6, `a few taps on the star: ${taps}`);
});

test('a tap on water or on a field far away walks the hero to a free cell on the way', async () => {
  const zones = data.world.map('phu-dong').layers.triggers.filter((z) => ['river', 'field-home'].includes(z.id));
  for (const z of zones) {
    const session = await phuDong(['phu-dong', 40, 40]);
    const [px, py] = [z.x + z.w / 2, z.y + z.h / 2];
    const before = heroCell(session);
    session.command({ type: 'tap', target: session.targetAt(px, py) });
    steps(session, 10);
    const after = heroCell(session);
    assert.ok(Math.hypot(after.x - before.x, after.y - before.y) > 1, `${z.id}: the hero moves`);
    assert.ok(Math.hypot(after.x - px, after.y - py) < Math.hypot(before.x - px, before.y - py), `${z.id}: toward the tap`);
  }
});

test('next to a thing with a find, the big button looks at it: the ore gives iron', async () => {
  const ore = data.world.map('phu-dong').layers.triggers.find((z) => z.id === 'ore1');
  let profile = null;
  let session = null;
  const s = { name: 'ore', profile: { name: 'An', flags: { 'intro.seen': true, 'prologue.started': true, 'giong.spoke': true } }, clock: 540, at: [ore.x - 1, ore.y + 1], steps: [] };
  await runHeadless(s, { onSession: (x) => { session = x; }, onEnd: (r) => { profile = r.profile; } });
  const a = session.action();
  assert.equal(a?.act, 'look');
  session.command({ type: 'hands' });
  steps(session, 1);
  assert.equal(profile.flags['horse.ore1'], true, 'the ore is found');
  assert.ok(profile.inventory.iron > 0, 'the iron is in the basket');
});

// A rod in the hands: one press at the heap puts a rod on the mat (#61), and a tap on that rod and a
// press take it back into the hands.
const rodInHands = (s) => [...s.steps.slice(0, 5), { press: { item: 'rod' } }, { until: { event: 'put', timeout: 10 } }, { press: { on: 'mat' } }, { until: { event: 'pick', timeout: 10 } }];

test('a rod in the hands at the mat has a put on a place, never on the ground', async () => {
  const s = story('practice-bo-que');
  s.steps = rodInHands(s);
  let session = null;
  await runHeadless(s, { onSession: (x) => { session = x; } });
  steps(session, 0.5);
  assert.ok(session.carried(), 'a rod is in the hands');
  const a = session.action();
  assert.equal(a.act, 'put');
  assert.ok(['zone:mat', 'zone:rods'].includes(a.target), `on the mat or the heap, not on the ground: ${a.target}`);
});

test('a thing of a task left on the ground goes back to its heap after a few seconds', async () => {
  const s = story('practice-bo-que');
  s.steps = rodInHands(s);
  let session = null;
  await runHeadless(s, { onSession: (x) => { session = x; } });
  steps(session, 0.5);
  const id = getEntity(session.state, 'hero').hands.holds;
  session.command({ type: 'drop', id: 'hero' });
  steps(session, 0.2);
  assert.equal(getEntity(session.state, id).item.zone, null, 'on the ground');
  steps(session, 5);
  assert.ok(getEntity(session.state, id).item.zone, 'back on its heap');
});

test('in a task, the big button never offers a ride on Nghé', async () => {
  const s = story('practice-bo-que');
  s.steps = s.steps.slice(0, 6);
  let session = null;
  await runHeadless(s, { onSession: (x) => { session = x; } });
  // Nghé comes next to the hero.
  const hero = getEntity(session.state, 'hero');
  const nghe = session.state.entities.find((e) => e.follow?.target === 'hero');
  if (nghe) Object.assign(nghe.position, { x: hero.position.x + 1, z: hero.position.z });
  for (let k = 0; k < 60; k++) {
    steps(session, 0.1);
    assert.notEqual(session.action()?.act, 'ride');
  }
});

test('the cue of a heap is one rim around the heap, and no ring over each thing of the heap', async () => {
  const s = story('practice-bo-que');
  s.steps = s.steps.slice(0, 5);
  let session = null;
  const cues = [];
  await runHeadless(s, { onSession: (x) => { session = x; x.listen((ev) => ev.type === 'cue' && ev.ids.length && cues.push(ev)); } });
  steps(session, 12);
  const cue = cues.at(-1);
  assert.ok(cue, 'the rods glow when the child waits');
  const heap = getEntity(session.state, 'zone:rods');
  assert.ok(cue.ids.some((id) => heap.zone.items.includes(id)), 'the rods of the heap breathe');
  assert.deepEqual(cue.rings, [], 'no ring over a rod');
  assert.equal(cue.spots.length, 1, 'one rim around the heap');
});

test('the next press never takes back what the child just put: three more presses at the mat leave the rod there', async () => {
  const s = story('practice-bo-que');
  s.steps = [...s.steps.slice(0, 5), { press: { item: 'rod' } }, { until: { event: 'put', timeout: 10 } }];
  let session = null;
  await runHeadless(s, { onSession: (x) => { session = x; } });
  steps(session, 0.5);
  const mat = () => getEntity(session.state, 'zone:mat').zone.items.length;
  assert.equal(mat(), 1, 'the rod is on the mat');
  for (let k = 0; k < 3; k++) {
    const before = mat();
    session.command({ type: 'hands' });
    steps(session, 1);
    assert.ok(mat() >= before, `press ${k + 2}: no rod comes back from the mat`);
  }
  // A tap on the rod on the mat, and a press: the rod comes back.
  const rod = getEntity(session.state, 'zone:mat').zone.items.at(-1);
  if (session.carried()) {
    session.command({ type: 'hands' });
    steps(session, 1);
  }
  const n = mat();
  session.command({ type: 'tap', target: { thing: rod } });
  steps(session, 2);
  session.command({ type: 'hands' });
  steps(session, 1);
  assert.equal(mat(), n - 1, 'after a tap on the rod, the press takes it back');
});

test('in a task, Nghé never stands on a place of the work, and a tap on Nghé there is a tap on the place', async () => {
  const { tapTarget, viewCamera, sessionScreen } = await import('../src/world/hit.js');
  const s = story('practice-bo-que');
  s.steps = s.steps.slice(0, 5);
  let session = null;
  await runHeadless(s, { onSession: (x) => { session = x; } });
  const nghe = session.state.entities.find((e) => e.follow?.target === 'hero');
  assert.ok(nghe, 'Nghé follows the hero');
  const mat = getEntity(session.state, 'zone:mat');
  const r = mat.zone.rect;
  // Nghé on the middle of the mat: it steps out.
  Object.assign(nghe.position, { x: (r.x0 + r.x1) / 2, z: (r.z0 + r.z1) / 2 });
  const inMat = () => nghe.position.x >= r.x0 && nghe.position.x <= r.x1 && nghe.position.z >= r.z0 && nghe.position.z <= r.z1;
  // A tap on Nghé there, before it moves: the tap goes to the place under Nghé, not a pet.
  const at = { x: nghe.position.x / 2, y: nghe.position.y / 2, z: nghe.position.z / 2 };
  const cam = viewCamera({ focus: at, width: 390, height: 844 });
  const t = tapTarget(cam.project(at.x, at.y + 0.5, at.z), sessionScreen(session, cam));
  assert.ok(!t?.pet, `no pet in a task: ${JSON.stringify(t)}`);
  steps(session, 2);
  assert.ok(!inMat(), 'Nghé stepped off the mat');
});

test('the fisher: a press while the tide is in keeps the stake in the hands, and the fisher says to wait', async () => {
  const s = story('practice-cam-coc');
  // Up to the first stake in the hands.
  s.steps = [...s.steps.slice(0, 7)];
  let session = null;
  await runHeadless(s, { onSession: (x) => { session = x; } });
  const tz = getEntity(session.state, 'zone:trial-fisher');
  assert.ok(tz, 'the task of the fisher goes on');
  assert.ok(session.carried(), 'a stake is in the hands');
  // At the line, and the tide comes in.
  const line = getEntity(session.state, 'zone:line');
  const hero = getEntity(session.state, 'hero');
  Object.assign(hero.position, { x: line.zone.stand.x, z: line.zone.stand.z });
  tz.zone.tide.phase = 'in';
  tz.zone.tide.t = 0;
  const said = [];
  session.listen((ev) => ev.type === 'open' && ev.screen === 'callout' && said.push(ev.textKey));
  assert.equal(session.action()?.act, 'wait');
  session.command({ type: 'hands' });
  steps(session, 0.2);
  assert.ok(session.carried(), 'the stake stays in the hands');
  assert.ok(said.includes('fisher.tide.wait'), 'the fisher says to wait');
});

test('after a put at the mat, a press with the teacher in front takes from the heap: no tie and no call for help without a tap on the teacher', async () => {
  const s = story('practice-bo-que');
  s.steps = [...s.steps.slice(0, 5), { press: { item: 'rod' } }, { until: { event: 'put', timeout: 10 } }];
  let session = null;
  await runHeadless(s, { onSession: (x) => { session = x; } });
  const hero = getEntity(session.state, 'hero');
  const r = getEntity(session.state, 'zone:mat').zone.rect;
  const teacher = getEntity(session.state, 'npc:teacher').position;
  // At the left edge of the mat, facing the teacher (the heap behind the hero).
  Object.assign(hero.position, { x: r.x0 + 1.5, z: (r.z0 + r.z1) / 2, facing: Math.atan2(teacher.x - r.x0 - 1.5, teacher.z - (r.z0 + r.z1) / 2) });
  steps(session, 0.1);
  // From the heap: a pick, or with the mat in reach the one-press put of a rod (#61).
  assert.ok(['pick', 'put'].includes(session.action()?.act) && session.action()?.target !== 'npc:teacher', JSON.stringify(session.action()));
  // A tap on the teacher: now the press ties.
  session.command({ type: 'tap', target: { person: 'npc:teacher' } });
  steps(session, 3);
  assert.equal(session.action()?.act, 'tie');
});

test('a press at once after a tap on a spot in the stream waits for the walk, and the trap goes into the stream', async () => {
  const { tapTarget, sessionCamera, sessionScreen } = await import('../src/world/hit.js');
  let session = null;
  await runHeadless({ name: 'press-walk', practice: 'dat-lo', profile: { name: 'An', grade: 1, lang: 'vi', seed: 3, flags: {} }, steps: [] }, { onSession: (x) => { session = x; } });
  for (let k = 0; k < 20 * 30; k++) {
    if (session.screen === 'dialogue' || session.screen === 'say') session.command({ type: 'next' });
    session.step();
    session.events();
  }
  const pile = getEntity(session.state, 'zone:traps-pile');
  session.command({ type: 'tap', target: { thing: pile.zone.items[0] } });
  steps(session, 4);
  session.command({ type: 'hands' });
  steps(session, 1.5);
  assert.ok(session.carried(), 'a trap is in the hands');
  // The child taps the spot on the screen and presses at once, while the hero walks.
  const spot = getEntity(session.state, 'hamlet:spot:1');
  const cam = sessionCamera(session);
  const t = tapTarget(cam.project(spot.position.x / 2, spot.position.y / 2, spot.position.z / 2), sessionScreen(session, cam));
  session.command({ type: 'tap', target: t });
  session.command({ type: 'hands' });
  steps(session, 5);
  assert.equal(getEntity(session.state, 'zone:traps-stream').zone.items.length, 1, 'the trap is in the stream');
  assert.equal(session.carried(), null);
});

test('a press at once after a tap on the scouts waits for the walk, and the raid starts (#50)', async () => {
  const { tapTarget, sessionCamera, sessionScreen } = await import('../src/world/hit.js');
  const session = await phuDong(['phu-dong', 61, 29], { 'giong.spoke': true });
  const enc = getEntity(session.state, 'encounter:scouts');
  const cam = sessionCamera(session);
  const t = tapTarget(cam.project(enc.position.x / 2, enc.position.y / 2 + 0.8, enc.position.z / 2), sessionScreen(session, cam));
  assert.equal(t.person, 'encounter:scouts', 'the finger is on the scouts');
  session.command({ type: 'tap', target: t });
  steps(session, 0.2);
  session.command({ type: 'hands' });
  steps(session, 8);
  assert.equal(session.screen, 'say', 'the line of the scouts');
  // The line of the scouts, and the first time at grade 2 or less the line of the word (#122).
  for (let i = 0; i < 3 && session.screen === 'say'; i++) {
    session.command({ type: 'next' });
    steps(session, 1);
  }
  assert.ok(getEntity(session.state, 'raid'), 'the raid of the scouts is on');
});

// A tap on a person never pets Nghé (#56): on the way to the elder, Nghé stood next to him, and the
// tap on him petted her. A tap on Nghé is a pet only when no person is under the finger.
test('a tap on the head of a person with Nghé in front of him is for the person; a tap on the body of Nghé is a pet, also in front of the person (#56, #199)', async () => {
  const { tapTarget, viewCamera, sessionScreen } = await import('../src/world/hit.js');
  const session = await phuDong(['phu-dong', 31, 27], { 'giong.spoke': true });
  const nghe = session.state.entities.find((e) => e.follow?.target === 'hero');
  const person = session.state.entities.find((e) => e.person && e.position && !e.hidden && !String(e.id).startsWith('encounter:') && Math.hypot(e.position.x - nghe.position.x, e.position.z - nghe.position.z) < 40);
  assert.ok(person, 'a person near the hero');
  Object.assign(nghe.position, { x: person.position.x, z: person.position.z + 1 });
  const at = { x: person.position.x / 2, y: person.position.y / 2, z: person.position.z / 2 };
  const cam = viewCamera({ focus: at, width: 390, height: 844 });
  const t = tapTarget(cam.project(at.x, at.y + 1.6, at.z), sessionScreen(session, cam));
  assert.deepEqual(t, { person: person.id });
  // The middle of Nghé, in front of the person: the nearest body wins (#199: "NO! I touched Spike!").
  const m = { x: nghe.position.x / 2, y: nghe.position.y / 2 + 0.5, z: nghe.position.z / 2 };
  assert.deepEqual(tapTarget(cam.project(m.x, m.y, m.z), sessionScreen(session, cam)), { pet: nghe.id });
  // Nghé alone, far from people: a tap on her is a pet.
  Object.assign(nghe.position, { x: person.position.x + 40, z: person.position.z + 40 });
  const n = { x: nghe.position.x / 2, y: nghe.position.y / 2, z: nghe.position.z / 2 };
  const cam2 = viewCamera({ focus: n, width: 390, height: 844 });
  assert.deepEqual(tapTarget(cam2.project(n.x, n.y + 0.5, n.z), sessionScreen(session, cam2)), { pet: nghe.id });
});

// The star of Trâu Sơn (#56): before the find, the star leads along the road east, past the people
// of the way, into the area of the hills; then it is on the soldiers. Taps on the star alone.
test('from the đình, taps on the star alone set trauson.found and take the hero to the soldiers (#56)', async () => {
  const { questMark } = await import('../src/core/clues.js');
  const dinh = data.world.map('phu-dong').layers.objects.find((o) => o.id === 'dinh');
  const story = JSON.parse(readFileSync(new URL('./stories/find-trau-son.json', import.meta.url), 'utf8'));
  let session = null;
  const s = { name: 'trau', profile: story.profile, clock: 420, at: [dinh.x + dinh.w / 2, dinh.y + dinh.h + 2], steps: [] };
  await runHeadless(s, { onSession: (x) => { session = x; } });
  const hero = () => getEntity(session.state, 'hero');
  const soldier = JSON.parse(readFileSync(new URL('../data/maps/trau-son.json', import.meta.url), 'utf8')).encounters.find((e) => e.id === 'soldier1');
  const [sx, sy] = data.world.at('trau-son', soldier.x, soldier.y);
  const clues = [];
  session.listen((ev) => { if (ev.type === 'clue') clues.push(ev.textKey); });
  let taps = 0;
  let idle = 0;
  const near = () => Math.hypot(hero().position.x / 2 - sx, hero().position.z / 2 - sy) < 8;
  for (let k = 0; k < 30 * 60 * 12 && !near(); k++) {
    const screen = session.screen;
    if (screen === 'dialogue' || screen === 'say') session.command({ type: 'next' });
    else if (screen) session.command({ type: 'close' });
    idle = hero().route || hero().aboard || screen ? 0 : idle + 1;
    if (idle > 60) {
      const h = heroCell(session);
      const m = questMark(data.clues, data.world.at, session.profile.flags, { x: sx, y: sy, h: 3 }, h);
      session.command({ type: 'tap', target: { ground: { x: m.x, y: m.y, h: 3, thing: false, object: null, goal: true } } });
      taps += 1;
      idle = 0;
    }
    session.step();
    session.events();
  }
  assert.ok(session.profile.flags['trauson.found'], `the hero stood in the area: ${JSON.stringify(heroCell(session))}`);
  assert.ok(near(), `the hero comes to the soldiers: ${JSON.stringify(heroCell(session))}, ${taps} taps`);
  assert.ok(clues.length >= 1, `the people of the way say the clues: ${clues.join(' ')}`);
});

// From the top of Sóc Sơn, after the farewell, taps on the star alone take the hero to the messenger
// at the đình of Phù Đổng (#56; the test of the era is there, #134): each tap on the star walks, and
// the walk never goes onto a place with no way out.
test('from the top of Sóc Sơn, taps on the star alone take the hero to the đình of Phù Đổng (#56, #134)', async () => {
  const dinh = data.world.map('phu-dong').layers.objects.find((o) => o.id === 'dinh');
  // The map of a place is on the plane: the cell in front of the đình.
  const [gx, gy] = [dinh.x + dinh.w / 2, dinh.y + dinh.h + 2];
  let session = null;
  const flags = { 'intro.seen': true, 'prologue.started': true, 'prologue.done': true, 'giong.spoke': true, 'giong.grown': true, 'soldier1.won': true, 'soldier2.won': true, 'era1.boss.won': true, 'giong.farewell': true };
  const s = { name: 'far', profile: { name: 'An', grade: 2, seed: 7, flags }, clock: 540, at: ['soc-son', 38, 20], steps: [] };
  await runHeadless(s, { onSession: (x) => { session = x; } });
  const hero = () => getEntity(session.state, 'hero');
  const there = () => Math.hypot(heroCell(session).x - gx, heroCell(session).y - gy) < 4;
  let gate = false;
  let taps = 0;
  let idle = 0;
  let stuck = 0;
  let last = null;
  for (let k = 0; k < 30 * 60 * 12 && !gate; k++) {
    gate = there();
    const screen = session.screen;
    if (screen === 'dialogue' || screen === 'say') session.command({ type: 'next' });
    else if (screen) session.command({ type: 'close' });
    idle = hero().route || hero().aboard || screen ? 0 : idle + 1;
    if (idle > 60) {
      const here = heroCell(session);
      if (last && Math.hypot(here.x - last.x, here.y - last.y) < 1) stuck += 1;
      last = here;
      session.command({ type: 'tap', target: { ground: { x: gx, y: gy, h: 3, thing: false, object: null, goal: true } } });
      taps += 1;
      idle = 0;
    }
    session.step();
    session.events();
  }
  assert.ok(gate, `the hero comes to the đình: ${JSON.stringify(heroCell(session))}, ${taps} taps, ${stuck} with no walk`);
  assert.ok(stuck <= 1, `a star tap always walks: ${stuck} taps with no walk`);
});

// From the porch of the đình by the elder, on a day of the market, a tap on the mat of the seller
// walks there (#56): the walk never goes through the narrow gap between the mother of Gióng and a
// wall, where the body of the hero does not fit and each walk stopped.
test('from the porch of the đình, a tap on the market walks there with no stop (#56)', async () => {
  let session = null;
  const flags = { 'intro.seen': true, 'giong.spoke': true, 'giong.grown': true, 'soldier1.won': true, 'trauson.found': true };
  const s = { name: 'porch', profile: { name: 'An', grade: 2, seed: 7, flags, items: { rice: 30 } }, clock: 600, at: ['phu-dong', 30, 15], steps: [{ do: { type: 'event', id: 'market' } }, { wait: 0.5 }] };
  await runHeadless(s, { onSession: (x) => { session = x; } });
  const run = (seconds) => {
    for (let i = 0; i < seconds * 30; i++) {
      session.step();
      session.events();
      if (session.screen) session.command({ type: 'close' });
    }
  };
  session.command({ type: 'tap', target: { person: 'npc:elder' } });
  session.events();
  run(25);
  assert.ok(getEntity(session.state, 'hero').position.y >= 8, 'the hero stands on the porch');
  const ends = []; // the walks that stop with no way on
  session.listen((ev) => {
    if (ev.id === 'hero' && ev.type === 'stuck') ends.push(ev.type);
  });
  const market = getEntity(session.state, 'event:market').position;
  session.command({ type: 'tap', target: { ground: { x: market.x / 2, y: market.z / 2, h: 3, thing: true, object: null } } });
  session.events();
  run(6);
  const h = getEntity(session.state, 'hero').position;
  assert.deepEqual(ends, [], 'the walk never stops on the way');
  assert.ok(Math.hypot(h.x - market.x, h.z - market.z) < 4, `the hero comes to the market: ${JSON.stringify(h)}`);
});

// A far walk waits for the land that is not made yet (#56). In the browser the chunks ahead come a
// little after the hero needs them; before, each tap on a far star walked 40 to 70 blocks to the
// end of the made land and stopped. Here the land south of a line comes only after 15 seconds: one
// tap on the star takes the hero past the line.
test('one tap on a far star walks on when the land ahead comes later (#56)', async () => {
  const [gx, gy] = data.world.at('road-thanglong', 0.6, 40);
  let session = null;
  const flags = { 'intro.seen': true, 'prologue.started': true, 'prologue.done': true, 'giong.spoke': true, 'giong.grown': true, 'soldier1.won': true, 'soldier2.won': true, 'era1.boss.won': true, 'giong.farewell': true };
  const s = { name: 'far-wait', profile: { name: 'An', grade: 2, seed: 7, flags }, clock: 540, at: ['soc-son', 38, 20], steps: [] };
  await runHeadless(s, { onSession: (x) => { session = x; } });
  const tm = session.tileMap;
  const line = heroCell(session).y + 20;
  let late = true;
  const { inside, walkable, isBlocked } = tm;
  Object.assign(tm, {
    inside: (x, y) => !(late && y > line) && inside(x, y),
    walkable: (x, y) => !(late && y > line) && walkable(x, y),
    isBlocked: (x, y) => (late && y > line) || isBlocked(x, y),
  });
  for (let i = 0; i < 30 * 40; i++) {
    if (i === 30) session.command({ type: 'tap', target: { ground: { x: gx, y: gy, h: 3, thing: false, object: null, goal: true } } });
    if (i === 30 * 15) late = false;
    session.step();
    session.events();
    if (session.screen) session.command({ type: 'next' });
  }
  assert.ok(heroCell(session).y > line + 10, `the hero walks past the line ${line}: ${JSON.stringify(heroCell(session))}`);
});

// At the end of the sandbar of the Red River, the way to the ferry goes through land that is not
// made yet (#56: in the browser, three taps on the star did nothing until the land to the east
// came). The walk goes on the made land toward the ferry, and on when the land comes.
test('at the end of the sandbar, a tap on the star walks toward the ferry also when the land on the way comes later (#56)', async () => {
  const [gx, gy] = data.world.at('road-thanglong', 0.6, 40);
  let session = null;
  const flags = { 'intro.seen': true, 'prologue.started': true, 'prologue.done': true, 'giong.spoke': true, 'giong.grown': true, 'soldier1.won': true, 'soldier2.won': true, 'era1.boss.won': true, 'giong.farewell': true };
  const s = { name: 'sandbar', profile: { name: 'An', grade: 2, seed: 7, flags }, clock: 540, at: ['soc-son', 38, 20], steps: [] };
  await runHeadless(s, { onSession: (x) => { session = x; } });
  // The land east of the sandbar comes 20 seconds after the hero is at its end.
  const tm = session.tileMap;
  const { inside, walkable, isBlocked } = tm;
  let at = null;
  let time = 0;
  const late = (x, y) => x > 9126 && y > 6150 && y < 6330 && !(at !== null && time > at + 20);
  Object.assign(tm, {
    inside: (x, y) => !late(x, y) && inside(x, y),
    walkable: (x, y) => !late(x, y) && walkable(x, y),
    isBlocked: (x, y) => late(x, y) || isBlocked(x, y),
  });
  let ferried = false;
  session.listen((ev) => {
    if (ev.type === 'ferried') ferried = true;
  });
  const tap = () => session.command({ type: 'tap', target: { ground: { x: gx, y: gy, h: 3, thing: false, object: null, goal: true } } });
  let taps = 0;
  for (let k = 0; k < 30 * 60 * 6 && !ferried; k++) {
    time = k / 30;
    const c = heroCell(session);
    if (at === null && Math.hypot(c.x - 9113.5, c.y - 6235.5) < 3) at = time;
    if (session.screen === 'dialogue' || session.screen === 'say') session.command({ type: 'next' });
    else if (session.screen) session.command({ type: 'close' });
    // One tap on the star: the walk goes on by itself.
    if (k === 30) {
      tap();
      taps += 1;
    }
    session.step();
    session.events();
  }
  assert.ok(at !== null, 'the walk comes to the end of the sandbar');
  assert.ok(ferried, `the hero crosses on the ferry: ${JSON.stringify(heroCell(session))}, ${taps} taps`);
});

// On the way to the ferry along the bank (east of the end of the sandbar), a new tap on the same
// star keeps the way to the ferry (#56: in the browser, each new tap turned the walk back to the
// end of the sandbar, which is nearer to the star in a line, and the hero went back and forth).
test('a new tap on the star on the way to the ferry keeps the way: the hero never goes back to the end of the sandbar (#56)', async () => {
  const [gx, gy] = data.world.at('road-thanglong', 0.6, 40);
  let session = null;
  const flags = { 'intro.seen': true, 'prologue.started': true, 'prologue.done': true, 'giong.spoke': true, 'giong.grown': true, 'soldier1.won': true, 'soldier2.won': true, 'era1.boss.won': true, 'giong.farewell': true };
  await runHeadless({ name: 'bank', profile: { name: 'An', grade: 2, seed: 7, flags }, clock: 540, at: ['soc-son', 38, 20], steps: [] }, { onSession: (x) => { session = x; } });
  let ferried = false;
  session.listen((ev) => { if (ev.type === 'ferried') ferried = true; });
  const tap = () => session.command({ type: 'tap', target: { ground: { x: gx, y: gy, h: 3, thing: false, object: null, goal: true } } });
  let east = false;
  let back = false;
  let taps = 0;
  for (let k = 0; k < 30 * 60 * 10 && !ferried; k++) {
    if (session.screen === 'dialogue' || session.screen === 'say') session.command({ type: 'next' });
    else if (session.screen) session.command({ type: 'close' });
    const c = heroCell(session);
    if (c.x > 9150 && c.y < 6260) east = true;
    if (east && c.x < 9125 && c.y < 6260) back = true;
    // A child taps the star at the start, and again every 20 seconds.
    if (k % (30 * 20) === 0) {
      tap();
      taps += 1;
    }
    session.step();
    session.events();
  }
  assert.ok(east, 'the walk goes east along the bank');
  assert.ok(!back, `a new tap never turns the walk back to the end of the sandbar: ${JSON.stringify(heroCell(session))}`);
  assert.ok(ferried, `the hero crosses on the ferry: ${JSON.stringify(heroCell(session))}, ${taps} taps`);
});
