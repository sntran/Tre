// Gói bánh: the child wraps two cakes with bà (#219). The child finds the frame (or fills it, or finds the string),
// lays the five layers, and ties the strings. The world shows what does not fit: a frame with a gap lets the rice run
// out, a string that is too short does not meet. No cake is wrong, and each cake keeps its look.
import { createTable } from '../table.js';
import { PERSON, CENTRE, CAKES, PLACES, MAT, VIEW, LINES } from './data.js';
import { taskOf, offOf, covers, placeOf, openOf, nextPart, PLACES_OF, nextLayer, LAYERS } from './rules.js';
import { UNIT, FRAME_HIGH } from '../../world/tetthings.js';
import { frameKey, cakeKey, partKey, bowlKey, spillKey, handfulKey, trayKey, fillKey, fillSteps, roundKey, wideAt } from './view.js';

const ID = 'goi-banh';
const num = (n) => ({ key: `num.${n}` });

export function createGoi(ctx) {
  const table = createTable(ctx, { id: ID, person: PERSON, child: PLACES.child, host: PLACES.host, look: PLACES.look, centre: CENTRE, view: VIEW, mat: MAT, lamps: PLACES.lamps, light: PLACES.light });
  const { put, change, drop, dropAll, fly, say, begin, wait, later, after } = table;
  let run = null; // { grade, n (the cake now), task, layers, ties, lean, cakes }

  const [cu, cv] = PLACES.cake;
  const trayAt = [PLACES.left, PLACES.right, PLACES.middle];
  const goal = () => ({ id: 'cake', u: cu, v: cv, r: 3 }); // all things go to the cake

  // ---------------------------------------------------------------- One cake
  function startCake() {
    const task = taskOf(run.grade, run.hard ? 1 : run.n, ctx.rng(`${ID}:${run.sets}:${run.n}`));
    Object.assign(run, { task, layers: [], ties: 0, lean: 0 });
    dropAll('cake');
    put('rice', bowlKey('rice'), ...PLACES.rice, { hidden: true });
    put('bean', bowlKey('bean'), ...PLACES.bean, { hidden: true });
    put('meat', bowlKey('meat'), ...PLACES.meat, { hidden: true });
    // The cake of bà is open at the side of the child, at both cakes: one sees each layer.
    put('model', frameKey(3, 3, [], 0, 2), ...PLACES.model);
    if (run.n === 0) put('strings', 'tet:lat-pile', ...PLACES.strings, { turn: 0 });
    const ask = askOf(task);
    // The first line of bà, and then what this cake needs. A child who presses at once does not wait for the line.
    const hear = run.n === 0 ? 1.9 : 0;
    const go = { square: squarePart, parts: partsPart }[task.kind] ?? (task.kind === 'string' ? layersPart : traysPart);
    go(hear ? null : ask);
    const first = table.step();
    if (hear) after(hear, () => { if (table.step() === first && !table.chosen()) say(...ask); });
  }
  // The first help of the hand button (#237): a pale hand goes along the rows of the frame, or along the sides of the cake.
  const onFloor = (x, z, up = 0.2) => [cu + (x - z) * Math.SQRT1_2, cv + (x + z) * Math.SQRT1_2, up];
  const midOf = (n, i) => (i - (n - 1) / 2) * UNIT;
  function howOf(task) {
    const { n } = task;
    const params = { n: num(n), h: num(task.h ?? 1) };
    if (task.kind === 'string') { const r = (n * UNIT) / 2; return { at: [[0, -r], [r, 0], [0, r], [-r, 0]].map(([x, z]) => onFloor(x, z, 1.4)), count: true, line: [LINES.string.how, params] }; }
    return { at: Array.from({ length: n }, (_, i) => onFloor(0, midOf(n, i))), count: true, line: [LINES[task.kind].how, params] };
  }
  function askOf(task) {
    if (task.kind === 'parts') return [LINES.parts.ask[run.n % 2]];
    if (task.kind === 'string') return [LINES.order];
    if (task.kind === 'blocks') return [LINES.blocks.ask, { n: num(task.n), h: num(task.h) }];
    return [LINES[task.kind].ask];
  }

  // K: two frames, a square and a long one. The rice shows which one closes.
  function squarePart(ask) {
    const { task } = run;
    const spots = {};
    task.choices.forEach((c, i) => {
      spots[c.id] = trayAt[i];
      put(`frame-${c.id}`, frameKey(c.w, c.d), ...spots[c.id]);
    });
    begin({
      key: 'frame', act: 'frame', icon: 'hand-move', ask, question: askOf(task), how: () => ({ at: task.choices.map((c) => [...spots[c.id], FRAME_HIGH]), line: [LINES.square.how] }), told: [LINES.square.help],
      spots: () => task.choices.map((c) => ({ id: c.id, thing: `frame-${c.id}`, name: LINES.name.frame, u: spots[c.id][0], v: spots[c.id][1], look: frameKey(c.w, c.d), r: 3 })),
      goal, show: () => task.right, lies: () => Object.fromEntries(Object.entries(spots).map(([id, p]) => [`frame-${id}`, p])),
      press(id) {
        const c = task.choices.find((x) => x.id === id);
        run.frame = c;
        const part = table.step();
        fly(`frame-${id}`, cu, cv, { t: 0.5, then: () => { drop(`frame-${id}`); put('cake', frameKey(c.w, c.d, [], 0, c.w === c.d ? 0 : 1), cu, cv); } });
        for (const o of task.choices) if (o.id !== id) table.thing(`frame-${o.id}`).hidden = true;
        if (c.w === c.d) {
          table.skill(task.skill, true, task.level);
          layersPart([LINES.square.good]);
        } else ricePart(part, c, spots);
      },
    });
  }
  // The first rice in a frame that is not a square: it runs out through the gap, and bà puts it back.
  function ricePart(part, c, spots) {
    showBowls(true);
    begin({
      key: 'rice', act: 'layer', icon: 'hand-move', ask: [LINES.order], one: true,
      spots: () => [bowlSpot('rice')], goal, show: () => 'rice',
      press() {
        handful('rice', () => {
          put('spill', spillKey(), cu + 3.4, cv + 3.4);
          change('cake', frameKey(c.w, c.d, [], 0, 1));
          table.sound('pour');
        });
        table.skill(run.task.skill, false, run.task.level);
        hold(2.6, () => {
          say(LINES.square.miss);
          table.point(cu + 3.4, cv + 3.4);
          later(1.7, () => fly('spill', ...PLACES.rice, { t: 0.6, then: () => drop('spill') }));
        }, () => {
          drop('cake');
          showBowls(false);
          for (const o of run.task.choices) put(`frame-${o.id}`, frameKey(o.w, o.d), ...spots[o.id]);
          again(part, LINES.square.ask);
        });
      },
    });
  }
  // A moment when the world shows something: the button waits. first: what happens at the start, then: after t seconds.
  function hold(t, first, then) {
    wait();
    later(0.5, first);
    after(t + 0.5, then); // the voice says what happened to its end (#230)
  }
  // The same part again after a try that did not fit.
  function again(part, line, params = {}) {
    begin({ ...part, ask: null });
    Object.assign(table.step(), { fails: part.fails, helped: part.helped });
    table.miss(0);
    if (table.step().fails < 2) say(line, params);
  }

  // Grade 1: the square from parts. A leaf goes to the first free place where it fits, and a leaf with no place stays on
  // the mat. Each way that covers the bottom is right.
  const FOURTH = 0.8; // from the middle of the frame to the middle of a fourth
  function partsPart(ask) {
    const { task } = run;
    const laid = []; // { id, shape, place }: the leaves on the floor of the frame
    const at = {};
    task.choices.forEach((c, i) => {
      at[c.id] = [-5 + (i % 3) * 5, 9 + Math.floor(i / 3) * 4.4];
      put(c.id, partKey(c.shape), ...at[c.id]);
    });
    put('cake', frameKey(task.n, task.n, [], 3), cu, cv);
    // The place of a leaf on the floor of the frame: from its corners (x, z) to the places of the mat (u, v).
    const floorAt = ({ shape, place }) => {
      const { at: [px, pz] } = PLACES_OF[shape][place];
      const x = shape === 'corner' ? 0 : (px * 2 - 1) * FOURTH;
      const z = shape === 'small' ? (pz * 2 - 1) * FOURTH : 0;
      return [cu + (x - z) * Math.SQRT1_2, cv + (x + z) * Math.SQRT1_2];
    };
    const free = () => task.choices.filter((c) => !laid.some((l) => l.id === c.id));
    const back = (l) => {
      laid.splice(laid.indexOf(l), 1);
      change(l.id, partKey(l.shape));
      fly(l.id, ...at[l.id], { t: 0.4 });
    };
    const fits = () => free().some((c) => placeOf(c.shape, laid) >= 0);
    // The frame is ready for the rice: it is covered, or no leaf fits in the gap.
    const ready = () => covers(laid) || (laid.length > 0 && !fits());
    const inside = { id: 'cake', u: cu, v: cv, r: 3 };
    const nextOf = () => { const list = free(); return list[nextPart(list.map((c) => c.shape), laid)]?.id ?? 'cake'; };
    begin({
      key: 'parts', how: () => ({ at: [[0, 0], [1, 0], [0, 1], [1, 1]].map(([x, z]) => onFloor((x * 2 - 1) * FOURTH, (z * 2 - 1) * FOURTH)), line: [LINES.parts.how] }), act: 'part', ask, question: askOf(task), goal, one: () => covers(laid), now: () => (ready() ? 'cake' : null), choices: () => free().map((c) => ({ id: c.id })),
      told: () => (covers(laid) || nextOf() !== 'cake' ? [LINES.parts.help] : [LINES.parts.out]),
      icon: () => (ready() ? 'check' : 'hand-move'),
      spots() {
        const list = free().map((c) => ({ id: c.id, name: LINES.name[c.shape], u: at[c.id][0], v: at[c.id][1], look: partKey(c.shape) }));
        return ready() ? [inside, ...list] : [...list, ...(laid.length ? [inside] : [])];
      },
      // A touch on the frame takes the last leaf out again, while another leaf can still go in.
      pick(id) {
        if (id !== 'cake' || ready() || !laid.length) return false;
        back(laid.at(-1));
        return true;
      },
      show: nextOf,
      lies: () => Object.fromEntries(task.choices.map((c) => [c.id, laid.some((l) => l.id === c.id) ? floorAt(laid.find((l) => l.id === c.id)) : at[c.id]])),
      press(id) {
        const part = table.step();
        if (id !== 'cake') {
          const { shape } = task.choices.find((c) => c.id === id);
          const place = placeOf(shape, laid);
          if (place < 0) {
            // No place for this leaf: it goes back to the mat, and bà says why.
            fly(id, cu, cv + 2, { t: 0.3, up: 2, then: () => fly(id, ...at[id], { t: 0.35 }) });
            if (openOf(laid).length) table.tell(LINES.parts.fit, id);
            else say(LINES.parts.full);
            return;
          }
          laid.push({ id, shape, place });
          part.idle = 0;
          change(id, partKey(shape, PLACES_OF[shape][place].turn ?? 0));
          fly(id, ...floorAt({ shape, place }), { t: 0.4, up: 0.15 + laid.length * 0.02 });
          table.sound('rustle');
          return;
        }
        // The help shows a leaf that cannot stay.
        if (part.helped && !covers(laid)) { back(laid.at(-1)); return; }
        const ok = covers(laid);
        table.skill(task.skill, ok, task.level);
        if (ok) {
          for (const c of task.choices) drop(c.id);
          run.frame = { w: task.n, d: task.n };
          put('cake', frameKey(task.n, task.n), cu, cv);
          layersPart([LINES.parts.good]);
          return;
        }
        handful('rice', () => { put('spill', spillKey(), cu + 0.6, cv + 3.4); table.sound('pour'); });
        hold(2.4, () => say(LINES.parts.miss), () => {
          fly('spill', ...PLACES.rice, { t: 0.4, then: () => drop('spill') });
          for (const l of [...laid]) back(l);
          again(part, askOf(task)[0]);
        });
      },
    });
  }

  // Grades 2, 3, 5 (a tray that fills the frame) and 4 (a string that goes around the cake). The choice of the tray is
  // the guess of the child, before the first leaf.
  function traysPart(ask) {
    const { task } = run;
    const string = task.kind === 'string';
    const lines = LINES[task.kind];
    const at = (i) => (task.kind === 'rows' ? trayAt[[0, 2, 1][i]] : [0, wide[i]]);
    const wide = task.kind === 'rows' ? [] : wideAt(task, PLACES.wide);
    const lay = (full = null) => task.choices.forEach((c, i) => put(c.id, trayKey(task, c, c.id !== full), ...at(i), { up: string ? 0.1 : 0.4, turn: Math.PI / 4 }));
    lay();
    if (!string) put('cake', frameKey(task.n, task.n, [], { rows: 4, cover: 2, blocks: 10 + task.h }[task.kind]), cu, cv);
    begin({
      key: task.kind, how: () => howOf(task), act: string ? 'string' : 'tray', icon: 'hand-move', ask, question: string ? [lines.again] : askOf(task), told: [lines.help],
      spots: () => task.choices.map((c, i) => ({ id: c.id, name: string ? LINES.name.string : task.kind === 'blocks' ? LINES.name.rice : LINES.name.tray, u: at(i)[0], v: at(i)[1], look: trayKey(task, c), r: 3 })),
      goal, show: () => task.right, lies: () => Object.fromEntries(task.choices.map((c, i) => [c.id, at(i)])),
      press(id) {
        const part = table.step();
        const c = task.choices.find((x) => x.id === id);
        const off = offOf(task, id);
        const ok = off === 0;
        table.skill(task.skill, ok, task.level);
        const steps = string ? 1 : fillSteps(task, c);
        const each = Math.min(0.3, 1.6 / steps);
        if (string) {
          fly(id, cu, cv, { t: 0.5, up: 1, then: () => { table.thing(id).hidden = true; put('fill', roundKey(task, c), cu, cv); table.sound('rustle'); } });
        } else {
          change(id, trayKey(task, c, false));
          for (let k = 1; k <= steps; k++) later(k * each, () => { put('fill', fillKey(task, c, k), cu, cv); table.sound('rustle'); });
        }
        const seen = 0.4 + steps * each;
        hold(ok ? seen + 0.9 : seen + 2.1, () => later(seen, () => {
          if (ok) say(lines.good, { n: num(task.n), h: num(task.h ?? 1) });
          else table.tell(off < 0 ? lines.short : lines.over, string ? 'fill' : 'cake');
          if (off < 0) table.point(cu, cv);
        }), () => {
          drop('fill');
          if (ok) {
            for (const x of task.choices) drop(x.id);
            if (string) { tiesPart(); return; }
            run.frame = { w: task.n, d: task.n };
            put('cake', frameKey(task.n, task.n), cu, cv);
            layersPart(null);
            return;
          }
          lay();
          again(part, lines.ask, { n: num(task.n), h: num(task.h ?? 1) });
        });
      },
    });
  }

  // ---------------------------------------------------------------- The layers and the strings
  const bowlSpot = (kind) => ({ id: kind, name: LINES.word[kind], u: PLACES[kind][0], v: PLACES[kind][1], look: bowlKey(kind) });
  function showBowls(yes) {
    for (const k of ['rice', 'bean', 'meat']) if (table.thing(k)) table.thing(k).hidden = !yes;
  }
  let hands = 0;
  function handful(kind, then) {
    const id = `hand${hands = (hands + 1) % 6}`;
    put(id, handfulKey(kind), ...PLACES[kind], { up: 1 });
    fly(id, cu, cv, { t: 0.35, up: 1, arc: 2.4, then: () => { drop(id); then(); } });
  }
  // The five layers: the child chooses each one (#232), and the cake of the other person lies open beside as the example.
  function layersPart(line) {
    const { task } = run;
    run.frame ??= { w: task.n, d: task.n };
    if (!table.has('cake')) put('cake', frameKey(task.n, task.n), cu, cv);
    showBowls(true);
    begin({
      key: 'layers', how: () => ({ at: [[...PLACES.model, 1]], line: [LINES.order] }), act: 'layer', icon: 'hand-move', ask: null, question: () => LINES.layer[run.layers.length % 2], told: [LINES.orderHelp],
      spots: () => ['rice', 'bean', 'meat'].map(bowlSpot),
      goal, show: () => nextLayer(run.layers),
      press(kind, { chose }) {
        const part = table.step();
        if (kind !== nextLayer(run.layers)) {
          // The handful goes back: it is not the turn of this one yet.
          const id = 'hand-back';
          put(id, handfulKey(kind), ...PLACES[kind], { up: 1 });
          fly(id, cu, cv, { t: 0.3, up: 1.6, then: () => fly(id, ...PLACES[kind], { t: 0.35, up: 1, then: () => drop(id) }) });
          say(LINES.wait);
          table.miss();
          return;
        }
        run.layers.push(kind);
        part.idle = 0;
        // Each layer is a find of its own: the help of one layer is not the help of the next one.
        Object.assign(part, { helped: false, fails: 0 });
        if (!chose) say(LINES.word[kind]); // a touch said it before
        const layers = [...run.layers];
        handful(kind, () => { if (run && table.has('cake')) { change('cake', frameKey(run.frame.w, run.frame.d, layers)); table.sound('scoop'); } });
        if (nextLayer(run.layers)) return;
        after(0.6, () => (run.task.kind === 'string' ? stringPart() : tiesPart()));
        wait();
      },
    });
    if (line) say(...line);
    showModel(line ? 1.8 : 0);
  }
  // Bà does her own cake beside the child, in view.
  function showModel(hear) {
    after(hear, () => { if (run?.layers.length < 1) say(LINES.order); });
    LAYERS.forEach((_, i) => later(hear + 0.5 + i * 0.7, () => { if (table.has('model')) change('model', frameKey(3, 3, LAYERS.slice(0, i + 1), 0, 2)); }));
  }
  function stringPart() {
    showBowls(false);
    drop('cake');
    put('cake', cakeKey(run.task.n), cu, cv);
    traysPart([LINES.string.ask]);
  }
  // Two strings along, two across, and one pull. The cake leans to the side of the pull, and only of the pull (#232). A
  // pull up or down, a pull of the strings, a touch, and the button keep it straight.
  const SIDE = 0.5; // a pull that goes more than so much to the side, for each part up or down, is a pull to this side
  const sideOf = (from, to) => { const [u, v] = [to[0] - from[0], to[1] - from[1]]; return Math.abs(u) > SIDE * Math.abs(v) ? Math.sign(u) : 0; };
  const cakeSpot = { id: 'cake', u: cu, v: cv, r: 3.2, look: 'tet:lat-pile', fixed: true };
  function tiesPart() {
    showBowls(false);
    const n = run.task.n;
    put('cake', cakeKey(n), cu, cv);
    for (const [i, k] of [2, 4].entries()) later(0.7 + i * 1.1, () => { if (table.has('model')) change('model', cakeKey(3, k)); });
    begin({
      key: 'ties', act: 'tie', icon: 'rope', ask: [LINES.ties], one: true,
      // "Kéo một cái": a pull from the cake in any direction does it too (#227).
      any: true, goal, show: () => 'cake',
      spots: () => [cakeSpot, { id: 'strings', u: PLACES.strings[0], v: PLACES.strings[1], look: 'tet:lat-pile' }],
      pull(id, from, to) {
        if (id === 'cake' && run.ties >= 2) { tight(sideOf(from, to)); return true; }
        return false;
      },
      press() {
        if (run.ties >= 2) { tight(0); return; }
        run.ties += 1;
        const id = `tie${run.ties}`;
        const ties = run.ties * 2;
        put(id, 'tet:lat-pile', ...PLACES.strings, { up: 1 });
        // The pull can be faster than this string, so the cake keeps its lean.
        fly(id, cu, cv, { t: 0.35, up: 2, then: () => { drop(id); change('cake', cakeKey(n, ties, run.lean)); table.sound('rustle'); } });
        if (run.ties === 2) say(LINES.pull);
      },
      next: () => ({ id: 'cake', at: [cu, cv], drop: [cu, cv + 4] }),
    });
  }
  // The pull: the strings are tight, and the cake has the side of the pull (-1 left, 1 right, 0 straight).
  function tight(side) {
    run.ties = 3;
    run.lean = side;
    change('cake', cakeKey(run.task.n, 4, side));
    table.sound('rustle');
    if (side) leanPart(side);
    else endCake();
  }
  // The cake leans. A pull to the other side, or a touch, makes it straight; the button says that it is good so.
  function leanPart(side) {
    begin({
      key: 'lean', act: 'keep', icon: 'check', goal, now: () => 'cake', any: true, spots: () => [{ ...cakeSpot, look: cakeKey(run.task.n, 4, side) }],
      pick() { tight(0); return true; },
      pull(id, from, to) { tight(sideOf(from, to) === side ? side : 0); return true; },
      press: () => endCake(),
      next: () => ({ id: 'cake', at: [cu, cv], drop: [cu - side * 4, cv] }),
    });
    table.reply();
    table.tell(LINES.leans, 'cake');
  }
  // The cake is tight. It keeps the look that the child gave it, and it lies with the other cakes.
  function endCake() {
    const { task, lean: crook } = run;
    table.sound('win');
    table.tell(crook ? LINES.crooked : LINES.neat, 'cake');
    const cake = { n: task.n, crook };
    run.cakes.push(cake);
    ctx.keep(run.keep, { cakes: run.cakes, sets: run.sets });
    ctx.cheer(table.person(), table.at(cu, cv, 1), run.cakes.length >= run.count);
    wait();
    const [du, dv] = PLACES.done;
    const up = run.n * 1.8; // the cakes lie on each other
    later(1.5, () => {
      put(`done${run.n}`, cakeKey(task.n, 4, crook), cu, cv);
      drop('cake');
      fly(`done${run.n}`, du, dv, { t: 0.7, up, arc: 3 });
    });
    after(2.6, () => {
      run.n += 1;
      run.frame = null;
      if (run.n < run.count) {
        say(LINES.next);
        after(1.5, () => startCake());
      } else ctx.done(ID);
    });
  }

  // Where the work has its things now, for the eye of the tests: the leaves in the frame and beside it, the trays, and the
  // cake with its layers and its strings.
  function lies() {
    const step = table.step();
    const out = [];
    for (const [id, [u, v]] of Object.entries(step?.lies?.() ?? {})) out.push({ id, u, v });
    if (step?.key === 'layers') for (const k of ['rice', 'bean', 'meat']) out.push({ id: k, u: PLACES[k][0], v: PLACES[k][1] });
    if (step?.key === 'layers') out.push({ id: 'cake', u: cu, v: cv, look: frameKey(run.frame.w, run.frame.d, [...run.layers]) });
    if (step?.key === 'ties') out.push({ id: 'cake', u: cu, v: cv, look: cakeKey(run.task.n, ...(run.ties ? [run.ties * 2] : [])) });
    if (step?.key === 'lean') out.push({ id: 'cake', u: cu, v: cv, look: cakeKey(run.task.n, 4, run.lean) });
    return out;
  }

  return {
    person: () => table.person(),
    active: () => table.on(),
    sits: () => table.sits(),
    // o: { grade, host (another person at another place, see table.js; its cakes are kept under host.id), cakes (how
    // many), hard (each cake has the need of the second one) }
    open({ grade = 1, host = null, cakes = CAKES, hard = false } = {}) {
      if (table.on()) return table.again();
      const keep = host ? `${host.id}.${ID}` : ID;
      run = { grade: Math.max(0, Math.min(5, grade)), sets: (ctx.kept(keep)?.sets ?? 0) + 1, n: 0, cakes: [], keep, count: cakes, hard };
      table.host(host);
      table.open();
      say(LINES.start);
      startCake();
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
    // What the tests and the plays can see of the open work.
    state: () => (run ? { lies: lies(), cake: run.n, part: table.step()?.key ?? null, task: run.task, layers: [...run.layers], ties: run.ties, lean: run.lean, helped: Boolean(table.step()?.helped), sits: table.sits(), chosen: table.chosen(), cakes: run.cakes } : null),
  };
}
