// The jobs of Xóm Ruộng after the story (#214, answer 148): two rounds, and one more each time when the child asks.
// No round has more than 25 presses.
import test from 'node:test';
import assert from 'node:assert/strict';
import { load, skillsData } from './helpers.js';
import { createSkillGraph } from '../src/core/skills.js';
import { factPool, makePlot, seedbedFor } from '../src/core/planting.js';
import { groupFor } from '../src/core/guide.js';
import { createRng } from '../src/core/rng.js';
import { WORK_MOST } from './presses.js';
import { STEP } from '../src/core/story.js';
import { getEntity, query } from '../src/core/world/state.js';
import { runHeadless } from './story-run.js';
import { storyFlags } from './days.js';
import { playSigns } from '../tools/robot/signs.mjs';

const defs = load('data/world/daywork.json');

test('a child who counts fills each plot with at most 25 presses', () => {
  const data = load('data/world/planting.json');
  const mul = createSkillGraph(skillsData).get(data.skill);
  let most = 0;
  data.levels.forEach((levelData, i) => {
    const range = mul.levels[Math.min(i, mul.levels.length - 1)];
    for (const key of factPool(range)) for (const form of levelData.forms) for (const seed of [1, 2, 3]) {
      if (form === 'choose') continue; // one press on a stake
      const plot = makePlot({ key, form, range, levelData, rng: createRng(seed), id: 'p' });
      const b = seedbedFor(plot, levelData, data.extra);
      const bed = [...Array(b.bundles).fill(b.size), ...Array(b.fives ?? 0).fill(5), ...Array(b.loose).fill(1)];
      const want = groupFor([], bed, plot.need);
      assert.ok(want, `${key} ${form}: the seedbed has the answer`);
      const sizes = new Set([...want].map((k) => bed[k])).size;
      // The talk, the pick of each size, each bundle, and the word to the planter.
      const presses = 1 + sizes + want.size + 1;
      most = Math.max(most, presses);
      assert.ok(presses <= WORK_MOST, `level ${i + 1}, ${key} ${form}: ${presses} presses`);
    }
  });
  assert.ok(most > 5, `${most}`);
});

for (const [act, grade] of [['ducks', 0], ['ducks', 5], ['traps', 2], ['traps', 5], ['drum', 0], ['drum', 4], ['drum', 5]]) {
  test(`${act}, grade ${grade || 'K'}: the child who follows the signs has at most 25 presses in each round`, { timeout: 200000 }, async () => {
    const r = await playSigns(act, grade, { seed: 2 });
    assert.ok(r.done);
    for (const [round, n] of Object.entries(r.rounds)) assert.ok(n <= WORK_MOST, `round ${round}: ${n} presses`);
  });
}

// The child presses all the time: the trough is full, and the ducks eat.
test('a job of the day has two rounds, the person says that the child can ask for more, and a talk after it gives one more round', { timeout: 200000 }, async () => {
  let s = null;
  const flags = { ...storyFlags(), 'calling.chosen': true };
  const days = { day: 9, n: 5, jobs: ['ducks'], done: [], last: {}, count: {}, gifts: {} };
  const h = load('data/world/daywork.json').jobs.ducks;
  await runHeadless({ name: 'third', profile: { name: 'An', grade: 2, lang: 'vi', seed: 7, flags, calling: 'smith', days }, clock: 9 * 1440 + 420, at: ['xom-ruong', 40, 40], steps: [] }, { onSession: (x) => { s = x; } });
  const who = getEntity(s.state, `npc:${h.npc}`);
  assert.ok(who, 'the girl of the ducks');
  Object.assign(getEntity(s.state, 'hero').position, { x: who.position.x + 3, z: who.position.z + 3 });
  const heard = [];
  const run = (sec, until = () => false) => {
    for (let i = 0; i < sec / STEP && !until(); i += 1) {
      if (['say', 'dialogue'].includes(s.screen)) s.command({ type: 'next' });
      s.step();
      heard.push(...s.events());
    }
  };
  const rounds = () => heard.filter((e) => e.type === 'fed' && e.full).length;
  const play = (until) => {
    for (let k = 0; k < 90 && !until(); k += 1) {
      const a = s.action();
      if (a?.act === 'ride' || !a) {
        // To the jar of feed.
        const jar = query(s.state, 'hamletTap', 'position')[0];
        if (jar) Object.assign(getEntity(s.state, 'hero').position, { x: jar.position.x + 1.5, z: jar.position.z + 2.2 });
        run(1);
        continue;
      }
      if (a.hold) { s.command({ type: 'hold', on: true, id: a.id }); run(1.4); s.command({ type: 'hold', on: false }); } else s.command({ type: 'hands', id: a.id });
      run(1);
    }
  };
  const ask = () => { s.command({ type: 'tap', target: { person: who.id } }); run(8, () => s.action()?.act === 'talk'); s.command({ type: 'hands', id: s.action()?.id }); run(3); };
  ask();
  const third = () => heard.filter((e) => e.type === 'open' && e.textKey === 'day.ducks.third').length;
  play(() => third() === 1);
  assert.equal(third(), 1, 'the line of more');
  assert.equal(rounds(), defs.rounds);
  assert.deepEqual(s.profile.days.done, ['ducks']);
  run(4);
  assert.equal(getEntity(s.state, 'zone:trial-ducks'), null, 'no round comes by itself');
  ask();
  const enough = () => heard.filter((e) => e.type === 'open' && e.textKey === 'day.enough').length;
  play(() => enough() === 1);
  assert.equal(rounds(), defs.rounds + 1, 'one more round');
  assert.equal(enough(), 1, 'the person stops after the third round (#217, answer 154)');
  assert.equal(third(), 1);
  run(4);
  ask();
  run(4);
  assert.equal(enough(), 2, 'and says it again when the child asks again');
  assert.equal(getEntity(s.state, 'zone:trial-ducks'), null, 'no fourth round');
});
