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
import { setupPlant, plotsOf } from '../src/core/world/systems/plant.js';
import { makePlot, factKey } from '../src/core/planting.js';
import { createRng } from '../src/core/rng.js';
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

// The other way of the planting: the child sets the row stakes. A long play at grade 3 took one stake out of
// the rows, tapped the spare stakes, and each press put it back in the rows, for ever.
test('a stake out of the rows goes to the spare stakes, with a press and after a tap on them; a tap on the rows puts it back', async () => {
  const h = await atChoose();
  const levelData = load('data/world/planting.json').levels[2];
  const range = load('data/skills.json').skills.find((x) => x.id === load('data/world/planting.json').skill).levels[2];
  let plot = null;
  for (let seed = 1; seed < 60 && !(plot && plot.rowsStart > plot.parts[0].rows + 1); seed++) plot = makePlot({ key: factKey(6, 7), form: 'divide', range, levelData, rng: createRng(seed) });
  assert.ok(plot.rowsStart > plot.parts[0].rows + 1, 'too many rows at the start');
  const { ox, oz } = plotsOf(h.session.state)[0];
  const bed = h.session.env.places['plant-seedbed'];
  setupPlant(h.session.state, { index: 1, level: 3, skill: 'math.div.10', offers: [{ plot, ox, oz }], seedbed: [], seedbedAt: { x: bed.x, z: bed.z } }, h.session.env);
  const pid = plotsOf(h.session.state)[0].pid;
  const items = (name) => getEntity(h.session.state, `zone:plant-${name}-${pid}`).zone.items;
  const hero = () => getEntity(h.session.state, 'hero');
  const press = () => { h.session.command({ type: 'hands', id: h.button()?.id }); h.run(1); h.run(10, () => !hero().route); h.run(1); };
  const takeRow = () => {
    h.session.command({ type: 'tap', target: { thing: items('rows').at(-1) } });
    h.run(0.3);
    press();
    assert.match(hero().hands.holds ?? '', /^rowstake/, 'a stake in the hands');
  };
  const rows = items('rows').length;
  const pile = items('stakes').length;
  takeRow();
  assert.equal(h.button()?.target, `zone:plant-stakes-${pid}`, 'the next press: the spare stakes');
  press();
  assert.deepEqual([items('rows').length, items('stakes').length], [rows - 1, pile + 1]);
  takeRow();
  h.session.command({ type: 'tap', target: { thing: items('stakes')[0] } });
  h.run(8, () => !hero().route);
  assert.equal(h.button()?.target, `zone:plant-stakes-${pid}`, 'after a tap on a spare stake');
  press();
  assert.deepEqual([items('rows').length, items('stakes').length], [rows - 2, pile + 2]);
  takeRow();
  h.session.command({ type: 'tap', target: { thing: items('rows').at(-1) } });
  h.run(8, () => !hero().route);
  assert.equal(h.button()?.target, `zone:plant-rows-${pid}`, 'after a tap on the rows');
});

// The heap of seedlings lay on the dike, in the row of the edges of the plots (#209). At a wide plot, a finger on the
// edge took a bundle of the heap, the press put the bundles to another plot, and the job never came to its end.
test('the edge of a plot of each width is free of the heap of seedlings, and a finger on it chooses that plot', async () => {
  const h = await atChoose();
  const data = load('data/world/planting.json');
  const levelData = data.levels[2];
  const range = load('data/skills.json').skills.find((x) => x.id === data.skill).levels[2];
  const bed = h.session.env.places['plant-seedbed'];
  const dike = Math.max(...plotsOf(h.session.state).map((p) => p.oz + p.depth));
  const wrong = [];
  for (const [a, b] of [[2, 3], [4, 8], [6, 7], [9, 10], [10, 10]]) for (const dx of [-9, -6, -3, 0]) {
    const plot = makePlot({ key: factKey(a, b), form: 'product', range, levelData, rng: createRng(3) });
    const depth = Math.max(...plot.parts.map((r) => r.z + r.rows));
    setupPlant(h.session.state, { index: 1, level: 3, skill: data.skill, offers: [{ plot, ox: bed.x + dx, oz: dike - depth }], seedbed: [{ size: 10, bundles: 12, loose: 9 }], seedbedAt: { x: bed.x, z: bed.z } }, h.session.env);
    const { rect } = getEntity(h.session.state, 'zone:plant-edge-p0').zone;
    const at = { x: (rect.x0 + rect.x1) / 4, y: (rect.z0 + rect.z1) / 4 };
    for (const id of getEntity(h.session.state, 'zone:plant-seedbed').zone.items) {
      const p = getEntity(h.session.state, id).position;
      if (p.x > rect.x0 && p.x < rect.x1 && p.z < rect.z1) wrong.push(`${a} x ${b} at ${dx}: ${id} lies on the edge`);
      // Between the tall seedlings of the seedbed, nobody sees a bundle.
      if (!h.session.tileMap.walkable(Math.floor(p.x / 2), Math.floor(p.z / 2))) wrong.push(`${id} is not on free ground`);
    }
    const target = fingerOn(h.session, { ground: { ...at, h: 0, thing: false, object: null } });
    if (target?.thing) wrong.push(`${a} x ${b} at ${dx}: the finger takes ${target.thing}`);
  }
  assert.deepEqual(wrong, []);
});
