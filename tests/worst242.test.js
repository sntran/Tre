// The worst places of a whole play (#242): a touch on a person while the sun goes down had no answer, and the second fight
// with the soldiers began with the same words as the first one.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { runHeadless } from './story-run.js';
import { getEntity } from '../src/core/world/state.js';
import { childAfter } from './lang-child.js';

test('while the sun goes down, a person whom the child touches hops: no touch is without an answer', () => {
  const g = childAfter('round');
  const who = 'npc:lang-lieu';
  const e = getEntity(g.s.state, who);
  // The child asks for the monkeys, and the sky goes to the evening in a moment.
  let waits = false;
  g.s.listen((ev) => { if (ev.type === 'sound' && ev.sound === 'tap') waits = true; });
  let hops = 0;
  for (let i = 0; i < 400 && !g.s.raiding(); i++) {
    if (g.box) g.read();
    const before = getEntity(g.s.state, 'hero').route;
    waits = false;
    delete e.cheer;
    g.s.command({ type: 'tap', target: { person: who } });
    if (waits && e.cheer && !g.box) { hops += 1; assert.deepEqual(getEntity(g.s.state, 'hero').route, before, 'and the child stays'); }
    g.run(0.2);
  }
  assert.ok(g.s.raiding(), 'the monkeys come');
  assert.ok(hops > 2, `he answered ${hops} touches in that moment`);
});

test('the soldiers have their first line one time: at the second fight the child knows them', async () => {
  const flags = { 'intro.seen': true, 'giong.grown': true, 'raid.tool.sling': true, 'raid.tool.gate': true, 'raid.tool.traps': true, 'raid.used.sling': 2 };
  for (const [won, says] of [[{}, true], [{ 'soldier1.won': true }, false]]) {
    const id = won['soldier1.won'] ? 'soldier2' : 'soldier1';
    let session = null;
    const keys = [];
    const steps = [{ press: { entity: `encounter:${id}` } }, { wait: 6 }, { read: true }, { wait: 2 }];
    await runHeadless({ name: id, profile: { name: 'Su', grade: 1, lang: 'vi', seed: 5, flags: { ...flags, ...won }, items: { rice: 5 } }, clock: 420, at: ['trau-son', 89, 30], steps }, { onSession: (s) => { session = s; s.listen((ev) => { if (ev.type === 'open' && ev.textKey) keys.push(ev.textKey); }); } });
    assert.ok(session.raiding(), `${id} begins`);
    assert.equal(keys.includes('raid.soldier.intro'), says, `${id}: ${keys.join(', ')}`);
  }
});
