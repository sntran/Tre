// The one new thing in the work of the chosen helper (#214, answer 139; fresh in data/world/daywork.json): a person
// who came today, or a thing that the child helped to make, on the ground beside the helper.
import test from 'node:test';
import assert from 'node:assert/strict';
import { runHeadless } from './story-run.js';
import { load } from './helpers.js';
import { STEP } from '../src/core/story.js';
import { getEntity } from '../src/core/world/state.js';
import { storyFlags } from './days.js';
import { figureOf, lookOfKey } from '../src/world/figures.js';

const defs = load('data/world/daywork.json');
const looks = load('data/figures.json').figures;
const vi = load('i18n/vi.json');

test('each new thing has a figure, and the three of a helper are different', () => {
  for (const [id, list] of Object.entries(defs.fresh)) {
    assert.equal(list.length, 3, id);
    assert.equal(new Set(list.map((x) => vi[x.line])).size, 3, id);
    for (const x of list) assert.ok(x.comes ? looks[x.look] : figureOf(lookOfKey(x.look)).parts.length >= 4, x.look);
  }
});

for (const [id, list] of Object.entries(defs.fresh)) {
  test(`three days with the helper "${id}": three new things, each on the ground in view, and a touch on each answers`, { timeout: 200000 }, async () => {
    for (let k = 0; k < list.length; k += 1) {
      let s = null;
      const npc = defs.jobs[id].npc;
      const flags = { ...storyFlags(), 'calling.chosen': true };
      const days = { day: 9, n: 5, jobs: [id], done: [], last: {}, count: { [id]: k }, gifts: { [id]: true }, ...(list[k].comes ? {} : { fresh: { [id]: { k, made: true } } }) };
      await runHeadless({ name: 'fresh', profile: { name: 'An', grade: 1, lang: 'vi', seed: 7, flags, calling: id, days }, clock: 9 * 1440 + 540, at: { scholar: ['phu-dong', 54, 27], smith: ['phu-dong', 53, 45], fisher: ['phu-dong', 46, 57], healer: ['phu-dong', 42, 28], woodcutter: ['phu-dong', 48, 8] }[id], steps: [{ press: { entity: `npc:${npc}` } }] }, { onSession: (x) => { s = x; } });
      const heard = [];
      const run = (sec) => { for (let i = 0; i < sec / STEP; i += 1) { if (['say', 'dialogue'].includes(s.screen)) s.command({ type: 'next' }); s.step(); heard.push(...s.events()); } };
      run(4);
      const e = getEntity(s.state, `fresh:${id}`);
      const by = getEntity(s.state, `npc:${npc}`);
      assert.ok(e, `${id} ${k}: the thing is there`);
      assert.equal(e.look, list[k].look);
      const d = Math.hypot(e.position.x - by.position.x, e.position.z - by.position.z);
      assert.ok(d >= 2 && d <= 9, `${id} ${k}: ${d.toFixed(1)} half blocks from the helper`);
      heard.length = 0;
      s.command({ type: 'tap', target: { thing: e.id } });
      run(8);
      assert.ok(heard.some((x) => x.type === 'open' && x.textKey === list[k].touch), `${id} ${k}: the touch answers`);
    }
  });
}
