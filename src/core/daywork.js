// The days after the story (#205; data/world/daywork.json; docs/TASKS.md). Each morning has two or three
// jobs: the helper that the child chose (every second day, #214) and one other person or game of the village, or
// two of them, and from grade 2 a person of Xóm Ruộng. No job of the day before comes again. A job is a work that the game has already; this file only chooses the jobs of a
// day and says which one is next. Pure functions, no DOM.
//
// profile.days: { day (the game day of the plan), n (the number of the plan), jobs: [ids], done: [ids],
// last: { id: n }, count: { id: the times that the child did it }, gifts: { id: true },
// promise: { id, evenings }: the job that the goal bar still names, and the evenings that it was open }.
import { createRng, hashSeed } from './rng.js';
import { currentGoal } from './quests.js';
import { daysOpen } from '../stories/index.js';

// The days come after the first story, with the choice of a helper.
export { daysOpen };

// The jobs of a day. days: profile.days (or null); calling: the helper that the child chose; p(id): P(L)
// of the skill of a job (0 to 1), or null with no evidence: the job that the child knows least comes
// first, and the seed chooses between equal ones. due(id): the child knew the skill of the job, and the time to do it
// again has come (#226): such a job comes before the others. off: the jobs that cannot come today. The goal bar names the
// first open job in the evening: when the child did not do it, it is the first job of the next morning too (#235), for
// PROMISE_EVENINGS evenings; then it gives way to another job (#237). back: the child comes back after some days: the works that
// are due are first, and then the promise. late: after PROMISE_DAYS days there is no promise any more.
export function planDay(defs, { seed, day, grade, calling, days = null, p = () => null, due = () => false, off = [], back = false, late = false }) {
  const n = (days?.n ?? 0) + 1;
  const rng = createRng(hashSeed(`${seed}:daywork:${n}`));
  const last = days?.last ?? {};
  const jobs = [];
  const before = days?.jobs ?? [];
  const pick = (where) => {
    const free = Object.keys(defs.jobs).filter((id) => defs.jobs[id].where === where && id !== calling && !off.includes(id) && !jobs.includes(id));
    const all = free.some((id) => !before.includes(id)) ? free.filter((id) => !before.includes(id)) : free;
    const rested = all.filter((id) => last[id] === undefined || n - last[id] > defs.rest[where] || due(id));
    const list = rng.shuffle(rested.length ? rested : all).map((id) => ({ id, due: Number(Boolean(due(id))), p: p(id) ?? 0.5 }));
    return list.sort((a, b) => b.due - a.due || a.p - b.p)[0].id;
  };
  const open = openJobs(days)[0];
  const evenings = !open ? 0 : days.promise?.id === open ? days.promise.evenings + 1 : 1;
  const tired = evenings >= PROMISE_EVENINGS;
  if (tired) off = [...off, open];
  const promised = defs.jobs[open]?.where === 'village' && !off.includes(open) && !late ? open : null;
  if (promised && !back) jobs.push(promised);
  // The chosen helper: each second day (#213: a girl of grade 1 saw the smith two days one after the other).
  if (!jobs.length) jobs.push(defs.jobs[calling] && !before.includes(calling) ? calling : pick('village'));
  jobs.push(promised && !jobs.includes(promised) ? promised : pick('village'));
  if (Number(grade ?? 0) >= defs.hamletGrade) jobs.push(pick('hamlet'));
  return { day, n, jobs, done: [], last: { ...last, ...Object.fromEntries(jobs.map((id) => [id, n])) }, count: { ...days?.count }, gifts: { ...days?.gifts }, ...(promised ? { promise: { id: promised, evenings } } : {}) };
}

const PROMISE_EVENINGS = 3;
export const PROMISE_DAYS = 7;

// A child who comes back after three days or more hears where the story was (#226, #236). last, now: milliseconds.
export const AWAY_DAYS = 3;
export const longAway = (last, now, days = AWAY_DAYS) => Number.isFinite(last) && now - last >= days * 24 * 60 * 60 * 1000;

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
  // The jobs are in the village: a child who is in another land has none (#224).
  if (!defs || !days || !daysOpen(flags) || state.away) return null;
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
// A quest with `beside` waits for the child as long as the child wants (the boat of Lang Liêu, #224): the jobs
// of the day keep their stars beside its star.
export function goalOfNow(data, state) {
  const story = currentGoal(data.quests.quests, state);
  const day = story && !story.quest.beside ? null : dayGoal(data.daywork, state);
  if (!story || !day) return story ?? day;
  const own = story.step.targets ?? (story.step.target ? [{ npc: story.step.target }] : []);
  return { ...story, step: { ...story.step, target: undefined, targets: [...own, ...day.step.targets] } };
}

// The evening at the mat of bà (#213): the food is what the child brought home today. done: the jobs of the
// day; fish: a fish from the trap of the yard. Rice is always there; bà names one thing, the first of the day.
export function mealOf(done, defs, { fish = false } = {}) {
  const food = {};
  let gift = null;
  let line = null;
  for (const id of [...done, ...(fish ? ['trapFish'] : [])]) {
    const m = defs.meals?.[id];
    if (!m) continue;
    if (m.food) food[m.food] = true;
    if (m.gift) gift ??= m.gift;
    line ??= m.line;
  }
  return { food, gift, line: line ?? 'day.meal.rice' };
}
