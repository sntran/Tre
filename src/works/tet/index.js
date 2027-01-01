// Tết in the yard of bà (#223, docs/BANHCHUNG.md, "Part 1"): one afternoon, one night, and one morning. This work
// joins the three works of the cakes: the wrap, the pot, and the cut. Between them the village comes, and at the end
// the child gives the last cake to one person. From the first guest of the morning to the end, the guests and their
// gifts stay (#229). The child can stop after each part and go on there the next time.
// A story can end in this yard (#235): then the child wraps one cake and shows it to bà, the night has the next level of
// the torch, one more guest comes in the morning, and the cut is the last work (story, see open).
import { getEntity, removeEntity } from '../../core/world/state.js';
import { dateOf, seasonOf } from '../../core/tet.js';
import { createTable } from '../table.js';
import { PERSON, NGHE, CENTRE, LAST, CHILD, HOST, LOOK, VIEW, MAT, EVENING, MORNING, PAIRS, EATERS, BOWLS, PLAYERS, NGHE_AT, POT, BESIDE, giftAt, RACK, CAKE, RED, PAIR, BROOM as BROOM_AT, LAMPS, NIGHT_LAMPS, TEACH, COME, LATE, DAWN_END, LINES } from './data.js';
import { MAT as NIGHT_MAT, VIEW as NIGHT_VIEW } from '../noi-banh/data.js';
import { MAT as WIDE } from '../cat-banh/view.js';
import { gradeOf } from '../noi-banh/rules.js';
import { tetKey } from '../../world/tetthings.js';
import { potKey, cakeKey, rackKey, ribbon, LONG, BROOM } from './view.js';
import { partOf, nextOf, workOf, TAKERS, adviceOf } from './rules.js';

const ID = 'tet';
const LOOK_EACH = 2; // seconds between two looks at the ribbons and the lamps of the village
const GREET = 2.8; // seconds after a greeting: the person speaks, and the child can touch the other one
const QUICK = 0.35; // seconds: two touches of one finger are one greeting

export function createTet(ctx) {
  let run = null;
  let clock = 0;
  const table = createTable(ctx, { id: ID, person: PERSON, child: CHILD, host: HOST, look: LOOK, centre: CENTRE, view: () => (run?.part === 1 ? NIGHT_VIEW : VIEW), lamps: LAMPS,
    room: { u: [-11, 11], v: [-20, 18] }, extras,
    light: () => (run ? [[0, 0, 12, 0.95, 0.6], [0, -10, 10, 0.9, 0.5], [0, 8, 9, 0.85, 0.5]] : []) });
  const { put, fly, say, begin, wait, later, after: said } = table;
  const ent = (id) => getEntity(ctx.world(), id);
  const keep = (v) => ctx.keep(ID, v);
  const own = () => ctx.kept('goi-banh')?.cakes ?? [];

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
    if (run.story?.short) again();
    else if (run.part === 0 && run.story) teach();
    else if (run.part === 0) {
      ctx.clock(ctx.data.tet.hours[0] * 60);
      openPart();
    } else if (run.part === 1) evening();
    else if (run.part === 2) morning();
    else last();
  }
  // The work of this part has the child now.
  const openPart = (o = {}) => { run.sub = true; ctx.open(workOf(run.part), { grade: run.grade, ...o }); };
  // A part is done. The save keeps the next one, and bà asks the child: go on, or another day.
  function after(id) {
    if (!run || id !== workOf(run.part)) return false;
    ctx.end(id);
    run.sub = false;
    run.part = nextOf(run.part);
    if (run.story) run.story.on(run.part);
    else keep({ part: run.part, sets: run.sets });
    ctx.note(['tet:banh-chung', 'tet:night'][run.part - 1]);
    if (run.part === LAST) everybody(run.story ? over : last);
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
    const red = run.red && table.thing('red');
    if (red && !red.fly) list.push({ id: 'red', u: red.u, v: red.v, r: 1.4, still: true, touch: () => openRed() });
    if (run.free) {
      list.push({ id: 'host', u: HOST[0], v: HOST[1], up: 2, r: 2.6, still: true, touch: toHost });
      for (const kid of kids()) list.push({ id: `kid:${kid.id}`, u: kid.at[0], v: kid.at[1], up: 2, r: 2.2, still: true, touch: playCourt });
    }
    return list;
  }
  // Bà in the free play: the choice at the end of the practice, or the day that begins after the morning of a story.
  function toHost() {
    if (!run.story) { ctx.talk('grandma.tet.end'); return; }
    say(LINES.day);
    said(0.3, close);
  }
  // "Ra chơi lò cò với tớ đi!" is the true game of the village (#235): the children run to their court, and the child too.
  const playCourt = () => { if (run.story) close(); ctx.visit('nhay-lo-co'); };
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
  // The hour of the sky never goes back over a night: a child who stopped in the evening has the next morning.
  function yard(hour) {
    const now = (ctx.world().clock.minutes % 1440) / 60;
    ctx.clock((hour < DAWN_END && now > hour + 1 ? hour + 24 : hour) * 60);
    table.open();
  }

  // ---------------------------------------------------------------- The evening and the end of a story (#235)
  // Bà has the leaves ready. The child learned the cake far away, and shows it to her.
  function teach() {
    yard(ctx.data.tet.hours[0]);
    put('mat', tetKey('chieu-lon', ...TEACH.mat.size), ...TEACH.mat.at, { turn: Math.PI / 4 });
    for (const [id, look, u, v] of TEACH.things) put(id, look, u, v);
    table.seat('hero', ...TEACH.child, { to: LOOK });
    table.seat(PERSON, ...TEACH.host, { to: LOOK });
    table.seat(NGHE, ...TEACH.nghe, { sit: false, to: LOOK });
    wait();
    say(ctx.kept(ID)?.done ? LINES.teach : LINES.learn);
    said(3.2, () => { table.close(); openPart({ cakes: 1 }); });
  }
  // One more guest comes (run.story.guest: { id, look, from, at, bowl, gift, page (the picture in the red paper), lines }). He sits down as a child of the
  // house, and holds out the red paper in both hands. The child takes it.
  function guestComes(then) {
    const g = run.story.guest;
    wait();
    say(g.lines.see, {}, run.guests.at(-1)?.who ?? PERSON);
    table.sound('water');
    const who = table.guest(g.id, g.look);
    run.guests.push({ ...g, who });
    table.walk(who, g.from, g.at, COME, { to: LOOK });
    said(COME, () => {
      say(g.lines.come, {}, who);
      said(0.6, () => {
        const [u, v] = [g.at[0] - 1.5, g.at[1] + 1.3];
        table.hands(who);
        put('red', g.gift, u, v, { up: 2.3 });
        begin({
          key: 'red', act: 'take', icon: 'hand-pick', one: true, ask: [LINES.both], askAt: 'red', show: () => 'red',
          spots: () => [{ id: 'red', u, v, up: 2.3, r: 2.4 }, { id: 'giver', who, u: g.at[0], v: g.at[1], up: 2, r: 2.2 }],
          goal: () => ({ id: 'to', who: 'hero', u: CHILD[0], v: CHILD[1], up: 2, r: 3.4 }),
          pick() { this.press(); return true; },
          press() {
            wait();
            table.hands(who, false);
            table.hands('hero');
            table.sound('win');
            fly('red', CHILD[0] + 1.2, CHILD[1] + 1.4, { t: 0.7, up: 2.1, arc: 1.6 });
            say(g.lines.wish, {}, who);
            said(1.2, () => redPart(g, who, then));
          },
        });
      });
    });
  }
  // The red paper opens with a touch (#237: "I stand right on my lì xì and it won't open. That makes me sad."): a picture of
  // the guest with the cake of this child, and a wish. It lies beside the child after that, and opens again at each touch.
  function redPart(g, who, then) {
    say(g.lines.open, {}, who);
    begin({
      key: 'red-open', act: 'open', icon: 'hand-pick', one: true, any: true, ask: [g.lines.open, {}, who], show: () => 'red',
      spots: () => [{ id: 'red', u: CHILD[0] + 1.2, v: CHILD[1] + 1.4, up: 2.1, r: 3 }],
      pick() { this.press(); return true; },
      press() {
        wait();
        table.hands('hero', false);
        run.red = g.page;
        openRed();
        fly('red', ...RED, { t: 0.5, up: 0.08, arc: 1 });
        said(0.6, then);
      },
    });
  }
  function openRed() {
    table.sound('rustle');
    run.story.red?.();
    ctx.show('storyEnd', { story: run.red, bamboo: false });
  }
  // The child had the morning of Tết with bà in these days: only the guest comes, all eat, and the story is over.
  function again() {
    run.part = LAST;
    morningMat(ctx.data.tet.hours[2] + 1);
    put('cake', cakeKey(own()[0]), ...CAKE);
    say(LINES.again);
    said(0.8, () => guestComes(() => begin({
      key: 'eat', act: 'eat', icon: 'hand-give', one: true, ask: [LINES.eat], askAt: 'cake', show: () => 'cake', any: true,
      spots: () => [{ id: 'cake', u: CAKE[0], v: CAKE[1], r: 2.8 }],
      pick() { this.press(); return true; },
      press() {
        wait();
        table.drop('cake');
        put('tray', tetKey('mam', 1), ...CAKE);
        for (const who of [PERSON, 'hero', ...run.guests.map((g) => g.who)]) table.eat(who, []);
        said(3, over);
      },
    })));
  }
  // After the cut a second cake is open already, and it goes around: each person has a piece in the hands, and all eat (#237:
  // "They brought presents and no cake, poor people.").
  const IN_HANDS = { far: 1.3, up: 1.05 }; // before the chest of a person who sits
  const PASS = 0.18; // seconds between two pieces
  function everybody(then) {
    if (table.rests()) table.sit();
    for (const g of run.guests) table.seat(g.who, ...g.at, { to: LOOK });
    table.seat(PERSON, ...HOST, { to: LOOK });
    wait();
    const all = [...run.guests.map((g) => [g.who, g.at]), [PERSON, HOST], ['hero', CHILD]];
    const near = (at) => { const [u, v] = [LOOK[0] - at[0], LOOK[1] - at[1]]; const d = Math.hypot(u, v) || 1; return [at[0] + (u / d) * IN_HANDS.far, at[1] + (v / d) * IN_HANDS.far]; };
    const row = Math.ceil(Math.sqrt(all.length));
    for (const k of all.keys()) {
      const [x, z] = [(k % row) - (row - 1) / 2, Math.floor(k / row) - (row - 1) / 2].map((n) => n * 1.5);
      put(`bit${k}`, tetKey('mieng-tay'), CAKE[0] + (x - z) * Math.SQRT1_2, CAKE[1] + (x + z) * Math.SQRT1_2, { up: 0.1 });
    }
    run.fed = 0;
    say(LINES.more);
    for (const [k, [who, at]] of all.entries()) later(0.9 + k * PASS, () => fly(`bit${k}`, ...near(at), { t: 0.5, up: IN_HANDS.up, arc: 2.5, then: () => { table.hands(who); table.sound('plank-down'); run.fed += 1; } }));
    const there = 0.9 + all.length * PASS + 1.6;
    later(there, () => { for (const [k, [who]] of all.entries()) { table.hands(who, false); table.eat(who, [{ id: `bit${k}`, bit: tetKey('mieng-tay', 1) }]); } });
    said(there + 2.8, then);
  }
  // The story is over: everybody is glad, the page of the end comes, and then the child plays in the yard.
  function over() {
    if (table.rests()) table.sit();
    for (const g of run.guests) table.seat(g.who, ...g.at, { to: LOOK });
    wait();
    for (const who of [PERSON, ...run.guests.map((g) => g.who)]) { const e = ent(who); if (e) e.cheer = { t: 0, hops: 2, wave: true, hop: 0.4 }; }
    ctx.cheer(PERSON, table.at(...CAKE, 2), true);
    say(LINES.year);
    said(2.4, () => {
      // This was the Tết of this year: bà asks for no second one (#235).
      keep({ part: 0, done: dateOf(ctx.now()), day: ctx.day() });
      const { done } = run.story;
      done();
      later(0.4, free);
    });
  }
  // The yard of a story is an evening and a morning of the village: the day goes on from this hour.
  function close() {
    if (!run) return;
    if (run.sub) ctx.end(workOf(run.part));
    table.close();
    run = null;
    clock = 0;
    ctx.clock(null);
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
      key: 'greet', act: 'greet', icon: 'hand-give', one: true, show: () => (left().length ? `g${left()[0]}` : null),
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
      said(2.2, () => { table.close(); openPart({ next: Boolean(run.story) }); });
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
    visit(MORNING, PAIRS, LINES.gift.morning, giftAt, () => (run.story ? guestComes(cut) : cut()));
  }
  function cut() {
    say(LINES.cut);
    said(2.2, () => {
      table.drop('rack');
      table.rest();
      openPart({ company: company(), tet: Boolean(run.story) });
    });
  }
  // The people of the cut are people of this group.
  function company() {
    const of = (id) => run.guests.find((g) => g.id === id);
    const more = run.story?.guest;
    return {
      view: VIEW, look: LOOK, nghe: NGHE_AT, thanks: more ? { [more.id]: more.lines.thanks } : {},
      seats: [{ id: 'hero', who: 'hero', at: CHILD, bowl: BOWLS.child }, { id: PERSON, who: PERSON, at: HOST, bowl: BOWLS.host }, ...[...(more ? [more.id] : []), ...EATERS].map(of).map(({ id, who, at, bowl }) => ({ id, who, at, bowl }))],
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
      choices: () => takers.map((t) => ({ who: t.who })),
      // Only the child knows for whom the cake is.
      press(id) {
        if (id === 'cake') { table.ask(); return; }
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
  // The guests and the gifts stay, the child can walk and ride Nghé, and two children hop and call to the lò cò. A touch
  // on one of them, or a press near them, starts the true game (#235: the squares on the mat were only a picture). A touch
  // on bà, or a press near her, brings her talk again.
  const HOPS = 2.4; // seconds between two hops of the children
  const AWAY = 26; // half blocks from the mat: the child went away, and the morning of the story is over
  function free() {
    if (run.free) return;
    run.free = { hop: 0, n: 0, late: false };
    for (const id of ['cake', 'long', 'tray']) table.drop(id);
    for (const g of run.guests) table.seat(g.who, ...g.at, { to: LOOK });
    table.seat(PERSON, ...HOST, { to: LOOK });
    table.rise(NGHE);
    table.rest({ free: true });
    say(LINES.free);
    said(1, () => { const kid = run?.free && kids()[0]; if (kid) say(LINES.play, {}, kid.who); });
  }
  // Night comes while the child still plays: bà calls one time, and the guests go home (#236). The child can stay.
  function goHome() {
    run.free.late = true;
    say(LINES.late);
    for (const [i, g] of run.guests.entries()) later(0.8 + i * 0.35, () => { if (run?.free) table.leave(g.who, g.at, g.from ?? [g.at[0] * 2, g.at[1]], 2.2); });
  }
  const night = () => { const h = (ctx.world().clock.minutes % 1440) / 60; return h >= LATE[0] || h < LATE[1]; };
  const kids = () => run.free.late ? [] : PLAYERS.map((i) => run.guests.find((g) => g.id === MORNING[i].id)).filter(Boolean);
  // The two children stand beside the mat and hop, one after the other.
  function freeOn(dt) {
    if (run.story) {
      const [u, v] = table.place({ x: ctx.hero().position.x, z: ctx.hero().position.z });
      if (Math.hypot(u, v) > AWAY) { close(); return; }
    }
    if (!run.free.late && night() && !ctx.voice()) goHome();
    run.free.hop -= dt;
    if (run.free.hop > 0 || !kids().length) return;
    run.free.hop = HOPS;
    const kid = kids()[run.free.n++ % kids().length];
    table.seat(kid.who, ...kid.at, { sit: false, to: LOOK });
    const e = ent(kid.who);
    if (e) e.cheer = { t: 0, hops: 2, wave: true, hop: 0.6 };
  }

  return {
    person: () => PERSON,
    active: () => table.on(),
    sits: () => table.sits(),
    festive,
    // o: { grade, story }. story: the end of a story in this yard (#235): { part (0 to 2), guest (see guestComes), short
    // (only the guest comes), on(part): a part is done, done(): the story is over, red(): the red paper
    // is open }.
    open({ grade = 1, story = null } = {}) {
      // A child who went away from a part comes back to it.
      if (run?.story && run.sub) return ctx.open(workOf(run.part), { grade: run.grade });
      if (table.on()) return table.again();
      const kept = story ?? ctx.kept(ID);
      const part = partOf(kept);
      if (!story && !part) keep({ rice: null }); // the new rice goes into these cakes (#235)
      run = { story, grade, part, sets: (kept?.sets ?? 0) + (part ? 0 : 1), last: null, guests: [], greeted: new Set(), talks: 0, done: null, free: null, gifts: false, red: null, fed: 0 };
      start();
      return true;
    },
    after,
    // The child chose at the end of a part: go on, or another day.
    event(ev) {
      if (ev.type !== 'choice' || !run) return;
      if (ev.open === 'tet-go') start();
      else if (ev.open === 'tet-later') { if (run.story) close(); else ctx.leave(); }
      else if (ev.open === 'tet-again') {
        // "Gói nữa bà ơi!": a new evening from the first leaf.
        const { grade } = run;
        this.end('done');
        this.open({ grade });
      }
    },
    act(add, reach) {
      if (run?.free) {
        add({ act: 'talk', icon: 'talk', target: PERSON, at: table.at(HOST[0], HOST[1] + 2.5), rank: 1, run: toHost }, reach + 1.5);
        for (const kid of kids()) add({ act: 'play', icon: 'talk', target: kid.who, at: table.at(...kid.at), rank: 1, run: playCourt }, reach + 1.5);
      }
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
    glows: () => table.glows(),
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
      if (run?.story) { close(); return; }
      if (run && workOf(run.part)) ctx.end(workOf(run.part));
      table.close();
      run = null;
      clock = 0;
    },
    state: () => (run ? { lies: table.step()?.key === 'last' ? [{ id: 'cake', u: CAKE[0], v: CAKE[1] }, ...MORNING.map((_, i) => ({ id: `gift${i}`, u: giftAt(i)[0], v: giftAt(i)[1] }))] : [], part: run.part, key: table.on() ? table.step()?.key ?? null : null, greeted: run.greeted.size, fed: run.fed, red: Boolean(run.red), guests: run.guests.map((g) => g.who), last: run.last, free: Boolean(run.free), helped: Boolean(table.step()?.helped), sits: table.sits(), chosen: table.chosen() } : null),
  };
}
