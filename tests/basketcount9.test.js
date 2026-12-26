// The counts of bà lang when the child presses again and again (#9). Each press puts a bunch, and she says
// the count of its kind; the fourth line in a row is the count of the whole basket.
import test from 'node:test';
import assert from 'node:assert/strict';
import { runHeadless } from './story-run.js';
import { STEP } from './restless.js';
import { load } from './helpers.js';
import { getEntity } from '../src/core/world/state.js';

test('after three counts in a row, she says what is in the basket, with the right number of each kind', async () => {
  const story = load('tests/stories/trial-healer.json');
  let session = null;
  const said = [];
  const first = story.steps.findIndex((s) => s.read === true) + 1;
  await runHeadless({ ...story, profile: { ...story.profile, grade: 2 }, steps: story.steps.slice(0, first) }, { onSession: (x) => {
    session = x;
    x.listen((e) => { if (e.type === 'open' && /^healer\.(count|bed)\./.test(e.textKey ?? '')) said.push(e); });
  } });
  const run = (sec) => {
    for (let i = 0; i < sec / STEP; i++) {
      if (session.screen) session.command({ type: session.screen === 'dialogue' || session.screen === 'say' ? 'next' : 'close' });
      session.step();
      session.events();
    }
  };
  run(45);
  const items = () => getEntity(session.state, 'zone:basket').zone.items.map((id) => getEntity(session.state, id).item.kind.slice(5));
  const herb = session.state.entities.find((e) => /^bed-/.test(e.item?.zone ?? '')).id;
  session.command({ type: 'tap', target: { thing: herb } });
  run(4);
  said.length = 0;
  for (let n = 0; n < 12 && !said.some((e) => e.textKey === 'healer.count.all'); n++) {
    session.command({ type: 'hands', id: session.action()?.id });
    run(1.5);
  }
  assert.ok(items().length >= 4, `${items().length} bunches in the basket`);
  const all = said.findIndex((e) => e.textKey === 'healer.count.all');
  assert.equal(all, 3, said.map((e) => e.textKey).join(', '));
  assert.ok(said.slice(0, 3).every((e) => /^healer\.count\.kind/.test(e.textKey)));
  const list = said[all].params.list.map((x) => [x.params.herb.key.split('.').pop(), Number(x.params.n.key.slice(4))]);
  for (const [kind, n] of list) assert.equal(n, items().filter((k) => k === kind).length, kind);
  assert.deepEqual(list.map(([kind]) => kind).sort(), [...new Set(items())].sort());
});
