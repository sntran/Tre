// The cut of the cake (#221): the places, the people, and the lines. No DOM.
export const PERSON = 'npc:grandma';
export const NGHE = 'friend:nghe';
export { CENTRE } from '../place.js';
// Who comes for a piece, in this order. The child is always one of them.
export const PEOPLE = Object.freeze(['hero', PERSON, 'npc:fisher', 'npc:healer', 'npc:smith', 'npc:woodcutter', 'npc:teacher', 'npc:elder']);

// The seats, each with the place of its bowl (#228): the mat lies with a corner to the child, as the cake does, the
// persons sit around it, and the bowls stand on it, outside of the leaves. Bà sits at the back, so that her words are
// over her head and not over the cake. SEATS: up to four persons; MANY: eight persons; EIGHT: a cake is cut in eight, and the pieces go to the persons who ask.
export const SEATS = Object.freeze([
  { at: [-6.4, 5.6], bowl: [-4.2, 4.1] }, { at: [2.2, -8.4], bowl: [1.9, -6.4] }, { at: [-5.2, -6.4], bowl: [-4.4, -3.9] }, { at: [6.9, -4.6], bowl: [5.2, -3.1] },
]);
export const MANY = Object.freeze([
  { at: [-7.6, 6.6], bowl: [-5, 4.6] }, { at: [1.6, -10], bowl: [1.5, -6.6] }, { at: [-8, -5.4], bowl: [-7.4, -3.2] }, { at: [8, -5.4], bowl: [7.4, -3.2] },
  { at: [7.6, 6.6], bowl: [5, 4.6] }, { at: [-1.6, -10], bowl: [-1.5, -6.6] }, { at: [4.9, -8.6], bowl: [4.5, -6.3] }, { at: [-4.9, -8.6], bowl: [-4.5, -6.3] },
]);
export const EIGHT = Object.freeze([
  { at: [-7, 4.4], bowl: [-5.4, 2.6] }, { at: [2.4, -10.8], bowl: [1.9, -8.2] }, { at: [-5.2, -8.8], bowl: [-4.2, -6.2] }, { at: [6.8, -7], bowl: [5.2, -5.2] },
]);
// The cakes of a round and the mat under them ([its middle, half of its way from corner to corner]). One cake takes
// 60 % of the width of a phone. fair: a straight string comes so much (units) before one beside it, so that a finger that
// ends 20 pixels away still has it; three small cakes need more (#231).
const UNIT = 8.5 / 24;
export const ONE = Object.freeze({ unit: UNIT, fair: 2.7, at: [[0, 0]], mat: [0, 9.6] });
export const TWO = Object.freeze({ unit: 0.21, fair: 6.4, at: [[-3.9, -0.6], [3.9, -0.6]], mat: [0, 12.4] });
export const THREE = Object.freeze({ unit: 0.18, fair: 7.5, at: [[-4.2, -1.2], [4.2, -1.2], [0, 3]], mat: [0, 12.4] });
export const HIGH = Object.freeze({ unit: UNIT, fair: 2.7, at: [[0, -2]], mat: [1.6, 12.6] });
export const LAY = Object.freeze([0, 8.4]); // the leaf of a portion, where the child lays the pieces
export const LEFT = Object.freeze([-8.2, 0.8]); // Nghé, who looks at the piece that is left
export const NGHE_AT = Object.freeze([-8.2, 11.2]); // Nghé waits for the leaf at the front
export const BOWL = 0.42; // how much smaller a piece is in a bowl
// What the camera shows: [the highest head at the back, the front of the mat].
export const VIEW = Object.freeze({ one: [-8.4, 9.6], many: [-10, 11], high: [-10.8, 13.4] });
export const viewOf = ([back, front]) => [[-9.7, 0], [9.7, 0], [0, back, 6.3], [0, front]];
export const FACE = Object.freeze([0, 5]); // where the persons look, so that the child sees the faces

export const LINES = Object.freeze({
  open: 'tet.cat.open',
  ask: { 2: 'tet.cat.ask.2', 3: 'tet.cat.ask.3', 4: 'tet.cat.ask.4', guests: 'tet.cat.ask.guests', other: 'tet.cat.ask.other', eight: 'tet.cat.ask.eight', 24: 'tet.cat.ask.24', 26: 'tet.cat.ask.26', 28: 'tet.cat.ask.28', 23: 'tet.cat.ask.23', 34: 'tet.cat.ask.34', 38: 'tet.cat.ask.38' },
  how: { eat: 'tet.cat.how.eat', eight: 'tet.cat.how.eight' },
  help: { 2: 'tet.cat.help.2', 3: 'tet.cat.help.3', 4: 'tet.cat.help.4', 8: 'tet.cat.help.8', give: 'tet.cat.help.give', lay: 'tet.cat.help.lay' },
  touch: 'tet.cat.touch', follow: { 2: 'tet.cat.follow.two', 3: 'tet.cat.follow' }, bigger: 'tet.cat.bigger', empty: 'tet.cat.empty', left: 'tet.cat.left', fewer: 'tet.cat.fewer', more: 'tet.cat.more', same: 'tet.cat.same',
  good: 'tet.cat.good', both: 'tet.cat.both', eight: 'tet.cat.eight', each: 'tet.cat.each',
  give: { [PERSON]: 'tet.cat.give.grandma', 'npc:fisher': 'tet.cat.give.fisher' }, short: 'tet.cat.short', over: 'tet.cat.over', part: 'tet.cat.part',
  lay: { [PERSON]: 'tet.cat.lay.grandma', 'npc:fisher': 'tet.cat.lay.fisher' }, layShort: 'tet.cat.lay.short', layGood: 'tet.cat.lay.good', even: 'tet.cat.even',
  fits: { [PERSON]: 'tet.cat.fits.grandma', 'npc:fisher': 'tet.cat.fits.fisher' },
  thanks: { [PERSON]: 'tet.cat.thanks.grandma', 'npc:fisher': 'tet.cat.thanks.fisher', 'npc:healer': 'tet.cat.thanks.healer', 'npc:smith': 'tet.cat.thanks.smith', 'npc:woodcutter': 'tet.cat.thanks.woodcutter', 'npc:teacher': 'tet.cat.thanks.teacher' },
});
