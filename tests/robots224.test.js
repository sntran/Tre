// The robots on the way to Lang Liêu (#224): the robot child plays the evening of the guest, the land at the three
// rivers, and the hill of the king; a child who stands up in the middle of the evening comes back to it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { playScene, scenes, report } from '../tools/robot/robot.mjs';
import { playTouches } from '../tools/robot/touch.mjs';
import { getEntity } from '../src/core/world/state.js';
import { STEP } from '../src/core/story.js';
import { runHeadless } from './story-run.js';

const all = new Map(scenes().map((s) => [s.name, s.story]));

for (const [name, kind] of [['lang-guest', 'star'], ['lang-guest', 'walker'], ['lang-dulau', 'star'], ['lang-hill', 'walker']]) {
  for (const night of [false, true]) {
    test(`the robot child in ${name}, the ${kind} child, ${night ? 'at night' : 'by day'}: no law breaks`, async () => {
      const story = all.get(name);
      const out = await playScene(story, { scene: name, kind, night, commands: 120, steps: story.steps });
      assert.deepEqual(out.stats.failed, []);
      assert.equal(out.findings.length, 0, report(out.findings));
      // The evening comes to its end, also for a child who stands up and comes back.
      if (name === 'lang-guest') assert.ok(out.session.profile.flags['lang.guest'], 'the end of the evening');
    });
  }
}

async function evening() {
  const said = [];
  let s = null;
  await runHeadless({ ...all.get('lang-guest'), steps: [] }, { onSession: (x) => { s = x; x.listen((e) => { if (e.type === 'open' && e.textKey) said.push(e.textKey); }); } });
  const run = (sec) => { for (let i = 0; i < sec / STEP; i++) { if (s.screen) s.command({ type: 'next' }); s.step(); s.events(); } };
  return { s, said, run };
}

test('a child stands up while the guest still comes, and a talk with bà brings the child back: the guest comes', async () => {
  const { s, said, run } = await evening();
  run(1);
  s.command({ type: 'hands' }); // the mat of the evening: the supper of bà
  run(1);
  assert.equal(s.workState('lang-khach')?.key, 'comes');
  // A touch on a person who has no job here is a small sign, and only the round stick stands the child up (#232).
  s.command({ type: 'tap', target: { person: 'npc:fisher' } });
  run(1);
  assert.ok(s.workState('lang-khach').sits);
  s.command({ type: 'move', id: 'hero', dx: 1, dz: 1 });
  run(1.5);
  s.command({ type: 'stop', id: 'hero' });
  run(0.5);
  assert.ok(!s.workState('lang-khach').sits);
  for (let i = 0; i < 8 && !s.workState('lang-khach').sits; i++) {
    s.command({ type: 'tap', target: { person: 'npc:grandma' } });
    run(2);
    if (!s.workState('lang-khach').sits && s.action()?.target === 'npc:grandma') s.command({ type: 'hands' });
    run(1);
  }
  assert.ok(s.workState('lang-khach').sits, 'the child sits again');
  run(12);
  assert.ok(said.includes('lang.guest.who') && said.includes('lang.guest.name'), said.join(' '));
  assert.ok(!said.includes('dlg.grandma.day.n1'), 'bà does not send the child to a job now');
});

test('chon-gao: each touch on a thing answers, and a broken grain with the help is no crash', async () => {
  for (const grade of [0, 1, 4]) {
    const r = await playTouches('chon-gao', grade);
    assert.deepEqual(r.findings, [], `grade ${grade}`);
  }
});
