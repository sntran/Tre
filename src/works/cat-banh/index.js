// Cắt bánh: the cut of the cake with strings and not with a knife (#221). The child lays a string from one peg to
// another, takes it up again, and pulls: the cake is cut along each string, and the world hands out the pieces. A
// string that is not in the middle gives a big and a small piece, and everybody sees it. The next cake is there at once.
import { createTable } from '../table.js';
import { tetKey } from '../../world/tetthings.js';
import { PERSON, NGHE, CENTRE, PEOPLE, SEATS, MANY, EIGHT, ONE, THREE, HIGH, LAY, LEFT, BOWL, VIEW, FACE, LINES } from './data.js';
import { gradeOf, pegsOf, cuts, piecesOf, areaOf, middleOf, shapeOf, shareOut, waysOf, roundsOf, blockOf, hullOf } from './rules.js';
import { TOP, KNOT, BOARD, pegAt, pieceOf, bowlKey, stringOf, onMat } from './view.js';

const ID = 'cat-banh';
const TOO_MANY = 3; // so many pieces more than the person asked for: the person stops the child
const UPPER = { 34: 'tet.frac.3.4', 38: 'tet.frac.3.8' };

export function createCat(ctx) {
  let run = null;
  const table = createTable(ctx, { id: ID, person: PERSON, child: SEATS[0].at, host: SEATS[1].at, look: FACE, centre: CENTRE, view: VIEW,
    light: () => (run ? [[run.set.at[0][0], run.set === THREE ? -1.5 : run.set.at[0][1] - 2.5, 9.2, 0.98, 0.6], ...run.people.map((p, i) => [run.seats[i].at[0], run.seats[i].at[1] - 2.5, 3.6, 0.85, 0.45]), [0, 8.5, 6, 0.8, 0.6]] : []) });
  const { put, change, drop, dropAll, fly, say, begin, later } = table;
  const wait = () => begin({ key: 'wait', act: 'look', icon: 'look', spots: () => [{ id: 'cake', u: run.set.at[0][0], v: run.set.at[0][1] }], press: () => {} });

  // ---------------------------------------------------------------- The people and the cakes
  // A person looks at the cake, but the child always sees the face.
  const faceOf = (i) => (run.seats[i].at[1] > 5 ? [0, 9.4] : FACE);
  // The persons sit down, for so many bowls.
  function sitDown(round) {
    const many = round.guests || round.kind === 'eight' ? 4 : Math.max(2, round.people);
    run.names = PEOPLE.slice(0, many);
    run.people = run.names.map((id) => (id === 'hero' ? id : table.guest(id, id.slice(4))));
    run.seats = round.kind === 'eight' ? EIGHT : round.people > 4 ? MANY : SEATS;
    // The persons who get a piece: guests come after the child and bà.
    run.eaters = round.guests ? [2, 3] : Array.from({ length: round.people }, (_, i) => i);
    for (const [i, id] of run.people.entries()) table.seat(id, ...run.seats[i].at, { to: faceOf(i) });
  }
  const bowls = () => { for (const i of run.eaters) put(`bowl${i}`, 'tet:bowl', ...run.seats[i].bowl); };
  // A new cake (or three) with no string.
  function newCakes(round) {
    for (const start of ['board', 'cake', 's', 'piece', 'in', 'bowl', 'nut', 'lay']) dropAll(start);
    run.set = round.cakes > 1 ? THREE : round.kind === 'eight' ? HIGH : ONE;
    run.strings = Array.from({ length: round.cakes }, () => []);
    run.held = null;
    run.pieces = [];
    for (let c = 0; c < round.cakes; c++) {
      put(`board${c}`, BOARD(run.set, round.step), ...run.set.at[c]);
      const whole = pieceOf(piecesOf([])[0], run.set.at[c], run.set.unit);
      put(`cake${c}`, whole.look, ...whole.at, { up: 0.06 });
    }
    if (round.kind === 'share') bowls();
  }
  const peg = (c, p) => pegAt(run.set.at[c], run.set.unit, p);
  function drawStrings() {
    dropAll('s');
    for (const [c, list] of run.strings.entries()) for (const [i, [a, b]] of list.entries()) {
      const s = stringOf(peg(c, a), peg(c, b));
      put(`s${c}-${i}`, s.look, s.u, s.v, { up: TOP + i * 0.03, turn: s.turn });
    }
    drop('nut');
    if (run.held) put('nut', KNOT, ...peg(run.held.c, run.held.p), { up: TOP + 0.1 });
  }

  // ---------------------------------------------------------------- The strings
  const same = (x, y) => (x[0] === y[0] && x[1] === y[1]) || (x[0] === y[1] && x[1] === y[0]);
  // The next string of the help: a cake that has another string gets a clean top first.
  function helpString() {
    const ways = waysOf(run.round.parts, run.round.other ? run.shape : null);
    for (const [c, list] of run.strings.entries()) {
      const next = ways.find((w) => !list.some((s) => same(s, w)));
      const bad = list.filter((s) => !ways.some((w) => same(s, w)));
      if (next || bad.length) return { c, next, bad };
    }
    return null;
  }
  function lay(c, a, b) {
    run.strings[c].push([a, b]);
    table.sound('notch');
    drawStrings();
  }
  // The touch on a peg: it takes up the string that lies there, or it holds a new string there; the next touch on
  // another peg lays the string from one to the other.
  function touchPeg(c, p) {
    const list = run.strings[c];
    const { held } = run;
    if (held && held.c === c && held.p !== p) {
      if (cuts(held.p, p)) {
        run.held = null;
        if (!list.some((s) => same(s, [held.p, p]))) lay(c, held.p, p);
        else drawStrings();
        return;
      }
    } else if (held && held.c === c) {
      run.held = null;
      drawStrings();
      return;
    }
    const at = held ? -1 : list.findIndex((s) => s.includes(p));
    if (at >= 0) {
      const [s] = list.splice(at, 1);
      run.held = { c, p: s[0] === p ? s[1] : s[0] };
    } else run.held = { c, p };
    table.sound('tap');
    drawStrings();
  }
  const partsOf = (id) => id.slice(1).split('p').map(Number);
  // What the button does now: it lays a string, or it pulls.
  function buttonLays() {
    if (table.step()?.helped) return Boolean(helpString());
    return run.strings.some((l) => !l.length);
  }
  function pressStrings(round) {
    if (!buttonLays()) { pull(round); return; }
    run.held = null;
    if (table.step().helped) {
      const { c, next, bad } = helpString();
      if (bad.length) run.strings[c] = run.strings[c].filter((s) => !bad.includes(s));
      if (next) lay(c, ...next);
      else drawStrings();
      table.step().idle = 0;
      return;
    }
    // A cake with no string: the strings of the cake before it, or one string where the last one was.
    const c = run.strings.findIndex((l) => !l.length);
    const before = run.strings[c - 1];
    if (before?.length) {
      run.strings[c] = before.map((s) => [...s]);
      table.sound('notch');
      drawStrings();
    } else lay(c, ...(run.last ?? round.start));
  }
  function stringPart(round, was = null) {
    const asks = LINES.ask;
    const key = round.cakes > 1 ? asks[`3${round.people}`] : round.kind === 'eight' ? asks.eight : round.guests ? asks.guests : round.other ? asks.other : asks[round.people];
    begin({
      key: 'strings', act: 'string', ask: was ? null : [key], told: [LINES.help[round.parts] ?? LINES.help[8]],
      icon: () => (buttonLays() ? 'rope' : 'hand-pick'),
      spots: () => {
        const first = run.strings.findIndex((l) => !l.length);
        const c0 = first < 0 ? 0 : first;
        return [{ id: `cake${c0}`, u: run.set.at[c0][0], v: run.set.at[c0][1], up: TOP, r: 0.1, look: buttonLays() ? 'tet:lat-pile' : pieceOf(piecesOf([[12, 60], [36, 84]])[0], [0, 0], 0.35).look },
          ...run.strings.flatMap((_, c) => pegsOf(round.step).map((p) => ({ id: `c${c}p${p}`, u: peg(c, p)[0], v: peg(c, p)[1], up: TOP, r: 1.1, pull: true })))];
      },
      show() {
        const h = helpString();
        return h?.next ? `c${h.c}p${h.next[0]}` : `cake${0}`;
      },
      pick(id) {
        if (!id.startsWith('c') || id.startsWith('cake')) return true;
        touchPeg(...partsOf(id));
        table.step().idle = 0;
        return true;
      },
      press: () => pressStrings(round),
    });
    if (was) {
      table.step().fails = was - 1;
      table.miss(0);
    }
  }
  // The pull: the cake is cut along each string, one after another.
  function pull(round) {
    const part = table.step();
    run.fails = part.fails;
    run.was = part;
    run.held = null;
    drawStrings();
    run.last = run.strings[0].at(-1);
    const cut = run.strings;
    const all = cut.flatMap((list, c) => piecesOf(list).map((poly) => ({ c, poly })));
    run.pieces = all.map(({ c, poly }) => ({ c, poly, area: areaOf(poly), ...pieceOf(poly, run.set.at[c], run.set.unit) }));
    // The word of the skill comes from this cut; the part is still open.
    run.cut = judge(round);
    table.skill(round.skill, run.cut.fair, round.level);
    wait();
    const n = Math.max(...cut.map((l) => l.length));
    for (let i = 0; i < n; i++) later(0.15 + i * 0.3, () => { table.sound('snap'); for (let c = 0; c < cut.length; c++) if (table.has(`s${c}-${i}`)) fly(`s${c}-${i}`, table.thing(`s${c}-${i}`).u, table.thing(`s${c}-${i}`).v, { t: 0.18, up: 0.1, arc: 0, then: () => drop(`s${c}-${i}`) }); });
    later(0.3 + n * 0.3, () => {
      dropAll('cake');
      for (const [i, p] of run.pieces.entries()) {
        const [cu, cv] = run.set.at[p.c];
        put(`piece${i}`, p.look, ...p.at, { up: 0.06 });
        fly(`piece${i}`, p.at[0] + (p.at[0] - cu) * 0.12, p.at[1] + (p.at[1] - cv) * 0.12, { t: 0.25, up: 0.06, arc: 0 });
      }
    });
    later(0.8 + n * 0.3, () => (round.kind === 'share' ? deal(round) : eightCut(round)));
  }
  // Is this cut fair? For the shares: the bowls have the same. For the eight: eight pieces that are the same.
  function judge(round) {
    if (round.kind === 'share') {
      const s = shareOut(run.pieces.map((p) => p.poly), round.people);
      return { ...s, again: s.fair && Boolean(round.other) && shapeOf(run.pieces[0].poly) === run.shape };
    }
    const n = run.pieces.length;
    return { n, fair: n === round.parts && run.pieces.every((p) => Math.abs(p.area - run.pieces[0].area) < 0.5) };
  }

  // ---------------------------------------------------------------- The pieces go to the bowls
  function toBowl(i, who, k, then = null) {
    const p = run.pieces[i];
    const [u, v] = run.seats[who].bowl;
    const id = `piece${i}`;
    fly(id, u + ((k % 2) - 0.5) * 0.3 * (k > 0 ? 1 : 0), v, { t: 0.4, up: 0.55 + Math.floor(k) * 0.35, arc: 3, then: () => {
      if (!run) return;
      change(id, bowlKey(p.points, BOWL));
      table.sound('plank-down');
      then?.();
    } });
  }
  function deal(round) {
    const { shares, left, fair } = run.cut;
    const most = Math.max(...shares.map((s) => s.length));
    const step = Math.min(0.28, 3 / run.pieces.length);
    let n = 0;
    for (let k = 0; k < most; k++) for (const [w, s] of shares.entries()) if (s[k] !== undefined) {
      later(n * step, () => toBowl(s[k], run.eaters[w], k));
      n += 1;
    }
    later(n * step + 0.8, () => {
      if (fair && run.cut.again) { say(LINES.same); later(2.4, () => cakePart(round, null)); } else if (fair) good(round);
      else notFair(round, shares, left);
    });
  }
  const look = (i, to) => table.seat(run.people[i], ...run.seats[i].at, { to });
  function notFair(round, shares, left) {
    const { sums } = run.cut;
    const empty = shares.findIndex((s) => !s.length);
    table.sound('sigh');
    if (empty >= 0) {
      // A bowl stays empty: the person holds it out.
      const i = run.eaters[empty];
      const [u, v] = run.seats[i].bowl;
      const id = `bowl${i}`;
      fly(id, u * 0.86, v + (v > 5 ? -1 : 0.9), { t: 0.4, up: 0.9, arc: 0.4 });
      say(LINES.empty, {}, run.people[i] === 'hero' ? PERSON : run.people[i]);
    } else if (left.length) {
      // A piece is left, and Nghé looks at it.
      const p = run.pieces[left[0]];
      table.seat(NGHE, ...LEFT, { sit: false, to: p.at });
      say(LINES.left);
    } else {
      // A big and a small piece: who has the small one looks at it, and then at the big one.
      const small = run.eaters[sums.indexOf(Math.min(...sums))];
      const big = run.eaters[sums.indexOf(Math.max(...sums))];
      look(small, run.seats[small].bowl);
      later(0.9, () => { if (run) look(small, run.seats[big].bowl); });
      later(0.5, () => say(LINES.uneven));
    }
    later(3, () => {
      for (const i of run.eaters) look(i, faceOf(i));
      if (left.length) table.rise(NGHE);
      cakePart(round, run.fails + 1);
    });
  }
  function good(round) {
    run.shape = shapeOf(run.pieces[0].poly);
    table.sound('win');
    ctx.cheer(PERSON, table.at(...run.set.at[0], 2), false);
    const params = round.cakes > 1 ? { p: { key: UPPER[`3${round.people}`] } } : {};
    say(round.cakes > 1 ? LINES.each : round.other ? LINES.both : LINES.good, params);
    later(2.6, () => thank());
    later(5, next);
  }
  // One of the persons says thank you with a line of Tết, another one each time.
  function thank(id = null) {
    const can = run.names.filter((p) => LINES.thanks[p] && !run.thanked.has(p));
    const who = id ?? can[can.length > 1 ? 1 : 0] ?? PERSON;
    run.thanked.add(who);
    say(LINES.thanks[who], {}, run.people[run.names.indexOf(who)]);
  }

  // ---------------------------------------------------------------- Eight pieces, and so many for each
  function eightCut(round) {
    if (run.cut.fair) {
      table.sound('win');
      ctx.cheer(PERSON, table.at(...run.set.at[0], 2), false);
      say(LINES.eight);
      // The pieces in their order around the cake.
      const turn = ({ poly }) => { const [x, z] = middleOf(poly).map((k, j) => k + poly.reduce((a, q) => a + q[j], 0) / poly.length); return Math.atan2(z, x); };
      run.order = run.pieces.map((p, i) => ({ i, a: turn(p) })).sort((x, y) => x.a - y.a).map((x) => x.i);
      later(2.4, () => (round.gives ? givePart(round, 0) : layPart(round, 0)));
      return;
    }
    table.sound('sigh');
    say(run.cut.n < round.parts ? LINES.fewer : run.cut.n > round.parts ? LINES.more : LINES.uneven);
    later(2.8, () => cakePart(round, run.fails + 1));
  }
  const rest = () => run.order.filter((i) => !run.given.includes(i));
  const pieceSpot = (i) => ({ id: `piece${i}`, u: table.thing(`piece${i}`).u, v: table.thing(`piece${i}`).v, up: TOP, r: 1.6, look: run.pieces[i].look });
  // The part of both: a press (or a touch on a piece) moves one piece, and a touch on the bowl (or on the piece of bà)
  // says "that is all". o: { key, need, goal (the spot of "that is all"), move(i, k), done(), ask, told, short, over }.
  function countPart(round, o) {
    const now = [];
    let hold = false;
    const back = () => {
      for (const i of now.splice(0)) {
        run.given = run.given.filter((x) => x !== i);
        const p = run.pieces[i];
        const [cu, cv] = run.set.at[0];
        change(`piece${i}`, p.look);
        fly(`piece${i}`, p.at[0] + (p.at[0] - cu) * 0.12, p.at[1] + (p.at[1] - cv) * 0.12, { t: 0.4, up: 0.06, arc: 2 });
      }
    };
    const end = () => {
      const ok = now.length === o.need;
      if (!now.length) return;
      table.skill(round.skill, ok, o.level);
      if (ok) { o.done(now); return; }
      table.sound('sigh');
      say(now.length < o.need ? o.short : o.over, {}, o.who);
      if (now.length > o.need) back();
      // The person speaks first; the hands wait for a moment.
      hold = true;
      later(1.7, () => { hold = false; table.miss(0); });
    };
    const move = (i) => {
      run.given.push(i);
      now.push(i);
      table.step().idle = 0;
      table.sound('pickup');
      o.move(i, now.length - 1);
      if (now.length >= o.need + TOO_MANY || !rest().length) later(0.7, () => { if (now.length > o.need) end(); });
    };
    begin({
      key: o.key, act: 'give', icon: 'hand-move', ask: o.ask, told: o.told,
      spots: () => [...rest().map(pieceSpot), o.goal()],
      show: () => (now.length === o.need || !rest().length ? o.goal().id : pieceSpot(rest()[0]).id),
      pick(id) {
        if (id === o.goal().id) { if (!hold) end(); return true; }
        return false;
      },
      press(id) {
        if (hold || now.length >= o.need + TOO_MANY) return;
        if (id === o.goal().id) end();
        else move(Number(id.slice(5)));
      },
    });
    run.now = () => now.length;
    run.need = o.need;
  }
  const fraction = (n, of = 8) => ({ key: `tet.frac.${n}.${of}` });
  function givePart(round, k) {
    const need = round.gives[k];
    const who = [PERSON, 'npc:fisher'][k];
    const seat = run.names.indexOf(who);
    put(`bowl${seat}`, 'tet:bowl', ...run.seats[seat].bowl);
    run.given ??= [];
    countPart(round, {
      key: 'give', need, who: run.people[seat], level: 1 + k, ask: [LINES.give[who], { p: fraction(need) }, run.people[seat]], told: [LINES.help.give, { p: fraction(need) }], short: LINES.short, over: LINES.over,
      goal: () => ({ id: `bowl${seat}`, u: run.seats[seat].bowl[0], v: run.seats[seat].bowl[1], r: 2, look: 'tet:bowl' }),
      move: (i, n) => toBowl(i, seat, n),
      done() {
        wait();
        table.sound('win');
        say(LINES.part, { p: { key: `tet.frac.up.${need}` } });
        later(2.2, () => thank(who));
        later(4.6, () => (k + 1 < round.gives.length ? givePart(round, k + 1) : next()));
      },
    });
  }
  // The piece of bà lies on the leaf, and the child lays pieces of eight over it.
  function layPart(round, k) {
    const need = round.lays[k];
    // The pieces come back to the cake for the second one.
    for (const i of run.given ?? []) {
      const p = run.pieces[i];
      const [cu, cv] = run.set.at[0];
      fly(`piece${i}`, p.at[0] + (p.at[0] - cu) * 0.12, p.at[1] + (p.at[1] - cv) * 0.12, { t: 0.4, up: 0.06, arc: 2 });
    }
    run.given = [];
    dropAll('lay');
    // The piece of bà is one piece: it has no cut inside.
    const block = blockOf(run.pieces.map((p) => p.poly), need) ?? { set: run.order.slice(0, need), poly: hullOf(run.order.slice(0, need).flatMap((i) => run.pieces[i].poly)) };
    const whole = pieceOf(block.poly, [0, 0], run.set.unit);
    const spot = (poly) => { const [u, v] = onMat([0, 0], run.set.unit, middleOf(poly)); return [LAY[0] + u - whole.at[0], LAY[1] + v - whole.at[1]]; };
    put('lay0', whole.look, ...LAY, { up: 0.06 });
    const goal = () => ({ id: 'lay0', u: LAY[0], v: LAY[1], up: 1, r: 2.6, look: whole.look });
    countPart(round, {
      key: 'lay', need, who: PERSON, level: 1 + k, ask: [LINES.lay, { p: fraction(need / 2, 4) }], told: [LINES.help.lay], short: LINES.layShort, over: LINES.layOver, goal,
      // The pieces that are too many lie beside it.
      move(i, n) {
        const [u, v] = n < need ? spot(run.pieces[block.set[n]].poly) : [LAY[0] + 5.6, LAY[1] - (n - need) * 1.2];
        fly(`piece${i}`, u, v, { t: 0.45, up: n < need ? TOP : 0.06, arc: 3, then: () => { if (n < need && run) change(`piece${i}`, run.pieces[block.set[n]].look); table.sound('plank-down'); } });
      },
      done() {
        wait();
        table.sound('win');
        say(LINES.layGood, { p: { key: `tet.frac.up.${need}` }, q: fraction(need / 2, 4) });
        later(3.4, () => { if (k + 1 >= round.lays.length) thank(); });
        later(k + 1 < round.lays.length ? 3.6 : 5.8, () => (k + 1 < round.lays.length ? layPart(round, k + 1) : next()));
      },
    });
  }

  // ---------------------------------------------------------------- The rounds
  function cakePart(round, fails) {
    newCakes(round);
    stringPart(round, fails);
  }
  function next() {
    run.i += 1;
    if (run.i >= run.rounds.length) {
      ctx.cheer(PERSON, table.at(...run.set.at[0], 2), true);
      ctx.keep(ID, { sets: run.sets });
      wait();
      ctx.done(ID);
      return;
    }
    startRound();
  }
  function startRound() {
    const round = run.round = run.rounds[run.i];
    run.last = null;
    run.given = null;
    run.fails = 0;
    sitDown(round);
    cakePart(round, null);
  }
  function openPart() {
    const own = run.own[0];
    put('leaf', tetKey('goi', own?.n ?? 4, 4, own?.crook ?? 0), ...run.set.at[0]);
    begin({
      key: 'open', act: 'open', icon: 'leaf', ask: [LINES.open], show: () => 'leaf',
      spots: () => [{ id: 'leaf', u: run.set.at[0][0], v: run.set.at[0][1], r: 4 }],
      press() {
        table.sound('rustle');
        drop('leaf');
        startRound();
      },
    });
  }

  return {
    person: () => PERSON,
    active: () => table.on(),
    sits: () => table.sits(),
    // o: { grade }
    open({ grade = 1 } = {}) {
      if (table.on()) return table.sit();
      const sets = (ctx.kept(ID)?.sets ?? 0) + 1;
      const rounds = roundsOf(grade, ctx.rng(`${ID}:${sets}`));
      run = { grade: gradeOf(grade), sets, rounds, i: 0, round: rounds[0], set: ONE, strings: [[]], held: null, pieces: [], own: ctx.kept('goi-banh')?.cakes ?? [], thanked: new Set(), shape: null, last: null, given: null, names: [], people: [], seats: SEATS, eaters: [], fails: 0 };
      if (rounds[0].kind === 'eight') run.set = HIGH;
      table.open();
      sitDown(rounds[0]);
      openPart();
      return true;
    },
    act: (add, reach) => table.act(add, reach),
    targets: () => table.targets(),
    marks: () => table.marks(),
    sounds: () => (run ? { tet: true } : null),
    lights: () => table.lights(),
    // o.to: the peg where the finger went up after a pull from the first one.
    touch(id, { to } = {}) {
      if (!to || !table.sits() || table.step()?.key !== 'strings') return table.touch(id);
      run.held = null;
      drop('loose');
      const [[c, a], [d, b]] = [partsOf(id), partsOf(to)];
      const end = run.strings[c].some((s) => s.includes(a));
      if (c !== d || (!end && !cuts(a, b))) { drawStrings(); return true; }
      // A pull that starts at the end of a string moves this end.
      touchPeg(c, a);
      touchPeg(c, b);
      return true;
    },
    // The finger pulls a string from a peg: it lies loose up to the finger.
    drag(from, to) {
      if (!run || table.step()?.key !== 'strings' || !/^c\d+p/.test(from)) return false;
      if (!to) { drop('loose'); return true; }
      // The finger is on the ground point; at the height of the string the same point of the screen is nearer.
      const [u, v] = table.place(to);
      const s = stringOf(peg(...partsOf(from)), [u, v + 2 * TOP]);
      put('loose', s.look, s.u, s.v, { up: TOP + 0.15, turn: s.turn });
      return true;
    },
    help: () => table.wave(),
    tick: (dt) => table.tick(dt),
    view: () => table.view(),
    covers: (p) => table.covers(p),
    seatLeft: () => table.seatLeft(),
    end(why) {
      if (why === 'away') { table.stand(); return; }
      table.close();
      run = null;
    },
    state: () => (run ? { part: table.step()?.key ?? null, round: run.i, task: run.round, strings: run.strings.map((l) => l.map((s) => [...s])), ways: waysOf(run.round.parts, run.round.other ? run.shape : null), pieces: run.pieces.map((p) => p.area), cut: run.cut ?? null, count: run.now?.() ?? 0, need: run.need ?? 0, goal: table.step()?.spots?.().at(-1)?.id ?? null, helped: Boolean(table.step()?.helped), sits: table.sits(), chosen: table.chosen() } : null),
  };
}
