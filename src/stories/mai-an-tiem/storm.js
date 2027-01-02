// The storm (#247, docs/MAIANTIEM.md, step 12): no math. Three things for the hands, one after the other, each in its own time:
// baskets over the vines, the boat up the sand, and the door of the cave with the whole family. Nothing can go wrong, nobody is
// alone, and the voices are calm. The lightning is a slow light with no bang. Then all sleep, and the morning is clean.
import { createTable } from '../../works/table.js';
import { matWork } from '../../works/mat.js';
import { getEntity } from '../../core/world/state.js';
import { tetKey } from '../../world/tetthings.js';
import { signOf } from '../../core/sign.js';
import { GARDEN_AT, BEACH_AT, CAVE_AT } from './places.js';
import { TIEM, CO, SO } from './people.js';

export const STORM = 'bao';
const L = 'mai.storm';
const NGHE = 'friend:nghe';
const STRAIGHT = Math.PI / 4;
// The fruits that get a basket. The one with the sign of the child is one of them.
const PLANTS = [[-4.4, -1.6], [0, -2.2], [4.4, -1.6], [-4.4, 2.6], [0, 2], [4.4, 2.6]];
const SIGNED = 4;
const HEAP = [4.2, 10.4];
const TUGS = 4; // pulls until the boat is safe
const GUSTS = 3; // the wind pushes at the door so many times
const OPEN = 14; // tenths of a half block that a gust opens the door
const PUSH = 7; // and that one push of the child closes it
const [DUSK, NIGHT, DAWN] = [17.6, 20.5, 30]; // hours
const SLEEP = 5; // seconds of the night
const VIEWS = { garden: [[-7, -15, 4], [7, -15, 4], [-7, 12.5], [7, 12.5]], boat: [[-7, -13, 4], [7, -13, 4], [-7, 13], [7, 13]], door: [[-7, -9, 6], [7, -9, 6], [-7, 11], [7, 11]] };

export function createStorm(ctx) {
  let run = null;
  const table = createTable(ctx, { id: STORM, person: TIEM, child: [-5.6, 11.4], host: [-4.6, -6], look: [0, 2], centre: GARDEN_AT, view: () => VIEWS[run?.part ?? 'garden'], lamps: [[-6.4, 7]], room: { u: [-11, 11], v: [-13, 14] }, light: () => (run?.part === 'boat' ? [[0, 2, 13, 0.6, 0.5]] : [[0, 1, 15, 0.95, 0.6]]) });
  const { put, fly, drop, say, begin, wait, later, after } = table;
  const cheer = (id, hops = 1) => { const e = getEntity(ctx.world(), id); if (e) e.cheer = { t: 0, hops, wave: true, hop: 0.4 }; };
  const hour = (h) => ctx.clock(h * 60);
  // The next place of the evening.
  function moves(part, centre) {
    table.close();
    run.part = part;
    table.host({ person: TIEM, centre });
    table.open();
  }

  // ---------------------------------------------------------------- Baskets over the vines
  function garden() {
    hour(DUSK);
    moves('garden', GARDEN_AT);
    table.seat(TIEM, -4.6, -6, { sit: false, to: [0, 0] });
    table.seat(CO, 0, -7, { sit: false, to: [0, 0] });
    table.seat(SO, 4, -6, { sit: false, to: [0, 0] });
    table.seat(NGHE, -0.6, 13.6, { sit: false, to: [0, 0] });
    for (const [k, v] of [[0, -0.8], [1, 3.4]]) put(`vine${k}`, tetKey('day-dua', 1240, k), -6, v, { turn: STRAIGHT });
    PLANTS.forEach(([u, v], i) => put(`plant${i}`, i === SIGNED && signOf(ctx.profile) ? tetKey('dua-dau', signOf(ctx.profile)) : tetKey('qua-dua', 0, 0), u, v, { turn: i === SIGNED ? STRAIGHT : 0 }));
    heap();
    after(0.8, () => { say(`${L}.comes`, {}, TIEM); after(2.2, baskets); });
  }
  const left = () => PLANTS.map((p, i) => i).filter((i) => !run.covered.has(i));
  const heap = () => left().forEach((_, k) => put(`basket${k}`, tetKey('gio-up'), HEAP[0], HEAP[1], { up: k * 0.26 }));
  function baskets() {
    const places = () => left().map((i) => ({ id: `plant${i}`, u: PLANTS[i][0], v: PLANTS[i][1], up: 0.8, r: 2.2 }));
    const top = () => `basket${left().length - 1}`;
    const cover = (i) => {
      const x = top();
      run.covered.add(i);
      table.step().idle = 0;
      table.sound('whoosh');
      drop(x);
      put(`over${i}`, tetKey('gio-up'), HEAP[0], HEAP[1], { up: 1 });
      fly(`over${i}`, ...PLANTS[i], { t: 0.45, arc: 1.6, then: () => table.sound('thud') });
      if (!left().length) { wait(); say(`${L}.covered`, {}, CO); cheer(SO); after(2, boat); }
    };
    begin({
      key: 'basket', act: 'put', icon: 'basket', one: true, keep: true, ask: [`${L}.baskets`, {}, TIEM], askAt: top(), told: [`${L}.baskets`, {}, TIEM], show: () => 'heap',
      spots: () => [{ id: 'heap', thing: top(), u: HEAP[0], v: HEAP[1], up: 1, r: 2 }, ...places().map((p) => ({ ...p, fixed: true }))],
      goal: () => places()[0], takers: () => places(),
      pull(x, a, b, over) {
        if (x !== 'heap') return false;
        const i = over ?? places().map((p) => ({ x: p.id, d: Math.hypot(p.u - b[0], p.v - b[1]) })).filter((p) => p.d < 3).sort((p, q) => p.d - q.d)[0]?.x;
        if (!i) return false;
        cover(Number(i.slice(5)));
        return true;
      },
      // A touch on a fruit covers it.
      pick(x) { if (x === 'heap') return false; cover(Number(x.slice(5))); return true; },
      press() { cover(left()[0]); },
    });
  }

  // ---------------------------------------------------------------- The boat
  const boatAt = () => 11 - run.tugs * 1.6;
  function boat() {
    hour(18.4);
    moves('boat', BEACH_AT);
    run.rain = 0.45;
    table.seat(TIEM, -2.6, -4.6, { sit: false, to: [0, 9] });
    table.seat(CO, 3, -5, { sit: false, to: [0, 9] });
    table.seat(SO, 5.4, -3, { sit: false, to: [0, 9] });
    table.seat(NGHE, -6, -2.4, { sit: false, to: [0, 9] });
    table.seat('hero', 0.2, -1.8, { sit: false, to: [0, 9] });
    put('boat', tetKey('thuyen', 0), 0, boatAt(), { turn: STRAIGHT });
    put('rope', tetKey('day-keo', 60), 0, boatAt() - 3.6, { turn: STRAIGHT, up: 1.2 });
    after(0.6, tugs);
  }
  function tugs() {
    begin({
      key: 'boat', act: 'pull', icon: 'rope', one: true, keep: true, any: true, ask: [`${L}.boat`, {}, TIEM], askAt: 'rope', told: [`${L}.boat`, {}, TIEM], show: () => 'rope',
      spots: () => [{ id: 'rope', u: 0, v: boatAt() - 5, up: 1, r: 2.2, fixed: true }, { id: 'boat', u: 0, v: boatAt(), up: 0.6, r: 2.6, fixed: true }],
      pick() { this.press(); return true; },
      press() {
        if (run.tugs >= TUGS || table.thing('boat')?.fly) return;
        run.tugs += 1;
        table.step().idle = 0;
        ctx.callout([TIEM, CO, SO, TIEM][run.tugs - 1], `${L}.heave`, {});
        for (const x of [TIEM, CO, SO, 'hero']) cheer(x);
        table.sound('roll');
        fly('boat', 0, boatAt(), { t: 0.8, arc: 0 });
        fly('rope', 0, boatAt() - 3.6, { t: 0.8, up: 1.2, arc: 0 });
        if (run.tugs < TUGS) return;
        wait();
        after(1, () => { table.sound('thud'); say(`${L}.boat.safe`, {}, TIEM); after(2, door); });
      },
      next: () => ({ id: 'rope', from: [0, boatAt() - 5], drop: [0, boatAt() - 8] }),
    });
  }

  // ---------------------------------------------------------------- The door of the cave
  const doorNow = () => put('door', tetKey('cua-hang', Math.round(run.gap)), 0, -3.4, { turn: STRAIGHT });
  function door() {
    hour(NIGHT);
    moves('door', CAVE_AT);
    run.rain = 1;
    table.seat(TIEM, -2.6, 0.6, { sit: false, to: [-2.6, -6] });
    table.seat(CO, 2.6, 0.4, { sit: false, to: [2.6, -6] });
    table.seat(SO, 4.8, 3.6, { sit: false, to: [0, -4] });
    table.seat(NGHE, -5.4, 4.4, { sit: false, to: [0, -4] });
    table.seat('hero', 0, 2.2, { sit: false, to: [0, -6] });
    doorNow();
    after(0.6, () => { say(`${L}.together`, {}, CO); after(2, gust); });
  }
  function gust() {
    run.gust += 1;
    run.blows = true;
    table.sound('whoosh');
    run.flash = 1;
    // The wind brings wet leaves in through the gap.
    for (const [i, [u, v]] of [[-4.6, 6.2], [3.4, 7.4], [-1.2, 8.6]].entries()) {
      const id = `leaf${run.gust}${i}`;
      later(0.25 * i, () => { put(id, tetKey('la-bay', i % 2), u * 0.15, -4, { up: 3.4 - i * 0.6 }); fly(id, u, v, { t: 0.9, up: 0.05, arc: 1, then: () => later(2, () => drop(id)) }); });
    }
    begin({
      key: 'door', act: 'pull', icon: 'hand-give', one: true, keep: true, ...(run.gust === 1 ? { ask: [`${L}.door`, {}, TIEM], askAt: 'door' } : {}), told: [`${L}.door`, {}, TIEM], show: () => 'door',
      spots: () => [{ id: 'door', u: 0, v: -3, up: 2.4, r: 4, fixed: true }],
      // The finger that lies on the door holds it.
      drag(x, at) { run.holds = Boolean(at); return true; },
      pull() { run.holds = false; push(); return true; },
      pick() { push(); return true; },
      press: push,
    });
  }
  function push() {
    if (run.blows) { run.pushes += 1; if (run.pushes > 1) return; }
    table.step().idle = 0;
    closes(PUSH);
    for (const x of ['hero', TIEM, CO]) cheer(x);
    table.sound('thud');
  }
  function closes(n) {
    run.gap = Math.max(0, run.gap - n);
    doorNow();
    if (run.gap > 0 || run.blows || table.step()?.key !== 'door') return;
    run.holds = false;
    table.sound('creak');
    wait();
    if (run.gust < GUSTS) { ctx.callout([CO, TIEM][run.gust % 2], `${L}.hold.${run.gust}`, {}); after(1.8, gust); return; }
    run.rain = 0.3;
    after(0.8, () => { say(`${L}.sleeps`, {}, CO); after(2.6, night); });
  }
  // The gust opens the door a little, and the finger that holds it is stronger than the wind.
  function blowing(dt) {
    if (run.part !== 'door' || table.step()?.key !== 'door') return;
    if (run.blows) {
      const was = Math.round(run.gap);
      run.gap = Math.min(OPEN, run.gap + dt * (run.holds ? 6 : 14));
      if (Math.round(run.gap) !== was) doorNow();
      run.t += dt;
      if (run.gap >= OPEN || run.t > 1.4) { run.blows = false; run.pushes = 0; run.t = 0; }
    } else if (run.holds) closes(dt * 12);
  }

  // ---------------------------------------------------------------- The night, and a clean sky
  function night() {
    run.sleeps = 0;
    for (const [x, u] of [[TIEM, -4.6], [CO, 4.6], [SO, 1.8], ['hero', -1.4]]) table.seat(x, u, 4, { sit: false, lie: true, asleep: true, to: [u, 9] });
    ctx.say(`${L}.night`);
  }
  function sleeping(dt) {
    run.sleeps += dt;
    const k = Math.min(1, run.sleeps / SLEEP);
    run.rain = 0.3 * (1 - Math.min(1, k * 2));
    hour(NIGHT + (DAWN - NIGHT) * k);
    if (k < 1) return;
    run.sleeps = null;
    const { done } = run;
    end();
    done?.();
  }
  function end() { table.close(); table.host(null); ctx.clock(null); run = null; }

  return matWork(table, {
    // o: { done }
    open({ done = null } = {}) {
      if (table.on()) return table.again();
      run = { done, part: 'garden', covered: new Set(), tugs: 0, gust: 0, gap: 0, blows: false, holds: false, pushes: 0, t: 0, rain: 0.15, flash: 0, sleeps: null };
      garden();
      return true;
    },
    tick(dt) {
      table.tick(dt);
      if (!run) return;
      run.flash = Math.max(0, run.flash - dt / 1.6);
      blowing(dt);
      if (run && run.sleeps !== null) sleeping(dt);
    },
    // The rain and the slow light of the storm (drawSky in src/ui/village.js).
    // In the cave one hears the rain, and no drop falls.
    sky: () => (run ? { on: 0, rain: run.rain, drops: run.part === 'door' ? 0 : run.rain, flash: run.flash } : null),
    sounds: () => (run ? { hush: true } : null),
    end(why) { if (why === 'away') table.stand(); else if (run) end(); },
    state: () => (run ? { part: run.part, key: table.step()?.key ?? null, covered: run.covered.size, tugs: run.tugs, gust: run.gust, gap: run.gap } : null),
  });
}
