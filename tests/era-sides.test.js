// The plays of the days after the story never went to the bridge, so no test found its false circle (#210).
// This child goes to each side work by itself, touches each red circle, and presses the big button.
import test from 'node:test';
import assert from 'node:assert/strict';
import { playDays } from './days.js';

const SIDES = ['bridge', 'loco', 'ferry', 'cart'];
for (const grade of [1, 2]) {
  test(`grade ${grade}: on the first day after the story, the child mends the bridge, plays lò cò, crosses with the ferry, and helps at the cart`, async () => {
    const lines = [];
    const out = await playDays({ grade, days: 1, sides: SIDES, log: (x) => lines.push(x) });
    assert.ok(out.ok, `the day ends\n${lines.slice(-30).join('\n')}`);
    assert.deepEqual([...out.sides].sort(), [...SIDES].sort(), lines.filter((x) => /side/.test(x)).join('\n'));
  });
}
