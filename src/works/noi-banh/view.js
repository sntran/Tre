// The looks of the night by the pot (#220): the keys of the things (src/world/tetthings.js) and where they stand on
// the mat. No WebGL, no state.
import { tetKey, torchStep } from '../../world/tetthings.js';
import { PLACES } from './data.js';

export const potKey = (cakes, water, fire) => tetKey('noi', cakes, water, fire);
export const torchKey = (n, pos) => tetKey('duoc', n, Math.round(pos * 4) / 4);
// own: the cake that the child wrapped ({ n, crook }), or none.
export const cakeKey = (own) => tetKey('goi', own?.n ?? 4, 4, own?.crook ?? 0);
export const openKey = (own) => tetKey('banh-mo', own?.n ?? 4);
// A bite of the cake, as big as this (hundredths).
export const biteKey = (scale) => tetKey('phan', scale, -18, -18, 18, -18, 18, 18, -18, 18);
export const pictureKey = (i) => tetKey('canh', i);
export const steamKey = (size) => tetKey('hoi', size);
export const MARK = 'tet:dau';
export const FRAME = 'tet:dau-tranh';
export const BED = 'tet:chieu';
export const WOOD = 'tet:cui';
export const SHELL = 'tet:gao';

// The place of a notch on the torch, and of the lamp in front of a picture (k can be between two).
export const notchAt = (k, n) => [PLACES.torch[0] + (k - n / 2) * torchStep(n), PLACES.torch[1]];
export const lampAt = (k) => [PLACES.cards[0][0] + k * (PLACES.cards[1][0] - PLACES.cards[0][0]), PLACES.cards[0][1] + 2.2];
