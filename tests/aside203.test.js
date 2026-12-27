// The person of a small event stands clear of the work at the bamboo (#203: the farmer of the ducks stood
// between the woodcutter and the stems, and the taps on the one chose the other).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { runHeadless } from './story-run.js';
import { load } from './helpers.js';
import { getEntity, query } from '../src/core/world/state.js';

test('the farmer of the ducks stands clear of the stems and of the woodcutter', async () => {
  const story = load('tests/stories/staffs-bamboo.json');
  let session = null;
  await runHeadless({ ...story, steps: story.steps.slice(0, 5) }, { onSession: (x) => { session = x; } });
  const zone = getEntity(session.state, 'zone:trial-staffs')?.zone;
  assert.ok(zone && !zone.done && zone.clump, 'the work is open');
  session.command({ type: 'event', id: 'duck' });
  const farmer = getEntity(session.state, 'event:duck');
  assert.ok(farmer, 'the farmer');
  const culms = query(session.state, 'item').filter((e) => e.item.kind === 'culm').map((e) => e.position);
  assert.ok(culms.length > 2, 'the row of the stems');
  const far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  const cutter = { x: zone.clump.x + 3, z: zone.clump.z + 7 };
  for (const spot of [culms[1], cutter, zone.clump]) {
    Object.assign(farmer.position, { x: spot.x + 2, z: spot.z + 1 });
    session.command({ type: 'event', id: 'duck' });
    const at = getEntity(session.state, 'event:duck').position;
    for (const c of culms) assert.ok(far(at, c) >= 7.5, `${far(at, c).toFixed(1)} half blocks from a stem`);
    assert.ok(far(at, cutter) >= 4, `${far(at, cutter).toFixed(1)} half blocks from the woodcutter`);
  }
});
