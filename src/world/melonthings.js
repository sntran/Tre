// The fruit of Mai An Tiêm (issue 247, docs/MAIANTIEM.md, steps 10 to 13): the green fruit, its red inside, the sign of the
// child on its skin, and the things of the storm. More of the things of src/world/tetthings.js. Pure data, no WebGL.
// Units: half blocks.
import { still, box, sized } from './thingparts.js';
import { SIGN, runsOf } from '../core/sign.js';

const SEEDS = [[-0.62, -0.55], [0.02, -0.72], [0.6, -0.42], [-0.3, -0.08], [0.34, 0.06], [-0.68, 0.36], [0.02, 0.5], [0.62, 0.6], [-0.3, 0.78]];
// The green skin with its dark lines: W, D from the middle to a side, H high.
function skin(W, H, D) {
  const n = Math.max(3, Math.round(W * 2.4));
  const at = (i, L) => -L + ((i + 0.5) * 2 * L) / n;
  return [box('skin', -W, W, 0.08, H - 0.16, -D, D, 'green'), box('low', -W + 0.14, W - 0.14, 0, 0.1, -D + 0.14, D - 0.14, 'greenDeep'), box('top', -W + 0.2, W - 0.2, H - 0.16, H, -D + 0.2, D - 0.2, 'green'),
    ...Array.from({ length: n }, (_, i) => box(`z${i}`, at(i, W) - W * 0.08, at(i, W) + W * 0.08, 0.14, H - 0.24, D - 0.02, D + 0.03, 'greenDeep', { noInk: true })),
    ...Array.from({ length: n }, (_, i) => box(`x${i}`, W - 0.02, W + 0.03, 0.14, H - 0.24, at(i, D) - D * 0.08, at(i, D) + D * 0.08, 'greenDeep', { noInk: true }))];
}
// The face of the large fruit for the sign: wide, high, and where it starts over the ground.
export const SIGN_FACE = Object.freeze([8.96, 3.92]);
export const SIGN_BASE = 0.45;
// Half of a fruit, open to the sky. ripe: red with black seeds, or pale with pale ones.
function open(W, H, D, ripe) {
  return [...skin(W, H, D).filter((p) => p.name !== 'top'), box('white', -W, W, H - 0.18, H - 0.06, -D, D, 'paper'), box('flesh', -W + 0.3, W - 0.3, H - 0.1, H, -D + 0.3, D - 0.3, ripe ? 'vermilion' : 'diep'),
    ...SEEDS.map(([x, z], i) => box(`seed${i}`, x * (W - 0.3) - 0.11, x * (W - 0.3) + 0.11, H, H + 0.04, z * (D - 0.3) - 0.17, z * (D - 0.3) + 0.17, ripe ? 'ink' : 'paperDeep', { mark: true }))];
}
// A long fruit that lies across the picture, round at its ends: a flat face to the front for the sign, with dark lines.
function lying(W, H, D) {
  const parts = [];
  // Each row: how far it goes to the sides and to the front.
  for (const [i, [y0, y1, w, d]] of [[0, 0.1, 0.8, 0.8], [0.1, 0.9, 1, 1], [0.9, 1, 0.84, 0.72]].entries()) parts.push(box(`r${i}`, -W * w, W * w, y0 * H, y1 * H, -D * d, D * d, i ? 'green' : 'greenDeep'));
  for (const s of [-1, 1]) parts.push(box(`end${s}`, s < 0 ? -W * 1.12 : W, s < 0 ? -W : W * 1.12, 0.24 * H, 0.76 * H, -D * 0.6, D * 0.6, 'green'));
  const n = 9;
  for (let i = 0; i < n; i++) { const x = -W + ((i + 0.5) * 2 * W) / n; parts.push(box(`line${i}`, x - W * 0.035, x + W * 0.035, 0.13 * H, 0.87 * H, D - 0.02, D + 0.02, 'greenDeep', { noInk: true })); }
  return [...parts, box('stem', W * 1.1, W * 1.2, 0.46 * H, 0.56 * H, -0.1, 0.1, 'ochre', { noInk: true })];
}
// The sign on a face that looks to +z: w wide and h high, its low left corner at x, y; z: the face.
export function signParts(hex, x, y, z, w, h, color = 'paper') {
  const [a, b] = [w / SIGN.w, h / SIGN.h];
  return runsOf(hex).map(([row, from, to], i) => box(`sign${i}`, x + from * a, x + to * a, y + (SIGN.h - 1 - row) * b, y + (SIGN.h - row) * b, z, z + 0.05, color, { noInk: true }));
}

export const MELON_THINGS = {
  // A fruit in the field. belly: 0 it lies, 1 it is turned and its belly is white, 2 the belly is yellow. curl: 1 dry and brown.
  'qua-dua': (belly = 0, curl = 0) => {
    const [b, c] = [Number(belly), Number(curl) ? 'wood' : 'riceGreen'];
    return still([...skin(1.15, 1.75, 1.15), ...(b ? [box('belly', -0.72, 0.72, 1.74, 1.8, -0.72, 0.72, b > 1 ? 'yellow' : 'paper'), box('curlA', -1.5, -1.1, 0.55, 0.7, -0.08, 0.08, c), box('curlB', -1.62, -1.44, 0.55, 1.05, -0.08, 0.08, c), box('curlC', -1.6, -1.2, 0.95, 1.08, -0.08, 0.08, c)]
      : [box('stem', -0.12, 0.12, 1.75, 2.02, -0.12, 0.12, c), box('curlA', -0.12, 0.5, 1.96, 2.1, -0.08, 0.08, c), box('curlB', 0.38, 0.54, 1.96, 2.45, -0.08, 0.08, c), box('curlC', 0.14, 0.5, 2.34, 2.48, -0.08, 0.08, c)])], 2);
  },
  'nua-dua': (ripe = 1, size = 10) => { const s = Number(size) / 10; return still(open(1.15 * s, 0.95 * s, 1.15 * s, Number(ripe)), s); },
  // The first fruit on the mat, and the line of the cut: cut of twenty parts of the way along the picture.
  'dua-to': (cut = 0) => {
    const k = Number(cut) / 20;
    const [W, H, D] = [2.9, 2.9, 2.9];
    return still([...skin(W, H, D), box('stem', -0.16, 0.16, H, H + 0.4, -2.1, -1.7, 'ochre'), ...(k > 0 ? [box('cut', -W - 0.02, -W + 2 * W * k, H - 0.1, H + 0.03, -0.06, 0.06, 'paper', { noInk: true }), box('red', -W - 0.03, -W + 2 * W * k - 0.1, H - 0.1, H + 0.05, -0.025, 0.025, 'vermilion', { noInk: true })] : [])], H);
  },
  // The large half: what one sees at the great moment.
  'dua-do': () => still(open(2.9, 1.7, 2.9, 1), 1.75),
  // A piece for one person. bit: 1 one bite is gone, 2 only the rind is left. big: the size in hundredths.
  'mieng-dua': (bit = 0, big = 100) => {
    const b = Number(bit);
    return still(sized([box('rind', -0.62, 0.62, 0, 0.2, -0.36, 0.36, 'greenDeep'), box('white', -0.58, 0.58, 0.2, 0.3, -0.33, 0.33, 'paper', { noInk: true }), ...(b < 2 ? [box('red', b ? -0.1 : -0.54, 0.54, 0.3, b ? 0.72 : 0.9, -0.3, 0.3, 'vermilion'), ...[[0.1, 0.5], [0.34, 0.6], ...(b ? [] : [[-0.3, 0.5], [-0.1, 0.72]])].map(([x, y], i) => box(`s${i}`, x - 0.05, x + 0.05, y, y + 0.14, 0.3, 0.33, 'ink', { mark: true }))] : [])], big / 100), 0.9);
  },
  'giot-do': () => still([box('a', -0.1, 0.1, 0, 0.2, -0.1, 0.1, 'vermilion'), box('b', -0.05, 0.05, 0.2, 0.3, -0.05, 0.05, 'vermilionPale', { noInk: true })], 0.3),
  'con-dao': () => still([box('grip', -0.1, 0.1, 0.9, 1.9, -0.13, 0.13, 'wood'), box('ring', -0.12, 0.12, 0.8, 0.92, -0.15, 0.15, 'bronze'), box('blade', -0.05, 0.05, -0.5, 0.8, -0.24, 0.24, 'ashLight')], 1.9),
  // The fruit for the sign: its face looks at the child (turn: along the picture). The face is SIGN_FACE wide and high.
  'dua-khac': (hex = '') => still([...lying(5.1, 4.9, 2), ...(hex ? signParts(hex, -SIGN_FACE[0] / 2, SIGN_BASE, 2.05, ...SIGN_FACE) : [])], 5),
  // One row of the sign while the finger draws: only this row is made again.
  'hang-dau': (hex = '0') => { const a = SIGN_FACE[0] / SIGN.w; const b = SIGN_FACE[1] / SIGN.h; return still(runsOf(hex).map(([, from, to], i) => box(`r${i}`, -SIGN_FACE[0] / 2 + from * a, -SIGN_FACE[0] / 2 + to * a, 0, b, 0, 0.06, 'paper', { noInk: true })), b); },
  // The same fruit as a small thing: on the sand, in a hand, in the notebook. wet: it was in the sea.
  'dua-dau': (hex = '', wet = 0) => still([...lying(1.6, 1.9, 0.9), ...(hex ? signParts(hex, -1.35, 0.3, 0.91, 2.7, 1.18) : []), ...(Number(wet) ? [[-1.1, 1.2], [0.9, 0.8]].map(([x, z], i) => box(`w${i}`, x - 0.2, x + 0.2, 0, 0.06, z - 0.16, z + 0.16, 'indigoPale', { noInk: true })) : [])], 2),
  // ---------------------------------------------------------------- The storm
  // A basket upside down: it holds a plant to the ground.
  'gio-up': () => still([box('low', -1.6, 1.6, 0, 1.2, -1.6, 1.6, 'ochre'), box('mid', -1.4, 1.4, 1.2, 2.1, -1.4, 1.4, 'straw'), box('top', -0.9, 0.9, 2.1, 2.45, -0.9, 0.9, 'ochre'), box('band', -1.64, 1.64, 0.4, 0.58, -1.64, 1.64, 'wood', { noInk: true }), box('band2', -1.44, 1.44, 1.5, 1.66, -1.44, 1.44, 'wood', { noInk: true })], 2.45),
  // A leaf on the wind.
  'la-bay': (k = 0) => still([box('leaf', -0.3, 0.3, Number(k) ? 0.1 : 0, Number(k) ? 0.2 : 0.1, -0.18, 0.18, 'greenPale')], 0.2),
  // The rope of the boat, along z up the picture: n tenths of a half block.
  'day-keo': (n = 60) => still([box('rope', -0.09, 0.09, 0, 0.16, -Number(n) / 10, 0, 'straw'), box('end', -0.2, 0.2, -0.04, 0.26, -Number(n) / 10 - 0.2, -Number(n) / 10 + 0.1, 'ochre')], 0.3),
  // A boat of wood, its bow up the picture. sail: a sail of woven strips, as in the boats of the coast.
  thuyen: (sail = 0) => still([box('hull', -1.5, 1.5, 0.1, 1.3, -2.6, 2.6, 'wood'), box('in', -1.15, 1.15, 1.1, 1.34, -2.2, 2.2, 'ochre'), box('bow', -1.15, 1.15, 0.3, 1.55, -3.3, -2.6, 'wood'), box('tip', -0.6, 0.6, 0.6, 1.75, -3.8, -3.3, 'wood'), box('bench', -1.2, 1.2, 1.34, 1.5, -0.3, 0.3, 'wood'), box('line', -1.54, 1.54, 0.85, 1, -2.64, 2.64, 'vermilion', { noInk: true }),
    ...(Number(sail) ? [box('mast', -0.12, 0.12, 1.3, 8.4, -0.12, 0.12, 'wood'), ...[0, 1, 2, 3].map((i) => box(`sail${i}`, -2.1 + i * 0.12, 2.1 - i * 0.28, 2.7 + i * 1.3, 4 + i * 1.3, 0.14, 0.24, i % 2 ? 'vermilion' : 'straw'))] : [])], Number(sail) ? 8.4 : 1.8),
  // The door of the cave: a screen of bamboo in a frame of rock. gap: so many tenths of a half block it stands open.
  'cua-hang': (gap = 0) => {
    const g = Number(gap) / 10;
    return still([box('left', -5.4, -3.4, 0, 6.4, -1.3, 0.6, 'ash'), box('right', 3.4, 5.4, 0, 6, -1.3, 0.6, 'ash'), box('over', -5, 5, 6, 7.6, -1.4, 0.4, 'ash'), box('moss', -2.6, 1.8, 7.6, 7.9, -1.1, 0.1, 'greenPale'), box('dark', -3.4, 3.4, 0, 6, -1.3, -1.1, 'ink'),
      ...Array.from({ length: 9 }, (_, i) => box(`c${i}`, -3.3 + i * 0.72 + g, -2.7 + i * 0.72 + g, 0.1, 5.7, -0.1, 0.25, i % 2 ? 'straw' : 'ochre')), ...[1.2, 3, 4.8].map((y, i) => box(`b${i}`, -3.4 + g, 3.3 + g, y, y + 0.22, 0.25, 0.4, 'wood', { noInk: true }))], 7.9);
  },
  // The fruit that comes back, large: the sign looks at the child.
  'dua-ve': (hex = '') => still([...lying(3.1, 3.3, 1.9), ...(hex ? signParts(hex, -2.66, 0.4, 1.91, 5.32, 2.33) : []), ...[[-2, 2.6], [1.7, 2.4], [0.2, 2.8]].map(([x, z], i) => box(`w${i}`, x - 0.35, x + 0.35, 0, 0.06, z - 0.22, z + 0.22, 'indigoPale', { noInk: true }))], 3.8),
  // ---------------------------------------------------------------- The morning after
  // One row of the field: n tenths of a half block long, and a small fruit of a size (in tenths).
  'luong-dai': (n = 100) => still([box('bed', -Number(n) / 20, Number(n) / 20, 0, 0.14, -0.62, 0.62, 'wood'), box('leaf', -Number(n) / 20 + 0.2, Number(n) / 20 - 0.2, 0.14, 0.2, -0.3, 0.3, 'green', { noInk: true })], 0.2),
  'dua-nho': (size = 6) => { const s = Number(size) / 10; return still([box('skin', -s, s, 0.06, 1.5 * s, -s, s, 'green'), box('a', -s * 0.5, -s * 0.2, 0.1, 1.5 * s - 0.05, s - 0.02, s + 0.03, 'greenDeep', { noInk: true }), box('b', s * 0.2, s * 0.5, 0.1, 1.5 * s - 0.05, s - 0.02, s + 0.03, 'greenDeep', { noInk: true }), box('c', s - 0.02, s + 0.03, 0.1, 1.5 * s - 0.05, -s * 0.15, s * 0.15, 'greenDeep', { noInk: true }), box('stem', -0.08, 0.08, 1.5 * s, 1.5 * s + 0.2, -0.08, 0.08, 'ochre')], 1.5 * s + 0.2); },
  // A shell with water, and n of them on a tray: rows of five, or of ten.
  'vo-nuoc': (full = 1) => still([box('shell', -0.34, 0.34, 0, 0.3, -0.34, 0.34, 'paper'), ...(Number(full) ? [box('water', -0.24, 0.24, 0.3, 0.34, -0.24, 0.24, 'indigoPale')] : [])], 0.34),
  'khay-nuoc': (n = 1, unit = 0) => {
    const k = Number(n);
    const wide = Number(unit) || Math.min(5, Math.max(1, k));
    const step = wide > 5 ? 0.5 : 0.62;
    const rows = Math.max(1, Math.ceil(k / wide));
    const [W, D] = [(wide * step) / 2 + 0.16, (rows * step) / 2 + 0.16];
    return still([box('tray', -W, W, 0, 0.12, -D, D, 'ochre'), ...Array.from({ length: k }, (_, i) => { const [x, z] = [((i % wide) - (wide - 1) / 2) * step, (Math.floor(i / wide) - (rows - 1) / 2) * step]; const r = step * 0.38; return [box(`s${i}`, x - r, x + r, 0.12, 0.34, z - r, z + r, 'paper'), box(`w${i}`, x - r * 0.65, x + r * 0.65, 0.34, 0.37, z - r * 0.65, z + r * 0.65, 'indigoPale', { noInk: true })]; }).flat()], 0.4);
  },
  // An empty place in the field: the root is still there. wet: 1 it got its water, 2 a new leaf comes. size: as the fruit.
  'goc-trong': (wet = 0, size = 7) => {
    const [w, s] = [Number(wet), Number(size) / 7];
    const b = (name, x0, x1, y0, y1, z0, z1, color, o) => box(name, x0 * s, x1 * s, y0, y1, z0 * s, z1 * s, color, o);
    return still([b('hole', -0.66, 0.66, 0, 0.1, -0.66, 0.66, w ? 'wood' : 'ochre'), b('in', -0.46, 0.46, 0.1, 0.13, -0.46, 0.46, w ? 'ink' : 'wood', { noInk: true }), b('root', -0.14, 0.14, 0.1, 0.42, -0.14, 0.14, 'riceGreen'),
      ...(w > 1 ? [b('a', -0.6, -0.06, 0.42, 0.56, -0.2, 0.2, 'greenPale'), b('b', 0.06, 0.6, 0.5, 0.64, -0.2, 0.2, 'greenPale')] : [])], 0.6);
  },
};
