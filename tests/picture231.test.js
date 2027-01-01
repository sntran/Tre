// A thing lies where the child let it go (#231): the picture and the state are the same after each act.
import test from 'node:test';
import assert from 'node:assert/strict';
import { playHand, WAYS } from '../tools/robot/hand.mjs';
import { pictureEye } from '../tools/robot/picture.mjs';

test('the rice of the youngest: each grain that the work counts lies in its row, by touch, by pull, and by button', async () => {
  for (const way of WAYS) {
    const eye = pictureEye(['chon-gao']);
    const r = await playHand('chon-gao', 0, { way, eye });
    assert.ok(r.done, way);
    assert.ok(eye.looks > 100, way);
    assert.deepEqual(eye.wrong, [], way);
  }
});
