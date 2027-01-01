// The table of the teacher at grade 5 (#237): the number on the table is right, and some bundles are left on the mat. The teacher counts
// the table, and the work is done. Before, he counted the bundles on the mat again and again ("there is still room"), and the child had no way on.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { runHeadless } from './story-run.js';
import { load } from './helpers.js';
import { getEntity } from '../src/core/world/state.js';

const STEP = 1 / 30;
async function atTable(change) {
  const raw = load('tests/stories/trial-scholar.json');
  let s = null;
  await runHeadless({ ...raw, profile: { ...raw.profile, grade: 5 }, steps: raw.steps.slice(0, raw.steps.findIndex((x) => x.read === true) + 1) }, { onSession: (x) => { s = x; } });
  for (let t = 0; t < 12; t += STEP) s.step();
  const zone = (id) => getEntity(s.state, `zone:${id}`).zone;
  const { x } = zone('trial-scholar').plan;
  const move = (kind, n, to) => {
    for (let i = 0; i < n; i++) {
      const id = zone('rods').items.find((q) => getEntity(s.state, q).item.kind === kind);
      assert.ok(id, `a ${kind} is on the heap`);
      zone('rods').items.splice(zone('rods').items.indexOf(id), 1);
      zone(to).items.push(id);
      getEntity(s.state, id).item.zone = to;
    }
  };
  move('rodbundle', Math.floor(x / 10) + change, 'table');
  move('rod', x % 10, 'table');
  move('rodbundle', 2, 'mat');
  s.command({ type: 'tap', target: { person: 'npc:teacher' } });
  for (let t = 0; t < 6; t += STEP) s.step();
  s.command({ type: 'hands' });
  for (let t = 0; t < 4; t += STEP) s.step();
  return zone('trial-scholar');
}

test('grade 5: a table with the right number ends the work, also with bundles left on the mat', async () => {
  assert.equal((await atTable(0)).done, true);
});

test('grade 5: with a wrong number on the table, the bundles on the mat are the work, as before', async () => {
  const z = await atTable(-1);
  assert.equal(z.done, false);
  assert.equal(z.commits, 1);
});
