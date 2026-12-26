// The trays of rice are in the view after Gióng grows (#9). At grade 4 the view stayed close on Gióng and
// the pot, and the trays of 5 were off the edge of the phone, so the child could not choose one.
import test from 'node:test';
import assert from 'node:assert/strict';
import { runHeadless } from './story-run.js';
import { STEP } from './restless.js';
import { load } from './helpers.js';
import { getEntity, query } from '../src/core/world/state.js';
import { frameWork, viewSize, VIEW } from '../src/world/view.js';

const PHONE = { width: 390, height: 844 };
const cell = (p) => ({ x: p.x / 2, y: p.y / 2, z: p.z / 2 });
const story = load('tests/stories/rice-giong.json');

for (const grade of [0, 1, 2, 3, 4, 5]) {
  test(`the rice, grade ${grade || 'K'}: some seconds after Gióng grows, each tray is on the phone from each side of the view`, async () => {
    let session = null;
    const views = [];
    await runHeadless({ ...story, profile: { ...story.profile, grade }, steps: story.steps.slice(0, 4) }, { onSession: (x) => {
      session = x;
      x.listen((e) => { if (e.type === 'workView') views.push(e); });
    } });
    const E = (id) => getEntity(session.state, id);
    const run = (sec) => {
      for (let i = 0; i < sec / STEP; i++) {
        if (session.screen) session.command({ type: session.screen === 'dialogue' || session.screen === 'say' ? 'next' : 'close' });
        session.step();
        session.events();
      }
    };
    const trays = () => query(session.state, 'item', 'position').filter((e) => e.item.kind === 'bowls' && !e.item.held && e.item.zone === 'trays');
    for (let n = 0; n < 6 && !views.some((v) => v.key === 'grow-boy'); n++) {
      session.command({ type: 'tap', target: { thing: trays()[0].id } });
      run(6);
      session.command({ type: 'hands', id: session.action()?.id });
      run(2);
      if (!E('hero').hands?.holds) continue;
      session.command({ type: 'tap', target: { zone: 'pot' } });
      run(4);
      if (E('hero').hands?.holds) session.command({ type: 'hands', id: session.action()?.id });
      run(0.5);
    }
    assert.equal(views.at(-1)?.key, 'grow-boy', 'the view comes close to Gióng');
    if (E('zone:trial-rice').zone.done) return;
    run(4);
    const view = views.at(-1);
    const nearH = viewSize(PHONE.width, PHONE.height, 0).h;
    for (let side = 0; side < 4; side++) {
      const az = Math.PI / 4 + (side * Math.PI) / 2;
      const f = frameWork([E('hero').position, ...view.points].map(cell), { az, ...PHONE, min: nearH * (view.close ?? 0.8), max: viewSize(PHONE.width, PHONE.height, VIEW.zooms.length - 1).h, lift: 1.5 });
      for (const e of trays()) {
        const p = cell(e.position);
        const x = PHONE.width / 2 + (((p.x - f.focus.x) * Math.cos(az) - (p.z - f.focus.z) * Math.sin(az)) * PHONE.height) / f.h;
        assert.ok(x > 0 && x < PHONE.width, `side ${side}: ${e.id} is at ${Math.round(x)} of ${PHONE.width}`);
      }
    }
  });
}
