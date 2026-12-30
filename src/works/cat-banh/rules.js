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
// each person who asks) or lays: [n, …] (so many pieces that are as much as the piece of bà) }. start: the string of a
// press with no touch, which is not in the middle (for three cakes it is askew too: three times a fourth and three
// fourths would be fair for four persons).
export function roundsOf(grade, rng) {
  const g = gradeOf(grade);
  const start = () => rng.pick([[6, 66], [18, 54], [30, 90], [42, 78]]);
  const share = (people, extra = {}) => ({ kind: 'share', people, cakes: 1, step: people === 3 ? 4 : 6, parts: people, start: people === 3 ? rng.pick([[4, 68], [20, 52]]) : start(), skill: 'math.shape.shares', level: 1, ...extra });
  if (g === 0) return [share(2), share(2, { guests: true })];
  if (g === 1) return [share(2), share(4, { level: 2 })];
  if (g === 2) return [share(3, { level: 2 }), share(4, { level: 2 }), share(4, { level: 3, other: true })];
  const eight = (extra) => ({ kind: 'eight', people: 2, cakes: 1, step: 6, parts: 8, start: start(), skill: 'math.frac.unit', level: 1, ...extra });
  if (g === 3) return [eight({ gives: [1, 2 + Math.floor(rng.next() * 4)] })];
  if (g === 4) return [eight({ lays: rng.shuffle([2, 4]), skill: 'math.frac.equiv' })];
  return [4, 8].map((people, i) => share(people, { cakes: 3, parts: people, start: rng.pick([[6, 60], [18, 60], [30, 84], [42, 84]]), skill: 'math.frac.division', level: 1 + i }));
}
