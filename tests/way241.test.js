// There is always a way (#241): a child left the way to the fisher, jumped in the river at the bridge, and then no face was at
// the edge of the screen, the big button was empty, and the hand said "Cháu thử trước đã, để xem nào." with nobody there.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runHeadless } from './story-run.js';
import { getEntity } from '../src/core/world/state.js';

const load = (f) => JSON.parse(readFileSync(new URL(`../${f}`, import.meta.url)));
const STEP = 1 / 30;

async function open(name, steps) {
  const raw = load(`tests/stories/${name}.json`);
  const events = [];
  let s;
  await runHeadless({ ...raw, steps: raw.steps.slice(0, steps) }, { onSession: (x) => { s = x; x.listen((e) => events.push(e)); } });
  const run = (t) => { for (let i = 0; i < t / STEP; i++) { s.step(); s.events(); } };
  return { s, events, run, hero: getEntity(s.state, 'hero') };
}
const AT_BRIDGE = { dx: 30, dz: 0 }; // from the place of the fisher, half blocks: the side of the river at the gap

async function atBridge() {
  const g = await open('trial-fisher', 4);
  Object.assign(g.hero.position, { x: g.hero.position.x + AT_BRIDGE.dx, z: g.hero.position.z + AT_BRIDGE.dz });
  delete g.hero.route;
  g.run(0.3);
  return g;
}

test('at the gap of the bridge the faces of the way come after five touches with no act', async () => {
  const g = await atBridge();
  g.s.command({ type: 'tap', target: { ground: { x: g.hero.position.x / 2, y: g.hero.position.z / 2 } } });
  g.run(0.1);
  assert.equal(g.s.taskHere(), 'bridge', 'the bridge is the work here');
  for (let k = 0; k < 5; k++) {
    g.s.command({ type: 'tap', target: { ground: { x: g.hero.position.x / 2, y: g.hero.position.z / 2 } } });
    g.run(0.3);
  }
  assert.equal(g.s.taskHere(), null, 'the faces show');
});

test('at the gap of the bridge the faces of the way come after eight seconds of standing still', async () => {
  const g = await atBridge();
  g.run(1);
  assert.equal(g.s.taskHere(), 'bridge');
  g.run(8);
  assert.equal(g.s.taskHere(), null, 'the faces show');
});

test('the hand with nobody near shows the way, and no voice says "try first"', async () => {
  const g = await atBridge();
  const fisher = getEntity(g.s.state, 'npc:fisher');
  Object.assign(fisher.position, { x: g.hero.position.x - 60, z: g.hero.position.z });
  fisher.schedule.scene = { x: fisher.position.x, z: fisher.position.z, until: g.s.state.tick + 9999 };
  g.run(0.1);
  assert.ok(g.s.canWave);
  const from = g.events.length;
  g.s.command({ type: 'wave' });
  g.run(1);
  const after = g.events.slice(from);
  assert.ok(after.some((e) => e.type === 'way'), 'the way');
  assert.ok(!after.some((e) => /tryFirst/.test(e.textKey ?? '') || e.type === 'mentor'), 'no help of a person who is not there');
  assert.equal(g.s.taskHere(), null, 'and the faces show');
});

test('far from each work, a child who stands still for eight seconds gets the hand, and the hand shows the way', async () => {
  const g = await open('trial-fisher', 4);
  Object.assign(g.hero.position, { x: g.hero.position.x - 60 });
  g.run(0.3);
  assert.equal(Boolean(g.s.canWave), false, 'no hand at once');
  g.run(8.5);
  assert.ok(g.s.canWave, 'the hand');
  const from = g.events.length;
  g.s.command({ type: 'wave' });
  g.run(0.5);
  assert.ok(g.events.slice(from).some((e) => e.type === 'way'));
});

test('at a work whose person is there, the hand still helps', async () => {
  const g = await open('trial-scholar', 5);
  const from = g.events.length;
  g.run(1);
  g.s.command({ type: 'wave' });
  g.run(1);
  const after = g.events.slice(from);
  assert.ok(after.some((e) => e.type === 'mentor'), 'the teacher answers');
  assert.ok(!after.some((e) => e.type === 'way'));
});

test('the view says the way aloud, and the face of the next step pulses', () => {
  const village = readFileSync(new URL('../src/ui/village.js', import.meta.url), 'utf8');
  assert.match(village, /case 'way': \{[^}]+starPulse = \{ id: null, way:[^}]+\};\s+sayStar\(m, true\);/);
});
