// The pause after a round in Xóm Ruộng (#226): the game saves at the end of a round, and the next round comes after a short
// pause. A child of grade 4 closed the game in that pause: the next day the drummer said the same line without end.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createSession } from '../src/core/session.js';
import { createTerrain } from '../src/world/terrain.js';
import { storyProfile, storyOnPlane, STEP } from '../src/core/story.js';
import { activityOf } from '../src/core/practice.js';
import { getEntity } from '../src/core/world/state.js';
import { storyFlags } from './days.js';
import { loadGameData } from './helpers.js';

const data = await loadGameData();
const jobs = data.daywork.jobs;

function play(profile) {
  const s = createSession({ data, profile, terrainOf: (map, tiles) => createTerrain(map, data.tiles.types, tiles, data.blocks), save: () => s.syncSave(), now: () => 0, learner: () => null });
  s.start(null, {});
  const run = (sec, until = () => false) => {
    for (let i = 0; i < sec / STEP; i++) {
      if (until()) return true;
      if (['say', 'dialogue'].includes(s.screen)) s.command({ type: 'next' });
      s.step();
      s.events();
    }
    return until();
  };
  return { s, run };
}

const PRACTICE = { ducks: 'cho-vit-an', traps: 'dat-lo', drum: 'mua-trong', planting: 'cay-lua' };
for (const [act, id] of Object.entries(PRACTICE)) {
  test(`${act}: a child who closed the game in the pause after a round gets the next round`, async () => {
    const who = `npc:${jobs[act].npc}`;
    const zone = (g) => getEntity(g.s.state, act === 'planting' ? 'zone:trial-plant' : `zone:trial-${act}`)?.zone;
    const days = { day: 3, n: 3, jobs: [act], done: [], last: {}, count: {}, gifts: {} };
    const profile = storyProfile(storyOnPlane({ name: 'pause', profile: { name: 'An', lang: 'vi', seed: 7, grade: 4, calling: 'fisher', days, flags: { ...storyFlags(), 'calling.chosen': true } }, clock: 3 * 1440 + 480, at: activityOf(data.practice, id).at, steps: [] }, data.world));
    let g = play(profile);
    const talk = (rounds) => {
      for (let i = 0; i < 40 && !rounds(); i++) {
        const p = getEntity(g.s.state, who).position;
        Object.assign(getEntity(g.s.state, 'hero').position, { x: p.x + 2.5, y: p.y, z: p.z });
        g.run(0.5);
        g.s.command({ type: 'tap', target: { person: who } });
        g.run(0.5);
        if (g.s.action()?.target === who) g.s.command({ type: 'hands', id: g.s.action().id });
        g.run(20, rounds);
      }
      return rounds();
    };
    assert.ok(talk(() => zone(g)?.round && !zone(g).round.anim), 'the first round');
    // The end of the round, as the game writes it in the save.
    const state = act === 'planting' ? g.s.profile.planting : g.s.profile.hamlet.acts[act];
    const first = zone(g).round;
    first.done = true;
    if (act !== 'planting') zone(g).done = true;
    state.index += 1;
    state.prev = first.key;
    g.s.syncSave();
    g = play(JSON.parse(JSON.stringify(g.s.profile)));
    assert.equal(zone(g)?.round.index, 0, 'the round that is done is in the save');
    assert.ok(g.run(40, () => zone(g) && !zone(g).done && zone(g).round.index === 1), 'the next round comes with no press');
  });
}
