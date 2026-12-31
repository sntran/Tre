// Home for Tết (#225): the evening of the child with bà. A child who did the first part hears that it is the turn of the
// child to teach. The two wrap one cake, all eat, and the bamboo of the title screen grows one section in the yard.
import { getEntity } from '../../core/world/state.js';
import { bambooSections } from '../../core/bamboo.js';
import { createTable } from '../../works/table.js';
import { matWork } from '../../works/mat.js';
import { tetKey } from '../../world/tetthings.js';
import { CENTRE } from '../../works/place.js';

export const HOME = 'tet-ve';
const BA = 'npc:grandma';
const NGHE = 'friend:nghe';
const WRAP = 'goi-banh';
const AT = Object.freeze({ child: [-4.8, 2.4], host: [4.8, 2.4], nghe: [-7, 8], look: [0, 9], cake: [0, 6.6], bamboo: [0, -4.6] });
const TALL = 8; // half blocks: the bamboo with its new section
const VIEW = Object.freeze([[-8, 0], [8, 0], [0, -4.6, 9.5], [0, 10]]);
const HOUR = 17.2;
const L = 'lang.home';

export function createHome(ctx) {
  let run = null;
  const table = createTable(ctx, { id: HOME, person: BA, child: AT.child, host: AT.host, look: AT.look, centre: CENTRE, view: VIEW, lamps: [[7.4, 8.6]], mat: { at: [0, 4.6], size: [16, 11] },
    light: [[0, 1, 12, 0.95, 0.6], [0, -6, 9, 0.9, 0.5]] });
  const { put, fly, say, begin, later, after } = table;
  const cheer = (id, hops = 1) => { const e = getEntity(ctx.world(), id); if (e) e.cheer = { t: 0, hops, wave: true, hop: 0.4 }; };
  const wait = (key = 'wait') => begin({ key, act: 'look', icon: 'look', spots: () => [], press: () => {} });

  function start() {
    table.open();
    table.seat(NGHE, ...AT.nghe, { sit: false, to: AT.look });
    wait();
    // A child who did the evening of Tết with bà before is the teacher now.
    say(ctx.kept('tet')?.done ? `${L}.teach` : `${L}.new`);
    after(3.2, () => { table.drop('mat'); table.rest(); ctx.open(WRAP, { grade: run.grade, cakes: 1 }); });
  }
  function wrapped(id) {
    if (!run || id !== WRAP || !table.rests()) return false;
    ctx.end(id);
    table.sit();
    put('mat', tetKey('chieu-lon', 16, 11), 0, 4.6, { turn: Math.PI / 4 });
    table.seat(NGHE, ...AT.nghe, { sit: false, to: AT.look });
    put('cake', tetKey('mam', 1), ...AT.cake);
    begin({
      key: 'eat', act: 'eat', icon: 'hand-give', ask: `${L}.eat`, askAt: 'cake', told: `${L}.eat`, show: () => 'cake', any: true,
      spots: () => [{ id: 'cake', u: AT.cake[0], v: AT.cake[1], r: 2.8 }],
      pick() { this.press(); return true; },
      press() {
        wait();
        for (const who of [BA, 'hero']) table.eat(who, []);
        after(2.6, () => { say(`${L}.good`); after(2.8, bamboo); });
      },
    });
    return true;
  }
  // The bamboo of the title screen stands in the yard, and it grows.
  function bamboo() {
    table.drop('cake');
    const n = bambooSections(ctx.profile);
    const tall = Math.min(3, TALL / (n + 1)); // the height of one section
    run.great = true;
    put('bamboo', tetKey('tre', n, tall), ...AT.bamboo);
    later(1.2, () => {
      put('bamboo', tetKey('tre', n + 1, tall), ...AT.bamboo, { up: -tall });
      fly('bamboo', ...AT.bamboo, { t: 1.6, up: 0, arc: 0, then: () => {
        table.sound('win');
        for (const who of [BA, 'hero', NGHE]) cheer(who, 2);
        ctx.cheer(BA, table.at(...AT.bamboo, 7), true);
      } });
      say(`${L}.bamboo`);
      after(4, () => {
        ctx.say(`${L}.narrator`);
        after(0.6, () => { const { done } = run; end(); done?.(); });
      });
    });
  }
  function end() {
    if (run) ctx.end(WRAP);
    table.close();
    ctx.clock(null);
    run = null;
  }

  return matWork(table, {
    // o: { grade, done }
    open({ grade = 1, done = null } = {}) {
      // A child who went away comes back to the work that is open, and hears again what to do.
      if (table.rests()) return ctx.open(WRAP, {});
      if (table.on()) return table.again();
      run = { grade, done, great: false };
      ctx.clock(HOUR * 60);
      start();
      return true;
    },
    after: wrapped,
    festive: () => Boolean(run),
    sounds: () => (run ? { tune: 'tet' } : null),
    end(why) { if (why === 'away') table.stand(); else if (run) end(); },
    state: () => (run ? { key: table.step()?.key ?? null, sits: table.sits(), chosen: table.chosen(), helped: Boolean(table.step()?.helped) } : null),
  });
}
