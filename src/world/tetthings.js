// The things of the second story (#218, docs/BANHCHUNG.md): the leaves, the strings, the sacks and the bowls, the
// open frame with its layers, the wrapped cakes, the big pot, the torch with notches, and the cut cake. Pure data, no
// WebGL. Units: half blocks. Each thing has a key with its numbers (tetLook), so that a work can ask for any size. data/figures.json has one of each, for the prints and the board of the figures.
import { P } from './parts.js';

const still = (parts, height, extra = {}) => ({ kind: 'still', parts, scale: 1, height, shadow: 0, ...extra });
// One small square of the bottom of a frame: the unit of all lengths of the wrap.
export const UNIT = 0.8;
// The layers of a cake from below: rice, beans, meat, beans, rice.
export const LAYERS = Object.freeze(['rice', 'bean', 'meat', 'bean', 'rice']);
const RAW = { rice: 'diep', bean: 'yellow', meat: 'vermilionPale' };
const LAYER_H = { rice: 0.36, bean: 0.24, meat: 0.34 };
const WALL = 0.16;
export const FRAME_HIGH = 1.7;
// The cooked cake: the leaf made the rice green.
const CUT = [['greenPale', 0.55], ['yellow', 0.22], ['vermilionPale', 0.4], ['yellow', 0.22], ['greenPale', 0.55]];
export const CUT_HIGH = CUT.reduce((a, [, h]) => a + h, 0);

const num = (s) => Number(s) / 8;

// The look of a key of a thing of the second story, or null: tet:<name>:<number>:<number>… (THINGS below says what the
// numbers are), and mieng_<x>_<z>_… for a piece of a cut cake with its corners in eighths of a half block (convex).
export function tetLook(key) {
  const k = String(key);
  if (k.startsWith('mieng_')) return { kind: 'tet-thing', name: 'mieng', args: k.slice(6).split('_').map(Number) };
  if (!k.startsWith('tet:')) return null;
  const [name, ...args] = k.slice(4).split(':');
  return THINGS[name] ? { kind: 'tet-thing', name, args } : null;
}
export const tetKey = (name, ...args) => `tet:${[name, ...args].join(':')}`;
export const pieceKey = (points) => `mieng_${points.flat().map((v) => Math.round(v * 8)).join('_')}`;

const box = (name, x0, x1, y0, y1, z0, z1, color, extra) => P(name, [x1 - x0, y1 - y0, z1 - z0], color, [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], extra);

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
export function extentOf(key) {
  const look = tetLook(key ?? '');
  if (!look) return null;
  const parts = tetThing(look).parts;
  return [0, 2].map((i) => Math.max(...parts.map((q) => Math.abs(q.at[i]) + q.size[i] / 2)));
}

const THINGS = {
  // The pale ring around a thing that the child chose: x and z are half of its size in eighths of a half block.
  vanh: (x = 8, z = 8) => {
    const [X, Z] = [num(x), num(z)];
    return still([box('n', -X, X, 0, 0.1, -Z, -Z + 0.2, 'paper'), box('s', -X, X, 0, 0.1, Z - 0.2, Z, 'paper'), box('w', -X, -X + 0.2, 0, 0.1, -Z + 0.2, Z - 0.2, 'paper'), box('e', X - 0.2, X, 0, 0.1, -Z + 0.2, Z - 0.2, 'paper')], 0.12);
  },
  'la-dong': () => still(leaf('leaf', 0, 0, 0, 3.6, 1.3, 'x'), 0.2),
  'la-pile': (n = 4) => still(Array.from({ length: Number(n) }, (_, i) => leaf(`l${i}`, (i % 2) * 0.2, i * 0.1, (i % 3) * 0.12, 3.6, 1.3, 'x', i % 2 ? 'greenDeep' : 'green')).flat(), 0.2 + n * 0.1),
  'lat-pile': () => still([...[-0.5, -0.25, 0, 0.25, 0.5].map((z, i) => box(`s${i}`, -1.9 + i * 0.12, 1.9 + (i % 2) * 0.2, 0, 0.12, z - 0.07, z + 0.07, i % 2 ? 'yellowPale' : 'paperDeep')), box('tie', -0.12, 0.12, 0, 0.2, -0.62, 0.62, 'ochre')], 0.3),
  lat: (n = 4) => {
    const len = Number(n) * UNIT;
    return still([box('string', 0, len, 0, 0.14, -0.13, 0.13, 'yellowPale'), ...Array.from({ length: Number(n) + 1 }, (_, i) => box(`m${i}`, i * UNIT - 0.04, i * UNIT + 0.04, 0.13, 0.17, -0.2, 0.2, i % 5 ? 'ochre' : 'vermilion', { mark: true }))], 0.2);
  },
  // A string on the cake; pale: only its marks, before the child lays it.
  'lat-cut': (n = 64, pale = 0) => (Number(pale) ? still(Array.from({ length: Math.max(2, Math.round(num(n) / 0.9)) }, (_, i, all = Math.max(2, Math.round(num(n) / 0.9))) => { const x = -num(n) / 2 + ((i + 0.5) * num(n)) / all; return box(`d${i}`, x - 0.24, x + 0.24, 0, 0.1, -0.12, 0.12, 'paper', { noInk: true }); }), 0.2) : still([box('string', -num(n) / 2, num(n) / 2, 0, 0.16, -0.14, 0.14, 'paper'), box('end0', -num(n) / 2 - 0.1, -num(n) / 2 + 0.3, -0.02, 0.17, -0.13, 0.13, 'ochre'), box('end1', num(n) / 2 - 0.3, num(n) / 2 + 0.1, -0.02, 0.17, -0.13, 0.13, 'ochre')], 0.2)),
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
  // The open frame of leaves. grid: 1 squares on the floor, 2 marks at two sides, 3 no floor yet, 10 + h: marks at two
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
      const inside = g === 1;
      for (let i = 1; i < Number(w); i++) parts.push(inside ? box(`gx${i}`, -W + i * UNIT - 0.03, -W + i * UNIT + 0.03, 0.2, 0.23, -D, D, 'greenDeep', { mark: true }) : box(`gx${i}`, -W + i * UNIT - 0.06, -W + i * UNIT + 0.06, FRAME_HIGH - 0.02, FRAME_HIGH + 0.05, -D - WALL - 0.05, -D + 0.05, 'yellow', { mark: true }));
      for (let i = 1; i < Number(d); i++) parts.push(inside ? box(`gz${i}`, -W, W, 0.2, 0.23, -D + i * UNIT - 0.03, -D + i * UNIT + 0.03, 'greenDeep', { mark: true }) : box(`gz${i}`, -W - WALL - 0.05, -W + 0.05, FRAME_HIGH - 0.02, FRAME_HIGH + 0.05, -D + i * UNIT - 0.06, -D + i * UNIT + 0.06, 'yellow', { mark: true }));
      // The floor of a tray work is dark: no square lies there yet.
      if (!inside) parts[0] = box('floor', -W, W, 0.1, 0.16, -D, D, 'ochre');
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
      const parts = [];
      const rows = 8;
      for (let i = 0; i < rows; i++) {
        const z = -n + (i * 2 * n) / rows;
        const w = ((i + 0.5) * 2 * n) / rows;
        parts.push(Number(turn) ? box(`r${i}`, n - w, n, 0.02, 0.12, -z - (2 * n) / rows, -z, i % 2 ? 'green' : 'greenDeep') : box(`r${i}`, -n, -n + w, 0.02, 0.12, z, z + (2 * n) / rows, i % 2 ? 'green' : 'greenDeep'));
      }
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
  // A wrapped cake, n units wide, with 0, 2, or 4 strings, neat (0) or crooked (1).
  goi: (n = 4, ties = 4, crook = 0) => {
    const w = (Number(n) * UNIT) / 2;
    const k = Number(crook);
    const h = Math.min(FRAME_HIGH, 0.9 + Number(n) * 0.16);
    const parts = [box('cake', -w, w, 0, h, -w, w, 'green'), box('fold', -w - 0.02, w + 0.02, h * 0.48, h * 0.54, -w - 0.02, w + 0.02, 'greenDeep')];
    // A crooked cake: a corner that stands out, and a leaf that is a little loose.
    if (k) parts.push(box('corner', w * 0.35, w + 0.14 * k, h * 0.12, h * 0.8, w * 0.4, w + 0.12 * k, 'greenDeep'), box('flap', -w * 0.7, w * 0.2, h, h + 0.1 * k, -w * 0.8, -w * 0.1, 'greenPale'));
    const at = [w / 3, -w / 3];
    for (const [i, a] of at.entries()) {
      const s = k * (i ? 0.12 : -0.05);
      if (Number(ties) >= 2) parts.push(box(`tx${i}`, -w - 0.06, w + 0.06, -0.01, h + 0.07, a - 0.08 + s, a + 0.08 + s, 'yellowPale'));
      if (Number(ties) >= 4) parts.push(box(`tz${i}`, a - 0.08 - s, a + 0.08 - s, -0.01, h + 0.08, -w - 0.06, w + 0.06, 'yellowPale'));
    }
    return still(parts, h, { hold: 'front' });
  },
  'banh-tet': () => {
    const parts = [box('long', -2, 2, 0.12, 1.08, -0.6, 0.6, 'green'), box('longB', -2, 2, 0, 1.2, -0.42, 0.42, 'green'), box('ends', -2.12, 2.12, 0.25, 0.95, -0.4, 0.4, 'greenDeep')];
    for (const [i, x] of [-1.5, -0.75, 0, 0.75, 1.5].entries()) parts.push(box(`r${i}`, x - 0.07, x + 0.07, 0.08, 1.12, -0.65, 0.65, 'yellowPale'), box(`rB${i}`, x - 0.07, x + 0.07, -0.02, 1.24, -0.46, 0.46, 'yellowPale'));
    return still(parts, 1.3, { hold: 'front' });
  },
  // The big pot. water: 0 (low) to 4 (full); fire: 0 to 2.
  noi: (cakes = 4, water = 4, fire = 0) => {
    const W = 2.6;
    const Y = 1.5;
    const H = 4.6;
    const parts = [];
    for (const [i, [x, z]] of [[-1.9, -1.9], [1.9, -1.9], [-1.9, 1.9], [1.9, 1.9]].entries()) parts.push(box(`stone${i}`, x - 0.6, x + 0.6, 0, Y, z - 0.6, z + 0.6, i % 2 ? 'ashLight' : 'ash'));
    for (const [i, [x, z]] of [[-0.9, 1.6], [0.1, 1.9], [1.1, 1.5]].entries()) parts.push(box(`wood${i}`, x - 0.2, x + 0.2, 0, 0.35, z - 1.4, z + 1.9, i % 2 ? 'ochre' : 'wood'));
    // The fire: small (1) or high (2).
    const tall = Number(fire) > 1 ? 1 : 0.5;
    if (Number(fire)) for (const [i, [x, h]] of [[-1.4, 1.7], [-0.5, 2.4], [0.4, 1.8], [1.3, 2.2]].entries()) {
      // Each flame is a red block with a yellow heart, and it gets thin at its end.
      const z = 2.2 + (i % 2) * 0.35;
      for (const [k, [r, from, to, c, out]] of [[0.36, 0.1, h * 0.65, 'vermilion', 0], [0.18, h * 0.65, h, 'vermilion', 0], [0.19, 0.1, h * 0.5, 'yellow', 0.08]].entries()) {
        const [a, b] = [Math.max(0.1, from * tall), 0.1 + to * tall];
        parts.push(box(`flame${i}${k}`, x - r, x + r, a, b, z, z + 0.6 + out, c), box(`flameE${i}${k}`, z, z + 0.6 + out, a, b, -x - r, -x + r, c));
      }
    }
    // The pot is open. Its walls to the camera are a little lower, so that the child sees the water go down.
    const T0 = Y + H;
    parts.push(box('floor', -W, W, Y, Y + 0.3, -W, W, 'wood'), box('wn', -W - 0.25, W + 0.25, Y, T0, -W - 0.25, -W, 'wood'), box('ww', -W - 0.25, -W, Y, T0, -W, W, 'wood'), box('ws', -W - 0.25, W + 0.25, Y, T0 - 0.5, W, W + 0.25, 'wood'), box('we', W, W + 0.25, Y, T0 - 0.5, -W, W, 'wood'));
    parts.push(box('rn', -W - 0.4, W + 0.4, T0, T0 + 0.25, -W - 0.4, -W + 0.05, 'ochre'), box('rw', -W - 0.4, -W + 0.05, T0, T0 + 0.25, -W, W, 'ochre'), box('rs', -W - 0.4, W + 0.4, T0 - 0.5, T0 - 0.25, W - 0.05, W + 0.4, 'ochre'), box('re', W - 0.05, W + 0.4, T0 - 0.5, T0 - 0.25, -W - 0.35, W, 'ochre'));
    // The dark lines that the water leaves on the wall at the back, one for each step.
    const level = (k) => Y + 1.6 + k * 0.55;
    for (let k = 0; k <= 4; k++) parts.push(box(`l${k}`, -W + 0.3, W - 0.1, level(k) - 0.04, level(k) + 0.04, -W, -W + 0.03, k === 1 ? 'vermilion' : 'ink', { mark: true }));
    parts.push(box('water', -W, W, Y + 0.3, level(Number(water)), -W, W, 'indigoPale'));
    const n = Number(cakes);
    for (let i = 0; i < Math.min(9, n); i++) {
      const side = n > 4 ? 3 : 2;
      const step = (2 * W) / side;
      const x = -W + (i % side) * step + step / 2;
      const z = -W + Math.floor(i / side) * step + step / 2;
      const s = step * 0.4;
      const y = Y + 2.35;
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
    if (b < N) parts.push(box('pole', x(b), x(N), y - 0.28, y + 0.28, -0.3, 0.3, 'paperDeep'));
    for (let k = Math.floor(b) + (b % 1 ? 1 : 0); k <= N; k++) if (k > b) parts.push(box(`k${k}`, x(k) - 0.07, x(k) + 0.07, y - 0.4, y + 0.4, -0.38, 0.38, 'wood'));
    if (b < N) parts.push(box('coal', x(b) - 0.05, x(b) + 0.14, y - 0.3, y + 0.3, -0.32, 0.32, 'vermilion'), box('flame', x(b) - 0.32, x(b) + 0.32, y + 0.2, y + 1.15, -0.32, 0.32, 'vermilion'), box('core', x(b) - 0.18, x(b) + 0.18, y + 0.25, y + 1.6, -0.18, 0.18, 'yellow'));
    return still(parts, y + 1.7);
  },
  // The red string that marks a notch of the torch.
  dau: () => still([box('ring', -0.16, 0.16, TORCH_HIGH - 0.42, TORCH_HIGH + 0.42, -0.42, 0.42, 'vermilion'), box('tailA', -0.13, 0.13, 0.1, TORCH_HIGH - 0.4, 0.3, 0.46, 'vermilion'), box('knot', -0.3, 0.3, TORCH_HIGH + 0.4, TORCH_HIGH + 0.8, -0.2, 0.2, 'vermilion')], TORCH_HIGH + 0.9),
  // The red string around a picture of the time.
  'dau-tranh': () => still([box('l', -1.72, -1.46, 0.1, 3.3, -0.22, 0.16, 'vermilion'), box('r', 1.46, 1.72, 0.1, 3.3, -0.22, 0.16, 'vermilion'), box('t', -1.72, 1.72, 3.06, 3.3, -0.22, 0.16, 'vermilion'), box('b', -1.72, 1.72, 0.1, 0.32, -0.22, 0.16, 'vermilion'), box('knot', -0.35, 0.35, 3.3, 3.75, -0.2, 0.2, 'vermilion')], 3.8),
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
  choi: () => still([box('stick', -1.9, 0.9, 0.2, 0.4, -0.1, 0.1, 'ochre'), box('brush', 0.8, 2.3, 0, 0.55, -0.55, 0.55, 'yellowPale'), box('tie', 0.85, 1.05, 0, 0.6, -0.6, 0.6, 'wood')], 0.6),
  // The picture of the title screen in the days of Tết: the pot with its fire, the mat, and the cakes.
  yard: () => still([...THINGS.noi(4, 3, 2).parts, box('mat', 3.6, 8.4, 0, 0.08, -2.4, 3.4, 'yellowPale'), box('matE', 3.6, 8.4, 0, 0.1, 3.1, 3.4, 'vermilion'), ...[[4.9, 0.3], [6.9, 0.3], [5.9, 2]].flatMap(([x, z], i) => [box(`c${i}`, x - 0.75, x + 0.75, 0.1, 1, z - 0.75, z + 0.75, 'green'), box(`cx${i}`, x - 0.78, x + 0.78, 0.1, 1.04, z - 0.09, z + 0.09, 'yellowPale'), box(`cz${i}`, x - 0.09, x + 0.09, 0.1, 1.05, z - 0.78, z + 0.78, 'yellowPale')])], 6.4),
  gao: () => still([box('bowl', -0.5, 0.5, 0, 0.55, -0.5, 0.5, 'wood'), box('water', -0.4, 0.4, 0.5, 0.58, -0.4, 0.4, 'indigoPale'), box('hand', 0.5, 1.7, 0.35, 0.5, -0.1, 0.1, 'ochre')], 0.6),
  hoi: (size = 2) => { const r = 0.25 + Number(size) * 0.18; return still([box('a', -r, r, 0, r * 1.5, -r, r, 'paper'), box('b', -r * 1.5, r * 0.4, r * 0.3, r * 1.2, -r * 0.7, r * 1.1, 'diep')], 1); },
  // The cooked cake with its leaves open: the leaf made the rice green.
  'banh-mo': (n = 5) => {
    const h = (Number(n) * UNIT) / 2;
    return still([box('la', -h - 1.3, h + 1.3, 0, 0.08, -h * 0.8, h * 0.8, 'green'), box('laB', -h * 0.8, h * 0.8, 0, 0.1, -h - 1.3, h + 1.3, 'greenDeep'), box('cake', -h, h, 0.1, 1.6, -h, h, 'greenPale'), box('shine', -h + 0.3, h - 0.9, 1.6, 1.64, -h + 0.3, -h + 0.7, 'paper'), box('lineX', -h, h, 1.6, 1.63, -h * 0.35, -h * 0.35 + 0.08, 'green', { mark: true }), box('lineZ', h * 0.3, h * 0.3 + 0.08, 1.6, 1.63, -h, h, 'green', { mark: true })], 1.7);
  },
  'banh-giay': () => still([box('a', -0.9, 0.9, 0.05, 0.6, -0.55, 0.55, 'diep'), box('b', -0.55, 0.55, 0.05, 0.6, -0.9, 0.9, 'diep'), box('c', -0.75, 0.75, 0, 0.7, -0.75, 0.75, 'diep'), box('d', -0.45, 0.45, 0.6, 0.82, -0.45, 0.45, 'paper'), box('leaf', -1.05, 1.05, 0, 0.06, -1.05, 1.05, 'green')], 0.85),
  // The open leaves under a cake of n half blocks.
  'mam-la': (n = 8) => {
    const s = Number(n) / 2;
    return still([box('la', -s - 0.7, s + 0.7, 0, 0.1, -s - 0.7, s + 0.7, 'greenDeep'), box('laB', -s - 1.2, s + 1.2, 0, 0.08, -s * 0.7, s * 0.7, 'green'), box('laC', -s * 0.7, s * 0.7, 0, 0.08, -s - 1.2, s + 1.2, 'green')], 0.12);
  },
  bowl: () => still([box('foot', -0.45, 0.45, 0, 0.2, -0.45, 0.45, 'indigoPale'), box('bowl', -0.8, 0.8, 0.15, 0.6, -0.8, 0.8, 'indigoPale'), box('in', -0.62, 0.62, 0.55, 0.64, -0.62, 0.62, 'diep')], 0.7, { hold: 'front' }),
  mieng: (...q) => still(pieceParts(cornersOf(q)), CUT_HIGH),
  // The same piece in a bowl: scale is in hundredths.
  phan: (scale, ...q) => {
    const k = Number(scale) / 100;
    return still(pieceParts(cornersOf(q)).map((p) => ({ ...p, size: p.size.map((x) => x * k), at: p.at.map((x) => x * k) })), CUT_HIGH * k);
  },
  // The leaf under a cake and its pegs: size (eighths of a half block) is the side of the cake, step the units of the
  // cake (24 for one side) from one peg to the next.
  thot: (size = 64, step = 6) => {
    const s = num(size) / 2;
    const n = 24 / Number(step);
    const parts = [box('la', -s - 0.6, s + 0.6, 0, 0.06, -s - 0.6, s + 0.6, 'green'), box('laB', -s - 1.1, s + 1.1, 0, 0.05, -s * 0.6, s * 0.6, 'greenDeep'), box('laC', -s * 0.6, s * 0.6, 0, 0.05, -s - 1.1, s + 1.1, 'greenDeep')];
    const e = s * 1.05 + 0.25;
    const peg = (id, x, z) => parts.push(box(`p${id}`, x - 0.09, x + 0.09, 0, CUT_HIGH + 0.05, z - 0.09, z + 0.09, 'ochre'), box(`h${id}`, x - 0.15, x + 0.15, CUT_HIGH - 0.12, CUT_HIGH + 0.2, z - 0.15, z + 0.15, 'yellowPale'));
    for (let i = 0; i < n; i++) {
      const k = i ? (-1 + (2 * i) / n) * s * 1.05 : -e;
      peg(`a${i}`, k, -e);
      peg(`b${i}`, e, k);
      peg(`c${i}`, -k, e);
      peg(`d${i}`, -e, -k);
    }
    return still(parts, CUT_HIGH + 0.3);
  },
  // The knot on a peg: the end of a string that a hand holds.
};
// The torch: the way from one notch to the next (half blocks), and how high it lies.
export const torchStep = (n) => Math.min(1.5, 13 / Math.max(1, Number(n)));
export const TORCH_HIGH = 1.1;

const cornersOf = (q) => Array.from({ length: q.length / 2 }, (_, i) => [q[i * 2] / 8, q[i * 2 + 1] / 8]);

// The boxes of a piece with convex corners [[x, z], …] (half blocks): rows along x, each with the five layers. A row
// of a slanted side ends in a step, as all round things of the game.
const ROW = 0.34;
const ROWS = 8; // at most: a figure has at most 64 parts
function pieceParts(points) {
  const zs = points.map((p) => p[1]);
  const z0 = Math.min(...zs);
  const z1 = Math.max(...zs);
  const n = Math.max(1, Math.min(ROWS, Math.round((z1 - z0) / ROW)));
  const h = (z1 - z0) / n;
  const spans = [];
  for (let i = 0; i < n; i++) {
    const z = z0 + (i + 0.5) * h;
    const xs = [];
    for (let k = 0; k < points.length; k++) {
      const [ax, az] = points[k];
      const [bx, bz] = points[(k + 1) % points.length];
      if ((az <= z && bz > z) || (bz <= z && az > z)) xs.push(ax + ((z - az) / (bz - az)) * (bx - ax));
    }
    if (xs.length < 2) continue;
    const span = { x0: Math.min(...xs), x1: Math.max(...xs), z0: z0 + i * h, z1: z0 + (i + 1) * h };
    if (span.x1 - span.x0 < 0.12) continue;
    const last = spans.at(-1);
    if (last && Math.abs(last.x0 - span.x0) < 1e-6 && Math.abs(last.x1 - span.x1) < 1e-6) last.z1 = span.z1;
    else spans.push(span);
  }
  const parts = [];
  for (const [i, s] of spans.entries()) {
    let y = 0;
    for (const [k, [color, high]] of CUT.entries()) {
      parts.push(box(`r${i}-${k}`, s.x0, s.x1, y, y + high, s.z0, s.z1, color, { noInk: spans.length > 1 }));
      y += high;
    }
    // The ink of a slanted piece is on its top: without it nobody sees where the cut is.
    if (spans.length > 1) {
      const [a, b] = [spans[i - 1] ?? s, spans[i + 1] ?? s];
      const w = 0.07;
      const l = Math.max(w, a.x0 - s.x0 + w / 2, b.x0 - s.x0 + w / 2);
      const r = Math.max(w, s.x1 - a.x1 + w / 2, s.x1 - b.x1 + w / 2);
      const ink = (id, x0, x1, za, zb) => parts.push(box(`ink${i}${id}`, x0, x1, y - 0.01, y + 0.025, za, zb, 'greenDeep', { mark: true }));
      ink('l', s.x0, Math.min(s.x1, s.x0 + l), s.z0, s.z1);
      ink('r', Math.max(s.x0, s.x1 - r), s.x1, s.z0, s.z1);
      if (!i) ink('a', s.x0, s.x1, s.z0, s.z0 + w);
      if (i === spans.length - 1) ink('b', s.x0, s.x1, s.z1 - w, s.z1);
    }
  }
  return parts;
}

// The figure of a look of tetLook, or null.
export function tetThing(look) {
  return look.kind === 'tet-thing' && THINGS[look.name] ? THINGS[look.name](...look.args) : null;
}
