// The child touches the person of an open work, comes there, and stays there (#203: in a play in the
// browser at K, with the view turned and ten rods on the mat, the hero came to the teacher and then went to
// the far side of the mat. The button was the put of one more rod again, and never the tie).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { playEra } from './era.js';
import { STEP } from './restless.js';
import { getEntity } from '../src/core/world/state.js';
import { TURNS } from '../src/world/sight.js';

const FROM = [[9410.8, 6275], [9407.5, 6272], [9408, 6270.5], [9411, 6276]]; // cells around the mat

test('with ten rods on the mat, a tap on the teacher makes the button the tie, from each side and in each view', async () => {
  const STOP = 'ten rods are on the mat';
  let session = null;
  await playEra({ grade: 0, turns: 60, onTurn: ({ session: s }) => {
    if (getEntity(s.state, 'zone:mat')?.zone.items.length !== 10) return;
    session = s;
    throw new Error(STOP);
  } }).catch((e) => assert.equal(e.message, STOP));
  assert.ok(session, STOP);
  const hero = getEntity(session.state, 'hero');
  const run = (sec) => {
    for (let i = 0; i < sec / STEP; i++) {
      if (session.screen) session.command({ type: 'next' });
      session.step();
      session.events();
    }
  };
  const bad = [];
  for (const [turn, az] of TURNS.entries()) {
    for (const [x, z] of FROM) {
      session.command({ type: 'view', az });
      Object.assign(hero.position, { x: x * 2, z: z * 2 });
      delete hero.route;
      run(1);
      session.command({ type: 'tap', target: { person: 'npc:teacher' } });
      run(8);
      const act = session.action()?.act;
      if (act !== 'tie') bad.push(`turn ${turn}, from ${x},${z}: ${act} at ${(hero.position.x / 2).toFixed(1)},${(hero.position.z / 2).toFixed(1)}`);
    }
  }
  assert.deepEqual(bad, []);
});
