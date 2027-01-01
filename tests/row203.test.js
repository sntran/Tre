// The row of the fisher is ready, and the child goes on: a tap on the row and a press, again and
// again (#203). In the long play of a child of K, the press took the last stake out, the ring showed
// the same place, the child put it back, and the water waited each time, without an end. A row that
// holds the fish gives no stake back, so the water comes.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { runHeadless } from './story-run.js';
import { STEP } from './restless.js';
import { getEntity, query } from '../src/core/world/state.js';
import { tapTarget } from '../src/core/story.js';

const steps = [
  { press: { entity: 'npc:fisher' } },
  { until: { event: 'open', with: { screen: 'dialogue' }, timeout: 20 } },
  { read: true },
  { until: { event: 'call', with: { key: 'mentor.first.you' }, timeout: 15 } },
];
// At K the row is 16 long, and the gap of the fisher is 4. A row can end at the float, or one half
// block before it. Since #233 a stake that the child puts beside the float goes to the float, so a row that ends one
// half block before it comes only from an older save.
for (const [name, end, gap] of [['at the float', 0, 4], ['at the float, with small gaps', 0, 3], ['one half block before the float', 1, 4]]) {
  for (const pause of [1.5, 3]) {
    test(`a full row ${name}: a child who taps it and presses each ${pause} seconds gets the water and the fish`, async () => {
      let session = null;
      const failures = await runHeadless({ name: 'row-203', profile: { name: 'An', grade: 0, lang: 'vi', seed: 7, flags: { 'intro.seen': true, 'prologue.started': true } }, clock: 540, at: ['phu-dong', 27, 64.5], steps }, { onSession: (s) => { session = s; } });
      assert.deepEqual(failures.map((f) => f.message), []);
      const events = [];
      session.listen((e) => events.push(e.type === 'catch' ? 'catch' : e.type === 'pick' ? `pick ${e.from}` : ''));
      const run = (seconds, until = () => false) => {
        for (let i = 0; i < seconds / STEP && !until(); i++) {
          if (session.screen) session.command({ type: session.screen === 'dialogue' || session.screen === 'say' ? 'next' : 'close' });
          session.step();
          session.events();
        }
      };
      const hero = getEntity(session.state, 'hero');
      const line = getEntity(session.state, 'zone:line').zone;
      const row = () => query(session.state, 'item').filter((e) => e.item.zone === 'line' && !e.item.held).map((e) => e.item.slot);
      const touch = (target) => session.command({ type: 'tap', target });
      const press = () => session.command({ type: 'hands', id: session.action()?.id ?? null });
      const last = line.length - end;
      for (let at = Math.max(...row()) + gap, n = 0; !row().includes(line.length); at = Math.min(last, at + gap), n++) {
        assert.ok(at <= last && n < 8, `the stake at ${at}: ${row().join(',')}`);
        touch({ thing: getEntity(session.state, 'zone:stakes').zone.items.find((id) => !getEntity(session.state, id).item.held) });
        run(4, () => !hero.route);
        press();
        run(4, () => hero.hands?.holds);
        touch(tapTarget(session, { line: at }).target);
        run(6, () => !hero.route);
        press();
        run(4, () => !hero.hands?.holds);
      }
      if (end) {
        const old = query(session.state, 'item').find((e) => e.item.zone === 'line' && e.item.slot === line.length);
        old.item.slot = last;
        old.position = { ...old.position, x: line.x + last };
      }
      const full = events.length;
      for (let n = 0; n < 30 / pause && !events.includes('catch'); n++) {
        touch(tapTarget(session, { line: n % 2 ? last - 1 : last - 4 }).target);
        run(6, () => !hero.route);
        press();
        run(pause, () => events.includes('catch'));
      }
      assert.ok(!events.slice(full).includes('pick line'), 'no stake comes out of the row');
      assert.ok(events.includes('catch'), `the fish are in the trap: ${row().join(',')}`);
    });
  }
}

// A child who puts the stakes at any points, and then goes to each point that misses a stake, always
// comes to the fish: also from a row with a stake at the float, a space that is too wide, and no
// stake in the heap (the first row), and from a full row with a stake left in the hands (the second).
const ROWS = [
  { grade: 0, at: [2, 6, 8, 10, 15, 16] },
  { grade: 2, at: [9, 12, 15, 13, 8, 11] },
  { grade: 0, at: [6, 10, 13, 11, 2, 9, 15] },
  { grade: 1, at: [8, 13, 11, 9, 12, 5] },
  { grade: 2, at: [5, 10, 14, 8, 2, 12] },
];
for (const { grade, at } of ROWS) {
  test(`stakes at ${at.join(', ')} at ${grade ? `grade ${grade}` : 'K'}: the child comes to the fish`, async () => {
    let session = null;
    await runHeadless({ name: 'rows-203', profile: { name: 'An', grade, lang: 'vi', seed: 7, flags: { 'intro.seen': true, 'prologue.started': true } }, clock: 540, at: ['phu-dong', 27, 64.5], steps }, { onSession: (s) => { session = s; } });
    let caught = false;
    session.listen((e) => { if (e.type === 'catch') caught = true; });
    const E = (id) => getEntity(session.state, id);
    const run = (seconds, until = () => false) => {
      for (let i = 0; i < seconds / STEP && !until() && !caught; i++) {
        if (session.screen) session.command({ type: session.screen === 'dialogue' || session.screen === 'say' ? 'next' : 'close' });
        session.step();
        session.events();
      }
    };
    const holds = () => E('hero').hands?.holds ?? null;
    const heap = () => E('zone:stakes').zone.items.filter((id) => E(id) && !E(id).item.held);
    const row = () => query(session.state, 'item').filter((e) => e.item.zone === 'line' && !e.item.held && e.item.slot != null).map((e) => e.item.slot);
    const press = (target) => {
      session.command({ type: 'tap', target });
      run(8, () => !E('hero').route);
      session.command({ type: 'hands', id: session.action()?.id ?? null });
      run(1);
      run(8, () => !E('hero').route);
      run(0.5);
    };
    const line = E('zone:line').zone;
    const put = (k) => {
      if (!holds() && heap().length) press({ thing: heap()[0] });
      press(tapTarget(session, { line: k }).target);
    };
    for (const k of at) put(k);
    // The fisher waits, marks the narrow gaps, shows his gap, and brings stakes (#88): two minutes at most.
    const start = session.state.tick;
    const seconds = () => (session.state.tick - start) * STEP;
    while (seconds() < 120 && !caught) {
      const zone = E('zone:trial-fisher').zone;
      const ring = E('why:fisher:next');
      const points = Array.from({ length: line.length / line.space }, (_, i) => (i + 1) * line.space).filter((k) => !row().includes(k));
      const k = ring ? Math.round(ring.position.x - line.x) : points[0];
      if (zone.tide.phase !== 'low' || (zone.full !== undefined && !holds()) || (k === undefined && !holds())) run(10);
      else if (k === undefined) press({ ground: { x: E('zone:stakes').zone.x / 2, y: E('zone:stakes').zone.z / 2, h: 0, thing: false, object: null, goal: true } });
      else put(k);
    }
    assert.ok(caught, `the fish are in the trap, not ${row().sort((a, b) => a - b).join(',')} after ${Math.round(seconds())} s`);
  });
}
