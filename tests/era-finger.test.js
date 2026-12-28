// The whole of Era 1 and two or five days after it by the child who makes mistakes, with each tap through the
// camera of the phone (#209, tools/robot/finger.mjs): the finger chooses what it touches. In a browser, a
// child put the chicken into the boat and out of it again and again, and a play with exact taps never
// showed it. No step holds the child for more than 45 turns.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { playEra } from './era.js';

const LONG = 45; // turns
for (const [grade, days] of [[1, 2], [3, 2], [4, 5], [5, 5]]) {
  test(`grade ${grade}: a child with mistakes, whose taps go through the camera, comes to the end of day ${days} after the story`, async () => {
    const lines = [];
    const kinds = [];
    const r = await playEra({ grade, mistakes: true, finger: true, days, turns: 1100, log: (x) => {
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
  });
}
