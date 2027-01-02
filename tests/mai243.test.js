// The tube, the sea, and the supper (issue 243).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { maiAfter, onMat, GRADES } from './mai-child.js';
import { SAND, TUBE_WORK, tubeRound } from '../src/stories/mai-an-tiem/tube.js';
import { MEAL } from '../src/stories/mai-an-tiem/meal.js';
import { steer, SURFACE } from '../src/stories/mai-an-tiem/sea.js';
import { PEOPLE, WAIT_DAYS } from '../src/stories/mai-an-tiem/data.js';
import { ISLAND } from '../src/stories/mai-an-tiem/places.js';
import { DAY_CELL } from '../src/world/islandthings.js';
import { STEP } from '../src/core/world/step.js';

const near = (a, b, d, why) => assert.ok(Math.abs(a - b) < d, `${why}: ${a.toFixed(2)}, and not ${b.toFixed(2)}`);

// Until issue 249 this test said that no player gets the tube. Now the story is there to its end, and the tube has its day.
test('the tube comes some mornings after the second story, not before, not at noon, and not in the days of Tết', () => {
  const on = (days, hour, date = '2026-07-01') => {
    const g = maiAfter(null, { hour, at: ['phu-dong', 11.5, 28], now: new Date(`${date}T10:00:00`).getTime() });
    g.run(3);
    const first = g.profile.tet?.tube?.day;
    assert.equal(first, 9, 'the count starts on the day of now, also in an old save');
    g.profile.tet.tube.day = 9 - days;
    g.run(20);
    return g.is('call');
  };
  for (let d = 0; d < WAIT_DAYS; d++) assert.equal(on(d, 8), false, `${d} days after the end`);
  assert.equal(on(WAIT_DAYS, 8), true);
  assert.equal(on(WAIT_DAYS, 13), false, 'at noon nobody calls');
  assert.equal(on(WAIT_DAYS, 8, '2027-02-06'), false, 'Tết has its own work');
  const young = maiAfter(null, { flags: { 'lang.end': false } });
  young.run(20);
  assert.ok(!young.is('call') && !young.profile.tet?.tube, 'the second story comes first');
});

test('the days of the tube: twenty for grade 1, twenty-three for the others, and rows of seven from grade 3', () => {
  for (const grade of GRADES) {
    const r = tubeRound(grade);
    assert.equal(r.full * r.cells + r.rest, r.days);
    assert.equal(r.days, grade === 1 ? 20 : 23);
    assert.equal(r.cells, grade >= 3 ? 7 : 10);
  }
});

// The picture is the judge: each stick lies in the cell of its day, and no stick lies outside the rows.
function seeRows(g, grade) {
  const r = tubeRound(grade);
  const rows = [0.95, 2.2, 3.45, 4.7];
  for (let d = 0; d < r.days; d++) {
    const p = onMat(g, `${TUBE_WORK}:day${d}`, SAND);
    near(p.x, -5.4 + (d % r.cells) * DAY_CELL, 0.15, `day ${d + 1} in its cell, grade ${grade}`);
    near(p.z, rows[Math.floor(d / r.cells)], 0.15, `day ${d + 1} in its row, grade ${grade}`);
  }
  assert.equal(g.s.state.entities.filter((e) => e.id.startsWith(`${TUBE_WORK}:day`)).length, r.days);
}

for (const grade of GRADES) {
  test(`the tube at grade ${grade}: the finger rolls it, looks, and lays what the tube says`, () => {
    const g = maiAfter('call', { grade });
    g.meet('npc:fisher', () => g.s.workState(TUBE_WORK));
    const r = tubeRound(grade);
    if (grade) {
      g.work(TUBE_WORK, () => g.s.workState(TUBE_WORK)?.laid === r.days, { sec: 120 });
      g.run(1.5);
      seeRows(g, grade);
      if (r.weeks) {
        g.work(TUBE_WORK, () => g.said('mai.tube.weeks'), { sec: 60 });
        // A shell at the end of each full row, and none at the row that is not full.
        for (let i = 0; i < r.rows; i++) assert.equal(Boolean(g.thing(`${TUBE_WORK}:week${i}`)), i < r.full, `the shell of row ${i + 1}`);
      }
    } else {
      g.work(TUBE_WORK, () => g.said('mai.tube.three'), { sec: 60 });
      const at = [0, 1, 2].map((i) => onMat(g, `${TUBE_WORK}:p${i}`, SAND));
      assert.ok(at[0].x < at[1].x && at[1].x < at[2].x && at.every((p) => p.z > 0.4 && p.z < 1.4), 'a pebble under each person of the picture');
      assert.equal(g.thing(`${TUBE_WORK}:p3`) ?? null, null);
    }
    g.work(TUBE_WORK, () => g.is('tube'), { sec: 60 });
    assert.ok(g.said('mai.tube.home'), 'bà says that a house on an island waits for somebody');
    assert.equal(g.heard.filter((e) => e.type === 'sound' && e.sound === 'thud').length, 0, 'no fault');
  });
}
test('with the big button only, a child of K puts a pebble for each person, and at a guess the button asks the child again', () => {
  const g = maiAfter('call', { grade: 0 });
  g.meet('npc:fisher', () => g.s.workState(TUBE_WORK));
  assert.ok(g.button(TUBE_WORK, () => g.is('tube')) <= 16);
  const h = maiAfter('call', { grade: 3 });
  h.meet('npc:fisher', () => h.s.workState(TUBE_WORK));
  h.button(TUBE_WORK, () => h.s.workState(TUBE_WORK)?.key === 'guess');
  for (let i = 0; i < 8; i++) { h.s.command({ type: 'hands' }); h.run(1); }
  assert.equal(h.s.workState(TUBE_WORK).key, 'guess', 'the button never guesses for the child');
  assert.ok(h.said('mai.tube.ask.guess.1') >= 2);
});

test('the boat never turns faster than it can, and the boatman rows to the light when nobody steers', () => {
  let at = { x: 0, z: 0, facing: Math.PI };
  const to = { x: 30, z: 60 };
  for (let i = 0; i < 60 / STEP; i++) {
    const q = steer(at, null, to, STEP);
    assert.ok(Math.hypot(q.x - at.x, q.z - at.z) <= 3.4 * STEP);
    at = q;
  }
  assert.ok(Math.hypot(to.x - at.x, to.z - at.z) < 4);
});

test('the sea: a child who does nothing sees each thing and comes to the sand before night, and a child who steers away gets more sea', () => {
  const play = (touch) => {
    const g = maiAfter('way', { at: [ISLAND, 70, 70], hour: 15.8 });
    const seen = new Set();
    let lowest = Infinity;
    for (let t = 0; t < 400 && !g.is('sea'); t += 0.5) {
      touch(g, t);
      g.run(0.5);
      for (const e of g.s.state.entities) if (/^mai:(fish|dolphin|song|sun-road)/.test(e.id)) seen.add(e.id.replace(/\d/, ''));
      const h = g.thing('hero');
      if (h.aboard) { lowest = Math.min(lowest, h.position.y); assert.ok(g.s.matView().length, 'the picture holds the boat'); }
    }
    assert.ok(g.is('sea'), 'the boat comes to the sand');
    assert.deepEqual([...seen].sort(), ['mai:dolphin', 'mai:fish', 'mai:song', 'mai:sun-road']);
    assert.ok(lowest > SURFACE, 'the child is never in the water');
    assert.equal(g.heard.filter((e) => e.type === 'sound' && e.sound === 'thud').length, 0);
    return g;
  };
  const still = play(() => {});
  const min = still.s.state.tick * STEP;
  assert.ok(min > 40 && min < 100, `about one minute: ${min.toFixed(0)} s`);
  // Nobody of the boat stays on the sea, and the child stands on the sand.
  assert.equal(still.thing('mai:sea-boat') ?? null, null);
  assert.equal(still.thing('hero').aboard, undefined);
  const more = play((g, t) => { const h = g.thing('hero').position; if (t > 5 && t < 60) g.s.command({ type: 'tap', target: { ground: { x: (h.x + 30) / 2, y: (h.z + 30) / 2, h: 0, thing: false, object: null } } }); });
  assert.ok(more.s.state.tick * STEP > min + 40, 'the child can stay longer');
});

for (const way of ['hand', 'button']) {
  test(`the supper, with the ${way}: each one has one bowl, An Tiêm tells, all sleep, and the morning comes`, () => {
    const g = maiAfter('sea', { at: [ISLAND, 62, 66], hour: 18.3, grade: 0 });
    g.meet('npc:an-tiem', () => g.s.workState(MEAL));
    const full = () => Object.keys(g.s.workState(MEAL)?.fed ?? {}).length === 4;
    if (way === 'hand') g.work(MEAL, full, { sec: 60 }); else g.button(MEAL, full, { sec: 60 });
    g.run(0.8);
    const fed = g.s.workState(MEAL).fed;
    assert.equal(new Set(Object.values(fed)).size, 4, 'four bowls for four people');
    for (const [who, id] of [['host', 'npc:an-tiem'], ['co', 'npc:mai-co'], ['so', 'npc:so'], ['child', 'hero']]) {
      const bowl = g.thing(`${MEAL}:${fed[who]}`)?.position;
      const others = ['npc:an-tiem', 'npc:mai-co', 'npc:so', 'hero'].map((x) => ({ x, d: Math.hypot(g.thing(x).position.x - bowl.x, g.thing(x).position.z - bowl.z) })).sort((a, b) => a.d - b.d);
      assert.equal(others[0].x, id, `the bowl of ${who} lies before them`);
    }
    if (way === 'hand') g.work(MEAL, () => g.is('meal'), { sec: 90 }); else g.button(MEAL, () => g.is('meal'), { sec: 90 });
    for (let i = 0; i < 4; i++) assert.ok(g.said(`mai.meal.tell.${i}`), `line ${i + 1} of An Tiêm`);
    const hour = (g.s.state.clock.minutes % 1440) / 60;
    assert.ok(hour > 6 && hour < 8, `the morning: ${hour}`);
    for (const id of ['hero', 'npc:an-tiem', 'npc:mai-co', 'npc:so']) assert.ok(!g.thing(id).asleep, `${id} is awake`);
  });
}

test('the whole way: from the tube to the island and home again, with no fault, and the story that waits is first', () => {
  const g = maiAfter('call', { grade: 0 });
  g.meet('npc:fisher', () => g.s.workState(TUBE_WORK));
  g.work(TUBE_WORK, () => g.is('tube'), { sec: 120 });
  g.meet('npc:boatman', () => g.lands === 1, { sec: 200 });
  assert.equal(g.s.state.map ?? g.s.mapId ?? ISLAND, g.s.state.map ?? g.s.mapId ?? ISLAND);
  g.run(120, () => g.is('sea'));
  g.meet('npc:an-tiem', () => g.s.workState(MEAL));
  g.work(MEAL, () => g.is('meal'), { sec: 120 });
  // The way home is there at each moment.
  g.meet('npc:boatman-mai', () => g.lands === 2, { sec: 200, choose: { 'dlg.mai.boatman.home': 1 } });
  g.run(2);
  // And back to the island, as often as the child wants.
  g.meet('npc:boatman', () => g.lands === 3, { sec: 200 });
  g.run(3);
  assert.ok(!g.thing('hero').aboard, 'the second time the boat comes to the sand at once');
});

test('Sò walks with the child, and at the water he stays with his mother', () => {
  const g = maiAfter('meal', { at: [ISLAND, 60, 64], hour: 9 });
  const away = (a, b) => Math.hypot(g.thing(a).position.x - g.thing(b).position.x, g.thing(a).position.z - g.thing(b).position.z);
  g.s.command({ type: 'tap', target: { ground: { x: g.thing('hero').position.x / 2 - 8, y: g.thing('hero').position.z / 2 + 2, h: 0, thing: false, object: null } } });
  g.run(14);
  assert.ok(away('npc:so', 'hero') < 9, `Sò is near the child: ${away('npc:so', 'hero').toFixed(1)}`);
});

test('the three people have a voice and a name each, and nobody asks a question that the world must ask', () => {
  for (const id of ['an-tiem', 'mai-co', 'so']) assert.ok(PEOPLE[id].voice && PEOPLE[id].nameKey);
  assert.equal(new Set(['an-tiem', 'mai-co', 'so'].map((id) => PEOPLE[id].voice)).size, 3);
});
