// The day of the offering (#225; docs/BANHCHUNG.md, "Part 2", 6 and 7). The child gives the small tray to the king. The
// king opens the leaves, tastes, and is silent. Lang Liêu tells of the rice, of his mother, and of the dream. Then the king
// asks the child how it was made, and the child shows it with the things of the four works, here in the yard: the test of
// the chapter. Each work helps as it always does, and none of them ends the story (the rule of #198). After the last one
// everybody eats, and the king says who will follow him. The child can stop after each part.
import { getEntity } from '../../core/world/state.js';
import { createTable } from '../../works/table.js';
import { matWork } from '../../works/mat.js';
import { tetKey } from '../../world/tetthings.js';
import { YARD, COURT, HILL_LIEU, KING, FEAST_PLACES, harder } from './host.js';

export const OFFER = 'dang-banh';
const KEEP = 'lang.offer';
const AT = Object.freeze({ child: [-4.4, 1.6], host: [4.4, 1.6], look: [0, -8], front: [0, 9], tray: [0, 5.6], king: [0, -9.2], gift: [0, 6] });
const VIEW = Object.freeze([[-8.4, -2], [8.4, -2], [0, -13, 5.4], [0, 8.4]]);
// While the king tastes and decides, the picture is close to him and to the heir.
const CLOSE = Object.freeze([[-6.6, -11], [6.6, -11], [0, -13, 6.6], [0, 1]]);
const SILENT = 3.4; // seconds with no music and no word
// The four things that the child shows, in the order of the making: { the work, how it opens, what the king says }.
const L = 'lang.king';
export const SHOWS = Object.freeze([
  { id: 'chon-gao', ask: `${L}.rice.ask`, good: `${L}.good.0`, open: (g) => ({ grade: g.grade, short: true }) },
  { id: 'goi-banh', ask: `${L}.wrap.ask`, good: `${L}.good.1`, open: (g) => ({ ...g, cakes: 1 }) },
  { id: 'noi-banh', ask: `${L}.pot.ask`, good: `${L}.good.2`, open: (g) => ({ grade: g.grade, short: true }) },
  { id: 'cat-banh', ask: `${L}.cut.ask`, good: null, open: (g) => ({ grade: g.grade }) },
]);
const LAST = SHOWS.length + 1; // the part of the choice
const BROTHERS = Object.freeze([['npc:brother-sea', 'lang.choice.sea'], ['npc:brother-hill', 'lang.choice.hill'], ['npc:brother-east', 'lang.choice.east']]);
const HOUR = 9.5;

export function createOffer(ctx) {
  let run = null;
  const table = createTable(ctx, { id: OFFER, person: HILL_LIEU, child: AT.child, host: AT.host, look: AT.look, centre: COURT, view: () => (run?.close ? CLOSE : VIEW), lamps: [[7.6, 7]], mat: { at: [0, 3.4], size: [16, 11] },
    light: [[0, 0, 13, 0.95, 0.6], [0, -12, 10, 0.9, 0.5]] });
  const { put, fly, say, begin, later, after } = table;
  const ent = (id) => getEntity(ctx.world(), id);
  const wait = (key = 'wait') => begin({ key, act: 'look', icon: 'look', spots: () => [], press: () => {} });
  const cheer = (id, hops = 1) => { const e = ent(id); if (e) e.cheer = { t: 0, hops, wave: true, hop: 0.4 }; };
  const lines = (list, then, gap = 3.2) => { const [now, ...rest] = list; if (!now) return then(); say(now[0], {}, now[1]); after(gap, () => lines(rest, then, gap)); };
  const keep = (part) => { run.part = part; ctx.keep(KEEP, { part }); };
  // What the child touches, or the button, for a thing that goes to a person.
  const hand = (key, thing, at, who, ask, then, icon = 'hand-give') => begin({
    key, act: 'give', icon, ask: [ask, {}, who.asks ?? HILL_LIEU], askAt: thing, told: [ask, {}, who.asks ?? HILL_LIEU], show: () => thing,
    spots: () => [{ id: thing, u: at[0], v: at[1], r: 2.4 }],
    goal: () => ({ id: 'to', who: who.id, u: who.at[0], v: who.at[1], up: 2, r: 3.6 }),
    press() { wait(); then(); },
  });

  // ---------------------------------------------------------------- The tray for the king
  function offer() {
    wait();
    put('tray', tetKey('mam', 0), ...AT.tray);
    lines([[`${L}.all`, KING], [`${L}.what`, KING]], () => hand('give', 'tray', AT.tray, { id: KING, at: AT.king }, `${L}.give`, () => {
      table.sound('pickup');
      fly('tray', ...AT.king, { t: 1, up: 0.6, arc: 2, then: taste });
    }));
  }
  function taste() {
    say(`${L}.taste`, {}, KING);
    run.close = true;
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
          lines([[`${L}.tell.rice`, HILL_LIEU], [`${L}.tell.mother`, HILL_LIEU], [`${L}.tell.dream`, HILL_LIEU], [`${L}.child`, KING]], () => { keep(1); run.close = false; show(); }, 3.8);
        });
      });
    });
  }

  // ---------------------------------------------------------------- The child shows how it was made
  function show() {
    const now = SHOWS[run.part - 1];
    if (!now) return choice();
    wait();
    say(now.ask, {}, KING);
    cheer(KING);
    after(2.6, () => {
      table.drop('tray', 'mat');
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
    for (const [id, p] of Object.entries(FEAST_PLACES)) table.seat(`npc:${id}`, ...p, { sit: false, to: [p[0] * 0.3, 0] });
    run.close = true;
    ctx.say('lang.choice.silent');
    table.sound('drum');
    run.hush = true;
    after(1.6, () => {
      run.hush = false;
      run.great = true;
      put('hat', tetKey('mu-long'), AT.king[0], AT.king[1], { up: 2.4 });
      lines([['lang.choice.s1', KING], ['lang.choice.s2', KING]], () => {
        fly('hat', ...AT.host, { t: 1.4, up: 3, arc: 3, then: () => {
          table.drop('hat');
          run.crowned = true;
          table.seat(HILL_LIEU, ...AT.host, { sit: false, to: AT.front });
          table.sound('win');
          table.sound('bronze');
          for (const id of [HILL_LIEU, 'hero', KING, ...YARD.people, 'npc:court-man', 'npc:court-boy', 'npc:brother-east']) cheer(id, 3);
          ctx.cheer(HILL_LIEU, table.at(...AT.host, 3), true);
        } });
        after(2.6, () => lines([['lang.choice.lieu', HILL_LIEU], ['lang.choice.brothers', KING], ...BROTHERS.map(([who, key]) => [key, who])], () => { run.close = false; gift(); }, 3.4));
      }, 3.6);
    });
  }
  // The seed rice for the paddy of bà.
  function gift() {
    put('gift', tetKey('thoc-giong'), ...AT.host, { up: 1 });
    fly('gift', ...AT.gift, { t: 0.8, up: 0.1, arc: 1.8, then: () => hand('gift', 'gift', AT.gift, { id: 'hero', at: AT.child }, 'lang.choice.gift.ask', () => {
      table.sound('pickup');
      fly('gift', ...AT.child, { t: 0.6, up: 1.4, arc: 1.4, then: () => table.drop('gift') });
      cheer('hero', 2);
      say('lang.choice.end');
      after(3, () => { const { done } = run; ctx.keep(KEEP, { part: 0 }); end(); done?.(); });
    }, 'hand-pick') });
  }
  function end() {
    if (run && SHOWS[run.part - 1]) ctx.end(SHOWS[run.part - 1].id);
    table.close();
    ctx.clock(null);
    run = null;
  }

  return matWork(table, {
    // o: { grade, done }
    open({ grade = 1, done = null } = {}) {
      // A child who went away comes back to the work that is open, and hears again what to do.
      if (table.rests() && SHOWS[run.part - 1]) return ctx.open(SHOWS[run.part - 1].id, {});
      if (table.on()) return table.again();
      run = { grade, done, part: Math.min(LAST, ctx.kept(KEEP)?.part ?? 0), hush: false, great: false, crowned: false, close: false };
      ctx.clock(HOUR * 60);
      table.open();
      if (run.part) show();
      else offer();
      return true;
    },
    after: shown,
    // The music of the feast, and no music while the king is silent.
    sounds: () => (run ? { tune: 'tet', hush: run.hush } : null),
    end(why) { if (why === 'away') table.stand(); else if (run) end(); },
    state: () => (run ? { part: run.part, key: table.step()?.key ?? null, sits: table.sits(), chosen: table.chosen(), crowned: run.crowned, helped: Boolean(table.step()?.helped) } : null),
  });
}
