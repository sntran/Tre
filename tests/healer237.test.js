// The basket of bà lang (issue 237, fault 12): the child gives it with one kind of leaf missing. The leaves stay in it, and
// she points at the empty part. "NOOO it made a bad sound! My leaves are out of the basket! I did two and two! Why?"
import test from 'node:test';
import assert from 'node:assert/strict';
import { runHeadless } from './story-run.js';
import { STEP } from '../src/core/story.js';
import { load } from './helpers.js';
import { getEntity } from '../src/core/world/state.js';

for (const grade of [0, 2, 4]) test(`grade ${grade}: with one kind missing each leaf stays in the basket, and she says which one`, async () => {
  const story = load('tests/stories/trial-healer.json');
  let s;
  await runHeadless({ ...story, steps: [], profile: { ...story.profile, grade } }, { onSession: (x) => { s = x; } });
  const heard = [];
  const run = (sec) => { for (let i = 0; i < sec / STEP; i++) { s.step(); heard.push(...s.events()); } };
  s.command({ type: 'tap', target: { person: 'npc:healer' } });
  run(4);
  for (let i = 0; i < 20 && (s.screen || !getEntity(s.state, 'zone:basket')); i++) { s.command(s.screen ? { type: 'next' } : { type: 'hands', id: s.action()?.id }); run(1); }
  const basket = () => getEntity(s.state, 'zone:basket').zone;
  const count = (k) => basket().items.filter((id) => getEntity(s.state, id).item.kind === `herb-${k}`).length;
  for (const kind of ['ngai', 'tiato']) {
    const had = count(kind);
    for (let i = 0; i < 20 && count(kind) === had; i++) {
      const it = s.state.entities.find((e) => e.item?.kind === `herb-${kind}` && e.item.zone?.startsWith('bed-'));
      if (it && i % 5 === 0) s.command({ type: 'tap', target: { thing: it.id } });
      run(1);
      if (s.action()?.act !== 'talk') s.command({ type: 'hands', id: s.action()?.id });
    }
    assert.ok(count(kind) > had, kind);
  }
  run(4);
  const have = [...basket().items];
  heard.length = 0;
  for (let i = 0; i < 12 && !heard.some((e) => e.textKey === 'healer.empty'); i++) {
    if (i % 4 === 0) s.command({ type: 'tap', target: { person: 'npc:healer' } });
    run(1.5);
    if (s.action()?.act === 'give') s.command({ type: 'hands', id: s.action().id });
    run(0.5);
  }
  const line = heard.find((e) => e.textKey === 'healer.empty');
  assert.ok(line, heard.filter((e) => e.textKey).map((e) => e.textKey).join());
  assert.equal(line.params.herb.key, 'herb.name.rauma');
  run(4);
  assert.deepEqual(basket().items, have, 'each leaf is in the basket');
  for (const id of have) { const p = getEntity(s.state, id).position; const r = basket().rect; assert.ok(p.x >= r.x0 - 0.5 && p.x <= r.x1 + 0.5 && p.z >= r.z0 - 1.2 && p.z <= r.z1 + 0.3, `${id} lies in the basket`); }
  assert.notEqual(getEntity(s.state, 'script:trial-healer')?.script.move, 'count', 'no count comes');
  assert.equal(getEntity(s.state, 'zone:trial-healer').zone.lay ?? null, null, 'nothing is laid out');
});
