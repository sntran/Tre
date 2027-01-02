// The field of Mai An Tiêm (issue 246, docs/MAIANTIEM.md): the bed of earth with its rows, the fence of bamboo, and the
// things that the child uses there. More of the things of src/world/tetthings.js. Pure data, no WebGL. Units: half blocks.
import { still, box, move } from './thingparts.js';

export const EDGE = 0.34; // from the last row of holes to the fence
const POST = 1.15; // the height of a post
const HIGH = 0.3; // the height of the bed

// The fence around a bed of w by h: one piece for each side of a cell. It starts at the corner next to the child, goes around,
// and ends there, so that an open place lies where the child can see it. Each piece: [x0, z0, x1, z1], from the middle.
export function fenceOf(w, h, c) {
  const [X, Z] = [(w * c) / 2 + EDGE, (h * c) / 2 + EDGE];
  const along = (n, a, b) => Array.from({ length: n }, (_, i) => [a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n, a[0] + ((b[0] - a[0]) * (i + 1)) / n, a[1] + ((b[1] - a[1]) * (i + 1)) / n]);
  return [...along(Math.ceil(w), [X, Z], [-X, Z]), ...along(Math.ceil(h), [-X, Z], [-X, -Z]), ...along(Math.ceil(w), [-X, -Z], [X, -Z]), ...along(Math.ceil(h), [X, -Z], [X, Z])];
}
const post = (name, x, z) => [box(name, x - 0.12, x + 0.12, 0, POST, z - 0.12, z + 0.12, 'straw'), box(`${name}t`, x - 0.12, x + 0.12, POST, POST + 0.05, z - 0.12, z + 0.12, 'yellowPale', { noInk: true })];
const rails = (name, [x0, z0, x1, z1]) => [0.4, 0.8].map((y, k) => box(`${name}r${k}`, Math.min(x0, x1) - 0.05, Math.max(x0, x1) + 0.05, y, y + 0.1, Math.min(z0, z1) - 0.05, Math.max(z0, z1) + 0.05, 'ochre', { noInk: true }));

// One plant of a watermelon. stage: 1 two leaves, 2 a short vine with more leaves, 3 with a flower, 4 with a small fruit.
const LEAVES = [[-0.3, -0.16, 0.24], [0.26, 0.14, 0.26], [0.02, -0.34, 0.2], [-0.12, 0.32, 0.2]];
function plant(stage, k = 1) {
  const n = stage > 1 ? 4 : 2;
  return [box('stem', -0.05, 0.05, 0, 0.3, -0.05, 0.05, 'riceGreen', { noInk: true }), ...LEAVES.slice(0, n).map(([x, z, r], i) => box(`l${i}`, (x - r) * k, (x + r) * k, 0.22 + i * 0.06, 0.34 + i * 0.06, (z - r) * k, (z + r) * k, i % 2 ? 'greenPale' : 'green')),
    ...(stage === 3 ? [box('flower', -0.13, 0.13, 0.52, 0.66, -0.13, 0.13, 'yellow')] : []), ...(stage > 3 ? [box('fruit', -0.24, 0.24, 0.1, 0.56, 0.1, 0.58, 'greenDeep'), box('mark', -0.06, 0.06, 0.2, 0.58, 0.08, 0.6, 'greenPale', { noInk: true })] : [])];
}

export const FIELD_THINGS = {
  // A bed: w cells along each row, h rows, both in tenths (a bed can have half a cell); c: a cell in hundredths; fence: so
  // many pieces stand around it; holes: 0 none, 1 a hole in each cell, 2 the lines of the cells.
  ruong: (w10 = 50, h10 = 40, c100 = 110, fence = 0, holes = 1) => {
    const [w, h, c] = [Number(w10) / 10, Number(h10) / 10, Number(c100) / 100];
    const [X, Z] = [(w * c) / 2, (h * c) / 2];
    const posts = new Map();
    const pieces = fenceOf(w, h, c).slice(0, Number(fence));
    for (const [x0, z0, x1, z1] of pieces) for (const [x, z] of [[x0, z0], [x1, z1]]) posts.set(`${x.toFixed(2)},${z.toFixed(2)}`, [x, z]);
    const cells = [];
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) cells.push([-X + (i + 0.5) * c, -Z + (j + 0.5) * c]);
    return still([box('earth', -X, X, 0, HIGH - 0.05, -Z, Z, 'ochre'),
      ...Array.from({ length: Math.ceil(h) }, (_, j) => { const z0 = -Z + j * c; const z1 = Math.min(Z, z0 + c); return box(`row${j}`, -X + 0.06, X - 0.06, HIGH - 0.05, HIGH, z0 + 0.1, z1 - 0.1, 'wood', { noInk: true }); }),
      ...(Number(holes) === 1 ? cells.map(([x, z], i) => box(`h${i}`, x - 0.2, x + 0.2, HIGH, HIGH + 0.02, z - 0.2, z + 0.2, 'ink', { noInk: true })) : []),
      ...(Number(holes) === 2 ? [...Array.from({ length: Math.ceil(w) - 1 }, (_, i) => box(`x${i}`, -X + (i + 1) * c - 0.05, -X + (i + 1) * c + 0.05, HIGH, HIGH + 0.04, -Z, Z, 'straw', { noInk: true })), ...Array.from({ length: Math.ceil(h) - 1 }, (_, j) => box(`z${j}`, -X, X, HIGH, HIGH + 0.04, -Z + (j + 1) * c - 0.05, -Z + (j + 1) * c + 0.05, 'straw', { noInk: true }))] : []),
      ...[...posts.values()].flatMap(([x, z], i) => post(`p${i}`, x, z)), ...pieces.flatMap((q, i) => rails(`f${i}`, q))], HIGH);
  },
  // n plants in a row, a cell of c hundredths from one to the next one.
  'hang-cay': (n = 1, c100 = 110, stage = 1) => still(Array.from({ length: Number(n) }, (_, i) => move(plant(Number(stage), Math.min(1, Number(c100) / 100)), (i - (Number(n) - 1) / 2) * (Number(c100) / 100), 0, 0, `c${i}`)).flat(), 0.7),
  // Young plants on a tray: rows of ten, so that the child can count them.
  'khay-cay': (n = 10) => {
    const all = Number(n);
    const rows = Math.ceil(all / 10);
    const X = (Math.min(10, all) * 0.42) / 2 + 0.15;
    return still([box('tray', -X, X, 0, 0.16, -rows * 0.3 - 0.1, rows * 0.3 + 0.1, 'wood'), ...Array.from({ length: all }, (_, i) => { const [x, z] = [((i % 10) - (Math.min(10, all) - 1) / 2) * 0.42, (Math.floor(i / 10) - (rows - 1) / 2) * 0.6]; return [box(`s${i}`, x - 0.05, x + 0.05, 0.16, 0.5, z - 0.05, z + 0.05, 'riceGreen', { noInk: true }), box(`l${i}`, x - 0.17, x + 0.17, 0.46, 0.6, z - 0.14, z + 0.14, 'greenPale')]; }).flat()], 0.6);
  },
  // The post at the edge of the bed, with a red cloth: here a finger takes the edge. across: the edge goes along the rows.
  'coc-keo': (across = 0) => {
    const a = Number(across);
    const arrow = a ? [[-0.16, 0.16, -0.75, 0.75]] : [[-0.75, 0.75, -0.16, 0.16]];
    return still([...arrow.map(([x0, x1, z0, z1], i) => box(`a${i}`, x0, x1, 0, 0.1, z0, z1, 'vermilion')), box('post', -0.15, 0.15, 0, 1.7, -0.15, 0.15, 'straw'), box('cloth', -0.22, 0.22, 1.15, 1.55, -0.22, 0.22, 'vermilion')], 1.7);
  },
  // Pieces of fence that are left.
  'dong-rao': (n = 1) => still(Array.from({ length: Number(n) }, (_, i) => box(`r${i}`, -0.7, 0.7, Math.floor(i / 4) * 0.22, Math.floor(i / 4) * 0.22 + 0.2, (i % 4) * 0.3 - 0.55, (i % 4) * 0.3 - 0.32, 'straw')), 0.5),
  // A basket of dry leaves, and the leaves on the ground: w and h in tenths of a cell.
  'gio-la': () => still([box('basket', -0.44, 0.44, 0, 0.5, -0.44, 0.44, 'ochre'), box('rim', -0.48, 0.48, 0.4, 0.54, -0.48, 0.48, 'straw'), box('leaves', -0.34, 0.34, 0.54, 0.7, -0.34, 0.34, 'greenPale'), box('leaf', -0.15, 0.22, 0.7, 0.78, -0.2, 0.08, 'yellowPale', { noInk: true })], 0.9),
  'la-phu': (w10 = 10, h10 = 10, c100 = 200) => {
    const [X, Z] = [(Number(w10) * Number(c100)) / 2000 - 0.08, (Number(h10) * Number(c100)) / 2000 - 0.08];
    const spots = [[-0.55, -0.5], [0.3, -0.2], [-0.2, 0.45], [0.6, 0.6]];
    return still([box('leaves', -X, X, 0, 0.12, -Z, Z, 'straw'), ...spots.map(([x, z], i) => box(`l${i}`, x * X - 0.2, x * X + 0.2, 0.12, 0.16, z * Z - 0.12, z * Z + 0.12, i % 2 ? 'greenPale' : 'ochre', { noInk: true }))], 0.16);
  },
  // A mat of leaves for what the child takes.
  'lot-la': () => still([box('mat', -2.2, 2.2, 0, 0.08, -2.2, 2.2, 'greenPale'), ...[-1.5, -0.5, 0.5, 1.5].map((x, i) => box(`l${i}`, x - 0.05, x + 0.05, 0.08, 0.1, -2.2, 2.2, 'green', { noInk: true }))], 0.1),
  // A crab: step 0 and 1 are its two steps; leaf: it holds a leaf.
  cua: (step = 0, leaf = 0) => {
    const k = Number(step) ? 0.1 : -0.1;
    return still([box('shell', -0.6, 0.6, 0.2, 0.55, -0.4, 0.4, 'vermilion'), ...[-0.2, 0.2].flatMap((x, i) => [box(`e${i}`, x - 0.06, x + 0.06, 0.55, 0.78, 0.22, 0.34, 'ink')]), ...[-1, 1].flatMap((d) => [...[-0.25, 0, 0.25].map((z, i) => box(`g${d}${i}`, Math.min(d * 0.6, d * 0.95), Math.max(d * 0.6, d * 0.95), 0, 0.25, z - 0.06 + (i % 2 ? k : -k), z + 0.06 + (i % 2 ? k : -k), 'vermilionPale')), box(`c${d}`, Math.min(d * 0.45, d * 0.8), Math.max(d * 0.45, d * 0.8), 0.3, 0.6, 0.45, 0.85, 'vermilion')]),
      ...(Number(leaf) ? [box('leaf', -0.35, 0.35, 0.62, 0.72, 0.5, 1, 'greenPale')] : [])], 0.8);
  },
  // The gate of bamboo for the open place of the fence. turned: it stands along z.
  'cong-tre': (wide = 120) => { const W = Number(wide) / 200; return still([...post('a', 0, -W).slice(0, 1), ...post('b', 0, W).slice(0, 1), ...[0.3, 0.6, 0.9].map((y, i) => box(`r${i}`, -0.07, 0.07, y, y + 0.14, -W, W, 'yellow', { noInk: true }))], POST); },
  // The field of the family on the island: what the days made of it. stage: as in plant.
  'ruong-dua': (stage = 2) => {
    const [w, h, c] = FIELD;
    return still([...FIELD_THINGS.ruong(w * 10, h * 10, c * 100, 2 * (w + h) - 1).parts, ...Array.from({ length: h }, (_, j) => move(FIELD_THINGS['hang-cay'](w, c * 100, stage).parts, 0, HIGH, (j - (h - 1) / 2) * c, `v${j}`)).flat()], HIGH);
  },
};
export const BED_HIGH = HIGH;
export const FIELD = Object.freeze([6, 4, 1.5]); // the field on the land: cells in a row, rows, and a cell

// ---------------------------------------------------------------- The vine and what measures it (src/stories/mai-an-tiem/vine.js)
export const VINE_THINGS = {
  // A vine that lies along x from its root: long, and the length of one unit, both in hundredths. kind: 1 is another vine.
  'day-dua': (long100 = 300, kind = 0) => {
    const long = Number(long100) / 100;
    const n = Math.max(1, Math.round(long / 0.75));
    const step = long / n;
    const wave = (i) => (i === 0 ? 0 : i % 2 ? 0.12 : -0.12);
    return still([box('hill', -0.75, 0.05, 0, 0.22, -0.5, 0.5, 'wood'),
      ...Array.from({ length: n }, (_, i) => box(`s${i}`, i * step, (i + 1) * step, 0.06, 0.18, wave(i) - 0.06, wave(i) + 0.06, 'riceGreen', { noInk: true })),
      ...Array.from({ length: n }, (_, i) => { const d = (i + Number(kind)) % 2 ? 1 : -1; const r = i === n - 1 ? 0.18 : 0.33; const x = (i + 0.45) * step; const z = wave(i) + d * (r + 0.08); return box(`l${i}`, x - r, Math.min(long - 0.05, x + r), 0.2, 0.32, z - r, z + r, i % 3 ? 'greenPale' : 'green'); }),
      box('tip', long - 0.16, long, 0.06, 0.34, wave(n - 1) - 0.08, wave(n - 1) + 0.08, 'greenPale')], 0.4);
  },
  // A piece that is as long as a hand span, or a part of it: w in hundredths. kind: 0 a hand, 1 half, 2 a quarter, 3 new today.
  'gang-tay': (w100 = 100, kind = 0) => {
    const [W, k] = [Number(w100) / 200, Number(kind)];
    return still([box('slip', -W + 0.03, W - 0.03, 0, 0.14, -0.3, 0.3, ['straw', 'yellowPale', 'paper', 'vermilionPale'][k]), ...(k === 1 || k === 2 ? [] : [[-W + 0.1, -0.16], [W - 0.1, 0.16]].map(([x, z], i) => box(`f${i}`, x - 0.06, x + 0.06, 0.14, 0.18, z - 0.14, z + 0.14, 'wood', { noInk: true })))], 0.14);
  },
  // The stick with lines: n units of w hundredths, with a line at each half or quarter (parts).
  'thuoc-gang': (n = 8, w100 = 100, parts = 1) => {
    const [N, W, q] = [Number(n), Number(w100) / 100, Number(parts)];
    return still([box('stick', 0, N * W, 0, 0.12, -0.36, 0.36, 'straw'), ...Array.from({ length: N * q + 1 }, (_, i) => { const x = Math.min(N * W - 0.04, Math.max(0.04, (i * W) / q)); const long = i % q === 0 ? 0.36 : 0.16; return box(`m${i}`, x - 0.035, x + 0.035, 0.12, 0.15, -0.36, -0.36 + long * 2, i % q === 0 ? 'ink' : 'wood', { noInk: true }); }), ...Array.from({ length: Math.floor(N / 5) }, (_, i) => box(`five${i}`, (i + 1) * 5 * W - 0.07, (i + 1) * 5 * W + 0.07, 0.12, 0.16, -0.36, 0.36, 'vermilion', { noInk: true }))], 0.15);
  },
  // A culm of bamboo that stands: high: its units, in hundredths, each one c hundredths long, with a joint at each unit. from: what is over it is new today.
  // kind: 0 what the child saw, 1 what the child thinks.
  'thanh-tre': (high = 100, c100 = 50, kind = 0, from100 = 0) => {
    const [n, c, k, from] = [Number(high) / 100, Number(c100) / 100, Number(kind), Number(from100) / 100];
    const r = 0.36;
    const color = (i) => (k ? 'straw' : from && i >= from ? 'vermilionPale' : 'greenPale');
    return still([...Array.from({ length: Math.ceil(n) }, (_, i) => box(`c${i}`, -r, r, i * c, Math.min(n, i + 1) * c, -r, r, color(i))), ...Array.from({ length: Math.ceil(n) - 1 }, (_, i) => box(`j${i}`, -r - 0.05, r + 0.05, (i + 1) * c - 0.05, (i + 1) * c + 0.05, -r - 0.05, r + 0.05, k ? 'ochre' : 'green', { noInk: true }))], n * c);
  },
  // The foot where the culms stand: n places, d hundredths from one to the next one; a place has as many dots as its day.
  'chan-tre': (n = 4, d100 = 200) => {
    const [N, d] = [Number(n), Number(d100) / 100];
    const X = (N * d) / 2;
    return still([box('foot', -X, X, 0, 0.2, -0.55, 0.9, 'wood'), ...Array.from({ length: N }, (_, i) => Array.from({ length: i + 1 }, (_2, k) => box(`d${i}-${k}`, (i - (N - 1) / 2) * d + (k - i / 2) * 0.28 - 0.08, (i - (N - 1) / 2) * d + (k - i / 2) * 0.28 + 0.08, 0.2, 0.24, 0.58, 0.76, 'yellow', { noInk: true }))).flat()], 0.2);
  },
  // A thin post with a line at each unit, for the red bead of the points (grade 5).
  'cot-diem': (n = 8, c100 = 90, parts = 2) => { const [N, c, q] = [Number(n), Number(c100) / 100, Number(parts)]; return still([box('post', -0.07, 0.07, 0, N * c, -0.07, 0.07, 'straw'), ...Array.from({ length: N * q }, (_, i) => box(`m${i}`, (i + 1) % q ? -0.14 : -0.26, (i + 1) % q ? 0.14 : 0.26, ((i + 1) * c) / q - 0.03, ((i + 1) * c) / q + 0.03, -0.1, 0.1, 'ink', { noInk: true }))], N * c); },
  'hat-do': (kind = 0) => still([box('bead', -0.34, 0.34, -0.17, 0.17, -0.34, 0.34, Number(kind) ? 'yellow' : 'vermilion')], 0.3),
  // A flower of the vine, larger than a real one. kind: 0 with yellow dust on a thin stem, 1 with a small green ball behind it.
  // stage: 0 a bud, 1 open, 2 a bee brought the dust, 3 it fell.
  'hoa-dua': (kind = 0, stage = 1) => {
    const [k, s] = [Number(kind), Number(stage)];
    const petals = (y, r, color) => [[0, -1], [0, 1], [-1, 0], [1, 0]].map(([x, z], i) => box(`p${i}`, x * r - 0.34, x * r + 0.34, y, y + 0.1, z * r - 0.34, z * r + 0.34, color));
    if (k && s === 2) {
      return still([box('fruit', -0.78, 0.78, 0.1, 1.35, -0.78, 0.78, 'green'), box('top', -0.5, 0.5, 1.35, 1.55, -0.5, 0.5, 'green'), ...[-0.45, 0, 0.45].map((x, i) => box(`s${i}`, x - 0.09, x + 0.09, 0.3, 1.37, -0.8, 0.8, 'greenDeep', { noInk: true })), box('curl', -0.1, 0.1, 1.55, 1.8, -0.1, 0.1, 'riceGreen')], 1.8);
    }
    const ball = k ? [box('ball', -0.36, 0.36, 0.05, 0.62, -0.36, 0.36, 'greenPale'), box('line', -0.08, 0.08, 0.1, 0.64, -0.37, 0.37, 'green', { noInk: true })] : [box('stem', -0.07, 0.07, 0, 0.62, -0.07, 0.07, 'riceGreen')];
    if (s === 0) return still([...ball, box('bud', -0.2, 0.2, 0.62, 0.98, -0.2, 0.2, 'riceGreen')], 1);
    if (s === 3) return still([...ball.map((p) => ({ ...p, color: k ? 'straw' : p.color })), box('old', -0.2, 0.2, 0.62, 0.74, -0.2, 0.2, 'ochre')], 0.8);
    return still([...ball, ...petals(0.66, 0.48, 'yellow'), box('heart', -0.26, 0.26, 0.72, 0.9, -0.26, 0.26, k ? 'riceGreen' : 'gold'), ...(k ? [] : [[-0.14, 0.1], [0.14, -0.1], [0.04, 0.18]].map(([x, z], i) => box(`d${i}`, x - 0.07, x + 0.07, 0.9, 1.02, z - 0.07, z + 0.07, 'vermilionPale', { noInk: true })))], 1);
  },
  // A bee: with yellow dust on its legs or not; its wings are up or down.
  'con-ong': (dust = 0, wing = 0) => still([box('body', -0.3, 0.3, 0, 0.42, -0.5, 0.5, 'yellow'), ...[-0.2, 0.14].map((z, i) => box(`b${i}`, -0.32, 0.32, -0.01, 0.44, z - 0.09, z + 0.09, 'ink', { noInk: true })), box('head', -0.22, 0.22, 0.06, 0.38, 0.5, 0.78, 'ink'), ...[-1, 1].map((d) => box(`w${d}`, Math.min(d * 0.1, d * 0.8), Math.max(d * 0.1, d * 0.8), Number(wing) ? 0.62 : 0.44, Number(wing) ? 0.7 : 0.52, -0.3, 0.2, 'paper')), ...(Number(dust) ? [-1, 1].map((d) => box(`d${d}`, d * 0.3 - 0.13, d * 0.3 + 0.13, -0.2, 0.06, -0.14, 0.14, 'vermilionPale')) : [])], 0.7),
  // The page of the notebook: the two kinds of flowers, and the bee between them.
  'trang-hoa': () => { const move2 = (parts, x, y, n) => move(parts, x, y, 0, n); return still([...move2(VINE_THINGS['hoa-dua'](0, 1).parts, -1.3, 0, 'a'), ...move2(VINE_THINGS['hoa-dua'](1, 1).parts, 1.3, 0, 'b'), ...move2(VINE_THINGS['con-ong'](1, 1).parts, 0, 1.7, 'c')], 2.5); },
  'cham-ong': () => still([box('dot', -0.09, 0.09, 0, 0.1, -0.09, 0.09, 'gold', { noInk: true })], 0.1),
};
