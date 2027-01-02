// The morning after the storm (#247, docs/MAIANTIEM.md, step 12). The sky is clean, and many fruits are gone: the same ones in
// each play. Nobody did it. The roots are still there, and each root of an empty place wants one shell of water. In K the
// child pours them one after the other. From grade 1 on it finds out how many from the places that are empty.
import { createTable } from '../../works/table.js';
import { matWork } from '../../works/mat.js';
import { getEntity } from '../../core/world/state.js';
import { tetKey } from '../../world/tetthings.js';
import { takeSome } from './take.js';
import { GARDEN_AT } from './places.js';
import { TIEM, CO, SO } from './people.js';

export const MORNING = 'sang-sau';
const L = 'mai.after';
const STRAIGHT = Math.PI / 4;
const BOARD = [-1.4, 9.4];
const HEAPS = { one: [3, 9.2], ten: [5.8, 8.6] };
const SKILL = [null, 'math.add.10', 'math.sub.20', 'math.addsub.100', 'math.mul.10', 'math.mul.10'];
// The fields of the grades: rows, fruits in a row, the places that still have a fruit (from the left in each row), the sizes of
// what the child can take, and the size of the picture.
export const MORNINGS = Object.freeze([
  { rows: 2, wide: 3, stay: [2, 1], units: [1], size: 9 },
  { rows: 2, wide: 10, stay: [7, 5], units: [1, 10], size: 6 },
  { rows: 4, wide: 5, stay: [5, 2, 1, 0], units: [1, 5], size: 7 },
  { rows: 5, wide: 5, stay: [5, 3, 0, 0, 0], units: [1, 5], size: 7 },
  { rows: 6, wide: 8, stay: [8, 6, 0, 0, 0, 0], units: [1, 10], size: 5 },
  { rows: 6, wide: 8, stay: [8, 4, 0, 0, 0, 0], units: [1, 10], size: 5 },
]);
export const morningOf = (grade) => MORNINGS[grade] ?? MORNINGS[1];
export const goneOf = (r) => r.rows * r.wide - r.stay.reduce((a, b) => a + b, 0);

export function createMorning(ctx) {
  let run = null;
  const table = createTable(ctx, { id: MORNING, person: CO, child: [-6.2, 13.6], host: [0, -7.4], look: [0, 2], centre: GARDEN_AT, view: () => [[-7.2, -16, 4], [7.2, -16, 4], [-7.2, 13.5], [7.2, 13.5]], lamps: [[-6.8, 6]], room: { u: [-11, 11], v: [-13, 14] }, light: [[0, 0, 15, 0.95, 0.6]] });
  const { put, fly, drop, say, begin, wait, later, after } = table;
  const num = (n) => ({ key: `num.${n}` });
  const cheer = (id, hops = 1) => { const e = getEntity(ctx.world(), id); if (e) e.cheer = { t: 0, hops, wave: true, hop: 0.4 }; };
  const place = (i) => { const r = run.round; const [x, y] = [i % r.wide, Math.floor(i / r.wide)]; const [a, b] = [12.4 / r.wide, 8.4 / r.rows]; return [(x - (r.wide - 1) / 2) * Math.min(a, 3.6), (y - (r.rows - 1) / 2) * Math.min(b, 3.4) + 1]; };
  const empty = () => { const r = run.round; return Array.from({ length: r.rows * r.wide }, (_, i) => i).filter((i) => i % r.wide >= r.stay[Math.floor(i / r.wide)]); };
  const dry = () => empty().filter((i) => !run.wet.has(i));

  function start() {
    const r = run.round;
    table.open();
    table.seat(TIEM, -4.8, -7, { sit: false, to: [0, 0] });
    table.seat(CO, 1.6, -7.6, { sit: false, to: [3.4, -6] });
    table.seat(SO, 4.4, -6, { sit: true, to: [0, 1] });
    table.seat('friend:nghe', 0.4, 15.6, { sit: false, to: [0, 0] });
    for (let y = 0; y < r.rows; y++) { const [u, v] = place(y * r.wide); put(`row${y}`, tetKey('luong-dai', Math.round((place(1)[0] - place(0)[0]) * r.wide * 10)), 0, v, { turn: STRAIGHT, u0: u }); }
    for (let i = 0; i < r.rows * r.wide; i++) put(`at${i}`, empty().includes(i) ? tetKey('goc-trong', 0, r.size) : tetKey('dua-nho', r.size), ...place(i), { up: 0.12 });
    // Sò sits on the sand and cries a little, and his mother is beside him.
    say(`${L}.gone`, {}, SO);
    after(2.6, () => { say(`${L}.nobody`, {}, CO); after(3, () => { say(`${L}.roots`, {}, TIEM); cheer(SO); table.seat(SO, 4.4, -6, { sit: false, to: [0, 1] }); after(2.6, run.grade ? takes : pours); }); });
  }
  const shell = (n, unit = 0) => tetKey('khay-nuoc', n, unit);

  // ---------------------------------------------------------------- K: one shell of water for each root
  function pours() {
    const heap = [3.4, 9];
    put('heap', shell(5), ...heap);
    const places = () => dry().map((i) => ({ id: `at${i}`, u: place(i)[0], v: place(i)[1], up: 0.2, r: 1.8, fixed: true }));
    const water = (i) => {
      run.wet.add(i);
      table.step().idle = 0;
      one(i, heap);
      if (!dry().length) { wait(); after(1.6, grows); }
    };
    begin({
      key: 'pour', act: 'pour', icon: 'water', one: true, keep: true, ask: [`${L}.pour`, {}, TIEM], askAt: 'heap', told: [`${L}.pour`, {}, TIEM], show: () => 'heap',
      spots: () => [{ id: 'heap', u: heap[0], v: heap[1], up: 0.3, r: 2 }, ...places()], goal: () => places()[0], takers: () => places(),
      pull(x, a, b, over) {
        if (x !== 'heap') return false;
        const i = over ?? places().map((p) => ({ x: p.id, d: Math.hypot(p.u - b[0], p.v - b[1]) })).filter((p) => p.d < 2.4).sort((p, q) => p.d - q.d)[0]?.x;
        if (!i) return false;
        water(Number(i.slice(2)));
        return true;
      },
      pick(x) { if (x === 'heap') return false; water(Number(x.slice(2))); return true; },
      press() { water(dry()[0]); },
    });
  }
  // A shell goes to a root, and the root has water.
  function one(i, from) {
    const x = `shell${i}`;
    put(x, tetKey('vo-nuoc', 1), ...from, { up: 0.4 });
    fly(x, ...place(i), { t: 0.45, up: 0.5, arc: 1.5, then: () => { table.sound('pour'); drop(x); table.change(`at${i}`, tetKey('goc-trong', 1, run.round.size)); } });
  }

  // ---------------------------------------------------------------- How many shells?
  function takes() {
    const r = run.round;
    const ask = [`${L}.ask.take`, {}, CO];
    const go = () => {
      const need = dry().length;
      const n = Math.min(run.took, need);
      const all = dry();
      const more = run.took - n;
      wait();
      run.took = more;
      put('board', shell(more, r.units[1]), ...BOARD);
      const pace = Math.min(0.28, 5 / n);
      for (let q = 0; q < n; q++) later(0.2 + q * pace, () => { run.wet.add(all[q]); one(all[q], BOARD); });
      run.tries += 1;
      after(0.9 + n * pace, () => {
        if (dry().length) { say(`${L}.short`, {}, TIEM); takes(); if (run.tries > 1) table.help(); return; }
        table.skill(SKILL[run.grade], run.tries === 1 && !more, 2);
        say(more ? `${L}.over` : `${L}.enough`, { n: num(need) }, CO);
        after(2.6, grows);
      });
    };
    takeSome(table, {
      key: 'take', run, units: r.units, heaps: HEAPS, board: BOARD, look: shell, most: MOST, need: () => dry().length, icon: 'water', go,
      onto: () => Array.from({ length: r.rows }, (_, y) => ({ id: `row${y}`, u: 0, v: place(y * r.wide)[1], r: 1.6 })),
      ask, told: [`${L}.how`, {}, TIEM],
    });
  }
  const MOST = 50; // shells on the tray

  function grows() {
    wait();
    drop('board', 'one', 'ten', 'heap');
    for (const i of empty()) table.change(`at${i}`, tetKey('goc-trong', 2, run.round.size));
    table.sound('win');
    cheer(SO, 3);
    for (const x of [TIEM, CO, 'hero']) cheer(x);
    say(`${L}.leaf`, {}, SO);
    after(2.6, () => { ctx.say(`${L}.end`); after(3, () => { const { done } = run; end(); done?.(); }); });
  }
  function end() { table.close(); run = null; }

  return matWork(table, {
    // o: { grade, done }
    open({ grade = 1, done = null } = {}) {
      if (table.on()) return table.again();
      run = { grade, done, round: morningOf(grade), wet: new Set(), took: 0, tries: 0 };
      start();
      return true;
    },
    end(why) { if (why === 'away') table.stand(); else if (run) end(); },
    state: () => (run ? { key: table.step()?.key ?? null, took: run.took, wet: run.wet.size, gone: empty().length, tries: run.tries } : null),
  });
}
