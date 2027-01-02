// The birds from the west (#245, docs/MAIANTIEM.md, step 6): no math. White birds eat a red fruit on the sand. The child comes
// near with soft steps; with quick steps the birds fly up and come down again. They leave black seeds and a piece of the
// fruit. No child eats an unknown thing: An Tiêm takes a very small piece first, and all wait until the evening.
import { getEntity } from '../../core/world/state.js';
import { createTable } from '../../works/table.js';
import { matWork } from '../../works/mat.js';
import { tetKey } from '../../world/tetthings.js';
import { BIRDS_AT } from './places.js';
import { TIEM, CO, SO } from './people.js';

export const BIRDS = 'chim-trang';
const NGHE = 'friend:nghe';
const FRUIT = [1.8, -2.6];
// Where each bird stands, and where it looks from there.
const FLOCK = Object.freeze([[-1, -3.9], [1.6, -5.6], [4.7, -3.6], [3.8, -0.5], [0.1, -0.7]]);
// Where the child stands after each soft step, and Sò beside the child: from the side, so that no head hides the fruit.
const STEPS = Object.freeze([[0.4, 10.4], [-1.2, 8.8], [-2.4, 7.2], [-3.4, 5.6], [-4, 4.2]]);
const BESIDE = Object.freeze([-2.5, 1.2]);
const SOFT = 1.1; // seconds of a soft step
const UP_TIME = 2.4; // seconds that the birds stay up after quick steps
const SHY = 2; // so many times they fly up; then they know the child
const SEEDS = Object.freeze([[-1.4, 1.6], [0.4, 3.4], [2.2, 1.6], [4.4, 2.6], [2.9, 4.6], [5, 0]]);
const BOWL = [-0.9, 6.2];
const soPlace = (i) => [STEPS[i][0] + BESIDE[0], STEPS[i][1] + BESIDE[1]];
const L = 'mai.birds';

export function createBirds(ctx) {
  let run = null;
  const table = createTable(ctx, { id: BIRDS, person: SO, child: STEPS[0], host: soPlace(0), look: FRUIT, centre: BIRDS_AT, view: [[-6.4, -8.5, 5], [6.4, -8.5, 5], [-6, 8.5], [6, 8.5]], room: { u: [-7, 7], v: [-9, 8] }, light: [[0, 0, 13, 0.95, 0.6]] });
  const { put, fly, drop, say, begin, wait, later, after } = table;
  const cheer = (id, hops = 1) => { const e = getEntity(ctx.world(), id); if (e) e.cheer = { t: 0, hops, wave: true, hop: 0.35 }; };
  const birds = FLOCK.map((_, i) => `bird${i}`);

  function start() {
    table.open();
    table.seat('hero', ...STEPS[0], { sit: false, to: FRUIT });
    table.seat(SO, ...soPlace(0), { sit: false, to: FRUIT });
    table.seat(NGHE, 4.8, 9.6, { sit: false, to: FRUIT });
    put('fruit', tetKey('mieng-do', 0), ...FRUIT);
    for (const [i, id] of birds.entries()) put(id, tetKey('chim-trang', 0), ...FLOCK[i], { turn: Math.atan2(FRUIT[0] - FLOCK[i][0], FRUIT[1] - FLOCK[i][1]) + Math.PI / 4 });
    creep();
  }
  // Soft steps to the birds. A press in the middle of a step is a quick step: the birds fly up, and nothing is lost.
  function creep() {
    begin({
      key: 'creep', act: 'walk', icon: 'foot', one: true, ask: [`${L}.soft`, {}, SO], told: [`${L}.soft`, {}, SO], show: () => 'birds',
      spots: () => [{ id: 'birds', u: FRUIT[0], v: FRUIT[1], r: 4.4, up: 0.5, fixed: true }, { id: 'hero', who: 'hero', u: STEPS[run.at][0], v: STEPS[run.at][1], r: 1.4, fixed: true }],
      pick() { this.press(); return true; },
      pull() { this.press(); return true; },
      press() {
        table.step().idle = 0;
        if (run.up) return;
        if (run.walks) { quick(); return; }
        run.walks = true;
        const [a, b] = [STEPS[run.at], STEPS[run.at + 1]];
        run.at += 1;
        table.sound('tap');
        table.walk('hero', a, b, SOFT, { sit: false, to: FRUIT }, () => { table.seat('hero', ...b, { sit: false, to: FRUIT }); run.walks = false; if (run.at === STEPS.length - 1) { wait(); after(0.9, away); } });
        const so = soPlace(run.at);
        table.walk(SO, soPlace(run.at - 1), so, SOFT, { sit: false, to: FRUIT }, () => table.seat(SO, ...so, { sit: false, to: FRUIT }));
      },
    });
  }
  const air = (i, out = 1) => [FLOCK[i][0] * 1.5 * out, FLOCK[i][1] * 1.2 - 1, 6 + (i % 2)];
  function quick() {
    if (run.shy >= SHY) return;
    run.shy += 1;
    run.up = UP_TIME;
    table.sound('whoosh');
    for (const [i, id] of birds.entries()) { const [u, v, up] = air(i); fly(id, u, v, { t: 0.6, up, arc: 0 }); }
    say(`${L}.quick`, {}, SO);
  }
  // The birds are full and fly away over the sea; black seeds lie on the sand.
  function away() {
    run.gone = true;
    table.sound('whoosh');
    for (const [i, id] of birds.entries()) fly(id, 13 + i * 1.5, -9 - i, { t: 2.6 + i * 0.2, up: 11, arc: 1, turn: Math.PI * 0.75, then: () => drop(id) });
    for (const [i, at] of SEEDS.entries()) { put(`seed${i}`, tetKey('hat-dua'), FLOCK[i % 5][0], FLOCK[i % 5][1], { up: 2, turn: i * 1.1 }); fly(`seed${i}`, ...at, { t: 0.7 + i * 0.08, up: 0.02, arc: 1.5 }); }
    after(1.2, want);
  }
  // Sò holds out both hands, and his mother holds him back. An Tiêm takes the first piece, a very small one.
  function want() {
    const near = [FRUIT[0] - 2.7, FRUIT[1] + 0.6];
    table.walk(SO, soPlace(STEPS.length - 1), near, 0.9, { sit: false, to: FRUIT }, () => { table.seat(SO, ...near, { sit: false, to: FRUIT }); table.hands(SO); });
    say(`${L}.want`, {}, SO);
    for (const [id, from, to] of [[CO, [-9, -6], [-3.9, -4.8]], [TIEM, [9, -6.5], [4.9, -4.6]]]) table.walk(id, from, to, 1.9, { sit: false, to: FRUIT }, () => table.seat(id, ...to, { sit: false, to: FRUIT }));
    after(2.2, () => {
      table.hands(SO, false);
      say(`${L}.stop`, {}, CO);
      after(2.6, () => {
        say(`${L}.small`, {}, TIEM);
        later(1, () => { table.change('fruit', tetKey('mieng-do', 1)); table.sound('tap'); });
        after(3, () => { ctx.say(`${L}.rule`); after(3.2, gather); });
      });
    });
  }
  // The child picks up the black seeds.
  function gather() {
    put('bowl', tetKey('bat-dua', 0), ...BOWL);
    const left = () => SEEDS.map((_, i) => `seed${i}`).filter((id) => !run.in.has(id));
    begin({
      key: 'gather', act: 'put', icon: 'hand-give', one: true, keep: true, ask: [`${L}.seeds`, {}, SO], askAt: 'seed0', told: [`${L}.seeds`, {}, SO], show: () => left()[0],
      spots: () => left().map((id) => { const [u, v] = SEEDS[Number(id.slice(4))]; return { id, u, v, r: 1.3 }; }),
      goal: () => ({ id: 'bowl', thing: 'bowl', u: BOWL[0], v: BOWL[1], r: 1.8 }),
      press(id) {
        table.step().idle = 0;
        const k = run.in.size;
        run.in.add(id);
        table.sound('pickup');
        fly(id, BOWL[0] - 0.25 + (k % 2) * 0.5, BOWL[1] - 0.3 + Math.floor(k / 2) * 0.3, { t: 0.4, up: 0.62, arc: 1.4 });
        if (left().length) return;
        wait();
        after(1, () => { cheer(SO, 2); say(`${L}.wait`, {}, TIEM); after(3.2, close); });
      },
    });
  }
  function close() { const { done } = run; end(); done?.(); }
  function end() { table.close(); run = null; }
  return matWork(table, {
    open({ done = null } = {}) {
      if (table.on()) return table.again();
      run = { done, at: 0, t: 0, walks: false, up: 0, shy: 0, gone: false, in: new Set() };
      start();
      return true;
    },
    tick(dt) {
      table.tick(dt);
      if (!run) return;
      run.t += dt;
      if (run.up) {
        run.up = Math.max(0, run.up - dt);
        if (!run.up) for (const [i, id] of birds.entries()) fly(id, ...FLOCK[i], { t: 0.9, up: 0, arc: 0 });
      }
      for (const [i, id] of birds.entries()) {
        const high = run.gone || run.up || table.thing(id)?.fly;
        table.change(id, tetKey('chim-trang', high ? 2 + (Math.floor(run.t * 6 + i) % 2) : (Math.floor(run.t * 1.4 + i * 0.37) % 3 ? 1 : 0)));
      }
    },
    end(why) { if (why === 'away') table.stand(); else if (run) end(); },
    state: () => (run ? { key: table.step()?.key ?? null, at: run.at, shy: run.shy, seeds: run.in.size } : null),
  });
}
