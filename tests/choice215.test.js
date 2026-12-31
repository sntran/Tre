// The button never knows the number (#215): it offers the kind of the thing, and the child chooses which one and says
// when it is enough. After two tries that did not fit, or twelve presses with nothing new, the help shows the way, and
// a try with the help is no right first try.
import test from 'node:test';
import assert from 'node:assert/strict';
import { runHeadless } from './story-run.js';
import { STEP } from './restless.js';
import { load } from './helpers.js';
import { getEntity } from '../src/core/world/state.js';
import { playMasher } from '../tools/robot/masher.mjs';
import { GUIDE_FAILS, GUIDE_PRESSES, GUIDE_HINT } from '../src/core/guide.js';

const vi = load('i18n/vi.json');

async function at(story) {
  let session = null;
  const heard = [];
  const failures = await runHeadless(story, { onSession: (x) => { session = x; x.listen((e) => heard.push(e)); } });
  assert.deepEqual(failures, []);
  const run = (sec, until = () => false) => {
    for (let i = 0; i < sec / STEP && !until(); i++) {
      if (session.screen) session.command({ type: session.screen === 'dialogue' || session.screen === 'say' ? 'next' : 'close' });
      session.step();
      session.events();
    }
  };
  const press = (sec = 1.5) => { session.command({ type: 'hands', id: session.action()?.id }); run(sec); };
  const tap = (target, sec = 2) => { session.command({ type: 'tap', target }); run(sec); };
  return { s: session, heard, run, press, tap };
}
// Lay a plank of a size on the gap, as a child does: a tap on it, and presses.
async function lay(h, size) {
  const id = getEntity(h.s.state, 'zone:bridge-pile').zone.items.find((x) => getEntity(h.s.state, x).item.size === size);
  h.tap({ thing: id });
  h.press();
  h.run(4, () => h.s.carried());
  h.press();
  h.run(5, () => !h.s.carried());
  h.run(1.5);
}
const bridge = (grade) => ({
  name: 'choice-bridge', profile: { name: 'An', grade, lang: 'vi', seed: 7, flags: { 'intro.seen': true, 'trial.fisher.done': true } }, clock: 540, at: ['phu-dong', 46, 61],
  steps: [{ until: { event: 'open', with: { screen: 'dialogue' }, timeout: 5 } }, { read: true }, { wait: 1 }],
});

test('the help: two tries that did not fit, or twelve presses with nothing new', () => {
  assert.deepEqual([GUIDE_FAILS, GUIDE_PRESSES], [2, 12]);
  assert.ok(GUIDE_HINT > 0);
});

test('the bridge: at a rest that nothing fits, the child takes any plank back, also the first one, and the others close up', async () => {
  const h = await at(bridge(2));
  const gap = () => getEntity(h.s.state, 'zone:bridge-gap').zone;
  for (const size of [5, 4]) await lay(h, size);
  assert.equal(gap().items.length, 2);
  const [first, second] = gap().items;
  h.tap({ thing: first }, 4);
  assert.deepEqual([h.s.action()?.act, h.s.action()?.target], ['pick', first]);
  h.press(3);
  assert.equal(h.s.carried()?.id ?? getEntity(h.s.state, 'hero').hands.holds, first);
  assert.deepEqual(gap().items, [second]);
  h.run(2);
  assert.ok(Math.abs(getEntity(h.s.state, second).position.z - gap().from) < 0.6, 'the second plank is at the start of the gap now');
});

test('the bridge: on a full gap the button still offers a plank, and that plank is left over; a tap on the gap tries the bridge', async () => {
  const f = await at(bridge(2));
  for (const size of [4, 4, 4]) await lay(f, size);
  assert.equal(f.s.action()?.act, 'pick', 'the button does not say that it is enough');
  await lay(f, 5);
  assert.ok(f.heard.some((e) => e.type === 'call' && e.key === 'world.bridge.full'), 'the plank is left over');
  f.run(6);
  f.tap({ thing: getEntity(f.s.state, 'zone:bridge-gap').zone.items[0] }, 8);
  assert.ok(f.heard.some((e) => e.type === 'solid'), 'the bridge holds');
  const r = await playMasher('bridge', 0, { seed: 1, minutes: 6 });
  assert.ok(r.done && r.try && !r.try.right);
  assert.equal(vi['mentor.bridge.rest'], 'Chỗ trống còn dài {n}. Cháu muốn đổi tấm nào thì chạm vào tấm đó.');
  const helped = r.heard.filter((e) => e.type === 'skill' && !e.predict && e.solved);
  assert.ok(helped.length > 0 && helped.every((e) => e.first === false), 'a success with the help is no first try');
});

test('the cart: the button takes the nearest stone, whatever its size, and goes on after the right count', async () => {
  const story = load('tests/stories/event-cart.json');
  const h = await at({ ...story, profile: { ...story.profile, grade: 3 }, steps: story.steps.slice(0, 5) });
  const tz = getEntity(h.s.state, 'zone:trial-event-cart').zone;
  const place = () => getEntity(h.s.state, 'zone:event-cart-place').zone.items.reduce((n, id) => n + getEntity(h.s.state, id).item.size, 0);
  let most = 0;
  for (let i = 0; i < 40 && !h.heard.some((e) => e.type === 'skill' && !e.predict); i++) {
    h.press(2.5);
    most = Math.max(most, place());
  }
  const first = h.heard.find((e) => e.type === 'skill' && !e.predict);
  assert.ok(first, 'a try');
  assert.ok(most > tz.need || !first.solved, `the presses went over ${tz.need}: ${most}`);
  assert.ok(!h.heard.some((e) => e.type === 'open' && /^event\.cart\.put\.(enough|over)$/.test(e.textKey ?? '')), 'no "Đủ rồi!" before the first try');
});

test('the river: the voice says the rules and what is on each side; the next move comes only after two tries that did not fit, or after a wave', async () => {
  const r = await playMasher('ferry', 2, { seed: 1, minutes: 6 });
  const said = r.heard.filter((e) => e.type === 'open' && /^puzzle\.ferry/.test(e.textKey ?? '')).map((e) => e.textKey);
  const next = said.findIndex((k) => /^puzzle\.ferry\.(next|hint)/.test(k));
  assert.ok(next > 0, said.join(', '));
  const before = said.slice(0, next);
  const tries = before.filter((k) => /\.(chase|peck|all|all\.two)$/.test(k)).length;
  assert.ok(tries >= 2, before.join(', '));
  assert.ok(before.includes('puzzle.ferry.sides'), before.join(', '));
  // A child who chooses each move with a finger and needs no help is right at the first try.
  const story = load('tests/stories/ferry-k.json');
  const h = await at({ ...story, profile: { ...story.profile, grade: 2 }, steps: [] });
  h.run(18);
  const boat = () => getEntity(h.s.state, 'ferry:pz');
  for (const t of ['chicken', null, 'dog', 'chicken', 'rice', null, 'chicken']) {
    const p = boat().position;
    if (t) { h.tap({ thing: `pz:${t}` }, 4); h.press(); }
    h.tap({ ground: { x: p.x / 2, y: p.z / 2, h: 0, thing: false, object: 'ferry:pz' } }, 3);
    h.press(1);
    h.run(12, () => boat()?.ferry.state === 'wait');
    h.run(1);
  }
  const end = h.heard.find((e) => e.type === 'riddle' && e.id === 'ferry');
  assert.ok(end?.first, JSON.stringify(end));
  const lines = h.heard.filter((e) => e.type === 'open').map((e) => e.textKey ?? '');
  assert.ok(!lines.some((k) => /^puzzle\.ferry\.(next|hint)/.test(k)), lines.filter((k) => /ferry/.test(k)).join(', '));
});

test('the bridge: the line "enough" comes after the first plank, and one more time when the gap is full and the child waits five seconds (#230)', async () => {
  const f = await at(bridge(2));
  const said = () => f.heard.filter((e) => /bridge\.enough$/.test(e.textKey ?? '')).length;
  await lay(f, 4);
  assert.equal(said(), 1, 'after the first plank');
  f.run(8);
  assert.equal(said(), 1, 'the gap is not full: no second time');
  for (const size of [4, 4]) await lay(f, size);
  f.run(2);
  assert.equal(said(), 1, 'the child has five seconds');
  f.run(6);
  assert.equal(said(), 2, 'and then the line comes one more time');
  f.run(25);
  assert.equal(said(), 2, 'and never again');
});
