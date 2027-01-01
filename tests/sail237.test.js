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
