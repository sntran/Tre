// The heap of an event is a thing that the child sees (#230): at each spot of each event it lies on flat ground, as
// high as its person, in the view, with nothing in front of it, and each thing of it is on the ground below it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { runHeadless } from './story-run.js';
import { loadGameData, load } from './helpers.js';
import { createRng } from '../src/core/rng.js';
import { getEntity, query } from '../src/core/world/state.js';

const data = await loadGameData();
const profile = (grade) => ({ name: 'An', lang: 'vi', seed: 7, grade, flags: { 'intro.seen': true, 'prologue.started': true } });
async function session(raw) {
  let s = null;
  assert.deepEqual(await runHeadless(raw, { onSession: (x) => { s = x; } }), []);
  return s;
}

test('each spot of each event, in the places and in the land around the village, has good ground for the heap, or gives no event', async () => {
  const s = await session({ name: 'village', profile: profile(1), steps: [] });
  const g = s.eventGround();
  const map = data.world.map('giong', 7);
  const kinds = new Set(data.events.events.filter((e) => !e.lost && !e.barter).map((e) => (e.where === 'wetfield' ? 'field' : e.where)));
  const check = (at, seed) => {
    const r = g.places(at, createRng(seed));
    if (!r) return false;
    const [y, up] = [g.level(r.pile), g.level(r.stand, 0)];
    assert.ok(y !== null && Math.abs(y - up) < 0.1 && Math.abs(g.level(r.work, 0) - up) < 0.1, `${at}: the heap ${y}, the person ${up}`);
    assert.ok(g.seen(r.pile, r.stand) && g.clear(r.pile), `${at}: in the view`);
    return true;
  };
  // The spots of the places that I drew: each one is good, for each day.
  let n = 0;
  for (const spots of Object.values(map.spotsByPlace)) for (const kind of kinds) for (const at of spots[kind] ?? []) for (let seed = 1; seed <= 5; seed++) {
    assert.ok(check(at, seed), `${kind} ${at}`);
    n += 1;
  }
  assert.ok(n >= 15);
  // The spots of the land around the village: nearly each one; the others give no event.
  const h = getEntity(s.state, 'hero').position;
  const tile = [Math.floor(h.x / 2 / 64), Math.floor(h.z / 2 / 64)];
  const land = [];
  for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
    if (!map.ready(tile[0] + dx, tile[1] + dz)) continue;
    const { spots } = map.land.tile(tile[0] + dx, tile[1] + dz);
    for (const kind of kinds) land.push(...(spots[kind] ?? []));
  }
  assert.ok(land.length > 100);
  const good = land.filter((at) => check(at, 1)).length;
  assert.ok(good / land.length > 0.9, `${good} of ${land.length}`);
});

test('the trays of the cart and the pails of the flood lie on the ground below them, as high as the person', async () => {
  for (const id of ['cart', 'flood']) for (const grade of [0, 1, 3]) {
    const raw = load(`tests/stories/event-${id}.json`);
    const s = await session({ ...raw, profile: { ...raw.profile, grade }, steps: raw.steps.slice(0, 6) });
    if (!getEntity(s.state, `zone:trial-event-${id}`)) s.command({ type: 'tap', target: { person: `event:${id}` } });
    for (let i = 0; i < 1800 && !getEntity(s.state, `zone:event-${id}-pile`); i++) {
      if (s.screen) s.command({ type: s.screen === 'dialogue' || s.screen === 'say' ? 'next' : 'close' });
      s.step();
      s.events();
    }
    const pile = getEntity(s.state, `zone:event-${id}-pile`)?.zone;
    assert.ok(pile, `${id}, grade ${grade}`);
    const person = getEntity(s.state, `event:${id}`).position;
    const things = query(s.state, 'item', 'position').filter((e) => e.item.zone === pile.id);
    assert.ok(things.length > 0);
    for (const e of things) assert.ok(Math.abs(e.position.y - s.eventGround().height(e.position.x / 2, e.position.z / 2)) < 0.1 && Math.abs(e.position.y - person.y) < 0.1, `${id}, grade ${grade}: ${e.position.y}, the person ${person.y}`);
  }
});

// The cart of grade 3 with its heap, and the hands of a child.
async function cart(grade) {
  const raw = load('tests/stories/event-cart.json');
  const heard = [];
  const s = await session({ ...raw, profile: { ...raw.profile, grade }, steps: raw.steps.slice(0, 5) });
  const g = {
    s, heard,
    zone: (id) => getEntity(s.state, `zone:event-cart-${id}`)?.zone,
    trial: () => getEntity(s.state, 'zone:trial-event-cart')?.zone,
    sum: () => (g.zone('place')?.items ?? []).reduce((n, id) => n + getEntity(s.state, id).item.size, 0),
    held: () => getEntity(s.state, 'hero').hands?.holds ?? null,
    step() {
      if (s.screen) s.command({ type: s.screen === 'dialogue' || s.screen === 'say' ? 'next' : 'close' });
      s.step();
      heard.push(...s.events());
    },
    until(ok, sec = 30) {
      for (let i = 0; i < sec * 30 && !ok(); i++) g.step();
      return ok();
    },
    // A touch on a thing, and then presses until a condition is true.
    take(id) {
      s.command({ type: 'tap', target: { thing: id } });
      return g.press(() => g.held() === id);
    },
    press(ok, n = 8) {
      for (let k = 0; k < n && !ok(); k++) {
        s.command({ type: 'hands' });
        g.until(ok, 3);
      }
      return ok();
    },
  };
  g.until(() => g.trial() && !s.screen);
  return g;
}

test('a tray out of the hole: a put far from the hole takes it back to its heap, and a put at the hole puts it in again', async () => {
  const g = await cart(3);
  const [tray] = g.zone('pile').items;
  assert.ok(g.take(tray), 'a tray in the hands');
  assert.ok(g.press(() => g.zone('place').items.includes(tray)), 'in the hole');
  assert.ok(g.take(tray), 'out of the hole');
  assert.ok(g.press(() => g.zone('place').items.includes(tray)), 'at the hole: in again');
  assert.ok(g.take(tray));
  const h = getEntity(g.s.state, 'hero');
  const pile = getEntity(g.s.state, 'zone:event-cart-pile').position;
  const hole = getEntity(g.s.state, 'zone:event-cart-place').position;
  // The child walks away, past the heap.
  const d = Math.hypot(pile.x - hole.x, pile.z - hole.z);
  g.s.command({ type: 'tap', target: { ground: { x: (hole.x + ((pile.x - hole.x) / d) * 17) / 2, y: (hole.z + ((pile.z - hole.z) / d) * 17) / 2 } } });
  g.until(() => Math.hypot(h.position.x - hole.x, h.position.z - hole.z) > 14, 12);
  g.until(() => false, 1);
  assert.ok(g.press(() => g.held() === null), 'the put');
  assert.ok(g.zone('pile').items.includes(tray) && !g.zone('place').items.includes(tray), 'on its heap');
});

test('with the help on, "Đủ rồi!" is the end: the carter comes, no second cart, no more count', async () => {
  const g = await cart(3);
  g.trial().helped = true;
  const { need } = g.trial();
  // The child fills the hole with trays that fit.
  for (let n = 0; n < 20 && g.sum() < need; n++) {
    const id = g.zone('pile').items.find((x) => getEntity(g.s.state, x).item.size <= need - g.sum());
    assert.ok(id, `${g.sum()} of ${need}`);
    assert.ok(g.take(id));
    assert.ok(g.press(() => !g.held()));
  }
  assert.equal(g.sum(), need);
  const from = g.heard.length;
  assert.ok(g.until(() => g.heard.slice(from).some((e) => e.type === 'open' && e.textKey === 'event.cart.done'), 8), 'the end, with no more press');
  const after = g.heard.slice(from);
  assert.ok(!getEntity(g.s.state, 'script:event-cart'));
  assert.ok(!after.some((e) => e.type === 'mentor' && ['demo', 'smaller', 'share', 'show'].includes(e.move)));
  assert.equal(after.filter((e) => e.type === 'open' && /cart\.(put|short|over)/.test(e.textKey ?? '')).length <= 1, true, 'the count one time');
});
