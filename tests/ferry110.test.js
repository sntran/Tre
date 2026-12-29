// The ferry after the play test (#110): no hint before the puzzle, the puzzle in short lines, the
// things taken by nearness, an empty boat does not cross from the full bank, both banks in the view
// with the line of the bank that the hero left, the first hint is the rule, no ford in the frame of
// the puzzle, and a traveler who does not look like the fisher.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { runHeadless } from './story-run.js';
import { STEP } from './restless.js';
import { load } from './helpers.js';
import { getEntity } from '../src/core/world/state.js';
import { OFFER_NEAR } from '../src/core/puzzles.js';

const data = load('data/world/puzzles.json');
const F = data.ferry;
const CLOCK = 9 * 1440 + 700;

async function at(cell) {
  const s = load('tests/stories/trial-fisher.json');
  // The full riddle of the ferry is from grade 2 (#182).
  s.profile = { ...s.profile, grade: 2 };
  let session = null;
  const said = [];
  const views = [];
  const failures = await runHeadless({ ...s, at: ['phu-dong', ...cell], clock: CLOCK, steps: [{ wait: 1 }] }, {
    onSession: (x) => {
      session = x;
      x.listen((e) => {
        if (e.type === 'open' && e.textKey) said.push(e.textKey);
        if (e.type === 'workView' && e.key === 'puzzle') views.push(e.points);
      });
    },
  });
  assert.deepEqual(failures, []);
  const run = (sec, stop) => {
    for (let i = 0; i < sec / STEP; i++) {
      if (session.screen) session.command({ type: 'close' });
      session.step();
      session.events();
      if (stop?.()) return true;
    }
    return false;
  };
  const press = () => {
    run(1);
    const a = session.action()?.act;
    session.command({ type: 'hands' });
    run(1.2);
    return a;
  };
  const ferry = () => session.puzzles.state().ferry;
  const boat = () => getEntity(session.state, 'ferry:pz').ferry;
  const standAt = (id) => {
    const e = getEntity(session.state, id);
    const h = getEntity(session.state, 'hero');
    // In front of the thing, facing it.
    Object.assign(h.position, { x: e.position.x, z: e.position.z - 1.4, facing: 0 });
    delete h.route;
    // The child chooses the thing with a tap (#193: nearness does not choose).
    if (id.startsWith('pz:') && getEntity(session.state, id).item) session.command({ type: 'tap', target: { thing: id } });
    run(1.5);
  };
  return { session, said, views, run, press, ferry, boat, standAt };
}

test('a wave near the traveler before the puzzle gives no hint; the waves after the puzzle give the next move (#190)', async () => {
  // Far enough that the traveler does not say the puzzle, but near (the old wave worked 40 half
  // blocks away).
  const p = await at([12, 62]);
  const tr = getEntity(p.session.state, 'pz:traveler');
  const h = getEntity(p.session.state, 'hero');
  assert.ok(Math.hypot(tr.position.x - h.position.x, tr.position.z - h.position.z) > OFFER_NEAR);
  assert.ok(!p.ferry().offered);
  p.session.command({ type: 'wave' });
  p.run(3);
  assert.ok(!p.said.some((k) => /^puzzle\.ferry\.hint/.test(k)), p.said.join(', '));
  // Near: the puzzle in short lines, one at a time.
  Object.assign(h.position, { x: tr.position.x - 3, z: tr.position.z - 1 });
  delete h.route;
  // A wave between the lines of the puzzle: no hint before the last line.
  p.run(1);
  p.session.command({ type: 'wave' });
  p.run(1);
  assert.ok(!p.said.some((k) => /^puzzle\.ferry\.hint/.test(k)), `no hint between the lines: ${p.said.join(', ')}`);
  // The first line comes after the view frames the river (#190).
  p.run(14);
  assert.deepEqual(p.said.filter((k) => /^puzzle\.ferry\.(start|how)/.test(k)), F.offer);
  for (let i = 0; i < 2; i++) {
    const n = p.said.length;
    p.session.command({ type: 'wave' });
    p.run(3);
    // The hand gives a next move, the same line as after a crossing (#190).
    assert.ok(p.said.slice(n).some((k) => /^puzzle\.ferry\.(next\.|hint\.2$)/.test(k)), `wave ${i + 1}: ${p.said.slice(n).join(', ')}`);
  }
});

test('after a tap on a thing, the button takes it; from the full bank the press takes a thing, never an empty crossing', async () => {
  const p = await at([3, 62]);
  p.run(10);
  p.standAt('pz:dog');
  const a = p.session.action();
  assert.equal(a?.act, 'take');
  assert.equal(a.target, 'pz:dog');
  // At the landing with empty hands and all three things on the bank: no crossing; the press takes
  // the nearest thing (#174: a press there only said "Thuyền chưa chở gì." again and again).
  const h = getEntity(p.session.state, 'hero');
  Object.assign(h.position, { x: p.boat().landA.x, z: p.boat().landA.z - 1 });
  delete h.route;
  p.run(1.5);
  assert.equal(p.press(), 'take');
  p.run(3);
  assert.equal(p.boat().side, 'a');
  assert.equal(p.boat().state, 'wait');
});

test('after a crossing, the view frames the things of both banks, and the traveler says what is on each bank (#215)', async () => {
  const p = await at([3, 62]);
  p.run(10);
  p.standAt('pz:chicken');
  assert.equal(p.press(), 'take');
  // The picture of the button is the boat with the chicken in it.
  p.run(0.5);
  assert.equal(p.session.buttonThing(), 'chicken');
  assert.equal(p.press(), 'cross');
  p.run(30, () => p.boat().state === 'wait' && p.boat().side === 'b');
  p.run(0.5);
  const pts = p.views.at(-1);
  const near = (id) => {
    const e = getEntity(p.session.state, id).position;
    return pts.some((q) => Math.hypot(q.x - e.x, q.z - e.z) < 1);
  };
  assert.ok(near('pz:chicken') && near('pz:dog') && near('pz:rice'), 'the things of both banks are points of the view');
  assert.ok(p.said.includes('puzzle.ferry.sides'), p.said.join(', '));
  assert.ok(!p.said.some((k) => /^puzzle\.ferry\.next\./.test(k)), p.said.join(', '));
});

test('no ford and no stepping stones within the frame of the puzzle', () => {
  const map = load('data/maps/phu-dong.json');
  const o = map.layers.objects.find((x) => x.id === F.anchor);
  const cells = [F.at, F.a, F.b, F.landA, F.landB, ...F.spotsA, ...F.spotsB].map(([dx, dy]) => [o.x + dx, o.y + dy]);
  const MARGIN = 6;
  const x0 = Math.min(...cells.map((c) => c[0])) - MARGIN;
  const x1 = Math.max(...cells.map((c) => c[0])) + MARGIN;
  const y0 = Math.min(...cells.map((c) => c[1])) - MARGIN;
  const y1 = Math.max(...cells.map((c) => c[1])) + MARGIN;
  const shallow = Object.entries(map.legend).filter(([, v]) => v === 'shallow').map(([k]) => k);
  for (const s of map.stamps) {
    (s.ground ?? []).forEach((row, j) => [...row].forEach((ch, i) => {
      const x = s.x + i;
      const y = s.y + j;
      if (x >= x0 && x <= x1 && y >= y0 && y <= y1) assert.ok(!shallow.includes(ch), `a ford at ${x}, ${y}`);
    }));
  }
});

test('the traveler wears a khăn and carries a bundle on a pole, not the nón and the top of the fisher', () => {
  const figs = load('data/figures.json').figures;
  const t = figs.traveler;
  assert.equal(t.hat, 'khan');
  assert.equal(t.carried?.kind, 'bundle-pole');
  assert.notEqual(t.top, figs.fisher.top);
  assert.notEqual(t.top, 'indigoPale');
});

test('the last hint is a demonstration: the traveler takes the chicken across and back, and all is as before', async () => {
  const p = await at([3, 62]);
  p.run(10);
  // A wrong crossing first: the dog, and the chicken pecks at the rice.
  p.standAt('pz:dog');
  assert.equal(p.press(), 'take');
  assert.equal(p.press(), 'cross');
  p.run(40, () => p.boat().state === 'wait' && p.boat().side === 'a' && !p.ferry().scene && !p.ferry().back);
  for (let i = 0; i < 3; i++) {
    p.run(2);
    p.session.command({ type: 'wave' });
    p.run(1);
  }
  assert.ok(p.said.includes('puzzle.ferry.hint.3'));
  assert.ok(p.ferry().demo, 'the demonstration');
  let across = false;
  p.run(40, () => {
    if (p.boat().side === 'b') across = true;
    return !p.ferry().demo;
  });
  assert.ok(across, 'the boat went across with the chicken');
  assert.deepEqual(p.ferry().where, { dog: 'a', chicken: 'a', rice: 'a' });
  assert.equal(p.boat().side, 'a');
});

test('while the puzzle goes on near the traveler, the faces of the people of the story do not show at the edges, as at a task', async () => {
  const p = await at([12, 62]);
  assert.equal(p.session.taskHere(), null, 'before the puzzle');
  const tr = getEntity(p.session.state, 'pz:traveler');
  const hero = getEntity(p.session.state, 'hero');
  Object.assign(hero.position, { x: tr.position.x - 3, z: tr.position.z - 1 });
  delete hero.route;
  p.run(1);
  assert.equal(p.session.taskHere(), 'puzzle', 'from the first line of the puzzle');
  p.run(9);
  assert.equal(p.session.taskHere(), 'puzzle');
  // On the far bank, by the boat.
  p.standAt('pz:chicken');
  p.press();
  p.press();
  p.run(30, () => p.boat().state === 'wait' && p.boat().side === 'b');
  assert.equal(p.session.taskHere(), 'puzzle', 'on the far bank, by the boat');
  // Far away, the faces come back.
  const h = getEntity(p.session.state, 'hero');
  Object.assign(h.position, { x: h.position.x + 80 });
  delete h.route;
  p.run(1);
  assert.equal(p.session.taskHere(), null);
});

test('in the rain the boat rides on the risen river', async () => {
  const p = await at([3, 62]);
  p.run(1);
  const boat = getEntity(p.session.state, 'ferry:pz');
  const dry = boat.position.y;
  p.session.state.sky.flood = 1;
  p.run(0.2);
  assert.ok(Math.abs(boat.position.y - (dry + 2)) < 0.3, `${dry} -> ${boat.position.y}`);
});
