// Cắt bánh: the cut of the cake with strings and not with a knife (#221). A touch at a side of
// the cake lays the string that starts there and goes straight over, a touch at a corner the one to the corner across, and
// a touch on the end of a string takes it up again (#236). The pull cuts the cake along each string. A string that is not in the middle gives a big and a
// small piece, and everybody sees it. After a fair cut each person eats (#229). The next cake is there at once.
import { createTable } from '../table.js';
import { pieceKey } from '../../world/tetthings.js';
import { PERSON, NGHE, CENTRE, PEOPLE, SEATS, MANY, EIGHT, ONE, TWO, THREE, HIGH, LAY, LEFT, NGHE_AT, BOWL, VIEW, viewOf, FACE, LINES } from './data.js';
import { gradeOf, pegsOf, piecesOf, areaOf, middleOf, pointOf, shapeOf, shareOut, waysOf, roundsOf, tetRounds, blockOf, hullOf, HALVES, CORNERS, SIDE, sameLine, touchAt, pullLine, pulledOff, farFrom } from './rules.js';
import { TOP, LIE, MAT, BOARD, WRAPPED, pegAt, pieceOf, bowlKey, leafKey, barOf, stringOf, onMat, onCake } from './view.js';

const ID = 'cat-banh';
const TOO_MANY = 3; // so many pieces more than the person asked for: the person stops the child
const EACH = { 24: 'tet.frac.1.2', 26: 'tet.frac.1.3', 28: 'tet.frac.1.4', 23: 'tet.frac.2.3', 34: 'tet.frac.3.4', 38: 'tet.frac.3.8' };

export function createCat(ctx) {
  let run = null;
  const table = createTable(ctx, { id: ID, person: PERSON, get child() { return (run?.company?.seats ?? SEATS)[0].at; }, get host() { return (run?.company?.seats ?? SEATS)[1].at; }, look: FACE, centre: CENTRE, view: () => run?.company?.view ?? viewOf(run?.set === HIGH ? VIEW.high : (run?.round.cakes ?? 1) > 1 ? VIEW.many : VIEW.one),
    light: () => (run ? [[run.set.at[0][0], run.round.cakes > 1 ? -1.5 : run.set.at[0][1] - 2.5, 9.2, 0.98, 0.6], ...run.people.map((p, i) => [run.seats[i].at[0], run.seats[i].at[1] - 2.5, 3.6, 0.85, 0.45]), [0, 8.5, 6, 0.8, 0.6]] : []) });
  const { put, change, drop, dropAll, fly, say, begin, wait, later, after } = table;

  // ---------------------------------------------------------------- The people and the cakes
  // A person looks at the cake, but the child always sees the face.
  const faceOf = (i) => run.company?.look ?? (run.seats[i].at[1] > 4 ? [0, 9.4] : FACE);
  const nghe = () => table.seat(NGHE, ...(run.company?.nghe ?? NGHE_AT), { sit: false, to: run.set.at[0] });
  // The persons sit down, for so many bowls.
  function sitDown(round) {
    // In the yard of the king the first cake is for him and for the child, and the person of the place looks on (#234).
    const two = round.kind === 'share' && round.people === 2 && !round.guests ? run.host?.two : null;
    const many = round.guests || round.kind === 'eight' ? 4 : two ? 3 : Math.max(2, round.people);
    // In the morning of Tết the people who eat are the guests who sit there already (#229).
    const { company } = run;
    run.names = (company?.seats.map((s) => s.id) ?? run.host?.people ?? PEOPLE).slice(0, many);
    run.people = run.names.map((id, i) => company?.seats[i].who ?? (id === 'hero' ? id : table.guest(id, id.slice(4))));
    run.seats = company?.seats ?? (round.kind === 'eight' ? EIGHT : round.people > 4 ? MANY : SEATS);
    // The persons who get a piece: guests come after the child and bà.
    run.eaters = round.guests ? [2, 3] : two ? two.map((id) => run.names.indexOf(id)) : Array.from({ length: round.people }, (_, i) => i);
    // The guest of honour gets the first piece.
    run.first = run.host?.first ? run.names.indexOf(run.host.first) : -1;
    if (run.eaters.includes(run.first)) run.eaters = [run.first, ...run.eaters.filter((i) => i !== run.first)];
    for (const [i, id] of run.people.entries()) table.seat(id, ...run.seats[i].at, { to: faceOf(i) });
  }
  const bowls = () => { for (const i of run.eaters) put(`bowl${i}`, 'tet:bowl', ...run.seats[i].bowl); };
  // The mat under the cakes of this round.
  const spread = () => !run.company && put('mat', MAT(run.set), 0, run.set.mat[0]);
  // A new cake (or three) with no string.
  function newCakes(round) {
    for (const start of ['board', 'cake', 's', 'piece', 'in', 'bowl', 'nut', 'phan', 'bar']) dropAll(start);
    run.set = round.cakes === 3 ? THREE : round.cakes === 2 ? TWO : round.kind === 'eight' ? HIGH : ONE;
    run.strings = Array.from({ length: round.cakes }, () => []);
    run.pale = null;
    run.lead = null;
    run.own = new Set();
    run.pieces = [];
    run.dealt = null;
    run.even = null;
    spread();
    for (let c = 0; c < round.cakes; c++) {
      put(`board${c}`, BOARD(run.set, round.step), ...run.set.at[c], { up: 0.02 });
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
      put(`s${c}-${i}`, s.look, s.u, s.v, { up: LIE + i * 0.01, turn: s.turn });
    }
    drop('pale');
    if (run.pale) {
      const s = stringOf(...run.pale.line.map((p) => peg(run.pale.c, p)), true);
      put('pale', s.look, s.u, s.v, { up: LIE + 0.05, turn: s.turn });
    }
  }

  // ---------------------------------------------------------------- The strings
  // The pale string of the help: { c (its cake), line }.
  const cakesOf = () => run.strings.map((_, c) => c);
  // The cake where the child works now (#237: bà followed the first cake that the finger touched, the child repaired another
  // one, and two cakes were cut "with the OLD bad string"). The other cakes get the strings of this one. Only a cake
  // that the child did with right strings stays as it is: halves beside fourths show that other pieces can be equal (#231). An
  // old string beside the middle never stays.
  const right = (s) => [...HALVES, ...CORNERS, ...waysOf(run.round.parts)].some((w) => sameLine(s, w));
  const followers = () => (run.lead === null ? [] : cakesOf().filter((c) => c !== run.lead && !(run.own.has(c) && run.strings[c].length && run.strings[c].every(right))));
  const asLead = (c) => { run.strings[c] = run.strings[run.lead].map((s) => [...s]); run.own.delete(c); }; // from now on it is a cake of bà
  const allSame = () => followers().forEach(asLead);
  // The next string of the help: a cake that has another string gets a clean top first.
  function helpString() {
    const ways = waysOf(run.round.parts, run.round.other ? run.shape : null);
    const c = run.lead ?? 0;
    const list = run.strings[c];
    const next = ways.find((w) => !list.some((s) => sameLine(s, w)));
    const bad = list.filter((s) => !ways.some((w) => sameLine(s, w)));
    return next || bad.length ? { c, next, bad } : null;
  }
  // The help shows its string as the pale one.
  function paleHelp() {
    if (!table.step()?.helped || run.pale) return;
    const h = helpString();
    if (!h) return;
    if (h.bad.length) {
      run.strings[h.c] = run.strings[h.c].filter((s) => !h.bad.includes(s));
      allSame();
    }
    if (h.next) run.pale = { c: h.c, line: h.next };
    drawStrings();
  }
  function changed(c) {
    run.lead = c;
    run.own.add(c);
    drawStrings();
    follow();
  }
  // Bà does the other cakes in the same way as the child, in view (three cakes, #227).
  const FOLLOW = 0.7; // seconds after the hand of the child
  function follow(wait = FOLLOW) {
    const as = run.lead;
    if (as === null || !followers().length) return;
    const turn = run.follow = (run.follow ?? 0) + 1;
    const step = table.step();
    for (const [k, c] of followers().entries()) later(wait * (k + 1), () => {
      if (!run || run.follow !== turn || table.step() !== step) return;
      if (run.strings[c].length === run.strings[as].length && run.strings[c].every((s, i) => sameLine(s, run.strings[as][i]))) return;
      asLead(c);
      table.point(...run.set.at[c], table.person(), 0.8);
      table.sound('notch');
      drawStrings();
    });
  }
  function lay(c, line) {
    if (!run.strings[c].some((s) => sameLine(s, line))) run.strings[c].push([...line]);
    run.pale = null;
    table.sound('notch');
    table.step().idle = 0;
    changed(c);
  }
  // The cake whose top has the place q of the mat, or is nearest to it. The circle of the next cake reaches over a corner
  // (#226: each pull from the corner of the first of three cakes laid the string on the third one, without end).
  const topAt = (at) => cakesOf().map((c) => ({ c, far: Math.max(...onCake(run.set.at[c], run.set.unit, at).map(Math.abs)) }))
    .sort((x, y) => x.far - y.far)[0].c;
  // The touch on the cake does one thing, and nothing turns (#236, touchAt in rules.js). Where the help shows a string, a
  // touch on it or in the middle lays it (#226).
  const SAME = 4.5; // units: so near is the same place
  function touchCake(c, at) {
    const { pale } = run;
    table.step().idle = 0;
    allSame(); // bà is as far as the child before the next act
    const does = touchAt(at, run.round.step, run.strings[c]);
    if (pale && pale.c === c && (!does || farFrom(at, pale.line) <= SAME)) { lay(c, pale.line); return; }
    if (does?.up !== undefined) { table.sound('pickup'); takeUp(c, does.up); return; }
    if (does) { lay(c, does.line); return; }
    // The middle: the cake hops with its strings. Some of these touches bring the help, as the presses with no choice do.
    table.nothing([`cake${c}`, ...run.strings[c].map((_, i) => `s${c}-${i}`)]);
  }
  function takeUp(c, i) {
    if (i >= 0) run.strings[c].splice(i, 1);
    run.pale = null;
    changed(c);
  }
  // What the button does now: 'lay' the pale string, 'cut', or nothing: the child did not say where to cut.
  const buttonDoes = () => (run.pale ? 'lay' : run.strings.some((l) => l.length) ? 'cut' : null);
  function pressStrings(round) {
    paleHelp();
    const what = buttonDoes();
    if (what === 'lay') { lay(run.pale.c, run.pale.line); return; }
    if (what === 'cut') pull(round);
  }
  // What a pull between two places of the mat means: the cake under its middle, the string there that it takes away (off,
  // or -1), the string whose end it moves (end), and where the string will lie (line, or null).
  function stringFor(round, from, to) {
    const on = (c, q) => onCake(run.set.at[c], run.set.unit, q);
    const endAt = (c) => { const a = on(c, from); return run.strings[c].map((s, i) => ({ s, i, d: s.map((p) => Math.hypot(...pointOf(p).map((k, j) => k - a[j]))) })).filter((x) => Math.min(...x.d) < 3).sort((x, y) => Math.min(...x.d) - Math.min(...y.d))[0] ?? null; };
    // The cake whose string the finger has by its end, or the cake under the middle of the pull.
    const c = cakesOf().find((k) => endAt(k)) ?? topAt([0, 1].map((i) => (from[i] + to[i]) / 2));
    const [a, b] = [on(c, from), on(c, to)];
    const end = endAt(c);
    const off = pulledOff(a, b, round.step, run.strings[c], end?.i ?? -1);
    const far = Math.hypot(a[0] - b[0], a[1] - b[1]) >= SAME;
    return { c, off, end, line: far ? pullLine(a, b, round.step, end ? end.s[end.d[0] < end.d[1] ? 1 : 0] : null, run.set.fair) : null };
  }
  const clearPull = () => { run.from = null; run.shadow = null; drop('loose', 'shadow'); };
  function stringPart(round, was = null) {
    const asks = LINES.ask;
    const key = round.cakes > 1 ? asks[`${round.cakes}${round.people}`] : round.kind === 'eight' ? asks.eight : round.guests ? asks.guests : round.other ? asks.other : asks[round.people];
    const cakeSpot = (c) => ({ id: `cake${c}`, u: run.set.at[c][0], v: run.set.at[c][1], up: TOP, r: SIDE * run.set.unit * 0.72, fixed: true, look: buttonDoes() === 'cut' ? pieceOf(piecesOf([[12, 60], [36, 84]])[0], [0, 0], 0.35).look : 'tet:lat-pile' });
    begin({
      // The first help counts the bowls of this cut; for the eight parts it shows the middle of the cake (#237).
      how: () => (round.kind === 'eight'
        ? { at: [[...run.set.at[0], TOP]], line: [LINES.how.eight] }
        : { at: run.eaters.map((i) => [...run.seats[i].bowl, 0.6]), count: true, line: [LINES.how.eat, { n: { key: `num.${run.eaters.length}` } }] }),
      key: 'strings', act: 'string', ask: was ? null : [key], question: [LINES.touch], now: () => (buttonDoes() ? `cake${run.pale?.c ?? 0}` : null), told: [LINES.help[round.parts] ?? LINES.help[8]],
      icon: () => (buttonDoes() === 'cut' ? 'hand-pick' : 'rope'),
      spots: () => {
        // The circle of the help is in the middle of the cake, as the words say (#232: "chính giữa bánh. Chỗ này này", and
        // the circle was at the notch of the string).
        const way = run.pale ? [{ id: 'way', thing: 'none', u: run.set.at[run.pale.c][0], v: run.set.at[run.pale.c][1], up: TOP, r: 0.8, fixed: true, look: 'tet:lat-pile' }] : [];
        // The circle comes before the cake under it, so that a finger on it takes it.
        return [...way, ...cakesOf().map(cakeSpot)];
      },
      show: () => { paleHelp(); return run.pale ? 'way' : 'cake0'; },
      pick(id, again, at) {
        if (id === 'way') { lay(run.pale.c, run.pale.line); return true; }
        // The help is there and each string is right: the circle says "cut", and the touch cuts.
        if (table.step().helped && !run.pale && !helpString()) { pull(round); return true; }
        const c = at ? topAt(at) : Number(id.slice(4));
        touchCake(c, at ? onCake(run.set.at[c], run.set.unit, at) : [0, 0]);
        return true;
      },
      press: () => pressStrings(round),
      // A finger pulls a string over the cake: it lies there at once. A pull from the end of a string moves this end, and a
      // pull off the cake takes it away.
      pull(id, from, to) {
        clearPull();
        if (!id.startsWith('cake')) return false;
        allSame();
        const { c, off, end, line } = stringFor(round, from, to);
        if (off >= 0) { table.sound('pickup'); table.step().idle = 0; takeUp(c, off); return true; }
        if (!line) { drawStrings(); return true; }
        if (end) run.strings[c].splice(end.i, 1);
        lay(c, line);
        return true;
      },
      // The string hangs at the finger, and a pale one shows where it will lie, until the finger is up (#231).
      drag(id, at) {
        if (!at || !id.startsWith('cake')) { clearPull(); return Boolean(at); }
        run.from ??= at;
        const [p, q] = [run.from, at];
        if (Math.hypot(q[0] - p[0], q[1] - p[1]) < 0.3) return true;
        const s = stringOf(p, q);
        put('loose', s.look, s.u, s.v, { up: LIE + 0.08, turn: s.turn });
        const { c, off, line } = stringFor(round, run.from, at);
        run.shadow = line && off < 0 ? { c, line } : null;
        if (run.shadow) { const w = stringOf(...line.map((k) => peg(c, k)), true); put('shadow', w.look, w.u, w.v, { up: LIE + 0.06, turn: w.turn }); } else drop('shadow');
        return true;
      },
      next: handNext,
    });
    if (was) {
      table.step().fails = was - 1;
      table.miss(0);
    }
    if (round.cakes > 1 && !was && !run.told) {
      run.told = true;
      after(4.4, () => { if (table.step()?.key === 'strings') say(LINES.follow[round.cakes]); });
    }
  }
  // The hand of a child who knows the right strings, for the robots: a touch at the side or the corner where the string
  // starts.
  function handNext() {
    const h = helpString();
    if (!h) return { press: true };
    const { c, bad } = h;
    const next = bad[0] ?? h.next;
    if (run.pale && !bad.length && run.pale.c === c && sameLine(run.pale.line, next)) return { press: true };
    const [a, b] = next.map(pointOf);
    const mix = (k) => [0, 1].map((i) => a[i] + (b[i] - a[i]) * k);
    const ground = (q) => onMat(run.set.at[c], run.set.unit, q);
    return { id: `cake${c}`, at: ground(mix(bad.length ? 0.01 : 0.1)), drop: bad.length ? null : ground(b), from: ground(a) };
  }
  // The pull: the cake is cut along each string, one after another.
  function pull(round) {
    const part = table.step();
    run.fails = part.fails;
    run.was = part;
    // Bà is ready with her cakes too.
    allSame();
    drawStrings();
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
    later(0.8 + n * 0.3, () => (uneven() ? compare(round) : round.kind === 'share' ? deal(round) : eightCut(round)));
  }
  const byArea = () => run.pieces.map((p, i) => ({ i, a: p.area })).sort((x, y) => x.a - y.a);
  const uneven = () => !run.cut.fair && byArea().at(-1).a - byArea()[0].a > 1;
  // The parts are not the same, and one sees it: the small piece lies on the large one for a moment (#227).
  function compare(round) {
    const [small, large] = [byArea()[0].i, byArea().at(-1).i];
    const at = table.thing(`piece${large}`);
    table.sound('sigh');
    fly(`piece${small}`, at.u, at.v, { t: 0.5, up: TOP + 0.06, arc: 3 });
    later(0.5, () => { table.sound('plank-down'); table.tell(LINES.bigger, `piece${large}`); });
    after(3.4, () => cakePart(round, run.fails + 1));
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
    if (run.cut.fair && !run.cut.again && run.eaters[0] === run.first) firstPiece(round);
    else dealAll(round);
  }
  // The child gives the king his piece: a touch on a piece (they are all the same) or a pull of it to him (#234: "Poor
  // king", he got none). All the pieces of this share go to him.
  function firstPiece(round) {
    const { shares } = run.cut;
    const { first } = run;
    const who = run.people[first];
    const line = [run.host.offer, {}, table.person()];
    const has = (i) => shares.findIndex((s) => s.includes(i));
    const pieces = shares.flat().sort((a, b) => a - b);
    table.hands(who);
    begin({
      key: 'first', act: 'give', icon: 'hand-give', one: true, ask: line, told: line, show: () => `piece${shares[0][0]}`,
      spots: () => pieces.map(pieceSpot),
      goal: () => ({ id: 'to', who, u: run.seats[first].at[0], v: run.seats[first].at[1], up: 2, r: 3.4 }),
      press(id) {
        const i = Number(id.slice(5));
        const w = has(i);
        [shares[0], shares[w]] = [shares[w], shares[0]];
        shares[0].sort((a, b) => (b === i) - (a === i));
        wait();
        table.hands(who, false);
        table.sound('pickup');
        dealAll(round);
      },
    });
  }
  function dealAll(round) {
    const { shares, left, fair } = run.cut;
    run.dealt = run.people.map((_, i) => shares[run.eaters.indexOf(i)] ?? []);
    const most = Math.max(...shares.map((s) => s.length));
    const step = Math.min(0.28, 3 / run.pieces.length);
    let n = 0;
    for (let k = 0; k < most; k++) for (const [w, s] of shares.entries()) if (s[k] !== undefined) {
      later(n * step, () => toBowl(s[k], run.eaters[w], k));
      n += 1;
    }
    later(n * step + 0.8, () => {
      if (fair && run.cut.again) { say(LINES.same); after(2.4, () => cakePart(round, null)); } else if (fair) even(shares, () => good(round));
      else notFair(round, shares, left);
    });
  }
  // Two bowls with other pieces and as much cake (#231: "Some pieces were big and some tiny. It is not really fair"): the
  // two that look most different lay their pieces together on two leaves, and both make the same block.
  const BARS = Object.freeze({ at: [[0, -2.4], [0, 6]], wide: 1.9, each: 0.3 });
  function even(shares, then) {
    const forms = shares.map((s) => s.map((i) => shapeOf(run.pieces[i].poly)));
    const apart = (a, b) => { const left = [...b]; return a.filter((x) => { const i = left.indexOf(x); if (i >= 0) left.splice(i, 1); return i < 0; }).length + left.length; };
    const pairs = shares.flatMap((_, i) => shares.slice(i + 1).map((__, j) => ({ two: [i, i + 1 + j], d: apart(forms[i], forms[i + 1 + j]) }))).sort((a, b) => b.d - a.d);
    if (!pairs[0]?.d) return then();
    dropAll('board');
    const scale = run.set.unit ** 2 / BARS.wide;
    let time = 0.3;
    for (const [row, w] of pairs[0].two.entries()) {
      const [u0, v] = BARS.at[row];
      const long = shares[w].reduce((a, i) => a + run.pieces[i].area * scale, 0);
      put(`bar${row}`, leafKey(barOf(long, BARS.wide)), u0, v, { up: 0.02 });
      let from = u0 - long / 2;
      for (const i of shares[w]) {
        const len = run.pieces[i].area * scale;
        const u = from + len / 2;
        from += len;
        later(time, () => fly(`piece${i}`, u, v, { t: 0.5, up: 0.1, arc: 3, then: () => { change(`piece${i}`, pieceKey(barOf(len, BARS.wide))); table.sound('plank-down'); } }));
        time += BARS.each;
      }
      time += BARS.each;
    }
    run.even = pairs[0].two.map((w) => [...shares[w]]);
    later(time + 0.5, () => { table.sound('win'); say(LINES.even); });
    after(time + 3.6, () => {
      for (const w of pairs[0].two) for (const [k, i] of shares[w].entries()) toBowl(i, run.eaters[w], k);
      dropAll('bar');
      later(0.8, then);
    });
    return undefined;
  }
  const look = (i, to) => table.seat(run.people[i], ...run.seats[i].at, { to });
  function notFair(round, shares, left) {
    const empty = shares.findIndex((s) => !s.length);
    table.sound('sigh');
    if (empty >= 0) {
      // A bowl stays empty: the person holds it out.
      const i = run.eaters[empty];
      const [u, v] = run.seats[i].bowl;
      const id = `bowl${i}`;
      fly(id, u * 0.86, v + (v > 5 ? -1 : 0.9), { t: 0.4, up: 0.9, arc: 0.4 });
      table.tell(LINES.empty, id, {}, run.people[i] === 'hero' ? table.person() : run.people[i]);
    } else {
      // A piece is left, and Nghé looks at it.
      const p = run.pieces[left[0]];
      table.seat(NGHE, ...LEFT, { sit: false, to: p.at });
      say(LINES.left);
    }
    after(3, () => {
      for (const i of run.eaters) look(i, faceOf(i));
      if (left.length) nghe();
      cakePart(round, run.fails + 1);
    });
  }
  function good(round) {
    run.shape = shapeOf(run.pieces[0].poly);
    table.sound('win');
    ctx.cheer(table.person(), table.at(...run.set.at[0], 2), false);
    const params = round.cakes > 1 ? { p: { key: EACH[`${round.cakes}${round.people}`] } } : {};
    say(round.cakes > 1 ? LINES.each : round.other ? LINES.both : LINES.good, params);
    later(2.2, () => feast(() => { thank(); after(2.4, next); }));
  }
  // Everybody eats (#229). A person with no piece (the child cut for the guests, or for some of them) gets one that
  // is left, or a bite of the last cake.
  function feast(then) {
    const has = run.people.map(() => []);
    for (const [k, i] of (run.dealt ?? []).entries()) for (const p of i) has[k].push(p);
    const left = run.pieces.map((_, i) => i).filter((i) => table.has(`piece${i}`) && !has.flat().includes(i));
    let wait = 0;
    for (const [k, list] of has.entries()) {
      if (list.length) continue;
      if (!table.has(`bowl${k}`)) put(`bowl${k}`, 'tet:bowl', ...run.seats[k].bowl);
      const i = left.shift();
      if (i === undefined && run.host?.two) {
        // "Một phần của hai anh em mình": the part of the child goes into two, and one half goes to the friend (#234).
        const mine = run.names.indexOf('hero');
        const half = bowlKey(run.pieces[has[mine][0]].points, BOWL * 0.7);
        change(`piece${has[mine][0]}`, half);
        put(`in${k}`, half, ...run.seats[mine].bowl, { up: 0.55 });
        fly(`in${k}`, ...run.seats[k].bowl, { t: 0.6, up: 0.55, arc: 2 });
        wait = 0.8;
      } else if (i === undefined) {
        const [u, v] = run.seats[k].bowl;
        put(`in${k}`, bowlKey(run.pieces[0].points, BOWL / 2), u, v, { up: 0.55 });
      } else {
        list.push(i);
        toBowl(i, k, 0);
        wait = 0.7;
      }
    }
    later(wait, () => {
      for (const [k, list] of has.entries()) {
        const food = list.length ? list.map((i) => ({ id: `piece${i}`, bit: bowlKey(run.pieces[i].points, BOWL * 0.6) })) : [{ id: `in${k}`, bit: bowlKey(run.pieces[0].points, BOWL * 0.3) }];
        // The guest of honour eats first.
        const turn = has[run.first] ? (k === run.first ? 0 : 1.2) : 0;
        later(turn + (k % 4) * 0.12, () => run && table.eat(run.people[k], food, `bowl${k}`));
      }
      after(has[run.first] ? 4.1 : 2.9, then);
    });
  }
  // One of the persons says thank you with a line of Tết, another one each time.
  function thank(id = null) {
    const lines = run.host?.thanks ?? { ...LINES.thanks, ...run.company?.thanks };
    const can = run.names.filter((p) => lines[p] && !run.thanked.has(p));
    const who = id ?? can[can.length > 1 ? 1 : 0] ?? table.person();
    run.thanked.add(who);
    say(lines[who], {}, run.people[run.names.indexOf(who)]);
  }

  // ---------------------------------------------------------------- Eight pieces, and so many for each
  function eightCut(round) {
    if (run.cut.fair) {
      table.sound('win');
      ctx.cheer(table.person(), table.at(...run.set.at[0], 2), false);
      say(LINES.eight);
      // The pieces in their order around the cake.
      const turn = ({ poly }) => { const [x, z] = middleOf(poly).map((k, j) => k + poly.reduce((a, q) => a + q[j], 0) / poly.length); return Math.atan2(z, x); };
      run.order = run.pieces.map((p, i) => ({ i, a: turn(p) })).sort((x, y) => x.a - y.a).map((x) => x.i);
      after(2.4, () => (round.gives ? givePart(round, 0) : layPart(round, 0)));
      return;
    }
    table.sound('sigh');
    say(run.cut.n < round.parts ? LINES.fewer : LINES.more);
    after(2.8, () => cakePart(round, run.fails + 1));
  }
  const rest = () => run.order.filter((i) => !run.given.includes(i));
  const pieceSpot = (i) => ({ id: `piece${i}`, u: table.thing(`piece${i}`).u, v: table.thing(`piece${i}`).v, up: TOP, r: 1.6, look: run.pieces[i].look });
  // The part of both: a press (or a touch on a piece) moves one piece, and a touch on the bowl (or on the piece of bà)
  // says "that is all". o: { key, need, goal (the spot of "that is all"), move(i, k), done(), ask, told, short, over,
  // full() (the last piece closed the leaf: the part is over, #231) }.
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
      table.reply();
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
      if (o.full && now.length === o.need) { hold = true; later(0.6, () => { table.skill(round.skill, true, o.level); o.full(now); }); return; }
      if (now.length >= o.need + TOO_MANY || !rest().length) later(0.7, () => { if (now.length > o.need) end(); });
    };
    begin({
      key: o.key, act: 'give', icon: 'hand-move', ask: o.ask, now: () => (now.length && rest().length ? pieceSpot(rest()[0]).id : null), choices: () => rest().map(pieceSpot), told: o.told, goal: o.goal,
      spots: () => [...rest().map(pieceSpot), o.goal(), ...(o.person ? [o.person()] : [])],
      ...(o.person ? { takers: () => [o.goal(), o.person()] } : {}),
      show: () => (now.length === o.need || !rest().length ? o.goal().id : pieceSpot(rest()[0]).id),
      pick(id) {
        if (id === o.goal().id || id === o.person?.().id) { if (!hold) end(); return true; }
        return false;
      },
      press(id) {
        if (hold || now.length >= o.need + TOO_MANY) return;
        if (id === o.goal().id) end();
        else move(Number(id.slice(5)));
      },
    });
    run.now = () => now.length;
    run.place = o.place;
    run.need = o.need;
  }
  const fraction = (n, of = 8) => ({ key: `tet.frac.${n}.${of}` });
  function givePart(round, k) {
    const need = round.gives[k];
    const who = Object.keys(run.host?.give ?? LINES.give)[k];
    const seat = run.names.indexOf(who);
    // The bowl stands in front of the cake, where a finger finds it, and goes to the person with the pieces (#236: the bowl
    // of bà was behind the cake, and nobody could touch it).
    const own = run.seats[seat];
    put(`bowl${seat}`, 'tet:bowl', ...own.bowl);
    run.seats = run.seats.map((q) => (q === own ? { ...own, bowl: LAY } : q));
    fly(`bowl${seat}`, ...LAY, { t: 0.5, arc: 2 });
    run.given ??= [];
    countPart(round, {
      key: 'give', need, who: run.people[seat], level: 1 + k, ask: [(run.host?.give ?? LINES.give)[who], { p: fraction(need) }, run.people[seat]], told: [LINES.help.give, { p: fraction(need) }], short: LINES.short, over: LINES.over,
      goal: () => ({ id: `bowl${seat}`, u: run.seats[seat].bowl[0], v: run.seats[seat].bowl[1], r: 2, look: 'tet:bowl' }),
      person: () => ({ id: 'to', who: run.people[seat], u: own.at[0], v: own.at[1], up: 2, r: 2.6 }),
      move: (i, n) => toBowl(i, seat, n), place: () => run.seats[seat].bowl,
      done(now) {
        wait();
        run.seats = run.seats.map((q, i) => (i === seat ? own : q));
        fly(`bowl${seat}`, ...own.bowl, { t: 0.6, arc: 2 });
        for (const [n, i] of now.entries()) toBowl(i, seat, n);
        table.sound('win');
        say(LINES.part, { p: { key: `tet.frac.up.${need}` } });
        run.dealt ??= run.people.map(() => []);
        run.dealt[seat] = now;
        after(2.2, () => {
          thank(who);
          after(2.4, () => (k + 1 < round.gives.length ? givePart(round, k + 1) : feast(next)));
        });
      },
    });
  }
  // The portion of a person: a leaf with its form, and the child lays pieces of eight until the leaf is full. Then the
  // person asks for it with both hands, and the pieces go there as one thing (#231: nobody asked, and the button gave one
  // piece more).
  function layPart(round, k) {
    const need = round.lays[k];
    const asks = run.host?.lay ?? LINES.lay;
    const who = Object.keys(asks)[k];
    const seat = run.names.indexOf(who);
    run.given ??= [];
    const block = blockOf(run.pieces.map((p) => p.poly), need) ?? { set: run.order.slice(0, need), poly: hullOf(run.order.slice(0, need).flatMap((i) => run.pieces[i].poly)) };
    const whole = pieceOf(block.poly, [0, 0], run.set.unit);
    const spot = (poly) => { const [u, v] = onMat([0, 0], run.set.unit, middleOf(poly)); return [LAY[0] + u - whole.at[0], LAY[1] + v - whole.at[1]]; };
    put('phan', leafKey(whole.points), ...LAY, { up: 0.02 });
    const goal = () => ({ id: 'phan', u: LAY[0], v: LAY[1], r: 2.6, look: whole.look });
    countPart(round, {
      key: 'lay', need, who: run.people[seat], level: 1 + k, ask: [asks[who], { p: fraction(need / 2, 4) }, run.people[seat]], told: [LINES.help.lay], short: LINES.layShort, goal,
      place: (n) => spot(run.pieces[block.set[n]].poly),
      move(i, n) {
        fly(`piece${i}`, ...spot(run.pieces[block.set[n]].poly), { t: 0.45, up: 0.1, arc: 3, then: () => { if (run) change(`piece${i}`, run.pieces[block.set[n]].look); table.sound('plank-down'); } });
      },
      full: (now) => portionPart(seat, now, (run.host?.fits ?? LINES.fits)[who], () => {
        table.sound('win');
        say(LINES.layGood, { p: { key: `tet.frac.up.${need}` }, q: fraction(need / 2, 4) });
        after(3.2, () => {
          thank(who);
          after(2.4, () => (k + 1 < round.lays.length ? layPart(round, k + 1) : feast(next)));
        });
      }),
    });
  }
  function portionPart(seat, now, line, then) {
    const who = run.people[seat];
    const at = run.seats[seat];
    table.hands(who);
    table.tie('phan', now.map((i) => `piece${i}`));
    table.sound('win');
    begin({
      key: 'portion', act: 'give', icon: 'hand-give', one: true, ask: [line, {}, who], told: [line, {}, who], show: () => 'portion',
      spots: () => [{ id: 'portion', thing: 'phan', u: LAY[0], v: LAY[1], up: 1, r: 3 }, { id: 'to', who, u: at.at[0], v: at.at[1], up: 2, r: 2.6 }],
      goal: () => ({ id: 'to', who, u: at.at[0], v: at.at[1], up: 2, r: 3 }),
      pick(id) { if (id !== 'to') return false; this.press(id); return true; },
      press() {
        wait();
        table.hands(who, false);
        table.tie('phan', []);
        table.sound('pickup');
        fly('phan', ...at.at, { t: 0.5, up: 1.4, arc: 2, then: () => drop('phan') });
        put(`bowl${seat}`, 'tet:bowl', ...at.bowl);
        for (const [n, i] of now.entries()) toBowl(i, seat, n);
        run.dealt ??= run.people.map(() => []);
        run.dealt[seat] = [...now];
        later(0.7, then);
      },
    });
  }

  // Where the work has its things now, for the eye of the tests (tools/robot/picture.mjs): the strings that lie, and the
  // pieces in the bowls, on a leaf, or at the cake.
  function lies() {
    const step = table.step()?.key;
    const out = step === 'strings' ? run.strings.flatMap((list, c) => list.map((l, i) => { const s = stringOf(...l.map((p) => peg(c, p))); return { id: `s${c}-${i}`, u: s.u, v: s.v, look: s.look }; })) : [];
    if (!['give', 'lay', 'portion'].includes(step)) return out;
    for (const [seat, list] of (run.dealt ?? []).entries()) for (const i of list) out.push({ id: `piece${i}`, u: run.seats[seat].bowl[0], v: run.seats[seat].bowl[1] });
    const given = new Set((run.dealt ?? []).flat());
    const [cu, cv] = run.set.at[0];
    for (const i of rest()) { const p = run.pieces[i].at; out.push({ id: `piece${i}`, u: p[0] + (p[0] - cu) * 0.12, v: p[1] + (p[1] - cv) * 0.12 }); }
    for (const [n, i] of (run.given ?? []).filter((x) => !given.has(x)).entries()) { const q = run.place?.(n); if (q) out.push({ id: `piece${i}`, u: q[0], v: q[1] }); }
    return out;
  }

  // ---------------------------------------------------------------- The rounds
  function cakePart(round, fails) {
    newCakes(round);
    stringPart(round, fails);
  }
  function next() {
    run.i += 1;
    if (run.i >= run.rounds.length) {
      ctx.cheer(table.person(), table.at(...run.set.at[0], 2), true);
      ctx.keep(run.keep, { sets: run.sets });
      wait();
      ctx.done(ID);
      return;
    }
    startRound();
  }
  function startRound() {
    const round = run.round = run.rounds[run.i];
    run.given = null;
    run.fails = 0;
    sitDown(round);
    cakePart(round, null);
  }
  function openPart() {
    spread();
    const own = run.own[0];
    put('leaf', WRAPPED(run.set, own?.crook ?? 0), ...run.set.at[0]);
    begin({
      key: 'open', act: 'open', icon: 'leaf', ask: [LINES.open], one: true, any: true, show: () => 'leaf',
      spots: () => [{ id: 'leaf', u: run.set.at[0][0], v: run.set.at[0][1], r: 4, fixed: true }],
      press() {
        table.sound('rustle');
        // Nghé gets the leaf (#229).
        change('leaf', 'tet:la-pile:4');
        const [u, v] = run.company?.nghe ?? NGHE_AT;
        fly('leaf', u * 0.8, v - 0.6, { t: 0.7, up: 0.1, arc: 3, then: () => { change('leaf', 'tet:la-pile:2'); table.sound('peck'); later(0.7, () => { drop('leaf'); table.sound('peck'); }); } });
        startRound();
      },
    });
  }

  return {
    person: () => table.person(),
    active: () => table.on(),
    sits: () => table.sits(),
    // o: { grade, company, tet }: tet: the morning of Tết that ends a story has numbers of its own (#237). company (the morning of Tết, #229) has the persons who sit there already, the child and bà
    // first: { seats: [{ id, who, at, bowl }], view, look, nghe }. The mat under them is there too.
    // host: another person at another place, with other people (table.js; { people, give, thanks } are the ids and their
    // lines, #225).
    open({ grade = 1, company = null, host = null, tet = false } = {}) {
      if (table.on()) return table.again();
      const of = (id) => (host ? `${host.id}.${id}` : id);
      const sets = (ctx.kept(of(ID))?.sets ?? 0) + 1;
      const rounds = tet ? tetRounds(grade) : roundsOf(grade, ctx.rng(`${ID}:${sets}`));
      run = { company, host, keep: of(ID), grade: gradeOf(grade), sets, rounds, i: 0, round: rounds[0], set: ONE, strings: [[]], pale: null, lead: null, pieces: [], own: ctx.kept(of('goi-banh'))?.cakes ?? [], thanked: new Set(), shape: null, last: null, given: null, names: [], people: [], seats: SEATS, eaters: [], fails: 0 };
      if (rounds[0].kind === 'eight') run.set = HIGH;
      table.host(host);
      table.open();
      sitDown(rounds[0]);
      nghe();
      openPart();
      return true;
    },
    act: (add, reach) => table.act(add, reach),
    targets: () => table.targets(),
    marks: () => table.marks(),
    glows: () => table.glows(),
    sounds: () => (run ? { tet: true } : null),
    lights: () => table.lights(),
    touch: (id, o) => table.touch(id, o),
    drag: (from, to) => table.drag(from, to),
    takers: (id) => table.takers(id),
    place: (p) => table.place(p),
    hand: () => table.hand(),
    help: () => table.wave(),
    tick: (dt) => table.tick(dt),
    view: () => table.view(),
    covers: (p) => table.covers(p),
    holds: (id) => table.holds(id),
    seatLeft: () => table.seatLeft(),
    end(why) {
      if (why === 'away') { table.stand(); return; }
      table.close();
      run = null;
    },
    state: () => (run ? { lies: lies(), part: table.step()?.key ?? null, round: run.i, task: run.round, even: run.even ?? null, strings: run.strings.map((l) => l.map((s) => [...s])), pale: run.pale ? { c: run.pale.c, line: run.pale.line } : null, ways: waysOf(run.round.parts, run.round.other ? run.shape : null), pieces: run.pieces.map((p) => p.area), cut: run.cut ?? null, count: run.now?.() ?? 0, need: run.need ?? 0, goal: table.step()?.spots?.().at(-1)?.id ?? null, helped: Boolean(table.step()?.helped), sits: table.sits(), chosen: table.chosen() } : null),
  };
}
