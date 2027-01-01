// The sky of the dream (#234): light paper, the sun of the bronze drum with its 14 rays behind the one who speaks, and
// round clouds with the double curl of the old drums and temples. Pure numbers, no WebGL: src/render/dreamsky3d.js draws
// them on a plane that looks at the camera. Units: blocks, x to the right and y up.

export const RAYS = 14;
export const SPIN = 0.05; // radians a second: a ray comes to the place of the next one in about nine seconds
export const INK_LINE = 0.055;
export const COLORS = Object.freeze({ paper: '#f3e6c6', ink: '#1f1b17', ray: '#f0be4b', ring: '#fbe7b0', core: '#fff8e3', cloud: '#dfe7e3', curl: '#9db5bd' });
// The radii of the sun: the tips and the feet of the rays, the pale ring, the gold line, and the light in the middle.
export const SUN = Object.freeze({ tip: 3.28, foot: 2.5, ring: 2.33, line: 1.96, core: 1.88 });
// The star of the rays: the corners of one polygon, tip and foot in turn. more: so much larger on each side (the ink).
export function starOf(more = 0) {
  return Array.from({ length: RAYS * 2 }, (_, i) => {
    const a = (Math.PI * i) / RAYS + Math.PI / 2;
    // A line of the same width along a sharp tip goes farther out than at a foot.
    const r = i % 2 ? SUN.foot + more * 0.55 : SUN.tip + more * 2.1;
    return [Math.cos(a) * r, Math.sin(a) * r];
  });
}
// A cloud: its round parts [x, y, r], and its curls [x, y, r, from, to] (radians).
export const PUFFS = Object.freeze([[-1, -0.1, 0.46], [-0.4, 0.15, 0.58], [0.32, 0.03, 0.7], [1, -0.12, 0.47], [0, -0.36, 0.42]]);
const T = Math.PI * 2;
export const CURLS = Object.freeze([[-0.38, 0.16, 0.34, 0.5, T * 0.92], [0.34, 0.06, 0.38, 0, T], [0.02, -0.2, 0.3, T * 0.42, T * 0.95], [-1.02, -0.1, 0.24, T * 0.3, T * 1.02], [1.02, -0.12, 0.25, T * 0.55, T * 1.2]]);
export const CURL_LINE = 0.055;
// Where the clouds are, from the middle of the sun: [x, y, size]. The first ones are beside the sun; the others are over
// it and under the mat, where a phone that stands has more paper.
export const CLOUDS = Object.freeze([[-4.1, 0.75, 1], [5, 0.48, 1], [-6.9, -1.8, 0.74], [7.25, -2.1, 0.72], [-2.4, 5.1, 0.8], [2.9, 6.6, 0.95], [-3.1, -9.6, 0.9], [2.7, -10.9, 0.75]]);
export const WIDE = 9.5; // a cloud that leaves on one side comes back on the other one
export const DRIFT = 0.12; // blocks a second
export const driftOf = (x, t) => ((((x + t * DRIFT + WIDE) % (WIDE * 2)) + WIDE * 2) % (WIDE * 2)) - WIDE;
// The cloud under the feet of the one who speaks.
export const SEAT = Object.freeze({ size: 1.15, down: 0.95 });
// While the world goes away, k goes from 0 to 1: first the paper comes over the world, and then the dream comes out of
// the paper. { paper: how much the paper covers, dream: is the picture under it the dream? }
export const veil = (k) => ({ paper: k <= 0 || k >= 1 ? 0 : Math.min(1, (1 - Math.abs(k * 2 - 1)) * 1.6), dream: k >= 0.5 });
