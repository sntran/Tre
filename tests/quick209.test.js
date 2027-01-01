// A fast child at the heap of rods (#209). The hero stood near the heap, and the mat was out of reach: each
// press only took a rod. The child tapped the next rod and pressed, and the rod went back to the heap, 38
// rods long, and the teacher said nothing. One press is one rod on the mat, from each place at the heap,
// also when the child taps the next rod during the walk to the mat.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { runHeadless } from './story-run.js';
import { STEP } from './restless.js';
import { load } from './helpers.js';
import { getEntity, query } from '../src/core/world/state.js';

const steps = [
  { press: { entity: 'npc:teacher' } },
  { until: { event: 'open', with: { screen: 'dialogue' }, timeout: 20 } },
  { read: true },
  { until: { event: 'call', with: { key: 'mentor.first.you' }, timeout: 60 } },
];
for (const grade of [0, 1, 2]) {
  for (const pause of [0.3, 0.6, 1.2]) {
    test(`${grade ? `grade ${grade}` : 'K'}: a child who taps the next rod and presses each ${pause} seconds fills the mat from each place at the heap and behind the mat`, async () => {
      for (const [dx, dz] of [[-3.9, -2.6], [-4.5, 0], [-3.9, 2.6], [0, -3], [0, 3], [13, -4], [18, 0]]) {
        let session = null;
        const failures = await runHeadless({ name: 'quick-209', profile: { name: 'An', grade, lang: 'vi', seed: 7, flags: { 'intro.seen': true, 'prologue.started': true } }, clock: 540, at: ['phu-dong', 41, 25], steps }, { onSession: (s) => { session = s; } });
        assert.deepEqual(failures.map((f) => f.message), []);
        const E = (id) => getEntity(session.state, id);
        const run = (seconds, until = () => false) => {
          for (let i = 0; i < seconds / STEP && !until(); i++) {
            if (session.screen) session.command({ type: session.screen === 'dialogue' || session.screen === 'say' ? 'next' : 'close' });
            session.step();
            session.events();
          }
        };
        run(1);
        const mat = () => E('zone:mat').zone.items.length;
        const heap = E('zone:rods').position;
        // The places behind the mat (dx 13 and more) are measured from the corner of the mat: the large mat of K and
        // grade 1 lies in another place from the heap (#241).
        const m = E('zone:mat').zone;
        Object.assign(E('hero').position, dx < 13 ? { x: heap.x + dx, z: heap.z + dz } : { x: m.x - 6.9 + dx, z: m.z + 0.8 + dz });
        run(0.2);
        const from = mat();
        const goal = Math.min(from + 6, 9);
        let presses = 0;
        // Behind the mat (dx 13 and more) the child only presses: the hero walks to the rods first.
        for (; presses < 14 && mat() < goal; presses++) {
          // The rod nearest to the hero: the tap needs no walk.
          const far = (e) => Math.hypot(e.position.x - E('hero').position.x, e.position.z - E('hero').position.z);
          const rod = query(session.state, 'item').filter((e) => e.item.kind === 'rod' && e.item.zone === 'rods' && !e.item.held && !e.hidden).sort((a, b) => far(a) - far(b))[0];
          if (dx < 13) session.command({ type: 'tap', target: { thing: rod.id } });
          else run(5, () => !E('hero').route);
          run(0.2, () => !E('hero').route);
          session.command({ type: 'hands', id: session.action()?.id ?? null });
          run(pause);
        }
        run(2);
        assert.ok(mat() >= goal, `place ${dx},${dz}: ${mat() - from} rods on the mat after ${presses} presses`);
      }
    });
  }
}

// The stakes of the fisher: a tap on the pile is a way back for the stake in the hands, but only one time.
// Then the stake goes in the row, or the fisher shows the place for it (the child chooses each gap, #63).
const fisherSteps = [{ ...steps[0], press: { entity: 'npc:fisher' } }, ...steps.slice(1)];
for (const grade of [0, 1, 2]) {
  test(`${grade ? `grade ${grade}` : 'K'}: a child who taps the next stake and presses puts stakes in the row, or hears where`, async () => {
    for (const [dx, dz] of [[2, 0], [-2, 0], [0, 3.5], [3, -3]]) {
      let session = null;
      const failures = await runHeadless({ name: 'quick-209', profile: { name: 'An', grade, lang: 'vi', seed: 7, flags: { 'intro.seen': true, 'prologue.started': true } }, clock: 540, at: ['phu-dong', 27, 64.5], steps: fisherSteps }, { onSession: (s) => { session = s; } });
      assert.deepEqual(failures.map((f) => f.message), []);
      const E = (id) => getEntity(session.state, id);
      const run = (seconds) => {
        for (let i = 0; i < seconds / STEP; i++) {
          if (session.screen) session.command({ type: session.screen === 'dialogue' || session.screen === 'say' ? 'next' : 'close' });
          session.step();
          session.events();
        }
      };
      run(1);
      const puts = [];
      const said = [];
      session.listen((e) => {
        if (e.type === 'put' && e.id === 'hero') puts.push(e.zone);
        if (e.type === 'call') said.push(e.key);
      });
      const heap = E('zone:stakes').position;
      Object.assign(E('hero').position, { x: heap.x + dx, z: heap.z + dz });
      const stake = () => query(session.state, 'item').find((e) => e.item.kind === 'stake' && e.item.zone === 'stakes' && !e.item.held);
      for (let n = 0; n < 12 && stake(); n++) {
        session.command({ type: 'tap', target: { thing: stake().id } });
        run(0.3);
        session.command({ type: 'hands', id: session.action()?.id ?? null });
        run(1.5);
      }
      const inARow = /stakes,stakes/.test(puts.join(','));
      assert.ok(!inARow && (puts.includes('line') || said.includes('fisher.tight.ring')), `place ${dx},${dz}: ${puts.join(',')} | ${said.join(',')}`);
    }
  });
}

// Grade 3: the mat has a full bundle, and the row has no band. The teacher says to take a band from the basket
// first, and the big button is then the band, not one more rod (#209: the button follows the voice).
test('grade 3: after "Con lấy một sợi dây ở rổ kia đã", a press with no tap takes a band', async () => {
  let session = null;
  const failures = await runHeadless({ name: 'quick-209', profile: { name: 'An', grade: 3, lang: 'vi', seed: 7, flags: { 'intro.seen': true, 'prologue.started': true } }, clock: 540, at: ['phu-dong', 41, 25], steps }, { onSession: (s) => { session = s; } });
  assert.deepEqual(failures.map((f) => f.message), []);
  const said = [];
  session.listen((e) => { if (e.type === 'call') said.push(e.key); });
  const E = (id) => getEntity(session.state, id);
  const run = (seconds, until = () => false) => {
    for (let i = 0; i < seconds / STEP && !until(); i++) {
      if (session.screen) session.command({ type: session.screen === 'dialogue' || session.screen === 'say' ? 'next' : 'close' });
      session.step();
      session.events();
    }
  };
  const press = () => {
    session.command({ type: 'hands', id: session.action()?.id ?? null });
    run(0.5);
    run(6, () => !E('hero').route && !E('hero').hands?.holds);
    run(0.5);
  };
  run(1);
  const g = E('zone:trial-scholar').zone.plan.g;
  for (let n = 0; n < 2 * g && E('zone:mat').zone.items.length < g; n++) {
    session.command({ type: 'tap', target: { thing: E('zone:rods').zone.items[0] } });
    run(6, () => !E('hero').route);
    press();
  }
  assert.equal(E('zone:mat').zone.items.length, g, 'a full bundle');
  assert.equal(E('zone:bandrow').zone.items.length, 0);
  for (let n = 0; n < 4 && !said.includes('scholar.band.none'); n++) {
    session.command({ type: 'tap', target: { person: 'npc:teacher' } });
    run(0.3);
    run(6, () => !E('hero').route);
    press();
  }
  assert.ok(said.includes('scholar.band.none'), said.join(', '));
  run(3);
  assert.equal(session.action()?.target, 'zone:bandrow', JSON.stringify(session.action()));
  for (let n = 0; n < 2; n++) press();
  assert.ok(E('zone:bandrow').zone.items.length >= 1, `the bands in the row; the button: ${JSON.stringify(session.action())}`);
  assert.equal(E('zone:mat').zone.items.length, g, 'no rod more');
});

// The sacks of the share: the walk to a mat takes some time. A tap on the next sack during this walk stopped
// it, and a fast child never came to a mat (#209).
for (const pause of [1, 2]) {
  test(`the share: a child who taps the next sack and presses each ${pause} seconds brings sacks to the mats`, async () => {
    const s0 = load('tests/stories/raid-soldiers.json');
    const upto = s0.steps.findIndex((x) => x.expect?.some?.((f) => f.text?.shown === 'share.start'));
    let session = null;
    const failures = await runHeadless({ ...s0, steps: s0.steps.slice(0, upto).map((x) => (x.expect ? { ...x, expect: x.expect.filter((f) => f.entity !== 'by:share-giong') } : x)) }, { onSession: (s) => { session = s; } });
    assert.deepEqual(failures.map((f) => f.message), []);
    const run = (seconds) => {
      for (let i = 0; i < seconds / STEP; i++) {
        if (session.screen) session.command({ type: session.screen === 'dialogue' || session.screen === 'say' ? 'next' : 'close' });
        session.step();
        session.events();
      }
    };
    run(4);
    const puts = [];
    session.listen((e) => { if (e.type === 'put' && e.id === 'hero') puts.push(e.zone); });
    const pile = getEntity(session.state, 'zone:loot').zone;
    // The share can end before: then its sacks are gone.
    for (let n = 0; n < 16 && getEntity(session.state, 'zone:loot'); n++) {
      const sack = pile.items.find((id) => getEntity(session.state, id) && !getEntity(session.state, id).item.held);
      if (!sack) break;
      session.command({ type: 'tap', target: { thing: sack } });
      run(0.5);
      session.command({ type: 'hands', id: session.action()?.id ?? null });
      run(pause);
    }
    const mats = puts.filter((z) => z.startsWith('share-')).length;
    assert.ok(mats >= 2 && !/loot,loot/.test(puts.join(',')), puts.join(','));
  });
}

// The traps of Xóm Ruộng: the child carries the first trap by hand, and then one press takes a trap and puts it at
// the next stake (#209: "take, put, take, put", 40 presses in one job). The child still decides how many.
test('the traps: after the first trap, one press is one trap in the stream', async () => {
  let session = null;
  const failures = await runHeadless({
    name: 'traps-209', practice: 'dat-lo', profile: { name: 'An', grade: 3, lang: 'vi', seed: 7, flags: {} },
    steps: [{ until: { event: 'open', with: { screen: 'dialogue' }, timeout: 10 } }, { read: true }, { until: { event: 'example', with: { done: true }, timeout: 60 } }, { wait: 3 }],
  }, { onSession: (s) => { session = s; } });
  assert.deepEqual(failures.map((f) => f.message), []);
  const E = (id) => getEntity(session.state, id);
  const run = (seconds, until = () => false) => {
    for (let i = 0; i < seconds / STEP && !until(); i++) {
      if (session.screen) session.command({ type: session.screen === 'dialogue' || session.screen === 'say' ? 'next' : 'close' });
      session.step();
      session.events();
    }
  };
  run(10, () => E('zone:traps-pile') && !session.busy);
  // A round of nine traps: more traps of the same size lie on the pile.
  const pile = E('zone:traps-pile').zone.items;
  const one = E(pile[0]);
  while (pile.length < 9) {
    const id = `lo:more-${pile.length}`;
    session.state.entities.push({ ...structuredClone(one), id });
    pile.push(id);
  }
  const inStream = () => E('zone:traps-stream').zone.items.filter((id) => !E(id).item.held).length;
  const press = () => {
    const before = inStream();
    session.command({ type: 'hands', id: session.action()?.id ?? null });
    run(8, () => inStream() > before);
    run(0.5);
  };
  // The first trap: a press takes it, and a press puts it.
  session.command({ type: 'tap', target: { thing: E('zone:traps-pile').zone.items[0] } });
  run(10, () => !E('hero').route);
  session.command({ type: 'hands', id: session.action()?.id ?? null });
  run(3, () => E('hero').hands?.holds);
  run(0.5);
  press();
  assert.equal(inStream(), 1, 'the first trap is in the stream');
  // To the far end of the row of stakes: all the traps of the pile (from the sixth trap, the walk went to the wrong place).
  for (let n = 2; n <= 9; n++) {
    press();
    assert.equal(inStream(), n, `press ${n}: ${JSON.stringify([session.action()?.act, session.action()?.target, E("hero").hands?.holds])}`);
  }
});
