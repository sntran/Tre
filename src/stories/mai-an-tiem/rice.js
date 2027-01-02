// Work 1 of the island: chia gạo (#244, docs/MAIANTIEM.md, step 4). One strip of the mat is one day, and the tubes of rice lie
// in it. The child guesses first with a flag, and then lays the tubes, day by day, and sees where they end. Nobody tells the
// number before the child sees it, and nobody says that a guess was wrong.
import { getEntity } from '../../core/world/state.js';
import { createTable } from '../../works/table.js';
import { matWork } from '../../works/mat.js';
import { tetKey } from '../../world/tetthings.js';
import { STRIP } from '../../world/islandthings.js';
import { giveEach } from './each.js';
import { RICE_AT } from './places.js';
import { TIEM, CO, SO } from './people.js';

export const RICE = 'chia-gao';
const H = Math.SQRT1_2;
// The strips lie along the picture of the land: x from one day to the next one, z from the head of a strip to its foot.
const on = (x, z, up = 0) => [(x - z) * H, (x + z) * H, up];
const back = ([u, v]) => [(u + v) * H, (v - u) * H];
const HEAD = -4.45; // the sign of the day
const FOOT = 3.7; // the flag of the guess
const TUBES = Object.freeze([-2.6, -1.02, 0.56, 2.14]); // the places of the tubes of one day
const PARTS = Object.freeze([-2.2, -1.2, -0.2, 0.8]); // the same for the parts of a tube
const L = 'mai.rice';
const SKILL = Object.freeze(['math.count.120', 'math.share.equal', 'math.rows.columns', 'math.div.10', 'math.div.10', 'math.frac.division']);

// What the child does at a grade (pure). tubes; people; part: 1 when the things on the strips are fourth parts of a tube;
// strips: the days on the mat, always more than the rice; full: the days with rice; rest: the tubes that are left;
// then: the people in the second laying of the same rice (grade 3).
export function riceRound(grade) {
  const g = Math.max(0, Math.min(5, Number(grade) || 0));
  if (!g) return { grade: 0, tubes: 4, people: 4 };
  const r = [null, { tubes: 12, people: 3, strips: 7 }, { tubes: 15, people: 3, strips: 8 }, { tubes: 24, people: 3, strips: 11, then: 4 }, { tubes: 50, people: 4, strips: 14 }, { tubes: 9, people: 3, strips: 14, part: 1 }][g];
  const all = r.tubes * (r.part ? 4 : 1);
  return { grade: g, ...r, all, full: Math.floor(all / r.people), rest: all % r.people };
}
// From this grade on, a pull takes the rice of a whole day, when the child laid so many days with its own hands.
const WHOLE_FROM = 3;
const OWN = [2, 1]; // days in the first laying, and in the second one

const SO_SAYS = 2; // Sò likes the third day, for each rice

export function createRice(ctx) {
  let run = null;
  const half = () => (run.round.strips * STRIP.wide) / 2;
  const view = () => {
    if (!run?.round.grade) return [[-7, -6, 8.4], [7, -6, 8.4], [-6, 7], [6, 7]];
    const w = half();
    return [on(-w + 0.6, -7, 8.2), on(-w + 7, -7, 4), on(-w + 0.6, 7), on(w + 0.5, 3.6), on(w + 0.5, -4)];
  };
  const table = createTable(ctx, { id: RICE, person: CO, child: [0, 6], host: [-3, -5], look: [0, 2], centre: RICE_AT, view, lamps: [[-8, 0]], room: { u: [-11, 11], v: [-10, 10] }, light: [[0, 0, 14, 0.95, 0.6]] });
  const { put, fly, drop, say, begin, wait, later, after } = table;
  const num = (n) => ({ key: `num.${n}` });
  const cheer = (id, hops = 1) => { const e = getEntity(ctx.world(), id); if (e) e.cheer = { t: 0, hops, wave: true, hop: 0.4 }; };
  const stripX = (i) => -half() + (i + 0.5) * STRIP.wide;
  const look = (k) => tetKey('ong-gao', run.round.part ? k : 4);

  function start() {
    table.open();
    if (!run.round.grade) { evening(); return; }
    const w = half();
    const heapHalf = (Math.max(3, Math.ceil(run.round.tubes / 9) + 2) * 0.82) / 2;
    const [x0, x1] = [-w + (run.round.strips > 11 ? 2.6 : 1.4), -w + 1.2]; // the heap at the left before the mat, and the people behind its middle
    run.at = { heap: on(x0 + heapHalf, 6.3), take: on(x0 + heapHalf * 2 + 4.4, 5.2), board: on(x0 + heapHalf * 2 + 6.8, 5.4), flag: on(x0 + heapHalf * 2 + 4.6, 4.9), jar: on(x1 + 7.4, -6.6) };
    const people = [[CO, x1], [TIEM, x1 + 2.7], [SO, x1 + 5.2]];
    for (const [id, x] of people) table.seat(id, ...on(x, -7).slice(0, 2), { sit: false, to: on(0, 1).slice(0, 2) });
    table.seat('hero', ...on(x0 + heapHalf * 2 + 2.6, 7.2).slice(0, 2), { to: on(0, 0).slice(0, 2) });
    put('mat-days', tetKey('chieu-ngay', run.round.strips), ...on(0, 0));
    for (let i = 0; i < run.round.strips; i++) put(`sign${i}`, tetKey('dau-ngay', 0), ...on(stripX(i), HEAD), { up: 0.08 });
    put('heap', tetKey('dong-ong', run.round.tubes), ...run.at.heap);
    say(`${L}.need${run.round.part ? '.part' : ''}`, { n: num(run.round.people) });
    after(1.2, guess);
  }

  // ---------------------------------------------------------------- K: a tube for each person. Is it enough?
  const HANDS = Object.freeze({ tiem: [-1.9, -1.6, 1.7], co: [1.9, -1.6, 1.7], so: [4.2, 1.4, 1.1], child: [-4.2, 1.4, 1.1] });
  const WHO = Object.freeze({ tiem: TIEM, co: CO, so: SO, child: 'hero' });
  function evening() {
    table.seat(CO, 2.4, -3, { sit: false, to: [1, 4] });
    table.seat(TIEM, -2.4, -3, { sit: false, to: [-1, 4] });
    table.seat(SO, 5.2, 0.6, { sit: false, to: [0, 4] });
    table.seat('hero', -5.2, 0.6, { sit: false, to: [0, 4] });
    const from = (i) => [-2.4 + i * 1.6, 4.6];
    for (let i = 0; i < 4; i++) put(`tube${i}`, tetKey('ong-gao', 4), ...from(i));
    run.fed = giveEach(table, {
      key: 'each', ask: `${L}.ask.each`, things: [0, 1, 2, 3].map((i) => `tube${i}`), from, to: HANDS, who: WHO, given: (k) => cheer(WHO[k]),
      done: () => { table.skill(SKILL[0], true, 1); say(`${L}.enough`); for (const id of Object.values(WHO)) cheer(id); after(2.6, knows); },
    });
  }

  // ---------------------------------------------------------------- The guess: a flag at the foot of a day
  function guess() {
    const nth = run.nth;
    put(`flag${nth}`, tetKey('co', nth), ...run.at.flag);
    const feet = () => Array.from({ length: run.round.strips }, (_, i) => { const [u, v] = on(stripX(i), FOOT - 1.4); return { id: `foot${i}`, u, v, r: 0.9, thing: 'none' }; });
    const line = `${L}.ask.${run.round.part ? 'meals' : nth ? 'four' : 'days'}`;
    begin({
      key: 'guess', act: 'put', icon: 'hand-give', ask: line, question: line, askAt: `flag${nth}`, told: `${L}.guess.how`, choices: feet,
      spots: () => [{ id: `flag${nth}`, u: run.at.flag[0], v: run.at.flag[1], r: 1.3 }, ...feet()],
      takers: (id) => (id === `flag${nth}` ? feet() : []),
      pull(id, a, b, over) {
        if (id !== `flag${nth}`) return false;
        const i = over ? Number(over.slice(4)) : stripAt(b);
        if (i === null) return false;
        this.choose(i);
        return true;
      },
      pick(id) { if (id === `flag${nth}`) return false; this.choose(Number(id.slice(4))); return true; },
      // The button never guesses for the child. With the big button only, Sò makes a guess of his own.
      press() { table.ask(); },
      gives() { say(`${L}.guess.so`, {}, SO); this.choose(SO_SAYS); },
      choose(i) {
        run.guess[nth] = i + 1;
        wait();
        table.sound('peck');
        fly(`flag${nth}`, ...on(stripX(i) + nth * 0.3, FOOT).slice(0, 2), { t: 0.45, arc: 1.6 });
        after(0.8, lay);
      },
      next: () => ({ id: `flag${nth}`, from: run.at.flag.slice(0, 2), drop: on(stripX(Math.min(run.round.strips, full()) - 1), FOOT - 0.6).slice(0, 2) }),
    });
  }
  // The strip under the finger, or null.
  function stripAt(b) {
    const [x, z] = back(b);
    const i = Math.floor((x + half()) / STRIP.wide);
    return z > STRIP.long[0] - 1 && z < STRIP.long[1] + 1.6 && i >= -1 && i <= run.round.strips ? Math.max(0, Math.min(run.round.strips - 1, i)) : null;
  }

  // ---------------------------------------------------------------- The rice of each day
  const per = () => (run.nth ? run.round.then : run.round.people);
  const full = () => Math.floor(run.round.all / per());
  const day = () => Math.floor(run.laid / per());
  const whole = () => run.round.grade >= WHOLE_FROM && day() >= OWN[run.nth] && run.laid % per() === 0;
  const left = () => run.round.all - run.laid;
  const ends = () => left() < per() && run.laid % per() === 0; // what is left is no whole day
  const heapNow = () => { if (run.tubes > 0) table.change('heap', tetKey('dong-ong', run.tubes)); else drop('heap'); };
  // What lies ready for the finger: a tube, the rice of a whole day, or (grade 5) a part of an open tube.
  function ready() {
    drop('take');
    if (ends()) return;
    const k = whole() ? per() : 1;
    if (run.round.part && !whole() && !run.parts) { run.tubes -= 1; heapNow(); put('take', tetKey('ong-gao', 4), ...run.at.take); return; }
    if (run.round.part) { while (run.parts < k) { run.tubes -= 1; run.parts += 4; } run.parts -= k; boardNow(); } else run.tubes -= k;
    heapNow();
    put('take', whole() ? tetKey('bo-ong', k, run.round.part ? 1 : 4) : look(1), ...(run.round.part && !whole() ? run.at.board : run.at.take), { up: run.round.part && !whole() ? 0.5 : 0 });
  }
  const closed = () => Boolean(run.round.part && !whole() && !run.parts && table.thing('take')?.look === tetKey('ong-gao', 4));
  const boardNow = () => { for (let i = 0; i < 4; i++) { if (i < run.parts) put(`part${i}`, tetKey('ong-gao', 1), run.at.board[0] + 0.3 + i * 0.5, run.at.board[1] + 0.3 + i * 0.5); else drop(`part${i}`); } };
  function opens() {
    table.sound('notch');
    table.step().idle = 0;
    run.parts = 4;
    ready();
    if (!run.opened) say(`${L}.opens`);
    run.opened = true;
  }
  function lay() {
    run.laid = 0;
    run.tubes = run.round.tubes;
    run.parts = 0;
    ready();
    const spot = () => { const t = table.thing('take'); const at = run.round.part && !whole() && !closed() ? run.at.board : run.at.take; return t ? [{ id: 'take', u: at[0], v: at[1], r: 1.5 }] : []; };
    begin({
      how: () => ({ at: TUBES.slice(0, per()).map((z) => on(stripX(0), z)), line: [`${L}.lay.how`, { n: num(per()) }] }),
      key: 'lay', act: 'put', icon: 'hand-give', one: true, keep: true, ask: [`${L}.lay${run.round.part ? '.part' : ''}`, { n: num(per()) }], askAt: 'take', told: [`${L}.lay.how`, { n: num(per()) }], show: () => 'take',
      spots: spot,
      goal: () => { const [u, v] = closed() ? run.at.board : on(stripX(Math.min(day(), run.round.strips - 1)), 0); return { id: 'day', u, v, r: 1.2 }; },
      takers: () => [],
      pull(id, a, b) {
        if (closed()) { if (stripAt(b) === null && Math.hypot(b[0] - run.at.board[0], b[1] - run.at.board[1]) > 2.6) return false; opens(); return true; }
        const i = stripAt(b);
        if (i === null) return false;
        if (i < day()) { table.sound('thud'); table.tell(`${L}.day.full`, `sign${i}`, { n: num(per()) }); return true; }
        if (i > day()) { table.sound('thud'); table.tell(run.laid % per() ? `${L}.day.short` : `${L}.day.next`, `sign${day()}`); return true; }
        this.press();
        return true;
      },
      press() { if (closed()) opens(); else one(); },
    });
  }
  function one() {
    const k = whole() ? per() : 1;
    const d = day();
    const t = table.thing('take');
    table.step().idle = 0;
    for (let i = 0; i < k; i++) {
      const j = run.laid + i;
      put(`rice${j}`, look(1), t.u, t.v, { up: 0.6 });
      fly(`rice${j}`, ...on(stripX(d), (run.round.part ? PARTS : TUBES)[j % per()]).slice(0, 2), { t: 0.35 + i * 0.07, up: 0.08, arc: 1.3 });
    }
    table.sound('peck');
    run.laid += k;
    if (run.laid % per() === 0) later(0.5, () => { table.change(`sign${d}`, tetKey('dau-ngay', run.round.part ? 2 : 1)); table.sound('notch'); });
    ready();
    if (!ends()) return;
    table.skill(SKILL[run.round.grade], true, run.round.grade > 3 ? 2 : 1);
    wait();
    after(1.4, result);
  }
  function result() {
    const [g, n] = [run.guess[run.nth], full()];
    say(g === n ? `${L}.right` : `${L}.other${run.round.part ? '.part' : ''}`, { g: num(g), n: num(n) });
    cheer(SO, 2);
    after(3, () => {
      if (run.nth) { say(`${L}.sooner`, { n: num(run.round.full - n) }); after(3.4, knows); }
      else if (run.round.then) again();
      else if (run.round.rest) rest();
      else knows();
    });
  }
  // Grade 3: the child stays too, and the same tubes are laid again, now for four. A shell stays where the rice ended before.
  function again() {
    put('before', tetKey('vo-so'), ...on(stripX(run.round.full - 1), HEAD - 1.2));
    for (let j = 0; j < run.round.all; j++) later(j * 0.02, () => fly(`rice${j}`, ...run.at.heap.slice(0, 2), { t: 0.5, arc: 2, then: () => drop(`rice${j}`) }));
    later(1.3, () => { put('heap', tetKey('dong-ong', run.round.tubes), ...run.at.heap); for (let i = 0; i < run.round.strips; i++) table.change(`sign${i}`, tetKey('dau-ngay', 0)); });
    run.nth = 1;
    run.laid = 0;
    say(`${L}.stay`);
    cheer('hero');
    after(3, guess);
  }
  // Grade 4: two tubes are left, and the child says what they are for. Each use is right.
  function rest() {
    const n = run.round.rest;
    const ids = Array.from({ length: n }, (_, i) => `left${i}`);
    drop('heap');
    const from = (i) => [run.at.take[0] + i * 1.3, run.at.take[1] + i * 1.3];
    for (const [i, id] of ids.entries()) put(id, tetKey('ong-gao', 4), ...from(i));
    put('jar', tetKey('chum-khach', 0), ...run.at.jar);
    const so = on(3.2, -6);
    const gone = new Set();
    const uses = () => [{ id: 'so', who: SO, u: so[0], v: so[1] }, { id: 'jar', u: run.at.jar[0], v: run.at.jar[1], r: 1.6 }];
    let guest = 0;
    begin({
      key: 'rest', act: 'give', icon: 'hand-give', ask: [`${L}.ask.rest`, { n: num(n) }], question: [`${L}.ask.rest`, { n: num(n) }], askAt: 'left0', told: `${L}.rest.how`, choices: uses,
      spots: () => ids.filter((id) => !gone.has(id)).map((id) => ({ id, u: from(ids.indexOf(id))[0], v: from(ids.indexOf(id))[1], r: 1.2 })),
      takers: uses,
      pull(id, a, b, over) {
        const k = over ?? uses().map((x) => ({ k: x.id, d: Math.hypot(x.u - b[0], x.v - b[1]) })).filter((x) => x.d < 3.4).sort((p, q) => p.d - q.d)[0]?.k;
        if (!k) return false;
        gone.add(id);
        table.step().idle = 0;
        table.sound('pickup');
        const to = uses().find((x) => x.id === k);
        fly(id, to.u, to.v, { t: 0.5, up: 1.6, arc: 1.6, then: () => { if (k === 'jar') { guest += 1; table.change('jar', tetKey('chum-khach', guest)); drop(id); } else cheer(SO, 2); } });
        say(`${L}.rest.${k}`, {}, k === 'so' ? SO : CO);
        if (gone.size === n) { wait(); after(3, knows); }
        return true;
      },
      press() { table.ask(); },
      // With the big button only, Mai cô keeps it for guests.
      gives() { this.pull(ids.find((x) => !gone.has(x)), null, null, 'jar'); },
      next: () => { const id = ids.find((x) => !gone.has(x)); return { id, from: from(ids.indexOf(id)), drop: [run.at.jar[0], run.at.jar[1]] }; },
    });
  }
  // Nobody is afraid: who knows how long the rice lasts knows what to do.
  function knows() {
    wait();
    say(`${L}.knows`, {}, TIEM);
    after(3.4, () => { const { done } = run; end(); done?.(); });
  }
  function end() { table.close(); run = null; }

  return matWork(table, {
    // o: { grade, done }
    open({ grade = 1, done = null } = {}) {
      if (table.on()) return table.again();
      run = { done, round: riceRound(grade), nth: 0, guess: [], laid: 0, tubes: 0, parts: 0, opened: false, fed: null };
      start();
      return true;
    },
    end(why) { if (why === 'away') table.stand(); else if (run) end(); },
    state: () => (run ? { key: table.step()?.key ?? null, nth: run.nth, guess: [...run.guess], laid: run.laid, tubes: run.tubes, parts: run.parts, round: run.round } : null),
  });
}
// Where the things of a strip lie, for the tests: [x, z] of the thing j when a day has so many.
export const riceCell = (round, people, j) => [-(round.strips * STRIP.wide) / 2 + (Math.floor(j / people) + 0.5) * STRIP.wide, (round.part ? PARTS : TUBES)[j % people]];
