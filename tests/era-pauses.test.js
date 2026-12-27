// The whole of Era 1 by the child who makes mistakes, with small random waits after each tap and press
// (#203). Each seed is another way through the era: another event of the day, another hour, another thing
// in reach. No step of the story holds the child for more than 45 turns. These three ways stood still
// before: the ducks and the sleep (7 and 1), and the market (3).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { playEra } from './era.js';

const LONG = 45; // turns
for (const [grade, seed] of [[0, 7], [0, 3], [2, 1]]) {
  test(`${grade ? `grade ${grade}` : 'K'}, way ${seed}: a child with mistakes and with waits comes to the end, and no step holds the child`, async () => {
    const lines = [];
    const kinds = [];
    const r = await playEra({ grade, seed, pauses: seed, mistakes: true, turns: 700, log: (x) => {
      lines.push(x);
      const kind = /^ +\d+ (\S+) hero/.exec(x)?.[1];
      if (kind) kinds.push(kind);
    } });
    assert.ok(r.ok, `stopped: ${lines.slice(-6).join('\n')}`);
    let run = 0;
    kinds.forEach((k, i) => {
      run = k === kinds[i - 1] ? run + 1 : 1;
      assert.ok(run <= LONG, `${run} turns of ${k}, to turn ${i}`);
    });
    assert.ok(r.session.profile.flags['chapter1.end'], 'the end of the story');
  });
}
