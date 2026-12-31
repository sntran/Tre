// Tết in the yard of bà (#223, docs/BANHCHUNG.md, "Part 1"): one afternoon, one night, and one morning. This work
// joins the three works of the cakes: the wrap, the pot, and the cut. Between them the village comes, and at the end
// the child gives the last cake to one person. The child can stop after each part and go on there the next time.
import { getEntity, removeEntity } from '../../core/world/state.js';
import { dateOf, seasonOf } from '../../core/tet.js';
import { createTable } from '../table.js';
import { PERSON, CENTRE, LAST, CHILD, HOST, LOOK, VIEW, MAT, EVENING, MORNING, POT, BESIDE, giftAt, RACK, CAKE, PAIR, BROOM as BROOM_AT, LAMPS, NIGHT_LAMPS, LINES } from './data.js';
import { MAT as NIGHT_MAT, VIEW as NIGHT_VIEW } from '../noi-banh/data.js';
import { gradeOf } from '../noi-banh/rules.js';
import { tetKey } from '../../world/tetthings.js';
import { potKey, cakeKey, rackKey, ribbon, LONG, BROOM } from './view.js';
import { partOf, nextOf, workOf, TAKERS, adviceOf } from './rules.js';

const ID = 'tet';
const LOOK_EACH = 2; // seconds between two looks at the ribbons and the lamps of the village
const ASKS = 3; // so many presses with no touch on a person bring the help

export function createTet(ctx) {
  let run = null;
  let clock = 0;
  const table = createTable(ctx, { id: ID, person: PERSON, child: CHILD, host: HOST, look: LOOK, centre: CENTRE, view: () => (run?.part === 1 ? NIGHT_VIEW : VIEW), lamps: LAMPS,
    room: { u: [-11, 11], v: [-20, 18] },
    light: () => (run ? [[0, 0, 12, 0.95, 0.6], [0, -10, 10, 0.9, 0.5], [0, 8, 9, 0.85, 0.5]] : []) });
  const { put, fly, say, begin, later } = table;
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
  function yard(hour, mat = MAT) {
    ctx.clock(hour * 60);
    table.open();
    put('mat', tetKey('chieu-lon', ...mat.size), ...mat.at, { turn: Math.PI / 4 });
    put('broom', BROOM, ...BROOM_AT);
  }

  // The guests come one after the other, each with a small thing. The child greets each one with a touch or a press.
  function visit(list, lines, places, done) {
    run.guests = list.map((g) => ({ ...g, who: table.guest(g.id, g.look) }));
    run.greeted = new Set();
    run.talks = 1.8; // the first guest is at the mat before the first greeting
    for (const [i, g] of run.guests.entries()) {
      table.walk(g.who, g.from, g.at, 1.4 + i * 0.35, { to: g.face ?? LOOK });
      put(`gift${i}`, g.gift, ...g.from, { up: 2.2 });
      fly(`gift${i}`, g.at[0] * 0.86, g.at[1] + 1.2, { t: 1.4 + i * 0.35, up: 0.1, arc: 0 });
    }
    const left = () => run.guests.map((g, i) => ({ ...g, i })).filter((g) => !run.greeted.has(g.i));
    begin({
      key: 'greet', act: 'greet', icon: 'hand-give', show: () => left()[0] && `g${left()[0].i}`,
      spots: () => left().map((g) => ({ id: `g${g.i}`, who: g.who, u: g.at[0], v: g.at[1], up: 2, r: 2.8 })),
      // A touch on a guest is the greeting.
      pick(id) { this.press(id); return true; },
      press(id) {
        if (run.talks > 0) return; // one person talks at a time
        const i = Number(id.slice(1));
        const g = run.guests[i];
        run.greeted.add(i);
        run.talks = 1.1;
        table.step().idle = 0;
        const e = ent(g.who);
        if (e) e.cheer = { t: 0, hops: 1, wave: true, hop: 0.4 };
        say(lines[g.id], {}, g.who);
        fly(`gift${i}`, ...places(i), { t: 0.7, up: 0.08, arc: 2.5 });
        table.sound('tap');
        if (!left().length) later(2.6, () => { wait(); done(); });
      },
    });
  }
  function evening() {
    // The first picture of the youngest is the pot at three in the afternoon: their guests come before it (#228).
    yard(ctx.data.tet.hours[gradeOf(run.grade) === 0 ? 3 : 1], NIGHT_MAT);
    put('pot', potKey(0), ...POT);
    table.seat(PERSON, ...BESIDE.host, { to: LOOK });
    table.seat('hero', ...BESIDE.child, { to: LOOK });
    say(LINES.evening);
    visit(EVENING, LINES.gift.evening, (i) => EVENING[i].to, () => {
      say(LINES.night);
      later(2.2, () => { table.close(); ctx.open(workOf(1), { grade: run.grade }); });
    });
  }
  function morning() {
    yard(ctx.data.tet.hours[2]);
    put('rack', rackKey(4), ...RACK, { turn: Math.PI / 4 });
    say(LINES.morning);
    visit(MORNING, LINES.gift.morning, giftAt, () => {
      say(LINES.cut);
      later(2.2, () => { table.close(); ctx.open(workOf(2), { grade: run.grade }); });
    });
  }

  // ---------------------------------------------------------------- The last cake
  function last() {
    yard(ctx.data.tet.hours[2] + 1);
    run.guests = MORNING.map((g) => ({ ...g, who: table.guest(g.id, g.look) }));
    for (const g of run.guests) table.seat(g.who, ...g.at, { to: LOOK });
    put('cake', cakeKey(own()[0]), ...CAKE);
    const takers = TAKERS.map((id) => {
      const g = run.guests.find((x) => x.id === id);
      return { id, who: g?.who ?? id, at: g?.at ?? HOST };
    });
    let asked = 0;
    begin({
      key: 'last', act: 'give', icon: 'hand-give', ask: [LINES.who], askAt: 'cake', told: [LINES.help], show: () => adviceOf(run.sets),
      spots: () => [...takers.map((t) => ({ id: t.id, who: t.who, u: t.at[0], v: t.at[1], up: 2, r: 2.8, look: cakeKey(own()[0]) })), { id: 'cake', u: CAKE[0], v: CAKE[1], r: 2 }],
      // A finger pulls the cake to a person.
      pull(id, from, to) {
        const near = takers.map((t) => ({ t, d: Math.hypot(t.at[0] - to[0], (t.at[1] - 2 - to[1]) * 0.6) })).sort((a, b) => a.d - b.d)[0];
        if (id !== 'cake' || near.d > 4) return false;
        give(near.t);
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
    table.seat('hero', ...PAIR.child, { sit: false, to: PAIR.cake });
    table.walk(t.who, t.at, PAIR.other, 0.9, { sit: false, to: PAIR.cake }, () => {
      const e = ent(t.who);
      if (e) e.cheer = { t: 0, hops: 2, wave: true, hop: 0.5 };
      say(LINES.thanks[t.id], {}, t.who);
      fly('cake', PAIR.cake[0], PAIR.cake[1] - 1.6, { t: 0.4, up: 2.6, arc: 0.5 });
      ctx.cheer(PERSON, table.at(...PAIR.cake, 2), true);
    });
    later(3.6, () => {
      keep({ part: 0, sets: run.sets, last: t.id, done: dateOf(ctx.now()), day: ctx.day() });
      ctx.note('tet:last');
      put('long', LONG, 0, 11.4);
      ctx.note('tet:banh-tet');
      ctx.say(LINES.tetLong);
      ctx.show('tetNote', { cakes: own().length });
      ctx.finish(ID);
    });
  }

  return {
    person: () => PERSON,
    active: () => table.on(),
    sits: () => table.sits(),
    festive,
    // o: { grade }
    open({ grade = 1 } = {}) {
      if (table.on()) return table.sit();
      const kept = ctx.kept(ID);
      const part = partOf(kept);
      run = { grade, part, sets: (kept?.sets ?? 0) + (part ? 0 : 1), last: null, guests: [], greeted: new Set(), talks: 0 };
      start();
      return true;
    },
    after,
    // The child chose at the end of a part: go on, or another day.
    event(ev) {
      if (ev.type !== 'choice' || !run) return;
      if (ev.open === 'tet-go') start();
      else if (ev.open === 'tet-later') ctx.leave();
    },
    act: (add, reach) => table.act(add, reach),
    targets: () => table.targets(),
    marks: () => table.marks(),
    lights: () => table.lights(),
    sounds: () => (run ? { tet: true } : null),
    touch: (id, o) => table.touch(id, o),
    drag: (from, to) => table.drag(from, to),
    hand: () => table.hand(),
    help: () => table.wave(),
    tick(dt) {
      if (run?.talks > 0) run.talks -= dt;
      table.tick(dt);
      clock -= dt;
      if (clock > 0 || !ctx.data.tet) return;
      clock = LOOK_EACH;
      dress();
    },
    view: () => table.view(),
    covers: (p) => table.covers(p),
    seatLeft: () => table.seatLeft(),
    end(why) {
      if (why === 'away') { table.stand(); return; }
      if (run && workOf(run.part)) ctx.end(workOf(run.part));
      table.close();
      run = null;
      clock = 0;
    },
    state: () => (run ? { part: run.part, key: table.on() ? table.step()?.key ?? null : null, greeted: run.greeted.size, guests: run.guests.map((g) => g.who), last: run.last, helped: Boolean(table.step()?.helped), sits: table.sits(), chosen: table.chosen() } : null),
  };
}
