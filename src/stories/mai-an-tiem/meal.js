// The supper at the fire (#243, docs/MAIANTIEM.md, step 3): nobody here has seen a person for a long time. The child gives
// each one a bowl, and An Tiêm tells his side in four short lines, with no anger. Then all sleep, with the sound of the waves.
import { getEntity } from '../../core/world/state.js';
import { createTable } from '../../works/table.js';
import { matWork } from '../../works/mat.js';
import { giveEach } from './each.js';
import { tetKey } from '../../world/tetthings.js';
import { FIRE } from './places.js';
import { TIEM, CO, SO, PAGES } from './people.js';

export const MEAL = 'bua-dao';
const NGHE = 'friend:nghe';
const AT = Object.freeze({ child: [-5, 2.4], host: [-2.5, -4], co: [2.6, -4], so: [5, 2.4], nghe: [-7, 7.4], fish: [3.1, -0.6], pot: [0, 7.6], look: [0, 9] });
const BOWLS = Object.freeze({ host: [-2.3, -2.1], co: [2.3, -2.1], so: [3.5, 4.6], child: [-3.5, 4.6] });
const WHO = Object.freeze({ host: TIEM, co: CO, so: SO, child: 'hero' });
const FROM = (i) => [-2.9 + i * 1.95, 7.8];
const VIEW = Object.freeze([[-8.2, 0], [8.2, 0], [0, -5, 8], [0, 10]]);
const SLEEP = Object.freeze([[TIEM, -4.2], ['hero', -1], [SO, 2.2], [CO, 5.4]]); // where each one sleeps: the children in the middle
const SUPPER = 18.6;
const NIGHT = 21;
const DAWN = 24 + 6.4;
const DOZE = 7; // seconds of the night
const L = 'mai.meal';
const LINES = Object.freeze({ give: `${L}.give`, eat: `${L}.eat`, tells: [0, 1, 2, 3].map((i) => `${L}.tell.${i}`), so: `${L}.so`, co: `${L}.co`, bed: `${L}.bed`, wake: `${L}.wake` });

export function createMeal(ctx) {
  let run = null;
  const table = createTable(ctx, { id: MEAL, person: TIEM, child: AT.child, host: AT.host, look: AT.look, centre: FIRE, view: VIEW, light: [[0, 1, 13, 0.95, 0.6], [0, 7, 9, 0.85, 0.5]] });
  const { put, say, begin, wait, after } = table;
  const cheer = (id, hops = 1) => { const e = getEntity(ctx.world(), id); if (e) e.cheer = { t: 0, hops, wave: true, hop: 0.4 }; };

  function start() {
    ctx.clock(SUPPER * 60);
    table.open();
    put('fire', tetKey('bep-cat', 0), 0, 0);
    put('fish', tetKey('ca-nuong', 3), ...AT.fish);
    table.seat(CO, ...AT.co, { to: AT.look });
    table.seat(SO, ...AT.so, { to: AT.look });
    table.seat(NGHE, ...AT.nghe, { sit: false, to: AT.look });
    run.fed = {};
    for (let i = 0; i < 4; i++) put(`bowl${i}`, tetKey('bat-dua', 1), ...FROM(i));
    bowls();
  }
  function bowls() {
    run.fed = giveEach(table, { key: 'bowls', ask: LINES.give, things: [0, 1, 2, 3].map((i) => `bowl${i}`), from: FROM, to: BOWLS, who: WHO, given: (k) => cheer(WHO[k]), done: eat });
  }
  function eat() {
    say(LINES.eat, {}, CO);
    for (const k of Object.keys(BOWLS)) table.eat(WHO[k], [], run.fed[k]);
    after(3, () => tell(0));
  }
  function tell(i) {
    if (i < LINES.tells.length) { say(LINES.tells[i]); after(3.2, () => tell(i + 1)); return; }
    ctx.note(PAGES.tiem);
    say(LINES.so, {}, SO);
    after(3, () => { say(LINES.co, {}, CO); after(3.2, bed); });
  }
  // The end of a later day: all sit at the fire, and nobody tells a long story.
  function evening() {
    ctx.clock(NIGHT * 60 - 60);
    table.open();
    put('fire', tetKey('bep-cat', 0), 0, 0);
    table.seat(CO, ...AT.co, { to: AT.look });
    table.seat(SO, ...AT.so, { to: AT.look });
    table.seat(NGHE, ...AT.nghe, { sit: false, to: AT.look });
    if (run.tells) { say(run.tells); after(3.4, bed); } else bed();
  }
  // The child lies down at the fire; the waves, the stars, and the morning.
  function bed() {
    begin({
      key: 'bed', act: 'rest', icon: 'mat', one: true, ask: [LINES.bed, {}, CO], question: [LINES.bed, {}, CO], told: [LINES.bed, {}, CO], show: () => 'mat',
      spots: () => [{ id: 'mat', u: AT.child[0], v: AT.child[1], r: 3 }],
      pick(id) { this.press(id); return true; },
      press() {
        wait('night');
        run.night = 0;
        // The bowls go away, and the four lie side by side before the fire.
        for (const id of ['fish', 'bowl0', 'bowl1', 'bowl2', 'bowl3']) table.drop(id);
        for (const [id, u] of SLEEP) table.seat(id, u, 5.6, { sit: false, lie: true, asleep: true, to: [u, 9] });
      },
    });
  }
  function night(dt) {
    run.night += dt;
    const k = Math.min(1, run.night / DOZE);
    ctx.clock((NIGHT + (DAWN - NIGHT) * k) * 60);
    if (k < 1) return;
    run.night = null;
    for (const [id, at] of [['hero', AT.child], [SO, AT.so], [CO, AT.co], [TIEM, AT.host]]) table.seat(id, ...at, { to: AT.look });
    say(LINES.wake, {}, SO);
    cheer(SO, 2);
    after(2.6, () => { const { done } = run; end(); done?.(); });
  }
  function end() {
    table.close();
    ctx.clock(null);
    run = null;
  }
  return matWork(table, {
    // o: { done, night: only the sleep at the fire (the end of a later day), tells: what An Tiêm says before it }
    open({ done = null, night: late = false, tells = null } = {}) {
      if (table.on()) return table.again();
      run = { done, tells, t: 0, night: null, fed: {} };
      if (late) evening(); else start();
      return true;
    },
    tick(dt) {
      table.tick(dt);
      if (!run) return;
      run.t += dt;
      if (table.has('fire')) table.change('fire', tetKey('bep-cat', Math.floor(run.t * 3) % 2));
      if (run.night !== null) night(dt);
    },
    sounds: () => (run && table.has('fire') ? { fire: table.at(0, 0) } : null),
    end(why) { if (why === 'away') table.stand(); else if (run) end(); },
    state: () => (run ? { key: table.step()?.key ?? null, fed: { ...run.fed }, night: run.night } : null),
  });
}
