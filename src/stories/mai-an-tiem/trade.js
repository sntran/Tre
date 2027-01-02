// Work 5 of the island: đổi dưa (#248, docs/MAIANTIEM.md, step 14). One fruit lies at the left of the mat, and beside it what the
// ship gives for it. The child lays the next ones. The people of the ship are fair: too little, and they say "take more"; too
// much, and they laugh, and the rest goes back. Three ships come, and after each trade the child chooses two things for the
// family. All of them are good, and only the order is different. One sees them on the land, and they stay.
import { createTable } from '../../works/table.js';
import { matWork } from '../../works/mat.js';
import { getEntity } from '../../core/world/state.js';
import { tetKey } from '../../world/tetthings.js';
import { WANTS } from '../../world/tradethings.js';
import { takeSome } from './take.js';
import { BEACH_AT, GOT } from './places.js';
import { TIEM, CO, SO, TRADER, SAILOR, PAGES } from './people.js';

export const TRADE = 'doi-dua';
const L = 'mai.trade';
const STRAIGHT = Math.PI / 4;
const HEAPS = { one: [3.2, 9.2], ten: [5.8, 8.8] };
const BOARD = [-1.4, 9.4];
const LEFT = -6.2; // where the thing of a row starts, and what one gives for it
const BESIDE = -3.9; // the same with many fruits in a row: 2.8 more
const BIG = 155; // the size of the things in the rows, in hundredths, when each row is short
const MOST = 40;
const CHOICES = 2; // after each ship
const SKILL = ['math.count.120', 'math.add.10', 'math.rows.columns', 'math.mul.10', 'math.mul.10', 'math.mul.fluent'];

// What the child does at a grade with each of the three ships (pure). per: tubes for one fruit; fruits: the rows, the first one
// lies there already; units: what lies ready. turn: the ship has so many tubes, and the child finds the fruits. wants: the things
// that cost fruits (grade 4). table: the fruits of each row, and how many rows the child knows already (grade 5).
export const TRADES = Object.freeze([
  [{ per: 2, fruits: 3 }, { per: 2, fruits: 4 }, { per: 2, fruits: 5 }],
  [{ per: 2, fruits: 3, units: [1] }, { per: 2, fruits: 4, units: [1] }, { per: 3, fruits: 3, units: [1] }],
  [{ per: 2, fruits: 5, units: [2] }, { per: 5, fruits: 5, units: [5] }, { per: 10, fruits: 5, units: [10] }],
  [{ per: 6, fruits: 4, units: [1, 5] }, { per: 6, fruits: 6, units: [1], turn: true }, { per: 8, fruits: 3, units: [1, 5] }],
  [{ wants: ['ga', 'ga'], units: [1, 5] }, { wants: ['vai'], units: [1, 5] }, { wants: ['vai', 'ga', 'ga'], units: [1, 5] }],
  [{ per: 3, table: [1, 2, 5], know: 1, units: [1, 10] }, { per: 3, table: [1, 2, 5, 10], know: 3, units: [1, 10] }, { per: 3, table: [1, 2, 5, 10, 7], know: 4, units: [1, 10] }],
]);
export const PRICE = Object.freeze({ ga: 3, vai: 6 }); // fruits: a hen costs three, and a cloth costs two hens
// The rows of the mat: { thing (the look at the left), need (so many beside it), has (at the start) }.
export function rowsOf(r) {
  if (r.wants) return [{ thing: tetKey('ga-xep', 1, BIG), need: PRICE.ga, has: PRICE.ga }, ...(r.wants.includes('vai') ? [{ thing: tetKey('tam-vai'), hens: 2, need: 0, has: 0 }] : []), ...r.wants.map((w) => ({ thing: w === 'ga' ? tetKey('ga-xep', 1, BIG) : tetKey('tam-vai'), need: PRICE[w], has: 0 }))];
  if (r.table) return r.table.map((n, i) => ({ thing: tetKey('dua-xep', n, 5), need: n * r.per, has: i < r.know ? n * r.per : 0, n }));
  return Array.from({ length: r.fruits }, (_, i) => ({ thing: tetKey('dua-xep', 1, 1, 0, BIG), need: r.per, has: i ? 0 : r.per }));
}

export function createTrade(ctx) {
  let run = null;
  const table = createTable(ctx, { id: TRADE, person: TRADER, child: [-6.2, 13.6], host: [4.6, -8], look: [0, 0], centre: BEACH_AT, view: () => [[-7.3, -9, 7.5], [7.3, -9, 7.5], [-7.3, 13.6], [7.3, 13.6]], lamps: [[-6.8, 7]], room: { u: [-11, 11], v: [-13, 14] }, light: [[0, 0, 15, 0.95, 0.6]] });
  const { put, fly, drop, say, begin, wait, later, after } = table;
  const num = (n) => ({ key: `num.${n}` });
  const cheer = (id, hops = 1) => { const e = getEntity(ctx.world(), id); if (e) e.cheer = { t: 0, hops, wave: true, hop: 0.4 }; };
  const fruits = () => Boolean(run.round.wants || run.round.turn); // the child gives fruits
  const high = () => Math.min(2.7, 12 / run.rows.length);
  const rowV = (i) => -0.6 + (i - (run.rows.length - 1) / 2) * high();
  const besideU = () => BESIDE + (run.round.table ? 2.8 : 0);
  // So many things as they lie in a row of the mat.
  const inRow = (kind, n) => tetKey(kind, n, run.round.table ? 15 : 10, 0, run.round.table ? 100 : BIG);
  const trayBig = () => (run.grade < 2 ? 140 : 100);
  const beside = (i) => { const r = run.rows[i]; if (r.has) put(`beside${i}`, inRow(run.round.wants ? 'dua-xep' : 'ong-xep', r.has), besideU(), rowV(i), { turn: STRAIGHT }); };

  function start() {
    table.open();
    table.seat(TRADER, 4.6, -8, { sit: false, to: [0, 0] });
    table.seat(SAILOR, 7, -6.4, { sit: false, to: [0, 0] });
    table.seat(TIEM, -5, -8, { sit: false, to: [0, 0] });
    table.seat(CO, -1.9, -8.8, { sit: false, to: [0, 0] });
    table.seat(SO, 1, -8.2, { sit: false, to: [0, 0] });
    table.seat('friend:nghe', 1.4, 15.6, { sit: false, to: [0, 0] });
    put('mat', tetKey('chieu-doi', run.rows.length, Math.round(high() * 10)), 0, rowV((run.rows.length - 1) / 2), { turn: STRAIGHT });
    run.rows.forEach((r, i) => {
      if (!(run.round.turn && i)) put(`left${i}`, r.thing, LEFT, rowV(i), { turn: STRAIGHT });
      if (r.hens) put(`hens${i}`, tetKey('ga-xep', r.hens, BIG), BESIDE, rowV(i), { turn: STRAIGHT });
      beside(i);
    });
    const r = run.round;
    say(r.wants ? `${L}.price.hen` : `${L}.price`, { n: num(r.per ?? PRICE.ga) });
    after(2.6, () => {
      if (r.wants?.includes('vai')) { say(`${L}.price.cloth`); after(2.8, takes); return; }
      if (run.grade) takes();
      else lays();
    });
  }

  // ---------------------------------------------------------------- K: two tubes beside each fruit
  function lays() {
    const heap = HEAPS.one;
    put('one', tetKey('ong-xep', 5, 5, 1, BIG), ...heap, { turn: STRAIGHT });
    const open = () => run.rows.map((r, i) => ({ r, i })).filter(({ r }) => r.has < r.need);
    const places = () => open().map(({ i }) => ({ id: `left${i}`, u: LEFT + 0.6, v: rowV(i), up: 0.2, r: 1.4, fixed: true }));
    const lay = (i) => {
      run.rows[i].has += 1;
      table.step().idle = 0;
      put('goes', inRow('ong-xep', 1), ...heap, { turn: STRAIGHT });
      table.sound('pickup');
      fly('goes', BESIDE + run.rows[i].has * 0.6, rowV(i), { t: 0.35, arc: 1.3, then: () => { drop('goes'); beside(i); table.sound('tap'); } });
      if (open().length) return;
      wait();
      table.skill(SKILL[0], true, 1);
      after(0.8, enough);
    };
    begin({
      key: 'lay', act: 'put', icon: 'hand-give', one: true, keep: true, ask: `${L}.lay`, askAt: 'one', told: `${L}.lay`, show: () => 'one',
      spots: () => [{ id: 'one', u: heap[0], v: heap[1], up: 0.3, r: 2 }, ...places()], goal: () => places()[0], takers: () => places(),
      pull(x, a, b, over) {
        if (x !== 'one') return false;
        const i = over ?? (b[1] < 6 ? open().map(({ i: k }) => ({ id: `left${k}`, d: Math.abs(rowV(k) - b[1]) })).sort((p, q) => p.d - q.d)[0]?.id : null);
        if (!i) return false;
        lay(Number(i.slice(4)));
        return true;
      },
      pick(x) { if (x === 'one') return false; lay(Number(x.slice(4))); return true; },
      press() { lay(open()[0].i); },
    });
  }

  // ---------------------------------------------------------------- How much?
  const todo = () => run.rows.map((r, i) => ({ r, i })).filter(({ r }) => r.need && r.has < r.need);
  // The rows of this question: one row of the table of grade 5, and all of them in the other grades.
  const now = () => (run.round.table ? todo().slice(0, 1) : todo());
  const need = () => (run.round.turn ? now().length : now().reduce((a, { r }) => a + r.need - r.has, 0));
  const look = (n, unit = 0) => tetKey(fruits() ? 'dua-xep' : 'ong-xep', n, unit || (n > 5 ? 10 : 5), 1, trayBig());
  function takes() {
    const r = run.round;
    const [line, n] = r.wants ? [`${L}.ask.${r.wants.length > 2 ? 'both' : r.wants[0] === 'ga' ? 'hens' : 'cloth'}`, 0] : r.turn ? [`${L}.ask.fruits`, need() * r.per] : r.table ? [`${L}.ask.table`, now()[0].r.n] : [`${L}.ask.take`, r.fruits];
    const ask = [line, { n: num(n) }, TRADER];
    rice();
    takeSome(table, {
      key: 'take', run, units: r.units, heaps: HEAPS, board: BOARD, look, most: MOST, need, icon: 'hand-give', go, ask, told: [`${L}.how${fruits() ? '.fruits' : ''}`, {}, TIEM],
      onto: () => now().map(({ i }) => ({ id: run.round.turn ? 'mat' : `left${i}`, u: 0, v: rowV(i), r: 1.5 })),
      // In grade 2 Sò counts in steps.
      more: (k) => { if (r.units.length < 2 && !r.turn) ctx.callout(SO, `num.${k}`, {}, { asked: true, hand: true }); },
    });
  }
  // The rice of the ship, when the child finds the fruits for it.
  const rice = () => { if (!run.round.turn) return; if (need()) put('rice', tetKey('dong-ong', need() * run.round.per), 5.6, 9); else drop('rice'); };
  function go() {
    wait();
    let n = run.took;
    const was = need();
    let t = 0.2;
    for (const { r, i } of now()) {
      if (!n) break;
      const k = run.round.turn ? 1 : Math.min(n, r.need - r.has);
      n -= k;
      later(t, () => {
        if (run.round.turn) { put(`left${i}`, r.thing, ...BOARD, { turn: STRAIGHT }); fly(`left${i}`, LEFT, rowV(i), { t: 0.4, arc: 1.4 }); r.has = r.need; rice(); } else r.has += k;
        put('goes', inRow(run.round.wants ? 'dua-xep' : 'ong-xep', run.round.turn ? r.need : k), ...(run.round.turn ? [5.6, 9] : BOARD), { turn: STRAIGHT });
        fly('goes', besideU(), rowV(i), { t: 0.4, arc: 1.4, then: () => { drop('goes'); beside(i); table.sound('tap'); } });
      });
      t += 0.75;
    }
    const over = n;
    run.took = 0;
    put('board', look(over, run.round.units[1]), ...BOARD);
    run.tries += 1;
    after(t + 0.4, () => {
      if (need()) { say(`${L}.short${fruits() ? '.fruits' : ''}`); cheer(TRADER); takes(); if (run.tries > 1) table.help(); return; }
      table.skill(SKILL[run.grade], run.tries === 1 && !over, 2);
      if (over) { say(`${L}.over${fruits() ? '.fruits' : ''}`); table.change('board', look(0)); } else say(`${L}.enough.${fruits() ? 'fruits' : 'n'}`, { n: num(was + (run.round.table || fruits() ? 0 : run.round.per)) });
      cheer(TRADER, 2);
      cheer(SO);
      run.tries = 0;
      after(3, () => (todo().length ? takes() : enough()));
    });
  }
  function enough() {
    wait();
    say(`${L}.enough`);
    table.sound('win');
    for (const x of [TRADER, SAILOR, CO]) cheer(x, 2);
    after(2.4, chooses);
  }

  // ---------------------------------------------------------------- What does the family get? All of it is good
  const open = () => WANTS.filter((w) => !ctx.profile.flags[GOT(w)]);
  function chooses() {
    for (let i = 0; i < 9; i++) drop(`left${i}`, `beside${i}`, `hens${i}`);
    drop('mat', 'board', 'one', 'ten', 'goes', 'rice');
    const at = (w) => { const i = WANTS.indexOf(w); return [(i % 3) * 4.9 - 4.9, Math.floor(i / 3) * 5.4 - 1]; };
    for (const w of open()) put(`want-${w}`, tetKey('tranh-do', WANTS.indexOf(w)), ...at(w), { turn: STRAIGHT });
    let left = Math.min(CHOICES, open().length);
    const pictures = () => open().map((w) => ({ id: `want-${w}`, u: at(w)[0], v: at(w)[1], up: 0.5, r: 2.3 }));
    const ask = [`${L}.ask.want`, {}, CO];
    begin({
      key: 'want', act: 'choose', icon: 'hand-give', ask, question: ask, spots: pictures, choices: pictures,
      takers: () => [{ id: 'co', who: CO, u: -1.9, v: -8.8 }],
      pull(x, a, b, over) { if (over !== 'co' && b[1] > -4) return false; this.takes(x.slice(5)); return true; },
      pick(x) { this.takes(x.slice(5)); return true; },
      press() { table.ask(); },
      // With the big button only, his mother asks Sò, and he takes the first one that he likes.
      gives() { this.takes(open()[0]); },
      takes(w) {
        if (left <= 0) return;
        left -= 1;
        ctx.profile.flags[GOT(w)] = true;
        table.sound('pickup');
        fly(`want-${w}`, -1.9, -6.4, { t: 0.6, up: 2, arc: 1.5, then: () => later(0.6, () => drop(`want-${w}`)) });
        ctx.callout(SO, `mai.want.${w}`, {});
        cheer(SO, 2);
        if (!left) { wait(); after(2.4, ends); }
      },
      next: () => ({ id: `want-${open()[0]}`, from: at(open()[0]), drop: [-1.9, -7] }),
    });
  }
  function ends() {
    if (run.visit < 2) { say(`${L}.again`); after(2.6, close); return; }
    // The man tells what people say about An Tiêm, and An Tiêm says nothing.
    say(`${L}.court`, {}, SAILOR);
    ctx.note(PAGES.court);
    after(3.4, () => { ctx.say(`${L}.silent`); after(2.6, close); });
  }
  function close() { const { done } = run; end(); done?.(); }
  function end() { table.close(); run = null; }

  return matWork(table, {
    // o: { grade, visit (0 to 2: the first, the second, or the third ship), done }
    open({ grade = 1, visit = 0, done = null } = {}) {
      if (table.on()) return table.again();
      const round = TRADES[Math.max(0, Math.min(5, grade))][visit];
      run = { grade, visit, done, round, rows: rowsOf(round), took: 0, tries: 0 };
      start();
      return true;
    },
    end(why) { if (why === 'away') table.stand(); else if (run) end(); },
    state: () => (run ? { key: table.step()?.key ?? null, visit: run.visit, took: run.took, tries: run.tries, rows: run.rows.map((r) => [r.has, r.need]) } : null),
  });
}
