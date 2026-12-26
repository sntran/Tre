// The bed that bà lang names is in the view (#9). At grades 3 and 4 she said "Đây là luống ngải cứu", and
// from two of the four sides of the view the bed was cut off at the edge of the phone.
import test from 'node:test';
import assert from 'node:assert/strict';
import { runHeadless } from './story-run.js';
import { STEP } from './restless.js';
import { load } from './helpers.js';
import { getEntity, query } from '../src/core/world/state.js';
import { frameWork, viewSize, VIEW } from '../src/world/view.js';

const PHONE = { width: 390, height: 844 };
const START = { x: 18785.1, z: 12576.7 }; // half blocks: where the hero stands after the talk in a play of the era
const CLOSE = 0.8; // the nearest frame of a work (src/ui/village.js)
const cell = (p) => ({ x: p.x / 2, y: p.y / 2, z: p.z / 2 });

for (const grade of [0, 1, 2, 3, 4, 5]) for (const start of [null, START]) {
  test(`the healer, grade ${grade || 'K'}, ${start ? 'after the talk' : 'in the work'}: the bed that she names is on the phone from each side of the view`, async () => {
    const story = load('tests/stories/trial-healer.json');
    let session = null;
    const said = [];
    const first = story.steps.findIndex((s) => s.read === true) + 1;
    await runHeadless({ ...story, profile: { ...story.profile, grade }, steps: story.steps.slice(0, first) }, { onSession: (x) => {
      session = x;
      x.listen((e) => { if (e.type === 'open' && e.textKey) said.push(e.textKey); });
    } });
    const E = (id) => getEntity(session.state, id);
    const run = (sec) => {
      for (let i = 0; i < sec / STEP; i++) {
        if (session.screen) session.command({ type: session.screen === 'dialogue' || session.screen === 'say' ? 'next' : 'close' });
        session.step();
        session.events();
      }
    };
    run(45); // she shows the work first
    const bunches = (kind) => query(session.state, 'item', 'position').filter((e) => e.item.kind === kind && !e.item.held && /^bed-/.test(e.item.zone ?? ''));
    if (start) Object.assign(E('hero').position, start);
    delete E('hero').route;
    run(0.1);
    let looks = 0;
    for (const name of ['ngai', 'tiato', 'rauma']) {
      const kind = `herb-${name}`;
      if (!bunches(kind).length) continue;
      const from = said.length;
      session.command({ type: 'tap', target: { thing: bunches(kind)[0].id } });
      run(3);
      session.command({ type: 'hands', id: session.action()?.id });
      run(1);
      if (!said.slice(from).includes(`healer.bed.${name}`)) continue;
      const work = session.work();
      const points = [E('hero').position, ...work.points, ...(E(work.person)?.position ? [E(work.person).position] : [])].map(cell);
      const nearH = viewSize(PHONE.width, PHONE.height, 0).h;
      for (let side = 0; side < 4; side++) {
        const az = Math.PI / 4 + (side * Math.PI) / 2;
        const f = frameWork(points, { az, ...PHONE, min: nearH * CLOSE, max: viewSize(PHONE.width, PHONE.height, VIEW.zooms.length - 1).h, lift: 1.5 });
        for (const e of bunches(kind)) {
          const p = cell(e.position);
          const x = PHONE.width / 2 + (((p.x - f.focus.x) * Math.cos(az) - (p.z - f.focus.z) * Math.sin(az)) * PHONE.height) / f.h;
          assert.ok(x > 0 && x < PHONE.width, `${name}, side ${side}: ${e.id} is at ${Math.round(x)} of ${PHONE.width}`);
          looks += 1;
        }
      }
    }
    assert.ok(looks > 0, 'she named a bed');
  });
}
