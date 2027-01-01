// The robots in the works of the second half of the story of Lang Liêu (#225), at each grade: the child who follows
// the circle, the child who touches each thing from strange places, the masher, and the hand at the mat with a finger
// that touches, that puts, and that pulls.
import test from 'node:test';
import assert from 'node:assert/strict';
import { playSigns, SCENES } from '../tools/robot/signs.mjs';
import { playTouches } from '../tools/robot/touch.mjs';
import { playMasher } from '../tools/robot/masher.mjs';
import { playHand, WAYS } from '../tools/robot/hand.mjs';

const GRADES = [0, 1, 2, 3, 4, 5];
const name = (g) => `grade ${g || 'K'}`;
// The works with a choice or a number: the masher is not right there at the first try.
const CHOICE = ['lang-dream', 'lang-offer'];

for (const work of Object.keys(SCENES)) {
  test(`${work}: a child who follows the red circle ends it at each grade`, async () => {
    for (const grade of GRADES) {
      const r = await playSigns(work, grade, { minutes: 12 });
      assert.ok(r.done, `${name(grade)}: the end`);
      assert.deepEqual(r.findings, [], name(grade));
    }
  });

  test(`${work}: the masher comes to the end, and is not right at the first try where there is a choice`, async () => {
    for (const grade of GRADES) {
      const r = await playMasher(work, grade, { seed: grade + 1, minutes: 12 });
      assert.ok(r.done, `${name(grade)}: ${r.presses} presses`);
      if (CHOICE.includes(work)) assert.equal(r.try?.right, false, name(grade));
    }
  });

  test(`${work}: a finger presses, touches, puts, and pulls, and a wrong hand is no end`, async () => {
    for (const grade of GRADES) {
      const way = WAYS[grade % WAYS.length];
      for (const o of [{ way }, { way: 'pull' }, { wrong: 2 }]) {
        const r = await playHand(work, grade, { ...o, minutes: 12 });
        assert.ok(r.done, `${name(grade)} ${JSON.stringify(o)}: the end`);
        assert.equal(r.stood, 0, `${name(grade)}: the child sits all the time`);
        assert.deepEqual(r.picture, [], `${name(grade)} ${JSON.stringify(o)}: each thing lies where the state has it`);
        assert.deepEqual(r.blind, [], `${name(grade)}: a line that points has its red circle`);
      }
    }
  });
}

test('each touch on a thing of the new works answers, from each strange place', async () => {
  for (const [work, grade] of [['lang-dream', 0], ['lang-first', 1], ['lang-pound', 2], ['lang-tet', 3]]) {
    const r = await playTouches(work, grade, { minutes: 12 });
    assert.deepEqual(r.findings, [], `${work}, ${name(grade)}`);
  }
});
