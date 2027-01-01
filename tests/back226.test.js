// A child who comes back after two weeks (#226): the first minute says where the story was, the works that are due
// come back in the jobs of the day, and nothing is lost.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { longAway, AWAY_DAYS } from '../src/core/daywork.js';
import { village, flagsTo } from './lang-child.js';
import { load } from './helpers.js';

const DAY = 24 * 3600 * 1000;
const [vi, en] = [load('i18n/vi.json'), load('i18n/en.json')];
const mind = { p: 0.9, n: 9, mastered: true, box: 1, due: -1 };
const jobs = load('data/world/daywork.json').jobs;
// A learner who knows each skill well; only the skills in `due` have their time now.
const learner = (due) => () => ({ entry: (id) => ({ ...mind, due: due.includes(id) ? -1 : 9 * DAY }) });

test('three days on the device are a long time (#236), and a new profile was never away', () => {
  assert.equal(AWAY_DAYS, 3);
  assert.ok(longAway(0, AWAY_DAYS * DAY));
  assert.ok(!longAway(0, AWAY_DAYS * DAY - 1));
  assert.ok(!longAway(undefined, 99 * DAY));
  assert.ok(!longAway(DAY, 0), 'the clock of the device went back');
});

test('in a story, the narrator says one time what the child was doing, and the story goes on from there', () => {
  const g = village({ gone: 14, flags: flagsTo('rice'), at: ['du-lau', 18, 30] });
  const kept = structuredClone(g.profile.flags);
  g.run(5, () => g.box);
  assert.equal(g.box?.textKey, 'back.story');
  assert.equal(g.box.params.goal.key, 'quest.lang.night');
  for (const d of [vi, en]) assert.ok(d[g.box.params.goal.key]);
  g.read();
  g.run(20);
  assert.equal(g.said('back.story'), 1);
  assert.deepEqual(g.profile.flags, kept, 'nothing is lost');
  g.start(null, {});
  g.run(10);
  assert.equal(g.said('back.story'), 1, 'a landing says nothing again');
});

test('in the days after a story, the works that are due are the jobs of today', () => {
  const g = village({ gone: 14, learner: learner([jobs.duck.skill, jobs.traps.skill]) });
  const { n } = g.profile.days;
  g.run(5, () => g.box);
  assert.equal(g.box?.textKey, 'back.days');
  g.read();
  g.run(5, () => g.box);
  assert.match(g.box?.textKey ?? '', /^day\.(morning|today)\.3$/, 'who needs the child today');
  assert.equal(g.profile.days.n, n + 1);
  assert.deepEqual([...g.profile.days.jobs].sort(), ['duck', 'loco', 'traps'], 'the two works with that skill in the village, and the traps');
});

test('a child who did a job of the day keeps the day, and a child of yesterday hears nothing', () => {
  const g = village({ gone: 14 });
  g.profile.days.done = ['fisher'];
  g.run(20, () => (g.box && g.read(), false));
  assert.equal(g.said('back.days'), 1);
  assert.deepEqual([g.profile.days.n, g.profile.days.done], [3, ['fisher']]);
  const h = village({ gone: 2 });
  h.run(20);
  assert.equal(h.said('back.days') + h.said('back.story'), 0);
});

test('the drum comes at once for a child who comes back after two real days, and else on the third morning (#236)', () => {
  const heard = (o) => { const g = village({ n: 1, ...o }); g.run(12, () => (g.box && g.read(), g.said('lang.drum') > 0)); return g.said('lang.drum'); };
  assert.deepEqual([{ gone: 0 }, { gone: 1 }, { gone: 2 }, { gone: 9 }, { gone: 0, n: 3 }].map(heard), [0, 0, 1, 1, 1]);
});
