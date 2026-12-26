// The ride on Nghé (#201): on a long way of the story the big button never gets the child off, a push of
// the stick gets the same help as a tap on the star, nothing is silent for more than 30 seconds, and
// nothing stops the hero for more than one second.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runHeadless, data } from './story-run.js';
import { STEP } from './restless.js';
import { load } from './helpers.js';
import { getEntity } from '../src/core/world/state.js';
import { storyStars } from '../src/core/stars.js';
import { sideOf } from '../src/core/world/systems/move.js';

const FOUND = JSON.parse(readFileSync(new URL('./stories/find-trau-son.json', import.meta.url), 'utf8')).profile.flags;
const WON = { ...FOUND, 'trauson.found': true, 'giong.follow': true, 'soldier1.won': true, 'soldier2.won': true, 'boss.staffs': true, 'era1.boss.won': true, 'ferry.passed': true };
const soldier = load('data/maps/trau-son.json').encounters.find((e) => e.id === 'soldier1');
const sky = load('data/maps/soc-son.json').npcs.find((n) => n.id === 'giong-sky');
const WAYS = {
  'Trâu Sơn': { flags: { ...FOUND, 'giong.follow': true }, end: data.world.at('trau-son', soldier.x, soldier.y) },
  'Sóc Sơn': { flags: WON, end: data.world.at('soc-son', sky.x, sky.y) },
};
const NEAR = 14; // cells: the end of the way (the wall of the raid stands before the soldiers)

async function play(grade, to, hands) {
  let session = null;
  await runHeadless({ name: 'ride-201', profile: { name: 'An', grade, lang: 'vi', seed: 7, flags: WAYS[to].flags }, clock: 480, at: ['phu-dong', 82.5, 30.5], steps: [{ wait: 1 }] }, { onSession: (x) => { session = x; } });
  const get = (id) => getEntity(session.state, id);
  const hero = () => get('hero');
  const [ex, ey] = WAYS[to].end;
  const left = () => Math.hypot(hero().position.x / 2 - ex, hero().position.z / 2 - ey);
  const star = () => {
    const list = storyStars({ data, profile: session.profile, state: session.state, session, mapData: session.map, groundY: () => 0, top: (id) => (get(id) ? 3 : null) });
    return list.find((m) => m.main) ?? list[0] ?? null;
  };
  const got = { t: 0, rode: null, offs: [], silent: 0, stop: 0, presses: 0, taps: 0, lines: [] };
  let quiet = 0;
  let still = 0;
  let idle = 9;
  let from = { ...hero().position };
  session.listen((e) => {
    if ((e.type === 'open' && e.textKey) || e.type === 'clue') {
      got.lines.push([+got.t.toFixed(0), e.textKey]);
      quiet = 0;
    }
  });
  let was = false;
  while (got.t < 400 && left() > NEAR) {
    const screen = session.screen;
    if (['dialogue', 'say'].includes(screen)) session.command({ type: 'next' });
    else if (screen) session.command({ type: 'close' });
    const n = Math.round(got.t / STEP);
    if (hands === 'star') {
      idle = hero().route ? 0 : idle + STEP;
      const m = idle > 0.8 && !screen ? star() : null;
      if (m) {
        session.command({ type: 'tap', target: { ground: { x: m.x, y: m.y, h: 3, thing: false, object: null, goal: true } } });
        got.taps += 1;
        idle = 0;
      }
      // The child presses the big button again and again (#201: every 1.5 seconds).
      if (n % Math.round(1.5 / STEP) === 0 && session.action()) {
        session.command({ type: 'hands', id: session.action().id });
        got.presses += 1;
      }
    } else {
      const m = star();
      const c = hero().position;
      const d = m ? Math.hypot(m.x * 2 - c.x, m.y * 2 - c.z) : 0;
      if (m && d > 1) session.command({ type: 'move', dx: (m.x * 2 - c.x) / d, dz: (m.y * 2 - c.z) / d, strength: 1, run: true });
    }
    session.step();
    session.events();
    got.t += STEP;
    quiet += STEP;
    got.silent = Math.max(got.silent, quiet);
    const p = hero().position;
    if (Math.hypot(p.x - from.x, p.z - from.z) > 1) {
      from = { ...p };
      still = 0;
    } else if (!session.screen) {
      still += STEP;
      got.stop = Math.max(got.stop, still);
    }
    const on = Boolean(hero().riding);
    if (on && got.rode === null) got.rode = got.t;
    if (was && !on) got.offs.push({ t: +got.t.toFixed(1), left: +left().toFixed(0), screen: session.screen });
    was = on;
  }
  return { ...got, left: left(), on: was };
}

for (const grade of [0, 2]) {
  for (const to of Object.keys(WAYS)) {
    for (const hands of ['star', 'stick']) {
      test(`grade ${grade}, to ${to}, ${hands === 'star' ? 'the star and presses of the big button' : 'the stick only'}: on Nghé, with no silence and no stop`, async (t) => {
        const g = await play(grade, to, hands);
        t.diagnostic(`ride: grade ${grade}, ${to}, ${hands}: ${g.t.toFixed(0)} s, on Nghé at ${g.rode?.toFixed(0)} s, longest silence ${g.silent.toFixed(0)} s, longest stop ${g.stop.toFixed(1)} s, ${g.taps} taps, ${g.presses} presses`);
        assert.deepEqual(g.offs.filter((o) => o.left > 20), [], 'she never sets the child down on the way');
        assert.ok(g.left <= NEAR, `the hero is at the end of the way: ${g.left.toFixed(0)} cells`);
        assert.ok(g.rode !== null && g.rode < 12, `on Nghé after ${g.rode} seconds`);
        assert.ok(g.silent <= 30, `silent for ${g.silent.toFixed(0)} seconds`);
        assert.ok(g.stop <= 1, `no move for ${g.stop.toFixed(1)} seconds`);
      });
    }
  }
}

async function stand(at, flags) {
  let session = null;
  await runHeadless({ name: 'ride-201b', profile: { name: 'An', grade: 0, lang: 'vi', seed: 7, flags }, clock: 480, at, steps: [{ wait: 1 }] }, { onSession: (x) => { session = x; } });
  const get = (id) => getEntity(session.state, id);
  const steps = (s, each = () => {}) => {
    for (let i = 0; i < s / STEP; i++) {
      each();
      session.step();
      session.events();
    }
  };
  const mount = () => {
    Object.assign(get('friend:nghe').position, { x: get('hero').position.x, z: get('hero').position.z });
    session.command({ type: 'ride', mount: 'friend:nghe' });
    steps(0.2);
    assert.equal(get('hero').riding, 'friend:nghe', 'on Nghé');
  };
  return { session, get, steps, mount };
}

test('on a long way the button makes Nghé run, and a tap on Nghé makes it "get off"', async () => {
  const { session, get, steps, mount } = await stand(['phu-dong', 82.5, 30.5], WON);
  mount();
  assert.equal(session.action()?.act, 'gallop');
  session.command({ type: 'hands', id: session.action().id });
  steps(0.2);
  assert.ok(get('hero').riding && get('hero').rush > 0, `she runs faster: ${get('hero').riding}, ${get('hero').rush}`);
  session.command({ type: 'pet', id: 'friend:nghe' });
  steps(0.2);
  assert.equal(session.action()?.act, 'ride-off');
  session.command({ type: 'hands', id: session.action().id });
  steps(0.2);
  assert.ok(!get('hero').riding, 'the child is on foot');
});

test('a child who was on Nghé before a talk is on Nghé after it', async () => {
  const { session, get, steps, mount } = await stand(['phu-dong', 33, 27.5], WON);
  mount();
  session.command({ type: 'tap', target: { person: 'npc:elder' } });
  steps(3);
  const a = session.action();
  assert.equal(a?.act, 'talk');
  session.command({ type: 'hands', id: a.id });
  steps(0.5);
  assert.ok(session.screen, 'the talk is open');
  for (let i = 0; i < 30 && session.screen; i++) {
    session.command({ type: ['dialogue', 'say'].includes(session.screen) ? 'next' : 'close' });
    steps(0.3);
  }
  steps(2);
  assert.equal(get('hero').riding, 'friend:nghe');
});

test('the walker knows the shorter side of a tree, and takes a house for a wall', () => {
  const land = (blocked) => ({ isBlocked: (x, y) => blocked.some(([x0, y0, x1, y1]) => x >= x0 && x <= x1 && y >= y0 && y <= y1) });
  const down = { x: 0, y: 1 };
  // A tree of one block in front, a little to the right: the way is on the left, and the other way round.
  const left = sideOf(5.2, 4.6, down, land([[5, 5, 5, 5]]));
  const right = sideOf(5.8, 4.6, down, land([[5, 5, 5, 5]]));
  assert.ok(left && right && left === -right, `the sides: ${left}, ${right}`);
  assert.equal(sideOf(5.5, 4.6, down, land([[0, 5, 12, 6]])), 0, 'a house');
});
