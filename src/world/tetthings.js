// The things of the second story (#218, docs/BANHCHUNG.md): the leaves, the strings, the sacks and the bowls, the
// open frame with its layers, the wrapped cakes, the big pot, the torch with notches, and the cut cake. Pure data, no
// WebGL. Units: half blocks. Each thing has a key with its numbers (tetLook), so that a work can ask for any size. data/figures.json has one of each, for the prints and the board of the figures.
import { P } from './parts.js';
export { tetKey } from './tetkey.js';
import { still, box, bar, slab, rim, LINE } from './thingparts.js';
import { LIEU_THINGS } from './lieuthings.js';
import { KING_THINGS } from './kingthings.js';
import { ISLAND_THINGS } from './islandthings.js';
import { GARDEN_THINGS } from './gardenthings.js';
import { FIELD_THINGS, VINE_THINGS } from './fieldthings.js';
import { MELON_THINGS } from './melonthings.js';
import { TRADE_THINGS } from './tradethings.js';
import { TOLD_THINGS } from './toldthings.js';

// One small square of the bottom of a frame: the unit of all lengths of the wrap.
export const UNIT = 0.8;
// The layers of a cake from below: rice, beans, meat, beans, rice.
export const LAYERS = Object.freeze(['rice', 'bean', 'meat', 'bean', 'rice']);
const RAW = { rice: 'diep', bean: 'yellow', meat: 'vermilionPale' };
const LAYER_H = { rice: 0.36, bean: 0.24, meat: 0.34 };
const WALL = 0.16;
export const FRAME_HIGH = 1.7;
// The cooked cake from below: the leaf made the rice a pale green, much lighter than the grass (#228).
const CUT = [['riceGreen', 0.58], ['yellow', 0.24], ['vermilionPale', 0.36], ['yellow', 0.24], ['riceGreen', 0.58]];
export const CUT_HIGH = CUT.reduce((a, [, h]) => a + h, 0);

const num = (s) => Number(s) / 8;
const LEAN = [0.42, 0.1]; // how far the top of a crooked cake goes to the side, for each half block up

// The look of a key of a thing of the second story, or null: tet:<name>:<number>:<number>… (THINGS below says what the
// numbers are), and mieng_<x>_<z>_… for a piece of a cut cake with its corners in eighths of a half block (convex).
export function tetLook(key) {
  const k = String(key);
  if (k.startsWith('mieng_')) return { kind: 'tet-thing', name: 'mieng', args: k.slice(6).split('_').map(Number) };
  if (!k.startsWith('tet:')) return null;
  const [name, ...args] = k.slice(4).split(':');
  return THINGS[name] ? { kind: 'tet-thing', name, args } : null;
}
export const pieceKey = (points) => `mieng_${points.flat().map((v) => Math.round(v * 8)).join('_')}`;

// The corners of a body with eight sides; r: from the middle to a side.
const EIGHT = Math.tan(Math.PI / 8);
const eightOf = (r) => Array.from({ length: 8 }, (_, i) => { const a = (Math.PI / 4) * i + Math.PI / 8; const k = r / Math.cos(Math.PI / 8); return [Math.cos(a) * k, Math.sin(a) * k]; });
// A square of n half blocks to each side.
const square = (n) => [[-n, -n], [n, -n], [n, n], [-n, n]];

// A leaf (lá dong): long and wide, with a pale rib in its middle and pointed ends in steps.
function leaf(name, x, y, z, long, wide, along, color = 'green') {
  const at = (u0, u1, v0, v1, y0, y1, c, n) => (along === 'x' ? box(n, x + u0, x + u1, y0, y1, z + v0, z + v1, c) : box(n, x + v0, x + v1, y0, y1, z + u0, z + u1, c));
  const l = long / 2;
  const w = wide / 2;
  return [
    at(-l * 0.72, l * 0.72, -w, w, y, y + 0.07, color, `${name}a`),
    at(-l * 0.88, l * 0.88, -w * 0.66, w * 0.66, y, y + 0.075, color, `${name}b`),
    at(-l, l, -w * 0.3, w * 0.3, y, y + 0.08, color, `${name}c`),
    at(-l, l, -0.05, 0.05, y + 0.08, y + 0.11, 'greenPale', `${name}rib`),
  ];
}

// The half of the size of a thing on the ground, along x and along z: [x, z] (half blocks), or null.
const extents = new Map();
export function extentOf(key) {
  if (!key || !tetLook(key)) return null;
  if (!extents.has(key)) {
    const parts = tetThing(tetLook(key)).parts;
    // A part that turns reaches with both of its sides.
    const reach = (q) => { const [c, s] = [Math.abs(Math.cos(q.turn ?? 0)), Math.abs(Math.sin(q.turn ?? 0))]; return [q.size[0] * c + q.size[2] * s, q.size[0] * s + q.size[2] * c]; };
    extents.set(key, [0, 1].map((i) => Math.max(...parts.map((q) => Math.abs(q.at[i * 2]) + reach(q)[i] / 2))));
  }
  return extents.get(key);
}
export const heightOf = (key) => (key && tetLook(key) ? tetThing(tetLook(key)).height : null);

const THINGS = {
  ...LIEU_THINGS,
  ...KING_THINGS,
  ...ISLAND_THINGS,
  ...GARDEN_THINGS, ...FIELD_THINGS, ...VINE_THINGS, ...MELON_THINGS, ...TRADE_THINGS, ...TOLD_THINGS,
  // The pale ring around a thing that the child chose: x and z are half of its size in eighths of a half block.
  vanh: (x = 8, z = 8) => {
    const [X, Z] = [num(x), num(z)];
    return still([box('n', -X, X, 0, 0.1, -Z, -Z + 0.2, 'paper'), box('s', -X, X, 0, 0.1, Z - 0.2, Z, 'paper'), box('w', -X, -X + 0.2, 0, 0.1, -Z + 0.2, Z - 0.2, 'paper'), box('e', X - 0.2, X, 0, 0.1, -Z + 0.2, Z - 0.2, 'paper')], 0.12);
  },
  // The pale hand of the help: its finger points down at a place (#237).
  'ban-tay': () => still([box('finger', -0.17, 0.17, 0, 1, 0.02, 0.36, 'skin1'), box('palm', -0.62, 0.62, 0.9, 1.6, -0.3, 0.3, 'skin1'), ...[-0.44, 0.44].map((x, i) => box(`fold${i}`, x - 0.17, x + 0.17, 0.62, 0.95, 0.04, 0.36, 'skin1')), box('thumb', -0.9, -0.62, 1, 1.4, -0.18, 0.18, 'skin1'), box('sleeve', -0.5, 0.5, 1.6, 2, -0.36, 0.36, 'paper')], 2),
  'la-dong': () => still(leaf('leaf', 0, 0, 0, 3.6, 1.3, 'x'), 0.2),
  'la-pile': (n = 4) => still(Array.from({ length: Number(n) }, (_, i) => leaf(`l${i}`, (i % 2) * 0.2, i * 0.1, (i % 3) * 0.12, 3.6, 1.3, 'x', i % 2 ? 'greenDeep' : 'green')).flat(), 0.2 + n * 0.1),
  'lat-pile': () => still([...[-0.5, -0.25, 0, 0.25, 0.5].map((z, i) => box(`s${i}`, -1.9 + i * 0.12, 1.9 + (i % 2) * 0.2, 0, 0.12, z - 0.07, z + 0.07, i % 2 ? 'yellowPale' : 'paperDeep')), box('tie', -0.12, 0.12, 0, 0.2, -0.62, 0.62, 'ochre')], 0.3),
  lat: (n = 4) => {
    const len = Number(n) * UNIT;
    return still([box('string', 0, len, 0, 0.14, -0.13, 0.13, 'yellowPale'), ...Array.from({ length: Number(n) + 1 }, (_, i) => box(`m${i}`, i * UNIT - 0.04, i * UNIT + 0.04, 0.13, 0.17, -0.2, 0.2, i % 5 ? 'ochre' : 'vermilion', { mark: true }))], 0.2);
  },
  // A string on the cake: thin and pale, with two short ends; pale: only its marks, before the child lays it.
  'lat-cut': (n = 64, pale = 0) => {
    const l = num(n) / 2;
    if (!Number(pale)) return still([box('string', -l, l, 0, 0.11, -0.09, 0.09, 'yellowPale'), box('end0', -l - 0.22, -l, -0.02, 0.13, -0.13, 0.13, 'yellowPale'), box('end1', l, l + 0.22, -0.02, 0.13, -0.13, 0.13, 'yellowPale')], 0.15);
    const all = Math.max(2, Math.round((2 * l) / 0.75));
    return still(Array.from({ length: all }, (_, i) => { const x = -l + ((i + 0.5) * 2 * l) / all; return box(`d${i}`, x - 0.2, x + 0.2, 0, 0.09, -0.09, 0.09, 'diep', { noInk: true }); }), 0.15);
  },
  'rice-sack': () => still([box('sack', -0.85, 0.85, 0, 1.5, -0.7, 0.7, 'paperDeep'), box('belly', -1, 1, 0.15, 1, -0.82, 0.82, 'paperDeep'), box('roll', -0.92, 0.92, 1.4, 1.65, -0.78, 0.78, 'paper'), box('rice', -0.72, 0.72, 1.62, 1.78, -0.58, 0.58, 'diep')], 1.8),
  'tet-bowl': (kind = 'rice') => {
    const parts = [box('basket', -0.85, 0.85, 0, 0.7, -0.85, 0.85, 'ochre'), box('rim', -0.95, 0.95, 0.62, 0.82, -0.95, 0.95, 'wood'), box('in', -0.78, 0.78, 0.8, 0.98, -0.78, 0.78, RAW[kind] ?? 'diep'), box('top', -0.5, 0.5, 0.96, 1.16, -0.5, 0.5, RAW[kind] ?? 'diep')];
    // Three slices of meat, or some grains, so that each bowl is known also with no color.
    if (kind === 'meat') parts.push(box('fat', -0.5, 0.5, 1.15, 1.19, -0.12, 0.12, 'diep', { mark: true }));
    if (kind === 'bean') for (const [i, [x, z]] of [[-0.3, -0.2], [0.25, 0.1], [-0.05, 0.3]].entries()) parts.push(box(`g${i}`, x - 0.08, x + 0.08, 1.15, 1.2, z - 0.08, z + 0.08, 'ochre', { mark: true }));
    return still(parts, 1.2, { hold: 'front' });
  },
  'la-khung': (w = 4, d = 4) => {
    const x = Number(w) * UNIT;
    const z = Number(d) * UNIT;
    return still([...leaf('n', 0, 0, -z * 0.55, z * 1.1 + 1, x * 0.92, 'z', 'greenDeep'), ...leaf('s', 0, 0, z * 0.55, z * 1.1 + 1, x * 0.92, 'z', 'green'), ...leaf('w', -x * 0.55, 0.05, 0, x * 1.1 + 1, z * 0.92, 'x', 'green'), ...leaf('e', x * 0.55, 0.05, 0, x * 1.1 + 1, z * 0.92, 'x', 'greenDeep')], 0.2);
  },
  // The open frame of leaves. grid: 1 squares on the floor, 4 pale lines on the floor with no square yet, 2 lines at two sides, 3 no floor yet, 10 + h: marks at two
  // sides and h blocks up. gap: 1 the wall on the right does not close; 2 the two sides to the child are open, so that
  // one sees all the layers (the cake of bà).
  khung: (w = 4, d = 4, layers = '0', grid = 0, gap = 0) => {
    const W = (Number(w) * UNIT) / 2;
    const D = (Number(d) * UNIT) / 2;
    const g = Number(grid);
    const parts = [box('floor', -W, W, 0.1, 0.2, -D, D, g === 3 ? 'ochre' : 'greenPale')];
    let y = 0.2;
    const fill = String(layers) === '0' ? [] : [...String(layers)].map((c) => ({ r: 'rice', b: 'bean', m: 'meat' })[c]);
    for (const [i, kind] of fill.entries()) {
      const m = kind === 'meat' ? 0.35 : 0.04;
      parts.push(box(`fill${i}`, -W + m, W - m, y, y + LAYER_H[kind], -D + m, D - m, RAW[kind]));
      y += LAYER_H[kind];
    }
    const top = Math.max(0.55, Math.min(FRAME_HIGH, y - 0.25));
    // The four walls of leaves; the two walls to the camera (+x and +z) are low, so that the child sees the layers.
    parts.push(box('wn', -W - WALL, W + WALL, 0.1, FRAME_HIGH, -D - WALL, -D, 'greenDeep'), box('ww', -W - WALL, -W, 0.1, FRAME_HIGH, -D, D, 'green'));
    if (Number(gap) === 2) parts.push(box('flapS', -W - WALL, W, 0, 0.1, D, D + 1, 'green'), box('flapE', W, W + 1, 0, 0.1, -D, D, 'greenDeep'));
    else parts.push(box('ws', -W - WALL, W + (Number(gap) ? -1 : WALL), 0.1, top, D, D + WALL, 'green'), box('we', W, W + WALL, 0.1, top, -D, D - (Number(gap) ? 1 : 0), 'greenDeep'));
    if (g && g !== 3 && !fill.length) {
      const inside = g === 1 || g === 4;
      const line = g === 4 ? 'paper' : 'greenDeep';
      const thin = g === 4 ? 0.05 : 0.03;
      for (let i = 1; i < Number(w); i++) parts.push(inside ? box(`gx${i}`, -W + i * UNIT - thin, -W + i * UNIT + thin, 0.2, 0.23, -D, D, line, { mark: true }) : box(`gx${i}`, -W + i * UNIT - 0.07, -W + i * UNIT + 0.07, 0.16, FRAME_HIGH + 0.05, -D - WALL - 0.05, -D + 0.05, 'yellowPale', { mark: true }));
      for (let i = 1; i < Number(d); i++) parts.push(inside ? box(`gz${i}`, -W, W, 0.2, 0.23, -D + i * UNIT - thin, -D + i * UNIT + thin, line, { mark: true }) : box(`gz${i}`, -W - WALL - 0.05, -W + 0.05, 0.16, FRAME_HIGH + 0.05, -D + i * UNIT - 0.07, -D + i * UNIT + 0.07, 'yellowPale', { mark: true }));
      // The floor of a tray work is dark: no square lies there yet.
      if (g !== 1) parts[0] = box('floor', -W, W, 0.1, 0.16, -D, D, 'ochre');
      const h = g - 10;
      for (let k = 1; k < h; k++) {
        const up = 0.2 + ((FRAME_HIGH - 0.2) * k) / h;
        parts.push(box(`hx${k}`, -W, W, up - 0.04, up + 0.04, -D, -D + 0.04, 'yellow', { mark: true }), box(`hz${k}`, -W, -W + 0.04, up - 0.04, up + 0.04, -D, D, 'yellow', { mark: true }));
      }
    }
    return still(parts, FRAME_HIGH);
  },
  // A part of the square of leaves: a fourth (small), a half (half), or a half from corner to corner (corner).
  manh: (shape = 'small', turn = 0) => {
    const n = 2 * UNIT;
    if (shape === 'corner') {
      // A half of the frame from corner to corner, with straight sides and its rib along the long one.
      const k = n - 0.03;
      const points = Number(turn) ? [[k, k], [k, -k], [-k, -k]] : [[-k, -k], [-k, k], [k, k]];
      const s = Number(turn) ? 1 : -1;
      const parts = [...slab('la', points, 0.02, 0.12, 'green'), ...rim('rim', points, 0.11, 'ink', 0.07), bar('rib', [s * k * 0.9, s * k * 0.1], [-s * k * 0.1, -s * k * 0.9], 0.12, 0.15, 0.12, 'greenPale')];
      return still(parts, 0.15);
    }
    const w = n / 2;
    const d = shape === 'half' ? n : n / 2;
    return still([box('la', -w + 0.03, w - 0.03, 0.02, 0.12, -d + 0.03, d - 0.03, 'green'), box('rib', -0.06, 0.06, 0.12, 0.15, -d + 0.03, d - 0.03, 'greenPale')], 0.15);
  },
  // A tray with r rows of c leaf squares.
  'khay-hang': (r = 3, c = 3) => {
    const s = 0.76;
    const d = 1.1; // deeper than wide: the camera is low
    const W = (Math.max(3, Number(c)) * s) / 2 + 0.25;
    const D = (Math.max(3, Number(r)) * d) / 2 + 0.25;
    const parts = [box('tray', -W, W, -0.4, 0.14, -D, D, 'wood'), box('in', -W + 0.12, W - 0.12, 0.13, 0.16, -D + 0.12, D - 0.12, 'ochre')];
    for (let i = 0; i < Number(r); i++) for (let k = 0; k < Number(c); k++) parts.push(box(`s${i}-${k}`, -W + 0.25 + k * s + 0.05, -W + 0.25 + (k + 1) * s - 0.05, 0.16, 0.26, -D + 0.25 + i * d + 0.08, -D + 0.25 + (i + 1) * d - 0.08, 'green'));
    return still(parts, 0.4);
  },
  // A tray with a count of leaf squares or of blocks of rice, in rows of ten; after five a small gap.
  'khay-dem': (n = 12, kind = 'la', rows = 0) => {
    const s = 0.95; // a cell is wide, and deep enough for the low camera
    const d = kind === 'gao' ? 0.85 : 1.05;
    const count = Number(n);
    const lines = Math.max(1, Number(rows) || Math.ceil(count / 10));
    const W = 5 * s + 0.35;
    const D = (lines * d) / 2 + 0.2;
    const parts = [box('tray', -W, W, -0.4, 0.14, -D, D, 'wood'), box('in', -W + 0.1, W - 0.1, 0.13, 0.16, -D + 0.1, D - 0.1, 'ochre')];
    for (let i = 0; i < count; i++) {
      const k = i % 10;
      const x = -W + 0.2 + k * s + (k > 4 ? 0.3 : 0);
      const z = -D + 0.2 + Math.floor(i / 10) * d;
      parts.push(box(`s${i}`, x + 0.07, x + s - 0.07, 0.16, kind === 'gao' ? 0.4 : 0.26, z + 0.09, z + d - 0.09, kind === 'gao' ? 'diep' : 'green'));
    }
    return still(parts, 0.45);
  },
  // Leaf squares in the frame of n: count of them, cols in a row. A row that is too long lies over the wall.
  lot: (n = 4, count = 4, cols = 4) => {
    const W = (Number(n) * UNIT) / 2;
    const parts = [];
    for (let i = 0; i < Number(count); i++) {
      const c = i % Number(cols);
      const r = Math.floor(i / Number(cols));
      const over = c >= Number(n) || r >= Number(n);
      const y = over ? 0.62 : 0.2;
      parts.push(box(`s${i}`, -W + c * UNIT + 0.05, -W + (c + 1) * UNIT - 0.05, y, y + 0.08, -W + r * UNIT + 0.05, -W + (r + 1) * UNIT - 0.05, over ? 'yellow' : 'greenPale'));
    }
    return still(parts, 0.7);
  },
  // Blocks of rice in the frame of n, h layers high: count of them. The rest over the rim is too much.
  khoi: (n = 4, h = 2, count = 16) => {
    const N = Number(n);
    const W = (N * UNIT) / 2;
    const high = (FRAME_HIGH - 0.2) / Number(h);
    const parts = [];
    const layer = N * N;
    for (let k = 0, left = Number(count); left > 0; k++, left -= layer) {
      const y = 0.2 + k * high;
      const over = k >= Number(h);
      for (let i = 0; i < Math.min(left, layer); i++) {
        const x = -W + (i % N) * UNIT;
        const z = -W + Math.floor(i / N) * UNIT;
        // Only the blocks that a child can see: the top layer, and the two sides to the camera.
        if (left > layer && i % N !== N - 1 && Math.floor(i / N) !== N - 1) continue;
        parts.push(box(`b${k}-${i}`, x + 0.04, x + UNIT - 0.04, y, y + high - 0.05, z + 0.04, z + UNIT - 0.04, over ? 'yellowPale' : k % 2 ? 'paper' : 'diep'));
      }
    }
    return still(parts, FRAME_HIGH + 0.6);
  },
  // A string that lies straight, with a mark at each hand span: every fifth mark is red.
  'lat-do': (n = 18) => {
    const s = 0.52;
    const len = Number(n) * s;
    return still([box('string', -len / 2, len / 2, 0, 0.14, -0.4, 0.4, 'yellowPale'), ...Array.from({ length: Number(n) + 1 }, (_, i) => box(`m${i}`, -len / 2 + i * s - 0.035, -len / 2 + i * s + 0.035, 0.13, 0.18, i % 5 ? -0.5 : -0.9, i % 5 ? 0.5 : 0.9, i % 5 ? 'wood' : 'vermilion', { mark: true }))], 0.3);
  },
  // The string around a cake of n: len marks of it, and knot marks for the knot. The part that is missing is red dots.
  vong: (n = 4, len = 18, knot = 2) => {
    const N = Number(n);
    const w = (N * UNIT) / 2 + 0.1;
    const y = 0.75;
    const need = 4 * N;
    const have = Math.min(need, Number(len));
    const parts = [];
    // From the corner in front, around the cake, back to that corner.
    const spot = (i) => {
      const side = Math.floor(i / N) % 4;
      const k = -w + 0.1 + ((i % N) + 0.5) * UNIT;
      return side === 0 ? [-k, w, 'x'] : side === 1 ? [-w, -k, 'z'] : side === 2 ? [k, -w, 'x'] : [w, k, 'z'];
    };
    for (let i = 0; i < need; i++) {
      const [x, z, along] = spot(i);
      const l = i < have ? UNIT / 2 : 0.13;
      const t = i < have ? 0.09 : 0.13;
      parts.push(box(`v${i}`, x - (along === 'x' ? l : t), x + (along === 'x' ? l : t), y - 0.1, y + 0.1, z - (along === 'z' ? l : t), z + (along === 'z' ? l : t), i < have ? (i % 2 ? 'yellowPale' : 'paperDeep') : 'vermilion'));
    }
    // The ends: the knot in front, or the end that is too long on the mat.
    const rest = Number(len) - need;
    if (rest > 0 && rest <= Number(knot)) parts.push(box('knot', w - 0.05, w + 0.45, y - 0.25, y + 0.25, w - 0.05, w + 0.45, 'yellowPale'));
    else if (rest > Number(knot)) parts.push(box('tail', w, w + rest * 0.5, 0, 0.14, w, w + 0.3, 'yellowPale'), box('fall', w, w + 0.18, 0, y + 0.1, w, w + 0.18, 'yellowPale'));
    if (rest >= 0 && rest < Number(knot)) for (let i = 0; i < Number(knot) - rest; i++) parts.push(box(`miss${i}`, w + 0.2 + i * 0.5, w + 0.45 + i * 0.5, y - 0.13, y + 0.13, w + 0.1, w + 0.35, 'vermilion'));
    return still(parts, 1.2);
  },
  // Rice that ran out, and one handful of rice, beans, or meat.
  'gao-do': () => still([[-0.9, -0.3, 0.6], [0, 0, 0.9], [0.8, 0.35, 0.55], [0.35, -0.6, 0.35], [-0.5, 0.6, 0.4], [1.3, -0.2, 0.25]].map(([x, z, s], i) => box(`g${i}`, x - s / 2, x + s / 2, 0, 0.1 + s * 0.16, z - s / 2, z + s / 2, i % 2 ? 'paper' : 'diep')), 0.3),
  nam: (kind = 'rice') => still([box('a', -0.45, 0.45, 0, 0.4, -0.3, 0.3, RAW[kind] ?? 'diep'), box('b', -0.3, 0.3, 0, 0.45, -0.45, 0.45, RAW[kind] ?? 'diep')], 0.5),
  // A wrapped cake, n units wide, with 0, 2, or 4 strings, neat (0) or crooked (1 to the right as the child sees it, -1 to
  // the left, #232). A crooked cake leans, and one string and one leaf are loose, so that a child sees it from far (#228).
  goi: (n = 4, ties = 4, crook = 0) => {
    const w = (Number(n) * UNIT) / 2;
    const k = Number(crook) ? 1 : 0;
    const h = Math.min(FRAME_HIGH, 0.9 + Number(n) * 0.16);
    const parts = [box('cake', -w, w, 0, h, -w, w, 'green'), box('fold', -w - 0.02, w + 0.02, h * 0.48, h * 0.54, -w - 0.02, w + 0.02, 'greenDeep')];
    if (k) parts.push(box('flap', -w * 0.15, w + 0.55, h, h + 0.09, w * 0.1, w * 0.85, 'greenPale'), box('flapB', w, w + 0.45, h * 0.3, h * 0.42, w * 0.2, w * 0.9, 'greenPale'));
    const at = [w / 3, -w / 3];
    for (const [i, a] of at.entries()) {
      const slip = k * (i ? 0.45 : 0.1) * w;
      const tie = (id, p, q) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]); return P(id, [l, h + 0.08, 0.16], 'yellowPale', [(p[0] + q[0]) / 2, h / 2 + 0.03, (p[1] + q[1]) / 2], { turn: k ? Math.atan2(-(q[1] - p[1]), q[0] - p[0]) : 0 }); };
      if (Number(ties) >= 2) parts.push(k ? tie(`tx${i}`, [-w - 0.06, a - slip * 0.6], [w + 0.06, a + slip * 0.6]) : box(`tx${i}`, -w - 0.06, w + 0.06, -0.01, h + 0.07, a - 0.08, a + 0.08, 'yellowPale'));
      if (Number(ties) >= 4) parts.push(k ? tie(`tz${i}`, [a + slip * 0.5, -w - 0.06], [a - slip * 0.5, w + 0.06]) : box(`tz${i}`, a - 0.08, a + 0.08, -0.01, h + 0.08, -w - 0.06, w + 0.06, 'yellowPale'));
    }
    // A cake that leans to the left is the other one in a mirror.
    const left = Number(crook) < 0;
    const all = left ? parts.map((q) => ({ ...q, at: [q.at[2], q.at[1], q.at[0]], size: q.turn ? q.size : [q.size[2], q.size[1], q.size[0]], ...(q.turn ? { turn: Math.PI / 2 - q.turn } : {}) })) : parts;
    return still(all, h, { hold: 'front', ...(k ? { skew: left ? [LEAN[1], LEAN[0]] : LEAN } : {}) });
  },
  'banh-tet': () => {
    const parts = [box('long', -2, 2, 0.12, 1.08, -0.6, 0.6, 'green'), box('longB', -2, 2, 0, 1.2, -0.42, 0.42, 'green'), box('ends', -2.12, 2.12, 0.25, 0.95, -0.4, 0.4, 'greenDeep')];
    for (const [i, x] of [-1.5, -0.75, 0, 0.75, 1.5].entries()) parts.push(box(`r${i}`, x - 0.07, x + 0.07, 0.08, 1.12, -0.65, 0.65, 'yellowPale'), box(`rB${i}`, x - 0.07, x + 0.07, -0.02, 1.24, -0.46, 0.46, 'yellowPale'));
    return still(parts, 1.3, { hold: 'front' });
  },
  // The big pot of bronze: eight sides, dark with soot below, a rim, and two rings (#228). It stands on three stones, and
  // the one at the back has no part: the pot covers it.
  // water: 0 (low) to 4 (full); fire: 0 to 2.
  noi: (cakes = 4, water = 4, fire = 0) => {
    const R = 3.1; // from the middle to a side
    const T = 0.26; // the wall
    const Y = 1.5;
    const T0 = Y + 4.3;
    const parts = [];
    for (const [i, [x, z]] of [[2.1, -0.9], [-0.9, 2.1]].entries()) parts.push(box(`stone${i}`, x - 0.6, x + 0.6, 0, Y, z - 0.6, z + 0.6, i % 2 ? 'ashLight' : 'ash'));
    // The middle log is not there when the fire covers it.
    for (const [i, [x, z]] of [[-0.9, 1.6], [0.1, 1.9], [1.1, 1.5]].entries()) if (i !== 1 || !Number(fire)) parts.push(box(`wood${i}`, x - 0.2, x + 0.2, 0, 0.35, z - 1.4, z + 1.9, i % 2 ? 'ochre' : 'wood'));
    // The fire: small (1) or high (2).
    const tall = Number(fire) > 1 ? 1 : 0.5;
    if (Number(fire)) for (const [i, [x, h]] of [[-1.2, 1.7], [-0.2, 2.4], [0.8, 1.8]].entries()) {
      // Each flame is a red block with a thin yellow heart that is higher. Two of them stand at the other side.
      const z = 2.5 - i * 0.2;
      for (const [k, [r, from, to, c, out]] of [[0.36, 0.1, h * 0.7, 'vermilion', 0], [0.18, 0.1, h, 'yellow', 0.08]].entries()) {
        const [a, b] = [Math.max(0.1, from * tall), 0.1 + to * tall];
        parts.push(box(`flame${i}${k}`, x - r, x + r, a, b, z, z + 0.6 + out, c));
        if (i !== 1) parts.push(box(`flameE${i}${k}`, z, z + 0.6 + out, a, b, -x - r, -x + r, c));
      }
    }
    // Each side is a flat piece that turns by one eighth. The sides to the camera are a little lower, so that the child
    // sees the water go down. A side at the back has no ring and no soot: nobody sees them.
    const wide = 2 * EIGHT;
    for (let i = 0; i < 8; i++) {
      const a = (Math.PI / 4) * i; // where the side looks: 0 to +x, a quarter to +z
      const front = Math.cos(a - Math.PI / 4);
      const top = T0 - 0.25 * (1 + front);
      const part = (id, from, to, thick, out, color, extra) => {
        const r = R + out + thick / 2;
        return P(`${id}${i}`, [thick, to - from, wide * (R + out + thick)], color, [Math.cos(a) * r, (from + to) / 2, Math.sin(a) * r], { turn: -a, ...extra });
      };
      parts.push(part('wall', Y, top, T, 0, 'bronze', { noInk: front < -0.1 }), part('rim', top, top + 0.26, T + 0.3, -0.1, 'ochre'));
      if (front > 0.1) parts.push(part('soot', Y - 0.02, Y + 1.25, 0.08, T, 'ink'));
      if (front > -0.1) parts.push(part('ringA', Y + 1.9, Y + 2.1, 0.12, T, 'ochre'), part('ringB', Y + 3, Y + 3.2, 0.12, T, 'ochre'));
    }
    // The dark lines that the water leaves on the wall at the back, one for each step. What is under the water has no
    // parts: nobody sees it, and each part costs time (data/config/limits.json).
    const full = Number(water);
    const level = (k) => Y + 1.5 + k * 0.52;
    const back = (k) => -Math.SQRT1_2 * k;
    for (let k = full; k <= 4; k++) parts.push(P(`l${k}`, [wide * R * 0.9, 0.08, 0.05], k === 1 ? 'vermilion' : 'ink', [back(R - 0.03), level(k), back(R - 0.03)], { mark: true, turn: Math.PI / 4 }));
    // Four strips from side to side are a full body with eight sides.
    for (let i = 0; i < 4; i++) parts.push(P(`water${i}`, [2 * R, level(full) - Y, wide * R], 'indigoPale', [0, (Y + level(full)) / 2, 0], { turn: (Math.PI / 4) * i, noInk: true }));
    const n = level(full) > Y + 2.36 ? 0 : Number(cakes); // the cakes lie under the water
    const spots = n > 4 ? [[-1.7, -1.7], [0, -1.7], [1.7, -1.7], [-1.7, 0], [0, 0], [1.7, 0], [-1.7, 1.7], [0, 1.7], [1.7, 1.7]] : [[-1.15, -1.15], [1.15, -1.15], [-1.15, 1.15], [1.15, 1.15]];
    for (const [i, [x, z]] of spots.slice(0, Math.min(9, n)).entries()) {
      const s = n > 4 ? 0.7 : 0.95;
      const y = Y + 2.3;
      parts.push(box(`cake${i}`, x - s, x + s, y - 1, y, z - s, z + s, 'green'), box(`cx${i}`, x - s - 0.03, x + s + 0.03, y - 1, y + 0.05, z - 0.1, z + 0.1, 'yellowPale'), box(`cz${i}`, x - 0.1, x + 0.1, y - 1, y + 0.06, z - s - 0.03, z + s + 0.03, 'yellowPale'));
    }
    return still(parts, T0 + 0.3, { shadow: 0 });
  },
  // The torch of the night: a bamboo that lies on two forks, long along x, with n notches (torchStep). It burns from the
  // left to the right, one notch in one hour: the flame is at the notch burnt.
  duoc: (n = 8, burnt = 0) => {
    const N = Number(n);
    const b = Math.max(0, Math.min(N, Number(burnt)));
    const s = torchStep(N);
    const x = (k) => -(N * s) / 2 + k * s;
    const y = TORCH_HIGH;
    const parts = [];
    for (const [i, u] of [x(0) - 0.4, x(N) + 0.4].entries()) parts.push(box(`leg${i}`, u - 0.14, u + 0.14, 0, y + 0.45, -0.2, 0.2, 'wood'));
    if (b > 0) parts.push(box('burnt', x(0), x(b), y - 0.1, y + 0.08, -0.12, 0.12, 'ink'));
    // The notches that burned stay there, pale and small, so that a child can count from the start of the night (#237).
    for (let k = 0; k <= N && k <= b; k++) parts.push(box(`old${k}`, x(k) - 0.06, x(k) + 0.06, y - 0.3, y + 0.28, -0.22, 0.22, 'ash'));
    if (b < N) parts.push(box('pole', x(b), x(N), y - 0.28, y + 0.28, -0.3, 0.3, 'paperDeep'));
    for (let k = Math.floor(b) + (b % 1 ? 1 : 0); k <= N; k++) if (k > b) parts.push(box(`k${k}`, x(k) - 0.07, x(k) + 0.07, y - 0.4, y + 0.4, -0.38, 0.38, 'wood'));
    if (b < N) parts.push(box('coal', x(b) - 0.05, x(b) + 0.14, y - 0.3, y + 0.3, -0.32, 0.32, 'vermilion'), box('flame', x(b) - 0.32, x(b) + 0.32, y + 0.2, y + 1.15, -0.32, 0.32, 'vermilion'), box('core', x(b) - 0.18, x(b) + 0.18, y + 0.25, y + 1.6, -0.18, 0.18, 'yellow'));
    return still(parts, y + 1.7);
  },
  // The red string that marks a notch of the torch.
  dau: () => still([box('ring', -0.16, 0.16, TORCH_HIGH - 0.42, TORCH_HIGH + 0.42, -0.42, 0.42, 'vermilion'), box('tailA', -0.13, 0.13, 0.1, TORCH_HIGH - 0.4, 0.3, 0.46, 'vermilion'), box('knot', -0.3, 0.3, TORCH_HIGH + 0.4, TORCH_HIGH + 0.8, -0.2, 0.2, 'vermilion')], TORCH_HIGH + 0.9),
  // The red string around a picture of the time.
  'dau-tranh': () => still([box('l', -1.72, -1.46, 0.1, 3.3, -0.22, 0.16, 'vermilion'), box('r', 1.46, 1.72, 0.1, 3.3, -0.22, 0.16, 'vermilion'), box('t', -1.72, 1.72, 3.06, 3.3, -0.22, 0.16, 'vermilion'), box('b', -1.72, 1.72, 0.1, 0.32, -0.22, 0.16, 'vermilion'), box('knot', -0.35, 0.35, 3.3, 3.75, -0.2, 0.2, 'vermilion')], 3.8),
  // The big woven mat under a work, with a red edge (#228): w and d are its sides in half blocks.
  'chieu-lon': (w = 12, d = 12) => {
    const [W, D] = [Number(w) / 2, Number(d) / 2];
    const E = 0.42;
    const cells = (l) => Math.max(2, Math.round((l - 2 * E) / 1.35));
    const lines = (l, f) => Array.from({ length: cells(l) - 1 }, (_, i) => f(-l / 2 + E + ((i + 1) * (l - 2 * E)) / cells(l), i));
    return still([box('edge', -W, W, -0.3, -0.02, -D, D, 'vermilion'), box('mat', -W + E, W - E, -0.3, 0, -D + E, D - E, 'yellowPale'),
      ...lines(2 * W, (x, i) => box(`x${i}`, x - 0.035, x + 0.035, -0.05, 0.015, -D + E, D - E, 'ochre', { mark: true })),
      ...lines(2 * D, (z, i) => box(`z${i}`, -W + E, W - E, -0.05, 0.015, z - 0.035, z + 0.035, 'ochre', { mark: true }))], 0.1);
  },
  // The mat to lie on, with a red edge and a small pillow.
  chieu: () => still([box('edge', -2.4, 2.4, 0, 0.08, -1.7, 1.7, 'vermilion'), box('mat', -2.1, 2.1, 0.08, 0.12, -1.4, 1.4, 'paper'), box('pillow', -1.9, -1, 0.12, 0.5, -0.9, 0.9, 'indigoPale')], 0.5),
  // The four pictures of the time for the youngest: 0 day, 1 evening, 2 night, 3 morning. The board looks to +z.
  canh: (i = 0) => {
    const W = 1.35;
    const k = Number(i);
    const sky = ['indigoPale', 'vermilionPale', 'indigo', 'yellowPale'][k];
    const land = ['green', 'greenDeep', 'greenDeep', 'greenPale'][k];
    const parts = [box('board', -W - 0.14, W + 0.14, 0.2, 3.1, -0.2, 0, 'wood'), box('sky', -W, W, 0.35, 2.95, 0, 0.06, sky), box('land', -W, W, 0.35, 1.05, 0.06, 0.1, land)];
    if (k === 0) parts.push(box('sun', -0.4, 0.4, 1.9, 2.7, 0.06, 0.12, 'yellow'), box('sunB', -0.55, 0.55, 2.05, 2.55, 0.06, 0.11, 'yellow'));
    if (k === 1) parts.push(box('sun', -0.6, 0.6, 1.05, 1.6, 0.06, 0.09, 'vermilion'), box('sunB', -0.4, 0.4, 1.05, 1.8, 0.06, 0.09, 'vermilion'), box('bird', 0.5, 0.95, 2.3, 2.4, 0.06, 0.09, 'ink'));
    if (k === 2) parts.push(...[[0.7, 2.5], [0.4, 1.5], [-0.9, 1.35], [1, 1.9], [-0.4, 2.65], [0.15, 2.1], [-1, 2.15], [-0.45, 1.75], [1.1, 1.3], [0.95, 2.75], [-0.05, 1.3], [-1.1, 2.7]].map(([x, y], n) => box(`star${n}`, x - 0.08, x + 0.08, y - 0.08, y + 0.08, 0.06, 0.1, 'paper')));
    // The morning: half a sun over the land, and a rooster.
    if (k === 3) parts.push(box('sun', -1.1, -0.2, 1.05, 1.5, 0.06, 0.09, 'yellow'), box('sunB', -0.95, -0.35, 1.05, 1.7, 0.06, 0.09, 'yellow'), box('body', 0.3, 0.9, 1.15, 1.6, 0.1, 0.14, 'vermilion'), box('neck', 0.25, 0.5, 1.5, 2, 0.1, 0.14, 'vermilion'), box('comb', 0.2, 0.5, 2, 2.15, 0.1, 0.14, 'yellow'), box('tail', 0.85, 1.1, 1.4, 1.95, 0.1, 0.14, 'ink'));
    return still(parts, 3.2);
  },
  // A piece of wood for the fire, a coconut shell with a handle for the water, and a puff of steam (size 1 to 3).
  cui: () => still([box('a', -0.2, 0.2, 0, 0.35, -1.3, 1.3, 'ochre'), box('b', 0.25, 0.6, 0, 0.32, -1.1, 1.2, 'wood'), box('c', 0, 0.36, 0.34, 0.66, -1.2, 1.1, 'ochre')], 0.7),
  // Tết in the yard (#223): the cakes hang in a row on a bamboo pole; the gifts of the smith, of the woodcutter, and of a
  // child; and the broom of the clean yard.
  day: (n = 4) => {
    const N = Number(n);
    const w = N * 1.25 + 0.6;
    const parts = [box('pole', -w, w, 3.3, 3.55, -0.13, 0.13, 'yellow')];
    for (const s of [-1, 1]) parts.push(box(`leg${s}`, s * w - 0.15, s * w + 0.15, 0, 3.7, -0.15, 0.15, 'ochre'), box(`foot${s}`, s * w - 0.15, s * w + 0.15, 0, 0.2, -0.9, 0.9, 'ochre'));
    for (let i = 0; i < N; i++) {
      const x = (i - (N - 1) / 2) * 2.5;
      parts.push(box(`tie${i}`, x - 0.06, x + 0.06, 2.4, 3.3, -0.06, 0.06, 'yellowPale'), box(`cake${i}`, x - 0.85, x + 0.85, 0.7, 2.4, -0.4, 0.4, 'green'), box(`a${i}`, x - 0.88, x + 0.88, 1.47, 1.63, -0.43, 0.43, 'yellowPale'), box(`b${i}`, x - 0.08, x + 0.08, 0.67, 2.43, -0.43, 0.43, 'yellowPale'));
    }
    return still(parts, 3.8);
  },
  kieng: () => still([...[[-0.7, -0.5], [0.7, -0.5], [0, 0.75]].map(([x, z], i) => box(`leg${i}`, x - 0.13, x + 0.13, 0, 1, z - 0.13, z + 0.13, 'ink')), box('n', -0.9, 0.9, 0.95, 1.2, -0.7, -0.45, 'ash'), box('s', -0.9, 0.9, 0.95, 1.2, 0.6, 0.85, 'ash'), box('w', -0.9, -0.65, 0.95, 1.2, -0.6, 0.7, 'ash'), box('e', 0.65, 0.9, 0.95, 1.2, -0.6, 0.7, 'ash')], 1.2),
  ong: () => still([box('cup', -0.4, 0.4, 0, 1.5, -0.4, 0.4, 'greenPale'), box('knot', -0.46, 0.46, 0.55, 0.7, -0.46, 0.46, 'green'), box('rim', -0.42, 0.42, 1.45, 1.6, -0.42, 0.42, 'yellowPale'), box('water', -0.28, 0.28, 1.55, 1.64, -0.28, 0.28, 'indigoPale')], 1.6),
  hoa: () => still([box('stems', -0.18, 0.18, 0, 1, -0.18, 0.18, 'green'), box('leafA', -0.6, 0.1, 0.4, 0.55, -0.15, 0.15, 'greenPale'), ...[[-0.35, 1.1, 0], [0.3, 1.25, 0.1], [0, 1.45, -0.25], [0.05, 1.05, 0.35]].map(([x, y, z], i) => box(`f${i}`, x - 0.26, x + 0.26, y - 0.2, y + 0.2, z - 0.26, z + 0.26, i % 2 ? 'yellowPale' : 'yellow'))], 1.7),
  // A peach tree of Tết in a brown jar (#238): bare branches with pink flowers, as in the north.
  dao: () => still([
    box('jar', -0.75, 0.75, 0, 1.1, -0.75, 0.75, 'wood'), box('lip', -0.9, 0.9, 1.1, 1.3, -0.9, 0.9, 'ochre'), box('trunk', -0.14, 0.14, 1.3, 3.4, -0.14, 0.14, 'wood'),
    box('armL', -1.5, -0.1, 2.5, 2.7, -0.1, 0.1, 'wood'), box('upL', -1.55, -1.33, 2.5, 4.1, -0.1, 0.1, 'wood'), box('armR', 0.1, 1.3, 3.1, 3.3, -0.1, 0.1, 'wood'), box('upR', 1.1, 1.32, 3.1, 4.6, -0.1, 0.1, 'wood'), box('top', -0.1, 0.1, 3.4, 5.1, -0.1, 0.1, 'wood'),
    ...[[-1.45, 4.2, 0], [-1.7, 3.3, 0.15], [-0.9, 2.85, 0.15], [-1.1, 3.7, -0.2], [0, 5.2, 0], [-0.35, 4.3, 0.15], [0.4, 4.7, -0.15], [0.3, 3.8, 0.2], [1.2, 4.7, 0], [1.5, 3.9, 0.1], [0.8, 3.45, 0.15], [1, 4.2, -0.2]].map(([x, y, z], i) => box(`f${i}`, x - 0.24, x + 0.24, y - 0.2, y + 0.24, z - 0.24, z + 0.24, i % 3 === 2 ? 'diep' : 'vermilionPale')),
  ], 5.5),
  choi: () => still([box('stick', -1.9, 0.9, 0.2, 0.4, -0.1, 0.1, 'ochre'), box('brush', 0.8, 2.3, 0, 0.55, -0.55, 0.55, 'yellowPale'), box('tie', 0.85, 1.05, 0, 0.6, -0.6, 0.6, 'wood')], 0.6),
  // The picture of the title screen in the days of Tết: the pot with its fire, the mat, and the cakes.
  yard: () => still([...THINGS.noi(4, 3, 2).parts, box('mat', 3.6, 8.4, 0, 0.08, -2.4, 3.4, 'yellowPale'), box('matE', 3.6, 8.4, 0, 0.1, 3.1, 3.4, 'vermilion'), ...[[4.9, 0.3], [6.9, 0.3], [5.9, 2]].flatMap(([x, z], i) => [box(`c${i}`, x - 0.75, x + 0.75, 0.1, 1, z - 0.75, z + 0.75, 'green'), box(`cx${i}`, x - 0.78, x + 0.78, 0.1, 1.04, z - 0.09, z + 0.09, 'yellowPale'), box(`cz${i}`, x - 0.09, x + 0.09, 0.1, 1.05, z - 0.78, z + 0.78, 'yellowPale')])], 6.4),
  gao: () => still([box('bowl', -0.5, 0.5, 0, 0.55, -0.5, 0.5, 'wood'), box('water', -0.4, 0.4, 0.5, 0.58, -0.4, 0.4, 'indigoPale'), box('hand', 0.5, 1.7, 0.35, 0.5, -0.1, 0.1, 'ochre')], 0.6),
  hoi: (size = 2) => { const r = 0.25 + Number(size) * 0.18; return still([box('a', -r, r, 0, r * 1.5, -r, r, 'paper'), box('b', -r * 1.5, r * 0.4, r * 0.3, r * 1.2, -r * 0.7, r * 1.1, 'diep')], 1); },
  // The cooked cake with its leaves open.
  'banh-mo': (n = 5) => {
    const h = (Number(n) * UNIT) / 2;
    return still([...leavesUnder(h), ...pieceParts(square(h))], CUT_HIGH);
  },
  'banh-giay': () => still([box('a', -0.9, 0.9, 0.05, 0.6, -0.55, 0.55, 'diep'), box('b', -0.55, 0.55, 0.05, 0.6, -0.9, 0.9, 'diep'), box('c', -0.75, 0.75, 0, 0.7, -0.75, 0.75, 'diep'), box('d', -0.45, 0.45, 0.6, 0.82, -0.45, 0.45, 'paper'), box('leaf', -1.05, 1.05, 0, 0.06, -1.05, 1.05, 'green')], 0.85),
  // The open leaves under a cake of n half blocks.
  'mam-la': (n = 8) => {
    const s = Number(n) / 2;
    return still([box('la', -s - 0.7, s + 0.7, 0, 0.1, -s - 0.7, s + 0.7, 'greenDeep'), box('laB', -s - 1.2, s + 1.2, 0, 0.08, -s * 0.7, s * 0.7, 'green'), box('laC', -s * 0.7, s * 0.7, 0, 0.08, -s - 1.2, s + 1.2, 'green')], 0.12);
  },
  bowl: () => still([box('foot', -0.45, 0.45, 0, 0.2, -0.45, 0.45, 'indigoPale'), box('bowl', -0.8, 0.8, 0.15, 0.6, -0.8, 0.8, 'indigoPale'), box('in', -0.62, 0.62, 0.55, 0.64, -0.62, 0.62, 'diep')], 0.7, { hold: 'front' }),
  // A small piece on a leaf, in two hands (#237): the cake that goes around. eaten: after the first bite.
  'mieng-tay': (eaten = 0) => {
    const k = Number(eaten) ? 0.3 : 0.48;
    return still([box('leaf', -0.72, 0.72, 0, 0.08, -0.6, 0.6, 'greenDeep'), box('low', -k, k, 0.08, 0.3, -0.42, 0.42, 'riceGreen'), box('bean', -k, k, 0.3, 0.4, -0.42, 0.42, 'yellow'), box('meat', -k, k, 0.4, 0.5, -0.42, 0.42, 'vermilionPale'), box('top', -k, k, 0.5, 0.72, -0.42, 0.42, 'riceGreen')], 0.75);
  },
  mieng: (...q) => still(pieceParts(cornersOf(q)), CUT_HIGH),
  // The leaf of a portion (#231): it has the form of the portion, and a dashed line goes around it. Each open place shows
  // its dark green.
  'la-phan': (...q) => { const p = cornersOf(q); return still([...slab('la', p, 0, 0.06, 'greenDeep'), ...rim('edge', p, 0.06, 'yellowPale', 0.1)], 0.1); },
  // The same piece in a bowl: scale is in hundredths.
  phan: (scale, ...q) => {
    const k = Number(scale) / 100;
    return still(pieceParts(cornersOf(q)).filter((p) => !/^(grain|m\d)/.test(p.name)).map((p) => ({ ...p, size: p.size.map((x) => x * k), at: p.at.map((x) => x * k), ...(p.tri ? { tri: p.tri.map((c) => c.map((x) => x * k)) } : {}) })), CUT_HIGH * k);
  },
  // The open leaves under a cake: size (eighths of a half block) is the side of the cake, step the units of the cake (24
  // for one side) from one notch to the next. A notch is a small flat mark on the edge of the leaf (#228).
  thot: (size = 64, step = 6) => {
    const s = num(size) / 2;
    const n = 24 / Number(step);
    const parts = leavesUnder(s);
    const e = s + LEAF * 0.55;
    const l = Math.min(0.28, (s / n) * 0.55);
    for (let i = 0; i <= n; i++) {
      const k = (-1 + (2 * i) / n) * s;
      for (const [id, x, z, dx, dz] of [['a', k, -e, l, 0.08], ['b', e, k, 0.08, l], ['c', k, e, l, 0.08], ['d', -e, k, 0.08, l]]) parts.push(box(`${id}${i}`, x - dx, x + dx, 0.05, 0.1, z - dz, z + dz, 'yellowPale', { mark: true }));
    }
    return still(parts, 0.2);
  },
};
// The torch: the way from one notch to the next (half blocks), and how high it lies.
export const torchStep = (n) => Math.min(1.5, 13 / Math.max(1, Number(n)));
export const TORCH_HIGH = 1.1;

const cornersOf = (q) => Array.from({ length: q.length / 2 }, (_, i) => [q[i * 2] / 8, q[i * 2 + 1] / 8]);

// The dark leaves under an open cake of h half blocks to each side: larger than the cake, with two pale ribs.
export const LEAF = 0.8; // half blocks: the leaf around the cake
function leavesUnder(h) {
  const s = h + LEAF;
  return [box('la', -s, s, 0, 0.05, -s, s, 'greenDeep'), ...[-1, 1].flatMap((k) => [box(`ribX${k}`, -s, s, 0.04, 0.06, k * (h + LEAF * 0.2) - 0.03, k * (h + LEAF * 0.2) + 0.03, 'green', { mark: true }), box(`ribZ${k}`, k * (h + LEAF * 0.2) - 0.03, k * (h + LEAF * 0.2) + 0.03, 0.04, 0.06, -s, s, 'green', { mark: true })])];
}

// The parts of a piece with convex corners [[x, z], …] (half blocks): the five layers with straight sides, also when
// the cut goes from corner to corner, the ink along its sides, and some grains of rice on its top.
const GRAIN = 0.62; // half blocks from one grain to the next
const GRAINS = 26; // at most
function pieceParts(points) {
  const parts = [];
  let y = 0;
  for (const [k, [color, high]] of CUT.entries()) {
    parts.push(...slab(`s${k}-`, points, y, y + high, color));
    y += high;
    if (k < CUT.length - 1 && points.length < 6) parts.push(...rim(`m${k}-`, points, y, 'ink', 0.05));
  }
  parts.push(...rim('top', points, y), ...rim('low', points, 0.03), ...points.map(([x, z], i) => box(`post${i}`, x - LINE / 2, x + LINE / 2, 0, y, z - LINE / 2, z + LINE / 2, 'ink', { mark: true })));
  const inside = ([x, z], gap) => points.every(([ax, az], i) => {
    const [bx, bz] = points[(i + 1) % points.length];
    return Math.abs((bx - ax) * (z - az) - (bz - az) * (x - ax)) / Math.hypot(bx - ax, bz - az) > gap;
  }) && within([x, z], points);
  const [w, d] = [0, 1].map((k) => Math.max(...points.map((p) => Math.abs(p[k]))));
  const at = [];
  const step = Math.max(GRAIN, Math.sqrt((4 * w * d) / GRAINS));
  for (let i = 0; -w + (i + 0.5) * step < w; i++) {
    for (let j = 0; -d + (j + 0.5) * step < d; j++) {
      const q = [-w + (i + 0.5 + 0.3 * Math.sin(i * 7.1 + j * 3.3)) * step, -d + (j + 0.5 + 0.3 * Math.cos(i * 2.7 + j * 5.9)) * step];
      if (inside(q, 0.22)) at.push(q);
    }
  }
  for (const [i, [x, z]] of at.slice(0, GRAINS).entries()) {
    const a = i * 2.1;
    parts.push(bar(`grain${i}`, [x - Math.cos(a) * 0.13, z - Math.sin(a) * 0.13], [x + Math.cos(a) * 0.13, z + Math.sin(a) * 0.13], y, y + 0.02, 0.09, 'diep', { mark: true }));
  }
  return parts;
}
// Is a point in a body with convex corners?
function within([x, z], points) {
  const side = points.map(([ax, az], i) => { const [bx, bz] = points[(i + 1) % points.length]; return Math.sign((bx - ax) * (z - az) - (bz - az) * (x - ax)); });
  return side.every((k) => k >= 0) || side.every((k) => k <= 0);
}

// The figure of a look of tetLook, or null.
export function tetThing(look) {
  return look.kind === 'tet-thing' && THINGS[look.name] ? THINGS[look.name](...look.args) : null;
}
