// The days after the story (#205; data/world/daywork.json; docs/TASKS.md). Each morning has two or three
// jobs: the helper that the child chose, one other person or game of the village, and from grade 2 a
// person of Xóm Ruộng. A job is a work that the game has already; this file only chooses the jobs of a
// day and says which one is next. Pure functions, no DOM.
//
// profile.days: { day (the game day of the plan), n (the number of the plan), jobs: [ids], done: [ids],
// last: { id: n }, count: { id: the times that the child did it }, gifts: { id: true } }.
import { createRng, hashSeed } from './rng.js';
import { currentGoal } from './quests.js';

// The days come after the choice of a helper.
export const daysOpen = (flags = {}) => Boolean(flags['chapter1.end'] && flags['calling.chosen']);

// The jobs of a day. days: profile.days (or null); calling: the helper that the child chose; p(id): P(L)
// of the skill of a job (0 to 1), or null with no evidence: the job that the child knows least comes
// first, and the seed chooses between equal ones. off: the jobs that cannot come today.
export function planDay(defs, { seed, day, grade, calling, days = null, p = () => null, off = [] }) {
  const n = (days?.n ?? 0) + 1;
  const rng = createRng(hashSeed(`${seed}:daywork:${n}`));
  const last = days?.last ?? {};
  const pick = (where) => {
    const all = Object.keys(defs.jobs).filter((id) => defs.jobs[id].where === where && id !== calling && !off.includes(id));
    const rested = all.filter((id) => last[id] === undefined || n - last[id] > defs.rest[where]);
    const list = rng.shuffle(rested.length ? rested : all).map((id) => ({ id, p: p(id) ?? 0.5 }));
    return list.sort((a, b) => a.p - b.p)[0].id;
  };
  const jobs = [];
  if (defs.jobs[calling]) jobs.push(calling);
  jobs.push(pick('village'));
  if (Number(grade ?? 0) >= defs.hamletGrade) jobs.push(pick('hamlet'));
  return { day, n, jobs, done: [], last: { ...last, ...Object.fromEntries(jobs.map((id) => [id, n])) }, count: { ...days?.count }, gifts: { ...days?.gifts } };
}

export const openJobs = (days) => (days?.jobs ?? []).filter((id) => !days.done.includes(id));

// A job is done. Returns the new state, or null when it is not an open job of today.
export function doneJob(days, id) {
  if (!openJobs(days).includes(id)) return null;
  return { ...days, done: [...days.done, id], count: { ...days.count, [id]: (days.count[id] ?? 0) + 1 } };
}

// The goal of a day, in the form of a goal of a quest (src/core/quests.js), so that the goal bar, the
// stars, and the rest at night are the same as in the story: the open jobs, then the way home to bà.
export function dayGoal(defs, state) {
  const { days, flags } = state;
  if (!defs || !days || !daysOpen(flags)) return null;
  const open = openJobs(days);
  const targets = open.map((id) => {
    const j = defs.jobs[id];
    return j.npc ? { npc: j.npc } : { entity: j.entity, who: j.who };
  });
  const step = open.length
    ? { id: open[0], goalKey: defs.jobs[open[0]].goal, pip: 'person', targets }
    : { id: 'home', goalKey: 'day.go.home', pip: 'person', targets: [{ npc: 'grandma' }] };
  return { quest: { id: 'day', titleKey: 'day.title' }, id: 'day', open: true, done: false, step, index: days.done.length, progress: { have: days.done.length, need: days.jobs.length } };
}

// The goal now: the story, and after it the day.
export const goalOfNow = (data, state) => currentGoal(data.quests.quests, state) ?? dayGoal(data.daywork, state);
