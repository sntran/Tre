// The bees of the field (#246, docs/MAIANTIEM.md, step 9): no math. A watermelon has two kinds of flowers. The finger leads a
// bee from a flower with yellow dust to a flower with a small green ball behind it, and only then the ball becomes a fruit.
// A flower with no visit falls, and the next one opens.
import { getEntity } from '../../core/world/state.js';
import { createTable } from '../../works/table.js';
import { matWork } from '../../works/mat.js';
import { tetKey } from '../../world/tetthings.js';
import { GARDEN_AT } from './places.js';
import { TIEM, CO, SO, PAGES } from './people.js';

export const BEES = 'dan-ong';
const L = 'mai.bees';
// The flowers on the two vines: kind 0 has the dust, and kind 1 has the small ball.
export const FLOWERS = Object.freeze([
  { u: -4.6, v: -0.6, kind: 0 }, { u: -1.7, v: 0.8, kind: 1 }, { u: 1.4, v: -0.8, kind: 1 }, { u: 4.6, v: 0.6, kind: 0 },
  { u: -4.2, v: 5, kind: 1 }, { u: -1.2, v: 6.4, kind: 0 }, { u: 1.9, v: 4.8, kind: 1 }, { u: 4.8, v: 6.2, kind: 1 },
]);
export const FRUITS = 3; // so many round balls end it
const OPEN = 26; // seconds that a flower waits for a bee
const REACHES = 1.3; // half blocks: the bee is at a flower
const SPEED = 7; // half blocks in a second, when the bee flies by itself
const HIGH = 1.7;
const TRAIL = 2.6; // seconds that the way stays in the air
const STRAIGHT = Math.PI / 4;

export function createBees(ctx) {
  let run = null;
  const table = createTable(ctx, { id: BEES, person: TIEM, child: [-5.9, 12.6], host: [-4.6, -7], look: [0, 2], centre: GARDEN_AT, view: () => [[-7, -16, 4], [7, -16, 4], [-7, 13.5], [7, 13.5]], lamps: [[-6.8, 2.4]], room: { u: [-11, 11], v: [-13, 14] }, light: [[0, 0, 15, 0.95, 0.6]] });
  const { put, fly, drop, say, begin, wait, after } = table;
  const cheer = (id, hops = 1) => { const e = getEntity(ctx.world(), id); if (e) e.cheer = { t: 0, hops, wave: true, hop: 0.4 }; };
  const id = (i) => `flower${i}`;
  const look = (i) => { const f = run.flowers[i]; table.change(id(i), tetKey('hoa-dua', FLOWERS[i].kind, f.stage)); };

  function start() {
    table.open();
    table.seat(TIEM, -4.6, -7, { sit: false, to: [0, 0] });
    table.seat(CO, -0.4, -8, { sit: false, to: [0, 0] });
    table.seat(SO, 3.4, -7, { sit: false, to: [0, 0] });
    table.seat('friend:nghe', 2.6, 16.5, { sit: false, to: [0, 0] });
    for (const [k, v] of [[0, 0], [1, 5.6]]) put(`vine${k}`, tetKey('day-dua', 1240, k), -6, v, { turn: STRAIGHT });
    FLOWERS.forEach((f, i) => put(id(i), tetKey('hoa-dua', f.kind, run.flowers[i].stage), f.u, f.v));
    for (const i of [0, 1, 3]) opens(i);
    run.bee = { u: 0, v: 3, t: 0 };
    say(`${L}.two`);
    after(1.5, () => { beeNow(); lead(); });
  }
  function opens(i) { Object.assign(run.flowers[i], { stage: 1, t: 0 }); look(i); }
  const beeNow = () => { const b = run.bee; put('bee', tetKey('con-ong', run.dust ? 1 : 0, Math.floor(b.t * 12) % 2), b.u, b.v, { up: HIGH + Math.sin(b.t * 5) * 0.12 }); };

  // ---------------------------------------------------------------- The way of the bee
  // A quick finger sends only some places of its way: the bee still flies all of it.
  function moves(u, v) {
    const { u: u0, v: v0 } = run.bee;
    const n = Math.ceil(Math.hypot(u - u0, v - v0) / 0.5);
    for (let i = 1; i <= n && run?.bee && table.step()?.key === 'bee'; i++) one(u0 + ((u - u0) * i) / n, v0 + ((v - v0) * i) / n);
  }
  function one(u, v) {
    const b = run.bee;
    const [du, dv] = [u - b.u, v - b.v];
    Object.assign(b, { u: Math.max(-6.6, Math.min(6.6, u)), v: Math.max(-4, Math.min(8.6, v)) });
    run.far += Math.hypot(du, dv);
    if (run.far > 0.55) { run.far = 0; run.n += 1; put(`way${run.n}`, tetKey('cham-ong'), b.u, b.v, { up: HIGH - 0.1 }); run.way.push({ id: `way${run.n}`, t: 0 }); }
    visits();
  }
  function visits() {
    const b = run.bee;
    const i = FLOWERS.findIndex((f, k) => run.flowers[k].stage === 1 && Math.hypot(f.u - b.u, (f.v - b.v) * 0.7) < REACHES);
    if (i < 0) { run.at = -1; return; }
    if (i === run.at) return;
    run.at = i;
    if (!FLOWERS[i].kind) {
      if (run.dust) return;
      run.dust = true;
      table.sound('seed');
      if (!run.told) say(`${L}.dust`);
      run.told = true;
      return;
    }
    if (!run.dust) { table.sound('tap'); if (!run.fruits) table.tell(`${L}.no.dust`, id(i)); return; }
    run.dust = false;
    run.fruits += 1;
    run.flowers[i].stage = 2;
    look(i);
    table.sound('pickup');
    cheer(SO);
    if (run.fruits === 1) say(`${L}.first`);
    if (run.fruits >= FRUITS) { run.goes = null; finish(); } else another(1);
  }
  // The next bud of this kind opens; when none is left, a flower that fell grows again.
  function another(kind) {
    const of = (stage) => FLOWERS.findIndex((f, k) => f.kind === kind && run.flowers[k].stage === stage);
    const i = of(0) >= 0 ? of(0) : of(3);
    if (i >= 0) opens(i);
  }
  const wanted = () => { const k = run.dust ? 1 : 0; const b = run.bee; return FLOWERS.map((f, i) => ({ i, d: Math.hypot(f.u - b.u, f.v - b.v) })).filter(({ i }) => FLOWERS[i].kind === k && run.flowers[i].stage === 1).sort((p, q) => p.d - q.d)[0]?.i ?? null; };
  function lead() {
    const open = () => FLOWERS.map((f, i) => ({ id: id(i), u: f.u, v: f.v, up: 0.6, r: 1.3, fixed: true })).filter((_, i) => run.flowers[i].stage === 1);
    begin({
      key: 'bee', act: 'lead', icon: 'hand-move', one: true, keep: true, ask: `${L}.lead`, askAt: 'bee', told: `${L}.lead`, show: () => 'bee',
      spots: () => [{ id: 'bee', u: run.bee.u, v: run.bee.v, up: HIGH, r: 1.7 }, ...open()], goal: () => null,
      draws: (x) => x === 'bee',
      drag(x, at) { if (at) { run.goes = null; moves(at[0], at[1]); } return true; },
      pull(x, a, b) { if (x !== 'bee') return false; moves(b[0], b[1]); table.step().idle = 0; return true; },
      // A touch on a flower calls the bee.
      pick(x) { if (x === 'bee') return false; flies(Number(x.slice(6))); return true; },
      press() { table.step().idle = 0; const i = wanted(); if (i !== null && !run.goes) flies(i); },
      next: () => { const i = wanted(); return i === null ? null : { id: 'bee', from: [run.bee.u, run.bee.v], drop: [FLOWERS[i].u, FLOWERS[i].v] }; },
    });
  }
  const flies = (i) => { run.goes = { u: FLOWERS[i].u, v: FLOWERS[i].v }; table.sound('whoosh'); };

  function finish() {
    wait();
    ctx.note(PAGES.bee);
    after(1.6, () => { ctx.say(`${L}.why`); cheer(SO, 2); after(3.6, () => { const { done } = run; end(); done?.(); }); });
  }
  function end() { table.close(); run = null; }

  return { ...matWork(table, {
    // o: { done }
    open({ done = null } = {}) {
      if (table.on()) return table.again();
      run = { done, flowers: FLOWERS.map(() => ({ stage: 0, t: 0 })), bee: null, dust: false, fruits: 0, far: 0, n: 0, way: [], goes: null, at: -1, told: false };
      start();
      return true;
    },
    end(why) { if (why === 'away') table.stand(); else if (run) end(); },
    state: () => (run ? { key: table.step()?.key ?? null, dust: run.dust, fruits: run.fruits, flowers: run.flowers.map((f) => f.stage), bee: run.bee && { u: run.bee.u, v: run.bee.v } } : null),
  }),
  tick(dt) {
    table.tick(dt);
    if (!run?.bee) return;
    run.bee.t += dt;
    for (const w of [...run.way]) { w.t += dt; if (w.t > TRAIL) { drop(w.id); run.way.splice(run.way.indexOf(w), 1); } }
    if (table.step()?.key !== 'bee') { if (table.has('bee')) beeNow(); return; }
    if (run.goes) {
      const b = run.bee;
      const d = Math.hypot(run.goes.u - b.u, run.goes.v - b.v);
      const k = Math.min(1, (SPEED * dt) / (d || 1));
      moves(b.u + (run.goes.u - b.u) * k, b.v + (run.goes.v - b.v) * k);
      if (run?.goes && k >= 1) run.goes = null;
    }
    // A flower with no visit falls, and the next one opens.
    run.flowers.forEach((f, i) => { if (f.stage !== 1 || !FLOWERS[i].kind) return; f.t += dt; if (f.t > OPEN) { f.stage = 3; look(i); another(1); } });
    beeNow();
  } };
}
