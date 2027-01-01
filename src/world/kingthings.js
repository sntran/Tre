// The things of the dream, the round cake, the monkeys, and the day of the offering (#225; docs/BANHCHUNG.md, "Part 2").
// They are more of the things of src/world/tetthings.js. Pure data, no WebGL. Units: half blocks.
import { still, box, slab, bar } from './thingparts.js';

// A round body with so many sides.
const round = (r, n = 12) => Array.from({ length: n }, (_, i) => { const a = (Math.PI * 2 * i) / n; return [Math.cos(a) * r, Math.sin(a) * r]; });
const plate = (color = 'wood') => [box('plate', -1.15, 1.15, 0, 0.16, -0.9, 0.9, color), box('plateB', -0.9, 0.9, 0, 0.16, -1.15, 1.15, color)];

// The bed of the seed rice: mud that stands over the water of the paddy, so that the grains are seen, and three furrows along x.
export const BED_TOP = 1.6; // half blocks over the ground of the paddy
const BED = () => [box('mud', -2.95, 2.95, 0, BED_TOP, -2.95, 2.95, 'wood'), ...[-1.9, 0, 1.9].map((z, i) => box(`row${i}`, -2.8, 2.8, BED_TOP - 0.06, BED_TOP + 0.02, z - 0.5, z + 0.5, 'ochre'))];
// A clump of rice after so many mornings: its height, its blades, and the ears of the last two.
const TALL = [0, 0.55, 1.1, 1.7, 2.2, 2.3];
function clump(n, x = 0, z = 0, name = 'k', y = 0) {
  const h = TALL[n];
  return [[-0.55, 0.16], [-0.18, -0.2], [0.2, 0.18], [0.56, -0.12]].flatMap(([dx, dz], i) => {
    const t = h * (i % 2 ? 1 : 0.86);
    const w = n < 3 ? 0.09 : 0.13;
    const out = [box(`${name}b${i}`, x + dx - w, x + dx + w, y, y + t, z + dz - w, z + dz + w, n === GOLD ? 'yellowPale' : n === 1 ? 'greenPale' : i % 2 ? 'green' : 'greenPale')];
    // The ears hang: still green on the fourth morning, and gold on the fifth.
    if (n >= 4) out.push(box(`${name}e${i}`, x + dx - 0.1, x + dx + 0.5, y + t - 0.55, y + t - 0.05, z + dz - 0.17, z + dz + 0.17, n === GOLD ? 'gold' : 'greenPale'));
    return out;
  });
}
const GOLD = 5;

export const KING_THINGS = {
  // ---------------------------------------------------------------- The dream
  // The mat of the dream: light straw with a wide red edge, and no lines.
  'chieu-mo': (w = 16, d = 12) => {
    const [W, D] = [Number(w) / 2, Number(d) / 2];
    return still([box('edge', -W, W, -0.3, -0.02, -D, D, 'vermilion'), box('mat', -W + 0.45, W - 0.45, -0.3, 0, -D + 0.9, D - 0.9, 'straw')], 0.1);
  },
  // The dishes of the riddle, each in its own color, so that a child of five names it (#234): 0 a red fish, 1 a piece of
  // meat with its bone, 2 gold, 3 a white bowl of rice. beat: the gold shines, and the steam goes up.
  mon: (i = 0, beat = 0) => {
    const [n, b] = [Number(i), Number(beat)];
    const leaf = (color) => box('plate', -1.17, 1.17, 0, 0.16, -1.17, 1.17, color, { turn: Math.PI / 4 });
    if (n === 0) return still([leaf('greenDeep'), box('fish', -0.75, 0.85, 0.3, 1.1, -0.34, 0.34, 'vermilion'), box('head', 0.85, 1.2, 0.36, 0.95, -0.3, 0.3, 'vermilionPale'), box('belly', -0.7, 0.85, 0.2, 0.42, -0.3, 0.36, 'vermilionPale'), box('root', -1.05, -0.75, 0.5, 0.85, -0.16, 0.16, 'vermilion'),
      box('tail', -1.4, -1.05, 0.12, 1.3, -0.2, 0.2, 'vermilion'), box('fin', -0.25, 0.4, 1.1, 1.38, -0.12, 0.12, 'yellow'), box('side', -0.15, 0.25, 0.5, 0.72, 0.34, 0.4, 'yellow'), box('eye', 0.92, 1.08, 0.66, 0.84, 0.3, 0.34, 'ink', { mark: true })], 1.4);
    if (n === 1) return still([leaf('green'), box('meat', -0.85, 0.55, 0.16, 0.85, -0.5, 0.5, 'vermilionPale'), box('fat', -0.9, 0.6, 0.85, 1.4, -0.55, 0.55, 'pork'), box('line', -0.91, 0.61, 1.02, 1.12, -0.56, 0.56, 'vermilionPale'), box('bone', 0.6, 1.25, 0.5, 0.75, -0.13, 0.13, 'diep'), box('end', 1.2, 1.42, 0.4, 0.85, -0.24, 0.24, 'diep')], 1.4);
    if (n === 2) return still([leaf('vermilion'), ...[[-0.52, 0.16, 0.2], [0.52, 0.16, 0.1], [0, 0.62, 0]].map(([x, y, z], k) => box(`g${k}`, x - 0.48, x + 0.48, y, y + 0.46, z - 0.32, z + 0.32, k === 2 ? 'yellow' : 'gold')), ...[[-0.52, 0.62, 0.2], [0.52, 0.62, 0.1], [0, 1.08, 0]].map(([x, y, z], k) => box(`t${k}`, x - 0.3, x + 0.3, y, y + 0.05, z - 0.18, z + 0.18, 'yellowPale', { mark: true })),
      ...(b ? [[-0.95, 1.05], [0.3, 1.75]] : [[0.95, 1], [-0.35, 1.7]]).flatMap(([x, y], k) => [box(`s${k}`, x - 0.06, x + 0.06, y - 0.26, y + 0.26, 0.3, 0.34, 'diep', { mark: true }), box(`r${k}`, x - 0.26, x + 0.26, y - 0.06, y + 0.06, 0.3, 0.34, 'diep', { mark: true })])], 1.9);
    return still([leaf('wood'), ...slab('foot', round(0.5), 0.16, 0.3, 'indigo'), ...slab('bowl', round(0.82), 0.3, 0.62, 'indigoPale'), ...slab('rim', round(1.02), 0.62, 0.95, 'indigoPale'), ...slab('rice', round(0.92), 0.95, 1.18, 'diep'), ...slab('heap', round(0.64), 1.18, 1.45, 'diep'), ...slab('tip', round(0.34), 1.45, 1.65, 'diep'),
      ...[[-0.4, 1.9], [0.05, 2.15], [0.45, 1.85]].map(([x, y], k) => box(`w${k}`, x - 0.1 + (b ? 0.08 : -0.08), x + 0.1 + (b ? 0.08 : -0.08), y + b * 0.18, y + 0.6 + b * 0.18, -0.05, 0.05, 'ashLight', { mark: true }))], 2.5);
  },
  // The two pictures of the old days: the round sky with its stars, and the square earth with its fields.
  troi: () => still([...slab('rim', round(2.1, 16), 0, 0.06, 'indigo'), ...slab('sky', round(1.85, 16), 0.06, 0.09, 'indigoPale'), ...slab('sun', round(0.55), 0.09, 0.13, 'yellow'), ...[[-1.1, -0.6], [1.1, 0.5], [0.3, 1.2], [-0.4, -1.3], [-1.2, 0.7]].map(([x, z], i) => box(`s${i}`, x - 0.1, x + 0.1, 0.09, 0.14, z - 0.1, z + 0.1, 'diep'))], 0.15),
  dat: () => still([box('rim', -1.9, 1.9, 0, 0.06, -1.9, 1.9, 'wood'), box('earth', -1.7, 1.7, 0.06, 0.09, -1.7, 1.7, 'ochre'), ...[[-1, -1], [0, -1], [1, -1], [-1, 0], [0, 0], [1, 0], [-1, 1], [0, 1], [1, 1]].map(([x, z], i) => box(`f${i}`, x * 1.08 - 0.46, x * 1.08 + 0.46, 0.09, 0.13, z * 1.08 - 0.46, z * 1.08 + 0.46, i % 2 ? 'greenPale' : 'green'))], 0.15),

  // ---------------------------------------------------------------- The first cake
  // A leaf with an open place in its corner; gap: 1 with the light through it.
  'la-ho': (gap = 0) => still([box('a', -1.5, 1.5, 0, 0.1, -1.4, 0.4, 'green'), box('b', -1.5, 0.3, 0, 0.1, 0.4, 1.4, 'green'), box('fold', -1.5, 1.5, 0.1, 0.13, -0.55, -0.45, 'greenPale'), box('foldB', -0.65, -0.55, 0.1, 0.13, -1.4, 1.4, 'greenPale'),
    ...(Number(gap) ? [box('light', 0.42, 1.4, 0.02, 0.08, 0.5, 1.3, 'yellow')] : [])], 0.2),
  // A short string: its two ends do not meet.
  'lat-ngan': (tried = 0) => still(Number(tried) ? [box('s', -1.3, 1.3, 0, 0.13, 0.95, 1.12, 'yellowPale'), box('l', -1.3, -1.13, 0, 0.13, -0.5, 1, 'yellowPale'), box('r', 1.13, 1.3, 0, 0.13, -0.5, 1, 'yellowPale'), box('el', -1.36, -1.07, 0, 0.2, -0.65, -0.5, 'vermilion'), box('er', 1.07, 1.36, 0, 0.2, -0.65, -0.5, 'vermilion')]
    : [box('s', -1.3, 1.3, 0, 0.13, -0.09, 0.09, 'yellowPale'), box('el', -1.45, -1.3, 0, 0.17, -0.13, 0.13, 'vermilion'), box('er', 1.3, 1.45, 0, 0.17, -0.13, 0.13, 'vermilion')], 0.2),
  // The rice that came out of the cake.
  'gao-bung': () => still([[-0.9, -0.3, 0.5], [0, 0, 0.6], [0.8, 0.35, 0.5], [0.35, -0.6, 0.35], [-0.5, 0.6, 0.4]].map(([x, z, s], i) => box(`g${i}`, x - s, x + s, 0, s * 0.8, z - s * 0.7, z + s * 0.7, i % 2 ? 'riceGreen' : 'diep')), 0.6),

  // ---------------------------------------------------------------- The round cake
  // The stone mortar with the dough in it. k: how smooth the dough is, from 0 to 4; empty: 1 with no dough.
  coi: (k = 0, empty = 0) => {
    const n = Number(k);
    const dough = Number(empty) ? [] : n >= 4 ? [...slab('d', round(1.05), 1.5, 1.95, 'diep'), ...slab('t', round(0.7), 1.95, 2.15, 'paper')]
      : [[-0.5, -0.3], [0.45, -0.2], [-0.1, 0.5], [0.1, -0.6], [0.6, 0.5], [-0.65, 0.35]].slice(0, 6 - n).map(([x, z], i) => box(`g${i}`, x - 0.35 - n * 0.09, x + 0.35 + n * 0.09, 1.45, 1.85 - n * 0.03 + (i % 2) * 0.14, z - 0.32 - n * 0.09, z + 0.32 + n * 0.09, i % 2 ? 'diep' : 'paper'));
    return still([...slab('foot', round(1.25, 8), 0, 0.5, 'ash'), ...slab('bowl', round(1.75, 8), 0.5, 1.45, 'ashLight'), ...slab('in', round(1.4, 8), 1.45, 1.5, 'ash'), ...dough], 2.2);
  },
  // The round cake on its leaf.
  'banh-day': () => still([...slab('leaf', round(1.25), 0, 0.07, 'green'), ...slab('day', round(0.98), 0.07, 0.62, 'diep'), ...slab('top', round(0.72), 0.62, 0.76, 'paper')], 0.9),
  // The pestle, a long piece of wood that stands.
  chay: () => still([box('stick', -0.17, 0.17, 0.7, 5, -0.17, 0.17, 'ochre'), box('head', -0.42, 0.42, 0, 1.1, -0.42, 0.42, 'wood'), box('ring', -0.46, 0.46, 0.92, 1.06, -0.46, 0.46, 'vermilion'), box('top', -0.3, 0.3, 4.6, 5.1, -0.3, 0.3, 'wood')], 5.2),
  // A lump of the dough.
  bot: () => still([box('a', -0.62, 0.62, 0, 0.75, -0.5, 0.5, 'diep'), box('b', -0.5, 0.5, 0, 0.75, -0.62, 0.62, 'paper')], 0.8),

  // ---------------------------------------------------------------- The monkeys
  // The straw flag: a man of straw with a red cloth. up: 1 when it waves.
  'co-rom': (up = 0) => {
    const k = Number(up) ? 1 : 0;
    return still([box('pole', -0.12, 0.12, 0, 4.4, -0.12, 0.12, 'wood'), box('body', -0.6, 0.6, 1.4, 3, -0.4, 0.4, 'yellow'), box('head', -0.45, 0.45, 3.1, 3.9, -0.4, 0.4, 'yellowPale'), box('hat', -0.8, 0.8, 3.85, 4.05, -0.8, 0.8, 'ochre'), box('arms', -1.7, 1.7, 2.5 + k * 0.5, 2.8 + k * 0.5, -0.15, 0.15, 'yellow'),
      box('cloth', 1, 2 + k * 0.8, 1.5 + k * 1.6, 2.6 + k * 1.2, -0.08, 0.08, 'vermilion'), box('eyeL', -0.25, -0.12, 3.45, 3.6, 0.4, 0.44, 'ink', { mark: true }), box('eyeR', 0.12, 0.25, 3.45, 3.6, 0.4, 0.44, 'ink', { mark: true })], 4.5);
  },
  // A soft fruit for the slingshot.
  'trai-mem': () => still([box('a', -0.34, 0.34, 0, 0.56, -0.26, 0.26, 'vermilion'), box('b', -0.26, 0.26, 0, 0.56, -0.34, 0.34, 'vermilionPale'), box('leaf', -0.1, 0.24, 0.54, 0.64, -0.08, 0.08, 'green')], 0.6),

  // ---------------------------------------------------------------- The offering
  // The pole on two shoulders, with the basket of the cakes in its middle.
  don: () => still([box('pole', -3.6, 3.6, 0, 0.18, -0.09, 0.09, 'wood'), box('stringL', -0.72, -0.62, -1.1, 0, -0.05, 0.05, 'ink'), box('stringR', 0.62, 0.72, -1.1, 0, -0.05, 0.05, 'ink'), box('basket', -0.95, 0.95, -2, -1.2, -0.8, 0.8, 'ochre'), box('rim', -1.02, 1.02, -1.25, -1.08, -0.87, 0.87, 'yellow'), box('cakeA', -0.8, -0.05, -1.2, -0.7, -0.6, 0.6, 'green'), box('cakeB', 0.05, 0.8, -1.2, -0.7, -0.6, 0.6, 'greenPale'), box('leaf', -0.7, 0.7, -0.7, -0.62, -0.5, 0.5, 'greenDeep')], 0.3),
  // The dishes of the brothers: 0 a peacock of rice cake, 1 a very big fish with shells, 2 a roast boar with fruit.
  tiec: (i = 0) => {
    const k = Number(i);
    const table = [box('table', -1.7, 1.7, 0.75, 0.95, -1.3, 1.3, 'diep'), box('edge', -1.75, 1.75, 0.5, 0.78, -1.35, 1.35, 'vermilion'), ...[[-1.4, -1], [1.4, -1], [-1.4, 1], [1.4, 1]].map(([x, z], j) => box(`leg${j}`, x - 0.14, x + 0.14, 0, 0.7, z - 0.14, z + 0.14, 'wood'))];
    // A peacock with its tail open as a fan, with two rows of eyes (#234: it looked like a green jacket).
    if (k === 0) {
      const FAN = 1.9;
      const rows = Array.from({ length: 7 }, (_, j) => { const y = j * 0.27; const x = Math.sqrt(FAN ** 2 - (y + 0.1) ** 2); return box(`fan${j}`, -x, x, 1.05 + y, 1.05 + y + 0.27, -0.75, -0.55, j % 2 ? 'green' : 'greenDeep'); });
      const eyes = [[1.52, 7, 0.22], [0.95, 5, 0.16]].flatMap(([r, n, s], row) => Array.from({ length: n }, (_, j) => {
        const a = Math.PI * (0.08 + (0.84 * j) / (n - 1));
        const [x, y] = [Math.cos(a) * r, 1.05 + Math.sin(a) * r];
        return [box(`ring${row}${j}`, x - s, x + s, y - s, y + s, -0.55, -0.49, 'yellow', { mark: true }), box(`eye${row}${j}`, x - s * 0.55, x + s * 0.55, y - s * 0.55, y + s * 0.55, -0.49, -0.45, 'sea', { mark: true })];
      }).flat());
      return still([...table, ...rows, ...eyes, box('plate', -1.3, 1.3, 0.95, 1.02, -0.9, 1, 'greenPale'), box('body', -0.36, 0.36, 1.02, 1.6, -0.4, 0.5, 'sea'), box('chest', -0.27, 0.27, 1.55, 1.85, -0.2, 0.55, 'sea'), box('neck', -0.17, 0.17, 1.8, 2.3, 0.2, 0.6, 'sea'), box('head', -0.24, 0.24, 2.2, 2.6, 0.24, 0.74, 'sea'), box('beak', -0.08, 0.08, 2.28, 2.4, 0.74, 1.02, 'yellow'),
        ...[-0.16, 0, 0.16].map((x, j) => box(`crest${j}`, x - 0.035, x + 0.035, 2.6, 2.95, 0.42, 0.5, 'yellow')), box('eyeL', -0.17, -0.07, 2.4, 2.5, 0.74, 0.77, 'diep', { mark: true }), box('eyeR', 0.07, 0.17, 2.4, 2.5, 0.74, 0.77, 'diep', { mark: true })], 3.1);
    }
    // A long silver fish of the sea with a tail like a fork (#237: two children saw a pig).
    if (k === 1) return still([...table, box('plate', -1.6, 1.6, 0.95, 1, -0.7, 0.75, 'greenDeep'), box('head', -1.45, -0.85, 1.08, 1.6, -0.24, 0.24, 'sea'), box('mouth', -1.56, -1.45, 1.16, 1.34, -0.16, 0.16, 'ashLight'), box('belly', -0.9, 0.4, 1, 1.35, -0.28, 0.28, 'diep'), box('side', -0.9, 0.4, 1.35, 1.78, -0.28, 0.28, 'indigoPale'), box('rear', 0.4, 0.82, 1.14, 1.64, -0.2, 0.2, 'indigoPale'), box('root', 0.82, 1.06, 1.28, 1.5, -0.13, 0.13, 'sea'),
      box('forkA', 1.02, 1.3, 1.44, 1.84, -0.1, 0.1, 'sea'), box('forkB', 1.24, 1.5, 1.72, 2.15, -0.1, 0.1, 'sea'), box('forkC', 1.02, 1.3, 1.02, 1.34, -0.1, 0.1, 'sea'), box('finA', -0.55, -0.2, 1.78, 2.12, -0.07, 0.07, 'sea'), box('finB', -0.2, 0.2, 1.78, 1.96, -0.07, 0.07, 'sea'), box('finC', -0.5, -0.12, 1.12, 1.26, 0.28, 0.42, 'sea'),
      box('eyeW', -1.26, -1.02, 1.32, 1.54, 0.24, 0.27, 'diep', { mark: true }), box('eye', -1.2, -1.08, 1.38, 1.49, 0.27, 0.3, 'ink', { mark: true }), box('gill', -0.86, -0.79, 1.1, 1.66, 0.28, 0.31, 'sea', { mark: true }), ...[-0.55, -0.25, 0.05, 0.3].map((x, j) => box(`scale${j}`, x - 0.04, x + 0.04, 1.42, 1.7, 0.28, 0.3, 'sea', { mark: true })),
      ...[[-1.2, 0.95], [-0.5, 1.05], [0.3, 1], [1, 0.95]].map(([x, z], j) => box(`shell${j}`, x - 0.24, x + 0.24, 0.95, 1.22, z - 0.2, z + 0.2, j % 2 ? 'diep' : 'yellowPale'))], 2.2);
    return still([...table, box('plate', -1.3, 1.1, 0.95, 1, -0.75, 0.7, 'greenDeep'), box('boar', -1.1, 0.8, 1, 1.9, -0.5, 0.5, 'wood'), box('headB', 0.8, 1.45, 1.05, 1.75, -0.4, 0.4, 'ochre'), box('snout', 1.45, 1.66, 1.15, 1.5, -0.24, 0.24, 'vermilionPale'), box('ear', 0.86, 1.06, 1.75, 2.05, -0.34, 0.34, 'wood'), box('eye', 1.16, 1.3, 1.46, 1.6, 0.4, 0.44, 'ink', { mark: true }), box('tusk', 1.38, 1.5, 1.1, 1.36, 0.4, 0.5, 'diep'), ...[[-1.3, 0.9, 'vermilion'], [-0.7, 1, 'yellow'], [-0.1, 0.95, 'vermilion'], [0.5, 1, 'yellow']].map(([x, z, c], j) => box(`fruit${j}`, x - 0.24, x + 0.24, 0.95, 1.4, z - 0.24, z + 0.24, c))], 2);
  },
  // The small tray of Lang Liêu: the square cake (open: with its leaves open) and the round one.
  mam: (open = 0) => still([box('tray', -2.3, 2.3, 0, 0.2, -1.4, 1.4, 'ochre'), box('rim', -2.4, 2.4, 0.1, 0.3, -1.5, -1.36, 'wood'), box('rimB', -2.4, 2.4, 0.1, 0.3, 1.36, 1.5, 'wood'),
    ...(Number(open) ? [box('leaves', -2.2, 0.2, 0.2, 0.3, -1.25, 1.25, 'greenDeep'), box('cake', -1.8, -0.2, 0.3, 1.15, -0.8, 0.8, 'riceGreen'), box('bean', -1.82, -0.18, 0.62, 0.78, -0.82, 0.82, 'yellow'), box('meat', -1.3, -0.7, 1.15, 1.2, -0.3, 0.3, 'vermilionPale')]
      : [box('cake', -1.8, -0.2, 0.2, 1.1, -0.8, 0.8, 'green'), box('tx', -1.84, -0.16, 0.2, 1.14, -0.08, 0.08, 'yellowPale'), box('tz', -1.08, -0.92, 0.2, 1.15, -0.84, 0.84, 'yellowPale')]),
    ...slab('leaf', round(1.05), 0.2, 0.26, 'green').map((p) => ({ ...p, at: [p.at[0] + 1.2, p.at[1], p.at[2]] })), ...slab('day', round(0.82), 0.26, 0.85, 'diep').map((p) => ({ ...p, at: [p.at[0] + 1.2, p.at[1], p.at[2]] }))], 1.3),
  // The hat of feathers of the kings, as the people on the old bronze drums wear it.
  'mu-long': () => still([box('ring', -0.9, 0.9, 0, 0.4, -0.9, 0.9, 'yellow'), ...[-0.7, -0.35, 0, 0.35, 0.7].map((x, i) => box(`f${i}`, x - 0.14, x + 0.14, 0.3, 1.8 - Math.abs(x) * 0.6, -0.7, -0.5, i % 2 ? 'vermilion' : 'diep'))], 1.9),
  // The bronze drum that the child beats in the yard of the king (#234): its skin is up, with the sun in the middle. And
  // its stick.
  trong: () => {
    const sun = (r, n) => Array.from({ length: n * 2 }, (_, i) => { const a = (Math.PI * i) / n; const q = i % 2 ? r * 0.5 : r; return [Math.cos(a) * q, Math.sin(a) * q]; });
    const rays = sun(0.72, 8);
    return still([...slab('foot', round(1.25), 0, 0.9, 'bronze'), ...slab('waist', round(1.02), 0.9, 1.35, 'bronze'), ...slab('chest', round(1.5), 1.35, 2.05, 'bronze'), ...slab('top', round(1.42), 2.05, 2.2, 'gold'), ...slab('ring', round(1.1), 2.2, 2.24, 'ochre'), ...slab('in', round(0.98), 2.24, 2.27, 'gold'),
      ...Array.from({ length: 8 }, (_, i) => slab(`ray${i}`, [[0, 0], rays[(i * 2 + 15) % 16], rays[i * 2], rays[i * 2 + 1]], 2.27, 2.3, 'diep')).flat()], 2.3);
  },
  dui: () => still([box('stick', -0.11, 0.11, 0, 2.4, -0.11, 0.11, 'wood'), box('head', -0.26, 0.26, -0.3, 0.25, -0.26, 0.26, 'vermilion'), box('tie', -0.28, 0.28, 0.2, 0.32, -0.28, 0.28, 'yellow')], 2.4),
  // The small bag with the seed rice.
  'thoc-giong': () => still([box('bag', -0.6, 0.6, 0, 1, -0.5, 0.5, 'vermilion'), box('tie', -0.4, 0.4, 1, 1.18, -0.35, 0.35, 'yellow'), box('top', -0.55, 0.55, 1.15, 1.45, -0.42, 0.42, 'vermilion'), ...[[-0.25, 0], [0.05, 0.1], [0.3, -0.05]].map(([x, z], i) => bar(`ear${i}`, [x, z], [x + 0.14, z + 0.05], 1.35, 2.1, 0.09, 'yellow'))], 2.1),

  // ---------------------------------------------------------------- At home
  // The flag of the feast at the hall of the king: five colors, square in square, on a tall pole.
  'co-hoi': () => still([box('pole', -0.16, 0.16, 0, 10.5, -0.16, 0.16, 'wood'), box('top', -0.3, 0.3, 10.5, 11, -0.3, 0.3, 'yellow'),
    ...[['vermilion', 2.2], ['yellow', 1.75], ['green', 1.3], ['paper', 0.85], ['indigo', 0.42]].map(([color, r], i) => box(`c${i}`, 2.4 - r, 2.4 + r, 7.8 - r, 7.8 + r, -0.1 - i * 0.05, 0.1 + i * 0.05, color))], 11),
  // The bronze drum of the hall, on its side, so that its star looks at the yard.
  'trong-dong': () => still([box('leg0', -2.4, -1.8, 0, 6.4, -0.3, 0.3, 'wood'), box('leg1', 1.8, 2.4, 0, 6.4, -0.3, 0.3, 'wood'), box('bar', -2.8, 2.8, 6.4, 7, -0.35, 0.35, 'vermilion'),
    box('body', -1.7, 1.7, 2.6, 6, -0.9, 0.7, 'ochre'), box('side', -2, 2, 3.2, 5.4, -0.9, 0.6, 'ochre'), box('ring', -1.4, 1.4, 2.9, 5.7, 0.7, 0.76, 'yellow'), box('ringIn', -1.15, 1.15, 3.15, 5.45, 0.76, 0.82, 'ochre'), box('sun', -0.4, 0.4, 3.9, 4.7, 0.82, 0.92, 'yellow'),
    ...[[-0.8, 0], [0.8, 0], [0, -0.8], [0, 0.8], [-0.62, -0.62], [0.62, -0.62], [-0.62, 0.62], [0.62, 0.62]].map(([x, y], i) => box(`ray${i}`, x - 0.16, x + 0.16, 4.3 + y - 0.16, 4.3 + y + 0.16, 0.82, 0.9, 'yellow'))], 7),
  // The red paper of Tết with its luck money (lì xì), upright: a gold edge and a gold coin with a square hole.
  'li-xi': () => still([box('paper', -0.62, 0.62, 0, 1.7, -0.07, 0.07, 'vermilion'), box('flap', -0.62, 0.62, 1.25, 1.7, 0.07, 0.11, 'vermilionPale'), box('edge', -0.62, 0.62, 1.18, 1.26, 0.07, 0.13, 'gold'),
    ...[[0.34, 0.2], [0.2, 0.34]].map(([x, y], i) => box(`coin${i}`, -x, x, 0.68 - y, 0.68 + y, 0.07, 0.12, 'gold')), box('hole', -0.1, 0.1, 0.58, 0.78, 0.12, 0.14, 'vermilion')], 1.7),

  // ---------------------------------------------------------------- The seed rice in the paddy of bà (#235)
  // A bed of mud with three furrows in the wet field.
  luong: () => still(BED()),
  // Some grains of seed rice.
  'hat-giong': () => still([[-0.5, 0.1], [-0.15, -0.16], [0.18, 0.14], [0.5, -0.06], [0, 0.02]].map(([x, z], i) => box(`g${i}`, x - 0.13, x + 0.13, 0, 0.16, z - 0.08, z + 0.08, i % 2 ? 'yellow' : 'yellowPale')), 0.2),
  // The rice of one place of a furrow, so tall after so many mornings (1 to 5), and all of it in the bed.
  khom: (n = 1) => still(clump(Number(n)), TALL[Number(n)] + 0.3),
  lua: (n = 0) => {
    const k = Number(n);
    const places = [-1.9, 0, 1.9].flatMap((z) => [-2, 0, 2].map((x) => [x, z]));
    return still([...BED(), ...places.flatMap(([x, z], i) => (k ? clump(k, x, z, `p${i}`, BED_TOP) : [-0.4, 0.05, 0.45].map((d, j) => box(`g${i}${j}`, x + d - 0.13, x + d + 0.13, BED_TOP, BED_TOP + 0.16, z - 0.08 + (j % 2) * 0.1, z + 0.08 + (j % 2) * 0.1, j % 2 ? 'yellow' : 'yellowPale'))))], BED_TOP + 0.2 + TALL[k]);
  },
  // Rice that is cut: n hands of it, tied with straw.
  'bo-lua': (n = 1) => {
    const r = 0.22 + Number(n) * 0.14;
    return still([box('straw', -1.5, 0.7, 0, r * 1.6, -r, r, 'yellowPale'), box('tie', -0.55, -0.3, -0.02, r * 1.6 + 0.05, -r - 0.05, r + 0.05, 'wood'), box('ears', 0.6, 1.7, 0.02, r * 1.7, -r - 0.14, r + 0.14, 'gold'), box('top', 1.1, 1.95, 0, r, -r * 0.7, r * 0.7, 'yellow')], r * 2);
  },
  // The bamboo of the title: n sections of the height h, and the shoot at its top.
  tre: (n = 1, h = 3) => {
    const [all, H] = [Number(n), Number(h)];
    const r = 0.3 + H * 0.14;
    const parts = [];
    for (let i = 0; i < all; i++) parts.push(box(`c${i}`, -r, r, i * H, (i + 1) * H, -r, r, i % 2 ? 'greenPale' : 'green'), box(`k${i}`, -r - 0.12, r + 0.12, (i + 1) * H - 0.24, (i + 1) * H, -r - 0.12, r + 0.12, 'greenDeep'));
    parts.push(box('shoot', -r * 0.7, r * 0.7, all * H, all * H + 0.8, -r * 0.7, r * 0.7, 'yellowPale'), box('tip', -0.12, 0.12, all * H + 0.8, all * H + 1.2, -0.12, 0.12, 'greenPale'));
    if (all) parts.push(box('leafA', r, r + 1.8, all * H - 0.45, all * H - 0.3, -0.2, 0.2, 'green'), box('leafB', -r - 1.8, -r, all * H - 0.95, all * H - 0.8, -0.2, 0.2, 'green'));
    return still(parts, all * H + 1.3);
  },
};
