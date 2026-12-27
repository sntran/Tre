// The row of the five helpers after a turn of the view (#203: in the play at K, the child turned the view,
// the five stood one behind the other, and the tap on the teacher chose the woodcutter).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { runHeadless } from './story-run.js';
import { STEP } from './restless.js';
import { load } from './helpers.js';
import { getEntity } from '../src/core/world/state.js';
import { sessionCamera, sessionScreen, tapTarget } from '../src/world/hit.js';
import { TURNS } from '../src/world/sight.js';
import { partsOf, middleOfBody } from '../src/world/body.js';
import { SCREENS } from '../tools/robot/taps.mjs';

const { quests } = load('data/quests.json');
const { callings } = load('data/callings.json');
function passedFlags() {
  const flags = { 'intro.seen': true, 'exam.era1.passed': true };
  const each = (d) => {
    for (const f of d?.flags ?? []) flags[f] = true;
    (d?.any ?? []).slice(0, 1).forEach(each);
  };
  for (const q of quests) {
    if (q.id === 'home') break;
    each(q.when);
    for (const s of q.steps) each(s.done);
  }
  return flags;
}
async function theEnd({ grade = 0, clock = 600 } = {}) {
  let session = null;
  const events = [];
  await runHeadless({ name: 'end-198', profile: { name: 'An', grade, lang: 'vi', seed: 7, flags: passedFlags() }, clock, at: ['phu-dong', 36, 28], steps: [{ wait: 0.1 }] }, {
    onSession: (s) => {
      session = s;
      s.listen((e) => events.push(e));
    },
  });
  const run = (sec, each = null) => {
    for (let i = 0; i < sec / STEP; i++) {
      session.step();
      session.events();
      if (each?.()) return true;
    }
    return false;
  };
  return { session, events, run };
}

for (const start of [0, 1, 2, 3]) {
  test(`the five helpers stand side by side in the picture after each turn of the view, from turn ${start}`, async () => {
    const { session, run } = await theEnd();
    run(30, () => session.screen === 'chapter');
    session.command({ type: 'closed' });
    run(2);
    session.command({ type: 'view', az: TURNS[start] });
    session.command({ type: 'tap', target: { person: 'npc:teacher' } });
    assert.ok(run(90, () => session.screen === 'say'), 'the teacher says what the row is');
    session.command({ type: 'next' });
    const row = callings.map((c) => getEntity(session.state, `npc:${c.person}`));
    const bad = [];
    for (let t = 0; t < 4; t++) {
      const az = TURNS[(start + t) % 4];
      session.command({ type: 'view', az });
      run(6);
      for (const size of SCREENS) {
        const cam = sessionCamera(session, { az, ...size });
        const w = sessionScreen(session, cam);
        const at = row.map((e) => {
          const m = middleOfBody({ x: e.position.x / 2, y: e.position.y / 2, z: e.position.z / 2 }, e.position.facing ?? 0, partsOf(e.look, session.lookOf(e.look)));
          return { id: e.id, ...cam.project(m.x, m.y, m.z) };
        });
        for (const p of at) {
          if (p.x < 24 || p.x > size.width - 24) bad.push(`turn ${t}, ${size.width}: ${p.id} is off the screen`);
          const got = tapTarget(p, w);
          if (got?.person !== p.id) bad.push(`turn ${t}, ${size.width}: ${p.id} gives ${JSON.stringify(got)}`);
        }
      }
    }
    assert.deepEqual(bad, []);
  });
}
