// The whole of Era 1 in one profile, from grandma to the way home, as a test for each grade (#9, #192).
// An error of the game in any step stops the play, and the test fails.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { playEra } from './era.js';

const PATH = ['trials/meet', 'trials/five', 'trials/back', 'giong/messenger', 'giong/speak', 'horse/iron', 'horse/forge', 'horse/rice', 'defend/soldiers', 'defend/staffs', 'defend/boss', 'farewell/go', 'exam/exam', 'home/calling'];
// plays: [[grade, seed]] (K is grade 0).
export function wholeEra(plays) {
  for (const [grade, seed] of plays) {
    test(`a child of ${grade ? `grade ${grade}` : 'K'} plays Era 1 from grandma to the way home, with the stars, taps, and presses`, async () => {
      const lines = [];
      const r = await playEra({ grade, seed, log: (x) => lines.push(x) });
      assert.ok(r.ok, `stopped: ${lines.slice(-6).join('\n')}`);
      const goals = r.parts.map((p) => p.goal);
      assert.deepEqual(goals.filter((g) => PATH.includes(g)), PATH);
      const p = r.session.profile;
      assert.ok(p.titles.length >= 1, 'the title');
      // The band of the messenger, the end of the story, and the helper of the row (#198).
      assert.ok(p.hero.band && p.flags['chapter1.end'] && p.calling, 'the end of the story');
    });
  }
}
