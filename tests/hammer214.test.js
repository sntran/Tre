// The big bar of the iron horse (#214, answer 147): it turns red in the hearth, then it lies on the anvil, the
// smiths hit it, and only then "Đỏ rồi! Nhúng ngay!".
import test from 'node:test';
import assert from 'node:assert/strict';
import { runHeadless } from './story-run.js';
import { STEP } from '../src/core/story.js';
import { load } from './helpers.js';
import { getEntity } from '../src/core/world/state.js';

const vi = load('i18n/vi.json');

for (const grade of [0, 1, 3, 5]) {
  test(`grade ${grade}: the hearth, the anvil with three blows, the red line, the water; and without a dip the bar goes back into the hearth`, { timeout: 120000 }, async () => {
    const story = load('tests/stories/forge-horse.json');
    const upto = story.steps.findIndex((x) => x.until?.event === 'fire');
    let s = null;
    await runHeadless({ ...story, profile: { ...story.profile, grade }, steps: story.steps.slice(0, upto + 1) }, { onSession: (x) => { s = x; } });
    const iron = () => getEntity(s.state, 'iron:horse');
    const at = (p) => Math.hypot(iron().position.x - p.x, iron().position.z - p.z) < 1;
    const fire = getEntity(s.state, 'hearth:horse').position;
    const anvil = getEntity(s.state, 'zone:trial-horse').zone.anvil;
    Object.assign(getEntity(s.state, 'hero').position, { x: anvil.x + 3, z: anvil.z + 2 });
    const seen = [];
    let t = 0;
    const run = (sec, until = () => false) => {
      for (let i = 0; i < sec / STEP && !until(); i += 1) {
        if (['say', 'dialogue'].includes(s.screen)) s.command({ type: 'next' });
        s.step();
        t += STEP;
        for (const e of s.events()) {
          if (e.type === 'forgehit') seen.push({ what: 'blow', t });
          if (e.type === 'open' && /^horse\./.test(e.textKey ?? '')) seen.push({ what: e.textKey.replace('.word', ''), t });
          // Red in the fire only: on the anvil the bar is red from the start, or cools.
        }
        if (iron()?.look !== 'iron-0' && iron()?.look !== 'iron-hot' && seen.at(-1)?.what === 'horse.step.anvil') assert.ok(at(fire), `${iron().look} while the bar is not in the hearth`);
      }
    };
    assert.ok(at(fire), 'the bar is in the hearth at the start');
    run(15, () => seen.some((x) => x.what === 'horse.red'));
    const names = seen.map((x) => x.what);
    assert.deepEqual(names.filter((x) => ['horse.step.hammer', 'blow', 'horse.red'].includes(x)), ['horse.step.hammer', 'blow', 'blow', 'blow', 'horse.red'], names.join(', '));
    assert.ok(at(anvil), 'the red bar is on the anvil');
    assert.ok([1, 2].every((i) => getEntity(s.state, `mate:horse:${i}`)?.carry === 'sledge'), 'two smiths with hammers');
    // No dip: the bar cools, and goes back.
    run(14, () => at(fire));
    assert.ok(at(fire), 'the bar is in the hearth again');
    seen.length = 0;
    run(15, () => seen.some((x) => x.what === 'horse.red'));
    s.command({ type: 'tap', target: { thing: 'iron:horse' } });
    run(0.4);
    s.command({ type: 'hands', id: s.action()?.id });
    run(1);
    assert.ok(getEntity(s.state, 'zone:trial-horse')?.zone.done ?? true, 'the dip in the red ends the work');
    run(3);
    assert.equal(getEntity(s.state, 'mate:horse:1'), null, 'the smiths go home');
  });
}

test('the lines are true for where the bar is', () => {
  assert.match(vi['horse.step.anvil'], /vào lò/);
  assert.match(vi['horse.step.hammer'], /lên đe/);
});
