// The looks of the wrap (#219): the keys of the things of src/world/tetthings.js for each state. No DOM.
import { tetKey } from '../../world/tetthings.js';
import { LETTER } from './data.js';

const letters = (layers) => layers.map((l) => LETTER[l]).join('') || '0';

// The open frame. grid: 0 a green floor, 1 the floor with its squares, 4 pale lines on the floor with no square yet, 2 lines only at two sides, 3 no floor yet,
// 10 + h: the marks also for h blocks up. gap: 1 the frame does not close, and rice runs
// out there; 2 it is open at the side of the child (the cake of bà).
export const frameKey = (w, d, layers = [], grid = 0, gap = 0) => tetKey('khung', w, d, letters(layers), grid, gap);
export const cakeKey = (n, ties = 0, crook = 0) => tetKey('goi', n, ties, crook);
export const partKey = (shape, turn = 0) => tetKey('manh', shape, turn);
export const bowlKey = (kind) => tetKey('tet-bowl', kind);
export const spillKey = () => tetKey('gao-do');
export const handfulKey = (kind) => tetKey('nam', kind);

// A tray with what it holds: rows of leaf squares, a count of squares or blocks in rows of ten, or a string with marks.
export function trayKey(task, choice, full = true) {
  if (task.kind === 'rows') return full ? tetKey('khay-hang', choice.r, choice.c) : tetKey('khay-hang', 0, choice.c);
  if (task.kind === 'string') return tetKey('lat-do', choice.count);
  return tetKey('khay-dem', full ? choice.count : 0, task.kind === 'blocks' ? 'gao' : 'la', Math.ceil(choice.count / 10));
}
// The middles (v) of the wide trays or strings under each other, from the line top.
export function wideAt(task, top) {
  let v = top;
  return task.choices.map((c) => {
    const deep = task.kind === 'string' ? 2.6 : Math.ceil(c.count / 10) * (task.kind === 'blocks' ? 0.85 : 1.05) + 0.4;
    v += deep + 1.1;
    return v - 1.1 - deep / 2;
  });
}
// What lies in the frame after k of the steps of the fill. Return the look of the content, or null.
export function fillKey(task, choice, k) {
  if (task.kind === 'rows') return tetKey('lot', task.n, Math.min(k, choice.r) * choice.c, choice.c);
  if (task.kind === 'cover') return tetKey('lot', task.n, Math.min(choice.count, k * task.n), task.n);
  return tetKey('khoi', task.n, task.h, Math.min(choice.count, k * task.n * task.n));
}
export function fillSteps(task, choice) {
  if (task.kind === 'rows') return choice.r;
  if (task.kind === 'cover') return Math.ceil(choice.count / task.n);
  return Math.ceil(choice.count / (task.n * task.n));
}
// The string around the cake: len marks of it are there; the rest is the part that is missing.
export const roundKey = (task, choice) => tetKey('vong', task.n, choice.count, task.knot);
