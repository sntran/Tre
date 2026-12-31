// The share with the real Gióng, after each turn of the view (#203: in a play from the title screen, the
// child turned the view, Gióng took a place in front of the mat of Nghé, and no tap chose that mat).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { runHeadless } from './story-run.js';
import { STEP } from './restless.js';
import { load } from './helpers.js';
import { getEntity } from '../src/core/world/state.js';
import { sessionCamera, sessionScreen, tapTarget } from '../src/world/hit.js';
import { tapTarget as specTarget } from '../src/core/story.js';
import { TURNS } from '../src/world/sight.js';
import { partsOf, rayMeets } from '../src/world/body.js';
import { SCREENS, wrongTaps } from '../tools/robot/taps.mjs';

const WHO = ['hero', 'nghe', 'giong'];

// az: the view of the child when the share starts; the mats and the seats lie for this view.
async function atShare(az = null) {
  const s0 = load('tests/stories/raid-soldiers.json');
  const flags = { ...s0.profile.flags, 'giong.grown': true, 'giong.follow': true };
  const upto = s0.steps.findIndex((x) => x.expect?.some?.((f) => f.text?.shown === 'share.start'));
  const steps = s0.steps.slice(0, upto + 2).map((x) => (x.expect ? { ...x, expect: x.expect.filter((f) => f.entity !== 'by:share-giong') } : x));
  let session = null;
  const failures = await runHeadless({ ...s0, profile: { ...s0.profile, flags }, steps }, {
    onSession: (x) => {
      session = x;
      if (az !== null) x.command({ type: 'view', az });
    },
  });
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

// A child of K touched a sack that Gióng covered on his way to his mat. The touch was a talk with him, he stopped for the
// talk, and the next touch stopped him again: 210 touches (#226).
test('at the share, a talk with Gióng on the way to his mat does not stop him before the sacks', async () => {
  const { session, run, E } = await atShare();
  session.command({ type: 'tap', target: { ground: { x: E('zone:share-hero').position.x / 2, y: E('zone:share-hero').position.z / 2, h: 3, thing: false, object: null } } });
  run(5);
  session.command({ type: 'hands', id: session.action()?.id });
  run(2);
  assert.ok(!E('hero').hands?.holds, 'the hands are empty');
  const pile = E('zone:loot').position;
  const g = E('npc:giong-hero');
  const far = () => Math.hypot(g.position.x - pile.x, g.position.z - pile.z);
  Object.assign(g.position, { x: pile.x + 3, z: pile.z - 3 });
  Object.assign(E('hero').position, { x: pile.x + 1, z: pile.z - 6 });
  delete g.route;
  delete g.act;
  for (let i = 0; i < 4 && far() < 7; i++) {
    session.command({ type: 'tap', target: { person: g.id } });
    run(0.1);
    if (session.action()?.target === g.id) session.command({ type: 'hands', id: session.action().id });
    run(1.5);
    if (session.screen) session.command({ type: 'next' });
  }
  assert.ok(far() >= 7, `he goes on: ${far().toFixed(1)}`);
});

test('with a sack in the hands, a tap on Gióng or on Nghé chooses their mat', async () => {
  const { session, run, E } = await atShare();
  for (const [target, mat] of [[{ person: 'npc:giong-hero' }, 'giong'], [{ pet: 'friend:nghe' }, 'nghe']]) {
    session.command({ type: 'tap', target });
    run(6);
    assert.equal(session.action()?.target, `zone:share-${mat}`);
  }
});

test('at the share, Nghé comes to her seat from each side, around the paddies, and does not stand on the pile', async () => {
  const { session, run, E } = await atShare();
  const pile = E('zone:loot').zone;
  const { by } = E('zone:share-nghe').zone;
  const far = [];
  for (let dx = -18; dx <= 10; dx += 4) {
    for (let dz = -18; dz <= 14; dz += 2) {
      Object.assign(E('friend:nghe').position, { x: pile.x + dx, z: pile.z + dz });
      run(8);
      const n = E('friend:nghe').position;
      if (Math.hypot(n.x - by.x, n.z - by.z) > 1) far.push(`from ${dx},${dz} she stands at ${(n.x - pile.x).toFixed(1)},${(n.z - pile.z).toFixed(1)}`);
    }
  }
  assert.deepEqual(far, []);
});

test('with the extra sack in the hands, a tap on the middle of the empty pile chooses the pile, in each view', async () => {
  const bad = new Set();
  for (const [from, start] of TURNS.entries()) {
    const { session, run, E } = await atShare(start);
    const pile = E('zone:loot').zone;
    const press = () => { session.command({ type: 'hands', id: session.action()?.id }); run(2); };
    const take = (id) => {
      session.command({ type: 'tap', target: { thing: id } });
      run(6);
      if (!E('hero').hands.holds) press();
    };
    // Three sacks, two, and two; then the child takes one sack back from the mat with three.
    for (const w of ['hero', 'hero', 'hero', 'giong', 'giong', 'nghe', 'nghe']) {
      const m = E(`zone:share-${w}`).zone;
      session.command({ type: 'tap', target: { ground: { x: m.x / 2, y: m.z / 2, h: 3, thing: false, object: null } } });
      run(7);
      if (E('hero').hands.holds) press();
      if (pile.items.length) take(pile.items[0]);
    }
    take(E('zone:share-hero').zone.items.at(-1));
    assert.ok(E('hero').hands.holds && !pile.items.length, 'the extra sack is in the hands');
    assert.deepEqual(WHO.map((w) => E(`zone:share-${w}`).zone.items.length), [2, 2, 2]);
    Object.assign(E('hero').position, { x: 19909, z: 12143.6 });
    delete E('hero').route;
    for (const [turn, az] of TURNS.entries()) {
      session.command({ type: 'view', az });
      run(5);
      for (const size of SCREENS) {
        const cam = sessionCamera(session, { az, ...size });
        const screen = sessionScreen(session, cam);
        let hidden = 0;
        for (let x = -0.5; x <= 4; x += 0.75) {
          for (let z = -0.5; z <= 1.75; z += 0.75) {
            const t = tapTarget(cam.project((pile.x + x) / 2, pile.y / 2, (pile.z + z) / 2), screen);
            if (!t?.ground) hidden += 1;
          }
        }
        const t = specTarget(session, { screenOf: 'loot' })?.target;
        // A friend in front of a corner of the pile keeps the tap on the body; the rest is the pile.
        if (!t?.ground || hidden > 3) bad.add(`start ${from}, turn ${turn} at ${size.width}: the middle gives ${JSON.stringify(t)}, ${hidden} of 28 points are hidden`);
      }
    }
    // The tap and the press put the sack back, and the share is right.
    session.command({ type: 'tap', target: { ground: { x: (pile.x + 1.6) / 2, y: pile.z / 2, h: 3, thing: false, object: null } } });
    run(6);
    if (E('hero').hands.holds) press();
    assert.ok(!E('hero').hands.holds, 'the sack is on the pile');
  }
  assert.deepEqual([...bad], []);
});
