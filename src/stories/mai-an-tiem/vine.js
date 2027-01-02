// Work 4 of the island: đo dây dưa (#246, docs/MAIANTIEM.md, step 9). Each morning of the story the vine is longer. The child
// measures it, a culm of bamboo of the same length stands beside the one of yesterday, and the child pulls up the culm of
// the next morning before it sees the vine. Nobody says that a guess was wrong.
import { getEntity } from '../../core/world/state.js';
import { createTable, LOW } from '../../works/table.js';
import { matWork } from '../../works/mat.js';
import { tetKey } from '../../world/tetthings.js';
import { createGrip } from './grip.js';
import { GARDEN_AT } from './places.js';
import { TIEM, CO, SO } from './people.js';

export const VINE = 'do-day';
const L = 'mai.vine';
const SKILL = Object.freeze(['math.compare.100', 'math.count.120', 'math.addsub.100', 'math.frac.equiv', 'math.mul.10', 'math.graph.picture']);
const STRAIGHT = Math.PI / 4; // along the picture

// What the child does at a grade (pure). days: how long the vine is each morning; the last one is the morning that the child
// thinks of first. unit: half blocks of one hand span on the ground; up: the same on a culm. parts: the pieces that lie ready.
// step: how finely the child can pull.
const ROUNDS = Object.freeze([
  { two: [[4, 3], [5, 6], [6, 8.5]], unit: 1.25 },
  { days: [2, 4, 6, 8], unit: 1.4, up: 0.55, parts: [1], step: 1 },
  { days: [2, 5, 8, 11], unit: 1.05, up: 0.42, parts: [1], step: 1, more: true },
  { days: [1.5, 2.75, 4, 5.25], unit: 2.1, up: 0.85, parts: [1, 0.5, 0.25], step: 0.25, lines: 4 },
  { days: [3, 5, 7, 9, 11], unit: 1.05, up: 0.42, parts: [1], step: 1, times: 3 },
  { days: [2.5, 4, 5.5, 7], unit: 1.6, up: 0.65, step: 0.5, lines: 2, points: true },
]);
export const vineRound = (grade) => { const g = Math.max(0, Math.min(5, Number(grade) || 0)); return { grade: g, ...ROUNDS[g] }; };

const ROOT = [-5.9, -3]; // the root of the vine
const STICK = -1.7; // the line of the pieces, or of the stick with lines
const FOOT = 10.4; // where the culms stand
const WIDE = 1.9; // from one culm to the next one
const HEAPS = [[-2.6, 2], [0, 2], [2, 2]];
const SUN = [5.6, 2.6];
const CHILD = [-6, 12.2];
const NIGHT = 21 * 60; // minutes
const MORNING = 7 * 60;
const GROWS = 1.1; // seconds

export function createVine(ctx) {
  let run = null;
  const table = createTable(ctx, { id: VINE, person: TIEM, child: CHILD, host: [-4.6, -7.6], look: [0, 0], centre: GARDEN_AT, view: () => [[-7, -17, 4], [7, -17, 4], [-7, 13], [7, 13]], lamps: [[-6.8, -0.6]], room: { u: [-11, 11], v: [-13, 14] }, light: [[0, 0, 15, 0.95, 0.6]] });
  const { put, fly, drop, say, begin, wait, later, after } = table;
  const num = (n) => ({ key: `num.${n}` });
  const cheer = (id, hops = 1) => { const e = getEntity(ctx.world(), id); if (e) e.cheer = { t: 0, hops, wave: true, hop: 0.4 }; };
  const r = () => run.round;
  const same = (a, b) => Math.abs(a - b) < 0.01;
  const hundred = (x) => Math.round(x * 100);
  const columns = () => r().days.length;
  const columnAt = (d) => (d - (columns() - 1) / 2) * WIDE + 0.9;
  const long = () => r().days[run.day];

  function vine(n, k = 0, v = ROOT[1]) { put(`vine${k}`, tetKey('day-dua', hundred(Math.max(0.4, n * r().unit)), k), ROOT[0], v, { turn: STRAIGHT }); }
  const culm = (d, n, kind = 0, from = 0) => put(`${kind ? 'think' : 'culm'}${d}`, tetKey('thanh-tre', hundred(n), hundred(r().up), kind, hundred(from)), columnAt(d), FOOT - (kind ? 0.5 : 0), { up: 0.2, turn: STRAIGHT });
  // The bead of a day on its post (grade 5).
  const bead = (d, n, kind = 0) => put(`${kind ? 'think' : 'bead'}${d}`, tetKey('hat-do', kind), columnAt(d), FOOT, { up: 0.2 + n * r().up, turn: STRAIGHT });

  function start() {
    table.open();
    table.seat(TIEM, -4.6, -7.6, { sit: false, to: [0, 0] });
    table.seat(CO, -0.6, -8.6, { sit: false, to: [0, 0] });
    table.seat(SO, 3, -7.6, { sit: false, to: [0, 0] });
    table.seat('friend:nghe', 2.6, 16.5, { sit: false, to: [0, 0] });
    if (r().two) { pair(0); return; }
    vine(r().days[0]);
    put('foot', tetKey('chan-tre', columns(), hundred(WIDE)), columnAt(0) + ((columns() - 1) / 2) * WIDE, FOOT, { turn: STRAIGHT });
    if (r().points) for (let d = 0; d < columns(); d++) put(`post${d}`, tetKey('cot-diem', 8, hundred(r().up), 2), columnAt(d), FOOT, { up: 0.2, turn: STRAIGHT });
    if (r().lines || r().more) put('stick', tetKey('thuoc-gang', Math.floor(11.8 / r().unit), hundred(r().unit), r().lines ?? 1), ROOT[0], STICK + (r().points ? 0 : 1.15), { turn: STRAIGHT });
    after(0.6, measure);
  }
  // A night goes by, and the vine is longer.
  function night(then, grow) {
    wait();
    ctx.clock(NIGHT);
    say(`${L}.night`);
    after(1.6, () => { ctx.clock(MORNING); run.grow = { t: 0, grow, then }; table.sound('whoosh'); });
  }
  function growNow(dt) {
    const g = run.grow;
    g.t = Math.min(GROWS, g.t + dt);
    g.grow(g.t / GROWS);
    if (g.t >= GROWS) { run.grow = null; cheer(SO); after(0.5, g.then); }
  }
  const grip = createGrip();
  const mix = (a, b, k) => a + (b - a) * k;

  // ---------------------------------------------------------------- K: two vines side by side
  const LANES = [-3, 0.6];
  function pair(d) {
    run.day = d;
    const now = r().two[d];
    if (!d) { vine(now[0], 0, LANES[0]); vine(now[1], 1, LANES[1]); after(0.6, () => which(`${L}.ask.longer`, false)); return; }
    const was = r().two[d - 1];
    const grow = (k) => { vine(mix(was[0], now[0], k), 0, LANES[0]); vine(mix(was[1], now[1], k), 1, LANES[1]); };
    if (d < 2) night(() => which(`${L}.ask.longer`, false), grow);
    // The last morning: the child says it first, and then looks.
    else after(0.4, () => which(`${L}.ask.soon`, true, () => night(() => { table.skill(SKILL[0], run.guess === longerNow(), 1); say(`${L}.soon.${longerNow()}`); cheer(SO, 2); after(3, days); }, grow)));
  }
  const longerNow = () => (r().two[run.day][0] > r().two[run.day][1] ? 0 : 1);
  function which(line, before, then) {
    const places = () => [1, 0].map((k) => ({ id: `lane${k}`, thing: `vine${k}`, u: ROOT[0] + 2, v: LANES[k], r: 1.9 }));
    flag(line, places, (id) => {
      const k = Number(id.slice(4));
      run.guess = k;
      if (before) { then(); return; }
      table.skill(SKILL[0], k === longerNow(), 1);
      say(k === longerNow() ? `${L}.longer.right` : `${L}.longer.other`);
      table.point(ROOT[0] + r().two[run.day][longerNow()] * r().unit, LANES[longerNow()]);
      after(2.6, () => { drop('flag'); pair(run.day + 1); });
    }, `lane${longerNow()}`);
  }
  function flag(line, places, then, right) {
    const at = [1, 7];
    put('flag', tetKey('co', 0), ...at);
    begin({
      key: 'flag', act: 'put', icon: 'hand-give', ask: line, question: line, askAt: 'flag', told: `${L}.flag.how`, choices: places,
      spots: () => [{ id: 'flag', u: at[0], v: at[1], r: 1.4 }, ...places()], takers: (id) => (id === 'flag' ? places() : []),
      pull(id, a, b, over) {
        if (id !== 'flag') return false;
        const near = places().map((p) => ({ k: p.id, d: Math.abs(p.v - b[1]) + (p.narrow ? Math.abs(p.u - b[0]) * 3 : 0) })).sort((p, q) => p.d - q.d)[0];
        const k = over ?? (near.d < 3 ? near.k : null);
        if (!k) return false;
        this.choose(k);
        return true;
      },
      pick(id) { if (id === 'flag') return false; this.choose(id); return true; },
      press() { table.ask(); },
      gives() { say(`${L}.so.guess`, {}, SO); this.choose(places()[0].id); },
      choose(id) {
        const p = places().find((x) => x.id === id);
        wait();
        table.sound('peck');
        fly('flag', ...(p.flag ?? [ROOT[0] - 0.7, p.v]), { t: 0.45, arc: 1.6 });
        after(0.9, () => then(id));
      },
      next: () => { const p = places().find((x) => x.id === right) ?? places()[0]; return { id: 'flag', from: at, drop: [p.u, p.v] }; },
    });
  }

  // ---------------------------------------------------------------- The morning: how long is the vine?
  function measure() {
    if (r().points) { point(); return; }
    // At grade 4 the vine of the first day gives the stick, and the later culms come from the others.
    if (r().times && run.day) { stands(); return; }
    lay();
  }
  const laid = () => run.pieces.reduce((a, b) => a + b, 0);
  const from = () => (r().more && run.day ? r().days[run.day - 1] : 0); // grade 2 measures only what is new
  function lay() {
    run.pieces = [];
    const kinds = r().parts;
    const u = r().unit;
    kinds.forEach((w, i) => put(`heap${i}`, tetKey('gang-tay', hundred(w * u), i), ...HEAPS[i], { turn: STRAIGHT }));
    const start2 = () => (r().grade === 1 ? run.kept : from());
    const end2 = () => start2() + laid();
    const goal = () => ({ id: 'line', u: ROOT[0] + (end2() + 0.5 * Math.min(1, long() - end2())) * u, v: STICK, r: 1.3 });
    const first = () => kinds.findIndex((w) => w <= long() - end2() + 0.01);
    const line = `${L}.ask.${kinds.length > 1 ? 'parts' : from() ? 'more' : 'spans'}`;
    begin({
      key: 'lay', act: 'put', icon: 'hand-give', one: kinds.length === 1, keep: true, ask: line, askAt: 'heap0', told: `${L}.lay.how`, show: () => `heap${Math.max(0, first())}`,
      spots: () => kinds.map((w, i) => ({ id: `heap${i}`, u: HEAPS[i][0], v: HEAPS[i][1], r: 1.1 })), goal, takers: () => [goal()],
      pull(id, a, b) {
        if (Math.abs(b[1] - (STICK + ROOT[1]) / 2) > 2.4) return false;
        // A piece that lies beside the last one leaves a gap: it goes back (#246: end to end, with no gap).
        const at = (b[0] - ROOT[0]) / u;
        if (kinds.length === 1 && at > end2() + 2) { table.sound('thud'); table.tell(`${L}.gap`, 'vine0'); return true; }
        this.press(id);
        return true;
      },
      press(id) {
        const i = Number((id ?? 'heap0').slice(4)) || 0;
        const w = kinds[i];
        if (end2() + w > long() + 0.01) { table.sound('thud'); say(`${L}.too.long`); table.miss(0); return; }
        const n = run.pieces.length;
        const mid = end2() + w / 2;
        run.pieces.push(w);
        const name = `piece${run.day}-${n}`;
        put(name, tetKey('gang-tay', hundred(w * u), from() ? 3 : i), ...HEAPS[i], { turn: STRAIGHT });
        fly(name, ROOT[0] + mid * u, STICK, { t: 0.35, arc: 1.2 });
        table.sound('peck');
        table.step().idle = 0;
        if (kinds.length === 1) ctx.callout(TIEM, `num.${r().grade === 1 ? end2() : n + 1}`, {});
        if (!same(end2(), long())) return;
        run.kept = long();
        table.skill(SKILL[r().grade], true, r().grade > 1 ? 2 : 1);
        wait();
        after(1.1, () => { if (from()) say(`${L}.more.end`, { n: num(run.pieces.length) }); after(from() ? 1.8 : 0, stands); });
      },
    });
  }
  // The pieces stand up as a culm beside the one of yesterday.
  function stands() {
    wait();
    if (r().times && !run.day) for (let n = 0; n < run.pieces.length; n++) drop(`piece0-${n}`);
    culm(run.day, long(), 0, from());
    const c = table.thing(`culm${run.day}`);
    Object.assign(c, { u: ROOT[0] + 3, v: STICK });
    fly(`culm${run.day}`, columnAt(run.day), FOOT, { t: 0.6, up: 0.2, arc: 2 });
    table.sound('creak');
    if (r().grade === 3) for (let n = 0; n < run.pieces.length; n++) { const id = `piece${run.day}-${n}`; later(0.5, () => drop(id)); }
    later(0.5, () => { for (let i = 0; i < 3; i++) drop(`heap${i}`); });
    after(1.2, next);
  }
  // Grade 5: the bead of the day goes as high as the vine is long on the stick.
  function point() {
    const d = run.day;
    run.pulled = 0;
    bead(d, 0);
    const put2 = (n) => { run.pulled = n; bead(d, n); table.sound('notch'); };
    const ok = () => same(run.pulled, long());
    const look = () => { if (ok()) { wait(); table.skill(SKILL[5], true, 2); say(`${L}.point.right`); cheer(SO); after(1.8, next); } };
    pullUp({ id: `bead${d}`, column: d, key: 'point', ask: `${L}.ask.point`, told: `${L}.point.how`, set: put2, now: () => run.pulled, want: long, done: () => { if (ok()) look(); else { say(`${L}.point.not`); table.miss(0); } }, gives: () => { say(`${L}.tiem.pulls`); put2(long()); look(); } });
  }
  // The child pulls a thing up at a column. sun: a touch on the sun says that it is enough.
  function pullUp({ id, column, key, ask, told, set, now, want, done, sun = false, gives }) {
    const top = () => 0.2 + now() * r().up;
    const base = FOOT - (sun && !r().points ? 0.5 : 0);
    const max = () => Math.floor(12 / r().unit / r().step) * r().step;
    const spots = () => [{ id, u: columnAt(column), v: base, up: top(), r: 1.5 }, ...(sun && run.moved ? [{ id: 'sun', u: SUN[0], v: SUN[1], up: 0.9, r: 1.9 }] : [])];
    const put2 = (n) => { const k = Math.max(r().step, Math.min(max(), Math.round(n / r().step) * r().step)); if (!same(k, now())) set(k); };
    begin({
      key, act: 'pull', icon: 'hand-move', ask, question: ask, askAt: id, told, show: () => id, choices: spots, spots, keep: true,
      draws: (x) => x === id,
      // LOW half blocks up the picture are one half block up. The places are on the thing, which goes up with the finger.
      drag(x, at) { const n = grip.drag(x, at && [at[0], at[1] - top() * LOW], now); if (n) { put2(n.from + (n.a[1] - n.b[1]) / LOW / r().up); run.moved = true; } return true; },
      pull(x, a, b) { if (x !== id) return false; const n = grip.pull(x, [a[0], a[1] - top() * LOW], [b[0], b[1] - top() * LOW], now); put2(n.from + (n.a[1] - n.b[1]) / LOW / r().up); run.moved = true; table.step().idle = 0; table.step().blind = 0; if (!sun) done(); return true; },
      pick(x) { if (x !== 'sun') return false; done(); return true; },
      press(x) { if (x === 'sun') { done(); return; } put2(now() + r().step > max() ? r().step : now() + r().step); run.moved = true; table.step().idle = 0; if (!sun && same(now(), want())) done(); },
      gives,
      next() {
        if (sun && same(now(), want()) && run.moved) return { id: 'sun', at: SUN };
        const v = (n) => base - (0.2 + n * r().up) * LOW + top() * LOW;
        return { id, from: [columnAt(column), v(now())], drop: [columnAt(column), v(want())] };
      },
    });
  }

  function next() {
    const last = columns() - 1;
    if (run.day + 1 < last) { grows(run.day + 1, measure); return; }
    if (r().times && !run.tripled) { triple(); return; }
    think();
  }
  function grows(d, then) {
    const was = long();
    night(then, (k) => { run.day = d; vine(mix(was, r().days[d], k)); });
  }
  // The morning that is still to come: the child pulls up its culm first.
  function think() {
    const d = columns() - 1;
    run.guess = r().step;
    run.moved = false;
    const show = (n) => { run.guess = n; if (r().points) bead(d, n, 1); else culm(d, n, 1); };
    show(r().step);
    put('sun', tetKey('mat-troi'), ...SUN, { turn: STRAIGHT });
    const see = () => {
      wait();
      drop('sun');
      grows(d, () => {
        if (r().points) bead(d, long()); else { culm(d, long()); Object.assign(table.thing(`culm${d}`), { u: ROOT[0] + 3, v: STICK }); fly(`culm${d}`, columnAt(d) + 0.5, FOOT, { t: 0.6, up: 0.2, arc: 2 }); }
        table.sound('creak');
        const right = same(run.guess, long());
        table.skill(SKILL[r().grade], right, 2);
        after(1.2, () => { say(right ? `${L}.next.right` : `${L}.next.other`); cheer(SO, 2); after(3.4, days); });
      });
    };
    pullUp({
      id: `think${d}`, column: d, key: 'think', sun: true, ask: `${L}.ask.${r().points ? 'bead' : 'next'}`, told: `${L}.next.how`, set: (n) => { show(n); table.sound('notch'); }, now: () => run.guess, want: () => r().days[d], done: see,
      gives: () => { say(`${L}.so.pulls`, {}, SO); show(r().days[d - 1] + r().step); after(1, see); },
    });
  }

  // ---------------------------------------------------------------- Grade 4: on which morning was it three times as long?
  function triple() {
    run.tripled = true;
    const places = () => r().days.slice(1, -1).map((n, i) => ({ id: `day${i + 1}`, thing: `culm${i + 1}`, u: columnAt(i + 1), v: FOOT, up: 1, r: 1.1, narrow: true, flag: [columnAt(i + 1) + 0.5, FOOT + 1.1] }));
    flag(`${L}.ask.triple`, places, (id) => { run.guess = Number(id.slice(3)); again(); }, `day${r().days.indexOf(r().days[0] * r().times)}`);
  }
  // The stick of the first day goes along the vine of today, end to end.
  function again() {
    const w = r().days[0];
    const u = r().unit;
    let n = 0;
    const at = [-1.6, 2];
    const look = tetKey('gang-tay', hundred(w * u), 3);
    put('rod', look, ...at, { turn: STRAIGHT });
    const goal = () => ({ id: 'line', u: ROOT[0] + (n + 0.5) * w * u, v: STICK, r: 1.6 });
    begin({
      key: 'rods', act: 'put', icon: 'hand-give', one: true, keep: true, ask: `${L}.ask.rods`, askAt: 'rod', told: `${L}.ask.rods`, show: () => 'rod',
      spots: () => [{ id: 'rod', u: at[0], v: at[1], r: 1.6 }], goal, takers: () => [goal()],
      pull(id, a, b) { if (Math.abs(b[1] - (STICK + ROOT[1]) / 2) > 2.4) return false; this.press(); return true; },
      press() {
        put(`rod${n}`, look, ...at, { turn: STRAIGHT });
        fly(`rod${n}`, goal().u, STICK, { t: 0.4, arc: 1.3 });
        n += 1;
        table.sound('peck');
        ctx.callout(TIEM, `num.${n}`, {});
        if (n < r().times) return;
        wait();
        drop('rod');
        const day = r().days.indexOf(w * r().times);
        table.skill(SKILL[4], run.guess === day, 2);
        after(1.3, () => { say(run.guess === day ? `${L}.triple.right` : `${L}.triple.other`); cheer(SO, 2); after(3, () => { drop('flag'); for (let i = 0; i < n; i++) drop(`rod${i}`); think(); }); });
      },
    });
  }

  function days() {
    wait();
    ctx.say(`${L}.days`);
    after(3.6, () => { say(`${L}.end`); after(3, () => { const { done } = run; end(); done?.(); }); });
  }
  function end() { table.close(); ctx.clock(null); run = null; }

  return { ...matWork(table, {
    // o: { grade, done }
    open({ grade = 1, done = null } = {}) {
      if (table.on()) return table.again();
      run = { done, round: vineRound(grade), day: 0, pieces: [], kept: 0, guess: null, pulled: 0, moved: false, tripled: false, grow: null };
      start();
      return true;
    },
    end(why) { if (why === 'away') table.stand(); else if (run) end(); },
    state: () => (run ? { key: table.step()?.key ?? null, day: run.day, laid: laid(), guess: run.guess, pulled: run.pulled, round: run.round } : null),
  }),
  tick(dt) { table.tick(dt); if (run?.grow) growNow(dt); } };
}
// Where the root, the line of the pieces, and the foot of the culms are, for the tests.
export const VINE_PLACES = Object.freeze({ ROOT, STICK, FOOT });
