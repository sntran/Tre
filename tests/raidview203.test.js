// The camera of a raid (#203). In the long play at grade 4, the child rode Nghé to the raid with the traps,
// and the screen was empty: the focus added the place of the pile (half blocks) to the place of the hero
// (blocks). The headless plays have their own camera, so they did not see it; tests/era-whole.js now asks
// this view at each raid too.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { runHeadless } from './story-run.js';
import { getEntity } from '../src/core/world/state.js';
import { load } from './helpers.js';
import { raidViewFar } from './raid-eye.js';

for (const grade of [0, 2, 4, 5]) {
  test(`the view of the raid with the traps stays at the raid while the raid waits for the first trap, grade ${grade}`, async () => {
    const s = load('tests/stories/raid-soldiers-traps.json');
    let session = null;
    const far = new Set();
    let waits = 0;
    const failures = await runHeadless({ ...s, profile: { ...s.profile, grade }, steps: s.steps.slice(0, 3) }, { onSession: (x) => { session = x; } });
    assert.deepEqual(failures, []);
    for (let i = 0; i < 300; i++) {
      session.step();
      session.events();
      const why = raidViewFar(session);
      if (why) far.add(why);
      if (getEntity(session.state, 'raid')?.raid.hold?.tool === 'traps') waits += 1;
    }
    assert.ok(waits > 0, 'the raid waits for a trap');
    assert.deepEqual([...far], []);
  });
}
