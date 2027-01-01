// Tết in the yard of bà (#223, docs/BANHCHUNG.md, "Part 1"): one afternoon, one night, and one morning. This work
// joins the three works of the cakes: the wrap, the pot, and the cut. Between them the village comes, and at the end
// the child gives the last cake to one person. From the first guest of the morning to the end, the guests and their
// gifts stay (#229). The child can stop after each part and go on there the next time.
import { getEntity, removeEntity } from '../../core/world/state.js';
import { dateOf, seasonOf } from '../../core/tet.js';
import { createTable } from '../table.js';
import { PERSON, NGHE, CENTRE, LAST, CHILD, HOST, LOOK, VIEW, MAT, EVENING, MORNING, PAIRS, EATERS, BOWLS, COURT, PLAYERS, NGHE_AT, POT, BESIDE, giftAt, RACK, CAKE, PAIR, BROOM as BROOM_AT, LAMPS, NIGHT_LAMPS, LINES } from './data.js';
import { MAT as NIGHT_MAT, VIEW as NIGHT_VIEW } from '../noi-banh/data.js';
import { MAT as WIDE } from '../cat-banh/view.js';
import { gradeOf } from '../noi-banh/rules.js';
import { tetKey } from '../../world/tetthings.js';
import { potKey, cakeKey, rackKey, ribbon, LONG, BROOM, COURT_LOOK } from './view.js';
import { partOf, nextOf, workOf, TAKERS, adviceOf } from './rules.js';

const ID = 'tet';
const LOOK_EACH = 2; // seconds between two looks at the ribbons and the lamps of the village
const ASKS = 3; // so many presses with no touch on a person bring the help
const GREET = 2.8; // seconds after a greeting: the person speaks, and the child can touch the other one
const QUICK = 0.35; // seconds: two touches of one finger are one greeting

export function createTet(ctx) {
  let run = null;
  let clock = 0;
  const table = createTable(ctx, { id: ID, person: PERSON, child: CHILD, host: HOST, look: LOOK, centre: CENTRE, view: () => (run?.part === 1 ? NIGHT_VIEW : VIEW), lamps: LAMPS,
    room: { u: [-11, 11], v: [-20, 18] }, extras,
    light: () => (run ? [[0, 0, 12, 0.95, 0.6], [0, -10, 10, 0.9, 0.5], [0, 8, 9, 0.85, 0.5]] : []) });
  const { put, fly, say, begin, later, after: said } = table;
  const ent = (id) => getEntity(ctx.world(), id);
  const keep = (v) => ctx.keep(ID, v);
  const own = () => ctx.kept('goi-banh')?.cakes ?? [];
  const wait = () => begin({ key: 'wait', act: 'look', icon: 'look', spots: () => [{ id: 'mat', u: CAKE[0], v: CAKE[1] }], press: () => {} });

  // ---------------------------------------------------------------- The days of Tết in the village
  const season = () => Boolean(seasonOf(ctx.data.tet, dateOf(ctx.now())));
  const festive = () => Boolean(run) || season();
  function dress() {
    const on = festive();
    for (const e of ctx.world().entities) if (e.look) { const look = ribbon(e.look, on); if (look !== e.look) e.look = look; }
    const m = ctx.world().clock.minutes % 1440;
    const lit = on && (m < 360 || m >= 1080);
    for (const [i, cell] of NIGHT_LAMPS.entries()) {
      const id = `${ID}-lamp:${i}`;
      const e = ent(id);
      if (!lit) { if (e) removeEntity(ctx.world(), id); continue; }
      if (e) continue;
      const p = ctx.at(CENTRE.frame, ...cell);
      ctx.add({ id, keep: false, look: 'oil-lamp', position: { x: p.x * 2, y: ctx.env().groundY(p.x, p.y), z: p.y * 2, facing: 0 } });
    }
  }

  // ---------------------------------------------------------------- The parts
  function start() {
    const id = workOf(run.part);
    if (run.part === 0) {
      ctx.clock(ctx.data.tet.hours[0] * 60);
      ctx.open(id, { grade: run.grade });
    } else if (run.part === 1) evening();
    else if (run.part === 2) morning();
    else last();
  }
  // A part is done. The save keeps the next one, and bà asks the child: go on, or another day.
  function after(id) {
    if (!run || id !== workOf(run.part)) return false;
    ctx.end(id);
    run.part = nextOf(run.part);
    keep({ part: run.part, sets: run.sets });
    ctx.note(['tet:banh-chung', 'tet:night'][run.part - 1]);
    if (run.part === LAST) last();
    else ctx.talk(`grandma.tet.next.${run.part}`);
    return true;
  }
  // The gifts of the morning are there to play with, also while the cake is cut (#229).
  // A guest still has the thing: a touch there is a touch on the guest.
  const held = (i) => Boolean(run.greeted && run.part !== LAST && !run.greeted.has(PAIRS.findIndex((p) => p.includes(i))));
  function extras() {
    if (!run?.gifts) return [];
    const list = MORNING.map((g, i) => ({ g, i, e: table.thing(`gift${i}`) })).filter((x) => x.e && !x.e.fly && !held(x.i))
      .map(({ g, i, e }) => ({ id: `gift${i}`, u: e.u, v: e.v, r: 1.3, still: true, touch: () => playWith(g, i) }));
    if (run.free) list.push({ id: 'host', u: HOST[0], v: HOST[1], up: 2, r: 2.6, still: true, touch: () => ctx.talk('grandma.tet.end') });
    return list;
  }
  // A touch on a gift: it hops, and the voice says what it is. The duckling quacks and shakes its ribbon.
  function playWith(g, i) {
    const id = `gift${i}`;
    const { u, v, up } = table.thing(id);
    const alive = g.gift.startsWith('duckling');
    table.sound(alive ? 'peep' : 'pickup');
    if (alive) for (const [k, turn] of [0.5, -0.5, 0.4, -0.4, 0].entries()) later(k * 0.12, () => { if (table.has(id)) put(id, g.gift, u, v, { up, turn }); });
    else fly(id, u, v, { t: 0.3, up, arc: 0.9 });
    say(LINES.thing[g.id]);
  }
  function yard(hour) {
    ctx.clock(hour * 60);
    table.open();
  }

  // The guests come in pairs, each one with a small thing. A touch or a press greets a pair: the two wave, the two things
  // go to their places, and one of the two speaks. The other one speaks at a touch (#229).
  function visit(list, pairs, lines, places, done) {
    run.guests = list.map((g) => ({ ...g, who: table.guest(g.id, g.look) }));
    run.greeted = new Set();
    run.heard = new Set();
    run.talks = 1.8; // the first guests are at the mat before the first greeting
    run.stays = GREET;
    const pairOf = (i) => pairs.findIndex((p) => p.includes(i));
    for (const [i, g] of run.guests.entries()) {
      const t = 1.4 + pairOf(i) * 0.5;
      table.walk(g.who, g.from, g.at, t, { to: g.face ?? LOOK });
      put(`gift${i}`, g.gift, ...g.from, { up: 2.2 });
      fly(`gift${i}`, g.at[0] * 0.86, g.at[1] + 1.2, { t, up: 0.1, arc: 0 });
    }
    const left = () => pairs.filter((_, k) => !run.greeted.has(k)).flat();
    const order = () => [...left(), ...run.guests.keys()].filter((i, k, all) => all.indexOf(i) === k && !run.heard.has(i));
    const spot = (i) => { const g = run.guests[i]; return { id: `g${i}`, who: g.who, u: g.at[0], v: g.at[1], up: 2, r: 2.4 }; };
    begin({
      key: 'greet', act: 'greet', icon: 'hand-give', show: () => (left().length ? `g${left()[0]}` : null),
      spots: () => order().map(spot),
      // A touch on a guest is the greeting.
      pick(id) { this.press(id); return true; },
      press(id) {
        if (run.talks > 0) return;
        const i = Number(id.slice(1));
        const k = pairOf(i);
        const now = run.greeted.has(k) ? [i] : pairs[k];
        run.talks = QUICK;
        run.stays = GREET;
        table.step().idle = 0;
        for (const n of now) { const e = ent(run.guests[n].who); if (e) e.cheer = { t: 0, hops: 1, wave: true, hop: 0.4 }; }
        run.heard.add(i);
        say(lines[run.guests[i].id], {}, run.guests[i].who);
        table.sound('tap');
        if (run.greeted.has(k)) return;
        run.greeted.add(k);
        for (const n of now) fly(`gift${n}`, ...places(n), { t: 0.7, up: 0.08, arc: 2.5 });
      },
    });
    run.done = done;
    run.pairs = pairs.length;
  }
  // After the last greeting the child has some seconds to touch the ones who did not speak.
  function visitOn(dt) {
    run.talks -= dt;
    if (table.step()?.key !== 'greet' || run.greeted.size < run.pairs) return;
    run.stays -= dt;
    if (run.stays > 0 || ctx.voice()) return;
    wait();
    run.done();
  }
  function evening() {
    // The first picture of the youngest is the pot at three in the afternoon: their guests come before it (#228).
    yard(ctx.data.tet.hours[gradeOf(run.grade) === 0 ? 3 : 1]);
    put('mat', tetKey('chieu-lon', ...NIGHT_MAT.size), ...NIGHT_MAT.at, { turn: Math.PI / 4 });
    put('broom', BROOM, ...BROOM_AT);
    put('pot', potKey(0), ...POT);
    table.seat(PERSON, ...BESIDE.host, { to: LOOK });
    table.seat('hero', ...BESIDE.child, { to: LOOK });
    say(LINES.evening);
    visit(EVENING, [[0, 1]], LINES.gift.evening, (i) => EVENING[i].to, () => {
      say(LINES.night);
      said(2.2, () => { table.close(); ctx.open(workOf(1), { grade: run.grade }); });
    });
  }
  // The mat of the morning, with bà, Nghé, and the child around it.
  function morningMat(hour) {
    yard(hour);
    run.gifts = true;
    put('mat', WIDE({ mat: [0, MAT.half] }), ...MAT.at);
    table.seat(NGHE, ...NGHE_AT, { sit: false, to: CAKE });
  }
  // The guests sit there at once: a part that the child comes back to.
  function seatGuests() {
    run.guests = MORNING.map((g) => ({ ...g, who: table.guest(g.id, g.look) }));
    for (const [i, g] of run.guests.entries()) {
      table.seat(g.who, ...g.at, { to: LOOK });
      put(`gift${i}`, g.gift, ...giftAt(i), { up: 0.08 });
    }
  }
  function morning() {
    morningMat(ctx.data.tet.hours[2]);
    put('rack', rackKey(4), ...RACK, { turn: Math.PI / 4 });
    say(LINES.morning);
    visit(MORNING, PAIRS, LINES.gift.morning, giftAt, () => {
      say(LINES.cut);
      said(2.2, () => {
        table.drop('rack');
        table.rest();
        ctx.open(workOf(2), { grade: run.grade, company: company() });
      });
    });
  }
  // The people of the cut are people of this group.
  function company() {
    const of = (id) => run.guests.find((g) => g.id === id);
    return {
      view: VIEW, look: LOOK, nghe: NGHE_AT,
      seats: [{ id: 'hero', who: 'hero', at: CHILD, bowl: BOWLS.child }, { id: PERSON, who: PERSON, at: HOST, bowl: BOWLS.host }, ...EATERS.map(of).map(({ id, who, at, bowl }) => ({ id, who, at, bowl }))],
    };
  }

  // ---------------------------------------------------------------- The last cake
  function last() {
    if (table.rests()) table.sit();
    else {
      morningMat(ctx.data.tet.hours[2] + 1);
      seatGuests();
    }
    put('cake', cakeKey(own()[0]), ...CAKE);
    const takers = TAKERS.map((id) => {
      const g = run.guests.find((x) => x.id === id);
      return { id, who: g?.who ?? id, at: g?.at ?? (id === NGHE ? NGHE_AT : HOST) };
    });
    let asked = 0;
    begin({
      key: 'last', act: 'give', icon: 'hand-give', ask: [LINES.who], askAt: 'cake', told: [LINES.help], show: () => adviceOf(run.sets),
      spots: () => [...takers.map((t) => ({ id: t.id, who: t.who, u: t.at[0], v: t.at[1], up: 2, r: 2.8, look: cakeKey(own()[0]) })), { id: 'cake', u: CAKE[0], v: CAKE[1], r: 2 }],
      // A finger pulls the cake to a person: the one under the finger has it, from the head to the feet (#231).
      takers: (id) => (id === 'cake' ? takers.map((t) => ({ id: t.id, who: t.who, u: t.at[0], v: t.at[1], up: 2 })) : []),
      pull(id, from, to, over) {
        const t = id === 'cake' && takers.find((x) => x.id === over);
        if (!t) return false;
        give(t);
        return true;
      },
      press(id, { chose }) {
        const step = table.step();
        step.idle = 0;
        // Only the child knows for whom the cake is: a press with no touch on a person gives it to nobody.
        if ((!chose && !step.helped) || id === 'cake') {
          asked += 1;
          if (asked >= ASKS) table.help();
          else table.tell(LINES.who, 'cake');
          return;
        }
        give(takers.find((t) => t.id === id));
      },
    });
  }
  function give(t) {
    wait();
    run.last = t.id;
    table.sound('win');
    fly('cake', ...PAIR.cake, { t: 0.5, up: 0.1, arc: 2 });
    table.seat('hero', ...PAIR.child, { sit: false, to: PAIR.look });
    table.walk(t.who, t.at, PAIR.other, 0.9, { sit: false, to: PAIR.look }, () => {
      const e = ent(t.who);
      if (e) e.cheer = { t: 0, hops: 2, wave: true, hop: 0.5 };
      say(LINES.thanks[t.id], {}, t.id === NGHE ? PERSON : t.who);
      fly('cake', PAIR.cake[0], PAIR.cake[1] - 1.6, { t: 0.4, up: 2.6, arc: 0.5 });
      ctx.cheer(PERSON, table.at(...PAIR.cake, 2), true);
    });
    said(3.6, () => {
      keep({ part: 0, sets: run.sets, last: t.id, done: dateOf(ctx.now()), card: 'new', day: ctx.day() });
      ctx.note('tet:last');
      put('long', LONG, 0, 11.4);
      ctx.note('tet:banh-tet');
      ctx.say(LINES.tetLong);
      ctx.show('tetNote', { cakes: own().length, line: LINES.parents, speaker: PERSON });
      ctx.finish(ID, { talk: 'grandma.tet.end' });
    });
  }

  // ---------------------------------------------------------------- Free play in the yard (#229)
  // The guests and the gifts stay, the child can walk and ride Nghé, and the two children play lò cò. No work starts by
  // itself. A touch on bà, or a press near her, brings her talk again.
  const HOPS = 1.1; // seconds between two hops of the children
  function free() {
    if (run.free) return;
    run.free = { hop: 0, n: 0 };
    for (const id of ['cake', 'long']) table.drop(id);
    for (const g of run.guests) table.seat(g.who, ...g.at, { to: LOOK });
    table.seat(PERSON, ...HOST, { to: LOOK });
    table.rise(NGHE);
    table.rest({ free: true });
    for (let k = 0; k < COURT.length; k++) put(`court${k}`, COURT_LOOK, ...COURT[k], { turn: Math.PI / 4 });
    say(LINES.free);
    said(1, () => { if (run?.free) say(LINES.play, {}, run.guests[PLAYERS[0]].who); });
  }
  // The two children hop along the squares, one after the other.
  function freeOn(dt) {
    run.free.hop -= dt;
    if (run.free.hop > 0) return;
    run.free.hop = HOPS;
    const n = run.free.n++;
    const kid = run.guests[PLAYERS[Math.floor(n / (COURT.length + 1)) % 2]];
    const k = n % (COURT.length + 1);
    const [from, to] = [k ? COURT[k - 1] : kid.at, k < COURT.length ? COURT[k] : kid.at];
    table.walk(kid.who, from, to, 0.45, { sit: k === COURT.length, to: k + 1 < COURT.length ? COURT[k + 1] : LOOK });
    const e = ent(kid.who);
    if (e && k < COURT.length) e.cheer = { t: 0, hops: 1, wave: false, hop: 0.7 };
  }

  return {
    person: () => PERSON,
    active: () => table.on(),
    sits: () => table.sits(),
    festive,
    // o: { grade }
    open({ grade = 1 } = {}) {
      if (table.on()) return table.again();
      const kept = ctx.kept(ID);
      const part = partOf(kept);
      run = { grade, part, sets: (kept?.sets ?? 0) + (part ? 0 : 1), last: null, guests: [], greeted: new Set(), talks: 0, done: null, free: null, gifts: false };
      start();
      return true;
    },
    after,
    // The child chose at the end of a part: go on, or another day.
    event(ev) {
      if (ev.type !== 'choice' || !run) return;
      if (ev.open === 'tet-go') start();
      else if (ev.open === 'tet-later') ctx.leave();
      else if (ev.open === 'tet-again') {
        // "Gói nữa bà ơi!": a new evening from the first leaf.
        const { grade } = run;
        this.end('done');
        this.open({ grade });
      }
    },
    act(add, reach) {
      if (run?.free) add({ act: 'talk', icon: 'talk', target: PERSON, at: table.at(HOST[0], HOST[1] + 2.5), rank: 1, run: () => ctx.talk('grandma.tet.end') }, reach + 1.5);
      else table.act(add, reach);
    },
    // The child stays after the last cake.
    stay() {
      if (!run || run.part !== LAST) return false;
      free();
      return true;
    },
    targets: () => table.targets(),
    marks: () => table.marks(),
    lights: () => table.lights(),
    sounds: () => (run ? { tet: true } : null),
    touch: (id, o) => table.touch(id, o),
    drag: (from, to) => table.drag(from, to),
    takers: (id) => table.takers(id),
    place: (p) => table.place(p),
    hand: () => table.hand(),
    help: () => table.wave(),
    tick(dt) {
      table.tick(dt);
      if (run?.free) freeOn(dt);
      else if (run?.done && table.sits()) visitOn(dt);
      clock -= dt;
      if (clock > 0 || !ctx.data.tet) return;
      clock = LOOK_EACH;
      dress();
    },
    view: () => table.view(),
    frames: () => table.frames(),
    covers: (p) => table.covers(p),
    holds: (id) => table.holds(id),
    seatLeft: () => table.seatLeft(),
    end(why) {
      if (why === 'away') { table.stand(); return; }
      if (run && workOf(run.part)) ctx.end(workOf(run.part));
      table.close();
      run = null;
      clock = 0;
    },
    state: () => (run ? { lies: table.step()?.key === 'last' ? [{ id: 'cake', u: CAKE[0], v: CAKE[1] }, ...MORNING.map((_, i) => ({ id: `gift${i}`, u: giftAt(i)[0], v: giftAt(i)[1] }))] : [], part: run.part, key: table.on() ? table.step()?.key ?? null : null, greeted: run.greeted.size, guests: run.guests.map((g) => g.who), last: run.last, free: Boolean(run.free), helped: Boolean(table.step()?.helped), sits: table.sits(), chosen: table.chosen() } : null),
  };
}
