// The puzzles solved by doing (#104): at the ferry, each wrong pair shows its scene and the things
// come back, and the seven crossings finish the puzzle; at the well, the pours give the right
// levels, the check of the healer says too much or too little, and the level follows the grade; a
// puzzle never blocks a task or the story; and each puzzle in the data has a source.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { runHeadless } from './story-run.js';
import { STEP } from './restless.js';
import { load } from './helpers.js';
import { getEntity } from '../src/core/world/state.js';
import { wrongPair, pourInto, potsLevel, puzzleDay } from '../src/core/puzzles.js';

const data = load('data/world/puzzles.json');
const vi = load('i18n/vi.json');
const en = load('i18n/en.json');
// A day of both puzzles for the world of the stories, at the hour when the healer is at the well.
const DAY = 9;
const CLOCK = DAY * 1440 + 700;
// A cell next to the traveler at the ferry (#110: the ferry moved away from the ford).
const FERRY = [3, 62];

test('each puzzle and tale has a source, its lines in both languages, and a tale is told as a tale, for a later era', () => {
  for (const p of [data.ferry, data.pots, ...data.tales]) {
    const src = data.sources[p.source];
    assert.ok(src && (src.book || src.note), `${p.id}: a source`);
    assert.ok(Number.isInteger(p.era) && typeof p.tale === 'boolean', `${p.id}: era and tale`);
  }
  for (const k of [...data.ferry.hints, ...data.pots.hints, ...data.ferry.offer, 'puzzle.ferry.chase', 'puzzle.ferry.peck', 'puzzle.ferry.done', 'puzzle.pots.start', 'puzzle.pots.over', 'puzzle.pots.short', 'puzzle.pots.done']) {
    assert.ok(vi[k] && en[k], k);
    assert.ok(!/[0-9?]/.test(vi[k]), `a hint is never a question, and no digit: ${vi[k]}`);
  }
  const tale = data.tales.find((t) => t.id === 'elephant');
  assert.equal(tale.tale, true);
  assert.ok(tale.era > 1, 'not in the first era');
  assert.match(vi[tale.lines[0]], /^Người ta kể rằng/);
  assert.deepEqual(tale.skills, ['sci.water.float', 'math.addsub.1000']);
});

test('the rules: the pairs that cannot stay alone, a pour, and the level of the grade', () => {
  const F = data.ferry;
  assert.deepEqual(wrongPair(F, { dog: 'a', chicken: 'a', rice: 'b' }, 'a'), ['dog', 'chicken', 'chase']);
  assert.deepEqual(wrongPair(F, { dog: 'b', chicken: 'a', rice: 'a' }, 'a'), ['chicken', 'rice', 'peck']);
  assert.equal(wrongPair(F, { dog: 'a', chicken: 'b', rice: 'a' }, 'a'), null, 'the dog and the rice can stay alone');
  assert.deepEqual(pourInto(5, 0, 3), [2, 3]);
  assert.deepEqual(pourInto(2, 0, 3), [0, 2]);
  assert.deepEqual(pourInto(5, 2, 3), [4, 3]);
  assert.equal(potsLevel(data.pots, 1).need, 2);
  assert.equal(potsLevel(data.pots, 3).need, 4);
  assert.equal(potsLevel(data.pots, 1).skill, 'math.sub.10');
  assert.equal(potsLevel(data.pots, 4).skill, 'math.addsub.100');
});

async function at(cell, grade, flags = {}) {
  const s = load('tests/stories/trial-fisher.json');
  s.profile = { ...s.profile, grade, flags: { ...s.profile.flags, ...flags } };
  let session = null;
  const said = [];
  const events = [];
  const failures = await runHeadless({ ...s, at: ['phu-dong', ...cell], clock: CLOCK, steps: [{ wait: 3 }] }, {
    onSession: (x) => {
      session = x;
      x.listen((e) => {
        if (e.type === 'open' && e.textKey) said.push(e.textKey);
        if (['skill', 'gift', 'ferried'].includes(e.type)) events.push(e);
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
  const still = () => run(8, () => !getEntity(session.state, 'hero').route) && run(1.2);
  // A press after the picture of the button settles, as a child sees it first.
  const press = () => {
    run(1);
    const a = session.action()?.act;
    session.command({ type: 'hands' });
    run(1.2);
    return a;
  };
  const tapThing = (id) => {
    session.command({ type: 'tap', target: { thing: id } });
    still();
  };
  const tapCell = (x, y) => {
    session.command({ type: 'tap', target: { ground: { x, y, h: 3, thing: false, object: null } } });
    still();
  };
  return { session, said, events, run, press, tapThing, tapCell };
}

test('the ferry: a wrong pair shows its scene and all come back; seven crossings bring all three over, and the traveler gives a gift', async () => {
  assert.ok(puzzleDay(data.ferry, 1040020559, DAY));
  const p = await at(FERRY, 2);
  assert.ok(p.said.includes('puzzle.ferry.start.1'));
  const ferry = () => p.session.puzzles.state().ferry;
  const cross = (thing) => {
    if (thing) {
      p.tapThing(`pz:${thing}`);
      assert.equal(p.press(), 'take', thing);
    } else {
      // With nothing: a tap on the boat (#215).
      const b = getEntity(p.session.state, 'ferry:pz').position;
      p.session.command({ type: 'tap', target: { ground: { x: b.x / 2, y: b.z / 2, h: 0, thing: false, object: 'ferry:pz' } } });
      p.run(1);
    }
    assert.equal(p.press(), 'cross');
    p.run(25, () => getEntity(p.session.state, 'ferry:pz').ferry.state === 'wait');
  };
  // The dog first: the chicken pecks at the rice, and the boat brings the dog back.
  cross('dog');
  assert.ok(p.said.includes('puzzle.ferry.peck'));
  // The fail comes at the moment of the crossing, on this bank (#182): the boat stays, and the dog
  // goes back onto the bank.
  p.run(SCENE_END, () => !ferry().scene && getEntity(p.session.state, 'ferry:pz').ferry.side === 'a' && getEntity(p.session.state, 'ferry:pz').ferry.state === 'wait');
  assert.deepEqual(ferry().where, { dog: 'a', chicken: 'a', rice: 'a' }, 'all come back');
  // A wave gives the next move (#190: the same line as after a crossing), and the last hint is the
  // demonstration.
  const want = [/^puzzle\.ferry\.(next\.|hint\.2$)/, /^puzzle\.ferry\.(next\.|hint\.2$)/, new RegExp(`^${data.ferry.hints.at(-1).replace(/\./g, '\\.')}$`)].slice(-data.ferry.hints.length);
  for (const k of want) {
    p.run(6, () => !p.session.screen && !p.session.busy && p.session.canWave);
    const n = p.said.length;
    p.session.command({ type: 'wave' });
    p.run(0.5);
    assert.ok(p.said.slice(n).some((x) => k.test(x)), `${k}: ${p.said.slice(n).join(', ')} ${p.session.screen} ${p.session.busy} ${p.session.canWave}`);
  }
  // The last hint is a demonstration (#110): the traveler takes the chicken across and back.
  assert.ok(ferry().demo, 'a demonstration');
  p.run(40, () => !ferry().demo);
  assert.deepEqual(ferry().where, { dog: 'a', chicken: 'a', rice: 'a' }, 'all as before the demonstration');
  for (const t of ['chicken', null, 'dog', 'chicken', 'rice', null, 'chicken']) cross(t);
  assert.deepEqual(ferry().where, { dog: 'b', chicken: 'b', rice: 'b' });
  p.run(5);
  assert.ok(p.said.includes('puzzle.ferry.done'));
  assert.ok(p.said.includes('puzzle.ferry.gift'), 'a line names the gift');
  assert.ok(p.events.some((e) => e.type === 'gift'));
  assert.equal(p.session.profile.puzzles.ferry.crossings, 8, 'the record keeps the crossings (one back, and seven)');
});
const SCENE_END = 30;

test('the pots: grade 1 needs two bowls in one pour; from grade 3, four bowls, with too much and too little first', async () => {
  const flags = { 'trial.healer.done': true };
  const fill = (p) => { p.tapThing('pz:well'); assert.equal(p.press(), 'fill'); };
  const g1 = await at([42, 28], 1, flags);
  assert.ok(g1.run(20, () => g1.said.includes('puzzle.pots.start.two')), g1.said.join(', '));
  g1.tapThing('pz:pot:0');
  assert.equal(g1.press(), 'take');
  fill(g1);
  g1.tapThing('pz:pot:1');
  assert.equal(g1.press(), 'pour');
  assert.deepEqual(g1.session.puzzles.state().pots.levels, [2, 3]);
  g1.tapThing('pz:jar');
  assert.equal(g1.press(), 'give');
  const ev = g1.events.find((e) => e.type === 'skill');
  assert.deepEqual([ev.skill, ev.solved, ev.parts[0]], ['math.sub.10', true, 2]);
  assert.ok(g1.said.includes('puzzle.pots.done'));

  const g3 = await at([42, 28], 3, flags);
  assert.ok(g3.run(20, () => g3.said.includes('puzzle.pots.start')), g3.said.join(', '));
  // A full big pot is too much for four.
  g3.tapThing('pz:pot:0');
  g3.press();
  fill(g3);
  g3.tapThing('pz:jar');
  assert.equal(g3.press(), 'give');
  assert.ok(g3.said.includes('puzzle.pots.over'));
  // Two bowls are too little.
  fill(g3);
  g3.tapThing('pz:pot:1');
  g3.press();
  g3.tapThing('pz:jar');
  g3.press();
  assert.ok(g3.said.includes('puzzle.pots.short'));
  assert.deepEqual(g3.events.filter((e) => e.type === 'skill').map((e) => [e.skill, e.solved]), [['math.addsub.100', false], ['math.addsub.100', false]]);
});

test('a puzzle never blocks a task or the story: no act of a puzzle while a task is open, and no flag of the story', async () => {
  const p = await at(FERRY, 2);
  p.session.startTrial('fisher');
  p.run(1);
  const acts = [];
  p.session.puzzles.candidates((c) => acts.push(c.act), 5);
  assert.deepEqual(acts, []);
  assert.ok(!Object.keys(p.session.profile.flags).some((f) => /puzzle/.test(f)));
});

test('Nghé never stands on a thing of a puzzle, so that a tap on the thing is not a tap on Nghé', async () => {
  const p = await at(FERRY, 2);
  const nghe = p.session.state.entities.find((e) => e.follow?.target === 'hero');
  assert.ok(nghe, 'Nghé follows the hero');
  const dog = getEntity(p.session.state, 'pz:dog').position;
  Object.assign(nghe.position, { x: dog.x, z: dog.z });
  p.run(2);
  const off = (q) => Math.max(Math.abs(nghe.position.x - q.x), Math.abs(nghe.position.z - q.z)) > 1;
  for (const t of ['dog', 'chicken', 'rice']) assert.ok(off(getEntity(p.session.state, `pz:${t}`).position), `${t}: Nghé at ${JSON.stringify(nghe.position)}`);
});

test('a tap on a thing of a puzzle with Nghé next to it is a tap on the thing, not a pet of Nghé', async () => {
  const { tapTarget, viewCamera, sessionScreen } = await import('../src/world/hit.js');
  const p = await at([42, 28], 1, { 'trial.healer.done': true });
  assert.ok(p.run(20, () => Boolean(getEntity(p.session.state, 'pz:pot:0'))), 'the pots are there');
  const nghe = p.session.state.entities.find((e) => e.follow?.target === 'hero');
  const pot = getEntity(p.session.state, 'pz:pot:0').position;
  Object.assign(nghe.position, { x: pot.x + 1, z: pot.z + 1 });
  const q = { x: pot.x / 2, y: pot.y / 2, z: pot.z / 2 };
  const cam = viewCamera({ focus: q, width: 390, height: 844 });
  const t = tapTarget(cam.project(q.x, q.y + 0.3, q.z), sessionScreen(p.session, cam));
  assert.equal(t?.thing, 'pz:pot:0', JSON.stringify(t));
});

test('with a pot in the hands, a tap on the well is a tap on the well, not on the pot in the hands', async () => {
  const { tapTarget, viewCamera, sessionScreen } = await import('../src/world/hit.js');
  const p = await at([42, 28], 1, { 'trial.healer.done': true });
  assert.ok(p.run(20, () => p.said.includes('puzzle.pots.start.two')));
  p.tapThing('pz:pot:0');
  assert.equal(p.press(), 'take');
  const o = p.session.map.layers.objects.find((x) => x.id === 'well');
  const q = { x: o.x + 1.5, y: 3, z: o.y + 3.2 };
  const cam = viewCamera({ focus: q, width: 390, height: 844 });
  const t = tapTarget(cam.project(q.x, q.y, q.z), sessionScreen(p.session, cam));
  assert.notEqual(t?.thing, 'pz:pot:0', JSON.stringify(t));
});

test('the scene of a wrong pair on the other bank is in the view with the hero', async () => {
  const p = await at(FERRY, 2);
  const views = [];
  p.session.listen((e) => { if (e.type === 'workView' && e.key === 'puzzle') views.push(e); });
  p.tapThing('pz:dog');
  assert.equal(p.press(), 'take');
  assert.equal(p.press(), 'cross');
  p.run(25, () => views.length > 0);
  assert.ok(views.length >= 1, 'the view turns to the scene');
  const chicken = getEntity(p.session.state, 'pz:chicken').position;
  assert.ok(views.at(-1).points.some((q) => Math.hypot(q.x - chicken.x, q.z - chicken.z) < 2), 'the chicken is a point of the view');
});

test('with a pot in the hands in front of the bucket of the well, a tap on the bucket chooses the bucket', async () => {
  const { tapTarget, viewCamera, sessionScreen } = await import('../src/world/hit.js');
  const p = await at([42, 28], 1, { 'trial.healer.done': true });
  assert.ok(p.run(20, () => p.said.includes('puzzle.pots.start.two')));
  p.tapThing('pz:pot:0');
  assert.equal(p.press(), 'take');
  // The pot in the hands stands on the bucket, as the camera sees it.
  const b = getEntity(p.session.state, 'pz:well').position;
  const pot = getEntity(p.session.state, 'pz:pot:0');
  pot.position = { ...b, x: b.x + 0.5, z: b.z + 0.5, y: b.y + 0.2 };
  const q = { x: b.x / 2, y: b.y / 2, z: b.z / 2 };
  const cam = viewCamera({ focus: q, width: 390, height: 844 });
  const t = tapTarget(cam.project(q.x, q.y + 0.3, q.z), sessionScreen(p.session, cam));
  assert.equal(t?.thing, 'pz:well', JSON.stringify(t));
});

test('the healer in front of her jar: a tap on the jar is a tap on the jar', async () => {
  const { tapTarget, viewCamera, sessionScreen } = await import('../src/world/hit.js');
  const p = await at([42, 28], 1, { 'trial.healer.done': true });
  assert.ok(p.run(20, () => Boolean(getEntity(p.session.state, 'pz:jar'))));
  const jar = getEntity(p.session.state, 'pz:jar').position;
  const healer = getEntity(p.session.state, 'npc:healer');
  healer.position = { ...healer.position, x: jar.x + 0.4, z: jar.z + 0.4 };
  const q = { x: jar.x / 2, y: jar.y / 2, z: jar.z / 2 };
  const cam = viewCamera({ focus: q, width: 390, height: 844 });
  const t = tapTarget(cam.project(q.x, q.y + 0.3, q.z), sessionScreen(p.session, cam));
  assert.equal(t?.thing, 'pz:jar', JSON.stringify(t));
});

test('a tap on the ring of straw of the pot in the hands and a press put the pot back at its place', async () => {
  const p = await at([42, 28], 1, { 'trial.healer.done': true });
  assert.ok(p.run(20, () => p.said.includes('puzzle.pots.start.two')));
  p.tapThing('pz:pot:0');
  assert.equal(p.press(), 'take');
  p.tapThing('pz:spot:0');
  assert.equal(p.press(), 'set');
  assert.equal(p.session.puzzles.state().pots.held, null);
  const pot = getEntity(p.session.state, 'pz:pot:0').position;
  const spot = getEntity(p.session.state, 'pz:spot:0').position;
  assert.ok(Math.hypot(pot.x - spot.x, pot.z - spot.z) < 0.1, 'the pot is on its ring');
});

test('a grade changed before the first move of the pots gives the need of the new grade', async () => {
  const p = await at([42, 28], 1, { 'trial.healer.done': true });
  assert.ok(p.run(20, () => p.said.includes('puzzle.pots.start.two')));
  p.session.profile.grade = 3;
  assert.ok(p.run(5, () => p.said.includes('puzzle.pots.start')), p.said.join(', '));
  assert.equal(p.session.puzzles.state().pots.lv.need, 4);
});

test('a puzzle that the child started goes on past midnight', async () => {
  const p = await at(FERRY, 2);
  p.tapThing('pz:dog');
  assert.equal(p.press(), 'take');
  p.session.state.clock.minutes += 1440;
  p.run(1);
  assert.ok(p.session.puzzles.state().ferry, 'the ferry stays');
  assert.equal(p.session.puzzles.state().ferry.where.dog, 'boat');
});
