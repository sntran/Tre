// The day of the offering (#225; docs/BANHCHUNG.md, "Part 2", 6 and 7). The child gives the small tray to the king. The
// king opens the leaves, tastes, and is silent. Lang Liêu tells of the rice, of his mother, and of the dream. Then the king
// asks the child how it was made, and the child shows it with the things of the four works, here in the yard: the test of
// the chapter. Each work helps as it always does, and none of them ends the story (the rule of #198). After the last one
// everybody eats, and the king says who will follow him. The child can stop after each part.
import { getEntity } from '../../core/world/state.js';
import { createTable } from '../../works/table.js';
import { matWork } from '../../works/mat.js';
import { tetKey } from '../../world/tetthings.js';
import { YARD, COURT, BESIDE, HILL_LIEU, KING, FEAST_PLACES, DISHES, harder } from './host.js';

export const OFFER = 'dang-banh';
export const KEEP = 'lang.offer';
// The two sit a little turned, so that one sees their faces (#234). drum: the bronze drum of the child; up: over its skin.
const AT = Object.freeze({ child: [-4.4, 1.6], host: [4.4, 1.6], look: [0, 8], front: [0, 9], tray: [0, 5.6], king: [0, -9.2], hat: [0, -11.4], gift: [0, 6], drum: [-1.2, 4.6], stick: [-2.1, 4], up: 2.3 });
// The king is always whole in the picture, from his feathers to his feet (TALL: half blocks), with the one he speaks to.
// GREAT: the crown, with all the people who see it.
const TALL = 8.4;
const VIEW = Object.freeze([[-8.4, -2], [8.4, -2], [0, -13, TALL], [0, 8.4]]);
const TALK = Object.freeze([[-6.4, 2], [6.4, 2], [0, -13, TALL], [0, 6]]);
const GREAT = Object.freeze([[-9.8, -12], [9.8, -12], [0, -13, TALL], [0, 6]]);
const SILENT = 3.4; // seconds with no music and no word
// The four things that the child shows, in the order of the making: { the work, how it opens, what the king says }.
const L = 'lang.king';
export const SHOWS = Object.freeze([
  { id: 'chon-gao', ask: `${L}.rice.ask`, good: `${L}.good.0`, open: (g) => ({ grade: g.grade, short: true }) },
  { id: 'goi-banh', ask: `${L}.wrap.ask`, good: `${L}.good.1`, open: (g) => ({ ...g, cakes: 1 }) },
  { id: 'noi-banh', ask: `${L}.pot.ask`, good: `${L}.good.2`, open: (g) => ({ grade: g.grade, short: true }) },
  { id: 'cat-banh', ask: `${L}.cut.ask`, good: null, open: (g) => ({ grade: g.grade }) },
]);
// The seven who are in the picture of the crown (#234): the two friends, the king, the brothers, and a girl. The others
// stand there again after it.
const AWAY = Object.freeze(['npc:king-guard', 'npc:court-lady', 'npc:court-old', 'npc:court-man', 'npc:court-boy']);
const SHOUTER = 'npc:brother-hill'; // his bubble has the one voice of all the people
// What all the people answer to a beat of the drum, in turn. A word of the king that needs its own answer has it here.
const SHOUTS = Object.freeze([0, 1, 2].map((i) => `${L}.shout.${i}`));
const ANSWERS = Object.freeze({ 'lang.choice.s2': 2, 'lang.choice.brothers': 2 });
const LAST = SHOWS.length + 1; // the part of the choice
const BROTHERS = Object.freeze([['npc:brother-sea', 'lang.choice.sea'], ['npc:brother-hill', 'lang.choice.hill'], ['npc:brother-east', 'lang.choice.east']]);
const HOUR = 9.5;

export function createOffer(ctx) {
  let run = null;
  const table = createTable(ctx, { id: OFFER, person: HILL_LIEU, child: AT.child, host: AT.host, look: AT.look, centre: COURT, view: () => run?.view ?? VIEW, lamps: [[7.6, 7]], mat: { at: [0, 3.4], size: [16, 11] },
    light: [[0, 0, 13, 0.95, 0.6], [0, -12, 10, 0.9, 0.5]] });
  const { put, fly, say, begin, wait, later, after } = table;
  const ent = (id) => getEntity(ctx.world(), id);
  const cheer = (id, hops = 1) => { const e = ent(id); if (e) e.cheer = { t: 0, hops, wave: true, hop: 0.4 }; };
  const both = () => [...new Set([...Object.keys(FEAST_PLACES).map((id) => `npc:${id}`).filter((id) => !run.great || !AWAY.includes(id)), 'hero', HILL_LIEU])];
  const lines = (list, then, gap = 3.2) => { const [now, ...rest] = list; if (!now) return then(); say(now[0], {}, now[1]); after(gap, () => lines(rest, then, gap)); };
  const keep = (part) => { run.part = part; ctx.keep(KEEP, { part }); };
  // What the child touches, or the button, for a thing that goes to a person.
  const hand = (key, thing, at, who, ask, then, icon = 'hand-give') => begin({
    key, act: 'give', icon, one: true, ask: [ask, {}, who.asks ?? HILL_LIEU], askAt: thing, told: [ask, {}, who.asks ?? HILL_LIEU], show: () => thing,
    spots: () => [{ id: thing, u: at[0], v: at[1], r: 2.4 }],
    goal: () => ({ id: 'to', who: who.id, u: who.at[0], v: who.at[1], up: 2, r: 3.6 }),
    press() { wait(); then(); },
  });

  // ---------------------------------------------------------------- The long talk, with the drum
  // The child holds the stick of a bronze drum (#234: two children got bored while the grown people spoke). After each
  // thing that somebody says, one press is one beat, and all the people answer with one voice. Nothing waits for it, and
  // no press is wrong: a beat more is only a beat.
  const BEAT = 0.16; // seconds down, and up again
  const HEAR = 1.7; // seconds: the answer of the people comes before the next word
  function drumming(list, then, gap = 3.2) {
    put('drum', tetKey('trong'), ...AT.drum, { turn: Math.PI / 4 });
    put('stick', tetKey('dui'), ...AT.stick, { up: AT.up + 0.9 });
    table.hands('hero');
    let talk = null; // the word that the people did not answer yet
    let heard = -Infinity; // when they answered last
    let n = 0;
    let t = 0;
    run.clock = (dt) => { t += dt; };
    const beat = () => {
      run.beats += 1;
      table.sound('bronze');
      fly('stick', ...AT.drum, { t: BEAT, up: AT.up, arc: 0.1, then: () => fly('stick', ...AT.stick, { t: BEAT, up: AT.up + 0.9, arc: 0.1 }) });
      for (const id of both()) if (id !== 'hero' && id !== KING) { const e = ent(id); if (e && !e.cheer) e.cheer = { t: 0, hops: 1, wave: false, hop: 0.35 }; }
      if (!talk) return;
      const key = SHOUTS[ANSWERS[talk] ?? n++ % SHOUTS.length];
      talk = null;
      heard = Infinity;
      // The voice of the king ends first: one voice at a time.
      after(0.2, () => { heard = t; table.sound('win'); for (const id of both()) cheer(id); say(key, {}, SHOUTER); });
    };
    begin({ key: 'drum', act: 'drum', icon: 'drum', one: true, spots: () => [{ id: 'drum', u: AT.drum[0], v: AT.drum[1], up: AT.up, r: 2.2, fixed: true }], press: beat });
    const next = (rest) => {
      // The people are still answering.
      if (t < heard + HEAR) return after(0.3, () => next(rest));
      const [now, ...more] = rest;
      if (!now) {
        table.hands('hero', false);
        table.drop('drum');
        table.drop('stick');
        run.clock = null;
        wait();
        return then();
      }
      talk = now[0];
      say(now[0], {}, now[1]);
      now[2]?.();
      return after(gap, () => next(more));
    };
    next(list);
  }

  // ---------------------------------------------------------------- The tray for the king
  // The dishes of the brothers stand there while the king looks at them, and not while the child works on the mat.
  const dishes = (on) => DISHES.forEach((_, i) => { const e = ent(`lang:dish${i}`); if (e) { if (on) delete e.hidden; else e.hidden = true; } });
  const crowd = (on) => AWAY.forEach((id) => { const e = ent(id); if (e) { if (on) delete e.hidden; else e.hidden = true; } });
  // Each person of the feast has the own place, and keeps it.
  const stand = () => { for (const [id, p] of Object.entries(FEAST_PLACES)) if (!run.great || !AWAY.includes(`npc:${id}`)) table.seat(`npc:${id}`, ...p, { sit: false, to: [p[0] * 0.3, 0] }); };
  function offer() {
    wait();
    stand();
    run.view = TALK;
    // The tray stands beside Lang Liêu until the king asks for it (#237).
    put('tray', tetKey('mam', 0), ...BESIDE.tray, { turn: Math.PI / 4 });
    lines([[`${L}.all`, KING], [`${L}.what`, KING]], () => { run.view = null; fly('tray', ...AT.tray, { t: 0.6, up: 0, arc: 1 }); hand('give', 'tray', AT.tray, { id: KING, at: AT.king }, `${L}.give`, () => {
      table.sound('pickup');
      fly('tray', ...AT.king, { t: 1, up: 0.6, arc: 2, then: taste });
    }); });
  }
  function taste() {
    say(`${L}.taste`, {}, KING);
    run.view = TALK;
    after(2.2, () => {
      table.sound('rustle');
      table.change('tray', tetKey('mam', 1));
      later(1.4, () => {
        // The king eats a bite, and nobody says a word. The music stops too.
        run.hush = true;
        const e = ent(KING);
        if (e) e.act = 'eat';
        table.sound('peck');
        later(1.4, () => { table.sound('peck'); if (e) delete e.act; });
        later(1.4 + SILENT, () => {
          run.hush = false;
          cheer(KING);
          table.sound('win');
          ctx.cheer(KING, table.at(...AT.king, 3), false);
          lines([[`${L}.drum`, KING]], () => drumming([[`${L}.tell.rice`, HILL_LIEU], [`${L}.tell.mother`, HILL_LIEU], [`${L}.tell.dream`, HILL_LIEU], [`${L}.child`, KING]], () => { keep(1); show(); }), 2.6);
        });
      });
    });
  }

  // ---------------------------------------------------------------- The child shows how it was made
  function show() {
    const now = SHOWS[run.part - 1];
    if (!now) return choice();
    wait();
    run.view = TALK;
    say(now.ask, {}, KING);
    cheer(KING);
    after(2.6, () => {
      table.drop('tray', 'mat');
      dishes(false);
      run.view = null;
      table.rest();
      ctx.open(now.id, { ...now.open(harder(run.grade)), host: YARD });
    });
  }
  // One of the four is done: the king nods, and asks for the next one.
  function shown(id) {
    const now = run && SHOWS[run.part - 1];
    if (!now || now.id !== id || !table.rests()) return false;
    ctx.end(id);
    keep(run.part + 1);
    ctx.clock(HOUR * 60);
    table.sit();
    put('mat', tetKey('chieu-lon', 16, 11), 0, 3.4, { turn: Math.PI / 4 });
    wait();
    if (now.good) lines([[now.good, KING]], show);
    else show();
    return true;
  }

  // ---------------------------------------------------------------- The choice of the king
  function choice() {
    wait('choice');
    // After the cut each person goes back to the own place, so that nobody stands before the king.
    run.great = true;
    stand();
    crowd(false);
    dishes(true);
    run.view = GREAT;
    ctx.say('lang.choice.silent');
    table.sound('drum');
    run.hush = true;
    // The box of the narrator closes before the king speaks: one voice at a time (#234: two boxes spoke together).
    const read = () => (ctx.busy() ? later(0.3, read) : after(0.6, speaks));
    later(0.6, read);
  }
  function speaks() {
    run.hush = false;
    // He holds it out before him.
    table.hands(KING);
    put('hat', tetKey('mu-long'), ...AT.hat, { up: 2.5 });
    const crown = () => later(1.2, () => table.hands(KING, false) ?? fly('hat', ...AT.host, { t: 1.4, up: 3, arc: 3, then: () => {
      table.drop('hat');
      run.crowned = true;
      ent(HILL_LIEU).look = 'lang-lieu-king';
      table.seat(HILL_LIEU, ...AT.host, { sit: false, to: AT.front });
      table.sound('win');
      for (const id of both()) cheer(id, 3);
      ctx.cheer(HILL_LIEU, table.at(...AT.host, 3), true);
    } }));
    drumming([['lang.choice.s1', KING], ['lang.choice.s2', KING, crown], ['lang.choice.lieu', HILL_LIEU], ['lang.choice.brothers', KING], ...BROTHERS.map(([who, key]) => [key, who])], () => { run.view = null; gift(); }, 3.4);
  }
  // The seed rice for the paddy of bà.
  function gift() {
    put('gift', tetKey('thoc-giong'), ...AT.host, { up: 1 });
    fly('gift', ...AT.gift, { t: 0.8, up: 0.1, arc: 1.8, then: () => hand('gift', 'gift', AT.gift, { id: 'hero', at: AT.child }, 'lang.choice.gift.ask', () => {
      table.sound('pickup');
      // Before the knees of the child, and never before the face (#236).
      fly('gift', AT.child[0] + 2.2, AT.child[1] + 1.6, { t: 0.6, up: 0.1, arc: 0.6 });
      cheer('hero', 2);
      say('lang.choice.end');
      after(3, () => { const { done } = run; ctx.keep(KEEP, { part: 0 }); end(); done?.(); });
    }, 'hand-pick') });
  }
  function end() {
    if (run && SHOWS[run.part - 1]) ctx.end(SHOWS[run.part - 1].id);
    table.close();
    dishes(true);
    crowd(true);
    ctx.clock(null);
    run = null;
  }

  return matWork(table, {
    // o: { grade, done }
    open({ grade = 1, done = null } = {}) {
      // A child who went away comes back to the work that is open, and hears again what to do.
      if (table.rests() && SHOWS[run.part - 1]) return ctx.open(SHOWS[run.part - 1].id, {});
      if (table.on()) return table.again();
      run = { grade, done, part: Math.min(LAST, ctx.kept(KEEP)?.part ?? 0), hush: false, great: false, crowned: false, view: null, clock: null, beats: 0 };
      ctx.clock(HOUR * 60);
      table.open();
      if (run.part) show();
      else offer();
      return true;
    },
    after: shown,
    tick(dt) { table.tick(dt); run?.clock?.(dt); if (run?.great) crowd(false); },
    // The music of the feast, and no music while the king is silent.
    sounds: () => (run ? { tune: 'tet', hush: run.hush } : null),
    end(why) { if (why === 'away') table.stand(); else if (run) end(); },
    state: () => (run ? { part: run.part, key: table.step()?.key ?? null, sits: table.sits(), chosen: table.chosen(), crowned: run.crowned, beats: run.beats, helped: Boolean(table.step()?.helped) } : null),
  });
}
