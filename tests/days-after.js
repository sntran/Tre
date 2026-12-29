// Five days after the story at one grade (#205): each day has marks, each mark leads to a work or a game
// that can be finished, and no two days are the same. The test files era-days-*.test.js use it.
import assert from 'node:assert/strict';
import { playDays } from './days.js';
import { pressCounter, boring } from './presses.js';

const DAYS = 5;
export async function fiveDays(grade, seed = 7) {
  const lines = [];
  const plans = [];
  const said = new Set();
  const dinners = [];
  const presses = pressCounter();
  const out = await playDays({
    // The same job on another day is another job.
    onSend: presses.send, onPart: (p) => presses.part({ ...p, goal: `${p.goal}@${plans.length}` }),
    grade, seed, days: DAYS,
    log: (x) => lines.push(x),
    hear: (e) => { if (['open', 'legendLine'].includes(e.type) && e.textKey) said.add(e.textKey); if (e.type === 'legendLine' && e.id === 'dinner') dinners.push(e.textKey); },
    onDay: ({ days }) => plans.push(days),
  });
  const tail = () => lines.slice(-40).join('\n');
  assert.ok(out.ok, `grade ${grade}: the child comes to the end of the days\n${tail()}`);
  assert.deepEqual(boring(presses.works), [], `grade ${grade}: no work has the same press again and again (#206)`);
  const jobs = plans.slice(0, DAYS).map((d) => d.jobs);
  assert.equal(jobs.length, DAYS, `grade ${grade}: ${jobs.join(' | ')}`);
  assert.equal(new Set(jobs.map(String)).size, DAYS, `grade ${grade}: no two days are the same: ${jobs.join(' | ')}`);
  for (const j of jobs) assert.equal(j.length, grade >= 2 ? 3 : 2, `grade ${grade}: ${j}`);
  // Each job of each day is done: the count of the last plan holds all the days before it.
  const { count, gifts } = plans.at(-1);
  const want = {};
  for (const id of plans.slice(0, -1).flatMap((d) => d.jobs)) want[id] = (want[id] ?? 0) + 1;
  for (const [id, n] of Object.entries(want)) assert.ok(count[id] >= n, `grade ${grade}: ${id} ${count[id]} of ${n}`);
  assert.ok(gifts[jobs[0][0]], `grade ${grade}: the helper gave a thing`);
  assert.ok([...said].some((k) => k.startsWith('day.morning.')) && said.has('day.supper.1'), `grade ${grade}: the day starts and ends with bà`);
  // Each day ends at the mat of bà (#213): the call, the food, and the good night, in this order.
  assert.ok(dinners.filter((k) => k.startsWith('day.meal.')).length >= DAYS - 1, `grade ${grade}: a dinner each evening: ${dinners.join(' ')}`);
  dinners.forEach((k, i) => assert.match(k, [/^day\.supper\.1$/, /^day\.meal\./, /^day\.supper\.2$/][i % 3], `grade ${grade}: ${dinners.join(' ')}`));
}
