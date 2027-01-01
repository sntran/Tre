// The things of the story of Lang Liêu (#224, #225; docs/BANHCHUNG.md, "Part 2"). They are more of the things of
// src/world/tetthings.js: each one is a function that gives its parts. Pure data, no WebGL. Units: half blocks.
import { still, box, slab } from './thingparts.js';


// A taro root (khoai môn, khoai sọ): a dark round root with rings, and a small green stem.
const taro = (n, x, z, y = 0, k = 1) => [
  box(`${n}a`, x - 0.34 * k, x + 0.34 * k, y, y + 0.55 * k, z - 0.3 * k, z + 0.3 * k, 'wood'),
  box(`${n}b`, x - 0.36 * k, x + 0.36 * k, y + 0.2 * k, y + 0.28 * k, z - 0.32 * k, z + 0.32 * k, 'ochre'),
  box(`${n}c`, x - 0.12 * k, x + 0.12 * k, y + 0.55 * k, y + 0.8 * k, z - 0.12 * k, z + 0.12 * k, 'greenPale'),
];
// A round basket, open at the top.
const basket = (n, x, y = 0) => [
  box(`${n}w`, x - 0.6, x + 0.6, y, y + 0.7, -0.6, 0.6, 'ochre'),
  box(`${n}r`, x - 0.68, x + 0.68, y + 0.62, y + 0.78, -0.68, 0.68, 'yellow'),
];

// A grain of rice, laid across its cell. The eye is low over a mat, so a grain is long away from the eye, and a child sees
// its two points. kind: 1 whole, 0 broken (two bits with a gap), 2 the half of a whole one.
const WHOLE = [[-0.46, 0.36], [-0.34, -0.26], [0.4, -0.72], [0.46, -0.32], [0.34, 0.28], [-0.4, 0.72]];
const LIGHT = [[-0.2, 0.3], [-0.12, -0.14], [0.2, -0.36], [0.08, 0.14]]; // the bright side of a grain
const HALF = [[-0.46, 0.3], [-0.4, -0.02], [0.08, 0.12], [0.38, 0.06], [0.24, 0.4], [-0.4, 0.72]];
const BITS = [[[-0.48, 0.42], [-0.42, 0.14], [0.14, 0.22], [0.02, 0.6], [-0.42, 0.84]], [[-0.1, -0.5], [0.42, -0.84], [0.48, -0.42], [0.42, -0.12], [0, -0.2]]];
const FAR = [[-0.46, 0.5], [0.2, -0.7], [0.46, -0.5], [-0.2, 0.7]]; // a small grain in a picture
const grain = (n, kind, x = 0, z = 0, y = 0, k = 1) => {
  const at = (points) => points.map(([a, b]) => [x + a * k, z + b * k]);
  if (kind === 0) return BITS.flatMap((p, i) => slab(`${n}${i}`, at(p), y, y + 0.14 * k, 'paperDeep'));
  if (kind === 2) return slab(`${n}a`, at(HALF), y, y + 0.16 * k, 'diep');
  if (k < 0.5) return slab(`${n}a`, at(FAR), y, y + 0.16 * k, 'diep');
  return [...slab(`${n}a`, at(WHOLE), y, y + 0.16 * k, 'diep'), ...slab(`${n}b`, at(LIGHT), y + 0.16 * k, y + 0.24 * k, 'paper')];
};
const CELL = 1.16; // half blocks from one grain of a row to the next one
const BAG = ['paperDeep', 'ochre', 'greenPale'];
// Small places of the grains in a heap or a bowl: [x, z, y].
const HEAP = [[0, 0, 0.3], [-0.5, 0.2, 0], [0.5, 0.2, 0], [0, -0.4, 0], [0, 0.5, 0], [-0.4, -0.3, 0.1], [0.4, -0.3, 0.1], [0.1, 0.15, 0.55], [-0.2, -0.05, 0.6], [0.2, -0.1, 0.75]];

export const LIEU_THINGS = {
  khoai: () => still(taro('t', 0, 0), 0.8),
  'khoai-half': () => still([box('a', -0.3, 0.05, 0, 0.5, -0.28, 0.28, 'wood'), box('in', 0.05, 0.12, 0.03, 0.46, -0.24, 0.24, 'diep')], 0.5),
  // The two baskets on the carrying pole (quang gánh): rice in one, taro in the other. down: 1 on the ground.
  ganh: (down = 0) => {
    const y = Number(down) ? 0 : 0.2;
    const parts = [...basket('rice', -1.5, y), box('grain', -2.05, -0.95, y + 0.7, y + 0.95, -0.55, 0.55, 'diep'), box('grainTop', -1.8, -1.2, y + 0.95, y + 1.1, -0.3, 0.3, 'diep'), ...basket('taro', 1.5, y), ...taro('t1', 1.25, 0.1, y + 0.6, 0.8), ...taro('t2', 1.8, -0.15, y + 0.6, 0.75)];
    const top = Number(down) ? 1.35 : 2.3;
    if (!Number(down)) for (const x of [-1.5, 1.5]) parts.push(box(`string${x}`, x - 0.05, x + 0.05, 1, top, -0.05, 0.05, 'ink'));
    parts.push(Number(down) ? box('pole', -1.9, 1.9, 0, 0.16, 0.95, 1.12, 'wood') : box('pole', -1.8, 1.8, top, top + 0.14, -0.07, 0.07, 'wood'));
    return still(parts, top + 0.15, { hold: 'yoke' });
  },
  hat: (kind = 1) => still(grain('g', Number(kind)), 0.4),
  // The cloth of a row: n cells, so that the grains of two rows lie one under the other. good: 0 for the broken ones.
  'hang-gao': (n = 10, good = 1) => {
    const w = (Number(n) * CELL) / 2;
    const parts = [box('cloth', -w - 0.12, w + 0.12, 0, 0.05, -0.95, 0.95, Number(good) ? 'indigo' : 'ash')];
    for (let i = 0; i < Number(n); i++) parts.push(box(`c${i}`, -w + i * CELL + 0.07, -w + (i + 1) * CELL - 0.07, 0.05, 0.08, -0.82, 0.82, Number(good) ? 'indigoPale' : 'ashLight'));
    return still(parts, 0.1);
  },
  // A sack of rice, open at the top. Each one has a string of its own color.
  // size: 0 a small sack, 1, or 2 a large one. A large sack is not the better one (#232).
  'bao-gao': (i = 0, size = 1) => {
    const k = [0.78, 0.94, 1.08][Number(size)];
    const parts = [box('sack', -0.72, 0.72, 0, 1.25, -0.6, 0.6, BAG[Number(i) % 3]), box('belly', -0.84, 0.84, 0.12, 0.85, -0.72, 0.72, BAG[Number(i) % 3]), box('rim', -0.66, 0.66, 1.2, 1.45, -0.55, 0.55, BAG[Number(i) % 3]), box('rice', -0.5, 0.5, 1.42, 1.56, -0.4, 0.4, 'diep'), box('string', -0.76, 0.76, 1.02, 1.16, -0.64, 0.64, ['vermilion', 'indigo', 'yellow'][Number(i) % 3])];
    return still(parts.map((q) => ({ ...q, size: q.size.map((x) => x * k), at: q.at.map((x) => x * k) })), 1.6 * k);
  },
  // What one grain of a row stands for: one grain, two short lines, and a small heap of so many grains.
  'hat-key': (n = 5) => {
    const k = Number(n);
    const parts = [box('card', -1.9, 2.4, 0, 0.06, -1.2, 1.2, 'paperDeep'), ...grain('one', 1, -1.25, 0, 0.06), box('l1', -0.55, -0.1, 0.06, 0.12, -0.26, -0.12, 'ink'), box('l2', -0.55, -0.1, 0.06, 0.12, 0.12, 0.26, 'ink')];
    const cols = k > 10 ? 5 : k > 5 ? 5 : 3;
    for (let i = 0; i < k; i++) { const r = Math.floor(i / cols); parts.push(...grain(`s${i}`, 1, 0.3 + (i % cols) * (1.8 / cols) + 0.1, (r - (Math.ceil(k / cols) - 1) / 2) * 0.62, 0.06, 0.4)); }
    return still(parts, 0.4);
  },
  // The heap that the child takes grains from: whole ones, or half ones (half: 1).
  'dong-gao': (half = 0) => still([box('leaf', -1.15, 1.15, 0, 0.06, -0.9, 0.9, 'green'), ...HEAP.slice(0, 8).flatMap(([x, z, y], i) => grain(`h${i}`, Number(half) ? 2 : 1, x, z, y + 0.06, 0.85))], 1),
  // A bowl with n grains in it, all of them in sight.
  'bat-gao': (n = 0) => still([box('foot', -0.5, 0.5, 0, 0.16, -0.5, 0.5, 'wood'), box('bowl', -1.05, 1.05, 0.12, 0.42, -0.85, 0.85, 'wood'), box('in', -0.92, 0.92, 0.42, 0.46, -0.72, 0.72, 'ochre'), ...Array.from({ length: Math.min(10, Number(n)) }, (_, i) => grain(`g${i}`, 1, -0.55 + (i % 3) * 0.55, -0.42 + (Math.floor(i / 3) % 3) * 0.42, 0.46 + Math.floor(i / 9) * 0.3, 0.55)).flat()], 0.9),
  // The small cake of the try: 0 raw, 1 firm, 2 in crumbs.
  'banh-gao': (state = 1) => (Number(state) === 2
    ? still([[-0.9, 0.1, 0.5], [-0.3, -0.5, 0.35], [0.2, 0.3, 0.55], [0.8, -0.2, 0.4], [1.2, 0.5, 0.25], [-1.2, 0.7, 0.25], [0.5, 0.9, 0.3]].flatMap(([x, z, r], i) => box(`c${i}`, x - r, x + r, 0, r * 0.9, z - r * 0.8, z + r * 0.8, i % 2 ? 'diep' : 'paperDeep')), 0.6)
    : still([box('leaf', -1.5, 1.5, 0, 0.06, -1.3, 1.3, 'green'), box('cake', -0.95, 0.95, 0.06, 0.85, -0.95, 0.95, Number(state) ? 'diep' : 'paperDeep'), box('round', -1.12, 1.12, 0.14, 0.7, -0.75, 0.75, Number(state) ? 'diep' : 'paperDeep'), box('top', -0.7, 0.7, 0.85, 0.98, -0.7, 0.7, 'paper')], 1)),
};
