// Work 2 of the island: ươm hạt (#245, docs/MAIANTIEM.md, step 7). What does a seed need to come up? The child makes two beds,
// guesses with a flag, and the days go by. True in each picture: a seed needs water, and no light; then the plant needs light.
// In the shade it comes up too, long and thin and pale, and it becomes green in the sun. No plant dies: a dry bed waits.
import { getEntity } from '../../core/world/state.js';
import { createTable } from '../../works/table.js';
import { matWork } from '../../works/mat.js';
import { tetKey } from '../../world/tetthings.js';
import { BED, holesOf } from '../../world/gardenthings.js';
import { GARDEN_AT } from './places.js';
import { TIEM, CO, SO, PAGES } from './people.js';

export const SEEDS = 'uom-hat';
const H = Math.SQRT1_2;
const L = 'mai.seeds';
const AT = Object.freeze({ a: [-3.5, 0.8], b: [3.5, 0.8], child: [-4.9, 12.8], tiem: [-0.3, -5.6], so: [3.2, -5.9], co: [-3.6, -6], leaf: [-0.6, 7.2], tube0: [2.6, 6.6], tube1: [5, 7.2], roof: [3, 11], flag: [-1.4, 10.4], shells: [-0.4, 7.4], field: [-12, -3] });
const BEDS = Object.freeze(['a', 'b']);
const DAY = 1.5; // seconds of a day over the beds
const ARC = 7.6; // half blocks: how far to the side the sun begins
const SKILL = Object.freeze(['sci.life.needs', 'math.sub.10', 'sci.life.needs', 'sci.life.needs', 'math.frac.equiv', 'math.frac.equiv']);

// What a child of a grade does (pure). water: the first test, [the bed with water, the other bed]: n seeds in cols columns,
// up: so many come up, then: so many after the other bed has water too. drops: the other bed gets a little water. again: the
// same test a second time. free: the child chooses each thing (grade 3).
export function seedRound(grade) {
  const g = Math.max(0, Math.min(5, Number(grade) || 0));
  const light = { n: [4, 4], cols: [2, 2], up: [4, 4], hand: [4, 4] };
  const water = [
    { n: [4, 4], cols: [2, 2], up: [4, 0], then: 4, hand: [1, 1] },
    { n: [10, 10], cols: [2, 2], up: [8, 3], then: 8, hand: [5, 5], drops: true, task: 'pairs' },
    { n: [4, 4], cols: [2, 2], up: [4, 0], then: 4, hand: [2, 2] },
    null,
    { n: [4, 8], cols: [1, 2], up: [3, 5], then: 7, hand: [4, 4], drops: true, task: 'better' },
    { n: [10, 5], cols: [2, 1], up: [7, 3], then: 4, hand: [5, 5], drops: true, task: 'better', again: [8, 3] },
  ][g];
  return { grade: g, water, light, free: g === 3 };
}
// Does a seed come up, and how does the plant look (pure)? A bed: { wet: 0 dry, 1 wet, 2 some drops; roof }.
export const grows = (bed) => (bed.wet ? (bed.roof ? 'pale' : 'green') : null);
// What two beds tell (pure): 'water' or 'light' when they differ in one thing and something comes up; 'same', 'both', or 'dry'.
export function teaches(a, b) {
  const [w, l] = [Boolean(a.wet) !== Boolean(b.wet), Boolean(a.roof) !== Boolean(b.roof)];
  if (w && l) return 'both';
  if (w) return 'water';
  if (!l) return 'same';
  return a.wet ? 'light' : 'dry';
}
// Which seeds of a bed come up first, so that the plants do not stand in one corner (pure): their indexes.
const ORDER = Object.freeze({ 4: [0, 3, 1, 2], 5: [0, 2, 3, 4, 1], 8: [0, 3, 5, 6, 2, 1, 7, 4], 10: [0, 3, 6, 1, 8, 5, 2, 9, 4, 7] });
export const upOf = (n, up) => ORDER[n].slice(0, up);

export function createSeeds(ctx) {
  let run = null;
  const table = createTable(ctx, { id: SEEDS, person: TIEM, child: AT.child, host: AT.tiem, look: [0, 0], centre: GARDEN_AT, view: [[-6.9, -9, 7.5], [6.9, -9, 7.5], [-6.6, 13.6], [6.6, 13.6]], room: { u: [-8, 8], v: [-8, 11] }, lamps: [[-7.4, -3]], light: [[0, 0, 14, 0.95, 0.6]] });
  const { put, fly, drop, say, begin, wait, later, after } = table;
  const num = (n) => ({ key: `num.${n}` });
  const cheer = (id, hops = 1) => { const e = getEntity(ctx.world(), id); if (e) e.cheer = { t: 0, hops, wave: true, hop: 0.35 }; };
  const other = (k) => (k === 'a' ? 'b' : 'a');
  const bedSpots = () => BEDS.map((k) => ({ id: `bed-${k}`, u: AT[k][0], v: AT[k][1], r: 3, up: BED.high, fixed: true }));
  const bedUnder = (b, over) => (over?.startsWith('bed-') ? over.slice(4) : BEDS.map((k) => ({ k, d: Math.hypot(AT[k][0] - b[0], AT[k][1] - b[1]) })).filter((x) => x.d < 4.2).sort((p, q) => p.d - q.d)[0]?.k ?? null);
  // The place of the seed i of a bed.
  const hole = (k, i) => { const b = run.beds[k]; const [x, z] = holesOf(b.n, b.cols)[i]; return [AT[k][0] + (x - z) * H, AT[k][1] + (x + z) * H]; };
  const plant = (k, i) => `plant-${k}${i}`;
  const earth = (k) => { const b = run.beds[k]; table.change(`bed-${k}`, tetKey('luong-uom', b.wet, b.n, b.cols)); };

  function start() {
    table.open();
    table.seat('hero', ...AT.child, { sit: false, to: [0, 0] });
    table.seat(SO, ...AT.so, { sit: false, to: [0, 2] });
    table.seat(CO, ...AT.co, { sit: false, to: [0, 2] });
    table.seat('friend:nghe', 0.2, 15.6, { sit: false, to: [0, 2] });
    say(`${L}.ask`);
    newBeds({ n: [4, 4], cols: [2, 2] });
    after(1.6, () => (run.round.free ? free() : waterTest()));
  }
  // Two beds of dry earth. The small plants of the beds before go to the field: no one is thrown away.
  function newBeds({ n, cols }, wet = 0) {
    for (const k of BEDS) for (let i = 0; i < 10; i++) if (table.has(plant(k, i))) { const id = plant(k, i); if (table.thing(id).look.startsWith('tet:mam')) fly(id, ...AT.field, { t: 1, up: 2, arc: 3, then: () => drop(id) }); else drop(id); }
    for (const id of ['flag', 'string', 'roof', ...BEDS.map((k) => `ring-${k}`)]) drop(id);
    table.dropAll('shell');
    table.dropAll('pair');
    run.beds = Object.fromEntries(BEDS.map((k, i) => [k, { n: n[i], cols: cols[i], wet, roof: false, sown: 0 }]));
    for (const k of BEDS) put(`bed-${k}`, tetKey('luong-uom', wet, n[BEDS.indexOf(k)], cols[BEDS.indexOf(k)]), ...AT[k]);
    run.guess = null;
  }

  // ---------------------------------------------------------------- Water, and the roof
  function pours(id, k, then) {
    const [u, v] = AT[k];
    fly(id, u, v, { t: 0.5, up: 2.4, arc: 1, then: () => { table.sound('pour'); table.change(id, tetKey('ong-nuoc', 0)); later(0.5, () => { run.beds[k].wet = 1; earth(k); drop(id); then?.(); }); } });
  }
  function covers(k, then) {
    run.beds[k].roof = true;
    fly('roof', ...AT[k], { t: 0.6, up: BED.high, arc: 2, then: () => { table.change('roof', tetKey('mai-la', 1)); table.sound('thud'); then?.(); } });
  }
  // The child says which bed has the one thing that is different. Both are right, so the button may take the first one.
  function which(id, line, does) {
    begin({
      key: id === 'roof' ? 'shade' : 'water', act: 'put', icon: id === 'roof' ? 'leaf' : 'water', one: true, ask: line, askAt: id, told: line, show: () => id,
      spots: () => [{ id, u: AT[id][0], v: AT[id][1], r: 2 }],
      takers: () => bedSpots(),
      goal: () => ({ ...bedSpots()[0] }),
      pull(x, a, b, over) { const k = bedUnder(b, over); if (!k) return false; wait(); does(k); return true; },
      press() { wait(); does('a'); },
    });
  }
  function waterTest() {
    const w = run.round.water;
    put('tube0', tetKey('ong-nuoc', 1), ...AT.tube0);
    which('tube0', `${L}.water`, (k) => pours('tube0', k, () => {
      run.wetter = k;
      const o = other(k);
      const of = (x) => w.n[x === k ? 0 : 1];
      for (const x of BEDS) Object.assign(run.beds[x], { n: of(x), cols: w.cols[x === k ? 0 : 1] });
      for (const x of BEDS) earth(x);
      if (!w.drops) { after(0.5, sowWater); return; }
      cheer(SO);
      table.sound('splash');
      later(0.5, () => { run.beds[o].wet = 2; earth(o); });
      say(`${L}.drops`, {}, SO);
      after(1.8, sowWater);
    }));
  }
  const sowWater = () => {
    const w = run.round.water;
    const [x, y] = [run.beds.a.n, run.beds.b.n];
    sow({ hand: w.hand, line: x === y ? [`${L}.sow`, { n: num(x) }] : [`${L}.sow.few`, { a: num(x), b: num(y) }], then: () => guess(() => days({ up: w.up, then: seeWater })) });
  };

  // ---------------------------------------------------------------- The seeds
  // hand: so many seeds go with one pull, [the bed with the thing, the other bed].
  const handOf = (hand, k) => hand[k === (run.wetter ?? 'a') ? 0 : 1];
  const needs = () => BEDS.filter((k) => run.beds[k].sown < run.beds[k].n);
  function leafNow(hand) { const k = needs()[0]; if (k) put('leaf', tetKey('la-hat', handOf(hand, k)), ...AT.leaf); else drop('leaf'); }
  function seedsInto(k, hand) {
    const b = run.beds[k];
    const k0 = b.sown;
    b.sown = Math.min(b.n, b.sown + handOf(hand, k));
    for (let i = k0; i < b.sown; i++) { put(plant(k, i), tetKey('hat-dua'), ...AT.leaf, { up: 0.4 }); fly(plant(k, i), ...hole(k, i), { t: 0.35 + (i - k0) * 0.06, up: BED.high, arc: 1.5 }); }
    table.sound('seed');
    leafNow(hand);
  }
  const fullBed = (k) => { table.sound('thud'); table.tell(`${L}.full`, `bed-${k}`); };
  function sow({ hand, line, then }) {
    leafNow(hand);
    begin({
      key: 'sow', act: 'put', icon: 'seedling', one: true, keep: true, ask: line, askAt: 'leaf', told: line, show: () => 'leaf',
      spots: () => (table.has('leaf') ? [{ id: 'leaf', u: AT.leaf[0], v: AT.leaf[1], r: 1.7 }] : []),
      takers: () => bedSpots(),
      goal: () => bedSpots().find((s) => s.id === `bed-${needs()[0]}`) ?? null,
      pull(id, a, b, over) { const k = bedUnder(b, over); if (!k) return false; if (!needs().includes(k)) { fullBed(k); return true; } this.puts(k); return true; },
      press() { this.puts(needs()[0]); },
      puts(k) { table.step().idle = 0; seedsInto(k, hand); if (!needs().length) { wait(); after(0.9, then); } },
    });
  }

  // ---------------------------------------------------------------- The guess, and the days
  function guess(then) {
    put('flag', tetKey('co', 0), ...AT.flag);
    begin({
      key: 'guess', act: 'put', icon: 'hand-give', ask: `${L}.ask.guess`, question: `${L}.ask.guess`, askAt: 'flag', told: `${L}.ask.guess`, choices: bedSpots,
      spots: () => [{ id: 'flag', u: AT.flag[0], v: AT.flag[1], r: 1.5 }, ...bedSpots()],
      takers: (id) => (id === 'flag' ? bedSpots() : []),
      pull(id, a, b, over) { const k = id === 'flag' ? bedUnder(b, over) : null; if (!k) return false; this.choose(k); return true; },
      pick(id) { if (id === 'flag') return false; this.choose(id.slice(4)); return true; },
      press() { table.ask(); },
      // A child with the big button only: Sò makes a guess of his own.
      gives() { say(`${L}.guess.so`, {}, SO); this.choose('b'); },
      choose(k) { run.guess = k; wait(); table.sound('peck'); flagOn(k); after(1, then); },
      next: () => ({ id: 'flag', from: AT.flag, drop: AT.a }),
    });
  }
  // The flag stands at the corner of the bed that is near the child.
  const flagOn = (k) => fly('flag', AT[k][0] + (k === 'a' ? -2.6 : 2.6), AT[k][1] - 1.2, { t: 0.45, arc: 1.6 });
  // The days go by. up: so many come up in [the bed with the thing, the other bed]; n: the days; each bed shows what is true
  // for it.
  function days({ up, n = 3, then, quiet = false }) {
    wait('days');
    if (!quiet && !run.told) { run.told = true; say(`${L}.days`); }
    run.sun = { t: -0.6, n, up, then, shown: 0 };
  }
  function dayNow(dt) {
    const s = run.sun;
    s.t += dt;
    const k = Math.max(0, s.t) / DAY;
    const d = Math.floor(k);
    if (d >= s.n) { drop('sun'); ctx.clock(HOUR); run.sun = null; grow(s, 3); after(0.7, s.then); return; }
    const f = k - d;
    // A day from the morning to the evening, and a short night.
    ctx.clock((6.2 + f * 12.4) * 60);
    put('sun', tetKey('mat-troi'), -ARC + 2 * ARC * f, -8 - Math.sin(Math.PI * f) * 3, { up: 6.4, turn: Math.PI / 4 });
    if (d > s.shown) { s.shown = d; table.sound('notch'); grow(s, d); }
  }
  const HOUR = 9 * 60; // minutes: the morning of the work
  // What one sees after so many days: a stem, two leaves, and the first true leaf.
  function grow(s, stage) {
    for (const k of BEDS) {
      const b = run.beds[k];
      const kind = grows(b);
      if (!kind) continue;
      const many = s.up[k === (run.wetter ?? 'a') ? 0 : 1];
      for (const i of upOf(b.n, many)) {
        if (!table.has(plant(k, i))) continue;
        const now = table.thing(plant(k, i)).look;
        // What is there grows on, and a pale plant in the sun becomes green.
        const was = now.startsWith('tet:mam') ? now.split(':').slice(2).map(Number) : [0, null];
        const tall = was[1] === 1 || was[1] === 2;
        table.change(plant(k, i), tetKey('mam', Math.max(was[0], stage), kind === 'pale' ? 1 : tall ? 2 : 0));
      }
    }
  }

  // ---------------------------------------------------------------- What came up
  function seeWater() {
    const w = run.round.water;
    cheer(SO, 2);
    if (w.task === 'pairs') { say(`${L}.more`); after(2.4, pairs); return; }
    if (w.task === 'better') { after(0.4, better); return; }
    say(`${L}.wet`, {}, SO);
    table.skill(SKILL[run.round.grade], true, 1);
    after(2.8, mendWater);
  }
  // Grade 1: each plant of one bed has a friend at the same place in the other bed. The child puts a shell at each plant with
  // no friend, and then the shells say how many more there are.
  function pairs() {
    const [k, o] = [run.wetter, other(run.wetter)];
    const w = run.round.water;
    const few = upOf(10, w.up[1]);
    const alone = upOf(10, w.up[0]).filter((i) => !few.includes(i));
    few.forEach((i, j) => later(0.3 + j * 0.7, () => { for (const x of [k, o]) put(`pair-${x}${i}`, tetKey('vanh', 4, 4), ...hole(x, i), { up: BED.high + 0.04 }); table.sound('notch'); }));
    after(0.5 + few.length * 0.7, () => {
      put('shell', tetKey('vo-so'), ...AT.shells);
      const open = () => alone.filter((i) => !run.shells.has(i));
      const lay = (i) => {
        run.shells.add(i);
        table.step().idle = 0;
        table.sound('peck');
        const [u, v] = hole(k, i);
        put(`shell${i}`, tetKey('vo-so', 1), ...AT.shells, { up: 0.3 });
        fly(`shell${i}`, u + 0.45, v + 0.25, { t: 0.35, up: BED.high, arc: 1.3 });
        ctx.callout(TIEM, `num.${run.shells.size}`, {}, { asked: true });
        if (open().length) return;
        drop('shell');
        table.skill(SKILL[1], true, 1);
        wait();
        after(1.2, () => { say(`${L}.pairs.n`, { n: num(alone.length) }); cheer('hero', 2); after(3, mendWater); });
      };
      begin({
        key: 'pairs', act: 'put', icon: 'hand-give', one: true, keep: true, ask: `${L}.pairs`, askAt: 'shell', told: `${L}.pairs`, show: () => 'shell',
        spots: () => [{ id: 'shell', u: AT.shells[0], v: AT.shells[1], r: 1.5 }],
        goal: () => { const [u, v] = hole(k, open()[0]); return { id: 'alone', u, v, r: 1 }; },
        takers: () => [],
        pull(id, a, b) {
          const near = (list) => list.map((i) => ({ i, d: Math.hypot(hole(k, i)[0] - b[0], hole(k, i)[1] - b[1]) })).sort((p, q) => p.d - q.d)[0];
          const [free, has] = [near(open()), near(few)];
          if (bedUnder(b, null) === o || (has.d < 0.5 && has.d < free.d)) { table.sound('thud'); table.tell(`${L}.pairs.has`, `bed-${o}`); return true; }
          if (free.d > 3) return false;
          lay(free.i);
          return true;
        },
        press() { lay(open()[0]); },
      });
    });
  }
  // Grades 4 and 5: in which bed do the seeds come up better? The beds have not the same number of seeds.
  function better() {
    const line = `${L}.ask.better`;
    put('mark', tetKey('co', 1), ...AT.flag);
    begin({
      key: 'better', act: 'put', icon: 'hand-give', ask: line, question: line, askAt: 'mark', told: `${L}.better.how`, choices: bedSpots, show: () => `bed-${run.wetter}`,
      spots: () => [{ id: 'mark', u: AT.flag[0], v: AT.flag[1], r: 1.5 }, ...bedSpots()],
      takers: (id) => (id === 'mark' ? bedSpots() : []),
      pull(id, a, b, over) { const k = id === 'mark' ? bedUnder(b, over) : null; if (!k) return false; this.choose(k); return true; },
      pick(id) { if (id === 'mark') return false; this.choose(id.slice(4)); return true; },
      press(id) { if (id.startsWith('bed-')) this.choose(id.slice(4)); else table.ask(); },
      choose(k) {
        if (k !== run.wetter) {
          // The string parts the larger bed: now both show the same number of seeds.
          table.sound('thud');
          string();
          say(`${L}.better.how`);
          table.miss();
          return;
        }
        table.skill(SKILL[run.round.grade], true, 2);
        wait();
        string();
        table.sound('peck');
        fly('mark', AT[k][0] + (k === 'a' ? 1.2 : -1.2), AT[k][1] - 2.8, { t: 0.45, arc: 1.6 });
        say(`${L}.better.g${run.round.grade}`);
        cheer('hero', 2);
        after(4, () => { drop('mark'); if (run.round.water.again && !run.second) again(); else mendWater(); });
      },
      next: () => ({ id: 'mark', from: AT.flag, drop: AT[run.wetter] }),
    });
  }
  function string() {
    const k = BEDS.find((x) => run.beds[x].cols === 2);
    const b = run.beds[k];
    if (!k || table.has('string')) return;
    // Across the bed for 2 times 4, and along it for 2 times 5.
    put('string', tetKey('day-ngan'), ...AT[k], { up: BED.high + 0.1, turn: b.n === 10 ? Math.PI / 2 : 0 });
  }
  // Grade 5: the same test one more time, and the numbers are a little different.
  function again() {
    const w = run.round.water;
    run.second = true;
    say(`${L}.again`, {}, SO);
    const k = run.wetter;
    const order = k === 'a' ? [0, 1] : [1, 0];
    newBeds({ n: order.map((i) => w.n[i]), cols: order.map((i) => w.cols[i]) });
    Object.assign(run.beds[k], { wet: 1 });
    Object.assign(run.beds[other(k)], { wet: 2 });
    for (const x of BEDS) earth(x);
    after(2, () => sow({ hand: w.n, line: `${L}.sow.again`, then: () => days({ up: w.again, quiet: true, then: () => { say(`${L}.again.n`, { a: num(w.again[0]), b: num(w.up[0]) }, SO); after(3, () => { say(`${L}.again.why`); after(4, mendWater); }); } }) }));
  }
  // The dry bed still has its seeds. The child gives it water, and they come up.
  function mendWater() {
    const o = other(run.wetter);
    const w = run.round.water;
    put('tube0', tetKey('ong-nuoc', 1), ...AT.tube0);
    const line = `${L}.mend.${w?.drops ? 'drops' : 'dry'}`;
    const does = () => { wait(); pours('tube0', o, () => days({ up: w ? [(run.second ? w.again : w.up)[0], w.then] : run.ups, n: 2, quiet: true, then: () => { ctx.note(PAGES.water); say(`${L}.mended`); cheer(SO, 2); after(3.2, () => (w ? lightTest() : found('water'))); } })); };
    only('tube0', 'mend', 'water', line, () => bedSpots().find((s) => s.id === `bed-${o}`), does);
  }
  // One thing to do with one thing: a pull to its goal, or in any direction (any).
  function only(id, key, icon, line, goal, does, any = false) {
    const t = table.thing(id);
    begin({ key, act: 'put', icon, one: true, any, ask: line, askAt: id, told: line, show: () => id, spots: () => [{ id, u: t.u, v: t.v, r: 2.2, up: any ? 2.5 : 0 }], goal: any ? undefined : goal, press: does });
  }

  // ---------------------------------------------------------------- Sun and shade
  function lightTest() {
    const w = run.round.light;
    newBeds(w, 1);
    run.wetter = 'a';
    say(`${L}.field`);
    after(2.4, () => {
      put('roof', tetKey('mai-la', 0), ...AT.roof);
      which('roof', `${L}.shade`, (k) => covers(k, () => after(0.5, () => sow({ hand: w.hand, line: [`${L}.sow`, { n: num(4) }], then: () => guess(() => days({ up: w.up, quiet: true, then: seeLight })) }))));
    });
  }
  function seeLight() {
    say(`${L}.pale`, {}, SO);
    ctx.note(PAGES.dark);
    after(3.2, mendLight);
  }
  function mendLight() {
    const k = BEDS.find((x) => run.beds[x].roof);
    only('roof', 'sunny', 'hand-move', `${L}.mend.shade`, null, () => {
      wait();
      table.sound('creak');
      run.beds[k].roof = false;
      fly('roof', AT[k][0] + (k === 'a' ? -9 : 9), AT[k][1] - 6, { t: 0.8, up: 1, arc: 2, then: () => drop('roof') });
      later(0.6, () => days({ up: run.ups ?? run.round.light.up, n: 2, quiet: true, then: () => { ctx.note(PAGES.sun); say(`${L}.green`); cheer(SO, 2); after(3.2, () => (run.round.free ? found('light') : close())); } }));
    }, true);
  }

  // ---------------------------------------------------------------- Grade 3: the child chooses each thing. Only one thing may be
  // different, or nobody can say what it was.
  const TOOLS = ['tube0', 'tube1', 'roof'];
  function free() {
    newBeds({ n: [4, 4], cols: [2, 2] });
    run.ups = [4, 4];
    run.wetter = null;
    put('tube0', tetKey('ong-nuoc', 1), ...AT.tube0);
    put('tube1', tetKey('ong-nuoc', 1), ...AT.tube1);
    put('roof', tetKey('mai-la', 0), ...AT.roof);
    const hand = [4, 4];
    leafNow(hand);
    const line = run.found.size ? `${L}.free.${run.found.has('water') ? 'light' : 'water'}` : `${L}.free`;
    const left = () => TOOLS.filter((id) => table.has(id) && !run.used.has(id));
    run.used = new Set();
    const fits = (id, k) => (id === 'roof' ? !run.beds[k].roof : run.beds[k].wet !== 1);
    begin({
      key: 'set', act: 'put', icon: 'hand-give', keep: false, ask: line, question: line, told: `${L}.free.how`, show: () => this_next().id,
      spots: () => [...left().map((id) => ({ id, u: AT[id][0], v: AT[id][1], r: 1.6 })), ...(table.has('leaf') ? [{ id: 'leaf', u: AT.leaf[0], v: AT.leaf[1], r: 1.5 }] : [])],
      takers: () => bedSpots(),
      goal: (id) => (id ? bedSpots().find((s) => s.id === `bed-${target(id)}`) : null),
      pull(id, a, b, over) { const k = bedUnder(b, over); if (!k) return false; this.puts(id, k); return true; },
      press(id) { this.puts(id, target(id)); },
      puts(id, k) {
        table.step().idle = 0;
        if (id === 'leaf') {
          if (!needs().includes(k)) { fullBed(k); return; }
          seedsInto(k, hand);
          if (!needs().length) { wait(); after(0.9, () => guess(() => days({ up: run.ups, then: judge }))); }
          return;
        }
        if (!k || !fits(id, k)) { table.sound('thud'); table.tell(`${L}.free.has`, `bed-${k ?? 'a'}`); return; }
        run.used.add(id);
        if (id === 'roof') covers(k); else pours(id, k);
      },
      next: () => { const n = this_next(); return { id: n.id, from: AT[n.id], drop: AT[n.k] }; },
    });
    // The bed that a press gives a thing to.
    function target(id) { const n = this_next(); return n.id === id ? n.k : id === 'leaf' ? needs()[0] : BEDS.find((k) => fits(id, k)) ?? null; }
    // What a child who knows does next: first water in only one bed; when the water is clear, water in both and one roof.
    function this_next() {
      const wet = BEDS.filter((k) => run.beds[k].wet || (run.pour === k));
      const want = run.found.has('water') ? 2 : 1;
      if (run.used.size - (run.used.has('roof') ? 1 : 0) < want) return { id: left().find((id) => id !== 'roof'), k: BEDS.find((k) => !wet.includes(k) && !(run.used.size && k === 'a')) ?? 'b' };
      if (want === 2 && !run.used.has('roof')) return { id: 'roof', k: 'a' };
      return { id: 'leaf', k: needs()[0] ?? 'a' };
    }
  }
  function judge() {
    const t = teaches(run.beds.a, run.beds.b);
    if (t === 'water') {
      run.wetter = BEDS.find((k) => run.beds[k].wet);
      say(`${L}.wet`, {}, SO);
      if (run.beds.a.roof) ctx.note(PAGES.dark);
      after(2.8, mendWater);
    } else if (t === 'light') seeLight();
    else {
      run.slips += 1;
      say(`${L}.ask.${t}`, {}, SO);
      cheer(SO);
      after(3.2, () => { say(`${L}.why.${t}`); after(3.4, () => { for (const id of TOOLS) drop(id); free(); }); });
    }
  }
  function found(what) {
    run.found.add(what);
    for (const id of TOOLS) drop(id);
    if (run.found.size < 2) { free(); return; }
    table.step().fails = run.slips;
    table.skill(SKILL[3], true, 2);
    close();
  }

  function close() {
    wait();
    say(`${L}.knows`);
    after(3.6, () => { const { done } = run; end(); done?.(); });
  }
  function end() { table.close(); ctx.clock(null); run = null; }
  return matWork(table, {
    // o: { grade, done }
    open({ grade = 1, done = null } = {}) {
      if (table.on()) return table.again();
      run = { done, round: seedRound(grade), beds: null, wetter: 'a', guess: null, sun: null, shells: new Set(), second: false, found: new Set(), used: new Set(), slips: 0, ups: null };
      start();
      return true;
    },
    tick(dt) { table.tick(dt); if (run?.sun) dayNow(dt); },
    end(why) { if (why === 'away') table.stand(); else if (run) end(); },
    state: () => (run ? { key: table.step()?.key ?? null, beds: run.beds && structuredClone(run.beds), wetter: run.wetter, guess: run.guess, shells: run.shells.size, found: [...run.found], slips: run.slips, day: run.sun?.shown ?? null } : null),
  });
}
