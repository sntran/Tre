// The share with the real Gióng, after each turn of the view (#203: in a play from the title screen, the
// child turned the view, Gióng took a place in front of the mat of Nghé, and no tap chose that mat).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { runHeadless } from './story-run.js';
import { STEP } from './restless.js';
import { load } from './helpers.js';
import { getEntity } from '../src/core/world/state.js';
import { sessionCamera, sessionScreen, tapTarget } from '../src/world/hit.js';
import { TURNS } from '../src/world/sight.js';
import { partsOf, rayMeets } from '../src/world/body.js';
import { SCREENS, wrongTaps } from '../tools/robot/taps.mjs';

const WHO = ['hero', 'nghe', 'giong'];

async function atShare() {
  const s0 = load('tests/stories/raid-soldiers.json');
  const flags = { ...s0.profile.flags, 'giong.grown': true, 'giong.follow': true };
  const upto = s0.steps.findIndex((x) => x.expect?.some?.((f) => f.text?.shown === 'share.start'));
  const steps = s0.steps.slice(0, upto + 2).map((x) => (x.expect ? { ...x, expect: x.expect.filter((f) => f.entity !== 'by:share-giong') } : x));
  let session = null;
  const failures = await runHeadless({ ...s0, profile: { ...s0.profile, flags }, steps }, { onSession: (x) => { session = x; } });
  assert.deepEqual(failures.map((f) => `step ${f.step}: ${f.message}`), []);
  const run = (sec) => {
    for (let i = 0; i < sec / STEP; i++) {
      if (session.screen) session.command({ type: session.screen === 'dialogue' || session.screen === 'say' ? 'next' : 'close' });
      session.step();
      session.events();
    }
  };
  run(6);
  const E = (id) => getEntity(session.state, id);
  assert.ok(E('npc:giong-hero')?.position, 'the real Gióng is there');
  // A sack in the hands.
  session.command({ type: 'tap', target: { thing: E('zone:loot').zone.items[0] } });
  run(6);
  session.command({ type: 'hands', id: session.action()?.id });
  run(1.5);
  assert.equal(E(E('hero').hands.holds)?.item.kind, 'sack');
  return { session, run, E };
}

// The places of the hero around the mats (half blocks from the mat of Nghé).
const PLACES = [[11, -6.2], [11, 6.2], [9, 2], [6, -9]];

test('at the share, a tap on the middle of each mat chooses that mat, after each turn of the view', async () => {
  const { session, run, E } = await atShare();
  const c = E('zone:share-nghe').zone;
  const bad = [];
  for (const [dx, dz] of PLACES) {
    for (const [turn, az] of TURNS.entries()) {
      Object.assign(E('hero').position, { x: c.x + dx, z: c.z + dz });
      delete E('hero').route;
      session.command({ type: 'view', az });
      run(3);
      for (const size of SCREENS) {
        const cam = sessionCamera(session, { az, ...size });
        for (const w of WHO) {
          const m = E(`zone:share-${w}`).zone;
          const t = tapTarget(cam.project(m.x / 2, m.y / 2, m.z / 2), sessionScreen(session, cam));
          if (!t?.ground || session.taskPlaceIdAt(t.ground.x, t.ground.y) !== `share-${w}`) bad.push(`${dx},${dz} turn ${turn} at ${size.width}: ${w} gives ${JSON.stringify(t)}`);
        }
      }
      for (const t of wrongTaps(session)) bad.push(`${dx},${dz} turn ${turn}: ${JSON.stringify(t)}`);
    }
  }
  assert.deepEqual(bad, []);
});

test('at the share, Gióng never covers a mat for more than a short time after a turn of the view', async () => {
  const { session, run, E } = await atShare();
  const c = E('zone:share-nghe').zone;
  const bad = [];
  for (const [dx, dz] of PLACES) {
    for (const [turn, az] of TURNS.entries()) {
      Object.assign(E('hero').position, { x: c.x + dx, z: c.z + dz });
      delete E('hero').route;
      session.command({ type: 'view', az });
      run(5);
      const g = E('npc:giong-hero');
      const cam = sessionCamera(session, { az });
      for (const w of WHO) {
        const m = E(`zone:share-${w}`).zone;
        const p = cam.project(m.x / 2, m.y / 2, m.z / 2);
        const at = { x: g.position.x / 2, y: g.position.y / 2, z: g.position.z / 2 };
        if (rayMeets(cam.ray(p.x, p.y), at, g.position.facing ?? 0, partsOf(g.look, session.lookOf(g.look))) !== null) bad.push(`${dx},${dz} turn ${turn}: Gióng at ${g.position.x.toFixed(1)}, ${g.position.z.toFixed(1)} covers the mat of ${w}`);
      }
    }
  }
  assert.deepEqual(bad, []);
});

test('with a sack in the hands, a tap on Gióng or on Nghé chooses their mat', async () => {
  const { session, run, E } = await atShare();
  for (const [target, mat] of [[{ person: 'npc:giong-hero' }, 'giong'], [{ pet: 'friend:nghe' }, 'nghe']]) {
    session.command({ type: 'tap', target });
    run(6);
    assert.equal(session.action()?.target, `zone:share-${mat}`);
  }
});
