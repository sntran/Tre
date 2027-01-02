// The stories on the parent page (#226): one line for each story that the child began.
import test from 'node:test';
import assert from 'node:assert/strict';
import { storyLines, parentStories, mathGroup, MATH_GROUPS } from '../src/core/storylines.js';
import { STORIES } from '../src/stories/index.js';
import { storyFlags } from './days.js';
import { loadGameData, load } from './helpers.js';

const data = await loadGameData();
const [vi, en] = [await load('i18n/vi.json'), await load('i18n/en.json')];
const row = (id, o = {}) => ({ id, status: 'learning', p: 0.4, answers: 0, correct: 0, grade: data.skills.skills.find((s) => s.id === id).grade, ...o });
const all = (more = {}) => data.skills.skills.map((s) => row(s.id, more[s.id]));
const lines = (flags, { more = {}, tet = null, grade = 2 } = {}) => storyLines({
  stories: STORIES, quests: data.quests.quests, state: { flags, grade, inventory: {} }, profile: { grade, ...(tet ? { tet } : {}) }, summary: all(more), activities: data.practice.activities,
});

test('a new child has one line: the first story, with the step of now', () => {
  const l = lines({ 'intro.seen': true, 'prologue.started': true });
  assert.deepEqual(l.map((x) => x.id), ['giong']);
  assert.equal(l[0].did, 'parent.story.now');
  assert.ok(vi[l[0].goalKey] && en[l[0].goalKey]);
});

test('the three stories come in their order, and an old story says what the child did', () => {
  const done = { ...storyFlags(), 'calling.chosen': true, 'lang.drum': true };
  const l = lines(done, { tet: { tet: { done: true } } });
  assert.deepEqual(l.map((x) => x.id), ['giong', 'tet', 'lang-lieu']);
  assert.deepEqual(l.map((x) => x.did), ['parent.story.giong.done', 'parent.story.tet.done', 'parent.story.now']);
  assert.equal(lines({ ...done, 'lang.end': true })[1].did, 'parent.story.lang-lieu.done');
});

test('at the end of the third story the parents read one thing for the table at home, and what the game does not tell (#249)', () => {
  const before = { ...storyFlags(), 'calling.chosen': true, 'lang.end': true, 'mai.call': true };
  const mai = (flags) => lines(flags).find((x) => x.id === 'mai-an-tiem');
  assert.deepEqual(mai(before).moreKeys, [], 'not before the end: it tells the end of the story');
  assert.deepEqual(mai({ ...before, 'mai.end': true }).moreKeys, ['parent.story.mai-an-tiem.home', 'parent.story.mai-an-tiem.note']);
});

test('strong is what the child did well, and next is what the child tried and does not hold yet', () => {
  const l = lines({ ...storyFlags(), 'calling.chosen': true, 'lang.drum': true, 'lang.end': true }, { more: {
    'math.graph.picture': { answers: 4, correct: 4, p: 0.8 }, 'math.rows.columns': { answers: 3, correct: 1, p: 0.3 }, 'math.time.hour': { answers: 1, correct: 1, p: 0.6 },
  } }).at(-1);
  assert.deepEqual(l.strong, ['math.graph.picture'], 'one right try is not enough for "strong"');
  assert.deepEqual(l.next, { skill: 'math.rows.columns', practice: 'goi-banh' });
});

test('each text of the lines is there in two languages, and each work and each group of math too', () => {
  for (const s of parentStories(STORIES)) {
    for (const k of [`parent.story.${s.id}`, `parent.story.${s.id}.done`, ...(s.parent.more ?? [])]) assert.ok(vi[k] && en[k], k);
    for (const id of s.parent.practice) {
      const a = data.practice.activities.find((x) => x.id === id);
      assert.ok(a, id);
      assert.ok(vi[`practiceLink.${id}.title`] && en[`practiceLink.${id}.title`], id);
      for (const skill of a.skills) assert.ok(vi[`skill.${skill}`] && en[`skill.${skill}`], skill);
    }
  }
  for (const g of MATH_GROUPS) assert.ok(vi[`subject.math.${g}`] && en[`subject.math.${g}`], g);
  const group = (id) => mathGroup(data.skills.skills.find((s) => s.id === id));
  assert.equal(group('math.time.hour'), 'time');
  assert.equal(group('math.perimeter'), 'shape');
  for (const s of data.skills.skills.filter((x) => x.subject === 'math')) assert.ok(MATH_GROUPS.includes(mathGroup(s)), s.id);
});
