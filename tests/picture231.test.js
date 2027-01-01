// A thing lies where the child let it go (#231): the picture and the state are the same after each act.
import test from 'node:test';
import assert from 'node:assert/strict';
import { playHand, WAYS } from '../tools/robot/hand.mjs';

test('the rice of the youngest: each grain that the work counts lies in its row, by touch, by pull, and by button', async () => {
  for (const way of WAYS) {
    const r = await playHand('chon-gao', 0, { way });
    assert.ok(r.done, way);
    assert.ok(r.looks > 100, way);
    assert.deepEqual(r.picture, [], way);
  }
});
