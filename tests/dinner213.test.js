// The day ends at the mat of bà (#213): the meal with the food of the day and two faces in the view, the sleep in
// view, the morning with its line, and the gifts in the yard that answer a touch.
import test from 'node:test';
import assert from 'node:assert/strict';
import { runHeadless } from './story-run.js';
import { storyFlags } from './days.js';
import { load } from './helpers.js';
import { getEntity } from '../src/core/world/state.js';
import { STEP } from '../src/core/story.js';
import { mealOf } from '../src/core/daywork.js';
import { figureOf, lookOfKey } from '../src/world/figures.js';

const defs = load('data/world/daywork.json');
const vi = load('i18n/vi.json');

// The end of a day with these jobs: the child stands `off` half blocks from the door, and nothing is open.
export async function evening(done, { off = [2, 2], clock = 1000, gifts = {}, calling = 'fisher', jobs = done } = {}) {
  let s = null;
  const events = [];
  const days = { day: Math.floor(clock / 1440), n: 1, jobs, done, last: {}, count: {}, gifts };
  await runHeadless({ name: 'evening', profile: { name: 'Na', grade: 1, lang: 'vi', seed: 7, calling, days, flags: { ...storyFlags(), 'calling.chosen': true } }, clock, at: ['phu-dong', 16.5, 26.6], steps: [{ wait: 0.5 }] }, { onSession: (x) => { s = x; x.listen((e) => events.push({ ...e, tick: x.state.tick })); } });
  const run = (sec, until = () => false) => { for (let i = 0; i < sec / STEP && !until(); i++) { s.step(); s.events(); } };
  const h = getEntity(s.state, 'hero');
  Object.assign(h.position, { x: s.map.spawn.x * 2 + off[0], z: s.map.spawn.y * 2 + off[1] });
  run(0.5);
  return { s, h, events, run };
}
const lines = (events) => events.filter((e) => e.type === 'legendLine' || (e.type === 'open' && e.textKey)).map((e) => e.textKey);

// Bà offers the rice, and the scene goes to its end (press: the child presses at these seconds of the scene).
function eat(w, presses = []) {
  const { s, h, events, run } = w;
  const grandma = getEntity(s.state, 'npc:grandma');
  s.command({ type: 'tap', target: { person: 'npc:grandma' } });
  run(12, () => s.action()?.act === 'talk' && !h.route);
  if (!s.legend()) s.command({ type: 'hands', id: s.action()?.id });
  run(3, () => Boolean(s.legend()));
  assert.equal(s.legend()?.id, 'dinner', 'the scene of the dinner');
  const t0 = s.state.tick;
  const seen = [];
  const left = [...presses];
  run(30, () => {
    if (!s.legend()) return true;
    if (left.length && (s.state.tick - t0) * STEP >= left[0]) {
      left.shift();
      s.command({ type: 'next' });
    }
    const mat = getEntity(s.state, 'dinner:mat');
    seen.push({ t: (s.state.tick - t0) * STEP, look: mat?.look, gift: getEntity(s.state, 'dinner:gift')?.look ?? null, hero: { ...h.position }, act: h.pose, lie: h.lie, asleep: h.asleep, ba: { ...grandma.position }, night: s.state.sky?.night, stars: s.legend()?.stars, view: s.legend()?.view });
    return false;
  });
  assert.equal(s.legend(), null, 'the scene ends');
  // The three had one object for the motion: Nghé pushed the hero back on the next day, and presses did nothing.
  const motions = ['hero', 'npc:grandma', 'friend:nghe'].map((id) => getEntity(s.state, id)?.motion).filter(Boolean);
  assert.equal(new Set(motions).size, motions.length, 'each figure has its own motion');
  return { seen, seconds: (s.state.tick - t0) * STEP };
}

test('after three different days the meal is another one, bà names what the child brought, the bowls go empty, and then the sleep is in view', async () => {
  const meals = [];
  for (const [done, look, line, gift] of [[['fisher', 'loco'], 'meal-f', 'day.meal.fish', null], [['ferry', 'loco'], 'meal-e', 'day.meal.eggs', null], [['healer', 'cart'], 'meal-g', 'day.meal.greens', null], [['scholar', 'cart'], 'meal-r', 'day.meal.box', 'rod-box-full'], [['loco', 'cart'], 'meal-r', 'day.meal.rice', null]]) {
    const w = await evening(done);
    const { seen, seconds } = eat(w);
    assert.ok(seconds > 12 && seconds < 18, `${seconds} s`);
    const looks = [...new Set(seen.map((x) => x.look))];
    assert.deepEqual(looks, [`${look}-3`, `${look}-2`, `${look}-1`, `${look}-0`, 'meal-night'], done.join());
    assert.ok(lines(w.events).includes(line), lines(w.events).join(' '));
    assert.equal(seen[60].gift, gift);
    // Both sit beside each other on the screen, and each face is to the camera side.
    const mid = seen.find((x) => x.t > 5);
    const right = { x: Math.cos(Math.PI / 4), z: -Math.sin(Math.PI / 4) };
    const front = { x: Math.sin(Math.PI / 4), z: Math.cos(Math.PI / 4) };
    const across = (p, q) => (q.x - p.x) * right.x + (q.z - p.z) * right.z;
    assert.ok(across(mid.ba, mid.hero) > 6, 'the hero is on the other side of the mat');
    for (const p of [mid.ba, mid.hero]) assert.ok(Math.sin(p.facing) * front.x + Math.cos(p.facing) * front.z > 0.4, `a face to the view: ${p.facing}`);
    assert.ok(seen.some((x) => x.act === 'eat'), 'the hero eats');
    assert.ok(seen.some((x) => x.lie && x.night > 0.95 && x.stars?.on === 1), 'the hero lies under the stars');
    meals.push(look);
  }
  assert.ok(new Set(meals).size >= 3);
});

test('presses end the meal and then the sleep, and the morning comes with the line of bà and with nothing that cuts it', async () => {
  const w = await evening(['fisher', 'loco']);
  // The first press ends the first line, the second one ends the line about the food, and the child still eats the
  // whole bowl (#217: "I did not get to eat, it went to sleep so fast"); the third one ends the sleep.
  const { seen, seconds } = eat(w, [2, 4, 9]);
  assert.ok(seconds < 10, `${seconds} s`);
  const looks = [...new Set(seen.map((x) => x.look).filter(Boolean))];
  assert.deepEqual(looks, ['meal-f-3', 'meal-f-2', 'meal-f-1', 'meal-f-0', 'meal-night'], 'the bowl gets empty first');
  const bite = seen.find((x) => x.act === 'eat').t;
  const sleep = seen.find((x) => x.lie).t;
  assert.ok(sleep - bite >= 3, `the meal takes ${(sleep - bite).toFixed(1)} s`);
  assert.ok(seen.every((x) => Boolean(x.lie) === Boolean(x.asleep)), 'the eyes close with the sleep');
  const { s, events, run, h } = w;
  assert.equal(Math.floor(s.state.clock.minutes % 1440), 420, 'the morning');
  for (const k of ['pose', 'lie', 'asleep', 'arm']) assert.equal(h[k], undefined, k);
  const from = events.length;
  run(6, () => s.screen === 'say');
  assert.equal(s.screen, 'say');
  run(5);
  const said = events.slice(from).filter((e) => e.type === 'open').map((e) => e.textKey);
  assert.match(said[0], /^day\.morning\./);
  assert.deepEqual(said.slice(1), [], 'no other line while bà speaks');
  assert.ok(!events.slice(from).some((e) => e.type === 'wakeHome'), 'no cut to a new picture');
  // The first job of the new day is no job of yesterday.
  for (const id of s.profile.days.jobs) assert.ok(!['fisher', 'loco'].includes(id), s.profile.days.jobs.join());
});

test('each meal has its figure and its words, and rice is always there', () => {
  assert.deepEqual(mealOf([], defs), { food: {}, gift: null, line: 'day.meal.rice' });
  assert.deepEqual(mealOf(['healer', 'ferry'], defs, { fish: true }), { food: { greens: true, eggs: true, fish: true }, gift: null, line: 'day.meal.greens' });
  for (const m of Object.values(defs.meals)) {
    assert.ok(vi[m.line], m.line);
    if (m.gift) assert.ok(figureOf(lookOfKey(m.gift)).parts.length > 2, m.gift);
  }
  for (const f of ['r', 'f', 'e', 'g', 'feg']) for (const b of [0, 1, 2, 3]) {
    const names = figureOf(lookOfKey(`meal-${f}-${b}`)).parts.map((p) => p.name);
    assert.ok(names.includes('potTop') && names.includes('puff0') && names.includes('flame'), 'the pot of rice, its steam, and the lamp');
    assert.equal(names.includes('fish'), f.includes('f'));
    assert.equal(names.includes('eggA'), f.includes('e'));
    assert.equal(names.includes('greens'), f.includes('g'));
  }
});

test('each gift in the yard answers a touch: the trap has a fish for the evening, the box shows ten rods, the anvil rings, the pot smells good, and the hero sits on the bench', async () => {
  const gifts = Object.fromEntries(Object.keys(defs.gifts).map((id) => [id, true]));
  const w = await evening(['loco'], { jobs: ['loco', 'cart'], gifts, clock: 480 });
  const { s, h, events, run } = w;
  const touch = (id) => {
    const e = getEntity(s.state, `gift:${id}`);
    assert.ok(e, id);
    const from = events.length;
    s.command({ type: 'tap', target: { ground: { x: e.position.x / 2, y: e.position.z / 2, h: 3, thing: false, object: null } } });
    run(8, () => events.slice(from).some((x) => x.textKey?.startsWith('day.touch.')));
    return { e, now: events.slice(from) };
  };
  const line = (now) => now.find((x) => x.textKey?.startsWith('day.touch.'))?.textKey;
  let t = touch('fisher');
  assert.equal(line(t.now), 'day.touch.fisher');
  assert.equal(t.e.look, 'lo-10');
  assert.ok(s.profile.days.fish, 'the fish is for the evening');
  t = touch('scholar');
  assert.equal(line(t.now), 'day.touch.scholar');
  assert.equal(t.e.look, 'rod-box-full');
  assert.equal(figureOf(lookOfKey('rod-box-full')).parts.filter((p) => /^rod\d/.test(p.name)).length, 10);
  t = touch('smith');
  assert.ok(t.now.some((x) => x.type === 'forgehit' && x.sound === 'keng'));
  assert.equal(getEntity(s.state, 'gift:scholar').look, 'rod-box-full');
  t = touch('healer');
  assert.equal(line(t.now), 'day.touch.healer');
  t = touch('woodcutter');
  assert.ok(h.sits, 'the hero sits');
  assert.ok(Math.hypot(h.position.x - t.e.position.x, h.position.z - t.e.position.z) < 0.5);
  run(2);
  assert.ok(h.sits, 'the hero stays on the bench');
  s.command({ type: 'tap', target: { ground: { x: s.map.spawn.x, y: s.map.spawn.y + 5, h: 3, thing: false, object: null } } });
  run(3);
  assert.equal(h.sits, undefined, 'a touch on the ground gets the hero up');
  assert.equal(getEntity(s.state, 'gift:scholar').look, 'rod-box-shut');
});

test('a touch on the pot of bà in the evening starts the dinner, and a child far from the house comes home first with no name of the place', async () => {
  const w = await evening(['loco', 'cart']);
  const pot = getEntity(w.s.state, 'home:pot');
  assert.ok(pot, 'the pot of the evening');
  w.s.command({ type: 'tap', target: { ground: { x: pot.position.x / 2, y: pot.position.z / 2, h: 3, thing: false, object: null } } });
  w.run(10, () => w.s.legend());
  assert.equal(w.s.legend()?.id, 'dinner');
  // Bà talks far from the house: the child comes home with her, and then the dinner starts.
  const far = await evening(['loco', 'cart'], { off: [52, 40] });
  const grandma = getEntity(far.s.state, 'npc:grandma');
  Object.assign(grandma.position, { x: far.h.position.x + 3, z: far.h.position.z });
  delete grandma.schedule;
  far.s.command({ type: 'tap', target: { person: 'npc:grandma' } });
  far.run(8, () => far.events.some((e) => e.type === 'wakeHome') || (far.s.action()?.act === 'talk' && !far.h.route));
  if (!far.events.some((e) => e.type === 'wakeHome')) far.s.command({ type: 'hands', id: far.s.action()?.id });
  far.run(2, () => far.events.some((e) => e.type === 'wakeHome'));
  assert.equal(far.events.find((e) => e.type === 'wakeHome')?.name, false);
  assert.equal(far.s.profile.days.eve, true, 'the dinner starts at home');
  far.run(1);
  assert.equal(far.s.legend()?.id, 'dinner');
});

test('in the night only the family is in the yard: a person at the jar goes home, and is there again in the morning (#236)', async () => {
  const { addEntity } = await import('../src/core/world/state.js');
  const w = await evening(['loco', 'cart']);
  const { s, h } = w;
  const at = { ...h.position };
  addEntity(s.state, { id: 'npc:guard', person: { ref: 'guard' }, look: 'soldier', keep: true, position: { x: at.x - 4, y: at.y + 2, z: at.z - 4, facing: 0 } });
  const family = new Set(['hero', 'npc:grandma', 'friend:nghe']);
  const view = () => s.state.entities.filter((e) => e.position && !e.hidden && (e.person || /^(npc|folk|villager|way|event):/.test(e.id)) && !family.has(e.id) && Math.hypot(e.position.x - at.x, e.position.z - at.z) < 40).map((e) => e.id);
  assert.ok(view().includes('npc:guard'), 'the man is there before the meal');
  s.command({ type: 'tap', target: { person: 'npc:grandma' } });
  w.run(12, () => s.action()?.act === 'talk' && !h.route);
  if (!s.legend()) s.command({ type: 'hands', id: s.action()?.id });
  w.run(3, () => Boolean(s.legend()));
  assert.ok(s.legend(), 'the meal');
  for (let i = 0; i < 60 && s.legend(); i++) {
    assert.deepEqual(view(), [], `second ${i / 2} of the evening`);
    w.run(0.5);
  }
  assert.equal(s.legend(), null);
  assert.ok(!getEntity(s.state, 'npc:guard')?.hidden, 'in the morning he is there again');
});
