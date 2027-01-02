// The things of the story of Mai An Tiêm (issues 243 to 249, docs/MAIANTIEM.md). They are more of the things of
// src/world/tetthings.js: each one is a function that gives its parts. Pure data, no WebGL. Units: half blocks.
import { still, box } from './thingparts.js';

// ---------------------------------------------------------------- The tube of bamboo with its scratches (#243)
// The tube lies along x. The scratches are on one of its four long sides: back (the child does not see them yet), top, or
// front. s: along the tube from its middle; h: 0 at the lower edge of that side, TALL at the upper one.
export const TUBE = Object.freeze({ long: 13, tall: 2.3 });
const PEN = 0.07; // half the width of a scratch
// A scratch from a to b ([s, h]) as boxes [s0, s1, h0, h1]: one box for a straight one, and small steps for the others, as a
// knife makes it in hard bamboo.
function scratch([s0, h0], [s1, h1]) {
  const at = (a, b) => [Math.min(a[0], b[0]) - PEN, Math.max(a[0], b[0]) + PEN, Math.min(a[1], b[1]) - PEN, Math.max(a[1], b[1]) + PEN];
  if (Math.abs(s0 - s1) < PEN || Math.abs(h0 - h1) < PEN) return [at([s0, h0], [s1, h1])];
  const n = Math.max(1, Math.round(Math.max(Math.abs(s1 - s0), Math.abs(h1 - h0)) / 0.22));
  return Array.from({ length: n }, (_, i) => { const p = (k) => [s0 + ((s1 - s0) * k) / n, h0 + ((h1 - h0) * k) / n]; const [a, b] = [p(i), p(i + 1)]; const m = Math.abs(s1 - s0) > Math.abs(h1 - h0) ? [[a[0], (a[1] + b[1]) / 2], [b[0], (a[1] + b[1]) / 2]] : [[(a[0] + b[0]) / 2, a[1]], [(a[0] + b[0]) / 2, b[1]]]; return at(...m); });
}
const path = (...points) => points.slice(1).flatMap((p, i) => scratch(points[i], p));
const circle = (s, h, r, n = 10) => path(...Array.from({ length: n + 1 }, (_, i) => [s + Math.cos((i / n) * 2 * Math.PI) * r, h + Math.sin((i / n) * 2 * Math.PI) * r]));
const body = (s, k) => [...circle(s, 1.75 * k, 0.2 * k, 8), ...path([s, 1.5 * k], [s, 0.8 * k]), ...path([s - 0.32 * k, 1.25 * k], [s + 0.32 * k, 1.25 * k]), ...path([s, 0.8 * k], [s - 0.25 * k, 0.25 * k]), ...path([s, 0.8 * k], [s + 0.25 * k, 0.25 * k])];
// Where each picture is, from the left to the right: { s, w } (the middle and the half of its width).
export const PICTURES = Object.freeze({ island: { s: -5, w: 1.3 }, sun: { s: -3, w: 0.65 }, people: { s: -0.95, w: 1.2 }, days: { s: 3.35, w: 2.9 } });
export const PEOPLE_AT = Object.freeze([-1.75, -0.95, -0.25]); // the middle of each person: two large ones and a small one
const FIVE = 1.18; // from one group of five days to the next one
export const daysAt = (i) => 0.62 + i * FIVE; // the left end of a group of five
const drawing = (days) => {
  const out = [
    ...path([-6, 0.75], [-5.35, 1.85], [-4.95, 1.2], [-4.55, 1.6], [-3.95, 0.75]),
    ...path([-6.1, 0.42], [-5.75, 0.55], [-5.4, 0.42], [-5.05, 0.55], [-4.7, 0.42], [-4.35, 0.55], [-4, 0.42]),
    ...circle(-3, 1.5, 0.3), ...[0, 1, 2, 3, 4, 5, 6, 7].map((i) => { const [x, y] = [-3 + Math.cos((i * Math.PI) / 4) * 0.52, 1.5 + Math.sin((i * Math.PI) / 4) * 0.52]; return [x - PEN, x + PEN, y - PEN, y + PEN]; }),
    ...body(PEOPLE_AT[0], 1), ...body(PEOPLE_AT[1], 1), ...body(PEOPLE_AT[2], 0.62),
  ];
  for (let d = 0; d < days; d += 5) {
    const s = daysAt(d / 5);
    const n = Math.min(5, days - d);
    for (let i = 0; i < Math.min(4, n); i++) out.push(...path([s + i * 0.24, 0.45], [s + i * 0.24, 1.7]));
    if (n === 5) out.push(...path([s - 0.12, 0.65], [s + 0.84, 1.5]));
  }
  return out;
};
const SIDES = ['back', 'top', 'front'];
function tube(side = 2, days = 23) {
  const [L, H] = [TUBE.long / 2, TUBE.tall];
  const W = H / 2;
  const parts = [box('bamboo', -L, L, 0, H, -W, W, 'greenPale')];
  for (let i = 0; i <= 7; i++) { const x = -L + (i * 2 * L) / 7; parts.push(box(`ring${i}`, Math.max(-L, x - 0.1), Math.min(L, x + 0.1), -0.02, H + 0.08, -W - 0.08, W + 0.08, 'green')); }
  const where = SIDES[Number(side)];
  for (const [i, [s0, s1, h0, h1]] of (where === 'back' ? [] : drawing(Number(days))).entries()) {
    parts.push(where === 'top' ? box(`p${i}`, s0, s1, H, H + 0.05, W - h1, W - h0, 'ink', { noInk: true }) : box(`p${i}`, s0, s1, h0, h1, W, W + 0.05, 'ink', { noInk: true }));
  }
  // The side that lay up in the water has green moss and two small shells.
  const moss = [[-4.6, 0.3, 1.1], [-1.2, 1, 0.8], [2.1, 0.5, 1.3], [5.1, 1.1, 0.7]];
  for (const [i, [s, h, w]] of moss.entries()) {
    if (where === 'back') parts.push(box(`moss${i}`, s - w, s + w, h, h + 0.5, W, W + 0.07, 'greenDeep', { noInk: true }), box(`m${i}`, s - w * 0.6, s + w * 0.7, h + 0.5, h + 0.8, W, W + 0.06, 'greenDeep', { noInk: true }));
  }
  if (where === 'back') for (const s of [0.4, 3.9]) parts.push(box(`shell${s}`, s - 0.2, s + 0.2, 0.9, 1.25, W, W + 0.18, 'diep'));
  return still(parts, H);
}

// ---------------------------------------------------------------- Pebbles, shells, and the days
const pebble = (n, x, z, k = 1, y = 0) => [box(`${n}a`, x - 0.4 * k, x + 0.4 * k, y, y + 0.34 * k, z - 0.3 * k, z + 0.3 * k, 'ashLight'), box(`${n}b`, x - 0.26 * k, x + 0.26 * k, y + 0.34 * k, y + 0.48 * k, z - 0.2 * k, z + 0.2 * k, 'paper')];
const HEAP = [[-0.55, 0.1, 0], [0.35, 0.3, 0], [0.1, -0.45, 0], [0.8, -0.3, 0], [-0.1, -0.05, 0.42], [-0.75, -0.5, 0]];

export const DAY_CELL = 1.05; // from one day to the next one in a row
// The strips of the mat of the days: how wide one is, and from where to where it goes along z.
export const STRIP = Object.freeze({ wide: 1.06, long: [-5, 3.2] });
const QUARTER = 0.33; // the length of one of the four parts of a tube of rice
function riceTube(n, x, z, y = 0, part = 4) {
  const l = QUARTER * part;
  const z0 = z - QUARTER * 2;
  return [box(`${n}b`, x - 0.38, x + 0.38, y, y + 0.7, z0, z0 + l - 0.04, 'greenPale'), box(`${n}w`, x - 0.28, x + 0.28, y + 0.1, y + 0.6, z0 + l - 0.04, z0 + l, 'paper', { noInk: true }), ...(part === 4 ? [box(`${n}k`, x - 0.41, x + 0.41, y - 0.01, y + 0.73, z - 0.06, z + 0.06, 'green', { noInk: true })] : [])];
}
function heapOfTubes(n) {
  const wide = Math.max(3, Math.ceil(n / 9) + 2); // tubes beside each other in the lowest row
  const out = [];
  for (let i = 0, y = 0, left = n; left > 0; y++) {
    const row = wide - y;
    for (let b = 0; b < 3 && left > 0; b++) for (let x = 0; x < row && left > 0; x++, left--, i++) out.push(...riceTube(i, (x - (row - 1) / 2) * 0.82 + Math.sin(i * 2.4) * 0.04, (b - 1) * 1.4 + Math.sin(i * 5.1) * 0.08, y * 0.72));
  }
  return out;
}
export const ISLAND_THINGS = {
  'ong-tre': tube,
  soi: () => still(pebble('p', 0, 0), 0.5),
  'dong-soi': () => still(HEAP.flatMap(([x, z, y], i) => pebble(`p${i}`, x, z, 0.9, y)), 0.9),
  // A scallop shell: wide at the top, with ribs.
  'vo-so': (small = 0) => still([
    box('hinge', -0.16, 0.16, 0, 0.2, 0.36, 0.5, 'vermilionPale'), box('a', -0.34, 0.34, 0, 0.3, 0.14, 0.38, 'diep'), box('b', -0.52, 0.52, 0, 0.36, -0.28, 0.16, 'diep'), box('c', -0.36, 0.36, 0, 0.26, -0.46, -0.28, 'diep'),
    ...[-0.3, 0, 0.3].map((x, i) => box(`rib${i}`, x - 0.05, x + 0.05, 0.36, 0.4, -0.3, 0.2, 'vermilionPale', { mark: true })),
  ].map((p) => (Number(small) ? { ...p, size: p.size.map((v) => v * 0.6), at: p.at.map((v) => v * 0.6) } : p)), 0.4),
  // One day: a small green stick. Five days: four sticks, and one across, as the scratches are.
  ngay: () => still([box('s', -0.12, 0.12, 0, 0.22, -0.42, 0.42, 'green')], 0.2),
  // The cloth for the days: n cells in a row.
  'hang-ngay': (n = 7) => {
    const w = (Number(n) * DAY_CELL) / 2;
    return still([box('cloth', -w - 0.1, w + 0.1, 0, 0.05, -0.56, 0.56, 'wood'), ...Array.from({ length: Number(n) }, (_, i) => box(`c${i}`, -w + i * DAY_CELL + 0.06, -w + (i + 1) * DAY_CELL - 0.06, 0.05, 0.08, -0.48, 0.48, i % 2 ? 'yellowPale' : 'paperDeep'))], 0.1);
  },
  coc: () => still([box('pole', -0.36, 0.36, -3, 3.2, -0.36, 0.36, 'ochre'), box('top', -0.28, 0.28, 3.2, 3.5, -0.28, 0.28, 'yellowPale')], 3.5),

  // ---------------------------------------------------------------- The rice of the days (#244)
  // A tube of rice lies along z; its cut end is white. part: 4 is a whole tube, and 1 to 3 are so many of its four parts.
  'ong-gao': (part = 4) => still(riceTube('t', 0, 0, 0, Number(part)), 0.8),
  // So many tubes (or parts of a tube) side by side: the rice of one day.
  'bo-ong': (n = 3, part = 4) => still(Array.from({ length: Number(n) }, (_, i) => riceTube(`t${i}`, (i - (Number(n) - 1) / 2) * 0.82, 0, 0, Number(part))).flat(), 0.8),
  // A heap of so many tubes: at most three rows one over the other, and each tube is there.
  'dong-ong': (n = 12) => still(heapOfTubes(Number(n)), 2.2),
  // The mat of the days: one strip for each day, with a red edge. The strips lie one beside the other along x.
  'chieu-ngay': (n = 7) => {
    const w = (Number(n) * STRIP.wide) / 2;
    const [a, b] = STRIP.long;
    return still([box('edge', -w - 0.3, w + 0.3, 0, 0.05, a - 0.3, b + 0.3, 'vermilion'), ...Array.from({ length: Number(n) }, (_, i) => box(`s${i}`, -w + i * STRIP.wide + 0.03, -w + (i + 1) * STRIP.wide - 0.03, 0.05, 0.08, a, b, i % 2 ? 'yellowPale' : 'paperDeep', { noInk: true }))], 0.1);
  },
  // The sign at the head of a strip. kind: 0 no rice, 1 a day with rice (a sun), 2 a full meal (a bowl of rice).
  'dau-ngay': (kind = 0) => still(Number(kind) === 2
    ? [box('bowl', -0.34, 0.34, 0, 0.3, -0.34, 0.34, 'wood'), box('rice', -0.26, 0.26, 0.3, 0.48, -0.26, 0.26, 'paper')]
    : [box('d', -0.26, 0.26, 0, 0.12, -0.26, 0.26, Number(kind) ? 'yellow' : 'paper'), ...(Number(kind) ? [[0.4, 0], [-0.4, 0], [0, 0.4], [0, -0.4]].map(([x, z], i) => box(`r${i}`, x - 0.09, x + 0.09, 0, 0.1, z - 0.09, z + 0.09, 'yellow', { noInk: true })) : [])], 0.3),
  // The flag of a guess: a stick in the sand with a small cloth. color: 0 red, 1 blue (the second guess).
  co: (color = 0) => still([box('pole', -0.08, 0.08, 0, 2.4, -0.08, 0.08, 'wood'), box('cloth', 0.08, 1.05, 1.5, 2.3, -0.05, 0.05, Number(color) ? 'indigo' : 'vermilion')], 2.4),
  // The jar for guests.
  'chum-khach': (n = 0) => still([box('low', -0.7, 0.7, 0, 1.3, -0.7, 0.7, 'wood'), box('neck', -0.5, 0.5, 1.3, 1.6, -0.5, 0.5, 'ochre'), ...Array.from({ length: Number(n) }, (_, i) => box(`t${i}`, -0.45 + i * 0.5, -0.05 + i * 0.5, 1.2, 2.3, -0.2, 0.2, 'greenPale'))], 2),

  // ---------------------------------------------------------------- The water of the island (#244)
  // A flat stone in the stream: its top is over the water.
  'da-suoi': (k = 0) => still([box('a', -1.05, 1.05, -1.3, -0.1, -0.85, 0.85, 'ash'), box('b', -0.88, 0.88, -0.1, 0.1, -0.7, 0.7, 'ashLight'), ...(Number(k) % 2 ? [box('m', -0.8, -0.2, 0.1, 0.16, -0.45, 0.1, 'greenPale', { noInk: true })] : [])], 0.4),
  // The fall: water that comes down between dark rocks. phase: 0 to 2.
  'thac-nho': (phase = 0) => still([box('back', -1.4, -0.3, -1, 5.2, -2.6, 2.6, 'ash'), box('left', -1.2, 0.6, -1, 3.6, 1.25, 2.9, 'ashLight'), box('right', -1.2, 0.5, -1, 4.4, -2.9, -1.25, 'ashLight'), box('lip', -1.1, 0.1, 4.4, 4.75, -1.25, 1.25, 'indigoPale', { noInk: true }),
    box('w', -0.3, 0.1, -1, 4.6, -1.25, 1.25, 'indigoPale', { noInk: true }),
    ...[-1, -0.55, -0.1, 0.35, 0.85].map((z, i) => { const top = 4.5 - ((i * 1.7 + Number(phase) * 0.9) % 2.7); return box(`f${i}`, 0.1, 0.14, Math.max(-0.4, top - 2.1), top, z - 0.07, z + 0.07, 'paper', { noInk: true }); }),
    ...[-0.95, -0.2, 0.55, 1.05].map((z, i) => box(`s${i}`, 0.1, 0.9 + ((i + Number(phase)) % 3) * 0.25, -0.55, -0.15 + ((i + Number(phase)) % 2) * 0.16, z - 0.28, z + 0.28, 'paper', { noInk: true }))], 5),
  // A tube for water. full: the water shows at its mouth.
  'ong-nuoc': (full = 0) => still([box('t', -0.42, 0.42, 0, 1.9, -0.42, 0.42, 'greenPale'), box('k', -0.46, 0.46, 0.85, 1, -0.46, 0.46, 'green', { noInk: true }), box('m', -0.32, 0.32, 1.9, 1.96, -0.32, 0.32, Number(full) ? 'indigoPale' : 'ink', { noInk: true })], 1.96),
  // The large shell on its stone: ribs like a fan, and a waved edge. what: 0 empty, 1 and 2 sea water, 3 to 5 less and less
  // water with a white edge, 6 only salt.
  'vo-lon': (what = 0) => {
    const w = Number(what);
    const r = [0, 1, 1.25, 1.15, 0.9, 0.55, 0][w];
    const ribs = [-3, -2, -1, 0, 1, 2, 3].map((i) => ({ i, x: i * 0.52, near: 1.75 - Math.abs(i) * 0.2, far: -1.75 + i * i * 0.13, color: i % 2 ? 'vermilionPale' : 'diep', up: 1.5 + (i % 2 ? 0 : 0.2) }));
    return still([box('rock', -1.5, 1.5, 0, 0.75, -1.3, 1.2, 'ash'), box('hinge', -0.55, 0.55, 0.8, 1.35, -2.1, -1.6, 'vermilionPale'),
      ...ribs.map((q) => box(`b${q.i + 3}`, q.x - 0.26, q.x + 0.26, 0.75, 1.1, q.far, q.near, q.color, { noInk: Math.abs(q.i) < 3 })),
      ...ribs.map((q) => box(`e${q.i + 3}`, q.x - 0.26, q.x + 0.26, 1.1, q.up, q.near - 0.3, q.near + 0.06, q.color)),
      ...ribs.map((q) => box(`h${q.i + 3}`, q.x - 0.26, q.x + 0.26, 1.1, 1.42, q.far - 0.04, q.far + 0.24, q.color)),
      ...[-1, 1].map((d) => box(`w${d + 1}`, d * 1.82 - 0.14, d * 1.82 + 0.14, 0.85, 1.5, -0.6, 1.15, 'diep')),
      ...(w >= 3 ? [box('salt', -1.3, 1.3, 1.1, 1.16, -1, 1.15, 'paper', { noInk: true })] : []),
      ...(r ? [box('water', -r * 1.05, r * 1.05, 1.1, w > 2 ? 1.2 : 1.2 + w * 0.06, -r * 0.86, r * 0.94, 'indigoPale', { noInk: true })] : []),
      ...(w === 6 ? [[-0.6, -0.3], [0.3, 0.2], [0.8, -0.5], [-0.2, 0.7]].map(([x, z], i) => box(`g${i}`, x - 0.3, x + 0.3, 1.16, 1.4, z - 0.24, z + 0.24, 'paper')) : [])], 1.6);
  },

  // ---------------------------------------------------------------- The sea
  // A dolphin: a long grey back, a pale belly, a fin, and a flat tail. It looks along z.
  'ca-heo': () => still([
    box('back', -0.8, 0.8, 0.5, 1.7, -2.2, 1.7, 'indigoPale'), box('belly', -0.66, 0.66, 0.1, 0.6, -1.7, 1.6, 'diep'), box('head', -0.62, 0.62, 0.5, 1.45, 1.7, 2.7, 'indigoPale'), box('nose', -0.3, 0.3, 0.45, 0.85, 2.7, 3.5, 'indigoPale'),
    box('fin', -0.12, 0.12, 1.7, 2.5, -0.7, 0.3, 'indigo'), box('root', -0.4, 0.4, 0.7, 1.3, -3.2, -2.2, 'indigoPale'), box('tail', -1.2, 1.2, 0.85, 1.05, -4, -3.1, 'indigo'),
    box('handL', -1.5, -0.75, 0.3, 0.5, 0.4, 1.1, 'indigo'), box('handR', 0.75, 1.5, 0.3, 0.5, 0.4, 1.1, 'indigo'),
    ...[-0.64, 0.64].map((x, i) => box(`eye${i}`, x - 0.05, x + 0.05, 1, 1.25, 2, 2.25, 'ink', { mark: true })),
  ], 2.5),
  // A flying fish: small and blue, with two wide wings.
  'ca-chuon': () => still([
    box('fish', -0.24, 0.24, 0, 0.5, -0.8, 0.8, 'indigo'), box('belly', -0.2, 0.2, -0.1, 0.1, -0.6, 0.7, 'diep'), box('wingL', -1.5, -0.24, 0.3, 0.4, -0.25, 0.45, 'diep'), box('wingR', 0.24, 1.5, 0.3, 0.4, -0.25, 0.45, 'diep'),
    box('tail', -0.08, 0.08, -0.1, 0.8, -1.25, -0.8, 'indigo'), box('eye', -0.27, 0.27, 0.25, 0.4, 0.45, 0.6, 'ink', { mark: true }),
  ], 0.6),
  // The road of the sun on the water: gold pieces that come and go. It goes away along z. phase: 0 to 3.
  'duong-nang': (phase = 0) => still(Array.from({ length: 64 }, (_, i) => i).filter((i) => (i * 5 + Number(phase)) % 4 !== 0).map((i) => {
    const z = 5 + i * 0.72;
    const x = (((i * 0.618034) % 1) - 0.5) * (3.4 + i * 0.15);
    const w = 0.5 + ((i * 7) % 5) * 0.16;
    return box(`g${i}`, x - w, x + w, 0.02, 0.1, z - 0.17, z + 0.17, i % 3 ? 'yellowPale' : 'yellow', { noInk: true });
  }), 0.1),
  // White water: where something jumps, and behind the boat.
  'bot-nuoc': (n = 3) => still(Array.from({ length: Number(n) * 2 + 1 }, (_, i) => { const a = i * 2.4; const r = 0.35 + i * 0.22; return box(`f${i}`, Math.cos(a) * r - 0.24, Math.cos(a) * r + 0.24, -0.1, 0.12 + (i % 2) * 0.1, Math.sin(a) * r - 0.2, Math.sin(a) * r + 0.2, 'paper', { noInk: true }); }), 0.3),

  // ---------------------------------------------------------------- The fire of the family
  // A fire of driftwood between stones. phase: 0 or 1, for the flicker.
  'bep-cat': (phase = 0) => {
    const p = Number(phase);
    const stones = [0, 1, 2, 3, 4, 5].map((i) => { const a = (i * Math.PI) / 3; return box(`s${i}`, Math.cos(a) * 1.3 - 0.32, Math.cos(a) * 1.3 + 0.32, 0, 0.5, Math.sin(a) * 1.3 - 0.32, Math.sin(a) * 1.3 + 0.32, i % 2 ? 'ash' : 'ashLight'); });
    return still([...stones, box('logA', -1, 1, 0.1, 0.4, -0.2, 0.1, 'wood'), box('logB', -0.2, 0.15, 0.1, 0.42, -1, 1, 'wood'),
      box('f1', -0.62, 0.55, 0.4, 1.3 + p * 0.3, -0.5, 0.5, 'vermilion'), box('f2', -0.4, 0.45, 0.5, 1.9 - p * 0.3, -0.3, 0.35, 'yellow'), box('f3', -0.16 + p * 0.2, 0.2 + p * 0.2, 1.5, 2.4 + p * 0.25, -0.15, 0.2, 'vermilion')], 2.6);
  },
  // Fish on sticks at the fire, and a large shell with soup.
  'ca-nuong': (n = 3) => still(Array.from({ length: Number(n) }, (_, i) => { const x = (i - (Number(n) - 1) / 2) * 0.62; return [box(`stick${i}`, x - 0.05, x + 0.05, 0, 0.16, -1, 0.9, 'ochre'), box(`fish${i}`, x - 0.22, x + 0.22, 0.12, 0.36, -0.75, 0.45, 'wood'), box(`tail${i}`, x - 0.16, x + 0.16, 0.14, 0.3, 0.45, 0.7, 'ochre')]; }).flat(), 0.4),
  // A half of a coconut as a bowl. full: the soup of shells and fish.
  'bat-dua': (full = 1) => still([box('bowl', -0.62, 0.62, 0, 0.62, -0.62, 0.62, 'wood'), box('lip', -0.7, 0.7, 0.52, 0.68, -0.7, 0.7, 'ochre'), ...(Number(full) ? [box('soup', -0.55, 0.55, 0.66, 0.76, -0.55, 0.55, Number(full) === 2 ? 'indigoPale' : 'yellowPale'), ...(Number(full) === 2 ? [] : [box('a', -0.3, 0.05, 0.76, 0.9, -0.25, 0.05, 'diep'), box('b', 0.1, 0.4, 0.76, 0.86, 0, 0.3, 'vermilionPale')])] : [box('in', -0.5, 0.5, 0.66, 0.7, -0.5, 0.5, 'ink')])], 0.9),
};
