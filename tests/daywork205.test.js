// The days after the story (#205): the plan of a day, its goal, and the practice with the teacher.
import test from 'node:test';
import assert from 'node:assert/strict';
import { load, skillsData, learningConfig } from './helpers.js';
import { planDay, openJobs, doneJob, dayGoal, daysOpen, goalOfNow } from '../src/core/daywork.js';
import { eraExam, practiceChoices } from '../src/core/exam.js';
import { createSkillGraph } from '../src/core/skills.js';
import { helpPictureOf, generate } from '../src/core/generators.js';
import { createRng } from '../src/core/rng.js';
import { taskOf } from '../src/core/world/trials.js';
import { storyFlags } from './days.js';
import { figureOf, lookOfKey } from '../src/world/figures.js';

const defs = load('data/world/daywork.json');
const vi = load('i18n/vi.json');
const en = load('i18n/en.json');
const CALLINGS = ['scholar', 'smith', 'fisher', 'healer', 'woodcutter'];
const open = { 'chapter1.end': true, 'calling.chosen': true };

// The plans of ten days, each job done.
function tenDays({ grade, calling, seed }) {
  const out = [];
  let days = null;
  for (let day = 1; day <= 10; day += 1) {
    days = planDay(defs, { seed, day, grade, calling, days });
    out.push(days.jobs);
    for (const id of days.jobs) days = doneJob(days, id);
  }
  return out;
}

test('each second day has the chosen helper first, each day has another person of the village, from grade 2 a person of Xóm Ruộng, and no job of the day before comes again (#213, #214)', () => {
  for (const calling of CALLINGS) for (const grade of [0, 1, 2, 3, 4, 5]) for (const seed of [1, 7, 23]) {
    const plans = tenDays({ grade, calling, seed });
    for (const [i, jobs] of plans.entries()) {
      assert.equal(jobs[0] === calling, i % 2 === 0, `day ${i + 1}: ${jobs}`);
      if (i) assert.deepEqual(jobs.filter((id) => plans[i - 1].includes(id)), [], `day ${i + 1}: ${plans[i - 1]} | ${jobs}`);
      assert.deepEqual(jobs.map((id) => defs.jobs[id].where), grade >= 2 ? ['village', 'village', 'hamlet'] : ['village', 'village']);
      assert.equal(new Set(jobs).size, jobs.length);
    }
    for (let i = 0; i + 5 <= plans.length; i += 1) {
      assert.equal(new Set(plans.slice(i, i + 5).map(String)).size, 5, `${calling} ${grade}: five days one after the other are different: ${plans.slice(i, i + 5).join(' | ')}`);
    }
  }
});

test('the job that the child knows least comes first, and a job that cannot come today does not come', () => {
  const p = (id) => (id === 'cart' ? 0.1 : 0.9);
  assert.equal(planDay(defs, { seed: 3, day: 1, grade: 1, calling: 'fisher', p }).jobs[1], 'cart');
  assert.notEqual(planDay(defs, { seed: 3, day: 1, grade: 1, calling: 'fisher', p, off: ['cart'] }).jobs[1], 'cart');
});

test('a job whose skill is due comes before the job that the child knows least, and still not two days one after the other (#226)', () => {
  const p = (id) => (id === 'cart' ? 0.1 : 0.9);
  const due = (id) => id === 'duck' || id === 'traps';
  const days = planDay(defs, { seed: 3, day: 1, grade: 3, calling: 'fisher', p, due });
  assert.deepEqual(days.jobs, ['fisher', 'duck', 'traps']);
  assert.ok(!planDay(defs, { seed: 3, day: 2, grade: 3, calling: 'fisher', p, due, days }).jobs.some(due));
  assert.deepEqual(planDay(defs, { seed: 3, day: 3, grade: 3, calling: 'fisher', p, due, days: { ...days, jobs: ['cart', 'loco', 'drum'] } }).jobs.filter(due), ['duck', 'traps'], 'the rest of some days does not stop it');
});

test('the goal of a day names a person or a place, points at each open job, and ends with the way home to bà', () => {
  let days = planDay(defs, { seed: 7, day: 1, grade: 3, calling: 'fisher' });
  const goal = () => dayGoal(defs, { days, flags: open });
  assert.equal(vi[goal().step.goalKey], 'Giúp chú đánh cá ở bờ sông.');
  assert.equal(goal().step.targets.length, 3);
  assert.deepEqual(goal().step.targets[0], { npc: 'fisher' });
  assert.equal(doneJob(days, 'smith'), null, 'a job that is not of today');
  for (const id of days.jobs) {
    assert.equal(goal().step.id, openJobs(days)[0]);
    days = doneJob(days, id);
    assert.equal(doneJob(days, id), null, 'one time each day');
  }
  assert.deepEqual([goal().step.id, goal().step.targets], ['home', [{ npc: 'grandma' }]]);
});

test('no day comes before the choice of a helper, and after it the goal is never the practice with the teacher', () => {
  assert.equal(daysOpen({ 'chapter1.end': true }), false);
  const data = { quests: load('data/quests.json'), daywork: defs };
  const flags = { ...storyFlags(), ...open };
  for (const grade of [0, 2, 5]) {
    const days = planDay(defs, { seed: 1, day: 1, grade, calling: 'scholar' });
    const goal = goalOfNow(data, { flags, grade, inventory: {}, calling: 'scholar', days });
    assert.equal(goal.id, 'day');
    assert.doesNotMatch(vi[goal.step.goalKey], /luyện tập/i);
  }
});

test('each job has its goal and its words in both languages, and each gift has a look', () => {
  for (const texts of [vi, en]) {
    for (const [id, j] of Object.entries(defs.jobs)) {
      assert.ok(texts[j.goal], j.goal);
      if (j.where === 'village') assert.ok(texts[`day.who.${id}`], id);
      if (j.kind === 'trial') for (const x of ['more', 'done', 'gift', 'fresh.0', 'fresh.1', 'fresh.2', 'fresh.0.it', 'fresh.1.it', 'fresh.2.it']) assert.ok(texts[`day.${id}.${x}`], `${id} ${x}`);
    }
  }
  assert.deepEqual(Object.keys(defs.gifts).sort(), [...CALLINGS].sort());
  for (const g of Object.values(defs.gifts)) if (g.look) assert.ok(figureOf(lookOfKey(g.look)).parts.length > 2, g.look);
});

test('each trial has other numbers for its next days: a list, or numbers from a range', () => {
  const ranges = (l) => Object.entries(l).filter(([k, v]) => k !== 'again' && Array.isArray(v) && v.length > 1);
  for (const id of CALLINGS) {
    const def = load('data/trials.json').trials.find((x) => x.id === id);
    def.levels.forEach((level, i) => {
      const list = level.again ?? [];
      assert.ok(list.length >= 2 || ranges(level).length, `${id}, level ${i}`);
      const tasks = [null, ...list].map((vary) => JSON.stringify({ ...taskOf(def, i, vary), again: 0, more: 0 }));
      if (list.length) assert.ok(new Set(tasks).size > 1, `${id}, level ${i}: the days are different`);
      if (list.length) assert.notEqual(tasks[1], tasks[0], `${id}, level ${i}: the first day is not the trial again`);
    });
  }
});

test('the practice has the questions of the last test of the grade, each with a picture, and four big pictures up to grade 2', () => {
  const graph = createSkillGraph(skillsData);
  for (const grade of [0, 1, 2, 3, 4, 5]) {
    const { ladder, params } = eraExam(graph, learningConfig.exam.era1, grade, learningConfig.rating);
    const ids = practiceChoices(ladder, grade, (id) => (id === ladder[0].skill ? 0.9 : 0.2));
    assert.equal(ids.length, Math.min(grade <= 2 ? 4 : 6, ladder.length));
    if (ladder.length > ids.length) assert.ok(!ids.includes(ladder[0].skill), 'the things that the child knows come last');
    for (const id of ids) {
      assert.ok(vi[`practice.do.${id}`] && en[`practice.do.${id}`], id);
      for (let seed = 1; seed <= 20; seed += 1) {
        const p = generate(params[id] ? { ...graph.get(id), exam: params[id] } : graph.get(id), 1, createRng(seed), { exam: true });
        const picture = helpPictureOf(p);
        if (grade > 2 || id === 'math.shapes') continue; // a shape is the picture of its own question
        assert.ok(picture, `grade ${grade} ${id}: ${JSON.stringify(p.expr)} has a picture`);
        if (p.expr.op === 'add') assert.deepEqual(picture.groups, [p.expr.a, p.expr.b].filter(Boolean), 'the dots of the same sum');
      }
    }
  }
});
