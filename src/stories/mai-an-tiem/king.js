// Hai người kể (#249, docs/MAIANTIEM.md, step 15). The king comes, and he is sad: he heard only one side. The child opens the
// other page of the notebook, and lays pictures of what it has seen in their order. Nobody asks the child who is right, and
// nobody is punished. The king says sorry, and all eat, also the man who told it to the king.
import { createTable } from '../../works/table.js';
import { matWork } from '../../works/mat.js';
import { getEntity } from '../../core/world/state.js';
import { tetKey } from '../../world/tetthings.js';
import { TOLD_KINDS } from '../../world/toldthings.js';
import { signOf } from '../../core/sign.js';
import { giveEach } from './each.js';
import { BEACH_AT } from './places.js';
import { TIEM, CO, SO, KING, TELLER, TRADER, SAILOR, PAGES } from './people.js';

export const KINGS = 'hai-nguoi-ke';
const L = 'mai.king';
const STRAIGHT = Math.PI / 4;
const COMES = 4.5; // seconds: the boat comes over the water
const QUIET = 3; // seconds: the king looks at the pictures and says nothing
const SAD = 'lang-lieu-sad';
const GLAD = 'lang-lieu-king';
const AT = { so: [-6.3, -7.2], co: [-3.6, -8.6], tiem: [-0.7, -7.8], king: [3, -7.4], teller: [6.2, -6.8], hero: [-6.5, 14.4], nghe: [-2.4, 14.4] };
const LARGE = 160; // the size of the piece of the king, in hundredths
const FAR = [[-7.3, -9, 7.5], [7.3, -9, 7.5], [-7.3, 14.6], [7.3, 14.6]];
const CLOSE = [[-5, -9, 8], [7, -9, 8], [-5, 5], [7, 5]]; // he says sorry: one sees the two faces
const AWAY = { [TRADER]: [-10, -7], [SAILOR]: [10.4, -7], 'npc:boatman-mai': [-13.4, -5] }; // the people of the first boat stand beside them
const MAT_V = -1.5; // the mat of the pictures
const BERTH = [-10.5, 28]; // its sail stands beside the child and the pictures
const FALSE = TOLD_KINDS.indexOf('gift'); // the picture of what never happened
// The pictures of a grade, as they lie before the child (pure): the places in TOLD_KINDS. Up to grade 1 three, and all are true.
// Above it five, and one of them never happened.
export const picturesOf = (grade) => (grade < 2 ? [2, 0, 1] : [3, 1, FALSE, 0, 2]);
export const rightOrder = (grade) => picturesOf(grade).filter((k) => k !== FALSE).sort((a, b) => a - b);

export function createKing(ctx) {
  let run = null;
  const table = createTable(ctx, { id: KINGS, person: TIEM, child: AT.hero, host: AT.tiem, look: [0, 0], centre: BEACH_AT, view: () => (run?.close ? CLOSE : FAR), lamps: [[-6.8, 7]], room: { u: [-11, 11], v: [-13, 14] }, light: [[0, 0, 15, 0.95, 0.6]] });
  const { put, fly, drop, say, begin, wait, later, after } = table;
  const ent = (id) => getEntity(ctx.world(), id);
  const cheer = (id, hops = 1) => { const e = ent(id); if (e) e.cheer = { t: 0, hops, wave: true, hop: 0.4 }; };
  const seat = (id, at, to = [0, 0]) => table.seat(id, ...at, { sit: false, to });

  function start() {
    table.open();
    for (const [id, k] of [[SO, 'so'], [TIEM, 'tiem'], [CO, 'co'], ['hero', 'hero'], ['friend:nghe', 'nghe']]) seat(id, AT[k], BERTH);
    for (const [id, at] of Object.entries(AWAY)) if (ent(id)) { seat(id, at); ent(id).motion = { vx: 0, vz: 0, speed: 0 }; }
    put('boat', tetKey('thuyen', 1), -13, 33);
    wait();
    ctx.callout(SO, `${L}.boat`, {});
    later(0.6, () => fly('boat', ...BERTH, { t: COMES, arc: 0 }));
    after(0.6 + COMES, () => {
      table.sound('thud');
      run.king = table.guest(KING, SAD);
      run.teller = table.guest(TELLER, 'court-man');
      table.walk(run.teller, [-2, 13], AT.teller, 3.2, { sit: false, to: [0, 0] });
      table.walk(run.king, [-4, 13], AT.king, 3, { sit: false, to: AT.tiem }, heard);
    });
  }
  // He holds a piece of the red fruit, and he does not smile.
  function heard() {
    for (const [id, k] of [[SO, 'so'], [TIEM, 'tiem'], [CO, 'co'], ['hero', 'hero'], ['friend:nghe', 'nghe']]) seat(id, AT[k], AT.king);
    table.hands(run.king);
    put('slice', tetKey('mieng-dua', 0), AT.king[0], AT.king[1] + 1.5, { up: 2.5, turn: STRAIGHT });
    say(`${L}.sad`, {}, run.king);
    ctx.note(PAGES.court);
    after(4, () => {
      put('court', tetKey('trang-so', 0, 1), -2.5, 0.6, { turn: STRAIGHT });
      put('ours', tetKey('trang-so', 1, 0), 2.5, 0.6, { turn: STRAIGHT });
      const ask = [`${L}.page`, {}, CO];
      begin({
        key: 'page', act: 'open', icon: 'hand-pick', one: true, ask, told: ask, show: () => 'ours',
        spots: () => [{ id: 'ours', u: 2.5, v: 0.6, up: 0.4, r: 2.6, fixed: true }],
        pull() { this.press(); return true; },
        pick() { this.press(); return true; },
        press: opens,
      });
    });
  }
  function opens() {
    wait();
    table.sound('pickup');
    table.change('ours', tetKey('trang-so', 1, 1));
    ctx.note(PAGES.tiem);
    say(`${L}.other`, {}, CO);
    after(3.4, () => { say(`${L}.silent`, {}, SO); after(2.8, asks); });
  }

  // ---------------------------------------------------------------- What did the child see?
  const wide = () => (run.grade < 2 ? 4.7 : 3.5);
  const big = () => (run.grade < 2 ? 130 : 95);
  const look = (k) => tetKey('tranh-ke', k, big(), ...(TOLD_KINDS[k] === 'sign' && signOf(ctx.profile) ? [signOf(ctx.profile)] : []));
  const places = () => run.right.length;
  const slotAt = (i) => [(i - (places() - 1) / 2) * wide(), MAT_V];
  const from = (k) => { const all = picturesOf(run.grade); const i = all.indexOf(k); return [(i - (all.length - 1) / 2) * (run.grade < 2 ? 4.6 : 2.95), 4.4]; };
  const free = () => picturesOf(run.grade).filter((k) => !run.gone.has(k) && !run.slots.includes(k));
  const open = () => run.slots.map((k, i) => (k === null ? i : null)).filter((i) => i !== null);
  function asks() {
    drop('court', 'ours');
    for (const [id, k] of [[SO, 'so'], [TIEM, 'tiem'], [CO, 'co'], ['hero', 'hero'], ['friend:nghe', 'nghe']]) seat(id, AT[k]);
    for (const id of [run.king, run.teller]) seat(id, id === run.king ? AT.king : AT.teller);
    put('mat', tetKey('chieu-ke', places(), Math.round(wide() * 10)), 0, MAT_V, { turn: STRAIGHT });
    for (const k of picturesOf(run.grade)) put(`pic${k}`, look(k), ...from(k), { turn: STRAIGHT });
    lays();
  }
  function lays() {
    const ask = [`${L}.ask.seen`, {}, run.king];
    const pics = () => free().map((k) => ({ id: `pic${k}`, u: from(k)[0], v: from(k)[1], up: 0.3, r: 1.7 }));
    const laid = () => run.slots.map((k, i) => (k === null ? null : { id: `pic${k}`, u: slotAt(i)[0], v: slotAt(i)[1], up: 0.3, r: 1.7 })).filter(Boolean);
    const slots = () => open().map((i) => ({ id: `slot${i}`, u: slotAt(i)[0], v: slotAt(i)[1], r: 1.8, thing: 'mat' }));
    begin({
      key: 'lay', act: 'put', icon: 'hand-give', ask, question: ask, told: [`${L}.how`, {}, SO],
      spots: () => [...pics(), ...laid(), ...slots()], choices: () => [...pics(), ...laid(), ...slots()], takers: () => slots(),
      pull(id, a, b, over) {
        const k = Number(id.slice(3));
        if (over) { lay(k, Number(over.slice(4))); return true; }
        // Back to the sand: the child thinks again.
        if (run.slots.includes(k) && b[1] > 2) { back(k); return true; }
        const near = open().map((i) => ({ i, d: Math.hypot(slotAt(i)[0] - b[0], slotAt(i)[1] - b[1]) })).sort((p, q) => p.d - q.d)[0];
        if (!near || near.d > 3) return false;
        lay(k, near.i);
        return true;
      },
      // A touch on a picture takes it, and a touch on a place lays it there.
      pick(id) {
        if (id.startsWith('pic')) { run.hand = Number(id.slice(3)); tells(run.hand); return 'keep'; }
        if (run.hand === null) return false;
        lay(run.hand, Number(id.slice(4)));
        return true;
      },
      press() { table.ask(); },
      // With the big button only, Sò lays the next true picture.
      gives() { const i = open()[0]; lay(run.right.find((k) => !run.slots.includes(k)), i); },
      next() { const i = open()[0]; const k = run.right[i]; return { id: `pic${k}`, from: run.slots.includes(k) ? slotAt(run.slots.indexOf(k)) : from(k), drop: slotAt(i) }; },
    });
  }
  // The child says what is on the picture.
  const tells = (k) => { if (run.told !== k) { run.told = k; say(`${L}.pic.${TOLD_KINDS[k]}`, {}, 'hero'); } };
  function back(k) {
    run.slots = run.slots.map((x) => (x === k ? null : x));
    fly(`pic${k}`, ...from(k), { t: 0.5, arc: 1 });
    table.step().idle = 0;
  }
  function lay(k, i) {
    run.hand = null;
    run.slots = run.slots.map((x) => (x === k ? null : x));
    run.slots[i] = k;
    run.told = null;
    table.step().idle = 0;
    table.sound('pickup');
    fly(`pic${k}`, ...slotAt(i), { t: 0.4, arc: 1.2, then: () => table.sound('tap') });
    if (k === FALSE) {
      // It never happened, and Sò was there.
      wait();
      after(0.7, () => { say(`${L}.never`, {}, SO); after(2.4, () => { run.slots[i] = null; run.gone.add(k); fly(`pic${k}`, ...from(k), { t: 0.5, arc: 1 }); table.change(`pic${k}`, look(k)); later(0.7, () => drop(`pic${k}`)); after(0.9, lays); }); });
      return;
    }
    tells(k);
    if (open().length) return;
    wait();
    after(3.2, reads);
  }
  // The king goes along the pictures from the first to the last one. What is not in its place goes back.
  function reads() {
    const wrong = run.slots.filter((k, i) => k !== run.right[i]);
    run.tries += 1;
    if (wrong.length) {
      say(`${L}.mixed`, {}, run.king);
      for (const k of wrong) back(k);
      after(2.6, () => { lays(); if (run.tries > 1) table.help(); });
      return;
    }
    for (const k of free()) drop(`pic${k}`);
    say(`${L}.sees`, {}, SO);
    for (let i = 0; i < places(); i++) later(1 + i * 0.5, () => { table.sound('tap'); fly(`pic${run.right[i]}`, ...slotAt(i), { t: 0.35, arc: 0.7 }); });
    after(2.6, () => { run.hush = true; run.still = QUIET; wait('still'); });
  }

  // ---------------------------------------------------------------- He says sorry
  function sorry() {
    run.hush = false;
    // They look at each other, and one sees both faces.
    run.close = true;
    seat(run.king, AT.king, [AT.tiem[0], AT.king[1] + 3]);
    seat(TIEM, AT.tiem, [AT.king[0], AT.tiem[1] + 3]);
    say(`${L}.sorry.1`, {}, run.king);
    after(3, () => {
      const k = ent(run.king);
      k.nod = true;
      say(`${L}.sorry.2`, {}, run.king);
      after(3.2, () => {
        delete k.nod;
        k.look = GLAD;
        cheer(TIEM);
        say(`${L}.eat`, {}, TIEM);
        after(2.4, eats);
      });
    });
  }
  const FREE = { teller: [6.2, -3.6, 3.1], tiem: [-0.7, -4.8, 3.1], co: [-3.6, -5.6, 3.1], so: [-6.3, -4.4, 2.3], child: [-6.5, 12.8, 1.8] };
  const WHO = () => ({ teller: run.teller, tiem: TIEM, co: CO, so: SO, child: 'hero' });
  function eats() {
    run.close = false;
    drop('mat', ...picturesOf(run.grade).map((k) => `pic${k}`));
    table.hands(run.king, false);
    // Sò brings the largest one to the king.
    put('half', tetKey('dua-do'), 0, 1.4);
    put('largest', tetKey('mieng-dua', 0, LARGE), 0, 1.4, { up: 2.2, turn: STRAIGHT });
    drop('slice');
    ctx.callout(SO, `${L}.largest`, {});
    fly('largest', AT.king[0], AT.king[1] + 2.1, { t: 0.9, up: 2.4, arc: 2 });
    table.hands(run.king);
    after(1.8, () => {
      drop('half');
      const start = (i) => [(i - 2) * 2.3, 2.6 + (i % 2) * 2];
      const things = [0, 1, 2, 3, 4].map((i) => put(`piece${i}`, tetKey('mieng-dua', 0), ...start(i), { turn: STRAIGHT }));
      // The people of the boats have theirs already: nobody looks on with empty hands.
      for (const [id, [u, v]] of Object.entries(AWAY)) if (ent(id)) { put(`theirs${id}`, tetKey('mieng-dua', 0), u, v + 1.2, { up: 3.1, turn: STRAIGHT }); table.hands(id); }
      giveEach(table, { key: 'share', ask: [`${L}.give`, {}, CO], things, from: start, to: FREE, who: WHO(), given: (k) => { table.sound('peck'); cheer(WHO()[k]); if (k === 'teller') ctx.callout(run.teller, `${L}.thanks`, {}); }, done: () => after(0.8, juice) });
    });
  }
  // The king bites, and the red juice makes a beard of two hairs.
  function juice() {
    wait();
    table.sound('peck');
    table.change('largest', tetKey('mieng-dua', 1, LARGE));
    const k = ent(run.king);
    k.look = 'lang-lieu-juice';
    later(0.8, () => { table.sound('peck'); table.change('largest', tetKey('mieng-dua', 2, LARGE)); });
    after(1.2, () => {
      ctx.callout(SO, `${L}.beard`, {});
      for (const x of [SO, 'hero', CO, TIEM, run.king]) cheer(x, 3);
      table.sound('win');
      ctx.cheer?.('hero', table.at(...AT.king, 4), true);
      after(3, () => { ctx.say(`${L}.legend`, {}, 'legend'); after(4.2, () => { const { done } = run; end(); done?.(); }); });
    });
  }
  function end() { const k = run?.king && ent(run.king); if (k) delete k.nod; table.close(); run = null; }

  return matWork(table, {
    // o: { grade, done }
    open({ grade = 1, done = null } = {}) {
      if (table.on()) return table.again();
      const right = rightOrder(grade);
      run = { grade, done, right, slots: right.map(() => null), gone: new Set(), hand: null, told: null, tries: 0, king: null, teller: null, hush: false, still: null, close: false };
      start();
      return true;
    },
    tick(dt) { table.tick(dt); if (!run || run.still === null) return; run.still -= dt; if (run.still <= 0) { run.still = null; sorry(); } },
    sounds: () => (run ? { hush: run.hush } : null),
    end(why) { if (why === 'away') table.stand(); else if (run) end(); },
    state: () => (run ? { key: table.step()?.key ?? null, slots: [...run.slots], tries: run.tries, hush: run.hush } : null),
  });
}
