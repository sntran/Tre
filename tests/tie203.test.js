// Ten rods lie on the mat of the teacher, and the child presses at him again and again, also while he
// counts (#203). In the long play of a child of K, he counted the ten rods after each press, and the
// tie waited for the end of each count, so the child never went on. The teacher shows his own ten rods
// one time, and the child watches; after that, the first press ties the bundle.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { runHeadless } from './story-run.js';
import { STEP } from './restless.js';
import { load } from './helpers.js';
import { getEntity } from '../src/core/world/state.js';

for (const pause of [4, 9, 13, 18]) {
  test(`with ten rods on the mat, a child who presses each ${pause} seconds ties after one show of the teacher`, async () => {
    const story = load('tests/stories/trial-scholar.json');
    let session = null;
    await runHeadless({ ...story, profile: { ...story.profile, grade: 0 }, steps: story.steps.slice(0, 2) }, { onSession: (s) => { session = s; } });
    const E = (id) => getEntity(session.state, id);
    const run = (seconds) => {
      for (let i = 0; i < seconds / STEP; i++) {
        if (session.screen) session.command({ type: session.screen === 'dialogue' ? 'next' : 'close' });
        session.step();
        session.events();
      }
    };
    const mat = () => E('zone:mat')?.zone.items ?? [];
    const shows = () => ['demo', 'first'].includes(E('script:trial-scholar')?.script.move);
    const press = () => session.command({ type: 'hands', id: session.action()?.id ?? null });
    const teacher = () => {
      session.command({ type: 'tap', target: { person: 'npc:teacher' } });
      run(1.5);
      press();
    };
    run(8);
    for (let n = 0; n < 20 && mat().length < 8; n++) {
      press();
      run(1.5);
    }
    // Too early: he counts the eight rods. Then two more rods, and a call for help.
    teacher();
    run(14);
    for (let n = 0; n < 6 && mat().length < 10; n++) {
      session.command({ type: 'tap', target: { thing: E('zone:rods').zone.items.find((id) => E(id).item.kind === 'rod') } });
      run(2);
      press();
      run(1.2);
    }
    assert.equal(mat().length, 10);
    session.command({ type: 'wave' });
    run(1);
    let late = 0; // the presses that did not tie while no show of the teacher was in the way
    for (let n = 0; n < 12 && mat().length === 10; n++) {
      const waits = shows();
      teacher();
      const showed = waits || shows();
      run(pause);
      if (mat().length === 10 && !showed) late++;
    }
    assert.notEqual(mat().length, 10, 'the bundle is tied');
    assert.equal(late, 0, 'a press after the show ties at once');
  });
}
