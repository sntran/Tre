// Work 3 of the island: làm ruộng (#246, docs/MAIANTIEM.md, step 8). The finger pulls the edge of the bed, and the bed becomes
// larger or smaller on the sand, one cell at a time, and the fence goes with it. Then the child plants, and sees if it fits.
// Nobody says a number that the child must find before the child sees it.
import { getEntity } from '../../core/world/state.js';
import { createTable } from '../../works/table.js';
import { matWork } from '../../works/mat.js';
import { tetKey } from '../../world/tetthings.js';
import { BED_HIGH, EDGE } from '../../world/fieldthings.js';
import { createGrip } from './grip.js';
import { GARDEN_AT } from './places.js';
import { TIEM, CO, SO } from './people.js';

export const FIELD_WORK = 'lam-ruong';
const H = Math.SQRT1_2;
// The beds lie along the picture of the land: x along a row, z from one row to the next one.
const on = (x, z, up = 0) => [(x - z) * H, (x + z) * H, up];
const back = ([u, v]) => [(u + v) * H, (v - u) * H];
const L = 'mai.field';
const SKILL = Object.freeze(['math.compare.100', 'math.count.120', 'math.rows.columns', 'math.perimeter', 'math.perimeter', 'math.area']);
const around = (w, h) => 2 * (Math.ceil(w) + Math.ceil(h));
const clamp = (v, [a, b]) => Math.max(a, Math.min(b, v));

// What the child does at a grade (pure). c: a cell in half blocks; x, z: the corner of the bed that stays; w, h: the first
// size; wide, deep: how far the edges go (one of them, or both); step: half a cell counts at grade 5; plants: how many
// there are; fence: so many pieces of fence for all.
export const FIELD_ROUNDS = Object.freeze([
  { c: 1.5, x: -3.6, z: -2.6, w: 5, h: 1, wide: [2, 6], plants: 10, short: 3, gap: 3.4 },
  { c: 1, x: -5, z: -3.6, w: 10, h: 1, deep: [1, 5], plants: 24, need: [10, 3] },
  { c: 1.3, x: -3.3, z: -4, w: 5, h: 1, deep: [1, 6], need: [5, 4], bunch: 5, bunches: 8 },
  { c: 0.95, x: -4.3, z: -5, w: 6, h: 4, wide: [3, 9], sum: 10, gap: 2.7 },
  { c: 0.9, x: -5.4, z: -4.6, w: 4, h: 4, wide: [3, 12], deep: [2, 8], plants: 48, fence: 30 },
  { c: 2.1, x: -5, z: -4.4, w: 2, h: 2, wide: [1, 5], deep: [1, 4], step: 0.5, need: [4, 2.5], bunch: 1, bunches: 14 },
]);
export const fieldRound = (grade) => ({ grade: Math.max(0, Math.min(5, Number(grade) || 0)), ...FIELD_ROUNDS[Math.max(0, Math.min(5, Number(grade) || 0))] });
// Does this bed hold all the plants, and does the fence go around it with one open place at the most? (grade 4)
export const fits = (r, w, h) => w * h === r.plants && around(w, h) <= r.fence + 1;

const HEAP = [-0.6, 8.2];
const BOARD = [3.9, 7.8];
const PILE = [-2.2, 8.4];
const CHILD = [-5.8, 7];

export function createField(ctx) {
  let run = null;
  const table = createTable(ctx, { id: FIELD_WORK, person: TIEM, child: CHILD, host: [-5, -6.4], look: [0, 0], centre: GARDEN_AT, view: () => [[-7, -18, 4], [7, -18, 4], [-7, 10.5], [7, 10.5]], lamps: [[-6.6, 0.6], [6.4, 4.4]], room: { u: [-11, 11], v: [-13, 11] }, light: [[0, -1, 15, 0.95, 0.6]] });
  const { put, fly, drop, say, begin, wait, later, after } = table;
  const num = (n) => ({ key: `num.${n}` });
  const cheer = (id, hops = 1) => { const e = getEntity(ctx.world(), id); if (e) e.cheer = { t: 0, hops, wave: true, hop: 0.4 }; };

  // ---------------------------------------------------------------- The beds
  const bedNow = () => run.beds[run.nth];
  const middle = (b) => on(b.x + (b.w * b.c) / 2, b.z + (b.h * b.c) / 2);
  const cell = (b, i, j) => on(b.x + (i + 0.5) * b.c, b.z + (j + 0.5) * b.c, BED_HIGH);
  const pieces = (b) => Math.min(around(b.w, b.h), run.round.fence ?? 99);
  const lines = () => (run.round.step ? 2 : 1);
  function lay(b) {
    put(b.id, tetKey('ruong', Math.round(b.w * 10), Math.round(b.h * 10), Math.round(b.c * 100), b.fence === undefined ? pieces(b) : b.fence, lines()), ...middle(b));
    if (run.round.fence && !b.done) { const n = run.round.fence - pieces(b); if (n > 0) put('rest', tetKey('dong-rao', n), 6, -1.4); else drop('rest'); }
  }
  const stakeAt = { wide: (b) => on(b.x + b.w * b.c + EDGE + 0.8, b.z + (b.h * b.c) / 2), deep: (b) => on(b.x + (b.w * b.c) / 2, b.z + b.h * b.c + EDGE + 0.8) };
  const AXES = ['deep', 'wide'];
  const stakes = () => AXES.filter((a) => run.round[a]);
  const putStakes = (b) => { for (const a of stakes()) put(a, tetKey('coc-keo', a === 'wide' ? 0 : 1), ...stakeAt[a](b)); };
  const sizeOf = (b, a) => (a === 'wide' ? b.w : b.h);
  // The edge a goes to n cells. With a fence of one length, the other edge comes in.
  function size(b, a, n) {
    const s = run.round.step ?? 1;
    const k = clamp(Math.round(n / s) * s, [Math.max(run.round[a][0], a === 'deep' ? run.rows : 0), run.round[a][1]]);
    if (k === sizeOf(b, a)) return;
    if (a === 'wide') b.w = k; else b.h = k;
    if (run.round.sum) b.h = run.round.sum - b.w;
    table.sound('notch');
    lay(b);
    putStakes(b);
  }
  // So many cells the finger went along the edge a.
  const along = (b, a, p, q) => { const [[x0, z0], [x1, z1]] = [back(p), back(q)]; return (a === 'wide' ? x1 - x0 : z1 - z0) / b.c; };
  const grip = createGrip();
  const inBed = (b, at, more = 1.6) => { const [x, z] = back(at); return x > b.x - more && x < b.x + b.w * b.c + more && z > b.z - more && z < b.z + b.h * b.c + more; };
  const bedSpot = (b) => { const [u, v] = middle(b); return { id: 'bed', u, v, r: 2, thing: b.id }; };

  // The child pulls the edge. more(): what else lies ready ({ id, u, v, r }), go(): this thing comes to the bed. want: the
  // size for a hand that knows.
  function pulls({ key = 'size', ask, told, show = null, things = () => [], go, want, gives }) {
    const b = bedNow();
    putStakes(b);
    const spots = () => [...stakes().map((a) => { const [u, v] = stakeAt[a](b); return { id: a, u, v, up: 1, r: 1.5 }; }), ...things()];
    begin({
      key, act: 'pull', icon: (id) => (run.round[id] ? 'hand-move' : 'hand-give'), ask, question: ask, askAt: stakes()[0], told, show: show ?? (() => stakes()[0]), choices: spots, spots,
      draws: (id) => Boolean(run.round[id]),
      drag(id, at) { const n = grip.drag(id, at, () => sizeOf(b, id)); if (n) size(b, id, n.from + along(b, id, n.a, n.b)); return true; },
      takers: (id) => (run.round[id] ? [] : [bedSpot(b)]),
      pull(id, a, at, over) {
        if (run.round[id]) { const n = grip.pull(id, a, at, () => sizeOf(b, id)); size(b, id, n.from + along(b, id, n.a, n.b)); table.step().idle = 0; table.step().blind = 0; return true; }
        if (over !== 'bed' && !inBed(b, at)) return false;
        go(id);
        return true;
      },
      // A press at the post moves the edge by one step, and after the last one it starts again.
      press(id) {
        if (!run.round[id]) { go(id); return; }
        const s = run.round.step ?? 1;
        const n = sizeOf(b, id) + s;
        size(b, id, n > run.round[id][1] ? run.round[id][0] : n);
        table.step().idle = 0;
      },
      keep: true,
      gives,
      next() {
        const w = want();
        const a = stakes().find((x) => sizeOf(b, x) !== w[x]);
        if (a) { const t = { ...b, ...(a === 'wide' ? { w: w.wide, h: run.round.sum ? run.round.sum - w.wide : b.h } : { h: w.deep }) }; return { id: a, from: stakeAt[a](b), drop: stakeAt[a](t) }; }
        const t = things()[0];
        return t ? { id: t.id, from: [t.u, t.v], drop: middle(b) } : null;
      },
    });
  }
  // With the big button only, An Tiêm pulls the edge himself, and the child goes on.
  const tiemPulls = (to, then) => { const b = bedNow(); say(`${L}.tiem.pulls`); wait(); let i = 0; for (const a of stakes()) { later(0.6 + 0.5 * i, () => size(b, a, to[a])); i += 1; } after(1.4 + 0.5 * i, then); };

  // ---------------------------------------------------------------- The plants
  const heapLook = () => tetKey('khay-cay', run.left);
  const heapNow = () => { if (run.left > 0) put('heap', heapLook(), ...HEAP); else drop('heap'); };
  const heapSpot = () => (table.has('heap') ? [{ id: 'heap', u: HEAP[0], v: HEAP[1], up: 0.5, r: 2 }] : []);
  // n plants go to the cells from the cell number k on, and the person counts on.
  function plants(b, k, n) {
    for (let i = 0; i < n; i++) {
      const [q, j] = [(k + i) % b.w, Math.floor((k + i) / b.w)];
      const id = `plant${run.nth}-${k + i}`;
      put(id, tetKey('hang-cay', 1, Math.round(b.c * 100)), ...HEAP, { up: 0.5 });
      fly(id, ...cell(b, q, j).slice(0, 2), { t: 0.35 + i * 0.04, up: BED_HIGH, arc: 1.4 });
    }
    table.sound('seed');
  }
  const unplant = () => { for (let i = 0; i < 100; i++) { const id = `plant${run.nth}-${i}`; if (table.has(id)) { fly(id, ...HEAP, { t: 0.5, up: 0.5, arc: 2, then: () => drop(id) }); } } };
  // One plant, or a whole row with one pull. unit(): how many go at once.
  function planting({ unit, total, then }) {
    const b = bedNow();
    for (const a of AXES) drop(a);
    const room = () => b.w * b.h;
    const spots = () => heapSpot();
    begin({
      key: 'plant', act: 'put', icon: 'seedling', one: true, keep: true, ask: `${L}.plant`, askAt: 'heap', told: `${L}.plant`, show: () => 'heap', spots, goal: () => bedSpot(b), takers: () => [bedSpot(b)],
      pull(id, a, at, over) { if (over !== 'bed' && !inBed(b, at)) return false; this.press(); return true; },
      press() {
        const n = Math.min(unit(), run.left, room() - run.set);
        if (n <= 0) return;
        plants(b, run.set, n);
        run.set += n;
        run.left -= n;
        run.rows = Math.ceil(run.set / b.w);
        table.step().idle = 0;
        heapNow();
        if (run.set % b.w === 0 || !run.left || unit() === 1) ctx.callout(TIEM, `num.${total ? total() : run.set}`, {});
        if (run.left && run.set < room()) return;
        wait();
        after(1.5, then);
      },
    });
  }

  function start() {
    const r = run.round;
    table.open();
    table.seat(TIEM, -5, -6.4, { sit: false, to: [0, 0] });
    table.seat(CO, 5, -5.6, { sit: false, to: [0, 0] });
    table.seat(SO, 1.4, -9, { sit: false, to: [0, 0] });
    table.seat('friend:nghe', 2.6, 16.5, { sit: false, to: [0, 0] });
    run.beds.push({ id: 'bed0', x: r.x, z: r.z, c: r.c, w: r.w, h: r.h });
    lay(run.beds[0]);
    [longer, tens, rows, sameFence, allFit, cover][r.grade]();
  }

  // ---------------------------------------------------------------- A flag at the bed that the child means
  function flag({ line, places, then, guess }) {
    const at = [1.2, 8];
    const id = `flag${run.flags}`;
    run.flags += 1;
    put(id, tetKey('co', 0), ...at);
    begin({
      key: 'guess', act: 'put', icon: 'hand-give', ask: line, question: line, askAt: id, told: `${L}.guess.how`, choices: places,
      spots: () => [{ id, u: at[0], v: at[1], r: 1.4 }, ...places()],
      takers: (x) => (x === id ? places() : []),
      pull(x, a, b, over) {
        if (x !== id) return false;
        const k = over ?? places().map((p) => ({ k: p.id, d: Math.hypot(p.u - b[0], p.v - b[1]) })).filter((p) => p.d < 2.6).sort((p, q) => p.d - q.d)[0]?.k;
        if (!k) return false;
        this.choose(k);
        return true;
      },
      pick(x) { if (x === id) return false; this.choose(x); return true; },
      press() { table.ask(); },
      gives() { say(`${L}.guess.so`, {}, SO); this.choose(guess); },
      choose(k) {
        const p = places().find((x) => x.id === k);
        run.guess = k;
        wait();
        table.sound('peck');
        fly(id, p.flag?.[0] ?? p.u, p.flag?.[1] ?? p.v, { t: 0.45, arc: 1.6, up: p.up ?? 0 });
        after(0.9, () => then(k));
      },
      next: () => { const p = places().find((x) => x.id === guess) ?? places()[0]; return { id, from: at, drop: [p.u, p.v] }; },
    });
  }
  const ofBed = (b, id) => { const [u, v] = middle(b); return { id, u, v, r: 1.7, thing: b.id, flag: on(b.x - 0.8, b.z + (b.h * b.c) / 2) }; };

  // ---------------------------------------------------------------- K: which bed is longer? Then one plant in each hole
  function longer() {
    const r = run.round;
    run.beds.push({ id: 'bed1', x: r.x, z: r.z + r.gap, c: r.c, w: r.short, h: 1 });
    lay(run.beds[1]);
    after(0.4, () => flag({
      line: `${L}.ask.longer`, guess: 'first', places: () => [ofBed(run.beds[1], 'second'), ofBed(run.beds[0], 'first')],
      then: (k) => { table.skill(SKILL[0], k === 'first', 1); say(k === 'first' ? `${L}.longer.right` : `${L}.longer.other`); after(1, even); },
    }));
  }
  function even() {
    run.nth = 1;
    run.left = 0;
    const same = () => run.beds[1].w === run.beds[0].w;
    const go = () => { if (!same()) { say(`${L}.even.not`); table.miss(); return; } wait(); say(`${L}.even.yes`); after(1.4, holes); };
    pulls({
      ask: `${L}.ask.even`, told: `${L}.even.how`, want: () => ({ wide: run.beds[0].w }), go,
      gives: () => tiemPulls({ wide: run.beds[0].w }, go),
    });
    // The bed is as long as the other one when the child lets the post go.
    const s = table.step();
    const { pull, press } = s;
    s.pull = function done(...a) { const out = pull.apply(this, a); if (same()) go(); return out; };
    s.press = function done(...a) { press.apply(this, a); if (same()) go(); };
  }
  function holes() {
    run.left = run.round.plants / 2;
    run.nth = 0;
    run.set = 0;
    drop(...AXES);
    heapNow();
    planting({ unit: () => 1, then: () => { run.nth = 1; run.set = 0; run.left = run.round.plants / 2; heapNow(); say(`${L}.holes.next`); planting({ unit: () => 1, total: () => run.round.plants / 2 + run.set, then: () => { say(`${L}.holes.full`); cheer(SO, 2); after(2.4, crab); } }); } });
  }

  // ---------------------------------------------------------------- Grade 1: rows of ten, and some more
  function tens() {
    run.left = run.round.plants;
    heapNow();
    const go = () => planting({ unit: () => (run.left >= 10 && run.set % 10 === 0 ? 10 : 1), then: full });
    const sizes = (ask) => pulls({ ask, told: `${L}.tens.how`, things: heapSpot, go, want: () => ({ deep: run.round.need[1] }), gives: () => tiemPulls({ deep: run.round.need[1] }, go) });
    const full = () => {
      if (run.left) { say(`${L}.no.room`); sizes(`${L}.ask.more`); return; }
      table.skill(SKILL[1], true, 2);
      say(`${L}.tens.end`, { n: num(run.set) });
      cheer(SO, 2);
      after(3, crab);
    };
    after(0.4, () => sizes([`${L}.ask.tens`]));
  }

  // ---------------------------------------------------------------- Grades 2 and 5: the size that An Tiêm names, and then how many?
  // things(): what the child puts on the board before it sees if it is enough.
  function ordered({ ask, told, wrong, next }) {
    const [w, h] = run.round.need;
    const go = () => { const b = bedNow(); if (b.h !== h || b.w !== w) { say(wrong); table.miss(); return; } for (const a of AXES) drop(a); drop('sign'); wait(); after(0.5, next); };
    const sign = { id: 'sign', u: 2.6, v: 8, up: 0.4, r: 1.5 };
    put('sign', tetKey('khay-cay', 5), sign.u, sign.v);
    after(0.4, () => pulls({ ask, told, things: () => [sign], go, want: () => ({ deep: h, wide: w }), gives: () => tiemPulls({ deep: h, wide: w }, go) }));
  }
  const rows = () => ordered({ ask: `${L}.ask.rows`, told: `${L}.rows.how`, wrong: `${L}.rows.wrong`, next: () => take({ look: tetKey('khay-cay', 5), ask: `${L}.ask.take`, need: 4, lays: rowGoes, end: `${L}.rows.end`, short: `${L}.rows.short`, over: `${L}.rows.over`, count: (k) => k * 5 }) });
  const cover = () => ordered({ ask: `${L}.ask.half`, told: `${L}.half.how`, wrong: `${L}.half.wrong`, next: () => take({ look: tetKey('gio-la'), ask: `${L}.ask.cover`, need: 10, lays: leafGoes, end: `${L}.cover.end`, short: `${L}.cover.short`, over: `${L}.cover.over`, count: (k) => k }) });
  function rowGoes(k) { const b = bedNow(); for (let i = 0; i < b.w; i++) { const id = `plant0-${k * b.w + i}`; put(id, tetKey('hang-cay', 1, Math.round(b.c * 100)), ...BOARD, { up: 0.5 }); fly(id, ...cell(b, i, k).slice(0, 2), { t: 0.4 + i * 0.05, up: BED_HIGH, arc: 1.5 }); } }
  // A basket covers one whole cell, or the two halves of two cells.
  function leafGoes(k) {
    const b = bedNow();
    const whole = Math.floor(b.h) * b.w;
    const c = Math.round(b.c * 100);
    const one = (id, h, x, z) => { put(id, tetKey('la-phu', 10, h, c), ...BOARD, { up: 0.5 }); fly(id, ...on(b.x + x * b.c, b.z + z * b.c).slice(0, 2), { t: 0.5, up: BED_HIGH, arc: 1.6 }); };
    if (k < whole) { one(`leaf${k}`, 10, (k % b.w) + 0.5, Math.floor(k / b.w) + 0.5); return; }
    for (const i of [0, 1]) one(`leaf${k}-${i}`, 5, (k - whole) * 2 + i + 0.5, Math.floor(b.h) + 0.25);
  }
  function take({ look, ask, need, lays, end, short, over, count }) {
    const r = run.round;
    const MANY = r.bunches;
    const spread = ([u, v], x, z) => { const [a, b] = on(x, z); return [u + a, v + b]; };
    const from = (i) => (r.bunch > 1 ? spread(PILE, 0, (i - (MANY - 1) / 2) * 0.62) : spread(PILE, ((i % 5) - 2) * 1.05, (Math.floor(i / 5) - 1) * 1.05));
    const to = (i) => (r.bunch > 1 ? spread(BOARD, 0, (i - (MANY - 1) / 2) * 0.56) : spread(BOARD, ((i % 4) - 1.5) * 1.06, (Math.floor(i / 4) - 1.5) * 1.06));
    const own = () => run.took - run.gone; // what lies on the board now
    for (let i = 0; i < MANY - run.took; i++) put(`unit${i}`, look, ...from(i));
    put('board', tetKey('lot-la'), ...BOARD);
    const top = () => (run.took < MANY ? { id: 'pile', thing: `unit${MANY - 1 - run.took}`, u: from(MANY - 1 - run.took)[0], v: from(MANY - 1 - run.took)[1], r: 1.6 } : null);
    const board = () => ({ id: 'board', thing: own() ? `got${run.took - 1}` : 'board', u: to(Math.max(0, own() - 1))[0], v: to(Math.max(0, own() - 1))[1], r: 2.2 });
    const spots = () => [...(top() ? [top()] : []), ...(own() ? [board()] : [])];
    const add = () => {
      const t = top();
      if (!t) return;
      const id = `got${run.took}`;
      drop(t.thing);
      put(id, look, t.u, t.v);
      fly(id, ...to(own()), { t: 0.35, arc: 1.2 });
      run.took += 1;
      table.sound('pickup');
      table.step().idle = 0;
      table.step().blind = 0;
    };
    const less = () => { run.took -= 1; drop(`got${run.took}`); put(`unit${MANY - 1 - run.took}`, look, ...from(MANY - 1 - run.took)); table.sound('pickup'); };
    const go = () => {
      wait();
      const n = Math.min(run.took, need);
      let t = 0.3;
      for (let k = run.gone; k < n; k++) { const q = k; later(t, () => { drop(`got${q}`); lays(q); table.sound('seed'); ctx.callout(CO, `num.${count(q + 1)}`, {}); }); t += 0.85; }
      run.gone = n;
      after(t + 0.5, () => {
        if (n < need) { say(short); take({ look, ask, need, lays, end, short, over, count }); return; }
        table.skill(SKILL[r.grade], run.took === need, 2);
        say(run.took > need ? over : end, { n: num(count(need)), k: num(count(run.took - need) || 1) });
        cheer(SO, 2);
        after(3.4, crab);
      });
    };
    begin({
      key: 'take', act: 'give', icon: (id) => (id === 'board' ? 'seedling' : 'hand-pick'), ask, question: ask, askAt: 'board', told: `${L}.take.how`, choices: spots, spots, keep: true,
      takers: (id) => (id === 'board' ? [bedSpot(bedNow()), { ...top(), id: 'pile', touch: false }] : [{ ...board(), id: 'board' }]),
      pull(id, a, b, over2) {
        if (id === 'board') {
          if (over2 === 'bed' || inBed(bedNow(), b)) { go(); return true; }
          if (own() && b[0] < 0.6) { less(); return true; }
          return false;
        }
        if (over2 !== 'board' && !(b[0] > 1.6 && b[1] > 3)) return false;
        add();
        return true;
      },
      pick(id) { if (id === 'board') return false; add(); return 'keep'; }, // as on the tray of take.js
      press(id) { if (id === 'board') go(); else add(); },
      // With the big button only, Mai cô takes some herself, and the bed shows if it is enough.
      gives() { say(`${L}.co.takes`, {}, CO); while (own() < Math.ceil(need / 2) && top() && run.took < need) add(); go(); },
      next: () => (run.took < need ? { id: 'pile', from: [top().u, top().v], drop: to(own()) } : { id: 'board', from: [board().u, board().v], drop: middle(bedNow()) }),
    });
  }

  // ---------------------------------------------------------------- Grade 3: the same fence, another shape
  const plantsNow = () => { run.left = bedNow().w * bedNow().h; run.set = 0; run.rows = 0; heapNow(); };
  function sameFence() {
    const longest = () => bedNow().w === run.round.wide[1];
    const go = () => { wait(); drop(...AXES); plantsNow(); planting({ unit: () => bedNow().w, then: second }); };
    const check = () => { if (longest()) go(); };
    after(0.4, () => {
      pulls({ ask: `${L}.ask.long`, told: `${L}.long.how`, want: () => ({ wide: run.round.wide[1] }), go, gives: () => tiemPulls({ wide: run.round.wide[1] }, go) });
      const s = table.step();
      const { pull, press } = s;
      s.pull = function done(...a) { const out = pull.apply(this, a); if (longest()) check(); return out; };
      s.press = function done(...a) { press.apply(this, a); check(); };
    });
  }
  function second() {
    const r = run.round;
    run.beds[0].done = true;
    run.nth = 1;
    run.beds.push({ id: 'bed1', x: r.x, z: r.z + r.gap, c: r.c, w: 8, h: 2 });
    lay(run.beds[1]);
    another(`${L}.ask.other`);
  }
  function another(ask) {
    const sign = { id: 'sign', u: HEAP[0], v: HEAP[1], up: 0.4, r: 1.7 };
    put('sign', tetKey('khay-cay', 10), sign.u, sign.v);
    const go = () => {
      const b = bedNow();
      if (b.w === run.beds[0].w) { say(`${L}.other.same`); table.miss(); return; }
      drop('sign', ...AXES);
      if (run.tries) { grow(); return; }
      const between = on(run.beds[0].x - 0.9, run.beds[0].z + 1.9);
      flag({ line: `${L}.ask.most`, guess: 'same', places: () => [{ id: 'same', u: between[0], v: between[1], r: 1.1, thing: 'none' }, ofBed(run.beds[0], 'first'), ofBed(run.beds[1], 'second')], then: grow });
    };
    pulls({ ask, told: `${L}.other.how`, things: () => [sign], go, want: () => ({ wide: 5 }), gives: () => tiemPulls({ wide: 5 }, go) });
  }
  function grow() {
    plantsNow();
    planting({ unit: () => bedNow().w, then: sees });
  }
  const MOST_TRIES = 3; // beds with the same fence, after the long one
  function sees() {
    const b = bedNow();
    const n = b.w * b.h;
    run.tries += 1;
    table.sound('pickup');
    cheer(SO, 2);
    say(`${L}.same.fence`, { a: num(run.beds[0].w * run.beds[0].h), b: num(n) }, SO);
    after(4, () => {
      if (b.w === 5 || run.tries >= MOST_TRIES) { table.skill(SKILL[3], run.guess === 'second', 2); say(`${L}.same.end`); after(3.4, crab); return; }
      unplant();
      after(0.8, () => another(`${L}.ask.still`));
    });
  }

  // ---------------------------------------------------------------- Grade 4: all the plants, and the fence that we have
  function allFit() {
    const r = run.round;
    const again = (ask) => {
      run.left = r.plants;
      run.set = 0;
      run.rows = 0;
      heapNow();
      pulls({ ask, told: `${L}.fit.how`, things: heapSpot, go, want: () => ({ deep: 6, wide: 8 }), gives: () => tiemPulls({ deep: 6, wide: 8 }, go) });
    };
    const go = () => { wait(); planting({ unit: () => bedNow().w, then: look }); };
    const look = () => {
      const b = bedNow();
      const empty = b.w * b.h - run.set;
      if (fits(r, b.w, b.h)) {
        table.skill(SKILL[4], !run.tries, 2);
        say(`${L}.fit.end`, { w: num(b.w), h: num(b.h) });
        cheer(SO, 2);
        after(3.6, crab);
        return;
      }
      run.tries += 1;
      say(run.left ? `${L}.fit.left` : empty ? `${L}.fit.empty` : `${L}.fit.gap`);
      const open = !run.left && !empty;
      if (open) { walks([[on(b.x + b.w * b.c + 3, b.z + b.h * b.c - 1)], [on(b.x + b.w * b.c + 1.2, b.z + b.h * b.c - 1)]], 0); later(3, () => drop('crab')); }
      after(3.2, () => { unplant(); after(0.8, () => again(`${L}.ask.again`)); });
    };
    after(0.4, () => again(`${L}.ask.fit`));
  }

  // ---------------------------------------------------------------- The night: a crab comes through the open place
  function walks(way, leaf, then = null) {
    run.leaf = leaf;
    put('crab', tetKey('cua', 0, leaf), ...way[0][0].slice(0, 2));
    let i = 1;
    const go = () => { if (i >= way.length) { run.crawls = false; then?.(); return; } const p = way[i][0]; i += 1; run.crawls = true; fly('crab', p[0], p[1], { t: 1.3, arc: 0, up: p[2] ?? 0, then: go }); };
    go();
  }
  function crab() {
    wait();
    drop('heap', 'rest', 'sign', 'board', ...AXES);
    for (let i = 0; i < 20; i++) drop(`unit${i}`, `got${i}`);
    for (let i = 0; i < run.flags; i++) drop(`flag${i}`);
    const b = run.beds.at(-1);
    b.done = true;
    b.fence = around(b.w, b.h) - 1;
    lay(b);
    ctx.clock(NIGHT);
    const X = b.x + b.w * b.c + EDGE;
    const Z = b.z + (Math.ceil(b.h) - 0.5) * (b.h * b.c) / Math.ceil(b.h);
    run.gap = on(X, Z);
    const [out, door, inside] = [on(X + 3.4, Z + 0.6), on(X + 0.6, Z), on(X - EDGE - b.c * 0.9, Z, BED_HIGH)];
    say(`${L}.night`);
    after(1.6, () => walks([[out], [door], [inside]], 0, () => {
      table.sound('notch');
      walks([[inside], [door], [out]], 1, () => drop('crab'));
      later(0.8, () => { cheer(SO, 3); say(`${L}.crab`, {}, SO); });
      after(3.6, gate);
    }));
  }
  function gate() {
    const at = [1.4, 8];
    const b = run.beds.at(-1);
    const look = tetKey('cong-tre', Math.round(((b.h * b.c) / Math.ceil(b.h)) * 100));
    put('gate', look, ...at);
    begin({
      key: 'gate', act: 'put', icon: 'hand-give', one: true, ask: `${L}.ask.gate`, askAt: 'gate', told: `${L}.ask.gate`, show: () => 'gate',
      spots: () => [{ id: 'gate', u: at[0], v: at[1], up: 0.5, r: 1.8 }], goal: () => ({ id: 'gap', u: run.gap[0], v: run.gap[1], r: 2 }),
      press() {
        wait();
        fly('gate', run.gap[0], run.gap[1], { t: 0.5, arc: 1.2, then: () => table.sound('thud') });
        after(1.2, () => { say(`${L}.end`); cheer(TIEM); after(3, () => { const { done } = run; end(); done?.(); }); });
      },
    });
  }
  const NIGHT = 19 * 60; // minutes
  function end() { table.close(); ctx.clock(null); run = null; }

  return { ...matWork(table, {
    // o: { grade, done }
    open({ grade = 1, done = null } = {}) {
      if (table.on()) return table.again();
      run = { done, round: fieldRound(grade), nth: 0, beds: [], rows: 0, set: 0, left: 0, took: 0, gone: 0, flags: 0, guess: null, tries: 0, leaf: 0, crawls: false, t: 0 };
      start();
      return true;
    },
    end(why) { if (why === 'away') table.stand(); else if (run) end(); },
    state: () => (run ? { key: table.step()?.key ?? null, nth: run.nth, beds: run.beds.map(({ x, z, c, w, h }) => ({ x, z, c, w, h })), set: run.set, left: run.left, took: run.took, gone: run.gone, guess: run.guess, tries: run.tries, round: run.round } : null),
  }),
  tick(dt) { table.tick(dt); if (run?.crawls) { run.t += dt; table.change('crab', tetKey('cua', Math.floor(run.t * 6) % 2, run.leaf)); } } };
}
// Where a cell of a bed lies, for the tests: [u, v] on the mat.
export const fieldCell = (b, i, j) => on(b.x + (i + 0.5) * b.c, b.z + (j + 0.5) * b.c).slice(0, 2);
