// The night never comes between the child and the work (#207): the share that starts at 16:50 plays to its
// end in the light of the evening, with no sound of a mistake for a right act, and the button is never the
// bed while a work is open or while the child holds a thing.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { runHeadless } from './story-run.js';
import { STEP } from './restless.js';
import { load } from './helpers.js';
import { getEntity } from '../src/core/world/state.js';

const FIVE_TO_FIVE = 16 * 60 + 50;

for (const grade of [0, 1, 2, 3, 4, 5]) {
  test(`the share starts at 16:50 at ${grade ? `grade ${grade}` : 'K'}: no bed, no night, and no sound of a mistake`, async () => {
    const s0 = load('tests/stories/raid-soldiers.json');
    const upto = s0.steps.findIndex((x) => x.expect?.some?.((f) => f.text?.shown === 'share.start'));
    let session = null;
    const wrong = [];
    let shares = false;
    let gave = false;
    // The steps of the raid are for grade 2; the share is for the grade of the test.
    const failures = await runHeadless({ ...s0, clock: FIVE_TO_FIVE, steps: s0.steps.slice(0, upto - 1) }, { onSession: (x) => {
      session = x;
      x.listen((e) => {
        if (e.type === 'end') session.profile.grade = grade;
        if (e.type === 'sulk') wrong.push('a wrong share');
        if (e.type === 'gave') gave = true;
        if (shares && e.type === 'press' && e.nope) wrong.push(`a press says nope: ${e.why}`);
        if (e.type === 'sleep') wrong.push('the hero sleeps');
      });
    } });
    assert.deepEqual(failures.map((f) => `step ${f.step}: ${f.message}`), []);
    const S = () => session.state;
    const open = () => S().entities.some((e) => e.id === 'zone:trial-share' && !e.zone.done);
    const run = (sec, until = () => false) => {
      for (let i = 0; i < sec / STEP && !until(); i++) {
        if (session.screen) session.command({ type: session.screen === 'dialogue' || session.screen === 'say' ? 'next' : 'close' });
        session.step();
        session.events();
        const act = session.action()?.act;
        if ((open() || session.carried()) && act === 'sleep') wrong.push(`the button is the bed at ${S().clock.minutes}`);
      }
    };
    run(20, open);
    shares = true;
    run(3);
    // The child shares: a press on the button while each mat can have one more, and then a tap on a friend.
    for (let k = 0; k < 60 && open(); k++) {
      const mats = getEntity(S(), 'zone:trial-share').zone.who.length;
      const left = getEntity(S(), 'zone:loot').zone.items.length;
      const same = new Set(getEntity(S(), 'zone:trial-share').zone.who.map((w) => getEntity(S(), `zone:share-${w}`).zone.items.length)).size === 1;
      if (session.carried() || left >= mats || !same) session.command({ type: 'hands', id: session.action()?.id });
      run(2.5);
    }
    assert.ok(!open(), 'the share is done');
    for (let k = 0; k < 20 && session.carried(); k++) {
      session.command({ type: 'hands', id: session.action()?.id });
      run(3);
    }
    assert.ok(gave || !session.carried(), 'the rest of the share is given');
    assert.ok(S().clock.minutes % 1440 < 18 * 60, `still the light of the evening: ${S().clock.minutes}`);
    assert.deepEqual([...new Set(wrong)], []);
  });
}

// Ten calls of ten bring Nghé over the river, and she comes by herself when the hero walks on (#207).
test('a tap on Nghé on the other bank calls her: ten of ten, and she comes by herself too', async () => {
  let session = null;
  const failures = await runHeadless({ name: 'call', profile: { name: 'An', grade: 1, lang: 'vi', seed: 5, flags: { 'intro.seen': true } }, clock: 540, at: ['phu-dong', 46, 61], steps: [{ wait: 1 }] }, { onSession: (x) => { session = x; } });
  assert.deepEqual(failures, []);
  const c = session.map.spawn;
  const ground = ({ x, y }) => session.env.groundAt(x * 2, y * 2);
  const dry = (q) => !session.env.isBlocked(q.x, q.y) && !['water', 'shallow', 'field', 'surf', 'sea'].includes(ground(q));
  // The places where the river lies between two dry banks, from north to south and from west to east.
  const banks = [];
  for (let k = -45; k <= 45; k++) {
    for (const [dx, dy] of [[1, 0], [0, 1]]) {
      for (let a = -45; a < 45; a++) {
        const at = (n) => (dx ? { x: c.x + n, y: c.y + k } : { x: c.x + k, y: c.y + n });
        if (!dry(at(a)) || ground(at(a + 1)) !== 'water') continue;
        let b = a + 1;
        while (b < a + 16 && ground(at(b)) === 'water') b++;
        if (b - a >= 6 && b < a + 16 && dry(at(b))) banks.push([at(a), at(b)]);
      }
    }
  }
  assert.ok(banks.length >= 10, `${banks.length} places of the river`);
  const hero = getEntity(session.state, 'hero');
  const nghe = getEntity(session.state, 'friend:nghe');
  const run = (sec, until = () => false) => {
    let t = 0;
    for (; t < sec && !until(); t += STEP) {
      if (session.screen) session.command({ type: session.screen === 'dialogue' || session.screen === 'say' ? 'next' : 'close' });
      session.step();
      session.events();
    }
    return t;
  };
  const near = () => Math.hypot(nghe.position.x - hero.position.x, nghe.position.z - hero.position.z) <= 6;
  const put = ([p, q]) => {
    Object.assign(hero.position, { x: p.x * 2 + 1, z: p.y * 2 + 1 });
    Object.assign(nghe.position, { x: q.x * 2 + 1, z: q.y * 2 + 1 });
    nghe.follow.trail = [];
    session.command({ type: 'stop' });
  };
  const late = [];
  for (let i = 0; i < 10; i++) {
    const [p, q] = banks[Math.floor((i * banks.length) / 10)];
    put(i % 2 ? [p, q] : [q, p]);
    assert.ok(!near());
    session.command({ type: 'pet', id: 'friend:nghe' });
    // She swims: her way is a walk, never a jump.
    let most = 0;
    let last = { ...nghe.position };
    run(12, () => {
      most = Math.max(most, Math.hypot(nghe.position.x - last.x, nghe.position.z - last.z));
      last = { ...nghe.position };
      return near();
    });
    if (!near() || most > 2) late.push(`${i}: ${JSON.stringify([p, q])} ${most.toFixed(1)}`);
  }
  assert.deepEqual(late, []);
  // No call: the hero walks on along the bank.
  delete nghe.follow.goal;
  put(banks[Math.floor(banks.length / 2)]);
  let long = 0;
  for (let k = 0; k < 20 && !near(); k++) {
    delete nghe.follow.goal;
    session.command({ type: 'move', dx: k % 4 < 2 ? 1 : -1, dy: 0, strength: 0.6 });
    long += run(0.5, near);
  }
  session.command({ type: 'move', dx: 0, dy: 0, strength: 0 });
  assert.ok(near() && long < 9, `she comes by herself: ${long.toFixed(1)} seconds`);
});
