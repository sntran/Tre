// The plot that fits the seedlings (#209): at a choose round of the planter, the seedlings lie at the edge,
// and the child looks for the plot of them. A long play in the browser found this round with no line, with
// one of the plots out of the view, and with a button that offered the wrong plot before the child looked.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { runHeadless } from './story-run.js';
import { STEP } from './restless.js';
import { load } from './helpers.js';
import { query, getEntity } from '../src/core/world/state.js';
import { TURNS } from '../src/world/sight.js';
import { tapTarget, sessionCamera, sessionScreen } from '../src/world/hit.js';
import { fingerOn } from '../tools/robot/finger.mjs';

// The practice of the planting up to its choose round, with its events and the faults of the law of the line.
async function atChoose() {
  let session = null;
  const events = [];
  const story = load('tests/stories/practice-cay-lua.json');
  const steps = story.steps.slice(0, story.steps.findIndex((s) => s.press?.entity?.startsWith('pstake:')));
  const failures = await runHeadless({ ...story, steps }, { onSession: (s) => {
    session = s;
    s.listen((e) => events.push(e));
  } });
  assert.deepEqual(failures.map((f) => f.message), []);
  const run = (sec, until = () => false) => {
    for (let i = 0; i < sec / STEP && !until(); i++) {
      if (session.screen) session.command({ type: 'next' });
      session.step();
      session.events();
    }
  };
  const stakes = (which) => query(session.state, 'plotPart', 'position').filter((e) => e.plotPart.which === which);
  const button = () => session.action?.() ?? null;
  return { session, events, run, stakes, button };
}

test('at the plot that fits: the planter says what to do, a star shows the way to a far plot, and near it every stake is on the screen', async () => {
  const h = await atChoose();
  h.run(1);
  const said = h.events.filter((e) => e.type === 'open' && e.textKey === 'plant.choose.ask');
  assert.equal(said.length, 1, 'the line comes one time');
  const all = [...h.stakes('plot'), ...h.stakes('decoy')];
  assert.ok(h.stakes('plot').length && h.stakes('decoy').length, 'two plots');
  const star = h.session.farPlot();
  assert.ok(star, 'the plots of this round are in the second band, out of the view');
  h.session.command({ type: 'tap', target: { ground: { ...star, h: 0, thing: false, object: null, goal: true } } });
  h.run(12, () => !getEntity(h.session.state, 'hero').route && h.session.farPlot() === null);
  assert.equal(h.session.farPlot(), null, 'at the plots the star goes away');
  // The child reads the numbers of both plots: all the stakes together on the phone, from each side.
  const away = TURNS.filter((az) => {
    const cam = sessionCamera(h.session, { az });
    return all.some((e) => {
      const p = cam.project(e.position.x / 2, e.position.y / 2, e.position.z / 2);
      return p.x < 0 || p.x > 390 || p.y < 100 || p.y > 760;
    });
  });
  assert.deepEqual(away, []);
});

test('the button offers a plot only when the child stands at it, or after a tap on it', async () => {
  const h = await atChoose();
  h.run(1);
  assert.equal(h.session.screen, null);
  assert.notEqual(h.button()?.act, 'choose', 'no plot before the child goes to one');
  // The wrong plot first: it shows, and the child can choose again. A finger in the plot is enough.
  for (const which of ['decoy', 'plot']) {
    const list = h.stakes(which);
    const mid = ['x', 'z'].map((k) => (Math.min(...list.map((e) => e.position[k])) + Math.max(...list.map((e) => e.position[k]))) / 4);
    h.session.command({ type: 'tap', target: fingerOn(h.session, { ground: { x: mid[0], y: mid[1], h: 0, thing: false, object: null } }) });
    h.run(6, () => h.button()?.act === 'choose' && !getEntity(h.session.state, 'hero').route);
    assert.equal(h.button()?.act, 'choose', which);
    assert.equal(getEntity(h.session.state, h.button().target).plotPart.which, which);
    h.session.command({ type: 'hands' });
    const from = h.events.length;
    h.run(20, () => h.events.slice(from).some((e) => e.type === 'planted'));
    const done = h.events.slice(from).find((e) => e.type === 'planted');
    assert.equal(done?.result === 'exact', which === 'plot', which);
    h.run(3);
  }
});

test('a finger on a stake of a plot chooses that plot, from each side of the view', async () => {
  const h = await atChoose();
  h.run(1);
  const wrong = [];
  for (const az of TURNS) {
    const cam = sessionCamera(h.session, { az });
    const screen = sessionScreen(h.session, cam);
    for (const e of [...h.stakes('plot'), ...h.stakes('decoy')]) {
      const p = cam.project(e.position.x / 2, e.position.y / 2 + 0.25, e.position.z / 2);
      const target = tapTarget(p, screen);
      if (!target?.ground) continue; // a person or a thing stands in front of it
      h.session.command({ type: 'tap', target });
      const { which } = getEntity(h.session.state, h.session.chosen() ?? '')?.plotPart ?? {};
      if (which !== e.plotPart.which) wrong.push(`${e.id} at ${az.toFixed(1)}: ${which}`);
    }
  }
  assert.deepEqual(wrong, []);
});
