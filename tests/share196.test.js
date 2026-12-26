// The share (#196): each friend sits behind the mat, so that the sacks show, and a press with a sack
// and no mat asks for a tap on a mat.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { runHeadless } from './story-run.js';
import { STEP } from './restless.js';
import { load } from './helpers.js';
import { getEntity } from '../src/core/world/state.js';
import { ELEVATION, hides, figureBox, FIGURES } from '../src/core/world/sight.js';

const vi = load('i18n/vi.json');

async function atShare(name, az = null) {
  const story = load(`tests/stories/${name}.json`);
  const upto = story.steps.findIndex((x) => x.expect?.some?.((f) => f.text?.shown === 'share.start'));
  let session = null;
  const events = [];
  const failures = await runHeadless({ ...story, steps: story.steps.slice(0, upto + 1) }, { onSession: (x) => {
    session = x;
    if (az !== null) x.command({ type: 'view', az });
    x.listen((e) => events.push(e));
  } });
  assert.deepEqual(failures.map((f) => `step ${f.step}: ${f.message}`), []);
  const run = (sec) => {
    for (let i = 0; i < sec / STEP; i++) {
      if (session.screen) session.command({ type: ['dialogue', 'say'].includes(session.screen) ? 'next' : 'close' });
      session.step();
      session.events();
    }
  };
  return { session, events, run };
}

for (const name of ['raid-soldiers', 'raid-boss']) for (const turn of [0, 1, 2, 3]) {
  test(`${name}, the view turned ${turn * 90} degrees: each friend is behind the mat, and hides no sack of a mat`, async () => {
    const az = Math.PI / 4 + (turn * Math.PI) / 2;
    const h = await atShare(name, az);
    h.run(12);
    const zone = (w) => getEntity(h.session.state, `zone:share-${w}`).zone;
    const mats = ['hero', 'nghe', 'giong'].map(zone);
    for (const m of mats) {
      assert.ok((m.by.x - m.x) * Math.sin(az) + (m.by.z - m.z) * Math.cos(az) < -1.4, `the friend of the mat ${m.who} is on the side away from the camera`);
      const size = m.who === 'nghe' ? FIGURES.nghe : FIGURES.person;
      for (const q of mats) {
        const sack = { x: q.x, y: q.y + 0.1, z: q.z };
        if (m.who !== 'hero') assert.ok(!hides(figureBox(m.by, size), sack, az, ELEVATION, [0, 1]), `${m.who} hides the sacks of ${q.who}`);
      }
    }
  });
}

test('a press with a sack in the hands and no mat asks for a tap on a mat, and the three mats glow', async () => {
  const h = await atShare('raid-soldiers');
  h.run(6);
  h.session.command({ type: 'tap', target: { thing: getEntity(h.session.state, 'zone:loot').zone.items[0] } });
  h.run(6);
  h.session.command({ type: 'hands', id: h.session.action()?.id });
  h.run(1.5);
  assert.equal(getEntity(h.session.state, h.session.holding())?.item.kind, 'sack');
  assert.equal(h.session.action()?.act ?? null, null, 'no mat is in reach');
  for (const id of [null, h.session.action()?.id ?? null]) {
    const from = h.events.length;
    h.session.command({ type: 'hands', id });
    h.run(0.2);
    const now = h.events.slice(from);
    assert.ok(now.some((e) => e.type === 'open' && e.textKey === 'share.choose'), 'the line');
    assert.deepEqual(now.find((e) => e.type === 'glowSeq')?.ids, ['mat:share-hero', 'mat:share-nghe', 'mat:share-giong']);
    assert.ok(now.some((e) => e.type === 'nope'), 'the button shakes');
    assert.equal(getEntity(h.session.state, h.session.holding())?.item.kind, 'sack', 'the sack stays in the hands');
  }
  assert.equal(vi['share.choose'], 'Cháu chạm vào một chiếu nhé.');
});
