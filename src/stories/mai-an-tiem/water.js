// The water of the island (#244, docs/MAIANTIEM.md, step 5): no math. Sò shows the child the stream: they jump from stone to
// stone and fill a tube at the fall. And sea water stands in a large shell in the sun: in the evening there is white salt in it.
import { getEntity } from '../../core/world/state.js';
import { createTable } from '../../works/table.js';
import { matWork } from '../../works/mat.js';
import { tetKey } from '../../world/tetthings.js';
import { STREAM_AT, SHELL_AT } from './places.js';
import { SO, CO } from './people.js';

const NGHE = 'friend:nghe';
export const STREAM = 'suoi';
export const SHELL = 'vo-muoi';
const H = Math.SQRT1_2;
const on = (x, z, up = 0) => [(x - z) * H, (x + z) * H, up];
const L = 'mai.water';

// The stones of the stream, from the sand to the fall: half blocks from the middle, along the land. The child can go over the
// first or the second of two stones at the fork.
export const STONES = Object.freeze([[8.4, 1.2], [5.6, -0.8], [2.9, 0.6], [2.4, -3], [-0.4, -1.2], [-3.6, -0.3], [-6.7, -0.4]]);
const LAST = STONES.length - 1;
const JUMP = 4.6; // half blocks: how far the child jumps
const SURFACE = 1.2; // the water over the bed of the stream (WATER.river of src/world/terrain.js, in half blocks)
const TOP = SURFACE + 0.1; // the top of a stone
const BANK = [10.6, 4.2];
// The stones that one can reach from a place (pure): the indexes, the nearest to the fall first.
export const reachOf = (from) => STONES.map((p, i) => i).filter((i) => i !== from && Math.hypot(STONES[i][0] - (STONES[from] ?? BANK)[0], STONES[i][1] - (STONES[from] ?? BANK)[1]) <= JUMP).sort((a, b) => STONES[a][0] - STONES[b][0]);

// Where Sò stands when the child comes to a stone (pure): on a stone before the child that leaves another one free for the child;
// at the fall he makes room.
export function leadOf(at, so) {
  if (at === LAST) return LAST - 1;
  const ok = (k) => k > at && reachOf(at).some((i) => i > at && i !== k);
  if (so > at && (so === LAST || ok(so))) return so;
  return STONES.findIndex((p, k) => ok(k)) === -1 ? LAST : STONES.findIndex((p, k) => ok(k));
}

export function createStream(ctx) {
  let run = null;
  const table = createTable(ctx, { id: STREAM, person: SO, child: on(...BANK), host: on(...STONES[1]), look: on(-8, 0), centre: STREAM_AT, room: { u: [-2, 2], v: [-2, 2] },
    view: () => { const x = run ? Math.max(-3, Math.min(6, (STONES[run.at] ?? BANK)[0])) : 5; return [on(x - 9.5, -4, 4), on(x + 5, -5), on(x - 7, 3), on(x + 5, 3)]; }, light: [[0, 0, 12, 0.9, 0.5]] });
  const { put, fly, drop, say, begin, wait, later, after } = table;
  const stone = (i) => on(...(STONES[i] ?? BANK));
  const cheer = (id, hops = 1) => { const e = getEntity(ctx.world(), id); if (e) e.cheer = { t: 0, hops, wave: true, hop: 0.3 }; };
  const UP = () => TOP;
  // The sand of the bank over the bed of the stream.
  const bank = () => { const [u, v] = on(...BANK); const ground = (x, y) => ctx.env().groundY(x, y); const c = ctx.at(STREAM_AT.frame, ...STREAM_AT.at); const p = table.at(u, v); return ground(p.x / 2, p.z / 2) - ground(c.x, c.y); };
  function start() {
    table.open();
    for (let i = 0; i < STONES.length; i++) put(`stone${i}`, tetKey('da-suoi', i), ...stone(i).slice(0, 2), { up: SURFACE });
    put('fall', tetKey('thac-nho', 0), ...on(-10, 0.2), { up: SURFACE });
    table.seat(NGHE, ...on(14.6, 6.4).slice(0, 2), { sit: false, up: bank(), to: on(-8, 0).slice(0, 2) });
    hop('hero', null, -1);
    hop(SO, null, run.so);
    say(`${L}.hush`, {}, SO);
    jumps();
  }
  // One jump: an arc through the air, and the person stands there. from, to: indexes, -1 is the sand.
  function hop(id, from, to, then = null) {
    const b = stone(to).slice(0, 2);
    const at = { sit: false, to: on(-10, 0).slice(0, 2), up: to < 0 ? bank() : UP() };
    if (from === null) { table.seat(id, ...b, at); return; }
    const a = stone(from).slice(0, 2);
    table.walk(id, a, b, 0.5, { ...at, rise: null }, () => { table.seat(id, ...b, at); table.sound('tap'); then?.(); });
    run.arcs.push({ id, t: 0, time: 0.5, base: at.up });
  }
  // Sò goes before the child, stone by stone.
  function lead(to) {
    const was = run.so;
    if (to === was) return;
    const next = to < was ? to : Math.max(...reachOf(was).filter((k) => k > was && k <= to));
    run.so = to;
    hop(SO, was, next, () => { if (run && next !== to) { run.so = next; lead(to); } });
  }
  function jumps() {
    const free = () => reachOf(run.at).filter((i) => i !== run.so || i === LAST);
    begin({
      key: 'jump', act: 'jump', icon: 'jump', one: true, ask: [`${L}.jump`, {}, SO], question: [`${L}.jump`, {}, SO], told: [`${L}.jump`, {}, SO], show: () => `stone${free()[0]}`,
      spots: () => (run.arcs.length ? [] : free().map((i) => ({ id: `stone${i}`, u: stone(i)[0], v: stone(i)[1], r: 1.6, fixed: true }))),
      pick(id) { this.press(id); return true; },
      press(id) {
        const i = Number(id.slice(5));
        const from = run.at;
        table.step().idle = 0;
        run.at = i;
        lead(leadOf(i, run.so));
        hop('hero', from, i, () => { ctx.emit({ type: 'sound', sound: { name: 'splash', volume: 0.3 } }); if (i === LAST) { wait(); after(0.5, fill); } });
      },
    });
  }
  function fill() {
    const [u, v] = stone(LAST);
    put('tube', tetKey('ong-nuoc', 0), u + 1.2, v + 0.6, { up: UP() });
    const fall = on(-9, 0.2);
    begin({
      key: 'fill', act: 'put', icon: 'hand-give', one: true, ask: [`${L}.fill`, {}, SO], askAt: 'tube', told: [`${L}.fill`, {}, SO], show: () => 'tube',
      spots: () => [{ id: 'tube', u: u + 1.2, v: v + 0.6, r: 1.6 }],
      goal: () => ({ id: 'fall', thing: 'fall', u: fall[0], v: fall[1], r: 2.2 }),
      press() {
        wait();
        fly('tube', fall[0], fall[1], { t: 0.4, up: UP() + 0.6, arc: 0.6, then: () => { table.sound('splash'); later(0.8, () => { table.change('tube', tetKey('ong-nuoc', 1)); fly('tube', u + 1.2, v + 0.6, { t: 0.4, up: UP(), arc: 0.6, then: drink }); }); } });
      },
    });
  }
  function drink() {
    const [u, v] = stone(LAST);
    begin({
      key: 'drink', act: 'taste', icon: 'hand-give', one: true, ask: [`${L}.drink`, {}, SO], told: [`${L}.drink`, {}, SO], show: () => 'tube',
      spots: () => [{ id: 'tube', u: u + 1.2, v: v + 0.6, r: 1.6, fixed: true }],
      pick(id) { this.press(id); return true; },
      press() {
        wait();
        table.sound('scoop');
        fly('tube', u, v, { t: 0.4, up: UP() + 1.6, arc: 0.3 });
        later(0.9, () => { drop('tube'); cheer('hero', 2); cheer(SO, 2); say(`${L}.sweet`, {}, SO); });
        after(3, () => { const { done } = run; end(); done?.(); });
      },
    });
  }
  function end() {
    const home = ctx.at(STREAM_AT.frame, STREAM_AT.at[0] + 5.5, STREAM_AT.at[1] + 3.5);
    table.close();
    run = null;
    // Both walk home over the sand: nobody stays on a stone.
    for (const [id, d] of [['hero', 0], [SO, 1.5]]) { const e = getEntity(ctx.world(), id); if (e?.position) Object.assign(e.position, { x: (home.x + d) * 2, z: (home.y + 0.5) * 2, y: ctx.env().groundY(home.x + d, home.y + 0.5) }); }
  }
  return matWork(table, {
    open({ done = null } = {}) {
      if (table.on()) return table.again();
      run = { done, at: -1, so: 1, arcs: [], t: 0 };
      start();
      return true;
    },
    tick(dt) {
      table.tick(dt);
      if (!run) return;
      run.t += dt;
      table.change('fall', tetKey('thac-nho', Math.floor(run.t * 5) % 3));
      for (const a of run.arcs) { a.t += dt; const e = getEntity(ctx.world(), a.id); if (e?.position && a.t < a.time) e.position.y += Math.sin((Math.PI * a.t) / a.time) * 1.6; }
      run.arcs = run.arcs.filter((a) => a.t < a.time);
    },
    sounds: () => (run && table.has('fall') ? { river: table.at(...on(-9, 0)) } : null),
    end(why) { if (why === 'away') table.stand(); else if (run) end(); },
    state: () => (run ? { key: table.step()?.key ?? null, at: run.at, so: run.so } : null),
  });
}

// ---------------------------------------------------------------- The shell in the sun
const SEA = [8.6, 1.5]; // where the water is, along the land
const AT = Object.freeze({ shell: on(0, -0.5), bowl: on(3.8, 2.4), child: on(0.3, 5.2), so: on(-0.6, -4), co: on(-3.8, -2.2), sea: on(...SEA) });
const SCOOPS = 2;

export function createShell(ctx) {
  let run = null;
  const table = createTable(ctx, { id: SHELL, person: SO, child: AT.child, host: AT.so, look: AT.shell, centre: SHELL_AT, view: [on(-5, -4, 5.6), on(7, -5), on(-4, 6), on(10, 4)], room: { u: [-6, 8], v: [-7, 9] }, light: [[0, 0, 12, 0.9, 0.5]] });
  const { put, fly, say, begin, wait, later, after } = table;
  const cheer = (id, hops = 1) => { const e = getEntity(ctx.world(), id); if (e) e.cheer = { t: 0, hops, wave: true, hop: 0.35 }; };
  const spot = (id, [u, v], more = {}) => ({ id, u, v, r: 1.9, ...more });
  const shell = (n) => table.change('shell', tetKey('vo-lon', n));
  const close = () => { const { done } = run; end(); done?.(); };
  function morning() {
    table.open();
    put('shell', tetKey('vo-lon', 0), ...AT.shell);
    put('bowl', tetKey('bat-dua', 0), ...AT.bowl);
    scoop(0);
  }
  // The child brings sea water with half a coconut: down to the sea, and into the shell.
  function scoop(n) {
    begin({
      key: 'scoop', act: 'put', icon: 'hand-give', one: true, ask: `${L}.scoop`, askAt: 'bowl', told: `${L}.scoop`, show: () => 'bowl',
      spots: () => [spot('bowl', AT.bowl)],
      goal: () => ({ id: 'sea', u: AT.sea[0], v: AT.sea[1], r: 2.6 }),
      press() { wait(); fly('bowl', ...AT.sea.slice(0, 2), { t: 0.5, arc: 0.8, then: () => { table.sound('splash'); table.change('bowl', tetKey('bat-dua', 2)); fly('bowl', ...AT.bowl.slice(0, 2), { t: 0.5, arc: 0.8, then: () => pour(n) }); } }); },
    });
  }
  function pour(n) {
    begin({
      key: 'pour', act: 'put', icon: 'hand-give', one: true, ask: n ? null : `${L}.pour`, askAt: 'bowl', told: `${L}.pour`, show: () => 'bowl',
      spots: () => [spot('bowl', AT.bowl)],
      goal: () => ({ id: 'shell', thing: 'shell', u: AT.shell[0], v: AT.shell[1], r: 2.4 }),
      press() {
        wait();
        fly('bowl', ...AT.shell.slice(0, 2), { t: 0.45, up: 1.8, arc: 0.8, then: () => { table.sound('pour'); table.change('bowl', tetKey('bat-dua', 0)); shell(n + 1); fly('bowl', ...AT.bowl.slice(0, 2), { t: 0.45, arc: 0.8, then: () => (n + 1 < SCOOPS ? scoop(n + 1) : taste()) }); } });
      },
    });
  }
  function touchShell(key, ask, then) {
    begin({
      key, act: 'taste', icon: 'hand-give', one: true, ask, told: ask, show: () => 'shell', spots: () => [spot('shell', AT.shell, { fixed: true })],
      pick(id) { this.press(id); return true; },
      press() { wait(); table.sound('tap'); then(); },
    });
  }
  function taste() {
    touchShell('taste', `${L}.taste`, () => {
      later(0.4, () => { cheer('hero', 2); say(`${L}.salty`, {}, 'hero'); });
      after(2.2, () => { cheer(SO, 2); say(`${L}.sun`); after(3, close); });
    });
  }
  // The evening: the water is gone.
  function evening() {
    table.open();
    table.seat(CO, ...AT.co.slice(0, 2), { sit: false, to: AT.shell.slice(0, 2) });
    put('shell', tetKey('vo-lon', 6), ...AT.shell);
    touchShell('salt', `${L}.gone`, () => {
      later(0.4, () => { cheer('hero', 1); say(`${L}.white`); });
      after(2.4, () => { say(`${L}.salt`, {}, CO); after(3.4, close); });
    });
  }
  function end() { table.close(); run = null; }
  return matWork(table, {
    // o: { evening, done }
    open({ evening: late = false, done = null } = {}) {
      if (table.on()) return table.again();
      run = { done };
      if (late) evening(); else morning();
      return true;
    },
    end(why) { if (why === 'away') table.stand(); else if (run) end(); },
    state: () => (run ? { key: table.step()?.key ?? null } : null),
  });
}
