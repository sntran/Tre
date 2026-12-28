// The child turns the view in a work, and then the person of the work or Nghé can stand in front of it
// (#209: at the smith, on a phone, the iron was behind the smith for 46 turns, and the child could not see
// when it was red). The check looks from each of the four sides at each work, at K and at grades 1 to 5: a
// moment after the turn, no figure stands between the camera and the things of the work.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { runHeadless } from './story-run.js';
import { STEP } from './restless.js';
import { getEntity, query } from '../src/core/world/state.js';
import { seeThrough, sizeOf, gridOf } from '../src/core/world/sight.js';
import { load } from './helpers.js';
import { VIEW } from '../src/world/view.js';

const WORKS = { scholar: 'teacher', smith: 'smith', fisher: 'fisher', healer: 'healer', woodcutter: 'woodcutter', horse: 'smith', rice: 'mother' };
// The iron horse and the rice are no trials of a person: their stories start in the legend.
const STARTS = { horse: { story: 'forge-horse', steps: 5 }, rice: { story: 'rice-giong', steps: 4 } };
const SETTLE = 3; // seconds after a turn of the view, and after the step of the hero to the side

for (const [work, who] of Object.entries(WORKS)) {
  test(`${work}: from each side, no figure hides the work, at each grade`, async () => {
    const bad = [];
    for (let grade = 0; grade <= 5; grade++) {
      const s = load(`tests/stories/${STARTS[work]?.story ?? `trial-${work}`}.json`);
      let session = null;
      await runHeadless({ ...s, profile: { ...s.profile, grade }, steps: STARTS[work] ? s.steps.slice(0, STARTS[work].steps) : [{ press: { entity: `npc:${who}` } }, { until: { event: 'open', with: { screen: 'dialogue' }, timeout: 20 } }, { read: true }] }, { onSession: (x) => { session = x; } });
      const run = (seconds) => {
        for (let i = 0; i < seconds / STEP; i++) {
          if (session.screen) session.command({ type: session.screen === 'dialogue' || session.screen === 'say' ? 'next' : 'close' });
          session.step();
          session.events();
        }
      };
      run(14);
      const key = `trial-${work}`;
      assert.ok(getEntity(session.state, `zone:${key}`)?.zone, `${key}: the work is open`);
      for (let k = 0; k < 8; k++) {
        const az = Math.PI / 4 + (k * Math.PI) / 2;
        session.command({ type: 'view', az });
        run(SETTLE);
        // The hero steps to the side of the work first.
        for (let i = 0; i < 8 && getEntity(session.state, 'hero').route; i++) run(0.5);
        run(SETTLE);
        const near = (p) => Math.hypot(p.x - session.state.entities.find((e) => e.id === 'hero').position.x, p.z - getEntity(session.state, 'hero').position.z) < 14;
        const things = query(session.state, 'item', 'position').filter((e) => e.item.task === key && !e.item.held && !e.hidden && near(e.position));
        const y = getEntity(session.state, 'hero').position.y;
        const places = query(session.state, 'zone').filter((e) => e.zone.task === key && e.zone.rect && !e.zone.done).flatMap((e) => gridOf(e.zone.rect).map((q) => ({ id: e.id, position: { ...q, y } }))).filter((e) => near(e.position));
        for (const id of [`npc:${who}`, 'friend:nghe', ...(work === 'rice' ? ['npc:giong-boy'] : [])]) {
          const e = getEntity(session.state, id);
          if (!e?.position || e.hidden) continue;
          const fig = { id, position: e.position, size: sizeOf(e) };
          const hidden = [...things, ...places].filter((t) => seeThrough([fig], [{ ...t.position, heights: [0.3] }], az, VIEW.elevation, () => -1).size);
          if (hidden.length) bad.push(`grade ${grade}, side ${k % 4}: ${id} hides ${hidden.length} of ${things.length + places.length}: ${hidden.slice(0, 3).map((t) => t.id).join(' ')}`);
        }
      }
    }
    assert.deepEqual(bad, []);
  });
}
