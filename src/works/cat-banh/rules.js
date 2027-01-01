// The cut of the cake with strings (#221): the pegs around the cake, the lines between them, the pieces with their true
// areas, and the shares. Pure functions, no DOM, no world.
import { gradeOf } from '../goi-banh/rules.js';
export { gradeOf };

export const SIDE = 24; // units of one side of the cake
export const WHOLE = SIDE * SIDE;
const H = SIDE / 2;
const EPS = 1e-6;

// The edge of the cake is a way of 96 units, from the corner at the back to the corner at the right, in front, and at
// the left. A peg is a place on this way.
export function pointOf(peg) {
  const p = ((peg % (4 * SIDE)) + 4 * SIDE) % (4 * SIDE);
  const t = p % SIDE;
  return [[t - H, -H], [H, t - H], [H - t, H], [-H, H - t]][Math.floor(p / SIDE)];
}
export const pegsOf = (step) => Array.from({ length: (4 * SIDE) / step }, (_, i) => i * step);
// Two pegs on one side make no cut.
const sidesOf = (peg) => { const i = Math.floor(peg / SIDE) % 4; return peg % SIDE ? [i] : [i, (i + 3) % 4]; };
export const cuts = (a, b) => a !== b && !sidesOf(a).some((s) => sidesOf(b).includes(s));

// ---------------------------------------------------------------- The finger on the cake (#227)
export const sameLine = (x, y) => (x[0] === y[0] && x[1] === y[1]) || (x[0] === y[1] && x[1] === y[0]);
const inside = (k) => Math.max(-H, Math.min(H, k));
// The straight strings through the notch at x or at z (units from the middle).
const along = (x) => [x + H, 5 * H - x];
const across = (z) => [3 * H + z, 7 * H - z];
const CORNER = 4; // so near to a corner, the finger means the notch of the corner
const CORE = 5; // so near to the middle, where all strings cross, the finger means no string
const NEAR = 2.2; // so near to a string, the finger means the string
const OFF = 4; // so far outside of the cake, the finger took a thing away from it
// How far a point is from a string.
export function farFrom([x, z], [a, b]) {
  const [[ax, az], [bx, bz]] = [pointOf(a), pointOf(b)];
  return Math.abs((bx - ax) * (z - az) - (bz - az) * (x - ax)) / Math.hypot(bx - ax, bz - az);
}
// What a finger on the cake means (#236: two touches on one side gave two directions, "I didn't want that way."). Nothing
// turns: at a side, the string that starts at the nearest notch there and goes straight over; at a corner, the string to
// the corner across ({ line }); on the end of a string that lies there, this string comes up ({ up: its number }); in the
// middle, nothing (null). lying: the strings of this cake.
export function touchAt([px, pz], step, lying = []) {
  const [x, z] = [inside(px), inside(pz)];
  if (Math.max(Math.abs(x), Math.abs(z)) < CORE) return null;
  const notch = (k) => Math.max(step - H, Math.min(H - step, Math.round(k / step) * step));
  const corner = H - Math.abs(x) < CORNER && H - Math.abs(z) < CORNER;
  const line = corner ? CORNERS[x * z > 0 ? 0 : 1] : Math.abs(x) > Math.abs(z) ? across(notch(z)) : along(notch(x));
  // The peg under the finger is the end of the line on this side.
  const far = (p) => Math.hypot(pointOf(p)[0] - x, pointOf(p)[1] - z);
  const at = far(line[0]) <= far(line[1]) ? line[0] : line[1];
  const up = lying.findLastIndex((s) => s.includes(at));
  return up >= 0 ? { up } : { line };
}
// The string that lies under a finger, or -1.
function lyingAt(point, step, lying) {
  let best = -1;
  for (const [i, s] of lying.entries()) if (farFrom(point, s) < Math.min(NEAR, step * 0.45) && (best < 0 || farFrom(point, s) < farFrom(point, lying[best]))) best = i;
  return best;
}
// A pull that starts on the string i and ends beside the cake, and not on its other side, takes the string away (#231).
export function pulledOff(from, to, step, lying, end) {
  const out = ([x, z]) => Math.max(Math.abs(x), Math.abs(z)) - H;
  const i = end >= 0 ? end : lyingAt(from, step, lying);
  if (i < 0 || out(to) < OFF) return -1;
  // So much of the way is over the cake: a pull from one end over the cake to the other side moves the string.
  const over = [0.2, 0.4, 0.6, 0.8].filter((k) => out([0, 1].map((j) => from[j] + (to[j] - from[j]) * k)) < -NEAR).length;
  return end >= 0 && over > 1 ? -1 : i;
}
// The string of a pull from one point to another: the one whose two ends are nearest to the two ends of the pull, as the
// child sees them. A straight one and one from corner to corner come before one that is a little beside it, so a finger
// that ends 20 pixels away still has them (#231). A short pull goes on to the two edges. from: a peg where the string is
// tied already. fair: so much (units) comes a straight string before another one. Null: no cut.
const LONG = 0.5; // of the side: a pull so long has its own ends
const DOWN = 0.447; // the picture is so much lower than the ground
const seen = ([x, z]) => [(x - z) * Math.SQRT1_2, (x + z) * Math.SQRT1_2 * DOWN];
const apart = (p, q) => { const [a, b] = [seen(p), seen(q)]; return Math.hypot(a[0] - b[0], a[1] - b[1]); };
const straight = (a, b) => CORNERS.some((w) => sameLine(w, [a, b])) || a + b === 3 * SIDE || a + b === 5 * SIDE;
export function pullLine(from, to, step, peg = null, fair = 2.7) {
  const a = peg === null ? from : pointOf(peg);
  const [dx, dz] = [to[0] - a[0], to[1] - a[1]];
  const long = Math.hypot(dx, dz);
  if (long < 1) return null;
  // Where the line leaves the cake, in the two directions.
  const edge = (s) => {
    let t = Infinity;
    for (const [p, d] of [[a[0], dx * s], [a[1], dz * s]]) if (Math.abs(d) > EPS) t = Math.min(t, Math.max(0, (Math.sign(d) * H - p) / d));
    return [a[0] + dx * s * t, a[1] + dz * s * t];
  };
  // A pull along one side is no cut.
  if ([0, 1].some((i) => a[i] * to[i] > 0 && Math.min(Math.abs(a[i]), Math.abs(to[i])) > H - 1.5)) return null;
  const ends = long >= LONG * SIDE ? [a, to] : [edge(-1), edge(1)];
  const pegs = pegsOf(step);
  let best = null;
  for (const p of peg === null ? pegs : [peg]) for (const q of pegs) {
    if (!cuts(p, q)) continue;
    const d = apart(pointOf(p), ends[0]) + apart(pointOf(q), ends[1]) - (straight(p, q) ? fair : 0);
    if (!best || d < best.d) best = { d, line: [p, q] };
  }
  return best?.line ?? null;
}

export function areaOf(poly) {
  let a = 0;
  for (let i = 0; i < poly.length; i++) {
    const [x0, z0] = poly[i];
    const [x1, z1] = poly[(i + 1) % poly.length];
    a += x0 * z1 - x1 * z0;
  }
  return Math.abs(a) / 2;
}
export const middleOf = (poly) => [0, 1].map((k) => (Math.min(...poly.map((p) => p[k])) + Math.max(...poly.map((p) => p[k]))) / 2);

// A piece on the two sides of a line.
function split(poly, [ax, az], [bx, bz]) {
  const side = ([x, z]) => (bx - ax) * (z - az) - (bz - az) * (x - ax);
  const out = [[], []];
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i];
    const q = poly[(i + 1) % poly.length];
    const [sp, sq] = [side(p), side(q)];
    if (sp >= -EPS) out[0].push(p);
    if (sp <= EPS) out[1].push(p);
    if ((sp > EPS && sq < -EPS) || (sp < -EPS && sq > EPS)) {
      const k = sp / (sp - sq);
      const m = [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k];
      out[0].push(m);
      out[1].push(m);
    }
  }
  return out.filter((q) => q.length > 2 && areaOf(q) > 0.01);
}
// The pieces of one cake after all its strings: polygons in the units of the cake.
export function piecesOf(strings) {
  let pieces = [[[-H, -H], [H, -H], [H, H], [-H, H]]];
  for (const [a, b] of strings) pieces = pieces.flatMap((p) => split(p, pointOf(a), pointOf(b)));
  return pieces;
}
// Two pieces are the same when their sides are the same.
export function shapeOf(poly) {
  const clean = poly.filter((p, i) => {
    const a = poly[(i + poly.length - 1) % poly.length];
    const b = poly[(i + 1) % poly.length];
    return Math.abs((p[0] - a[0]) * (b[1] - p[1]) - (p[1] - a[1]) * (b[0] - p[0])) > 0.01;
  });
  return `${clean.length}:${clean.map((p, i) => { const q = clean[(i + 1) % clean.length]; return Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) * 10); }).sort((x, y) => x - y).join('-')}`;
}

// The smallest shape with no corner to the inside around some points.
export function hullOf(points) {
  const ps = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const half = (list) => {
    const out = [];
    for (const p of list) {
      while (out.length > 1) {
        const [a, b] = out.slice(-2);
        if ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) > EPS) break;
        out.pop();
      }
      out.push(p);
    }
    return out.slice(0, -1);
  };
  return [...half(ps), ...half([...ps].reverse())];
}
// So many pieces that lie side by side and make one whole shape: { set: [index, …], poly }, or null.
export function blockOf(pieces, n) {
  const pickNext = (set, from) => {
    if (set.length === n) {
      const poly = hullOf(set.flatMap((i) => pieces[i]));
      return Math.abs(areaOf(poly) - set.reduce((a, i) => a + areaOf(pieces[i]), 0)) < 0.5 ? { set, poly } : null;
    }
    for (let i = from; i < pieces.length; i++) {
      const found = pickNext([...set, i], i + 1);
      if (found) return found;
    }
    return null;
  };
  return pickNext([], 0);
}

// The world hands out the pieces: one for each person, round by round, the biggest first and to the person who has the
// least. Return { shares: [[index of the piece, …] of each person], left: [index, …], sums, fair }.
export function shareOut(pieces, people) {
  const order = pieces.map((p, i) => ({ i, a: areaOf(p) })).sort((x, y) => y.a - x.a || x.i - y.i);
  const shares = Array.from({ length: people }, () => []);
  const sums = Array(people).fill(0);
  // Equal pieces for some persons more than the others stay on the leaf. Pieces of two sizes can still be fair.
  const total = order.reduce((a, x) => a + x.a, 0);
  const each = total / people;
  const can = order.every((x) => x.a <= each + 0.5);
  const rest = can ? 0 : order.length % people;
  const give = rest && order.length > people ? order.slice(0, order.length - rest) : order;
  const left = order.slice(give.length).map((x) => x.i);
  for (const { i, a } of give) {
    const who = sums.reduce((best, s, k) => (s < sums[best] - 0.5 ? k : best), 0);
    if (can && sums[who] + a > each + 0.5) { left.push(i); continue; }
    shares[who].push(i);
    sums[who] += a;
  }
  return { shares, left, sums, fair: !left.length && sums.every((s) => Math.abs(s - each) < 0.5) };
}

export const HALVES = Object.freeze([[12, 60], [36, 84]]);
export const CORNERS = Object.freeze([[0, 48], [24, 72]]);
export const THIRDS = Object.freeze([[8, 64], [16, 56]]);
export const EIGHTHS = Object.freeze([...HALVES, ...CORNERS]);
// The strings that the help lays for so many pieces.
export function waysOf(parts, other = null) {
  if (parts === 2) return [HALVES[0]];
  if (parts === 3) return THIRDS;
  if (parts === 8) return EIGHTHS;
  return other === shapeOf(piecesOf(CORNERS)[0]) ? HALVES : other ? CORNERS : HALVES;
}

// The rounds of a grade. A round: { kind: 'share' (each person gets the same), people, cakes, other (a way that is not
// the one of the round before) } or { kind: 'eight' (eight pieces that are the same), gives: [n, …] (so many pieces for
// each person who asks) or lays: [n, …] (so many pieces that are as much as the piece of bà) }.
export function roundsOf(grade, rng) {
  const g = gradeOf(grade);
  const share = (people, extra = {}) => ({ kind: 'share', people, cakes: 1, step: people === 3 ? 4 : 6, parts: people, skill: 'math.shape.shares', level: 1, ...extra });
  if (g === 0) return [share(2), share(2, { guests: true })];
  if (g === 1) return [share(2), share(4, { level: 2 })];
  if (g === 2) return [share(3, { level: 2 }), share(4, { level: 2 }), share(4, { level: 3, other: true })];
  const eight = (extra) => ({ kind: 'eight', people: 2, cakes: 1, step: 6, parts: 8, skill: 'math.frac.unit', level: 1, ...extra });
  if (g === 3) return [eight({ gives: [1, 2 + Math.floor(rng.next() * 4)] })];
  if (g === 4) return [eight({ lays: rng.shuffle([2, 4]), skill: 'math.frac.equiv' })];
  return [4, 8].map((people, i) => share(people, { cakes: 3, parts: people, skill: 'math.frac.division', level: 1 + i }));
}
// The cut on the morning of Tết that ends the story of Lang Liêu (#237: "EXACTLY the same as the king's house"): other numbers
// than before the king, at each grade. [cakes, people, level]; each cake is cut in the same way.
const TET_CUT = [[[2, 4, 2]], [[2, 6, 3]], [[2, 8, 3]], [[3, 4, 1]], [[2, 3, 2]], [[2, 3, 2], [2, 8, 2]]];
export function tetRounds(grade) {
  const g = gradeOf(grade);
  const common = (a, b) => (b ? common(b, a % b) : a);
  return TET_CUT[g].map(([cakes, people, level]) => {
    const parts = people / common(cakes, people);
    return { kind: 'share', people, cakes, parts, step: parts === 3 ? 4 : 6, skill: g < 3 ? 'math.shape.shares' : 'math.frac.division', level };
  });
}
