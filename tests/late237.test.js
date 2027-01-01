// A judgment is never late (#237). A child of grade 3 put the iron in the water again and again. The bubble was right each
// time, and the voice still spoke of the iron before: "Vừa đẹp!" for a bent bar. So a judgment or a count belongs to the
// act just before it. A new act drops each one that still waits, and a judgment that cannot start soon stays silent.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bubbleLine, createVoiceQueue } from '../src/core/bubblevoice.js';
import { runHeadless } from './story-run.js';
import { mouthOf } from './voice-run.js';
import { load } from './helpers.js';

const line = (act, textKey, more = {}) => bubbleLine({ screen: 'callout', id: 'npc:smith', textKey, params: {}, act, ...more });
const judge = (act, textKey, params = {}) => line(act, textKey, { params, happened: true });

test('a new judgment ends the judgment of the act before, and a new act drops each judgment that still waits', () => {
  const q = createVoiceQueue();
  assert.equal(q.offer(judge(1, 'smith.good'), false, 0), 'now');
  const good = q.next(false, 0);
  assert.equal(q.offer(judge(2, 'smith.color.orange'), true, 1, good), 'cut', 'the voice speaks of the iron that is in the water now');
  const bent = q.next(false, 1);
  assert.equal(bent.key, 'smith.color.orange');
  // Two lines of one act stay in their order, and the second one waits for the first.
  assert.equal(q.offer(judge(2, 'horse.again'), true, 1, bent), 'wait');
  assert.equal(q.next(false, 4).key, 'horse.again');
  assert.equal(q.offer(judge(2, 'smith.fair.rest'), true, 5, bent), 'wait');
  q.deed(3);
  assert.equal(q.next(false, 6), null, 'the third act dropped it');
});

test('a judgment that cannot start in half a second stays silent; the last number is always heard', () => {
  const goal = line(1, 'teacher.need.two');
  for (const [wait, said] of [[0.4, true], [0.8, false]]) {
    const q = createVoiceQueue();
    q.offer(goal, false, 0);
    const now = q.next(false, 0);
    assert.equal(q.offer(judge(2, 'smith.good'), true, 1, now), 'wait', 'a goal is said to its end');
    assert.equal(Boolean(q.next(false, 1 + wait)), said);
  }
  const q = createVoiceQueue();
  q.offer(goal, false, 0);
  const now = q.next(false, 0);
  for (const n of [2, 3, 4]) {
    q.deed(n);
    q.offer(judge(n, 'fisher.load', { n: { key: `num.${n}` } }), true, n / 4, now);
  }
  assert.equal(q.next(false, 5).params.n.key, 'num.4', 'four poles lie on the boat');
  assert.equal(q.next(false, 6), null);
});

// A slow voice is the same as fast hands. Each judgment that the voice starts is the one of the last act.
const WORKS = ['trial-smith', 'trial-smith-taps', 'smith-grade5', 'forge-horse', 'trial-fisher', 'trial-woodcutter', 'woodcutter-three', 'trial-teacher-button', 'trial-healer', 'healer-grade4', 'trial-scholar', 'mentor-share', 'raid-first-sling', 'raid-soldiers-traps', 'raid-boss'];
for (const id of WORKS) {
  test(`fast hands: each judgment of the voice is the one of the last act (${id})`, async () => {
    const mouths = [];
    await runHeadless(load(`tests/stories/${id}.json`), { onSession: (s) => mouths.push(mouthOf(s)) });
    const heard = mouths.flatMap((m) => m.heard);
    assert.ok(heard.length > 0, 'the voice says something');
    const said = heard.filter((x) => x.judges);
    const late = said.filter((x) => x.act !== x.last);
    assert.deepEqual(late.map((x) => `${x.key} of act ${x.act} at act ${x.last}, ${x.wait.toFixed(1)} s late`), []);
  });
}

// The monkeys at the yard of Lang Liêu: a child who throws again and again, with a wrong count too.
test('fast hands: each judgment of the voice is the one of the last act (the monkeys)', async () => {
  let session = null;
  let mouth = null;
  await runHeadless(load('tests/stories/lang-monkeys.json'), { onSession: (s) => { session = s; mouth = mouthOf(s); } });
  const run = (seconds) => { for (let i = 0; i < seconds * 30; i++) { session.step(); session.events(); } };
  for (let i = 0; i < 40; i++) {
    for (let k = 0; k < 20 && session.screen; k++) { session.command({ type: 'next' }); run(0.1); }
    for (let n = 0; n <= i % 4; n++) { session.command({ type: 'hands' }); run(0.3); }
    run(2.2);
  }
  const said = mouth.heard.filter((x) => x.judges);
  assert.ok(said.some((x) => /^raid\.(hit|miss|monkeys\.(hit|short|long))/.test(x.key)), 'the voice says what a throw did');
  assert.deepEqual(said.filter((x) => x.act !== x.last).map((x) => `${x.key} of act ${x.act} at act ${x.last}, ${x.wait.toFixed(1)} s late`), []);
});
