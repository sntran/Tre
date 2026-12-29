// The child who follows the signs (#210, tools/robot/signs.mjs): it touches the thing in the red circle first, and
// then it presses the big button. It ends each work, no circle marks a thing that failed, and a circle and the
// button always say the same thing. Each work has one run here at a low, a middle, and a high grade (the
// whole list, K to 5: node tools/robot/signs.mjs).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { playSigns, WORKS } from '../tools/robot/signs.mjs';
import { groupFor, marksOf } from '../src/core/guide.js';

// The grades where the work has another shape.
const GRADES = { bridge: [0, 1, 2, 3, 4, 5], fisher: [1, 2, 4], planting: [2, 5], scholar: [1, 3, 5], smith: [0, 2, 5], healer: [1, 4], staffs: [0, 5], drum: [0, 3], loco: [0, 3, 5] };

test('the robot knows each work and each side work', () => {
  for (const w of ['bridge', 'ferry', 'pots', 'cart', 'flood', 'loco', 'ducks', 'traps', 'planting', 'drum', 'scholar', 'smith', 'fisher', 'healer', 'woodcutter', 'horse', 'staffs']) assert.ok(WORKS[w], w);
});

for (const work of Object.keys(WORKS)) {
  test(`${work}: a child who only follows the red circle and the big button ends the work`, async () => {
    for (const grade of GRADES[work] ?? [1, 4]) {
      const r = await playSigns(work, grade, { seed: 7, minutes: 9 });
      assert.deepEqual(r.findings, [], `${work}, grade ${grade}`);
      assert.ok(r.done, `${work}, grade ${grade}: ${r.touches} touches, ${r.presses} presses, ${r.seconds} s`);
    }
  });
}

test('the group of the way: the sizes make the need, with as many of the things that are there as possible', () => {
  const sum = (on, off, need) => {
    const g = groupFor(on, off, need);
    return g && [...g].map((i) => [...on, ...off][i]).reduce((a, b) => a + b, 0);
  };
  assert.equal(sum([5, 3], [2, 2, 1], 10), 10);
  assert.deepEqual([...groupFor([4, 3], [3, 6], 10)].sort(), [0, 1, 2], 'the things that are there stay');
  assert.deepEqual([...groupFor([4], [3, 3, 6], 10)].sort(), [0, 3], 'the smallest number of things more');
  assert.deepEqual([...groupFor([4, 3], [3], 10)].sort(), [0, 1, 2]);
  assert.equal(groupFor([], [4, 4], 5), null);
  assert.deepEqual(marksOf({ form: 'equal', parts: 3, length: 12 }), [4, 8]);
  assert.deepEqual(marksOf({ form: 'unlike', want: [2, 5, 3] }), [2, 7]);
});
