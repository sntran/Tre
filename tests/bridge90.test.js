// The bridge of the play test of #85 to #89 (#90): no dead end when no plank fits the rest of the
// gap, no count of a wrong row, planks on the gap that look like planks, the rows of the guess
// beside the gap, and a demonstration with a gap of its own.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { runHeadless } from './story-run.js';
import { getEntity, query } from '../src/core/world/state.js';

const profile = (flags) => ({ name: 'An', grade: 2, lang: 'vi', seed: 7, flags: { 'intro.seen': true, ...flags } });
const open = { 'trial.fisher.done': true };
const start = [
  { until: { event: 'open', with: { screen: 'dialogue' }, timeout: 5 } },
  { read: true },
  { wait: 1 },
];
const plank = (size) => [
  { press: { plank: size } },
  { until: { event: 'pick', timeout: 20 } },
  { press: { screenOf: 'bridge-gap' } },
];

// #215 (answer 150): at the first rest that nothing fits, the fisher says only how long the empty part is, and the child
// chooses the plank that goes back, any one of them. The second time, the last plank glows, and a press takes it back.
test('5 and 5 on a gap of 12: the length of the rest first, a tap takes a plank back; the second time the last plank glows, and a press takes it back', async () => {
  let s = null;
  const lines = [];
  const cues = [];
  const picks = [];
  const atPick = []; // what the child heard and saw before each take-back
  const failures = await runHeadless({
    name: 'bridge-stuck', profile: profile(open), clock: 540, at: ['phu-dong', 46, 61],
    steps: [
      ...start,
      { press: { guess: 3 } },
      { until: { event: 'guess', timeout: 3 } },
      { wait: 2 },
      ...plank(5), { until: { event: 'put', timeout: 20 } }, { wait: 1.5 },
      ...plank(5), { until: { event: 'stuck', timeout: 20 } }, { wait: 2 },
      { press: { on: 'bridge-gap' } },
      { until: { event: 'pick', timeout: 10 } },
      { wait: 1 },
      { expect: [{ zone: 'bridge-gap', planks: 1 }] },
      { press: { screenOf: 'bridge-gap' } }, { until: { event: 'stuck', timeout: 20 } }, { wait: 2 },
      // With empty hands at the edge, a press takes the last plank back (no tap on it).
      { press: true },
      { until: { event: 'pick', timeout: 10 } },
      { wait: 1 },
      { expect: [{ zone: 'bridge-gap', planks: 1 }] },
      // The plank goes back to the pile; then a 4 and a 3 finish the gap.
      { press: { screenOf: 'bridge-pile' } },
      { until: { event: 'put', timeout: 20 } }, { wait: 1 },
      ...plank(4), { until: { event: 'put', timeout: 20 } }, { wait: 1 },
      ...plank(3), { until: { event: 'put', timeout: 20 } }, { wait: 1 },
      { press: { screenOf: 'bridge-gap' } },
      { until: { event: 'solid', timeout: 20 } },
    ],
  }, {
    onSession: (x) => {
      s = x;
      x.listen((e) => {
        if (e.type === 'open') lines.push(e.textKey);
        if (e.type === 'cue') cues.push(e.ids);
        if (e.type === 'pick') picks.push(e.from);
        if (e.type === 'pick' && e.from === 'bridge-gap') atPick.push({ lines: [...lines], cues: [...cues] });
      });
    },
  });
  assert.deepEqual(failures, []);
  const [first, second] = atPick;
  assert.ok(first.lines.includes('mentor.bridge.rest'), `the length of the empty part: ${first.lines.join(', ')}`);
  assert.ok(!first.lines.includes('mentor.bridge.stuck'), 'the first time, no line about the plank to take back');
  assert.ok(!first.cues.some((ids) => ids.length === 1 && /plank/.test(ids[0])), `the first time, no plank glows: ${JSON.stringify(first.cues)}`);
  assert.ok(second.lines.includes('mentor.bridge.stuck'), `the line of the take-back: ${second.lines.join(', ')}`);
  assert.ok(!lines.includes('mentor.bridge.shorter'), 'no line of a shorter plank');
  assert.ok(second.cues.some((ids) => ids.length === 1 && /plank/.test(ids[0])), `the last plank glows: ${JSON.stringify(cues)}`);
  assert.deepEqual(picks.slice(2, 4), ['bridge-gap', 'bridge-gap'], `the tap and then the press took the plank back from the gap: ${picks.join(', ')}`);
  assert.ok(!getEntity(s.state, 'zone:bridge-gap').zone.stuck, 'the gap is not stuck after the take-back');
});

test('3, 4, and 4 leave a rest of 1: the length of the rest comes at once; after a 5 the line of the take-back comes, and the plank before it glows', async () => {
  let s = null;
  const lines = [];
  const cues = [];
  const failures = await runHeadless({
    name: 'bridge-stuck-long', profile: profile(open), clock: 540, at: ['phu-dong', 46, 61],
    steps: [
      ...start,
      { press: { guess: 3 } },
      { until: { event: 'guess', timeout: 3 } },
      { wait: 2 },
      ...plank(3), { until: { event: 'put', timeout: 20 } }, { wait: 1.5 },
      ...plank(4), { until: { event: 'put', timeout: 20 } }, { wait: 1.5 },
      ...plank(4), { until: { event: 'stuck', timeout: 20 } }, { wait: 3 },
      ...plank(5), { until: { event: 'long', timeout: 20 } },
      { until: { event: 'float', timeout: 20 } },
      { wait: 6 },
    ],
  }, {
    onSession: (x) => {
      s = x;
      x.listen((e) => {
        if (e.type === 'open') lines.push(e.textKey);
        if (e.type === 'cue') cues.push(e.ids);
      });
    },
  });
  assert.deepEqual(failures, []);
  const stuck = lines.filter((k) => k === 'mentor.bridge.stuck').length;
  assert.equal(lines.filter((k) => k === 'mentor.bridge.rest').length, 1, `the length of the rest at the put: ${lines.join(', ')}`);
  assert.equal(stuck, 1, `the line of the take-back after the count: ${lines.join(', ')}`);
  assert.ok(lines.indexOf('mentor.bridge.rest') < lines.indexOf('mentor.bridge.stuck'), 'the length first');
  assert.ok(!lines.includes('mentor.bridge.shorter'), 'no line of a shorter plank');
  const gap = getEntity(s.state, 'zone:bridge-gap').zone;
  assert.equal(gap.items.length, 3);
  assert.equal(gap.stuck, gap.items.at(-1), 'the last plank on the gap is the plank to take back');
  assert.deepEqual(cues.filter((ids) => ids.length).at(-1), [gap.items.at(-1)], 'the last plank glows');
});

test('after a second plank that is too long, only the planks that fit the rest glow', async () => {
  let s = null;
  const cues = [];
  const lines = [];
  const failures = await runHeadless({
    name: 'bridge-fit', profile: profile(open), clock: 540, at: ['phu-dong', 46, 61],
    steps: [
      ...start,
      { press: { guess: 3 } },
      { until: { event: 'guess', timeout: 3 } },
      { wait: 2 },
      ...plank(4), { until: { event: 'put', timeout: 20 } }, { wait: 1.5 },
      ...plank(5), { until: { event: 'put', timeout: 20 } }, { wait: 1.5 },
      ...plank(4), { until: { event: 'long', timeout: 20 } },
      { until: { event: 'float', timeout: 20 } },
      { wait: 6 },
      ...plank(4), { until: { event: 'long', timeout: 20 } },
      { until: { event: 'float', timeout: 20 } },
      { wait: 6 },
    ],
  }, {
    onSession: (x) => {
      s = x;
      x.listen((e) => {
        if (e.type === 'open') lines.push(e.textKey);
        if (e.type === 'cue') cues.push(e.ids);
      });
    },
  });
  assert.deepEqual(failures, []);
  assert.ok(lines.includes('mentor.bridge.shorter'), lines.join(', '));
  const glow = cues.filter((ids) => ids.length).at(-1) ?? [];
  assert.ok(glow.length > 0, 'some planks glow');
  for (const id of glow) assert.equal(getEntity(s.state, id).item.size, 3, `only the planks of 3 fit a rest of 3: ${id}`);
});

test('a plank that is too long gets no count and no gold; the count and the gold come when the row fits (#210)', async () => {
  const said = [];
  const gold = [];
  const lines = [];
  let s = null;
  let solid = -1;
  const failures = await runHeadless({
    name: 'bridge-count-right', profile: profile(open), clock: 540, at: ['phu-dong', 46, 61],
    steps: [
      ...start,
      { press: { guess: 3 } },
      { until: { event: 'guess', timeout: 3 } },
      { wait: 3 },
      ...plank(4), { until: { event: 'put', timeout: 20 } }, { wait: 1.5 },
      ...plank(4), { until: { event: 'put', timeout: 20 } }, { wait: 1.5 },
      ...plank(5), { until: { event: 'long', timeout: 20 } }, { wait: 0.5 },
      { expect: [{ entity: 'why:bridge-gap:over', look: 'over-1' }] },
      { until: { event: 'float', timeout: 20 } },
      { wait: 3 },
      ...plank(4), { until: { event: 'put', timeout: 20 } }, { wait: 1 },
      { press: { screenOf: 'bridge-gap' } },
      { until: { event: 'solid', timeout: 30 } },
      { wait: 12 },
    ],
  }, {
    onSession: (x) => {
      s = x;
      x.listen((e) => {
        if (e.type === 'open') lines.push([e.textKey, e.params?.n?.key]);
        if (e.type === 'open' && /^num\./.test(e.textKey ?? '')) said.push(e.textKey);
        if (e.type === 'solid') solid = said.length;
        if (e.type === 'cue' || e.type === 'open') gold.push([solid >= 0, query(s.state, 'position').filter((q) => q.look === 'unit-glow').length]);
      });
    },
  });
  assert.deepEqual(failures, []);
  assert.deepEqual(lines.find(([k]) => k === 'world.bridge.long'), ['world.bridge.long', 'num.4'], 'the fisher says how long the rest is');
  assert.equal(solid, 0, `no count before the row fits: ${said.join(' ')}`);
  assert.ok(gold.every(([right, n]) => right || n === 0), 'no gold before the row fits');
  assert.deepEqual(said, Array.from({ length: 12 }, (_, i) => `num.${i + 1}`), 'the count of the right row');
  assert.equal(Math.max(...gold.map(([, n]) => n)), 12, 'each unit of the right row is gold');
  const { figureOf, thingLook } = await import('../src/world/figures.js');
  assert.ok(figureOf(thingLook('over-2')).parts.every((p) => p.color === 'vermilion'), 'the part that is too long is red');
});

test('the rows of the guess lie beside the gap; at the foot of a row it glows, the person says it, and the check chooses it', async () => {
  let s = null;
  const lines = [];
  const cues = [];
  const run = (steps) => runHeadless({ name: 'bridge-rows', profile: profile(open), clock: 540, at: ['phu-dong', 46, 61], steps: [...start, ...steps] }, {
    onSession: (x) => {
      s = x;
      lines.length = 0;
      x.listen((e) => {
        if (e.type === 'open') lines.push([e.textKey, e.params?.n?.key]);
        if (e.type === 'cue') cues.push(e.ids);
      });
    },
  });
  assert.deepEqual(await run([]), []);
  const { foot } = getEntity(s.state, 'guess:bridge-gap:2').guess;
  // The hero of the start is at 46, 61 of the map of Phù Đổng.
  const hero = getEntity(s.state, 'hero').position;
  // A walk to the ground beside the foot of a row (a tap on the row itself is the guess at once, #210).
  const failures = await run([
    { tap: { cell: [46 + (foot.x - hero.x) / 2 - 0.7, 61 + (foot.z - hero.z) / 2] } },
    { until: { event: 'open', with: { textKey: 'mentor.bridge.row' }, timeout: 20 } },
    { wait: 1 },
    { press: true },
    { until: { event: 'guess', timeout: 5 } },
  ]);
  assert.deepEqual(failures, []);
  const row = lines.find(([k]) => k === 'mentor.bridge.row');
  assert.deepEqual(row, ['mentor.bridge.row', 'num.2'], 'the person says the row before the check');
  assert.ok(cues.some((ids) => ids.length === 1 && ids[0] === 'guess:bridge-gap:2'), `the row glows: ${JSON.stringify(cues)}`);
  assert.equal(getEntity(s.state, 'zone:bridge-gap').zone.guess, 2, 'the check chooses that row');
});

test('a touch on a row is the guess at once: while the talk is open, and with a plank in the hands; the fisher answers it (#210)', async () => {
  for (const steps of [
    // In the second line of the talk ("Đây là ván"): the talk ends, and the guess stands.
    [{ until: { event: 'open', with: { screen: 'dialogue' }, timeout: 5 } }, { do: { type: 'next' } }, { wait: 0.3 }, { tap: { guess: 4 } }],
    [...start, { press: { plank: 4 } }, { until: { event: 'pick', timeout: 20 } }, { tap: { guess: 4 } }],
  ]) {
    let s = null;
    const lines = [];
    const failures = await runHeadless({ name: 'bridge-touch-row', profile: profile(open), clock: 540, at: ['phu-dong', 46, 61], steps: [...steps, { wait: 0.3 }] }, {
      onSession: (x) => {
        s = x;
        x.listen((e) => { if (e.type === 'open') lines.push([e.textKey, e.params?.n?.key]); });
      },
    });
    assert.deepEqual(failures, []);
    assert.equal(s.screen, null, 'no talk is open');
    assert.equal(getEntity(s.state, 'zone:bridge-gap').zone.guess, 4);
    assert.deepEqual(lines.at(-1), ['mentor.bridge.guessed', 'num.4'], JSON.stringify(lines));
  }
});

test('the demonstration puts its planks across a small gap of its own length between two stones, on land beside the child', async () => {
  let s = null;
  const seen = new Map();
  const failures = await runHeadless({
    name: 'bridge-demo-gap', profile: profile(open), clock: 540, at: ['phu-dong', 46, 61],
    steps: [
      ...start,
      { press: { guess: 3 } },
      { until: { event: 'guess', timeout: 3 } },
      { wait: 2 },
      ...plank(4), { until: { event: 'put', timeout: 20 } }, { wait: 1.5 },
      ...plank(4), { until: { event: 'put', timeout: 20 } }, { wait: 1.5 },
      ...plank(5), { until: { event: 'long', timeout: 20 } },
      { until: { event: 'float', timeout: 20 } },
      { wait: 6 },
      ...plank(3), { until: { event: 'put', timeout: 20 } }, { wait: 1 },
      { press: { screenOf: 'bridge-gap' } },
      { until: { event: 'float', timeout: 30 } },
      { wait: 14 },
    ],
  }, {
    onSession: (x) => {
      s = x;
      x.listen(() => {
        for (const d of query(x.state, 'demo', 'position')) if (!seen.has(d.id)) seen.set(d.id, { look: d.look, ...d.position });
      });
    },
  });
  assert.deepEqual(failures, []);
  const all = [...seen.values()];
  const gap = all.find((d) => /^demo-gap-\d+$/.test(d.look));
  assert.ok(gap, `a gap of the demonstration: ${all.map((d) => d.look).join(', ')}`);
  const n = Number(gap.look.split('-').at(-1));
  const planks = all.filter((d) => /^plank-\d+$/.test(d.look));
  assert.ok(planks.length >= 2, 'planks of the demonstration');
  const sum = planks.reduce((a, p) => a + Number(p.look.split('-')[1]), 0);
  assert.equal(sum, n, 'the planks fill the gap exactly');
  for (const p of planks) {
    assert.equal(p.x, gap.x, 'the planks lie across the gap');
    assert.ok(p.z >= gap.z && p.z < gap.z + n, 'each plank starts in the gap');
  }
  const env = s.env;
  for (let z = gap.z - 2; z <= gap.z + n + 2; z += 2) assert.notEqual(env.groundAt(gap.x, z), 'water', 'the gap of the demonstration is on land');
});
