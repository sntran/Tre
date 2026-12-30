// The looks of the cut (#221): the cake and its pieces, the pegs, the strings, and their places on the mat. The top of
// a cake is a square with its corner to the child, so all its sides are in view. No WebGL, no state.
import { tetKey, pieceKey, CUT_HIGH } from '../../world/tetthings.js';
import { pointOf, middleOf, SIDE } from './rules.js';

const HALF = Math.SQRT1_2;
const OUT = 1.05; // the pegs stand a little outside of the cake
export const TOP = CUT_HIGH + 0.04;
export const KNOT = 'tet:nut';
export const BOARD = (set, step) => tetKey('thot', Math.round(SIDE * set.unit * 8), step);

// A point of the cake (its own units) on the mat: [u, v].
export const onMat = (centre, unit, [x, z]) => [centre[0] + (x - z) * HALF * unit, centre[1] + (x + z) * HALF * unit];
export const pegAt = (centre, unit, peg) => onMat(centre, unit, pointOf(peg).map((k) => k * OUT + Math.sign(k) * (Math.abs(k) === SIDE / 2 ? 0.25 / unit : 0)));
// A piece: its look (its corners from its own middle) and its place.
export function pieceOf(poly, centre, unit) {
  const m = middleOf(poly);
  return { look: pieceKey(poly.map((p) => [(p[0] - m[0]) * unit, (p[1] - m[1]) * unit])), at: onMat(centre, unit, m), points: poly.map((p) => [(p[0] - m[0]) * unit, (p[1] - m[1]) * unit]) };
}
// The same piece in a bowl: smaller in all its sizes.
export const bowlKey = (points, scale) => tetKey('phan', Math.round(scale * 100), ...points.flat().map((k) => Math.round(k * 8)));
// A string from one place of the mat to another: its look, its middle, and its turn.
export function stringOf([u0, v0], [u1, v1]) {
  const [dx, dz] = [(v1 - v0 + u1 - u0) * HALF, (v1 - v0 - (u1 - u0)) * HALF];
  return { look: tetKey('lat-cut', Math.round(Math.hypot(u1 - u0, v1 - v0) * 8)), u: (u0 + u1) / 2, v: (v0 + v1) / 2, turn: Math.atan2(-dz, dx) };
}
