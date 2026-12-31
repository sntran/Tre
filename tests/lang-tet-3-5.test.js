// The second half of the story of Lang Liêu (#225) at the other grades, from the rice to the evening of Tết: taps and the
// big button only.
import test from 'node:test';
import assert from 'node:assert/strict';
import { childAfter, playTo } from './lang-child.js';
import { load } from './helpers.js';

const vi = load('i18n/vi.json');

for (const grade of [3, 4, 5]) {
  test(`the whole second half at grade ${grade || 'K'}`, () => {
    const g = playTo(childAfter('rice', { grade }), 'end');
    assert.ok(g.said('lang.home.narrator'));
    // Each line that the child heard is there.
    assert.deepEqual(g.heard.filter((e) => e.type === 'open' && e.textKey && !vi[e.textKey]).map((e) => e.textKey), []);
  });
}
