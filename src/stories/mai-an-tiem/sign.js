// The sign of the child (#247, docs/MAIANTIEM.md, step 11): the finger scratches on the green skin of a fruit, free, as long as
// the child wants. Nobody judges it, and nobody asks for more. The save keeps it (src/core/sign.js), and it comes back on the
// fruit that the sea brings, in the notebook, and on the page of the end. A child who scratches nothing gets a small star from
// An Tiêm, and he says so before.
import { createTable } from '../../works/table.js';
import { matWork } from '../../works/mat.js';
import { LOW } from '../../works/table.js';
import { getEntity } from '../../core/world/state.js';
import { tetKey } from '../../world/tetthings.js';
import { SIGN_FACE, SIGN_BASE } from '../../world/melonthings.js';
import { SIGN, emptySign, isBlank, rowOf, scratchLine, starSign, signOf } from '../../core/sign.js';
import { GARDEN_AT } from './places.js';
import { TIEM, CO, SO, PAGES } from './people.js';

export const SIGN_WORK = 'khac-dau';
const L = 'mai.sign';
const STRAIGHT = Math.PI / 4;
export const FRUIT = Object.freeze([0, 1.6]);
export const FACE = FRUIT[1] + 2.05; // the face of the fruit looks at the child here
const CELL = SIGN_FACE[1] / SIGN.h;
const OTHER = [5.2, 9.4]; // another fruit, for a child who wants to start again
const SCRATCH = 0.14; // seconds from one sound to the next one
// The point of the sign under a place [u, v] of the finger on the ground (src/works/table.js, LOW), and the other way.
export const pointOf = ([u, v]) => [((u + SIGN_FACE[0] / 2) * SIGN.w) / SIGN_FACE[0], SIGN.h - ((FACE - v) / LOW - SIGN_BASE) / CELL];
export const placeOf = ([x, y]) => [(x * SIGN_FACE[0]) / SIGN.w - SIGN_FACE[0] / 2, FACE - (SIGN_BASE + (SIGN.h - y) * CELL) * LOW];

export function createSign(ctx) {
  let run = null;
  const table = createTable(ctx, { id: SIGN_WORK, person: TIEM, child: [-5, 12.4], host: [-5, -5], look: FRUIT, centre: GARDEN_AT, view: () => [[-6.6, -14.5, 3], [6.6, -14.5, 3], [-6.6, 12], [6.6, 12]], lamps: [[-6.8, 4]], room: { u: [-11, 11], v: [-13, 14] }, light: [[0, 0, 15, 0.95, 0.6]] });
  const { put, fly, drop, say, begin, wait, after } = table;
  const cheer = (id, hops = 1) => { const e = getEntity(ctx.world(), id); if (e) e.cheer = { t: 0, hops, wave: true, hop: 0.4 }; };

  function start() {
    table.open();
    table.seat(TIEM, -4.2, -7.6, { sit: false, to: FRUIT });
    table.seat(CO, -0.2, -8.2, { sit: false, to: FRUIT });
    table.seat(SO, 3.6, -7.2, { sit: false, to: FRUIT });
    table.seat('friend:nghe', 1.2, 13.4, { sit: false, to: FRUIT });
    put('fruit', tetKey('dua-khac'), ...FRUIT, { turn: STRAIGHT });
    put('other', tetKey('qua-dua', 0, 1), ...OTHER);
    after(0.5, draws);
  }
  // Only the rows that are new are made again.
  function shows(was) {
    for (let y = 0; y < SIGN.h; y++) {
      const hex = rowOf(run.sign, y);
      if (hex === rowOf(was, y)) continue;
      if (isBlank(hex)) drop(`row${y}`);
      else put(`row${y}`, tetKey('hang-dau', hex), 0, FACE, { up: SIGN_BASE + (SIGN.h - 1 - y) * CELL, turn: STRAIGHT });
    }
  }
  function line(a, b) {
    const was = run.sign;
    run.sign = scratchLine(was, pointOf(a), pointOf(b));
    if (run.sign === was) return;
    shows(was);
    if (run.t - run.heard > SCRATCH) { run.heard = run.t; table.sound('scratch'); }
  }
  const empty = () => isBlank(run.sign);
  function draws() {
    begin({
      key: 'draw', act: 'done', icon: 'check', one: true, keep: true, ask: `${L}.carve`, askAt: 'fruit',
      spots: () => [{ id: 'fruit', u: FRUIT[0], v: FRUIT[1] + 2, up: 0, r: 4.6, fixed: true }, { id: 'other', u: OTHER[0], v: OTHER[1], r: 1.5, fixed: true }],
      draws: (x) => x === 'fruit',
      drag(x, at) {
        if (!at) { run.last = null; return true; }
        line(run.last ?? at, at);
        run.last = at;
        run.drew = true;
        return true;
      },
      pull(x, a, b) {
        if (x === 'other') { again(); return true; }
        if (!run.drew) line(a, b);
        run.drew = false;
        run.last = null;
        return true;
      },
      pick(x, more, at) { if (x === 'other') again(); else if (at) line(at, at); return true; },
      press() {
        table.step().idle = 0;
        if (!empty()) { done(false); return; }
        // He says it before he does it, and the child can still scratch.
        if (!run.offered) { run.offered = true; say(`${L}.offer`, {}, TIEM); return; }
        done(true);
      },
      next: () => (empty() ? { id: 'fruit', from: placeOf([13, 6]), drop: placeOf([33, 15]) } : { press: true }),
    });
  }
  function again() {
    if (empty()) { table.sound('tap'); return; }
    const was = run.sign;
    run.sign = emptySign();
    shows(was);
    table.sound('pickup');
    say(`${L}.other`, {}, TIEM);
  }
  function done(star) {
    wait();
    if (star) { const was = run.sign; run.sign = starSign(); shows(was); table.sound('scratch'); }
    const p = ctx.profile;
    p.mai = { ...p.mai, sign: run.sign, star };
    ctx.note(PAGES.sign);
    after(star ? 1.2 : 0.6, () => {
      say(star ? `${L}.star` : `${L}.yours`, {}, TIEM);
      cheer(SO, 2);
      cheer('hero', 2);
      table.sound('win');
      after(2.8, lies);
    });
  }
  // The fruit lies on the vine again.
  function lies() {
    drop('fruit', 'other');
    table.dropAll('row');
    put('small', tetKey('dua-dau', signOf(ctx.profile)), 0, 2.6, { turn: STRAIGHT, up: 1.4 });
    put('vine', tetKey('day-dua', 1240, 0), -6, 3.2, { turn: STRAIGHT });
    fly('small', 0.6, 4.2, { t: 0.7, up: 0.05, arc: 0.4 });
    ctx.say(`${L}.end`);
    after(3, () => { const { done: then } = run; end(); then?.(); });
  }
  function end() { table.close(); run = null; }

  return matWork(table, {
    // o: { done }
    open({ done: then = null } = {}) {
      if (table.on()) return table.again();
      run = { done: then, sign: emptySign(), last: null, drew: false, offered: false, t: 0, heard: -1 };
      start();
      return true;
    },
    tick(dt) { table.tick(dt); if (run) run.t += dt; },
    end(why) { if (why === 'away') table.stand(); else if (run) end(); },
    state: () => (run ? { key: table.step()?.key ?? null, sign: run.sign, offered: run.offered } : null),
  });
}
