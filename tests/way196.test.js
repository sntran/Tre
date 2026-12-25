// The long ways of the story (#196): Nghé comes for a way of more than 40 seconds on foot and
// gallops to its end, no part of the way is longer than 30 seconds without something, and a walk
// against a person ends.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { runHeadless } from './story-run.js';
import { STEP } from './restless.js';
import { load, worldOf } from './helpers.js';
import { getEntity } from '../src/core/world/state.js';

const FLAGS = { 'intro.seen': true, 'giong.grown': true, 'soldier1.won': true, 'soldier2.won': true, 'boss.staffs': true, 'era1.boss.won': true, 'ferry.passed': true };

async function start(grade, press) {
  let session = null;
  const events = [];
  let tick = 0;
  await runHeadless({ name: 'way-196', profile: { name: 'An', grade, lang: 'vi', seed: 7, flags: { ...FLAGS } }, clock: 600, at: ['trau-son', 98, 19], steps: [{ wait: 1 }] }, { onSession: (x) => {
    session = x;
    x.listen((e) => events.push({ ...e, at: tick * STEP }));
  } });
  const hero = () => getEntity(session.state, 'hero');
  const step = () => {
    tick += 1;
    if (session.screen) session.command({ type: ['dialogue', 'say'].includes(session.screen) ? 'next' : 'close' });
    if (press && session.action()?.act === 'ride') session.command({ type: 'hands', id: session.action().id });
    session.step();
    session.events();
  };
  return { session, events, hero, step, time: () => tick * STEP };
}

for (const [grade, press] of [[0, true], [2, false]]) {
  test(`grade ${grade}, ${press ? 'with a press on the ride' : 'with no press'}: from Trâu Sơn to Sóc Sơn on Nghé, with a line at least each 30 seconds`, async () => {
    const h = await start(grade, press);
    const at = load('data/maps/soc-son.json').npcs.find((n) => n.id === 'giong-sky');
    const [x, y] = worldOf().at('soc-son', at.x, at.y);
    h.session.command({ type: 'tap', target: { ground: { x, y, h: 10, thing: false, object: null, goal: true } } });
    let rode = null;
    const d = () => Math.hypot(h.hero().position.x / 2 - x, h.hero().position.z / 2 - y);
    while (h.time() < 150 && d() > 6) {
      h.step();
      if (h.hero().riding && rode === null) rode = h.time();
    }
    for (let i = 0; i < 3 / STEP; i++) h.step();
    assert.ok(d() <= 6, `the hero is at Gióng: ${d().toFixed(0)} cells`);
    assert.ok(rode !== null && rode < 10, `on Nghé after ${rode} seconds`);
    assert.ok(h.time() < 90, `the way took ${h.time().toFixed(0)} seconds`);
    assert.ok(!h.hero().riding, 'the hero gets off at the end');
    const lines = [0, ...h.events.filter((e) => e.type === 'open').map((e) => e.at), h.time()];
    for (let i = 1; i < lines.length; i++) assert.ok(lines[i] - lines[i - 1] <= 30, `no line from ${lines[i - 1].toFixed(0)} to ${lines[i].toFixed(0)} seconds`);
    assert.ok(h.events.some((e) => e.textKey === 'way.ride.come') && h.events.some((e) => e.textKey === 'way.ride.socson'));
  });
}
