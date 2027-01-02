// The sea (#243, docs/MAIANTIEM.md, step 2): the banks are gone, and there is only water. The child steers with the stick or
// with a touch on the water. Flying fish jump over the boat, dolphins swim beside it, and the sun goes down. Nothing can go
// wrong here: a child who does nothing is rowed to the light by the boatman, and a child who wants more sea gets it.
import { addEntity, getEntity, removeEntity } from '../../core/world/state.js';
import { WATER } from '../../world/terrain.js';
import { tetKey } from '../../world/tetthings.js';
import { BOAT_AT, SEA_START, SHORE } from './places.js';

const BOAT = 'mai:sea-boat';
const MAN = 'npc:boatman-mai';
const NGHE = 'friend:nghe';
export const SURFACE = WATER.sea * 2; // half blocks: the height of the water
const DECK = 0.7;
const SUNWARD = -Math.PI * 0.69; // the direction of the sun
const GLOW = 25; // seconds: the last gold after the landing
const SWIMS = 6; // half blocks beside the prow: Sóng is in front of the boat on the screen, and not behind the arrow of the goal
const MIDDLE = [54, 54]; // cells: the middle of the island
const RING = 84; // half blocks: the way around it
const SPEED = 3.3; // half blocks a second
const TURN = 1.1; // radians a second
const IDLE = 1.4; // seconds with no hand on the boat: then the boatman rows to the light
const FAR = 190; // half blocks from the landing: he does not go farther out
const NEAR = 2.5; // half blocks: the boat is at the sand
const ON = Object.freeze({ hero: 2.6, [NGHE]: 0.4, [MAN]: -3.6 }); // places on the deck, from the stern to the prow
const WIDE = [13, 21]; // half blocks around the boat on the screen, far away and near the island
const HOURS = [15.8, 18.15]; // the sun goes down on the way
// What one sees, at a part of the way: nobody asks anything.
const SIGHTS = Object.freeze([
  { at: 0.02, key: 'mai.sea.start' }, { at: 0.16, kind: 'flying', key: 'mai.sea.flying' }, { at: 0.34, kind: 'dolphins', key: 'mai.sea.dolphins' },
  { at: 0.6, kind: 'flying' }, { at: 0.72, key: 'mai.sea.sun' }, { at: 0.9, key: 'mai.sea.light' },
]);
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

// The next place of the boat (pure): at { x, z, facing }, wish: a direction [dx, dz], or null for the way to the landing.
export function steer(at, wish, to, dt) {
  const d = [to.x - at.x, to.z - at.z];
  const far = Math.hypot(...d);
  const out = Boolean(wish) && far > FAR && wish[0] * d[0] + wish[1] * d[1] < 0; // too far out: the boatman turns the boat
  const dir = wish && !out ? wish : d;
  const a = Math.atan2(dir[0], dir[1]);
  const turn = wrap(a - at.facing);
  const facing = at.facing + Math.sign(turn) * Math.min(Math.abs(turn), TURN * dt);
  const k = Math.min(SPEED * dt, far) * (0.35 + 0.65 * Math.max(0, Math.cos(turn)));
  return { x: at.x + Math.sin(facing) * k, z: at.z + Math.cos(facing) * k, facing, far, out };
}

// Where the boatman rows from there (pure): the landing, or a place on the ring of water around the island when the island
// lies in the way. free: (x, z) => is there deep water?
export function wayRound(at, to, mid, free) {
  const [dx, dz] = [to.x - at.x, to.z - at.z];
  const n = Math.ceil(Math.hypot(dx, dz) / 2);
  let clear = true;
  for (let i = 1; i < n && clear; i++) clear = free(at.x + (dx * i) / n, at.z + (dz * i) / n);
  if (clear) return to;
  const a = Math.atan2(at.z - mid.z, at.x - mid.x);
  const left = wrap(Math.atan2(to.z - mid.z, to.x - mid.x) - a);
  const b = a + Math.sign(left) * Math.min(Math.abs(left), 0.4);
  return { x: mid.x + Math.cos(b) * RING, z: mid.z + Math.sin(b) * RING };
}

export function createSea(ctx, landed) {
  let run = null;
  let sun = 0; // how much of the evening gold lies over the picture; it goes out on the sand
  const ent = (id) => getEntity(ctx.world(), id);
  const cell = ([x, y]) => { const p = ctx.at('nga-son', x, y); return { x: p.x * 2, z: p.y * 2 }; };
  const put = (id, look, p) => { const e = ent(id) ?? addEntity(ctx.world(), { id, keep: false, look, position: { ...p } }); e.look = look; Object.assign(e.position, p); return e; };

  function start() {
    const a = cell(SEA_START);
    const b = cell(BOAT_AT);
    run = { t: 0, x: a.x, z: a.z, facing: Math.atan2(b.x - a.x, b.z - a.z), to: b, all: Math.hypot(b.x - a.x, b.z - a.z), best: 0, idle: IDLE, goal: null, next: 0, show: [], off: null };
    const h = ctx.hero();
    if (h.riding) ctx.command({ type: 'ride', id: 'hero' });
  }
  const on = () => Boolean(run);
  // The screen shows much water around the boat, and more of it near the island: one sees the whole beach.
  function view() {
    if (!run) return null;
    const r = WIDE[0] + (WIDE[1] - WIDE[0]) * Math.max(0, Math.min(1, (run.best - 0.45) / 0.4));
    const c = side(3, 0);
    return [[-r, 0], [r, 0], [0, -r], [0, r]].map(([dx, dz]) => ({ x: c.x + dx, y: SURFACE, z: c.z + dz }));
  }

  // ---------------------------------------------------------------- What one sees on the way
  const side = (along, across) => ({ x: run.x + Math.sin(run.facing) * along + Math.cos(run.facing) * across, z: run.z + Math.cos(run.facing) * along - Math.sin(run.facing) * across });
  function see(kind) {
    if (kind === 'flying') for (let i = 0; i < 5; i++) run.show.push({ id: `mai:fish${i}`, look: tetKey('ca-chuon'), t: -i * 0.35, time: 1.5, from: side(13 - i * 2, 11 + i), to: side(4 + i * 2.4, -11 - i), high: 6.4 + (i % 2), dry: true });
    if (kind === 'dolphins') for (const [i, s] of [[0, 1], [1, 1], [2, -1]]) run.show.push({ id: `mai:dolphin${i}`, look: tetKey('ca-heo'), t: -i * 0.7, time: 1.7, rest: 1.3, times: 7, side: s * (8 + i * 2), along: -4 + i * 5 });
  }
  function showAll(dt) {
    for (const s of [...run.show]) {
      s.t += dt;
      if (s.t < 0) continue;
      const k = s.t / s.time;
      const gone = () => { if (ent(s.id)) removeEntity(ctx.world(), s.id); };
      if (k >= 1) {
        ctx.emit({ type: 'sound', sound: { name: 'splash', volume: 0.5 } });
        gone();
        s.times = (s.times ?? 1) - 1;
        if (s.times > 0) s.t = -s.rest; else run.show = run.show.filter((x) => x !== s);
        continue;
      }
      const up = Math.sin(Math.PI * k);
      if (s.dry) {
        const p = { x: s.from.x + (s.to.x - s.from.x) * k, z: s.from.z + (s.to.z - s.from.z) * k };
        put(s.id, s.look, { ...p, y: SURFACE + up * s.high, facing: Math.atan2(s.to.x - s.from.x, s.to.z - s.from.z) });
      } else {
        // A dolphin goes with the boat: it comes out of the water in an arc, beside the child.
        const p = side(s.along - 3 + k * 6, s.side);
        const e = put(s.id, s.look, { ...p, y: SURFACE - 2.4 + up * 4, facing: run.facing });
        e.tilt = (k - 0.5) * 1.5;
      }
    }
  }

  // ---------------------------------------------------------------- The boat
  function move(dt) {
    const h = ctx.hero();
    const i = h.intent ?? {};
    const push = Math.hypot(i.dx ?? 0, i.dz ?? 0) > 0.3 ? [i.dx, i.dz] : null;
    if (push) { run.goal = null; run.idle = 0; } else run.idle += dt;
    if (run.goal && Math.hypot(run.goal.x - run.x, run.goal.z - run.z) < 3) run.goal = null;
    if (run.goal) run.idle = 0;
    const wish = push ?? (run.goal ? [run.goal.x - run.x, run.goal.z - run.z] : run.idle < IDLE ? [Math.sin(run.facing), Math.cos(run.facing)] : null);
    const mid = cell(MIDDLE);
    const free = (x, z) => ctx.ground(x / 2, z / 2) === 'sea';
    let q = steer(run, wish, wish ? run.to : wayRound(run, run.to, mid, free), dt);
    // The sand is no way for a boat: the boat turns along the water.
    if (!free(q.x, q.z)) { run.goal = null; q = steer(run, [run.x - mid.x, run.z - mid.z], run.to, dt); }
    if (q.out) run.goal = null; // the boat comes back from there
    if (free(q.x, q.z)) Object.assign(run, { x: q.x, z: q.z });
    run.facing = q.facing;
    run.best = Math.max(run.best, 1 - Math.hypot(run.to.x - run.x, run.to.z - run.z) / run.all);
    return Math.hypot(run.to.x - run.x, run.to.z - run.z) < NEAR;
  }
  function draw() {
    const bob = Math.sin(run.t * 1.9) * 0.3 + Math.sin(run.t * 3.1) * 0.1;
    const lean = Math.sin(run.t * 1.9 + 0.9) * 0.07;
    const boat = put(BOAT, 'ferry', { x: run.x, y: SURFACE + bob, z: run.z, facing: run.facing });
    boat.tilt = lean;
    if (!ent(MAN)) { addEntity(ctx.world(), { id: MAN, keep: false, look: 'boatman', position: { ...boat.position } }); run.man = true; }
    for (const [id, along] of Object.entries(ON)) {
      const e = ent(id);
      if (!e?.position) continue;
      const p = side(along, 0);
      Object.assign(e.position, { ...p, y: SURFACE + bob + DECK - lean * along, facing: run.facing });
      if (e.motion) Object.assign(e.motion, { vx: 0, vz: 0, speed: 0 });
      delete e.route;
      delete e.hidden;
      e.aboard = BOAT;
    }
    // Sóng swims before the boat.
    put('mai:song', 'song', { ...side(8.5 + Math.sin(run.t * 0.7) * 1.2, SWIMS + Math.sin(run.t * 0.9) * 1.6), y: SURFACE - 2.1, facing: run.facing + Math.cos(run.t * 0.9) * 0.4 });
    // The low sun is behind the top of the picture, and its road of light comes to the boat.
    sun = Math.max(0, Math.min(1, (run.best - 0.3) / 0.35));
    if (sun > 0.35) put('mai:sun-road', tetKey('duong-nang', Math.floor(run.t * 2.5) % 4), { x: run.x, y: SURFACE, z: run.z, facing: SUNWARD });
    put('mai:foam', tetKey('bot-nuoc', 4), { ...side(-6.6, 0), y: SURFACE, facing: run.facing + Math.floor(run.t * 3) });
  }
  // The child steps off the boat on the sand, and the boat stays there.
  function land() {
    const s = cell(SHORE);
    const h = ctx.hero();
    for (const id of Object.keys(ON)) { const e = ent(id); if (e) { delete e.aboard; delete e.act; } }
    for (const id of [BOAT, 'mai:song', 'mai:foam', 'mai:sun-road', ...run.show.map((x) => x.id)]) if (ent(id)) removeEntity(ctx.world(), id);
    Object.assign(h.position, { x: s.x, z: s.z, y: ctx.env().groundY(s.x / 2, s.z / 2), facing: -Math.PI * 0.75 });
    const n = ent(NGHE);
    if (n) Object.assign(n.position, { x: s.x + 2.2, z: s.z - 0.6, y: h.position.y });
    if (run.man) removeEntity(ctx.world(), MAN); // the village puts him on the sand
    run = null;
    ctx.clock(null);
    landed();
  }
  return {
    on, start, view,
    // A touch on the water is the place where the child wants to go.
    goes(p) { if (run) run.goal = { x: p.x, z: p.z }; return on(); },
    sunset: () => sun,
    tick(dt) {
      if (!run) { sun = Math.max(0, sun - dt / GLOW); return; }
      run.t += dt;
      const there = move(dt);
      draw();
      ctx.clock((HOURS[0] + (HOURS[1] - HOURS[0]) * Math.min(1, run.best)) * 60);
      const sight = SIGHTS[run.next];
      if (sight && run.best >= sight.at && !(sight.key && ctx.voice())) { run.next += 1; if (sight.kind) see(sight.kind); if (sight.key) ctx.callout(MAN, sight.key); }
      showAll(dt);
      if (there) land();
    },
    state: () => (run ? { x: run.x, z: run.z, best: run.best, next: run.next, show: run.show.length } : null),
  };
}
