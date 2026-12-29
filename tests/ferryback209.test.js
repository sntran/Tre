// The child leaves the boat and goes back over the river on foot (#209: a play at grade 1 took the dog over,
// helped the man with the cart, and came back over the stepping stones. The star was on the traveler, the big
// button was empty, and the day ended there). The boat keeps its bank; the star, the voice, and the button
// lead the child back to it, and presses alone end the riddle.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { runHeadless } from './story-run.js';
import { STEP } from './restless.js';
import { load } from './helpers.js';
import { getEntity } from '../src/core/world/state.js';
import { storyStars } from '../src/core/stars.js';
import { storyFlags } from './days.js';

const s0 = load('tests/stories/ferry-k.json');

async function atFerry(grade) {
  let session = null;
  const said = [];
  const failures = await runHeadless({ ...s0, profile: { ...s0.profile, grade }, steps: [] }, { onSession: (x) => {
    session = x;
    x.listen((e) => { if (e.type === 'open' && e.textKey) said.push(e.textKey); });
  } });
  assert.deepEqual(failures, []);
  const run = (sec, until = () => false) => {
    for (let i = 0; i < sec / STEP && !until(); i++) {
      if (session.screen) session.command({ type: session.screen === 'dialogue' || session.screen === 'say' ? 'next' : 'close' });
      session.step();
      session.events();
    }
  };
  const press = () => session.command({ type: 'hands', id: session.action()?.id });
  const boat = () => getEntity(session.state, 'ferry:pz')?.ferry;
  const hero = () => getEntity(session.state, 'hero').position;
  const solved = () => said.some((k) => /^puzzle\.ferry\.(easy\.done|done)$/.test(k));
  // One crossing with the button only.
  const cross = () => {
    const from = boat().side;
    for (let i = 0; i < 6 && !solved() && boat()?.side === from; i++) {
      press();
      run(8, () => boat()?.side !== from && boat()?.state === 'wait');
    }
    run(0.5);
  };
  return { session, said, run, press, boat, hero, solved, cross };
}

for (const [grade, crossings] of [[1, 3], [3, 7]]) {
  test(`grade ${grade}: on the bank without the boat the star, the voice, and the button lead back to the boat, after each crossing`, async () => {
    for (let n = 1; n < crossings; n++) {
      const h = await atFerry(grade);
      h.run(16);
      // With the help on, the presses follow the voice (#215).
      h.session.puzzles.state().ferry.helped = true;
      for (let i = 0; i < n; i++) h.cross();
      const f = h.boat();
      const at = `after ${n} crossings, the boat at ${f.side}`;
      assert.equal(f.side, n % 2 ? 'b' : 'a', at);
      const [land, other] = f.side === 'a' ? [f.landA, f.landB] : [f.landB, f.landA];
      const p = h.hero();
      Object.assign(p, { x: other.x, z: other.z });
      delete getEntity(h.session.state, 'hero').route;
      const from = h.said.length;
      h.run(4);
      assert.ok(h.said.slice(from).includes('puzzle.ferry.boat'), `the voice ${at}: ${h.said.slice(from).join(', ')}`);
      const a = h.session.action();
      // The picture is the act at the end of the walk: the boat, or the next thing beside it.
      assert.ok(a?.walk && /^(ferry:pz|pz:)/.test(a.target), `the button ${at}: ${a?.act} ${a?.target}`);
      h.press();
      h.run(40, () => Math.hypot(h.hero().x - land.x, h.hero().z - land.z) < 8);
      assert.ok(Math.hypot(h.hero().x - land.x, h.hero().z - land.z) < 8, `the way back to the boat ${at}`);
      h.run(2);
      assert.equal(h.boat().side, f.side, `the walk moves no boat ${at}`);
      for (let i = n; i < crossings && !h.solved(); i++) h.cross();
      assert.ok(h.solved(), `the riddle ends ${at}: ${h.said.slice(-5).join(', ')}`);
    }
  });
}

test('on a day whose job is the ferry, the star goes from the traveler to the boat while the hero is on the other bank', async () => {
  const h = await atFerry(1);
  const { session } = h;
  Object.assign(session.profile, { calling: 'smith' });
  Object.assign(session.profile.flags, storyFlags(), { 'calling.chosen': true });
  const day = Math.floor(session.state.clock.minutes / 1440);
  h.run(16);
  session.profile.days = { day, n: 1, jobs: ['ferry'], done: [], last: {}, count: {}, gifts: {} };
  const star = () => storyStars({ data: session.data, profile: session.profile, state: session.state, session, mapData: session.map, groundY: () => 0, top: () => 4 }).map((m) => ({ x: m.x * 2, z: m.y * 2 }));
  const near = (list, p) => list.length === 1 && Math.hypot(list[0].x - p.x, list[0].z - p.z) < 1;
  h.cross();
  const f = h.boat();
  assert.equal(f.side, 'b');
  const traveler = getEntity(session.state, 'pz:traveler').position;
  assert.ok(!near(star(), f.landB), `beside the boat no star on it: ${JSON.stringify(star())}`);
  Object.assign(h.hero(), { x: f.landA.x, z: f.landA.z });
  h.run(0.2);
  assert.ok(near(star(), f.landB), `the star is on the boat: ${JSON.stringify([star(), f.landB, traveler])}`);
});
