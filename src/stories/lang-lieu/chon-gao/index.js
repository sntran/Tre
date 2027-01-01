// Chọn gạo, the choice of the rice (#224, docs/BANHCHUNG.md): grains from each sack lie in rows, side by side, so that
// the child sees which sack is good. The youngest sort whole and broken grains; the others lay a row, take away what one
// row has more, and choose a sack. A cake from a poor sack falls apart, and the child chooses again. The hand of the
// child decides, and a press alone never knows a grain, a number, or a sack.
import { createTable } from '../../../works/table.js';
import { getEntity } from '../../../core/world/state.js';
import { tetKey } from '../../../world/tetthings.js';
import { PERSON, CENTRE, PLACES, UNDER, WIDE, SMALL, LINES, rowV } from './data.js';
import { TEN, roundOf, grainsOf, fitOf, moreOf, piecesOf, skillOf } from './rules.js';

const ID = 'chon-gao';
const GRAIN = tetKey('hat', 1);
const BROKEN = tetKey('hat', 0);
const HALF = tetKey('hat', 2);
const STILL = [4, 8]; // seconds with no act: he asks "enough?", and then a right row is a right row
const SQUARE = { turn: Math.PI / 4 }; // straight to the picture
const num = (n) => ({ key: `num.${n}` });

export function createChonGao(ctx) {
  let run = null;
  const room = () => (run?.round.parts[0].rows === 2 ? WIDE : SMALL);
  const table = createTable(ctx, { id: ID, person: PERSON, child: PLACES.child, host: PLACES.host, look: PLACES.look, centre: CENTRE, view: () => room().view, get mat() { return room().mat; }, lamps: PLACES.lamps,
    light: [[0, 0, 12, 0.95, 0.6], [0, 8, 9, 0.85, 0.5]] });
  const { put, drop, fly, say, begin, wait, later, after } = table;
  const cheer = (id) => { const e = getEntity(ctx.world(), id); if (e) e.cheer = { t: 0, hops: 1, wave: false, hop: 0.35 }; };

  // ---------------------------------------------------------------- The rows
  // A row: { sack, kind ('good' or 'broken'), v, ids (the grains in it) }.
  const cellAt = (row, i) => [PLACES.row + i * PLACES.cell, row.v];
  const rowOf = (sack, kind = 'good') => run.rows.find((r) => r.sack === sack && r.kind === kind);
  function lay(id, row, look, { from = null, t = 0.45, then = null } = {}) {
    const i = row.ids.length;
    row.ids.push(id);
    if (from) put(id, look, ...from, { up: 0.1, ...SQUARE });
    // A half grain lies at the left of its cell.
    const [u, v] = cellAt(row, i);
    fly(id, u - (look === HALF ? 0.25 : 0), v, { t, up: 0.1, arc: 1.2, then });
  }
  // He does his sack too: grain by grain, in view.
  function hisRow(sack, each = 0.22) {
    const from = [PLACES.sack, rowOf(sack).v];
    const { cells } = run.round.sacks[sack];
    const list = [...piecesOf(cells).map((k) => ['good', k === 1 ? GRAIN : HALF]), ...(rowOf(sack, 'broken') ? Array(TEN - cells).fill(['broken', BROKEN]) : [])];
    for (const [i, [kind, look]] of list.entries()) later(i * each, () => { lay(`g${sack}-${i}`, rowOf(sack, kind), look, { from }); if (i % 2 === 0) table.sound('tap'); });
    return list.length * each + 0.5;
  }

  // ---------------------------------------------------------------- The start and the parts
  function start(short) {
    const r = run.round;
    const two = r.parts[0].rows === 2;
    const kinds = two ? ['good', 'broken'] : ['good'];
    run.rows = r.sacks.flatMap((_, s) => kinds.map((kind) => ({ sack: s, kind, ids: [] })));
    if (two) for (const [i, { v, deep }] of UNDER.entries()) put(`under${i}`, tetKey('chieu-lon', 13.2, deep), PLACES.row + ((TEN - 1) / 2) * PLACES.cell - 0.6, v, { up: 0.01, ...SQUARE });
    for (const [i, row] of run.rows.entries()) {
      row.v = rowV(run.rows.length, i);
      put(`cloth${i}`, tetKey('hang-gao', TEN, row.kind === 'good' ? 1 : 0), PLACES.row + ((TEN - 1) / 2) * PLACES.cell, row.v, SQUARE);
    }
    for (const s of r.sacks.keys()) put(`sack${s}`, tetKey('bao-gao', s, r.sacks[s].size), PLACES.sack, two ? UNDER[s].v : rowOf(s).v, SQUARE);
    wait();
    if (short) {
      let time = 0;
      for (const i of r.sacks.keys()) time = Math.max(time, hisRow(i, 0.08));
      later(time, () => {
        say(...rowsSay());
        after(3.4, () => part(0));
      });
      return;
    }
    say(LINES.start);
    after(2.6, () => {
      if (r.scale > 1) return key();
      part(0);
    });
  }
  // One grain of a row stands for five (or ten, or twenty) grains: he shows it, and lays the first row.
  function key() {
    const { scale } = run.round;
    put('key', tetKey('hat-key', scale), ...PLACES.key, SQUARE);
    say(LINES.key, { n: num(scale) });
    after(3, () => {
      say(LINES.mine, { n: num(run.round.sacks[0].good) });
      later(hisRow(0, 0.4) + 1.2, () => part(0));
    });
  }
  function part(i) {
    run.part = i;
    const p = run.round.parts[i];
    ({ sort, count, lay: layRow, more, choose })[p.kind](p);
  }
  // The end of a part: what it says about the child, and the next one.
  function next(p, t = 1.6) {
    const s = skillOf(run.round, p.kind);
    if (p.kind !== 'count') table.skill(s.id, true, s.level);
    wait();
    later(t, () => part(run.part + 1));
  }

  // ---------------------------------------------------------------- Ten grains, whole or broken
  function sort(p) {
    const { cells } = run.round.sacks[p.sack];
    const grains = grainsOf(cells, run.rng);
    const at = (i) => [-4.6 + (i % 5) * 2.3 + (i > 4 ? 0.5 : 0), room().loose[i > 4 ? 1 : 0]];
    for (const [i, ok] of grains.entries()) { put(`h${i}`, ok ? GRAIN : BROKEN, PLACES.sack, rowOf(p.sack).v, { up: 0.4, ...SQUARE }); fly(`h${i}`, ...at(i), { t: 0.4 + i * 0.05, up: 0.1, arc: 2.4 }); }
    const two = p.rows === 2;
    const done = new Set();
    const left = () => [...grains.keys()].filter((i) => !done.has(i));
    const right = (i) => (grains[i] ? 'good' : 'broken');
    const nextOne = () => left().find((i) => two || grains[i]);
    let grain = null;
    const rowSpots = () => run.rows.filter((r) => r.sack === p.sack).map((r) => ({ id: `row-${r.kind}`, u: PLACES.row + 4.5 * PLACES.cell, v: r.v, r: 1.3, fixed: true, thing: 'none' }));
    // The others of the ten go on with his sack at the same time, so that nobody waits.
    const place = (i, kind) => {
      const step = table.step();
      step.idle = 0;
      grain = null;
      const [u, v] = at(i);
      if (kind !== right(i)) {
        fly(`h${i}`, u, v, { t: 0.5, up: 0.1, arc: 1.6 });
        table.sound('fall');
        if (two) table.tell(grains[i] ? LINES.sort.whole : LINES.sort.broken, `h${i}`);
        else table.tell(LINES.sort.broken, `h${i}`);
        table.miss();
        return;
      }
      done.add(i);
      table.sound('put');
      lay(`h${i}`, rowOf(p.sack, kind), grains[i] ? GRAIN : BROKEN);
      if (nextOne() !== undefined) return;
      for (const k of left()) { fly(`h${k}`, ...PLACES.broom, { t: 0.6, up: 0, arc: 1, then: () => drop(`h${k}`) }); }
      say(LINES.sort.good);
      const other = run.round.parts.some((q) => q.kind === 'lay' && q.sack === 1) ? null : 1;
      const time = other === null ? 1.4 : 1.6 + hisRow(other);
      if (other !== null) after(1.2, () => say(LINES.mine, { n: num(run.round.sacks[other].good) }));
      next(p, time);
    };
    begin({
      how: () => ({ at: left().slice(0, 4).map((i) => at(i)), line: [LINES.sort.how] }),
      key: 'sort', act: 'sort', icon: 'hand-give', keep: two, choices: () => (grain === null ? left().map((i) => ({ id: `h${i}` })) : rowSpots()), ask: two ? LINES.sort.two : LINES.sort.one, told: LINES.sort.help, show: () => `h${nextOne()}`,
      spots: () => [
        ...left().map((i) => ({ id: `h${i}`, u: at(i)[0], v: at(i)[1], r: 1.25, name: grains[i] ? LINES.name.good : LINES.name.broken })),
        ...rowSpots(),
      ],
      // A touch on a grain and then on a row, or on more of the grain and the button: the hand says the row.
      pick(id, again) {
        if (!id.startsWith('row-')) { if (!again) grain = Number(id.slice(1)); return false; }
        if (grain !== null) place(grain, id.slice(4));
        else say(LINES.sort.help);
        return true;
      },
      pull(id, a, b) {
        if (!/^h\d/.test(id) || b[1] > rowOf(p.sack, two ? 'broken' : 'good').v + (two ? 3 : 9.6)) return false;
        const r = run.rows.filter((x) => x.sack === p.sack).sort((x, y) => Math.abs(x.v - b[1]) - Math.abs(y.v - b[1]))[0];
        place(Number(id.slice(1)), r.kind);
        return true;
      },
      press(id) {
        if (id.startsWith('row-')) return;
        const i = Number(id.slice(1));
        // With two rows the child says the row too: the button never does (#232).
        if (two && !table.step().helped) { table.ask(); return; }
        place(i, two ? right(i) : 'good'); // with one row, a broken grain has no row
      },
      next: () => { const i = nextOne(); const [u, v] = at(i); return grain === i ? { id: `row-${right(i)}`, at: cellAt(rowOf(p.sack, right(i)), 4.5) } : { id: `h${i}`, at: [u, v], drop: cellAt(rowOf(p.sack, right(i)), 4.5) }; },
    });
  }

  // ---------------------------------------------------------------- Count each row (K)
  function count(p) {
    const rows = run.rows.filter((r) => r.sack === p.sack);
    const counted = new Set();
    const ask = () => (counted.size ? LINES.count.broken : LINES.count.ask);
    let busy = false;
    begin({
      key: 'count', act: 'count', icon: 'look', one: true, ask: ask(), told: ask, show: () => `row-${rows.find((r) => !counted.has(r.kind))?.kind}`,
      spots: () => rows.filter((r) => !counted.has(r.kind)).map((r) => ({ id: `row-${r.kind}`, u: cellAt(r, 4.5)[0], v: r.v, r: 1.3, fixed: true, thing: r.ids[0] })),
      pick(id) { this.press(id); return true; },
      press(id) {
        if (busy) return;
        busy = true;
        const r = rows.find((x) => `row-${x.kind}` === id);
        for (const [i, g] of r.ids.entries()) later(0.1 + i * 0.55, () => {
          const e = table.thing(g);
          if (e) fly(g, e.u, e.v, { t: 0.3, up: e.up, arc: 0.9 });
          table.sound('tap');
          say('count.name', { name: num(i + 1) });
        });
        later(0.5 + r.ids.length * 0.55, () => {
          counted.add(r.kind);
          busy = false;
          say(LINES.count.is, { n: num(r.ids.length) });
          if (counted.size < rows.length) after(1.6, () => { if (table.step()?.key === 'count') say(ask()); });
          else next(p, 1.8);
        });
      },
    });
  }

  // ---------------------------------------------------------------- Lay the row of a sack
  function layRow(p) {
    const sack = run.round.sacks[p.sack];
    const row = rowOf(p.sack);
    const half = run.round.sacks.some((s) => s.cells % 1);
    put('heap', tetKey('dong-gao', 0), ...PLACES.heap, SQUARE);
    if (half) put('halves', tetKey('dong-gao', 1), ...PLACES.half, SQUARE);
    const have = () => row.ids.reduce((n, id) => n + (table.thing(id)?.look === HALF ? 0.5 : 1), 0);
    const params = { n: num(sack.good), k: num(run.round.scale) };
    const add = (k) => {
      table.step().idle = 0;
      run.still = 0;
      if (row.ids.length >= TEN) return check();
      table.sound('put');
      lay(`r${p.sack}-${row.ids.length}`, row, k === 1 ? GRAIN : HALF, { from: k === 1 ? PLACES.heap : PLACES.half, t: 0.35 });
    };
    // A touch on the last grain of the row takes it back.
    const back = () => { const id = row.ids.pop(); if (id) { run.still = 0; fly(id, ...PLACES.heap, { t: 0.35, arc: 1.2, then: () => drop(id) }); table.sound('pickup'); } };
    function check() {
      const fit = fitOf(have(), sack.cells);
      if (fit === 'good') { say(LINES.lay.good); drop('heap', 'halves'); next(p); return; }
      say(LINES.lay[fit], params);
      run.still = 0;
      table.miss();
      if (table.step().helped || fit === 'over') while (have() > sack.cells) back();
    }
    begin({
      how: () => ({ at: [0, 1, 2].map((i) => cellAt(row, i)), count: run.round.scale === 1, line: [LINES.lay.how[run.round.scale > 1 ? 1 : 0], params] }),
      key: 'lay', act: 'put', icon: 'hand-give', ask: [LINES.lay.ask, params], askAt: `sack${p.sack}`, of: `sack${p.sack}`, told: [LINES.lay.help, params], now: () => (row.ids.length ? 'heap' : null), choices: () => [{ id: 'heap' }, { id: 'halves' }].slice(0, half ? 2 : 1), keep: true, still: check, right: () => have() === sack.cells,
      show: () => (sack.cells - have() === 0.5 ? 'halves' : 'heap'),
      spots: () => [
        { id: 'heap', u: PLACES.heap[0], v: PLACES.heap[1], r: 1.9, name: LINES.name.good }, ...(half ? [{ id: 'halves', u: PLACES.half[0], v: PLACES.half[1], r: 1.7, name: LINES.name.half }] : []),
        ...(row.ids.length ? [{ id: 'last', u: cellAt(row, row.ids.length - 1)[0], v: row.v, r: 0.8, fixed: true, thing: row.ids.at(-1) }] : []),
        { id: 'host', who: table.person(), u: PLACES.host[0], v: PLACES.host[1], up: 2, r: 2.6 }, { id: `sack${p.sack}`, u: PLACES.sack, v: row.v, r: 1.2, fixed: true },
      ],
      goal: (id) => (id === 'heap' || id === 'halves' ? { id: 'row', u: PLACES.row + 4.5 * PLACES.cell, v: row.v, r: 2 } : null),
      pick(id) {
        if (id === 'last') { back(); return true; }
        if (id === 'host' || id.startsWith('sack')) { check(); return true; }
        return false;
      },
      pull(id, a, b) { if ((id === 'heap' || id === 'halves') && b[1] < 6.5) { add(id === 'heap' ? 1 : 0.5); return true; } return false; },
      press(id) {
        // With the help, the hand of the child stops at the right place, and the next press asks him.
        if (table.step().helped && have() >= sack.cells) return check();
        add(id === 'halves' ? 0.5 : 1);
      },
      next: () => { const d = sack.cells - have(); return d <= 0 ? { id: 'host', at: PLACES.host } : { id: d >= 1 ? 'heap' : 'halves', at: d >= 1 ? PLACES.heap : PLACES.half, drop: cellAt(row, 4.5) }; },
    });
  }

  // ---------------------------------------------------------------- How many more: what has no partner goes into the bowl
  function more(p) {
    const r = run.round;
    const [long, short] = [rowOf(r.best), rowOf(r.worst)];
    const need = moreOf(r);
    let n = 0;
    const last = (row) => row.ids.at(-1);
    put('bowl', tetKey('bat-gao', 0), ...PLACES.bowl, SQUARE);
    const params = { n: num(need), k: num(r.scale), m: num(need * r.scale) };
    // A half grain at the end stays: the whole one before it goes, and the half one moves up.
    const halfOf = () => (table.thing(long.ids.at(-1))?.look === HALF ? long.ids.pop() : null);
    const lie = (id) => { if (id) { const [u, v] = cellAt(long, long.ids.push(id) - 1); fly(id, u - 0.25, v, { t: 0.25, up: 0.1, arc: 0.4 }); } };
    const take = () => {
      table.step().idle = 0;
      run.still = 0;
      const bit = halfOf();
      const id = long.ids.pop();
      lie(bit);
      if (!id) return check();
      run.taken.push(id);
      n += 1;
      table.sound('pickup');
      const k = n;
      fly(id, ...PLACES.bowl, { t: 0.4, up: 0.5, arc: 1.8, then: () => { drop(id); table.change('bowl', tetKey('bat-gao', k)); } });
    };
    const back = () => {
      if (!n) return;
      n -= 1;
      const id = run.taken.pop();
      table.change('bowl', tetKey('bat-gao', n));
      const bit = halfOf();
      lay(id, long, GRAIN, { from: PLACES.bowl });
      lie(bit);
      table.sound('put');
    };
    function check() {
      const fit = fitOf(n, need);
      if (fit === 'good') {
        say(r.scale > 1 ? LINES.more.scaled : LINES.more.good, params);
        // The grains go back to the row, so that the rows are there for the choice.
        later(1.8, () => { while (n) back(); drop('bowl'); });
        next(p, 3);
        return;
      }
      table.tell(LINES.more[fit], last(long));
      run.still = 0;
      table.miss();
      if (fit === 'over') while (n > need) back();
    }
    begin({
      how: () => ({ at: [cellAt(short, Math.max(0, short.ids.length - 1)), cellAt(long, Math.max(0, long.ids.length - 1))], line: [LINES.more.how] }),
      key: 'more', act: 'put', icon: 'hand-give', ask: LINES.more.ask, askAt: last(long), told: LINES.more.help, now: () => (n ? (long.ids.length ? 'long' : 'host') : null), choices: () => [{ id: last(long) }], keep: true, still: check, right: () => n === need,
      // All that is too much lies in the bowl (or the whole row, from a child who only presses): now he looks at it.
      show: () => (n < need && long.ids.length ? 'long' : 'host'),
      spots: () => [
        ...(long.ids.length ? [{ id: 'long', u: cellAt(long, long.ids.length - 1)[0], v: long.v, r: 1.3, thing: last(long) }] : []),
        { id: 'bowl', u: PLACES.bowl[0], v: PLACES.bowl[1], r: 1.8, fixed: true, name: LINES.name.bowl }, { id: 'host', who: table.person(), u: PLACES.host[0], v: PLACES.host[1], up: 2, r: 2.6 },
      ],
      pick(id) { if (id !== 'long') { if (n) check(); else say(LINES.more.ask); return true; } return false; },
      pull(id) { if (id !== 'long') return false; take(); return true; },
      press(id) { if (id === 'host' || (table.step().helped && n >= need)) return check(); take(); },
      next: () => (n >= need ? { id: 'host', at: PLACES.host } : { id: 'long', at: cellAt(long, long.ids.length - 1), drop: PLACES.bowl }),
    });
  }

  // ---------------------------------------------------------------- The choice, and the cake
  // What a row is (#237): before the king the rows lie there with no word, and a child asks "what are these?".
  const rowsSay = () => [LINES.choose.how[run.round.scale > 1 ? 1 : 0], { n: num(run.round.scale) }];
  function choose(p) {
    const out = new Set();
    const sacks = () => [...run.round.sacks.keys()].filter((s) => !out.has(s));
    const at = (s) => [PLACES.sack, table.thing(`sack${s}`)?.v ?? 0];
    function take(s) {
      const step = table.step();
      step.idle = 0;
      const good = s === run.round.best;
      const { fails, helped } = step;
      wait();
      table.sound('pickup');
      put('cake', tetKey('banh-gao', 0), ...at(s), { up: 0.6, ...SQUARE });
      fly('cake', ...room().cake, { t: 0.8, up: 0.1, arc: 3 });
      later(1.5, () => {
        if (!good) {
          table.change('cake', tetKey('banh-gao', 2));
          table.sound('fall');
          say(LINES.choose.bad);
          after(2.6, () => {
            out.add(s);
            drop('cake');
            open();
            Object.assign(table.step(), { fails, helped });
            table.miss();
            say(LINES.choose.again);
          });
          return;
        }
        table.change('cake', tetKey('banh-gao', 1));
        table.sound('win');
        for (const id of [table.person(), 'hero']) cheer(id);
        ctx.cheer(table.person(), table.at(...room().cake, 2), true);
        say(LINES.choose.good);
        run.chosen = s;
        ctx.keep(ID, { times: (ctx.kept(ID)?.times ?? 0) + 1 });
        after(3, () => { say(LINES.end); after(2.4, () => ctx.done(ID)); });
      });
    }
    function open() {
      begin({
        how: () => ({ at: sacks().map((s) => cellAt(rowOf(s), 1)), line: rowsSay() }),
        key: 'choose', act: 'give', icon: 'hand-give', ask: LINES.choose.ask, question: LINES.choose.touch, told: LINES.choose.help, show: () => `sack${run.round.best}`,
        spots: () => [...sacks().map((s) => ({ id: `sack${s}`, u: at(s)[0], v: at(s)[1], r: 1.6, name: LINES.name.sack })), ...sacks().map((s) => ({ id: `row${s}`, u: PLACES.row + 4.5 * PLACES.cell, v: rowOf(s).v, r: 1.2, thing: `sack${s}`, fixed: true, name: LINES.name.sack }))],
        goal: (id) => (/^sack/.test(id) ? { id: 'here', u: room().cake[0], v: room().cake[1], r: 3 } : null),
        choices: () => sacks().map((s) => ({ id: `sack${s}` })),
        press(id) {
          take(Number(id.replace(/\D+/, '')));
        },
      });
    }
    open();
  }

  return {
    person: () => table.person(),
    active: () => table.on(),
    sits: () => table.sits(),
    // o: { grade, host (the yard of the king, see src/works/table.js), short (only the choice: the rows lie there, #225) }
    open({ grade = 1, host = null, short = false } = {}) {
      if (table.on()) return table.again();
      const rng = ctx.rng(`${ID}:${ctx.kept(ID)?.times ?? 0}`);
      run = { rng, round: roundOf(grade, rng), rows: [], taken: [], part: -1, still: 0, chosen: null };
      if (short) run.round = { ...run.round, parts: [{ kind: 'choose' }] };
      table.host(host);
      table.open();
      start(short);
      return true;
    },
    act: (add, reach) => table.act(add, reach),
    targets: () => table.targets(),
    marks: () => table.marks(),
    glows: () => table.glows(),
    lights: () => table.lights(),
    touch: (id, o) => table.touch(id, o),
    drag: (from, to) => table.drag(from, to),
    takers: (id) => table.takers(id),
    place: (p) => table.place(p),
    hand: () => table.hand(),
    help: () => table.wave(),
    tick(dt) {
      table.tick(dt);
      const step = run && table.sits() ? table.step() : null;
      if (!step?.still || ctx.voice()) return;
      // A child who stops says "enough" (the row is right), or hears how to say it.
      const was = run.still;
      run.still += dt;
      const some = step.key === 'lay' ? rowOf(run.round.parts[run.part].sack).ids.length : run.taken.length;
      if (some && was < STILL[0] && run.still >= STILL[0]) say(LINES.lay.enough);
      if (some && run.still >= STILL[1] && step.right()) { run.still = 0; step.still(); }
    },
    view: () => table.view(),
    covers: (p) => table.covers(p),
    holds: (id) => table.holds(id),
    seatLeft: () => table.seatLeft(),
    end(why) {
      if (why === 'away') { table.stand(); return; }
      table.close();
      run = null;
    },
    state: () => (run ? { key: table.step()?.key ?? null, part: run.part, scale: run.round.scale, cells: run.round.sacks.map((s) => s.cells), best: run.round.best, rows: run.rows.map((r) => r.ids.length), taken: run.taken.length, chosen: table.chosen(), made: run.chosen, sits: table.sits(), helped: Boolean(table.step()?.helped), fails: table.step()?.fails ?? 0 } : null),
  };
}
