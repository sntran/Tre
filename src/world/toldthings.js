// The things of the last steps of the third story (issue 249): the pictures of what the child has seen, the two pages of the
// notebook, and the fruit for bà. More of the things of src/world/tetthings.js. Pure data, no WebGL. Units: half blocks.
import { still, box, move, sized } from './thingparts.js';
import { signParts } from './melonthings.js';

const flat = (n, x0, x1, z0, z1, c, y = 0.18) => box(n, x0, x1, y, y + 0.07, z0, z1, c, { noInk: true });
const sea = () => [flat('sea', -1.3, 1.3, -1.25, 1.25, 'indigoPale', 0.16), ...[[-0.9, -0.8], [0.3, -1], [-0.2, 0.9], [0.8, 0.6]].map(([x, z], i) => flat(`wave${i}`, x - 0.28, x + 0.28, z - 0.05, z + 0.05, 'paper', 0.24))];
// The pictures in their order in the story; the last one never happened.
const TOLD = {
  tube: () => [...sea(), box('tube', -0.95, 0.85, 0.22, 0.72, -0.28, 0.28, 'greenPale'), box('end', 0.85, 0.95, 0.28, 0.66, -0.2, 0.2, 'paper', { noInk: true }), ...[0, 1, 2, 3, 4].map((i) => box(`day${i}`, -0.7 + i * 0.3, -0.62 + i * 0.3, 0.7, 0.75, -0.24, 0.3, 'ink', { noInk: true }))],
  seeds: () => [flat('soil', -1.15, 1.15, -0.6, 0.95, 'wood'), ...[-0.75, 0, 0.75].flatMap((x, i) => [box(`stem${i}`, x - 0.05, x + 0.05, 0.24, 0.62, 0.05, 0.15, 'riceGreen', { noInk: true }), box(`a${i}`, x - 0.3, x - 0.02, 0.55, 0.68, -0.05, 0.25, 'greenPale'), box(`b${i}`, x + 0.02, x + 0.3, 0.55, 0.68, -0.05, 0.25, 'greenPale')])],
  field: () => [flat('soil', -1.25, 1.25, -1.1, 1.15, 'ochre'), ...[[-0.62, -0.5], [0.62, -0.5], [-0.62, 0.55], [0.62, 0.55]].flatMap(([x, z], i) => [box(`m${i}`, x - 0.42, x + 0.42, 0.24, 0.84, z - 0.36, z + 0.36, 'green'), box(`k${i}`, x - 0.14, x + 0.04, 0.3, 0.86, z - 0.38, z + 0.38, 'greenDeep', { noInk: true }), box(`s${i}`, x - 0.06, x + 0.06, 0.84, 0.96, z - 0.06, z + 0.06, 'ochre', { noInk: true })])],
  sign: (hex) => [...sea(), box('melon', -0.95, 0.95, 0.22, 1.1, -0.45, 0.45, 'green'), ...(hex ? signParts(hex, -0.85, 0.28, 0.46, 1.7, 0.74) : [])],
  gift: () => [...sea(), box('box', -0.6, 0.6, 0.2, 0.9, -0.4, 0.4, 'vermilion'), box('lid', -0.68, 0.68, 0.9, 1.06, -0.48, 0.48, 'vermilionPale'), box('tie', -0.09, 0.09, 0.2, 1.1, -0.5, 0.5, 'yellow', { noInk: true }), ...[-0.95, 0.95].map((x, i) => flat(`splash${i}`, x - 0.12, x + 0.12, -0.3, 0.3, 'paper', 0.26))],
};
export const TOLD_KINDS = Object.freeze(Object.keys(TOLD));
const crown = () => [box('band', -0.55, 0.55, 0.2, 0.62, 0.1, 0.4, 'yellow'), ...[-0.4, 0, 0.4].map((x, i) => box(`f${i}`, x - 0.1, x + 0.1, 0.6, 1.25, 0.15, 0.35, i === 1 ? 'vermilion' : 'paper'))];
const melon = () => [box('melon', -0.6, 0.6, 0.2, 1, -0.3, 0.5, 'green'), box('k', -0.16, 0.1, 0.24, 1.02, -0.33, 0.53, 'greenDeep', { noInk: true }), box('s', -0.07, 0.07, 1, 1.16, 0, 0.14, 'ochre', { noInk: true })];

export const TOLD_THINGS = {
  // A picture of what happened: kind is a place in TOLD_KINDS, big the size in hundredths, hex the sign of the child.
  'tranh-ke': (kind = 0, big = 100, hex = '') => still(sized([box('edge', -1.6, 1.6, 0, 0.1, -1.5, 1.5, 'ochre'), box('paper', -1.47, 1.47, 0.1, 0.16, -1.37, 1.37, 'paper', { noInk: true }), ...TOLD[TOLD_KINDS[Number(kind)]](hex)], Number(big) / 100), 2),
  // The mat with so many free places, each `wide` tenths wide.
  'chieu-ke': (n = 3, wide = 47) => { const [k, w] = [Number(n), Number(wide) / 10]; const W = (k * w) / 2; return still([box('edge', -W - 0.35, W + 0.35, -0.12, -0.02, -2.9, 2.9, 'vermilion'), box('mat', -W - 0.05, W + 0.05, -0.1, 0, -2.6, 2.6, 'yellowPale'), ...Array.from({ length: k }, (_, i) => box(`p${i}`, -W + i * w + 0.2, -W + (i + 1) * w - 0.2, -0.02, 0.02, -2.25, 2.25, 'paper', { noInk: true }))], 0.1); },
  // A page of the notebook. who: 0 of the court, 1 of An Tiêm. open: 0 with its back up.
  'trang-so': (who = 0, open = 1) => still([box('edge', -2.1, 2.1, 0, 0.12, -2.4, 2.4, 'indigo'), ...(Number(open) ? [box('paper', -1.95, 1.95, 0.12, 0.2, -2.25, 2.25, 'paper', { noInk: true }), ...[1, 1.4, 1.8].map((z, i) => box(`l${i}`, -1.3, 1.3 - i * 0.4, 0.2, 0.24, z - 0.06, z + 0.06, 'ash', { noInk: true })), ...move(sized(Number(who) ? melon() : crown(), 1.3), 0, 0, -0.9)] : [box('tie', -0.2, 0.2, 0.12, 0.2, -2.3, 2.3, 'vermilion', { noInk: true })])], 1.8),
  'giot-nuoc': () => still([box('a', -0.1, 0.1, 0, 0.3, -0.1, 0.1, 'indigoPale')], 0.3),
  'goi-hat': () => still([box('leaf', -0.6, 0.6, 0, 0.35, -0.45, 0.45, 'green'), box('tie', -0.08, 0.08, 0, 0.4, -0.47, 0.47, 'straw', { noInk: true }), ...[-0.25, 0, 0.25].map((x, i) => box(`s${i}`, x - 0.08, x + 0.08, 0.35, 0.44, -0.1, 0.1, 'ink', { noInk: true }))], 0.5),
  // The bed of bà by days: 0 three holes, 1 to 4 the plant grows, 5 a small fruit, 6 a ripe one.
  'luong-ba': (day = 0) => {
    const d = Number(day);
    const leaf = (n, x, z, r) => box(n, x - r, x + r, 0.5, 0.64, z - r, z + r, n.charCodeAt(1) % 2 ? 'green' : 'greenPale');
    const k = Math.min(d, 4);
    const ripe = d > 5 ? 1 : 0.5;
    return still([box('soil', -2.4, 2.4, 0, 0.4, -1.5, 1.5, 'wood'), ...(d ? [] : [-1.4, 0, 1.4].map((x, i) => box(`h${i}`, x - 0.2, x + 0.2, 0.38, 0.43, -0.2, 0.2, 'ink', { noInk: true }))),
      ...Array.from({ length: k ? k * 2 + 1 : 0 }, (_, i) => leaf(`l${i}`, -1.9 + i * 0.44, Math.sin(i * 2.1) * 0.8, 0.2 + k * 0.035)), ...(d > 1 ? [box('vine', -1.9, -1.9 + k * 0.9, 0.42, 0.5, -0.06, 0.06, 'riceGreen', { noInk: true })] : []),
      ...(d === 4 ? [box('flower', 0.9, 1.25, 0.64, 0.8, -0.18, 0.18, 'yellow')] : []),
      ...(d > 4 ? [box('fruit', 1.1 - ripe, 1.1 + ripe, 0.4, 0.4 + ripe * 1.5, 0.2 - ripe * 0.75, 0.2 + ripe * 0.75, 'green'), ...[-0.5, 0.05, 0.6].map((x, i) => box(`m${i}`, 1.1 + (x - 0.1) * ripe, 1.1 + (x + 0.1) * ripe, 0.42, 0.42 + ripe * 1.5, 0.18 - ripe * 0.75, 0.22 + ripe * 0.75, 'greenDeep', { noInk: true }))] : [])], 2);
  },
  // The boat with the sign of the child on its sail, from the side (the page of the end).
  'thuyen-dau': (hex = '') => still([box('hull', -4.2, 4.2, 0.1, 1.3, -1.2, 1.2, 'wood'), box('bow', 4.2, 5, 0.5, 1.6, -0.8, 0.8, 'wood'), box('stern', -5, -4.2, 0.5, 1.8, -0.9, 0.9, 'wood'), box('line', -4.22, 4.22, 0.8, 1, -1.22, 1.22, 'yellow', { noInk: true }), box('mast', -0.14, 0.14, 1.3, 8.8, -0.14, 0.14, 'wood'), ...[0, 1, 2, 3].map((i) => box(`sail${i}`, -3.8, 3.8, 2.4 + i * 1.5, 3.9 + i * 1.5, 0.14, 0.3, i % 2 ? 'vermilion' : 'paper')), box('field', -3.3, 3.3, 3.7, 7.2, 0.3, 0.36, 'green'), ...(hex ? signParts(hex, -3, 4.1, 0.37, 6, 2.63) : [])], 9),
  // Two fruits for the days of Tết, each with a ring of red paper.
  'dua-tet': () => still([-1.05, 1.05].flatMap((x, i) => [box(`m${i}`, x - 0.85, x + 0.85, 0.1, 1.5, -0.7, 0.7, 'green'), ...[-0.45, 0, 0.45].map((d, j) => box(`k${i}${j}`, x + d - 0.09, x + d + 0.09, 0.12, 1.52, -0.72, 0.72, 'greenDeep', { noInk: true })), box(`r${i}`, x - 0.3, x + 0.3, 0.55, 1.1, 0.72, 0.76, 'vermilion', { noInk: true }), box(`s${i}`, x - 0.08, x + 0.08, 1.5, 1.7, -0.08, 0.08, 'ochre'), box(`b${i}`, x - 0.95, x + 0.95, 0, 0.16, -0.8, 0.8, 'straw')]), 1.8),
};
