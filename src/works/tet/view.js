// The looks of Tết in the yard (#223): the cakes in a row, and the small ribbons. No WebGL, no state.
import { tetKey } from '../../world/tetthings.js';

export const potKey = (cakes) => tetKey('noi', cakes, 4, 0);
// own: a cake that the child wrapped ({ n, crook }), or none.
export const cakeKey = (own) => tetKey('goi', own?.n ?? 4, 4, own?.crook ?? 0);
export const rackKey = (cakes) => tetKey('day', cakes);
export const LONG = 'tet:banh-tet';
export const BROOM = 'tet:choi';
export const COURT_LOOK = 'tet:o-lo-co';

// The ducks and Nghé wear a small ribbon at Tết: the look with the ribbon, or the look without it.
const RIBBON = /^(nghe|duck|duck-brown|duckling)$/;
const WITH = '-tet';
export function ribbon(look, on) {
  if (typeof look !== 'string') return look;
  if (on) return RIBBON.test(look) ? look + WITH : look;
  return look.endsWith(WITH) && RIBBON.test(look.slice(0, -WITH.length)) ? look.slice(0, -WITH.length) : look;
}
