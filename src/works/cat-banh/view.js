// The looks of the cut (#221): the cake and its pieces, the pegs, the strings, and their places on the mat. The top of
// a cake is a square with its corner to the child, so all its sides are in view. No WebGL, no state.
import { tetKey, pieceKey, CUT_HIGH, UNIT } from '../../world/tetthings.js';
import { pointOf, middleOf, SIDE } from './rules.js';

const HALF = Math.SQRT1_2;
// The top of a cake, where the finger is, and a string on it: at most 4 pixels from the line of the finger, also on a
// tablet (#231).
export const TOP = CUT_HIGH;
export const LIE = TOP + 0.02;
export const MAT = ({ mat: [, half] }) => tetKey('chieu-lon', half * Math.SQRT2, half * Math.SQRT2);
// The cake in its leaves is as big as the open one, so that nothing grows when the leaves come off (#228).
export const WRAPPED = (set, crook) => tetKey('goi', Math.round((SIDE * set.unit * 10) / UNIT) / 10, 4, crook);
export const BOARD = (set, step) => tetKey('thot', Math.round(SIDE * set.unit * 8), step);

// A point of the cake (its own units) on the mat: [u, v].
export const onMat = (centre, unit, [x, z]) => [centre[0] + (x - z) * HALF * unit, centre[1] + (x + z) * HALF * unit];
// The other way: a place of the mat in the units of the cake.
export const onCake = (centre, unit, [u, v]) => { const [a, b] = [(u - centre[0]) / unit, (v - centre[1]) / unit]; return [(a + b) * HALF, (b - a) * HALF]; };
// The end of a string is at the edge of the top, under the finger that pulled it there (#231: it was over the notch of the
// leaf, and the string was longer than the cake).
export const pegAt = (centre, unit, peg) => onMat(centre, unit, pointOf(peg));
// A piece: its look (its corners from its own middle) and its place.
export function pieceOf(poly, centre, unit) {
  const m = middleOf(poly);
  return { look: pieceKey(poly.map((p) => [(p[0] - m[0]) * unit, (p[1] - m[1]) * unit])), at: onMat(centre, unit, m), points: poly.map((p) => [(p[0] - m[0]) * unit, (p[1] - m[1]) * unit]) };
}
// The same piece in a bowl: smaller in all its sizes.
export const bowlKey = (points, scale) => tetKey('phan', Math.round(scale * 100), ...points.flat().map((k) => Math.round(k * 8)));
// The leaf under some pieces, a little larger than they are (#231): each place with no piece shows its dark green.
const AROUND = 0.3; // half blocks
export function leafKey(points) {
  const k = 1 + AROUND / Math.max(...points.flat().map(Math.abs));
  return tetKey('la-phan', ...points.flat().map((x) => Math.round(x * k * 8)));
}
// A bar of cake that lies straight to the picture, from one side to the other: its corners from its middle.
export const barOf = (long, wide) => [[-long / 2, -wide / 2], [long / 2, -wide / 2], [long / 2, wide / 2], [-long / 2, wide / 2]].map(([u, v]) => [(v + u) * HALF, (v - u) * HALF]);
// A string from one place of the mat to another: its look, its middle, and its turn. pale: it does not lie there yet.
export function stringOf([u0, v0], [u1, v1], pale = false) {
  const [dx, dz] = [(v1 - v0 + u1 - u0) * HALF, (v1 - v0 - (u1 - u0)) * HALF];
  return { look: tetKey('lat-cut', Math.round(Math.hypot(u1 - u0, v1 - v0) * 8), pale ? 1 : 0), u: (u0 + u1) / 2, v: (v0 + v1) / 2, turn: Math.atan2(-dz, dx) };
}
