// The ferry (#193): each thing is in sight from each turn of the view; with the help on (#215), the button is the next
// move that the voice names, and presses alone win and never lose; a tap still tries a wrong move, and the
// hero stays at the boat.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { runHeadless } from './story-run.js';
import { STEP } from './restless.js';
import { load } from './helpers.js';
import { getEntity, query } from '../src/core/world/state.js';
import { nextCrossing } from '../src/core/puzzles.js';
import { coverOf, landBefore, TURNS } from '../src/world/sight.js';

const s0 = load('tests/stories/ferry-k.json');
const F = load('data/world/puzzles.json').ferry;

async function atFerry(grade) {
  let session = null;
  const said = [];
  const failures = await runHeadless({ ...s0, profile: { ...s0.profile, grade }, steps: [] }, { onSession: (x) => {
    session = x;
    x.listen((e) => { if (e.type === 'open' && e.textKey) said.push(e.textKey); });
  } });
  assert.deepEqual(failures, []);
  const h = {
    session, said, far: 0,
    ferry: () => session.puzzles.state().ferry,
    boat: () => getEntity(session.state, 'ferry:pz').ferry,
    run(sec, until = () => false) {
      for (let i = 0; i < sec / STEP && !until(); i++) {
        session.step();
        session.events();
        const p = getEntity(session.state, 'hero').position;
        const b = h.boat();
        if (h.ferry()?.started && !h.ferry().solved && b.state === 'wait') {
          const land = b.side === 'a' ? b.landA : b.landB;
          h.far = Math.max(h.far, Math.hypot(p.x - land.x, p.z - land.z));
        }
      }
    },
    press: () => session.command({ type: 'hands', id: session.action()?.id }),
    tap(id) {
      const p = getEntity(session.state, id).position;
      session.command({ type: 'tap', target: id === 'ferry:pz' ? { ground: { x: p.x / 2, y: p.z / 2, h: 0, thing: false, object: id } } : { thing: id } });
      h.run(4);
    },
    // The things of the riddle that something covers, at one of the four turns of the view.
    covered: () => F.things.map((t) => getEntity(session.state, `pz:${t}`)).filter((e) => e && !e.hidden).flatMap((e) => TURNS.map((az) => coverOf(session.map, session.tileMap, e, az)).filter(Boolean).map((c) => `${e.id} ${c}`)),
  };
  return h;
}

test('with the help on, the button is the next move that the voice names, presses alone win the riddle and never lose, and each thing is in sight at each crossing', async () => {
  for (const grade of [0, 2, 3]) {
    const h = await atFerry(grade);
    h.run(18);
    h.ferry().helped = true;
    const things = h.ferry().where;
    let crossings = 0;
    for (let k = 0; k < 40 && !h.ferry().solved; k++) {
      assert.deepEqual(h.covered(), [], `grade ${grade}, crossing ${crossings}`);
      const a = h.session.action();
      if (!h.ferry().load) {
        const next = nextCrossing({ ...F, things: Object.keys(things), pairs: grade < 2 ? [] : F.pairs }, h.ferry().where, h.boat().side);
        assert.equal(a?.target, next.thing ? `pz:${next.thing}` : 'ferry:pz', `grade ${grade}, crossing ${crossings}: ${h.said.at(-1)}`);
      } else assert.equal(a?.act, 'cross');
      const side = h.boat().side;
      h.press();
      h.run(0.5);
      if (a.act === 'cross') {
        // A child presses many times: the presses of the crossing do nothing.
        for (let i = 0; i < 4; i++) {
          h.press();
          h.run(0.6);
        }
        h.run(10, () => h.boat().state === 'wait');
        assert.notEqual(h.boat().side, side, 'the boat crossed');
        crossings += 1;
        h.run(1);
      } else h.run(1);
    }
    assert.ok(h.ferry().solved, `grade ${grade}: ${h.said.slice(-6).join(', ')}`);
    assert.equal(h.ferry().wrong, 0, `grade ${grade}: no crossing loses`);
    assert.ok(!h.said.some((x) => /ferry\.(chase|peck|again)/.test(x)), h.said.join(', '));
    assert.equal(crossings, grade < 2 ? F.easy.least : F.least);
    assert.ok(h.far <= 8, `grade ${grade}: the hero went ${h.far.toFixed(1)} half blocks from the landing`);
  }
});

test('a tap still tries a wrong move: the dog first, and the chicken pecks; then all is as it was, and the button is the nearest thing', async () => {
  const h = await atFerry(3);
  h.run(18);
  h.tap('pz:dog');
  assert.equal(h.session.action()?.target, 'pz:dog');
  h.press();
  h.run(1);
  h.press();
  h.run(1);
  assert.ok(h.said.includes('puzzle.ferry.peck'), h.said.slice(-4).join(', '));
  // Presses during the scene do nothing, and the hero stays.
  for (let i = 0; i < 6; i++) {
    h.press();
    h.run(0.5);
  }
  h.run(12, () => h.boat().state === 'wait' && !h.ferry().scene);
  assert.deepEqual(h.ferry().where, { dog: 'a', chicken: 'a', rice: 'a' });
  h.run(6);
  // One pair that went wrong is no help yet (#215): the button is the thing that is nearest to the hero.
  const hero = getEntity(h.session.state, 'hero').position;
  const far = (id) => { const p = getEntity(h.session.state, id).position; return Math.hypot(p.x - hero.x, p.z - hero.z); };
  const nearest = ['pz:dog', 'pz:chicken', 'pz:rice'].sort((a, b) => far(a) - far(b))[0];
  assert.equal(h.session.action()?.target, nearest);
  assert.ok(h.far <= 8, `${h.far}`);
});

test('a tap on the boat crosses with nothing, also when the next move takes a thing', async () => {
  const h = await atFerry(2);
  h.run(18);
  h.ferry().helped = true;
  const cross = () => {
    h.press();
    h.run(1);
    h.run(12, () => h.boat().state === 'wait' && !h.ferry().scene);
    h.run(1.5);
  };
  h.press();
  h.run(1);
  cross(); // the chicken goes over
  cross(); // back with nothing
  h.press();
  h.run(1);
  cross(); // the dog goes over: now the chicken goes back
  assert.equal(h.said.at(-1), 'puzzle.ferry.next.back');
  assert.equal(h.session.action()?.target, 'pz:chicken');
  h.tap('ferry:pz');
  assert.equal(h.session.action()?.act, 'cross');
  h.press();
  h.run(1.5);
  assert.equal(h.said.at(-1), 'puzzle.ferry.chase');
});

test('a finger on the boat hits the chicken in it: the press crosses, and does not take the chicken out (#209)', async () => {
  for (const grade of [2, 3]) {
    const h = await atFerry(grade);
    h.run(18);
    h.tap('pz:chicken');
    h.press();
    h.run(1);
    assert.equal(h.ferry().load, 'chicken');
    h.tap('pz:chicken');
    assert.equal(h.session.action()?.act, 'cross', `grade ${grade}`);
    h.press();
    h.run(1);
    h.run(12, () => h.boat().state === 'wait' && !h.ferry().scene);
    assert.equal(h.boat().side, 'b');
    assert.equal(h.ferry().where.chicken, 'b');
  }
});

test('with a thing in the boat, a tap on another thing of the bank puts that thing in its place (#209)', async () => {
  const h = await atFerry(3);
  h.run(18);
  h.tap('pz:chicken');
  h.press();
  h.run(1);
  assert.equal(h.ferry().load, 'chicken');
  h.tap('pz:dog');
  assert.equal(h.session.action()?.target, 'pz:dog');
  h.press();
  h.run(1);
  assert.equal(h.ferry().load, 'dog');
  assert.equal(h.ferry().where.chicken, 'a');
  assert.equal(h.session.action()?.act, 'cross');
});

test('a thing behind an edge of the land is covered; a thing on the road is not', async () => {
  const { session } = await atFerry(3);
  const o = session.map.layers.objects.find((x) => x.id === 'boat' && x.place === 'phu-dong');
  const at = (dx, dy) => ({ x: o.x + dx, y: session.env.groundY(o.x + dx, o.y + dy) / 2 + 0.4, z: o.y + dy });
  // The strip of sand under the road, where the things stood before.
  assert.ok(landBefore(session.tileMap, at(-19.5, 15.8), TURNS[0]));
  assert.equal(landBefore(session.tileMap, at(-19.5, 17.4), TURNS[0]), null);
});

test('nothing covers a thing of a trial or of the pots at the well, at each turn of the view', async () => {
  for (const name of ['puzzle-pots', 'trial-scholar', 'trial-smith', 'trial-fisher', 'trial-healer', 'trial-woodcutter', 'staffs-star']) {
    for (const grade of [0, 3, 5]) {
      const raw = load(`tests/stories/${name}.json`);
      let s = null;
      await runHeadless({ ...raw, profile: { ...raw.profile, grade }, steps: name === 'puzzle-pots' ? [{ wait: 3 }] : [...raw.steps.slice(0, 3), { wait: 6 }] }, { onSession: (x) => { s = x; } });
      const hero = getEntity(s.state, 'hero').position;
      const things = query(s.state, 'item', 'position').filter((e) => !e.hidden && !e.item.held && Math.hypot(e.position.x - hero.x, e.position.z - hero.z) < 40);
      const bad = things.flatMap((e) => TURNS.map((az) => coverOf(s.map, s.tileMap, e, az)).filter(Boolean).map((c) => `${e.id} ${c}`));
      assert.deepEqual(bad, [], `${name}, grade ${grade}`);
    }
  }
});

test('no bank hides a plank of the pile at the bridge, at each turn of the view (#197)', async () => {
  const raw = load('tests/stories/trial-smith.json');
  let s = null;
  await runHeadless({ ...raw, steps: raw.steps.slice(0, 3) }, { onSession: (x) => { s = x; } });
  const planks = query(s.state, 'item', 'position').filter((e) => e.item.zone === 'bridge-pile');
  assert.equal(planks.length, 11, 'three of each length, and the two small planks of grade 1 (#210)');
  assert.deepEqual(planks.flatMap((e) => TURNS.map((az) => coverOf(s.map, s.tileMap, e, az)).filter(Boolean).map((c) => `${e.id} ${c}`)), []);
});
