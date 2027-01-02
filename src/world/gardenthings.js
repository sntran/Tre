// The garden of Mai An Tiêm (issues 245 to 247, docs/MAIANTIEM.md): the birds, the red fruit, the beds, and the plants. They
// are more of the things of src/world/tetthings.js. Pure data, no WebGL. Units: half blocks.
import { still, box } from './thingparts.js';

// ---------------------------------------------------------------- The beds of the test (#245)
export const BED = Object.freeze({ x: 3.8, z: 5.4, high: 0.5 });
// Where the seeds of a bed lie: n places in cols columns, from the middle of the bed: [x, z].
export function holesOf(n, cols) {
  const rows = Math.ceil(n / cols);
  const [dx, dz] = [1.75, rows > 4 ? 1.02 : rows > 2 ? 1.25 : 2.4];
  return Array.from({ length: n }, (_, i) => [((i % cols) - (cols - 1) / 2) * dx, (Math.floor(i / cols) - (rows - 1) / 2) * dz]);
}

export const GARDEN_THINGS = {
  // A white bird on the sand. mode: 0 it stands, 1 it eats, 2 and 3 it flies with its wings up and down.
  'chim-trang': (mode = 0) => {
    const m = Number(mode);
    const y = m > 1 ? 0 : 0.75;
    const low = m === 1;
    const head = low ? [0.9, -0.15] : [0.75, 0.95];
    const wing = (d) => (m < 2 ? [box(`w${d}`, d * 0.42 - 0.08, d * 0.42 + 0.08, y + 0.15, y + 0.6, -0.75, 0.4, 'paperDeep')]
      : [box(`w${d}`, Math.min(d * 0.35, d * 1.3), Math.max(d * 0.35, d * 1.3), y + (m === 2 ? 0.5 : 0.3), y + (m === 2 ? 0.66 : 0.46), -0.4, 0.45, 'paper'), box(`t${d}`, Math.min(d * 1.3, d * 2.1), Math.max(d * 1.3, d * 2.1), y + (m === 2 ? 0.9 : 0), y + (m === 2 ? 1.04 : 0.14), -0.35, 0.35, 'paperDeep')]);
    return still([
      box('trunk', -0.36, 0.36, y, y + 0.65, -0.75, 0.6, 'paper'), box('tail', -0.24, 0.24, y + 0.2, y + 0.42, -1.25, -0.75, 'ink'),
      box('neck', -0.16, 0.16, y + (low ? 0 : 0.4), y + (low ? 0.45 : 1.05), 0.5, 0.85, 'paper'), box('head', -0.24, 0.24, y + head[1] - 0.05, y + head[1] + 0.4, head[0] - 0.1, head[0] + 0.45, 'paper'),
      box('bill', -0.09, 0.09, y + head[1] + 0.02, y + head[1] + 0.18, head[0] + 0.45, head[0] + 0.95, 'yellow'),
      ...[-0.25, 0.25].map((x, i) => box(`eye${i}`, x - 0.03, x + 0.03, y + head[1] + 0.18, y + head[1] + 0.32, head[0] + 0.12, head[0] + 0.26, 'ink', { mark: true })),
      ...(m < 2 ? [-0.18, 0.18].map((x, i) => box(`leg${i}`, x - 0.06, x + 0.06, 0, y, -0.1, 0.02, 'ochre')) : [box('legs', -0.16, 0.16, y + 0.05, y + 0.15, -1.5, -0.75, 'ochre')]), ...wing(-1), ...wing(1),
    ], 1.8);
  },
  // A piece of the red fruit. bitten: a small piece is gone at one corner.
  'mieng-do': (bitten = 0) => {
    const b = Number(bitten);
    const seeds = [[-0.55, -0.5], [0.05, -0.65], [0.6, -0.35], [-0.25, 0], [0.4, 0.15], [-0.6, 0.45], [0.05, 0.6], ...(b ? [] : [[0.65, 0.7]])];
    const cut = (name, r, y0, y1, color, extra) => (b ? [box(`${name}a`, -r, r, y0, y1, -r, 0.35, color, extra), box(`${name}b`, -r, 0.3, y0, y1, 0.35, r, color, extra)] : [box(name, -r, r, y0, y1, -r, r, color, extra)]);
    return still([box('rind', -1.3, 1.3, 0, 0.55, -1.3, 1.3, 'greenDeep'), box('white', -1.22, 1.22, 0.55, 0.68, -1.22, 1.22, 'diep', { noInk: true }), ...cut('red', 1.06, 0.68, 0.98, 'vermilion'), ...seeds.map(([x, z], i) => box(`s${i}`, x - 0.08, x + 0.08, 0.98, 1.04, z - 0.13, z + 0.13, 'ink', { mark: true }))], 1);
  },
  // One black seed on the ground.
  'hat-dua': () => still([box('a', -0.2, 0.2, 0, 0.16, -0.32, 0.32, 'ink'), box('b', -0.06, 0.02, 0.16, 0.18, -0.2, 0.02, 'paper', { noInk: true })], 0.3),
  // So many seeds on a leaf: what goes into the bed with one pull.
  'la-hat': (n = 4) => still([box('leaf', -1, 1, 0, 0.08, -0.75, 0.75, 'greenPale'), box('rib', -1.2, 1.2, 0.08, 0.1, -0.05, 0.05, 'green', { noInk: true }), ...Array.from({ length: Number(n) }, (_, i) => { const cols = Math.min(5, Math.max(2, Math.ceil(Number(n) / 2))); const [x, z] = [((i % cols) - (cols - 1) / 2) * 0.38, Number(n) > cols ? (Math.floor(i / cols) - 0.5) * 0.62 : 0]; return box(`s${i}`, x - 0.11, x + 0.11, 0.1, 0.24, z - 0.19, z + 0.19, 'ink', { noInk: true }); })], 0.3),
  // A bed of earth with holes for n seeds in cols columns. wet: 0 dry, 1 dark and wet, 2 only some drops.
  'luong-uom': (wet = 0, n = 0, cols = 2) => {
    const [X, Z, w] = [BED.x / 2, BED.z / 2, Number(wet)];
    const drops = [[-1.2, -2], [0.9, -1.4], [-0.4, -0.3], [1.2, 0.8], [-1.1, 1.3], [0.2, 2.1]];
    return still([box('earth', -X, X, 0, BED.high, -Z, Z, w === 1 ? 'wood' : 'ochre'), box('low', -X - 0.05, X + 0.05, 0, 0.16, -Z - 0.05, Z + 0.05, 'wood'),
      ...(w === 2 ? drops.map(([x, z], i) => box(`d${i}`, x - 0.34, x + 0.34, BED.high, BED.high + 0.02, z - 0.3, z + 0.3, 'wood', { noInk: true })) : []),
      ...holesOf(Number(n), Number(cols)).map(([x, z], i) => box(`h${i}`, x - 0.3, x + 0.3, BED.high, BED.high + 0.03, z - 0.3, z + 0.3, w === 1 ? 'ink' : 'wood', { noInk: true }))], BED.high);
  },
  // A small plant. stage: 1 the stem breaks the earth, 2 two thick leaves, 3 the first true leaf too. kind: 0 green, 1 from
  // the shade (long, thin, pale), 2 the same one some days later in the sun.
  mam: (stage = 2, kind = 0) => {
    const [s, k] = [Number(stage), Number(kind)];
    const pale = k === 1;
    const [stem, leaf] = pale ? ['diep', 'yellowPale'] : ['riceGreen', 'greenPale'];
    const high = (k ? 2.1 : 1) * (s === 1 ? 0.45 : 1);
    const t = k ? 0.07 : 0.11;
    if (s === 1) return still([box('stem', -t, t, 0, high, -t, t, stem), box('bow', -t, t + 0.25, high - 0.16, high, -t, t, stem)], high);
    const l = pale ? 0.34 : 0.52;
    return still([box('stem', -t, t, 0, high, -t, t, stem), box('left', -l, -0.03, high - 0.04, high + 0.12, -0.2, 0.2, leaf), box('right', 0.03, l, high - 0.04, high + 0.12, -0.2, 0.2, leaf),
      ...(s > 2 ? [box('true', -0.17, 0.17, high + 0.12, high + 0.24, -0.5, 0.05, pale ? leaf : 'green')] : [])], high + 0.2);
  },
  // A bed with some green plants: what the test left.
  'luong-mam': () => still([...GARDEN_THINGS['luong-uom'](1).parts, ...holesOf(6, 2).flatMap(([x, z], i) => GARDEN_THINGS.mam(3).parts.map((p) => ({ ...p, name: `${p.name}${i}`, at: [p.at[0] + x, p.at[1] + BED.high, p.at[2] + z] })))], 1.8),
  // A roof of leaves. 0: it lies on the sand; 1: it stands on two poles over a bed.
  'mai-la': (up = 0) => {
    const h = Number(up) ? 4.2 : 0.2;
    const [X, Z] = [1.7, 2.9];
    return still([...(Number(up) ? [-1, 1].map((d, i) => box(`pole${i}`, -X - 0.15, -X + 0.15, 0, h, d * (Z - 0.35) - 0.15, d * (Z - 0.35) + 0.15, 'ochre')) : []),
      box('roof', -X - 0.3, X, h, h + 0.3, -Z, Z, 'wood'), ...[-2, -1, 0, 1, 2].map((i) => box(`leaf${i + 2}`, -X - 0.3, X, h + 0.3, h + 0.36, i * 1.15 - 0.45, i * 1.15 + 0.45, 'ochre', { noInk: true })), box('bar', -0.9, -0.7, h + 0.36, h + 0.5, -Z, Z, 'wood')], h + 0.5);
  },
  // The pages of the notebook: a wet bed beside a dry one, a pale plant under a roof, and a green plant in the sun.
  'trang-hat': (page = 0) => {
    const one = (x, parts, n) => parts.map((p) => ({ ...p, name: `${n}${p.name}`, at: [p.at[0] + x, p.at[1] + 0.5, p.at[2]] }));
    const plot = (n, x, color) => box(`plot${n}`, x - 1.1, x + 1.1, 0, 0.5, -1.1, 1.1, color);
    const k = Number(page);
    if (k === 0) return still([plot('a', -1.3, 'wood'), plot('b', 1.3, 'ochre'), ...one(-1.3, GARDEN_THINGS.mam(3).parts, 'm'), ...one(1.3, GARDEN_THINGS['hat-dua']().parts, 's')], 2);
    if (k === 1) return still([plot('a', 0, 'wood'), ...one(0, GARDEN_THINGS.mam(3, 1).parts, 'm'), box('pole', -1.5, -1.25, 0, 3.6, -0.15, 0.15, 'ochre'), box('roof', -1.6, 1.1, 3.6, 3.9, -1.2, 1.2, 'wood')], 4);
    return still([plot('a', 0, 'wood'), ...one(0, GARDEN_THINGS.mam(3, 2).parts, 'm'), ...GARDEN_THINGS['mat-troi']().parts.map((p) => ({ ...p, name: `sun${p.name}`, size: p.size.map((v) => v * 0.5), at: [p.at[0] * 0.5 + 1.5, p.at[1] * 0.5 + 2.6, p.at[2] * 0.5 - 0.6] }))], 4);
  },
  // The sun that goes over the beds: it looks at the child.
  'mat-troi': () => still([box('a', -0.9, 0.9, 0.35, 1.45, -0.12, 0.12, 'yellow'), box('b', -0.55, 0.55, 0, 1.8, -0.12, 0.12, 'yellow'), ...[0, 1, 2, 3, 4, 5, 6, 7].map((i) => { const [x, y] = [Math.cos((i * Math.PI) / 4) * 1.4, 0.9 + Math.sin((i * Math.PI) / 4) * 1.4]; return box(`r${i}`, x - 0.16, x + 0.16, y - 0.16, y + 0.16, -0.08, 0.08, 'vermilion', { noInk: true }); })], 2.4),
  // A string over a bed: it parts the seeds.
  'day-ngan': () => still([box('s', -BED.x / 2 - 0.3, BED.x / 2 + 0.3, 0, 0.1, -0.06, 0.06, 'vermilion', { noInk: true }), ...[-1, 1].map((d, i) => box(`p${i}`, d * (BED.x / 2 + 0.3) - 0.08, d * (BED.x / 2 + 0.3) + 0.08, -0.5, 0.35, -0.08, 0.08, 'wood'))], 0.3),
};
