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
const T = {
  'la-dong': () => [],
  'la-pile': (n) => [n],
  'lat-pile': () => [],
  // lat-<n>: a string that lies straight, n units long, with a mark at each unit.
  lat: (n) => [n],
  // lat-cut-<n>: a string over a cake, n eighths of a half block long.
  'lat-cut': (n) => [n],
  'rice-sack': () => [],
  'tet-bowl': (kind) => [kind],
  // la-khung-<w>-<d>: the four leaves under a frame.
  'la-khung': (w, d) => [w, d],
  // khung-<w>-<d>-<layers>-<grid>: an open frame, w by d units; the layers in it (letters r, b, m, or 0); grid: 1
  // shows the small squares, 2 only the marks on two sides.
  khung: (w, d, layers, grid) => [w, d, layers, grid],
  // goi-<n>-<strings>-<crook>: a wrapped square cake, n units wide, with 0, 2, or 4 strings, neat (0) or crooked.
  goi: (n, ties, crook) => [n, ties, crook],
  'banh-tet': () => [],
  // noi-<cakes>-<water>-<fire>: the big pot; water: 0 (low) to 4 (full); fire: 0 to 2.
  noi: (cakes, water, fire) => [cakes, water, fire],
  // duoc-<n>-<burnt>: the torch with n notches; the flame is at the notch burnt.
  duoc: (n, burnt) => [n, burnt],
  // mieng_<x>_<z>_...: a piece of a cut cake, its corners in eighths of a half block (convex).
  'banh-giay': () => [],
  'mam-la': (n) => [n],
  bowl: () => [],
};
const KEYS = Object.keys(T).sort((a, b) => b.length - a.length);

// The look of a key of a thing of the second story, or null.
export function tetLook(key) {
  const k = String(key);
  if (k.startsWith('mieng_')) return { kind: 'tet-thing', name: 'mieng', args: k.slice(6).split('_').map(Number) };
  if (k.startsWith('tet:')) {
    const [name, ...args] = k.slice(4).split(':');
    return T[name] ? { kind: 'tet-thing', name, args } : null;
  }
  return null;
}
// The key of a thing: tetKey('khung', 4, 4, 'rb', 1).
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

const THINGS = {
  'la-dong': () => still(leaf('leaf', 0, 0, 0, 3.6, 1.3, 'x'), 0.2),
  'la-pile': (n = 4) => still(Array.from({ length: Number(n) }, (_, i) => leaf(`l${i}`, (i % 2) * 0.2, i * 0.1, (i % 3) * 0.12, 3.6, 1.3, 'x', i % 2 ? 'greenDeep' : 'green')).flat(), 0.2 + n * 0.1),
  'lat-pile': () => still([...[-0.5, -0.25, 0, 0.25, 0.5].map((z, i) => box(`s${i}`, -1.9 + i * 0.12, 1.9 + (i % 2) * 0.2, 0, 0.12, z - 0.07, z + 0.07, i % 2 ? 'yellowPale' : 'paperDeep')), box('tie', -0.12, 0.12, 0, 0.2, -0.62, 0.62, 'ochre')], 0.3),
  lat: (n = 4) => {
    const len = Number(n) * UNIT;
    return still([box('string', 0, len, 0, 0.14, -0.13, 0.13, 'yellowPale'), ...Array.from({ length: Number(n) + 1 }, (_, i) => box(`m${i}`, i * UNIT - 0.04, i * UNIT + 0.04, 0.13, 0.17, -0.2, 0.2, i % 5 ? 'ochre' : 'vermilion', { mark: true }))], 0.2);
  },
  'lat-cut': (n = 64) => still([box('string', -num(n) / 2, num(n) / 2, 0, 0.13, -0.09, 0.09, 'yellowPale'), box('end0', -num(n) / 2 - 0.1, -num(n) / 2 + 0.3, -0.02, 0.17, -0.13, 0.13, 'ochre'), box('end1', num(n) / 2 - 0.3, num(n) / 2 + 0.1, -0.02, 0.17, -0.13, 0.13, 'ochre')], 0.2),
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
  khung: (w = 4, d = 4, layers = '0', grid = 0) => {
    const W = (Number(w) * UNIT) / 2;
    const D = (Number(d) * UNIT) / 2;
    const parts = [box('floor', -W, W, 0.1, 0.2, -D, D, 'greenPale')];
    let y = 0.2;
    const fill = String(layers) === '0' ? [] : [...String(layers)].map((c) => ({ r: 'rice', b: 'bean', m: 'meat' })[c]);
    for (const [i, kind] of fill.entries()) {
      const m = kind === 'meat' ? 0.35 : 0.04;
      parts.push(box(`fill${i}`, -W + m, W - m, y, y + LAYER_H[kind], -D + m, D - m, RAW[kind]));
      y += LAYER_H[kind];
    }
    const top = Math.max(0.55, Math.min(FRAME_HIGH, y - 0.25));
    // The four walls of leaves; the two walls to the camera (+x and +z) are low, so that the child sees the layers.
    parts.push(box('wn', -W - WALL, W + WALL, 0.1, FRAME_HIGH, -D - WALL, -D, 'greenDeep'), box('ww', -W - WALL, -W, 0.1, FRAME_HIGH, -D, D, 'green'), box('ws', -W - WALL, W + WALL, 0.1, top, D, D + WALL, 'green'), box('we', W, W + WALL, 0.1, top, -D, D, 'greenDeep'));
    if (Number(grid) && !fill.length) {
      const g = Number(grid);
      for (let i = 1; i < Number(w); i++) parts.push(g === 1 ? box(`gx${i}`, -W + i * UNIT - 0.03, -W + i * UNIT + 0.03, 0.2, 0.23, -D, D, 'greenDeep', { mark: true }) : box(`gx${i}`, -W + i * UNIT - 0.06, -W + i * UNIT + 0.06, FRAME_HIGH - 0.02, FRAME_HIGH + 0.05, -D - WALL - 0.05, -D + 0.05, 'yellow', { mark: true }));
      for (let i = 1; i < Number(d); i++) parts.push(g === 1 ? box(`gz${i}`, -W, W, 0.2, 0.23, -D + i * UNIT - 0.03, -D + i * UNIT + 0.03, 'greenDeep', { mark: true }) : box(`gz${i}`, -W - WALL - 0.05, -W + 0.05, FRAME_HIGH - 0.02, FRAME_HIGH + 0.05, -D + i * UNIT - 0.06, -D + i * UNIT + 0.06, 'yellow', { mark: true }));
    }
    return still(parts, FRAME_HIGH);
  },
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
  noi: (cakes = 4, water = 4, fire = 0) => {
    const W = 2.6;
    const Y = 1.5;
    const H = 4.6;
    const parts = [];
    for (const [i, [x, z]] of [[-1.9, -1.9], [1.9, -1.9], [-1.9, 1.9], [1.9, 1.9]].entries()) parts.push(box(`stone${i}`, x - 0.6, x + 0.6, 0, Y, z - 0.6, z + 0.6, i % 2 ? 'ashLight' : 'ash'));
    for (const [i, [x, z]] of [[-0.9, 1.6], [0.1, 1.9], [1.1, 1.5]].entries()) parts.push(box(`wood${i}`, x - 0.2, x + 0.2, 0, 0.35, z - 1.4, z + 1.9, i % 2 ? 'ochre' : 'wood'));
    // The fire: small (1) or high (2).
    if (Number(fire)) for (const [i, [x, h, c]] of [[-1, 0.9, 'vermilion'], [-0.45, 1.3, 'yellow'], [0.1, 1.05, 'vermilion'], [0.65, 1.35, 'yellow'], [1.15, 0.85, 'vermilion']].entries()) parts.push(box(`flame${i}`, x - 0.25, x + 0.25, 0.1, 0.1 + h * (Number(fire) > 1 ? 1.1 : 0.7), 1.1 + (i % 2) * 0.5, 1.7 + (i % 2) * 0.5, c), box(`flameE${i}`, 1.1 + (i % 2) * 0.5, 1.7 + (i % 2) * 0.5, 0.1, 0.1 + h * (Number(fire) > 1 ? 1.1 : 0.7), -x - 0.25, -x + 0.25, c));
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
  duoc: (n = 8, burnt = 0) => {
    const N = Number(n);
    const b = Number(burnt);
    const top = 0.8 + (N - b) * NOTCH;
    const parts = [box('foot', -0.7, 0.7, 0, 0.4, -0.7, 0.7, 'ashLight'), box('pole', -0.3, 0.3, 0.3, top, -0.3, 0.3, 'paperDeep'), box('coal', -0.32, 0.32, top - 0.12, top + 0.06, -0.32, 0.32, 'ink')];
    for (let k = Math.floor(b) + 1; k <= N; k++) {
      const y = 0.8 + (N - k) * NOTCH;
      parts.push(box(`k${k}`, -0.36, 0.36, y - 0.07, y + 0.07, -0.36, 0.36, k % 6 ? 'wood' : 'vermilion'));
    }
    if (b < N) parts.push(box('flame', -0.4, 0.4, top + 0.05, top + 0.85, -0.4, 0.4, 'vermilion'), box('core', -0.22, 0.22, top + 0.1, top + 1.15, -0.22, 0.22, 'yellow'));
    return still(parts, top + 1.2);
  },
  'banh-giay': () => still([box('a', -0.9, 0.9, 0.05, 0.6, -0.55, 0.55, 'diep'), box('b', -0.55, 0.55, 0.05, 0.6, -0.9, 0.9, 'diep'), box('c', -0.75, 0.75, 0, 0.7, -0.75, 0.75, 'diep'), box('d', -0.45, 0.45, 0.6, 0.82, -0.45, 0.45, 'paper'), box('leaf', -1.05, 1.05, 0, 0.06, -1.05, 1.05, 'green')], 0.85),
  // The open leaves under a cake of n half blocks.
  'mam-la': (n = 8) => {
    const s = Number(n) / 2;
    return still([box('la', -s - 0.7, s + 0.7, 0, 0.1, -s - 0.7, s + 0.7, 'greenDeep'), box('laB', -s - 1.2, s + 1.2, 0, 0.08, -s * 0.7, s * 0.7, 'green'), box('laC', -s * 0.7, s * 0.7, 0, 0.08, -s - 1.2, s + 1.2, 'green')], 0.12);
  },
  bowl: () => still([box('foot', -0.45, 0.45, 0, 0.2, -0.45, 0.45, 'indigoPale'), box('bowl', -0.8, 0.8, 0.15, 0.6, -0.8, 0.8, 'indigoPale'), box('in', -0.62, 0.62, 0.55, 0.64, -0.62, 0.62, 'diep')], 0.7, { hold: 'front' }),
  mieng: (...q) => still(pieceParts(cornersOf(q)), CUT_HIGH),
};
export const NOTCH = 0.85; // half blocks from one notch of the torch to the next

const cornersOf = (q) => Array.from({ length: q.length / 2 }, (_, i) => [q[i * 2] / 8, q[i * 2 + 1] / 8]);

// The boxes of a piece with convex corners [[x, z], …] (half blocks): rows along x, each with the five layers. A row
// of a slanted side ends in a step, as all round things of the game.
const ROW = 0.5;
function pieceParts(points) {
  const zs = points.map((p) => p[1]);
  const z0 = Math.min(...zs);
  const z1 = Math.max(...zs);
  const n = Math.max(1, Math.round((z1 - z0) / ROW));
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
      parts.push(box(`r${i}-${k}`, s.x0, s.x1, y, y + high, s.z0, s.z1, color));
      y += high;
    }
  }
  return parts;
}

// The figure of a look of tetLook, or null.
export function tetThing(look) {
  return look.kind === 'tet-thing' && THINGS[look.name] ? THINGS[look.name](...look.args) : null;
}
