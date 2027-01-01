// A way between two lands is one step for the save (#237). A child closed the game in the boat home, and the game opened on
// the hill of the king, with "Đi chơi trong làng" and nothing to do. The save knows the landing from the first moment.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createSession } from '../src/core/session.js';
import { createTerrain } from '../src/world/terrain.js';
import { serialize, deserialize } from '../src/core/save.js';
import { storyStars } from '../src/core/stars.js';
import { goalOfNow } from '../src/core/daywork.js';
import { conditionState } from '../src/core/game.js';
import { getEntity } from '../src/core/world/state.js';
import { LANDING } from '../src/stories/lang-lieu/data.js';
import { planTravel, travelOn } from '../src/world/travel.js';
import { createRng } from '../src/core/rng.js';
import { load } from './helpers.js';
import { village, flagsTo } from './lang-child.js';

const WAYS = [
  // the last flag, the place, the talk, its choice, the landing
  { last: 'guest', at: ['phu-dong', 72, 66], talk: 'lieu.boat', n: 0, to: LANDING.there },
  { last: 'way', at: ['phu-dong', 72, 66], talk: 'boatman.there', n: 0, to: LANDING.there },
  { last: 'house', at: ['du-lau', 27, 45], talk: 'boatman.home', n: 1, to: LANDING.home },
  { last: 'choice', at: ['nghia-linh', 29, 38], talk: 'lieu.home', n: 0, to: LANDING.home },
];
// The game is closed, and it opens again from the save.
function reopen(text, data) {
  const profile = deserialize(text);
  let s = null;
  s = createSession({ data, profile, terrainOf: (map, tiles) => createTerrain(map, data.tiles.types, tiles, data.blocks), save() {}, now: () => 0 });
  s.start(null, {});
  return { s, profile };
}
for (const { last, at, talk, n, to } of WAYS) {
  test(`the boat after "${last}" (${talk}): a game that is closed at any second opens at the landing, with a goal and a star`, () => {
    const g = village({ n: 4, clock: 4 * 1440 + 480, flags: flagsTo(last), at });
    const saves = new Set();
    const keep = () => { g.s.syncSave(); saves.add(serialize(g.profile, 0)); };
    g.s.command({ type: 'talk', dialogue: talk });
    for (let i = 0; i < 10 && g.box?.screen !== 'voyage'; i++) {
      if (g.box) g.s.command(g.box.choices?.length ? { type: 'choose', n } : { type: 'next' });
      g.run(0.3);
    }
    assert.equal(g.box?.screen, 'voyage');
    for (let sec = 0; sec < 12; sec++) { keep(); g.run(1); }
    const lands = g.lands;
    g.s.command({ type: 'closed' });
    keep();
    g.run(2, () => g.lands > lands);
    assert.equal(g.lands, lands + 1);
    keep();
    const [frame, x, y] = to;
    for (const text of saves) {
      const { s, profile } = reopen(text, g.data);
      const p = getEntity(s.state, 'hero').position;
      const [wx, wy] = g.data.world.at(frame, x, y);
      assert.ok(Math.hypot(p.x / 2 - wx, p.z / 2 - wy) < 3, `the child stands at the landing: ${p.x / 2}, ${p.z / 2} for ${wx}, ${wy}`);
      for (let i = 0; i < 400 && (i < 60 || s.screen); i++) { if (s.screen && i % 20 === 19) s.command({ type: 'next' }); s.step(); s.events(); }
      assert.ok(goalOfNow(g.data, conditionState(profile)), 'a goal');
      const stars = storyStars({ data: g.data, profile, state: s.state, session: s, mapData: s.map, groundY: () => 0, top: (id) => (getEntity(s.state, id) ? 3 : null) });
      assert.ok(stars.some((m) => m.main || m.big), `a star: ${JSON.stringify(stars)}`);
    }
  });
}

test('a save that was closed in the boat home before this repair: the boat goes again', () => {
  const g = village({ n: 4, clock: 4 * 1440 + 480, flags: flagsTo('back'), at: ['nghia-linh', 29, 38] });
  g.run(1);
  assert.equal(g.box?.screen, 'voyage');
  g.s.command({ type: 'closed' });
  g.run(2, () => g.lands > 0);
  g.run(4, () => g.box);
  assert.equal(g.box?.textKey, 'dlg.lang.back.n1', 'bà is at the landing');
});

// The ways of the first story: the country map takes the child to another region, with things that happen on the road.
for (const [from, to, at, last] of [['giong', 'van-lang', ['phu-dong', 11.5, 28], 'house'], ['van-lang', 'giong', ['du-lau', 27, 45], 'house']]) {
  test(`the country map, ${from} to ${to}: a game that is closed on the road opens at the new place, with a goal and a star`, async () => {
    const g = village({ n: 4, clock: 4 * 1440 + 480, flags: flagsTo(last), at });
    assert.equal(g.s.state.map, from);
    const plan = planTravel(g.data.world, from, to, conditionState(g.profile), createRng(3), load('data/world/road-events.json').events);
    assert.ok(plan.ok, plan.reason);
    const saves = [];
    const keep = () => { g.s.syncSave(); saves.push(serialize(g.profile, 0)); };
    await travelOn(g.profile, plan, { save: async () => keep(), say: async () => keep(), go: async () => keep() });
    assert.ok(saves.length >= 3);
    for (const text of saves) {
      const { s, profile } = reopen(text, g.data);
      const p = getEntity(s.state, 'hero').position;
      assert.equal(s.state.map, to);
      assert.ok(Math.hypot(p.x / 2 - plan.entry.x, p.z / 2 - plan.entry.y) < 3, `${p.x / 2}, ${p.z / 2} for ${plan.entry.x}, ${plan.entry.y}`);
      for (let i = 0; i < 400 && (i < 60 || s.screen); i++) { if (s.screen && i % 20 === 19) s.command({ type: 'next' }); s.step(); s.events(); }
      assert.ok(goalOfNow(g.data, conditionState(profile)), 'a goal');
      const stars = storyStars({ data: g.data, profile, state: s.state, session: s, mapData: s.map, groundY: () => 0, top: (id) => (getEntity(s.state, id) ? 3 : null) });
      assert.ok(stars.some((m) => m.main || m.big), `a star: ${JSON.stringify(stars)}`);
    }
  });
}
