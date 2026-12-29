// The law of the touch (#211, tools/robot/touch.mjs): from each strange place (the boat, the stones of the ford, the
// shallow water, the stairs, between two people), on foot and on Nghé, a touch on the thing with the red circle ends
// at that thing with its act on the big button, and a touch on a face ends with a talk with that person. Each work
// has one grade here (the whole list, K to 5: node tools/robot/touch.mjs).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { playFaces, playTouches } from '../tools/robot/touch.mjs';
import { WORKS } from '../tools/robot/signs.mjs';

const GRADE = { bridge: 1, scholar: 4, fisher: 2, planting: 5, horse: 0 };

for (const [i, work] of Object.keys(WORKS).entries()) {
  const grade = GRADE[work] ?? i % 6;
  test(`${work}, grade ${grade || 'K'}: from each strange place a touch on the marked thing ends at the thing`, async () => {
    const r = await playTouches(work, grade, { most: 1 });
    assert.deepEqual(r.findings, []);
    assert.ok(r.touches >= 8, `${r.touches} touches from ${r.places.join(', ')}`);
  });
}

for (const grade of [1, 4]) {
  test(`grade ${grade}: a touch on each face of the village ends with a talk with that person, on foot and on Nghé`, async () => {
    const r = await playFaces(grade);
    assert.deepEqual(r.findings, []);
    assert.ok(r.touches >= 20, `${r.touches} touches`);
  });
}
