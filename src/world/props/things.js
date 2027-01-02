// Things: the well, haystacks, pots, a big jar, a fallen log, rocks, ore, boats, the signpost, the gate, fences,
// rice stacks, the gate of Văn Miếu, a stele on a turtle, and the board at the gate. Units are fine blocks.
import { levelOf } from './houses.js';

const center = (o) => ({ x: o.fx + Math.floor(o.fw / 2), z: o.fz + Math.floor(o.fd / 2) });

export function well(ctx, o) {
  const { fx, fz } = o;
  const s = Math.max(4, Math.min(o.fw, o.fd));
  const g = levelOf(ctx, fx, fz, s, s);
  for (let dx = 0; dx < s; dx++) {
    for (let dz = 0; dz < s; dz++) {
      const edge = dx === 0 || dz === 0 || dx === s - 1 || dz === s - 1;
      if (edge) ctx.box(fx + dx, g, fz + dz, fx + dx, g + 1, fz + dz, 'ashLight');
      else ctx.set(fx + dx, g, fz + dz, 'indigo');
    }
  }
  ctx.box(fx, g + 2, fz + 1, fx, g + 5, fz + 1, 'wood');
  ctx.box(fx + s - 1, g + 2, fz + 1, fx + s - 1, g + 5, fz + 1, 'wood');
  ctx.box(fx, g + 6, fz + 1, fx + s - 1, g + 6, fz + 1, 'wood');
  ctx.set(fx + Math.floor(s / 2), g + 4, fz + 1, 'ochre');
  ctx.shadowDisc(fx + s / 2, fz + s / 2, 2, 2);
}

// A chicken coop: a low hut of straw on short legs, with a small ramp.
export function coop(ctx, o) {
  const { x, z } = center(o);
  const g = ctx.ground(x, z);
  ctx.box(x - 2, g, z - 2, x - 2, g, z - 2, 'wood');
  ctx.box(x + 1, g, z - 2, x + 1, g, z - 2, 'wood');
  ctx.box(x - 2, g, z + 1, x - 2, g, z + 1, 'wood');
  ctx.box(x + 1, g, z + 1, x + 1, g, z + 1, 'wood');
  ctx.box(x - 2, g + 1, z - 2, x + 1, g + 1, z + 1, 'wood');
  ctx.box(x - 2, g + 2, z - 2, x + 1, g + 3, z + 1, 'yellow');
  ctx.box(x - 1, g + 4, z - 2, x, g + 4, z + 1, 'ochre');
  ctx.box(x - 1, g + 2, z + 1, x, g + 3, z + 1, 'ink');
  ctx.box(x - 1, g, z + 2, x, g, z + 2, 'wood');
  ctx.shadowDisc(x, z, 2, 1);
}

export function haystack(ctx, o) {
  const { x, z } = center(o);
  const g = ctx.ground(x, z);
  const r0 = Math.max(2, Math.min(o.fw, o.fd) / 2 - 0.5);
  const layers = Math.round(r0 * 1.8);
  // The pole of blocks goes through the stack; the straw is a smooth cone around it.
  ctx.box(x, g, z, x, g + layers + 2, z, 'wood');
  ctx.smooth({ kind: 'haystack', x: (x + 0.5) / 2, y: g / 2, z: (z + 0.5) / 2, r: (r0 + 0.6) / 2, h: (layers + 0.6) / 2 }, [(r0 + 0.6) / 2, 0, (layers + 3) / 2]);
  ctx.shadowDisc(x, z, Math.ceil(r0), 3);
}

// A big jar of clay for water (chum), by a pond: a round body, a neck, and a rim.
export function jar(ctx, o) {
  const { x, z } = center(o);
  const g = ctx.ground(x, z);
  ctx.box(x - 1, g, z - 1, x, g, z, 'vermilionPale');
  ctx.box(x - 1, g + 1, z - 1, x, g + 2, z, 'vermilion');
  ctx.box(x - 1, g + 3, z - 1, x, g + 3, z, 'vermilionPale');
  ctx.shadowDisc(x, z, 1, 1);
}

// A bronze drum (trống đồng) on a low wooden stand in the yard of a đình: a wide body that comes in
// at the waist, and a flat top with a star in the middle.
export function drum(ctx, o) {
  const { x, z } = center(o);
  const g = ctx.ground(x, z);
  ctx.box(x - 1, g, z - 1, x, g, z, 'wood');
  ctx.box(x - 2, g + 1, z - 2, x + 1, g + 1, z + 1, 'ochre');
  ctx.box(x - 1, g + 2, z - 1, x, g + 2, z, 'ochre');
  ctx.box(x - 2, g + 3, z - 2, x + 1, g + 3, z + 1, 'ochre');
  ctx.box(x - 1, g + 3, z - 1, x, g + 3, z, 'yellow');
  ctx.shadowDisc(x, z, 2, 2);
}

// A fallen log by the road: a low trunk of wood, one fine block high, with pale ends and a short
// branch. It is low enough to jump over (data/hero.json, jump.low).
export function log(ctx, o) {
  const { fx, fz } = o;
  const len = Math.max(3, o.fw);
  const z = fz + Math.floor(o.fd / 2);
  const g = levelOf(ctx, fx, z, len, 1);
  ctx.box(fx, g, z, fx + len - 1, g, z, 'wood');
  ctx.set(fx, g, z, 'ochre');
  ctx.set(fx + len - 1, g, z, 'ochre');
  ctx.set(fx + Math.floor(len / 2), g, z - 1, 'wood');
  ctx.shadowDisc(fx + len / 2, z + 0.5, Math.ceil(len / 2), 1);
}

// A rock of grey blocks (an ore rock has glints of ore). Never the shape of a sign: see
// docs/ART.md, "Do and do not".
export function rock(ctx, o, opts = {}) {
  const r = ctx.rng;
  const { fx, fz, fw, fd } = o;
  const g = ctx.ground(fx + Math.floor(fw / 2), fz + Math.floor(fd / 2));
  // Two or three lumps of different sizes along a long side that the seed turns, and a main lump
  // off the middle: no rock has a four-fold shape.
  const half = Math.min(fw, fd) / 2;
  const turn = r.next() * Math.PI;
  const ux = Math.cos(turn);
  const uz = Math.sin(turn);
  const cx = fx + fw / 2 + (r.next() - 0.5) * 0.8;
  const cz = fz + fd / 2 + (r.next() - 0.5) * 0.8;
  const lumps = [{ x: cx + ux * 0.4, z: cz + uz * 0.4, a: half * 0.95, b: half * 0.6, h: 2.6 + r.next() * 0.8 }];
  const more = 1 + (r.chance(0.5) ? 1 : 0);
  for (let k = 0; k < more; k++) {
    const t = (k ? 1 : -1) * (0.9 + r.next() * 0.5) * half * 0.6;
    lumps.push({ x: cx + ux * t + uz * (r.next() - 0.5), z: cz + uz * t - ux * (r.next() - 0.5), a: half * (0.45 + r.next() * 0.2), b: half * 0.4, h: 1.2 + r.next() * 0.9 });
  }
  // The height of each column: the highest lump over it.
  const cols = [];
  for (let z = fz; z < fz + fd; z++) {
    for (let x = fx; x < fx + fw; x++) {
      let v = 0;
      for (const l of lumps) {
        const dx = x + 0.5 - l.x;
        const dz = z + 0.5 - l.z;
        const along = (dx * ux + dz * uz) / l.a;
        const across = (-dx * uz + dz * ux) / l.b;
        v = Math.max(v, l.h * (1 - along * along - across * across));
      }
      if (v > 0.35) cols.push({ x, z, v, h: Math.max(1, Math.round(v)) });
    }
  }
  // The top: one or two blocks only (never a line or a cross of blocks).
  const top = Math.max(...cols.map((c) => c.h));
  cols.filter((c) => c.h === top).sort((p, q) => q.v - p.v).slice(2).forEach((c) => { c.h -= 1; });
  for (const c of cols) {
    for (let y = 0; y < c.h; y++) {
      const glint = opts.ore && r.chance(0.25);
      ctx.set(c.x, g + y, c.z, glint ? r.pick(['ochre', 'ashLight']) : opts.ore ? 'ash' : y === 0 ? 'ash' : 'ashLight');
    }
  }
}

export const ore = (ctx, o) => rock(ctx, o, { ore: true });

// A long dugout boat with a bird-head prow, along x.
export function boat(ctx, o) {
  const r = ctx.rng;
  const { fx, fz, fw, fd } = o;
  const z = fz + Math.floor(fd / 2);
  const g = o.water ? o.water : ctx.ground(fx + fw / 2, z);
  // A boat from parts: the wood of the hull, the color of the rim, and sometimes a curved cover
  // of woven bamboo (mui) and a pole.
  const hull = r.pick(['wood', 'wood', 'ash']);
  const rim = r.pick(['ochre', 'ochre', 'yellow']);
  for (let x = fx; x < fx + fw; x++) {
    const end = x === fx || x === fx + fw - 1;
    ctx.set(x, g, z, hull);
    if (!end) {
      ctx.set(x, g + 1, z - 1, rim);
      ctx.set(x, g + 1, z + 1, rim);
      ctx.set(x, g, z - 1, hull);
      ctx.set(x, g, z + 1, hull);
    }
  }
  const px = fx + fw - 1;
  ctx.box(px, g + 1, z, px, g + 3, z, 'ochre');
  ctx.set(px + 1, g + 3, z, 'vermilion');
  if (fw >= 5 && r.chance(0.5)) {
    const c = fx + Math.floor(fw / 2) - 1;
    for (let x = c; x < c + 2; x++) {
      ctx.set(x, g + 2, z - 1, 'yellow');
      ctx.set(x, g + 2, z + 1, 'yellow');
      ctx.set(x, g + 3, z, 'yellow');
    }
  }
  if (r.chance(0.4)) ctx.box(fx + 1, g + 1, z, fx + 1, g + 6, z, 'wood');
}

export function signpost(ctx, o) {
  const { x, z } = center(o);
  const g = ctx.ground(x, z);
  ctx.box(x, g, z, x, g + 5, z, 'wood');
  ctx.box(x - 2, g + 4, z + 1, x + 2, g + 5, z + 1, 'paper');
  ctx.set(x + 2, g + 4, z + 1, 'vermilion');
  ctx.set(x + 1, g + 5, z + 1, 'vermilion');
}

// The village gate in the bamboo hedge: two thick bamboo posts and a cross bar, open in the middle.
export function gate(ctx, o) {
  const { fx, fz, fw, fd } = o;
  const x = fx + Math.floor(fw / 2) - 1;
  const g = levelOf(ctx, fx, fz, fw, fd);
  for (const z of [fz, fz + fd - 2]) {
    for (let y = g; y <= g + 11; y++) ctx.box(x, y, z, x + 1, y, z + 1, (y - g) % 4 === 3 ? 'greenDeep' : 'green');
  }
  ctx.box(x, g + 10, fz, x + 1, g + 10, fz + fd - 1, 'ochre');
  ctx.box(x, g + 9, fz + 2, x + 1, g + 9, fz + 2, 'ochre');
  ctx.box(x, g + 9, fz + fd - 3, x + 1, g + 9, fz + fd - 3, 'ochre');
}

// A short piece of woven bamboo fence along x.
export function fence(ctx, o) {
  const { fx, fz, fw } = o;
  const z = fz + 1;
  for (let x = fx; x < fx + fw; x++) {
    const g = ctx.ground(x, z);
    ctx.box(x, g, z, x, g + 2, z, x % 2 ? 'ochre' : 'yellowPale');
    if (x % 3 === 0) ctx.set(x, g + 3, z, 'ochre');
  }
}

export function riceStack(ctx, o) {
  const { x, z } = center(o);
  const g = ctx.ground(x, z);
  for (let i = -1; i <= 1; i++) ctx.box(x + i, g, z - 1, x + i, g + 2 - Math.abs(i), z + 1, i ? 'yellow' : 'ochre');
  ctx.set(x, g + 3, z, 'yellow');
}

// The gate of Văn Miếu across the road: two brick pillars, a beam, an upper wall with a round
// window, and a roof of red tiles in two steps with a light ridge. The road goes through it (along x).
export function vanmieuGate(ctx, o) {
  const { fx, fz, fw, fd } = o;
  const g = levelOf(ctx, fx, fz, fw, fd);
  const x0 = fx;
  const x1 = fx + fw - 1;
  for (const [z0, z1] of [[fz, fz + 3], [fz + fd - 4, fz + fd - 1]]) {
    for (let y = g; y <= g + 8; y++) ctx.box(x0, y, z0, x1, y, z1, y % 3 === 2 ? 'vermilionPale' : 'paperDeep');
  }
  // The beam over the way, and the upper wall with a round window (a ring of dark blocks).
  ctx.box(x0, g + 9, fz, x1, g + 9, fz + fd - 1, 'wood');
  ctx.box(x0, g + 10, fz + 1, x1, g + 12, fz + fd - 2, 'paperDeep');
  const mz = fz + Math.floor(fd / 2);
  for (const [dy, dz] of [[1, -1], [1, 0], [0, -2], [0, 1], [2, -2], [2, 1], [3, -1], [3, 0]]) ctx.set(x1, g + 9 + dy, mz + dz, 'ink');
  // The roof: two steps of red tiles that reach out over the wall, a light ridge, and ends that turn up.
  ctx.box(x0 - 1, g + 13, fz - 1, x1 + 1, g + 13, fz + fd, 'vermilion');
  ctx.box(x0, g + 14, fz, x1, g + 14, fz + fd - 1, 'vermilion');
  ctx.box(x0, g + 15, fz + 1, x1, g + 15, fz + fd - 2, 'ochre');
  for (const z of [fz - 1, fz + fd]) for (const x of [x0 - 1, x1 + 1]) ctx.set(x, g + 14, z, 'ochre');
  ctx.shadowDisc(fx + fw / 2, fz + fd / 2, 3, 2);
}

// A stele of the doctors on a stone turtle (#51): the turtle has a low body, a shell in steps, a
// head to the front (+z) with two eyes, four feet, and a short tail; a wide, flat slab with a
// round top stands on its back, with three columns of writing as small dark marks. It fits its 8 × 8 fine
// blocks.
export function stele(ctx, o) {
  const { x, z } = center(o);
  const g = ctx.ground(x, z);
  // The turtle: the feet at the four corners, the body, and the shell in three steps.
  for (const [fx2, fz2] of [[x - 3, z - 3], [x + 3, z - 3], [x - 3, z + 1], [x + 3, z + 1]]) ctx.set(fx2, g, fz2, 'ash');
  ctx.box(x - 2, g, z - 3, x + 2, g, z + 1, 'ash');
  ctx.box(x - 3, g + 1, z - 3, x + 3, g + 1, z + 1, 'ash');
  ctx.box(x - 2, g + 2, z - 3, x + 2, g + 2, z + 1, 'ashLight');
  ctx.box(x - 1, g + 3, z - 2, x + 1, g + 3, z, 'ashLight');
  // The neck and the head to the front, with the eyes; the tail to the back.
  ctx.box(x - 1, g, z + 2, x + 1, g + 1, z + 2, 'ash');
  ctx.box(x - 1, g + 1, z + 3, x + 1, g + 2, z + 3, 'ashLight');
  ctx.set(x - 1, g + 2, z + 3, 'ink');
  ctx.set(x + 1, g + 2, z + 3, 'ink');
  ctx.set(x, g, z - 4, 'ash');
  // The slab: wide and flat, with a round top and three columns of writing.
  ctx.box(x - 2, g + 4, z - 1, x + 2, g + 12, z - 1, 'paperDeep');
  ctx.box(x - 1, g + 13, z - 1, x + 1, g + 13, z - 1, 'paperDeep');
  for (const cx of [x - 1, x, x + 1]) for (let y = g + 5; y <= g + 11; y++) if ((y - g + cx - x) % 2 === 0) ctx.set(cx, y, z - 1, 'ash');
  ctx.shadowDisc(x, z, 3, 3);
}

// The board at the gate of Văn Miếu (#57): the names of the people who passed an exam are on a
// wooden board between two posts, under a small roof of red tiles; only the doctors have their
// names on a stele. Rows of small dark marks are the names. It fits its 8 × 8 fine blocks.
export function gateBoard(ctx, o) {
  const { x, z } = center(o);
  const g = ctx.ground(x, z);
  for (const px of [x - 3, x + 3]) ctx.box(px, g, z, px, g + 9, z, 'wood');
  ctx.box(x - 2, g + 3, z, x + 2, g + 8, z, 'paperDeep');
  ctx.box(x - 3, g + 2, z, x + 3, g + 2, z, 'wood');
  for (let y = g + 4; y <= g + 7; y++) for (let cx = x - 2; cx <= x + 2; cx++) if ((cx - x + y - g) % 2 === 0 && cx !== x) ctx.set(cx, y, z, 'ink');
  ctx.box(x - 4, g + 10, z - 1, x + 4, g + 10, z + 1, 'vermilion');
  ctx.box(x - 3, g + 11, z, x + 3, g + 11, z, 'ochre');
  for (const ex of [x - 4, x + 4]) ctx.set(ex, g + 11, z, 'vermilion');
  ctx.shadowDisc(x, z, 3, 1);
}

// The mouth of a cave in a wall of rock that stands behind it (the home of Mai An Tiêm): a dark hole with a frame of rough
// stones, and a door of bamboo that stands open beside it. The wall is at the back (-z), and the mouth looks to the front.
export function cave(ctx, o) {
  const { fx, fz, fw, fd } = o;
  const r = ctx.rng;
  const back = fz;
  const g = ctx.ground(fx + Math.floor(fw / 2), fz + fd - 1);
  const mid = fx + Math.floor(fw / 2);
  const [x0, x1] = [mid - 4, mid + 2]; // the hole
  const high = 9;
  for (let x = x0; x <= x1; x++) for (let y = g; y < g + high - (x === x0 || x === x1 ? 1 : 0); y++) ctx.set(x, y, back, 'ink');
  // The stones around the hole stand out, each one a little different.
  for (let y = g; y < g + high; y++) {
    for (const x of [x0 - 1, x1 + 1]) ctx.box(x, y, back, x, y, back + (y < g + 4 || r.chance(0.5) ? 1 : 0), (y + x) % 3 ? 'ash' : 'ashLight');
    if (y < g + 5) for (const x of [x0 - 2, x1 + 2]) ctx.set(x, y, back, y % 3 ? 'ashLight' : 'ash');
  }
  for (let x = x0 - 1; x <= x1 + 1; x++) ctx.box(x, g + high - (x < x0 + 1 || x > x1 - 1 ? 1 : 0), back, x, g + high, back + 1, x % 3 ? 'ash' : 'ashLight');
  ctx.set(mid - 2, g + high + 1, back, 'green');
  ctx.set(mid, g + high + 1, back, 'greenDeep');
  // The door: seven culms and two bars, open to the right.
  for (let k = 0; k < 5; k++) ctx.box(x1 + 3 + k, g, back + 1, x1 + 3 + k, g + 7 - (k % 2), back + 1, k % 2 ? 'yellow' : 'ochre');
  for (const y of [g + 2, g + 5]) ctx.box(x1 + 3, y, back + 2, x1 + 7, y, back + 2, 'wood');
  ctx.shadow(mid, back + 2);
}
