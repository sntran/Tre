// One law for the hands (#206): the child shows the idea one time, and then one press does one whole group.
// The child still decides how many: one group too many is a mistake that the world shows. The presses of
// each work and grade are counted in the plays of the era (tests/era-whole.js, tests/days-after.js); here
// are the numbers of the plans and the rules of one group.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { runHeadless } from './story-run.js';
import { load } from './helpers.js';
import { getEntity } from '../src/core/world/state.js';
import { rodsPlan, basketPlan, sharePresses, decimalPresses, taskOf, PRESS_MOST, ROW_MOST } from '../src/core/world/trials.js';
import { scoopsOf, showsShare } from '../src/core/hamlet.js';
import { createRng } from '../src/core/rng.js';
import { WORK_MOST, ROW_MOST as ROW_LAW } from './presses.js';

const trials = load('data/trials.json').trials;
const scholar = trials.find((t) => t.id === 'scholar');
const healer = trials.find((t) => t.id === 'healer');
const levels = (def, lv) => [null, ...(def.levels[lv].again ?? [])].map((v) => taskOf(def, lv, v ? Object.fromEntries(Object.entries(v).filter(([k]) => k !== 'more')) : {}));

test('the numbers of the teacher and of the healer need at most 25 presses, in the story and on each day after it', () => {
  assert.deepEqual([PRESS_MOST, ROW_MOST], [WORK_MOST, ROW_LAW]);
  for (let seed = 1; seed < 400; seed++) {
    for (const task of levels(scholar, 3)) {
      const p = rodsPlan(task, createRng(seed));
      assert.ok(sharePresses(p.n, p.k) <= PRESS_MOST && p.n === p.k * p.each + p.rest, `${p.n} for ${p.k}`);
    }
    for (const task of levels(scholar, 4)) assert.ok(decimalPresses(rodsPlan(task, createRng(seed)).x) <= PRESS_MOST);
    for (const lv of [2, 3]) {
      for (const task of levels(healer, lv)) {
        const p = basketPlan(task, ['ngai', 'tiato', 'rauma'], createRng(seed));
        const each = Object.values(p.recipe);
        assert.ok(p.doses >= task.doses[0] && Math.min(...each) >= 1 && new Set(each).size > 1, JSON.stringify(p));
        assert.ok(each.reduce((a, b) => a + b, 0) * p.doses < PRESS_MOST && Math.max(...each) * p.doses <= ROW_MOST, JSON.stringify(p));
      }
    }
  }
});

const s0 = load('tests/stories/trial-scholar.json');
const first = s0.steps.findIndex((x) => x.read === true) + 1;
const start = [...s0.steps.slice(0, first), { until: { event: 'call', with: { key: 'mentor.first.you' }, timeout: 40 } }];
const press = (item, n) => ({ repeat: n, steps: [{ press: { item } }, { until: { event: 'put', with: { id: 'hero' }, timeout: 15 } }] });
const tie = [{ press: { entity: 'npc:teacher' } }, { until: { event: 'tie', timeout: 15 } }, { wait: 2 }];
const again = [{ press: { entity: 'zone:mat' } }, { wait: 2.5 }];
async function play(grade, steps = []) {
  let session = null;
  const said = [];
  const failures = await runHeadless({ ...s0, profile: { ...s0.profile, grade }, steps: [...start, ...steps] }, {
    onSession: (x) => {
      session = x;
      x.listen((e) => {
        if (e.type === 'open' && e.textKey) said.push(e.textKey);
        if (e.type === 'skill') said.push(`skill:${e.skill}:${e.solved}`);
      });
    },
  });
  return { session, said, failures, plan: getEntity(session.state, 'zone:trial-scholar').zone.plan };
}


test('grade 3: the first bundle is rod by rod, then a press brings a whole bundle, and the teacher counts in groups', async () => {
  const { plan } = await play(3);
  const { said, failures } = await play(3, [press('band', plan.bundles), press('rod', plan.g), ...tie, ...Array.from({ length: plan.bundles - 1 }, () => again).flat(), { until: { event: 'trial', timeout: 20 } }]);
  assert.deepEqual(failures.map((f) => `${f.step}: ${f.message}`), [], said.join(' '));
  assert.equal(said.filter((k) => k === 'hands.tie.rod-bundle').length, 1, 'he says one time that the hands are fast');
  assert.ok(said.filter((k) => k === 'scholar.sum').length >= plan.bundles - 2, said.join(' '));
  // A press of the fast hands is no new try of the child: one evidence for the bundle, as before.
  assert.ok(said.filter((k) => k.startsWith('skill:')).length <= 3, said.filter((k) => k.startsWith('skill:')).join(' '));
});

test('grade 3: the bands stay the prediction: with no band left a press ties nothing, and the teacher says it', async () => {
  const { session, said, failures } = await play(3, [press('band', 2), press('rod', (await play(3)).plan.g), ...tie, ...again, ...again, ...again]);
  assert.deepEqual(failures.map((f) => `${f.step}: ${f.message}`), []);
  assert.equal(getEntity(session.state, 'zone:mat').zone.tied, 2, said.join(' '));
});

test('the ducks: the first duck of a kind gets its share scoop by scoop, and then one press is the share of one duck', () => {
  const round = (shares, poured, full) => ({ shares, poured, eaten: shares.map((s, i) => (i < full ? s : 0)) });
  assert.equal(scoopsOf(round([4, 4, 4], 0, 0)), 1);
  assert.equal(scoopsOf(round([4, 4, 4], 4, 0)), 1, 'no duck ate its share: the child counts on');
  assert.equal(scoopsOf(round([4, 4, 4], 4, 1)), 4);
  assert.equal(scoopsOf(round([4, 4, 4], 6, 1)), 1, 'in the middle of a share, one scoop');
  assert.equal(scoopsOf(round([4, 4, 4], 12, 1)), 4, 'a share too much is still possible');
  assert.equal(scoopsOf(round([2, 2, 5, 5], 4, 1)), 1, 'the first brown duck: scoop by scoop');
  assert.equal(scoopsOf(round([2, 2, 5, 5], 9, 3)), 5);
  assert.ok(showsShare(round([4, 4, 4], 4, 0)) && showsShare(round([2, 2, 5, 5], 9, 2)));
  assert.ok(!showsShare(round([4, 4, 4], 8, 1)) && !showsShare(round([4, 4, 4], 3, 0)) && !showsShare(round([4], 4, 0)));
});
