// The things of the trade and of the island that fills (issue 248, docs/MAIANTIEM.md, step 14). More of the things of
// src/world/tetthings.js. Pure data, no WebGL. Units: half blocks.
import { still, box, move, sized } from './thingparts.js';

// So many things in lines of `wide`, each `dx` apart and the lines `dz` apart. tray: in the middle of a tray; else they start at
// x = 0 and lie around z = 0.
function lines(n, wide, [dx, dz], tray, one) {
  const k = Number(n);
  const w = Math.max(1, Math.min(Number(wide) || 5, Math.max(k, 1)));
  const rows = Math.max(1, Math.ceil(k / w));
  const x0 = tray ? -((w - 1) * dx) / 2 : dx / 2;
  const [W, D] = [(w * dx) / 2 + 0.14, (rows * dz) / 2 + 0.12];
  return [...(tray ? [box('tray', -W, W, 0, 0.12, -D, D, 'ochre')] : []), ...Array.from({ length: k }, (_, i) => one(`t${i}`, x0 + (i % w) * dx, (Math.floor(i / w) - (rows - 1) / 2) * dz, tray ? 0.12 : 0)).flat()];
}
const tube = (n, x, z, y) => [box(`${n}a`, x - 0.17, x + 0.17, y, y + 0.34, z - 0.5, z + 0.46, 'greenPale'), box(`${n}b`, x - 0.12, x + 0.12, y + 0.05, y + 0.29, z + 0.46, z + 0.52, 'paper', { noInk: true }), box(`${n}c`, x - 0.19, x + 0.19, y, y + 0.36, z - 0.05, z + 0.05, 'green', { noInk: true })];
const melon = (n, x, z, y) => [box(`${n}a`, x - 0.38, x + 0.38, y, y + 0.6, z - 0.38, z + 0.38, 'green'), box(`${n}b`, x - 0.2, x - 0.06, y + 0.05, y + 0.56, z + 0.37, z + 0.41, 'greenDeep', { noInk: true }), box(`${n}c`, x + 0.12, x + 0.26, y + 0.05, y + 0.56, z + 0.37, z + 0.41, 'greenDeep', { noInk: true }), box(`${n}s`, x - 0.06, x + 0.06, y + 0.6, y + 0.72, z - 0.06, z + 0.06, 'ochre')];
const hen = (n, x, z, y, c = 'paper') => [box(`${n}a`, x - 0.38, x + 0.3, y + 0.16, y + 0.66, z - 0.26, z + 0.26, c), box(`${n}t`, x - 0.56, x - 0.36, y + 0.42, y + 0.86, z - 0.12, z + 0.12, c === 'paper' ? 'ash' : 'ink'), box(`${n}h`, x + 0.16, x + 0.46, y + 0.6, y + 1.02, z - 0.16, z + 0.16, c), box(`${n}k`, x + 0.46, x + 0.6, y + 0.74, y + 0.84, z - 0.06, z + 0.06, 'yellow'), box(`${n}r`, x + 0.22, x + 0.42, y + 1.02, y + 1.14, z - 0.05, z + 0.05, 'vermilion'), box(`${n}l`, x - 0.1, x + 0.08, y, y + 0.16, z - 0.14, z + 0.14, 'yellow')];
const cloth = (x, y, z, W, D) => [box('roll', x - W, x + W, y, y + 0.5, z - D, z + D, 'vermilionPale'), ...[-0.5, 0, 0.5].map((k, i) => box(`band${i}`, x + k * W - 0.1, x + k * W + 0.1, y, y + 0.53, z - D - 0.02, z + D + 0.02, 'paper', { noInk: true })), box('end', x - W - 0.06, x - W + 0.1, y - 0.02, y + 0.55, z - D - 0.04, z + D + 0.04, 'vermilion')];
// The house on posts: the middle on the ground, a ladder to the front (+z).
function house() {
  const posts = [[-3, -2.2], [0, -2.2], [3, -2.2], [-3, 2.2], [0, 2.2], [3, 2.2]].map(([x, z], i) => box(`post${i}`, x - 0.18, x + 0.18, 0, 2.7, z - 0.18, z + 0.18, 'wood'));
  const roof = [0, 1, 2, 3, 4, 5].map((i) => box(`roof${i}`, -4.1 + i * 0.12, 4.1 - i * 0.12, 5.6 + i * 0.62, 6.34 + i * 0.62, -3.2 + i * 0.52, 3.2 - i * 0.52, i % 2 ? 'straw' : 'yellowPale'));
  return [...posts, box('floor', -3.5, 3.5, 2.6, 2.95, -2.6, 2.9, 'ochre'), box('back', -3.1, 3.1, 2.95, 5.7, -2.3, -2.1, 'straw'), box('left', -3.1, -2.9, 2.95, 5.7, -2.2, 2.2, 'straw'), box('right', 2.9, 3.1, 2.95, 5.7, -2.2, 2.2, 'straw'), box('front1', -3.1, -0.8, 2.95, 5.7, 2, 2.2, 'straw'), box('front2', 0.8, 3.1, 2.95, 5.7, 2, 2.2, 'straw'), box('door', -0.8, 0.8, 2.95, 5.3, 1.96, 2.04, 'ink'),
    ...roof, box('ridge', -3.6, 3.6, 9.2, 9.45, -0.2, 0.2, 'wood'), ...[0, 1, 2, 3, 4].map((i) => box(`step${i}`, -0.6, 0.6, 0.4 + i * 0.52, 0.56 + i * 0.52, 4.2 - i * 0.28, 4.5 - i * 0.28, 'wood')), box('railL', -0.72, -0.58, 0, 2.9, 3, 4.5, 'ochre', { noInk: true }), box('railR', 0.58, 0.72, 0, 2.9, 3, 4.5, 'ochre', { noInk: true })];
}
function pot(x, z, s) {
  const b = (n, x0, x1, y0, y1, z0, z1, c, o) => box(n, x + x0 * s, x + x1 * s, y0 * s, y1 * s, z + z0 * s, z + z1 * s, c, o);
  return [...[[-0.9, -0.8], [0.9, -0.8], [0, 1]].map(([u, v], i) => b(`stone${i}`, u - 0.3, u + 0.3, 0, 0.8, v - 0.3, v + 0.3, 'ash')), b('fire', -0.35, 0.35, 0, 0.6, -0.35, 0.35, 'vermilion', { noInk: true }), b('low', -0.9, 0.9, 0.8, 1.2, -0.9, 0.9, 'ochre'), b('mid', -1.1, 1.1, 1.2, 2, -1.1, 1.1, 'ochre'), b('lip', -0.95, 0.95, 2, 2.2, -0.95, 0.95, 'wood'), b('rice', -0.75, 0.75, 2.2, 2.26, -0.75, 0.75, 'paper', { noInk: true })];
}
function washing(s = 1) {
  const b = (n, x0, x1, y0, y1, z0, z1, c, o) => box(n, x0 * s, x1 * s, y0 * s, y1 * s, z0 * s, z1 * s, c, o);
  return [b('postL', -3, -2.8, 0, 4, -0.1, 0.1, 'greenPale'), b('postR', 2.8, 3, 0, 4, -0.1, 0.1, 'greenPale'), b('line', -2.9, 2.9, 3.7, 3.8, -0.04, 0.04, 'straw', { noInk: true }), b('a', -2.3, -0.5, 1.5, 3.8, -0.06, 0.06, 'vermilionPale'), b('a2', -2.3, -0.5, 1.5, 1.8, -0.08, 0.08, 'paper', { noInk: true }), b('b', 0, 1.2, 2, 3.8, -0.06, 0.06, 'indigoPale'), b('c', 1.5, 2.4, 2.4, 3.8, -0.06, 0.06, 'yellow')];
}
function boat(s) {
  return [box('hull', -0.7 * s, 0.7 * s, 0, 0.6 * s, -1.3 * s, 1.3 * s, 'wood'), box('in', -0.5 * s, 0.5 * s, 0.5 * s, 0.63 * s, -1.05 * s, 1.05 * s, 'ochre'), box('bow', -0.45 * s, 0.45 * s, 0.1 * s, 0.75 * s, -1.7 * s, -1.3 * s, 'wood'), box('line', -0.72 * s, 0.72 * s, 0.34 * s, 0.44 * s, -1.32 * s, 1.32 * s, 'yellow', { noInk: true })];
}
// What the family can get, in the order of the pictures of the mother (src/stories/mai-an-tiem/trade.js).
const PICTURES = { nha: () => sized(house(), 0.22), ga: () => [...hen('a', -0.35, 0, 0), ...hen('b', 0.5, 0.35, 0, 'ochre')], noi: () => pot(0, 0, 0.7), vai: () => washing(0.42), ruong: () => lines(6, 3, [0.72, 0.72], true, melon), thuyen: () => boat(0.78).map((p) => ({ ...p, at: [p.at[2], p.at[1], p.at[0]], size: [p.size[2], p.size[1], p.size[0]] })) };
const ORDER = Object.keys(PICTURES);

export const TRADE_THINGS = {
  // n tubes, fruits, or hens in lines of wide. tray: 1 on a tray. big: the size in hundredths.
  'ong-xep': (n = 2, wide = 10, tray = 0, big = 100) => still(sized(lines(n, wide, [0.46, 1.12], Number(tray), tube), big / 100), 0.5),
  'dua-xep': (n = 3, wide = 5, tray = 0, big = 100) => still(sized(lines(n, wide, [0.88, 0.88], Number(tray), melon), big / 100), 0.8),
  'ga-xep': (n = 1, big = 100) => still(sized(lines(n, 5, [1.15, 1], 0, hen), big / 100), 1.1),
  'tam-vai': () => still(cloth(1, 0, 0, 0.95, 0.55), 0.6),
  // The mat of the trade: so many rows, each one a line.
  'chieu-doi': (rows = 3, high = 20) => { const [n, h] = [Number(rows), Number(high) / 10]; const D = (n * h) / 2; return still([box('edge', -7.1, 7.1, -0.12, -0.02, -D - 0.5, D + 0.5, 'vermilion'), box('mat', -6.8, 6.8, -0.1, 0, -D - 0.2, D + 0.2, 'yellowPale'), ...Array.from({ length: n - 1 }, (_, i) => box(`l${i}`, -6.6, 6.6, -0.02, 0.02, -D + (i + 1) * h - 0.04, -D + (i + 1) * h + 0.04, 'ochre', { noInk: true }))], 0.1); },
  // A picture of something that the family can get: kind is a place in ORDER.
  'tranh-do': (kind = 0) => still(sized([box('edge', -1.6, 1.6, 0, 0.1, -1.5, 1.5, 'ochre'), box('paper', -1.47, 1.47, 0.1, 0.16, -1.37, 1.37, 'paper', { noInk: true }), ...move(PICTURES[ORDER[Number(kind)]](), 0, 0.16, 0.3)], 1.4), 3),
  'nha-san': () => still(sized(house(), 1.3), 12.5),
  'noi-dat': () => still(pot(0, 0, 1), 2.3),
  'day-phoi': () => still(washing(), 4),
  'thuyen-so': () => still(boat(1.35), 1.1),
};
export const WANTS = Object.freeze(ORDER);
