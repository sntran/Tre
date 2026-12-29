// The law of the masher (#215): a child who only presses the big button never touches a thing and never counts. In a
// work with a number or a choice, that child is right at the first try in at most one play of six. The help brings the
// child to the end of each work.
import test from 'node:test';
import assert from 'node:assert/strict';
import { playMasher, firstTry, WORKS } from '../tools/robot/masher.mjs';

// The staffs and the knife need no touch of a thing: the hold of the button is the choice there. Lò cò and the rope
// have no event of a number.
const MOVES = ['loco', 'rope'];

for (const work of Object.keys(WORKS)) {
  test(`the masher at ${work}: right at the first try in at most one play of six, and the help ends the work`, async () => {
    const notes = [];
    let right = 0;
    for (const grade of [0, 1, 2, 3, 4, 5]) {
      const r = await playMasher(work, grade, { seed: grade + 1, minutes: 12 });
      assert.ok(r.done, `${work} at grade ${grade || 'K'} ends: ${r.presses} presses, ${r.seconds} s`);
      if (!MOVES.includes(work)) assert.ok(r.try, `${work} at grade ${grade || 'K'} has a first try`);
      if (r.try?.right) right += 1;
      notes.push(`${grade || 'K'}: ${r.try?.right ? 'right' : 'no'} ${JSON.stringify(r.try?.parts)}/${r.try?.target}`);
    }
    assert.ok(right <= 1, `${work}: right in ${right} of 6 plays (${notes.join(', ')})`);
  });
}

test('the first try of a play: a try with the help, or after a try that did not fit, is not right', () => {
  assert.equal(firstTry([{ type: 'skill', solved: true, first: true }]).right, true);
  assert.equal(firstTry([{ type: 'skill', solved: true, first: false, hint: 3 }]).right, false);
  assert.equal(firstTry([{ type: 'skill', solved: false, first: true }, { type: 'skill', solved: true, first: true }]).right, false);
  assert.equal(firstTry([{ type: 'skill', predict: true, solved: true, first: true }]), null);
});
