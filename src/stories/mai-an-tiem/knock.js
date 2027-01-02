// Which fruit is ripe (#247, docs/MAIANTIEM.md, step 10)? No math. A touch knocks on a fruit: a light "coong coong", or a deep
// "bộp bộp". The next touch turns it too: one sees its belly and the small curl at its stem. The child pulls the fruit that it
// means to the board. One that is not ripe is pale inside, and Nghé eats it. Then the great moment: the first cut, slowly,
// with the finger. It is red, and nobody says a word for two seconds.
import { getEntity } from '../../core/world/state.js';
import { createTable } from '../../works/table.js';
import { matWork } from '../../works/mat.js';
import { tetKey } from '../../world/tetthings.js';
import { GARDEN_AT } from './places.js';
import { TIEM, CO, SO, PAGES } from './people.js';
import { giveEach } from './each.js';

export const KNOCK = 'go-dua';
const L = 'mai.knock';
const NGHE = 'friend:nghe';
const STRAIGHT = Math.PI / 4;
// The fruits of each grade: [the deep sound, the yellow belly, the dry curl]. In K one sign is enough, in grade 1 two, and above
// it all three: there some fruits have only two of them. A ripe fruit has all of them.
const RIPE = [1, 1, 1];
const GREEN = [0, 0, 0];
export const FRUITS = Object.freeze([
  [GREEN, RIPE, GREEN, GREEN, RIPE],
  [[1, 0, 0], GREEN, [0, 1, 0], RIPE, [1, 0, 0]],
  [[1, 1, 0], [0, 1, 1], RIPE, [1, 0, 1], GREEN],
]);
export const fruitsOf = (grade) => FRUITS[Math.min(2, grade)];
export const isRipe = (f) => f.every(Boolean);
const AT = (i) => [-5.6 + i * 2.8, i % 2 ? 2.2 : 0.4];
const BOARD = [0.6, 8];
const CUT = 20; // parts of the way of the knife
const KNIFE = 13; // parts in a second: the cut is slow
const WIDE = 5.8; // half blocks: the first fruit
const HUSH = 2; // seconds with no word
const BIG = [0, 2]; // the middle of the large fruit on the mat
const TO = { tiem: [-2.9, -4.6, 1.8], co: [1.9, -5.4, 1.8], so: [5, -3, 1.3], nghe: [-4, 7.4, 0.9], hero: [4, 9.4, 1.4] };
const WHO = { tiem: TIEM, co: CO, so: SO, nghe: NGHE, hero: 'hero' };

export function createKnock(ctx) {
  let run = null;
  const table = createTable(ctx, {
    id: KNOCK, person: TIEM, child: [-5.9, 12.6], host: [-4.6, -7], look: [0, 2], centre: GARDEN_AT,
    view: () => (run?.mat ? [[-6.6, -12.5, 4], [6.6, -12.5, 4], [-6.6, 11], [6.6, 11]] : [[-7, -16, 4], [7, -16, 4], [-7, 13.5], [7, 13.5]]),
    lamps: [[-6.8, 5]], room: { u: [-11, 11], v: [-13, 14] }, light: [[0, 0, 15, 0.95, 0.6]],
  });
  const { put, fly, drop, say, begin, wait, later, after } = table;
  const cheer = (id, hops = 1) => { const e = getEntity(ctx.world(), id); if (e) e.cheer = { t: 0, hops, wave: true, hop: 0.4 }; };
  const id = (i) => `fruit${i}`;
  const lookOf = (i) => { const [, belly, curl] = run.fruits[i].signs; return tetKey('qua-dua', run.fruits[i].turned ? 1 + belly : 0, curl); };
  const left = () => run.fruits.map((f, i) => i).filter((i) => !run.fruits[i].gone);
  const ripe = () => left().find((i) => isRipe(run.fruits[i].signs));

  function start() {
    table.open();
    table.seat(TIEM, -4.6, -7, { sit: false, to: [0, 0] });
    table.seat(CO, -0.4, -8, { sit: false, to: [0, 0] });
    table.seat(SO, 3.4, -7, { sit: false, to: [0, 0] });
    table.seat(NGHE, 5.6, 9.6, { sit: false, to: [0, 6] });
    put('vine', tetKey('day-dua', 1240, 1), -6, 1.2, { turn: STRAIGHT });
    put('board', tetKey('lot-la'), ...BOARD);
    run.fruits.forEach((f, i) => put(id(i), lookOf(i), ...AT(i)));
    if (run.red) { mat(); return; }
    say(`${L}.nobody`, {}, TIEM);
    after(2.6, which);
  }

  // ---------------------------------------------------------------- Knock, turn, and look
  function knock(i) {
    const f = run.fruits[i];
    table.sound(f.signs[0] ? 'melon-deep' : 'melon-light');
    // Sò says what he hears: the sound has a word too, for a child who plays with no sound.
    ctx.callout(SO, f.signs[0] ? `${L}.deep` : `${L}.light`, {});
    table.step().idle = 0;
    table.step().blind = 0;
    if (f.knocked && !f.turned) { f.turned = true; table.change(id(i), lookOf(i)); }
    f.knocked = true;
  }
  const way = () => Math.min(2, run.grade);
  function which() {
    const ask = [`${L}.ask.${way()}`];
    begin({
      key: 'ripe', act: 'put', icon: 'hand-move', keep: true, ask, question: ask, askAt: id(ripe()), told: `${L}.told`, show: () => id(ripe()),
      spots: () => left().map((i) => ({ id: id(i), u: AT(i)[0], v: AT(i)[1], up: 0.8, r: 1.4 })),
      goal: () => ({ id: 'board', u: BOARD[0], v: BOARD[1], r: 2.2 }),
      // A touch only knocks, as long as the child wants: the board and the button open the fruit.
      pick(x) { knock(Number(x.slice(5))); return 'keep'; },
      press: (x) => opens(Number(x.slice(5))),
      // A child who knows knocks on it, turns it, and then pulls it.
      next() { const i = ripe(); return run.fruits[i].turned ? { id: id(i), from: AT(i), drop: BOARD } : null; },
    });
  }
  function opens(i) {
    const f = run.fruits[i];
    wait();
    fly(id(i), ...BOARD, { t: 0.6, up: 0.1, arc: 1.8, then: () => {
      if (isRipe(f.signs)) { run.tries += 1; cheer(TIEM); say(`${L}.this`, {}, TIEM); after(1.6, mat); return; }
      table.sound('snap');
      f.gone = true;
      run.tries += 1;
      drop(id(i));
      put('halfA', tetKey('nua-dua', 0), BOARD[0] - 1, BOARD[1] - 0.3, { up: 0.1 });
      put('halfB', tetKey('nua-dua', 0), BOARD[0] + 1.3, BOARD[1] + 0.5, { up: 0.1 });
      after(0.7, () => {
        say(`${L}.not.yet`, {}, TIEM);
        later(1.3, () => { for (const [x, d] of [['halfA', 0], ['halfB', 0.7]]) later(d, () => fly(x, 5, 7.4, { t: 0.5, up: 0.8, arc: 1, then: () => { table.sound('peck'); drop(x); cheer(NGHE); } })); });
        after(2.8, () => { which(); if (run.tries >= 2) table.help(); });
      });
    } });
  }

  // ---------------------------------------------------------------- The first cut
  function mat() {
    for (const i of left()) drop(id(i));
    drop('vine', 'board');
    run.mat = true;
    run.red = true;
    put('mat', tetKey('chieu-lon', 11.5, 11.5), ...BIG);
    for (const [k, [u, v]] of [[-6.6, -3.4], [-7.4, -0.2]].entries()) put(`whole${k}`, tetKey('qua-dua', 0, 1), u, v);
    table.seat(TIEM, -2.4, -5.8, { to: BIG, sit: false });
    table.seat(CO, 1.8, -6.6, { to: BIG, sit: false });
    table.seat(SO, 5, -4.2, { to: BIG, sit: false });
    table.seat(NGHE, -5.4, 6.8, { to: BIG, sit: false });
    table.seat('hero', 5, 10.2, { to: BIG, sit: false });
    put('big', tetKey('dua-to', 0), ...BIG);
    knifeAt();
    after(0.8, cuts);
  }
  // The knife goes along one edge of the picture: from the upper left to the lower right.
  const edge = (k) => { const d = -WIDE / 2 + (WIDE * k) / CUT; return [BIG[0] + d * Math.SQRT1_2, BIG[1] + d * Math.SQRT1_2]; };
  const knifeAt = () => put('knife', tetKey('con-dao'), ...edge(run.cut), { up: 2.9 });
  function cuts() {
    begin({
      key: 'cut', act: 'put', icon: 'knife', one: true, keep: true, ask: `${L}.cut`, askAt: 'knife', told: `${L}.cut`, show: () => 'knife',
      spots: () => [{ id: 'knife', u: edge(run.cut)[0], v: edge(run.cut)[1], up: 3.2, r: 2 }, { id: 'big', u: BIG[0], v: BIG[1], up: 1.5, r: 3.6, fixed: true }],
      drag(x, at) { if (!at) { run.last = null; return true; } if (run.last) more(Math.hypot(at[0] - run.last[0], at[1] - run.last[1])); run.last = at; run.drew = true; return true; },
      pull(x, a, b) { if (!run.drew) more(Math.hypot(b[0] - a[0], b[1] - a[1])); run.last = null; run.drew = false; table.step().idle = 0; return true; },
      pick() { more(1.2); return true; },
      press() { more(1.6); table.step().idle = 0; },
      next: () => ({ id: 'knife', from: edge(run.cut), drop: edge(Math.min(CUT, run.cut + 10)) }),
    });
  }
  // The last small piece of the way opens by itself: no child has to find it.
  const more = (d) => { const to = run.want + (d * CUT) / WIDE; run.want = to > CUT - 1 ? CUT : to; };
  function cutting(dt) {
    if (!run.mat || run.cut >= CUT || run.cut >= run.want) return;
    const was = Math.floor(run.cut / 3);
    run.cut = Math.min(run.want, run.cut + dt * KNIFE);
    if (Math.floor(run.cut / 3) !== was) table.sound('scratch');
    table.change('big', tetKey('dua-to', Math.floor(run.cut)));
    knifeAt();
    if (run.cut >= CUT) opened();
  }
  // It falls open, and it is red.
  function opened() {
    wait('red');
    run.hush = true;
    table.sound('crack');
    drop('knife', 'big');
    put('half', tetKey('dua-do'), ...BIG);
    for (const x of [TIEM, CO, SO]) { const e = getEntity(ctx.world(), x); if (e) delete e.cheer; }
    run.silent = HUSH;
  }
  function red() {
    run.hush = false;
    table.sound('win');
    ctx.callout(SO, `${L}.red`, {});
    cheer(SO, 3);
    ctx.cheer?.(SO, table.at(...BIG, 3), true);
    later(0.5, () => { for (const x of [TIEM, CO, 'hero']) cheer(x, 2); });
    ctx.note(PAGES.red);
    after(2.4, () => { say(`${L}.sun`, {}, TIEM); after(2.2, eats); });
  }

  // ---------------------------------------------------------------- All taste it
  function eats() {
    const from = (i) => [[-4.2, 4.4], [-2, 7.4], [0, 8.8], [2, 7.2], [4.4, 3.6]][i];
    const things = [0, 1, 2, 3, 4].map((i) => put(`piece${i}`, tetKey('mieng-dua', 0), BIG[0], BIG[1], { up: 1.4, turn: STRAIGHT }));
    table.sound('snap');
    things.forEach((x, i) => fly(x, ...from(i), { t: 0.5 + i * 0.1, up: 0.02, arc: 1.6 }));
    after(1, () => giveEach(table, {
      key: 'taste', ask: [`${L}.give`, {}, CO], things, from, to: TO, who: WHO,
      given: eat,
      done: () => after(1.8, sweet),
    }));
  }
  function eat(k) {
    const at = TO[k];
    const mine = [0, 1, 2, 3, 4].map((i) => `piece${i}`).find((x) => { const t = table.thing(x); return t && Math.hypot(t.u - at[0], t.v - at[1]) < 0.3 && !run.eaten.has(x); });
    if (!mine) return;
    run.eaten.add(mine);
    later(0.5, () => { table.sound('peck'); table.change(mine, tetKey('mieng-dua', 1)); drips(at); });
    later(1.3, () => { table.sound('peck'); table.change(mine, tetKey('mieng-dua', 2)); drips(at); cheer(WHO[k]); });
    later(2, () => fly(mine, at[0], at[1] + 1.4, { t: 0.3, up: 0.02, arc: 0.4 }));
    if (k === 'so') later(1.4, () => ctx.callout(SO, `${L}.drips`, {}));
    if (k === 'co') later(1.4, () => ctx.callout(CO, `${L}.sweet`, {}));
  }
  // The red juice runs down.
  function drips([u, v, up]) {
    for (const i of [0, 1, 2]) {
      const x = `drop${(run.n += 1)}`;
      later(i * 0.16, () => { put(x, tetKey('giot-do'), u + (i - 1) * 0.35, v + 0.3, { up }); fly(x, u + (i - 1) * 0.4, v + 0.6, { t: 0.45, up: 0.02, arc: 0, then: () => later(1.4, () => drop(x)) }); });
    }
  }
  function sweet() {
    wait();
    for (const x of [SO, CO, TIEM]) cheer(x, 2);
    ctx.say(`${L}.end`);
    after(3.4, () => { const { done } = run; end(); done?.(); });
  }
  function end() { table.close(); run = null; }

  return { ...matWork(table, {
    // o: { grade, done }
    open({ grade = 1, done = null } = {}) {
      if (table.on()) return table.again();
      run = { grade, done, fruits: fruitsOf(grade).map((signs) => ({ signs, knocked: false, turned: false, gone: false })), tries: 0, mat: false, red: false, cut: 0, want: 0, last: null, drew: false, hush: false, silent: null, eaten: new Set(), n: 0 };
      start();
      return true;
    },
    // No music while nobody says a word.
    sounds: () => (run ? { hush: run.hush } : null),
    end(why) { if (why === 'away') table.stand(); else if (run) end(); },
    state: () => (run ? { key: table.step()?.key ?? null, cut: run.cut, tries: run.tries, silent: run.silent !== null, hush: run.hush, turned: run.fruits.map((f) => f.turned) } : null),
  }),
  tick(dt) {
    table.tick(dt);
    if (!run) return;
    cutting(dt);
    if (run?.silent > 0) { run.silent -= dt; if (run.silent <= 0) { run.silent = null; red(); } }
  } };
}
