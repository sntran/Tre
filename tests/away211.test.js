// A child who goes far away from an open small event and comes back can end it (#211): its person is still there.
import test from 'node:test';
import assert from 'node:assert/strict';
import { runHeadless } from './story-run.js';
import { STEP } from '../src/core/story.js';
import { getEntity } from '../src/core/world/state.js';
import { WORKS } from '../tools/robot/signs.mjs';

for (const work of ['cart', 'flood', 'duck']) {
  test(`the person of the open work "${work}" is there when the child comes back from far away`, { timeout: 120000 }, async () => {
    let s = null;
    const def = WORKS[work];
    await runHeadless({ name: 'away', profile: { name: 'An', grade: 1, lang: 'vi', seed: 7, flags: { 'intro.seen': true, 'prologue.started': true } }, clock: def.clock, at: def.at, steps: def.steps }, { onSession: (x) => { s = x; } });
    const run = (sec) => { for (let i = 0; i < sec / STEP; i++) { if (['say', 'dialogue'].includes(s.screen)) s.command({ type: 'next' }); s.step(); s.events(); } };
    run(2);
    const id = `event:${work}`;
    const start = getEntity(s.state, id);
    assert.ok(start, 'the event is there');
    assert.ok(getEntity(s.state, `zone:trial-event-${work}`), 'the work is open');
    const h = getEntity(s.state, 'hero');
    const back = { ...h.position };
    h.position.x += 260;
    run(1);
    h.position.x = back.x;
    run(1);
    assert.ok(getEntity(s.state, id), 'the person is still there');
  });
}
