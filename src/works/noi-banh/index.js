// Nồi bánh: the night by the pot (#220). The child puts the cakes in the pot and lights the fire. A torch with notches
// burns one notch in one hour; bà says what she needs, and the child marks the notch. Then the time runs to it, with
// the stars, for the last night of the moon year has no moon. A mark that is too late makes the pot hiss, and no cake is ever lost. The child can sleep.
import { createTable } from '../table.js';
import { PERSON, FISHER, NGHE, CENTRE, CAKES, PLACES, MAT, VIEW, HOURS_A_SECOND, START, DAWN, CARD_TIMES, LINES } from './data.js';
import { potKey, torchKey, cakeKey, openKey, biteKey, pictureKey, steamKey, notchAt, lampAt, MARK, FRAME, BED, WOOD, SHELL } from './view.js';
import { gradeOf, nightOf, nextNight, fitOf, waterAt, smallOf, hours } from './rules.js';

const ID = 'noi-banh';

export function createNoi(ctx) {
  let run = null;
  const table = createTable(ctx, { id: ID, person: PERSON, child: PLACES.child, host: PLACES.host, look: PLACES.look, centre: CENTRE, view: VIEW, mat: MAT, lamps: [[-7.4, 13.2], [7.4, 13.2]],
    // The fire, the torch, the lamps of the mat, and the faces are in the light.
    light: () => (run ? [[0, MAT.at[1], 9.5, 0.75, 0.6], [PLACES.fire[0], PLACES.fire[1] - 1, run.fire > 1 ? 7 : 5.5, 0.95, 0.35], [PLACES.child[0], PLACES.child[1] - 2, 4.2, 0.85, 0.4], [PLACES.host[0], PLACES.host[1] - 3, 4.6, 0.85, 0.4], [...PLACES.top, 4.5, 0.6, 0.6],
      ...(run.torch ? [[flameAt(run.torch.pos)[0], PLACES.torch[1], 5.5, 0.9, 0.35], [0, PLACES.torch[1], 8.5, 0.75, 0.6]] : []), ...(run.cards ? [[0, PLACES.torch[1], 9, 0.9, 0.6]] : []),
      ...(run.guest ? [[PLACES.fisher[0], PLACES.fisher[1] - 3, 4, 0.8, 0.4]] : []), ...(run.asleep ? [[PLACES.bed[0], PLACES.bed[1] - 1, 4, 0.7, 0.4]] : [])] : []) });
  const { put, change, drop, dropAll, fly, say, begin, wait, later, after } = table;

  // ---------------------------------------------------------------- The pot, the torch, the sky
  const pot = () => { if (table.has('pot')) change('pot', potKey(run.cakes, run.water, run.fire)); };
  const flameAt = (k) => notchAt(k, run.torch.n);
  function light(n, pos = 0) {
    run.torch = { n, pos };
    put('torch', torchKey(n, pos), ...PLACES.torch, { turn: Math.PI / 4 });
  }
  function burn(pos) {
    run.pos = pos;
    if (run.torch) {
      run.torch.pos = pos;
      change('torch', torchKey(run.torch.n, pos));
    }
    if (run.cards) put('now', 'oil-lamp', ...lampAt(pos));
  }
  // The hour of the sky. The pictures of the youngest have their own hours; the other nights go from six in the
  // evening to the morning.
  function skyNow() {
    if (run.cards) {
      const i = Math.min(2, Math.floor(run.pos));
      return CARD_TIMES[i] + (CARD_TIMES[i + 1] - CARD_TIMES[i]) * Math.min(1, run.pos - i);
    }
    const r = run.rounds;
    if (run.grade === 3) return START + run.pos * 60;
    const whole = r.reduce((a, x) => a + (x.fresh ? 1 : 0), 1);
    const torch = r.slice(0, run.i + 1).filter((x) => x.fresh).length;
    return START + ((torch + Math.min(1, run.pos / (run.torch?.n ?? 12))) / whole) * (DAWN - 100 - START);
  }
  function clock(minutes) {
    // The hours of the world only go on, also when bà asks for the same time again.
    run.minutes = Math.max(run.minutes, minutes);
    ctx.clock(run.minutes);
  }
  const steam = (size) => {
    const id = `puff${run.puff = ((run.puff ?? 0) + 1) % 5}`;
    const side = ((run.puff % 3) - 1) * 1.1;
    put(id, steamKey(size), PLACES.pot[0] + side, PLACES.pot[1], { up: 6 });
    fly(id, PLACES.pot[0] + side * 1.6, PLACES.pot[1], { t: 1.6, up: 9 + size, arc: 0, then: () => drop(id) });
  };
  // Bà (or the hand of the child) adds water: a shell flies to the pot, and the water is high again.
  function addWater() {
    put('gao', SHELL, PLACES.host[0] - 1.5, PLACES.host[1] + 2, { up: 2 });
    fly('gao', ...PLACES.pot, { t: 0.5, up: 6.4, arc: 2, then: () => {
      if (!run) return;
      drop('gao');
      run.water = 4;
      run.last = run.pos;
      table.sound('pour');
      pot();
      steam(3);
    } });
  }
  function addWood() {
    put('cui', WOOD, ...PLACES.wood, { up: 0 });
    fly('cui', PLACES.fire[0], PLACES.fire[1], { t: 0.45, up: 0.2, arc: 2, then: () => { drop('cui'); if (run) table.sound('fire'); } });
  }


  // ---------------------------------------------------------------- The time runs
  // The flame goes to a notch. at(k): what happens at each whole notch, and the seconds that the time stands still there.
  function goTo(to, { at = null, then }) {
    run.flow = { to, at, then, still: 0.3, next: Math.floor(run.pos) + 1 };
    wait();
  }
  function flow(dt) {
    const f = run?.flow;
    if (!f) return;
    if (f.still > 0) {
      f.still -= dt;
      return;
    }
    // Fast in the middle, slow at the end.
    const left = f.to - run.pos;
    const speed = (run.cards ? 0.45 : HOURS_A_SECOND) * Math.max(0.35, Math.min(1, left / 0.8));
    const pos = Math.min(f.to, run.pos + speed * dt);
    burn(pos);
    clock(skyNow());
    run.water = waterAt({ water: run.round.water }, pos, run.last);
    pot();
    run.puffT = (run.puffT ?? 0) - dt;
    if (run.puffT <= 0) {
      run.puffT = run.water < 1 ? 1.1 : 0.55;
      steam(run.water < 1 ? 1 : 2);
    }
    if (f.at && pos >= f.next - 1e-6) f.still = f.at(f.next++) ?? 0;
    if (pos >= f.to - 1e-6 && !(f.still > 0)) {
      run.flow = null;
      f.then();
    }
  }

  // ---------------------------------------------------------------- The start: the cakes and the fire
  // The whole pot takes a cake, from the fire to the water and its steam (#231: on the water, each cake went back).
  const potGoal = () => ({ id: 'pot', u: PLACES.pot[0], v: PLACES.pot[1] - 1, r: 4, high: STEAM });
  const STEAM = 3; // half blocks over the pot
  function loadPart() {
    for (let i = 0; i < CAKES; i++) {
      const own = run.own[i % Math.max(1, run.own.length)];
      put(`cake${i}`, cakeKey(own), ...PLACES.cakes[i]);
    }
    const left = () => Array.from({ length: CAKES }, (_, i) => `cake${i}`).filter((id) => table.has(id) && !run.gone.has(id));
    begin({
      key: 'load', act: 'put', icon: 'hand-put', ask: [LINES.start], one: true, goal: potGoal, show: () => left()[0],
      spots: () => left().map((id) => ({ id, u: table.thing(id).u, v: table.thing(id).v, look: table.thing(id).look })),
      press(id) {
        table.step().idle = 0;
        run.gone.add(id);
        fly(id, ...PLACES.pot, { t: 0.55, up: 5, arc: 4, then: () => { drop(id); if (!run) return; run.cakes += 1; pot(); table.sound('splash'); } });
        if (!left().length) later(0.8, firePart);
      },
    });
  }
  function showCards() {
    run.cards = true;
    PLACES.cards.forEach(([u, v], i) => put(`card${i}`, pictureKey(i), u, v, { turn: Math.PI / 4 }));
    burn(0);
  }
  function firePart() {
    begin({
      // The hand takes the wood to the fire, or touches the place of the fire.
      key: 'fire', act: 'fire', icon: 'fire', ask: [LINES.fire], one: true, goal: () => ({ id: 'pot', u: PLACES.fire[0], v: PLACES.fire[1], r: 4, high: STEAM }), show: () => 'pot',
      spots: () => [{ id: 'pot', u: PLACES.pot[0], v: PLACES.pot[1] + 2, r: 4, fixed: true }, { id: 'wood', u: PLACES.wood[0], v: PLACES.wood[1], look: WOOD }],
      pulls: () => ({ id: 'wood', from: PLACES.wood, drop: PLACES.fire }),
      press() {
        addWood();
        run.fire = 1;
        table.sound('fire');
        pot();
        later(0.6, () => { run.fire = 2; pot(); steam(2); });
        wait();
        later(1.2, () => {
          if (run.rounds[0].cards) {
            showCards();
          } else {
            light(run.rounds[0].n);
            say(run.grade === 3 ? LINES.six : LINES.torch);
          }
        });
        after(run.rounds[0].cards ? 1.4 : 3.6, () => roundPart());
      },
    });
  }

  // ---------------------------------------------------------------- One need of bà
  function roundPart() {
    const round = run.round = run.rounds[run.i];
    if (round.fresh) {
      light(round.n);
      run.pos = 0;
      run.last = 0;
      table.sound('fire');
    } else run.last = run.pos;
    round.start = run.pos;
    round.last = run.last;
    if (round.way) round.need = [run.pos + round.way];
    marks = new Set();
    markPart(round, {});
  }
  let marks = new Set();
  const spotAt = (k) => (run.cards ? PLACES.cards[k] : flameAt(k));
  const drawMark = (k, on) => (on ? put(`mark${k}`, run.cards ? FRAME : MARK, ...spotAt(k), { turn: Math.PI / 4 }) : drop(`mark${k}`));
  function markPart(round, was) {
    const { need } = round;
    const first = round.all ? 0 : Math.floor(run.pos) + 1;
    const from = run.cards ? 0 : first;
    const places = Array.from({ length: round.n - from + 1 }, (_, i) => from + i).filter((k) => run.cards || k > run.pos);
    const ask = [round.ask.key, askParams(round)];
    const flame = () => (run.cards ? lampAt(run.pos) : flameAt(run.pos));
    const under = (at) => { const k = places.map((x) => ({ x, d: Math.hypot(spotAt(x)[0] - at[0], (spotAt(x)[1] - at[1]) * 0.6) })).sort((a, b) => a.d - b.d)[0]; return k && k.d <= 3.4 ? k.x : null; };
    const placeSpot = (k) => ({ id: `n${k}`, u: spotAt(k)[0], v: spotAt(k)[1], up: run.cards ? 0 : 1, r: run.cards ? 2 : 0.8, fixed: true, ...(run.cards ? { thing: `card${k}`, look: pictureKey(k), name: LINES.name[k] } : { look: MARK }) });
    begin({
      // The first help says how to count, and not how far (#237): the hand goes over the pictures, or over the first notches
      // after the flame, and it stops before the right one.
      how: () => ({ at: (run.cards ? places : places.slice(0, Math.max(1, Math.min(2, need[0] - first)))).map((k) => [...spotAt(k), run.cards ? 0 : 1]), count: !run.cards, line: [LINES.how[run.cards ? 'card' : 'notch']] }),
      key: 'mark', act: 'mark', ask, told: [LINES.help[round.all ? 'all' : run.cards ? 'card' : 'notch']],
      icon: () => (round.all && !table.step()?.helped ? 'check' : 'rope'), now: () => (round.all && marks.size ? 'pot' : null), choices: () => places.map(placeSpot),
      spots: () => [...(round.all ? [{ id: 'pot', u: PLACES.pot[0], v: PLACES.pot[1], r: 2.4, fixed: true }] : []), ...places.map(placeSpot),
        { id: 'flame', thing: run.cards ? 'now' : 'none', u: flame()[0], v: flame()[1], up: run.cards ? 0 : 1, r: run.cards ? 1 : 0.7, fixed: true },
        ...(run.i > 0 ? [{ id: 'bed', u: PLACES.bed[0], v: PLACES.bed[1], look: BED, r: 1.8, fixed: true }] : [])],
      // The help of a round with more than one mark goes from place to place, and then to the pot.
      show() {
        if (!round.all) return `n${need[0]}`;
        const k = need.find((x) => !marks.has(x)) ?? [...marks].find((x) => !need.includes(x));
        return k === undefined ? 'pot' : `n${k}`;
      },
      pulls: () => ({ id: 'flame', from: flame(), drop: spotAt(need.find((k) => !marks.has(k)) ?? need[0]) }),
      next: () => (round.all && need.every((k) => marks.has(k)) ? { press: true } : null),
      // The touch ties the red string at the place; when bà needs more than one, a second touch takes it off.
      pick(id, again) {
        if (id === 'pot') return false;
        if (id === 'flame') return true;
        if (again && !round.all) return false;
        if (!round.all) clearMarks();
        if (id === 'bed') return false;
        toggle(Number(id.slice(1)));
        return Boolean(round.all);
      },
      // The finger pulls the flame (or the lamp of the pictures) to a place. The red string is at the place under the finger
      // all the time, so that the child sees where it will be (#231).
      drag(id, at) {
        const k = id === 'flame' && at ? under(at) : null;
        if (run.pulled !== (k ?? null)) { drop('pulled'); if (k !== null) { put('pulled', run.cards ? FRAME : MARK, ...spotAt(k), { turn: Math.PI / 4 }); table.sound('notch'); } }
        run.pulled = k ?? null;
        return true;
      },
      pull(id, from, to) {
        drop('pulled');
        run.pulled = null;
        const k = { x: under(to) };
        if (k.x === null || (id !== 'flame' && id !== `n${k.x}`)) return false;
        if (id !== 'flame') { table.touch(id); return true; }
        if (round.all) { if (!marks.has(k.x)) toggle(k.x); return true; }
        clearMarks();
        runOne(round, k.x);
        return true;
      },
      press(id) {
        if (id === 'bed') return sleep();
        if (!round.all) return runOne(round, id.startsWith('n') ? Number(id.slice(1)) : [...marks][0]);
        if (id === 'pot') return runAll(round);
        toggle(Number(id.slice(1)));
      },
    });
    Object.assign(table.step(), was);
    if (was.fails) {
      table.step().fails = was.fails - 1;
      table.miss(0);
    }
  }
  function toggle(k) {
    const on = !marks.has(k);
    if (on) marks.add(k);
    else marks.delete(k);
    drawMark(k, on);
    table.sound('notch');
  }
  // Each new try has a new torch with the flame at its start, so that "count from the flame" is true each time (#231: a
  // child counted six notches from the flame that she saw, and it was "wrong"). The lamp of the pictures goes back.
  function newTry(round, was) {
    clearMarks();
    run.last = round.last;
    if (run.cards) burn(round.start);
    else {
      light(run.torch.n);
      burn(0);
      round.start = 0;
      if (round.way) { round.need = [round.way]; round.last = run.last = 0; }
      table.sound('fire');
      say(run.grade === 3 ? LINES.freshSix : LINES.fresh);
    }
    pot();
    wait();
    after(run.cards ? 0.4 : 2.4, () => markPart(round, was));
  }
  const askParams = (round) => (round.way ? { n: hours(round.need[0] - Math.floor(run.pos)) } : round.ask.params ?? {});
  const clearMarks = () => { dropAll('mark'); marks = new Set(); };
  // She says which notch a wrong mark was, counted from the flame (#237: "Em đánh dấu ở nấc bốn."), so that the child can
  // count again.
  const sayMark = (n) => say(LINES.marked, { n: { key: `num.${n}` } });
  function runOne(round, k) {
    const part = table.step();
    const fit = fitOf(round, k, run.pos);
    if (!marks.has(k)) drawMark(k, true);
    marks.add(k);
    if (!run.cards && fit !== 'good' && fit !== 'past') sayMark(k - Math.floor(run.pos));
    if (fit === 'past') {
      say(LINES.past);
      later(0.8, () => clearMarks());
      table.miss();
      return;
    }
    table.skill(round.skill, fit === 'good', round.level);
    const was = { fails: part.fails + 1, helped: part.helped };
    const to = fit === 'late' ? Math.min(run.cards ? 3 : round.n, round.need[0] + (run.cards ? 0.3 : 1)) : k;
    goTo(to, {
      at: (n) => stops(round, n),
      then() {
        if (fit === 'early') {
          clearMarks();
          say(earlyOf(round, k));
          steam(3);
          after(2.4, () => newTry(round, was));
          return;
        }
        if (fit === 'late') hiss(() => { say(LINES.late[round.act]); after(2.6, () => newTry(round, was)); });
        else sing(round, () => after(2.2, next));
      },
    });
  }
  // What a mark that is too early has: the wood or the water only, or none of the two.
  const earlyOf = (round, k) => (round.act === 'both' && k % round.wood === 0 ? LINES.early.wood : round.act === 'both' && k % round.water === 0 ? LINES.early.pour : LINES.early[round.act]);
  // At the hours between, the world does what each hour needs (the wood of grade 4, the water of grade 5).
  function stops(round, n) {
    if (round.need.includes(n)) return 0;
    let still = 0;
    if (round.wood && n % round.wood === 0) { addWood(); still = 0.5; }
    if (round.act !== 'water' || !Number.isInteger(round.water)) {
      const k = (n - round.start) / round.water;
      if (round.act === 'both' && Number.isInteger(k)) { addWater(); still = 0.5; }
    }
    if (!Number.isInteger(round.water) && n - run.last >= round.water - 1e-6) { addWater(); still = 0.5; }
    return still;
  }
  // The mark was right: the pot sings, and the water comes in time.
  function sing(round, then) {
    table.sound('pot-song');
    for (let i = 0; i < 3; i++) later(i * 0.25, () => steam(3));
    if (round.act !== 'done') addWater();
    if (round.act === 'both') addWood();
    ctx.cheer(table.person(), table.at(...PLACES.pot, 6), false);
    say(LINES.good[round.act]);
    then();
  }
  // Nobody came: the water is low, the steam is thin, and the pot hisses. Bà adds water, and no cake is lost.
  function hiss(then) {
    run.water = 0;
    pot();
    table.sound('sizzle');
    steam(1);
    later(1.3, () => { addWater(); then(); });
  }
  function runAll(round) {
    const part = table.step();
    const set = new Set(marks);
    const right = round.need.every((k) => set.has(k)) && set.size === round.need.length;
    const from = Math.floor(run.pos);
    table.skill(round.skill, right, round.level);
    goTo(round.n, {
      at(n) {
        const needed = round.need.includes(n);
        if (needed && set.has(n)) {
          table.sound('notch-big');
          addWater();
          return 0.7;
        }
        if (needed) {
          run.flow.to = n; // the torch stops at the first time that does not fit
          run.water = 0;
          pot();
          table.sound('sizzle');
          say(LINES.late.water);
          later(0.5, addWater);
          return 1.4;
        }
        if (set.has(n)) {
          run.flow.to = n;
          sayMark(n - from);
          later(1.6, () => say(LINES.early.water));
          return 2.8;
        }
        return 0;
      },
      then() {
        if (!right) { after(1.4, () => newTry(round, { fails: part.fails + 1, helped: part.helped })); return; }
        clearMarks();
        table.sound('pot-song');
        ctx.cheer(table.person(), table.at(...PLACES.pot, 6), false);
        say(LINES.good.all);
        after(2, next);
      },
    });
  }

  // ---------------------------------------------------------------- Between two needs: one small thing
  function next() {
    clearMarks();
    run.i += 1;
    if (run.short) { ctx.done(ID); return; }
    const what = run.small.shift();
    const go = () => (run.i < run.rounds.length ? roundPart() : morning());
    const things = [run.i === 2 ? starFalls : null, what ? () => smallThing(what) : null].filter(Boolean);
    if (!things.length) { go(); return; }
    wait();
    const each = (then) => { const thing = things.shift(); if (thing) after(thing(), () => each(then)); else then(); };
    each(() => {
      if (run.i === 1 && run.rounds.length > 1) {
        put('bed', BED, ...PLACES.bed, { turn: Math.PI / 4 });
        table.tell(LINES.sleep, 'bed');
        after(2.4, go);
      } else go();
    });
  }
  // Return its seconds.
  function smallThing(what) {
    run.seen.push(what);
    if (what === 'fisher') {
      if (table.walk(FISHER, [PLACES.fisher[0] + 5, PLACES.fisher[1] - 6], PLACES.fisher, 2.6, { to: PLACES.pot }, () => { if (run) { say(LINES.small.fisher[0], {}, FISHER); addWood(); } })) { run.guest = true; return 5.4; }
      what = 'owl';
    }
    if (what === 'owl') { table.sound('hoot'); after(0.8, () => say(LINES.small.owl[0])); later(2.6, () => table.sound('hoot')); return 4; }
    if (what === 'mother') {
      const story = ([key, ...more]) => { say(key); if (more.length) after(3, () => story(more)); };
      story(LINES.small.mother);
      return 9.2;
    }
    table.seat(NGHE, ...PLACES.nghe, { sit: false, to: PLACES.child, act: 'sleep' });
    say(LINES.small.nghe[0]);
    return 3.6;
  }
  // Deep in the night a star falls through the picture. It is the last night of the moon year, so there is no moon, and
  // bà says so (#228).
  function starFalls() {
    later(0.4, () => { run.fall = 0; });
    after(0.8, () => say(LINES.star));
    return 4.8;
  }

  // ---------------------------------------------------------------- The sleep and the morning
  function sleep() {
    clearMarks();
    run.asleep = { t: 0, from: run.minutes };
    table.seat('hero', PLACES.bed[0] + 1.6, PLACES.bed[1], { sit: false, to: [PLACES.bed[0], PLACES.bed[1] + 8], lie: true, asleep: true });
    if (run.seen.includes('nghe')) table.seat(NGHE, ...PLACES.child, { sit: false, to: PLACES.bed, act: 'sleep' });
    say(LINES.sleeps);
    wait();
    for (const t of [1.8, 3.6]) later(t, () => { run.water = 2; pot(); addWater(); });
  }
  const SLEEP = 5.5; // seconds from the night to the morning
  function morning() {
    const wake = Boolean(run.asleep);
    if (!wake) run.dawn = { t: 0, from: run.minutes };
    wait();
    later(wake ? 0 : 2.2, () => {
      if (wake) table.seat('hero', ...PLACES.child, { to: PLACES.look });
      if (run.seen.includes('nghe')) table.seat(NGHE, ...PLACES.nghe, { sit: false, to: PLACES.child });
      run.asleep = null;
      run.torch = null;
      run.cards = false;
      drop('torch', 'now', 'bed');
      dropAll('card');
      run.fire = 0;
      pot();
      table.sound('crow');
      begin({
        key: 'take', act: 'take', icon: 'hand-pick', ask: [LINES.morning], one: true, show: () => 'pot',
        any: true, goal: () => ({ id: 'open', u: PLACES.open[0], v: PLACES.open[1], r: 3 }),
        spots: () => [{ id: 'pot', u: PLACES.pot[0], v: PLACES.pot[1], r: 3.4, fixed: true }],
        press() {
          run.cakes -= 1;
          pot();
          put('cake', cakeKey(run.own[0]), ...PLACES.pot, { up: 6 });
          fly('cake', ...PLACES.open, { t: 0.7, arc: 3 });
          table.sound('scoop');
          wait();
          later(0.8, openPart);
        },
      });
    });
  }
  function openPart() {
    begin({
      key: 'open', act: 'open', icon: 'leaf', ask: [LINES.open], one: true, any: true, show: () => 'cake',
      spots: () => [{ id: 'cake', u: PLACES.open[0], v: PLACES.open[1], r: 3.4, fixed: true }],
      press() {
        change('cake', openKey(run.own[0]));
        table.sound('rustle');
        for (let i = 0; i < 3; i++) later(i * 0.3, () => { const id = `puff${i}`; put(id, steamKey(2), PLACES.open[0] + (i - 1), PLACES.open[1], { up: 1.8 }); fly(id, PLACES.open[0] + (i - 1) * 1.4, PLACES.open[1], { t: 1.6, up: 5, arc: 0, then: () => drop(id) }); });
        say(LINES.rice);
        ctx.cheer(table.person(), table.at(...PLACES.open, 2), true);
        ctx.keep(run.keep, { small: run.seen, sets: run.sets });
        wait();
        const smith = !run.host && ctx.flag('trial.smith.done');
        if (smith) after(3.2, () => say(LINES.iron));
        after(smith ? 6.4 : 3.4, tastePart);
      },
    });
  }
  // The child tastes first: a bite of the cake of the night (#229).
  function tastePart() {
    put('bite', biteKey(36), PLACES.open[0] - 1.6, PLACES.open[1], { up: 1.4 });
    begin({
      key: 'taste', act: 'taste', icon: 'hand-pick', ask: [LINES.taste], one: true, any: true, show: () => 'cake',
      spots: () => [{ id: 'cake', u: PLACES.open[0], v: PLACES.open[1], r: 3.4, fixed: true }],
      press() {
        wait();
        table.eat('hero', [{ id: 'bite', bit: biteKey(20) }]);
        later(2.8, () => { table.sound('win'); ctx.cheer(table.person(), table.at(...PLACES.open, 2), true); });
        later(4, () => ctx.done(ID));
      },
    });
  }
  // Where the work has its things now, for the eye of the tests: the cakes that are not in the pot, the pot with its
  // cakes, and the marks.
  function lies() {
    const out = [];
    if (table.step()?.key === 'load') {
      for (let i = 0; i < CAKES; i++) if (!run.gone.has(`cake${i}`)) out.push({ id: `cake${i}`, u: PLACES.cakes[i][0], v: PLACES.cakes[i][1] });
      out.push({ id: 'pot', u: PLACES.pot[0], v: PLACES.pot[1], look: potKey(run.gone.size, run.water, run.fire) });
    }
    if (table.step()?.key === 'mark') for (const k of marks) out.push({ id: `mark${k}`, u: spotAt(k)[0], v: spotAt(k)[1] });
    return out;
  }
  function tick(dt) {
    table.tick(dt);
    if (!run) return;
    if (run.fall >= 0) run.fall += dt / 2.2;
    flow(dt);
    for (const k of ['asleep', 'dawn']) {
      const s = run?.[k];
      if (!s || s.t >= 1) continue;
      s.t = Math.min(1, s.t + dt / (k === 'dawn' ? 2.2 : SLEEP));
      clock(s.from + (DAWN - s.from) * s.t);
      if (s.t >= 1 && k === 'asleep') morning();
    }
  }

  return {
    person: () => table.person(),
    active: () => table.on(),
    sits: () => table.sits(),
    // o: { grade, host (another person at another place, see table.js), short (one need of the night, with the pot on its
    // fire already: the child shows it to the king, #225), next (the child did the night with another person some days ago:
    // the same work, and the next level of it, #235) }
    open({ grade: own = 1, host = null, short = false, next = false } = {}) {
      if (table.on()) return table.again();
      const grade = next ? Math.min(5, Number(own ?? 1) + 1) : own;
      const of = (id) => (host ? `${host.id}.${id}` : id);
      const kept = ctx.kept(of(ID));
      const sets = (kept?.sets ?? 0) + 1;
      const rng = ctx.rng(`${ID}:${sets}`);
      const rounds = next ? nextNight(grade, rng) : nightOf(grade, rng);
      run = { grade: gradeOf(grade), sets, rounds, i: 0, pos: 0, last: 0, round: rounds[0], cakes: 0, water: 4, fire: 0, gone: new Set(), own: ctx.kept(of('goi-banh'))?.cakes ?? [], small: smallOf(2, [...kept?.small ?? [], ...host ? ['fisher'] : []], rng), seen: [], minutes: START, keep: of(ID), host, short };
      table.host(host);
      table.open();
      put('pot', potKey(0, 4, 0), ...PLACES.pot);
      put('wood', WOOD, ...PLACES.wood);
      clock(rounds[0].cards ? CARD_TIMES[0] : START);
      if (short) {
        Object.assign(run, { cakes: CAKES, fire: 2 });
        pot();
        if (rounds[0].cards) showCards();
        else light(rounds[0].n);
        later(0.4, roundPart);
        wait();
      } else loadPart();
      return true;
    },
    act: (add, reach) => table.act(add, reach),
    targets: () => table.targets(),
    marks: () => table.marks(),
    glows: () => table.glows(),
    lights: () => table.lights(),
    // The last night of the moon year has no moon (#228): many stars that turn with the hours, and one can fall (0 to 1).
    sky() {
      if (!run) return null;
      const k = Math.max(0, Math.min(1, (run.minutes - START) / (DAWN - START)));
      return { on: Math.max(0, Math.min(1, k * 6, (1 - k) * 8)), turn: k * 1.6, fall: run.fall >= 0 && run.fall < 1 ? run.fall : null };
    },
    // The fire and the song of the pot, from the first flame on.
    sounds() {
      const at = run ? table.at(...PLACES.fire) : null;
      return at ? { pot: run.fire > 0 ? at : null, fire: run.fire > 0 ? at : null, tet: true } : null;
    },
    touch: (id, o) => table.touch(id, o),
    drag: (from, to) => table.drag(from, to),
    takers: (id) => table.takers(id),
    place: (p) => table.place(p),
    hand: () => table.hand(),
    help: () => table.wave(),
    tick,
    view: () => table.view(),
    covers: (p) => table.covers(p),
    holds: (id) => table.holds(id),
    seatLeft: () => table.seatLeft(),
    end(why) {
      if (why === 'away') { table.stand(); return; }
      table.close();
      run = null;
      ctx.clock(null);
    },
    state: () => (run ? { lies: lies(), gone: [...run.gone].filter((id) => !table.thing(id)?.fly), flame: run.pos, part: table.step()?.key ?? null, round: run.i, need: run.round.need, all: Boolean(run.round.all), pos: run.pos, water: run.water, marks: [...marks], small: run.seen, helped: Boolean(table.step()?.helped), sits: table.sits(), chosen: table.chosen(), minutes: run.minutes, asleep: Boolean(run.asleep), task: run.round } : null),
  };
}
