// The cut of the cake (#221): the places, the people, and the lines. No DOM.
export const PERSON = 'npc:grandma';
export const NGHE = 'friend:nghe';
export const CENTRE = Object.freeze({ frame: 'phu-dong', at: [10.5, 29] });
// Who comes for a piece, in this order. The child is always one of them.
export const PEOPLE = Object.freeze(['hero', PERSON, 'npc:fisher', 'npc:healer', 'npc:smith', 'npc:woodcutter', 'npc:teacher', 'npc:elder']);

// The seats, each with the place of its bowl. Bà sits at the back, so that her words are over her head and not over the
// cake. SEATS: up to four persons; MANY: eight persons; EIGHT: a cake is cut in eight, and the pieces go to the persons who ask.
export const SEATS = Object.freeze([
  { at: [-6, 7.6], bowl: [-3.6, 9.6] }, { at: [1.6, -7.6], bowl: [0, -5.4] }, { at: [-5.8, -3.6], bowl: [-5.6, -1.2] }, { at: [6.2, -3], bowl: [5.8, -0.6] },
]);
export const MANY = Object.freeze([
  { at: [-6, 7.6], bowl: [-3.6, 9.4] }, { at: [0, -11.8], bowl: [0, -8.8] }, { at: [-5.9, -3.8], bowl: [-5.8, -1.6] }, { at: [6.1, -3.8], bowl: [6, -1.6] },
  { at: [6, 7.6], bowl: [3.8, 9.4] }, { at: [-2.3, -7.4], bowl: [-1.8, -5] }, { at: [2.1, -7.4], bowl: [1.8, -5] }, { at: [-5.6, -10.6], bowl: [-4.2, -8] },
]);
export const EIGHT = Object.freeze([
  { at: [-6.4, 4], bowl: [-5, 6.2] }, { at: [2, -11], bowl: [1.4, -8.6] }, { at: [-5.4, -7], bowl: [-4.6, -4.6] }, { at: [6, -6.4], bowl: [5, -4] },
]);
export const ONE = Object.freeze({ unit: 0.35, at: [[0, 2.5]] });
export const THREE = Object.freeze({ unit: 0.18, at: [[-3.6, -0.4], [3.6, -0.4], [0, 3.4]] });
export const HIGH = Object.freeze({ unit: 0.35, at: [[0, -1]] });
export const LAY = Object.freeze([0, 8.4]); // the piece of bà, where the others lie over it
export const LEFT = Object.freeze([-7, 3]); // Nghé, who looks at the piece that is left
export const BOWL = 0.42; // how much smaller a piece is in a bowl
export const VIEW = Object.freeze([[-7.4, -11, 4], [7.4, -11, 4], [-7.4, 12], [7.4, 12]]);
export const FACE = Object.freeze([0, 7]); // where the persons look, so that the child sees the faces

export const LINES = Object.freeze({
  open: 'tet.cat.open',
  ask: { 2: 'tet.cat.ask.2', 3: 'tet.cat.ask.3', 4: 'tet.cat.ask.4', guests: 'tet.cat.ask.guests', other: 'tet.cat.ask.other', eight: 'tet.cat.ask.eight', 34: 'tet.cat.ask.34', 38: 'tet.cat.ask.38' },
  help: { 2: 'tet.cat.help.2', 3: 'tet.cat.help.3', 4: 'tet.cat.help.4', 8: 'tet.cat.help.8', give: 'tet.cat.help.give', lay: 'tet.cat.help.lay' },
  touch: 'tet.cat.touch', follow: 'tet.cat.follow', bigger: 'tet.cat.bigger', empty: 'tet.cat.empty', left: 'tet.cat.left', fewer: 'tet.cat.fewer', more: 'tet.cat.more', same: 'tet.cat.same',
  good: 'tet.cat.good', both: 'tet.cat.both', eight: 'tet.cat.eight', each: 'tet.cat.each',
  give: { [PERSON]: 'tet.cat.give.grandma', 'npc:fisher': 'tet.cat.give.fisher' }, short: 'tet.cat.short', over: 'tet.cat.over', part: 'tet.cat.part',
  lay: 'tet.cat.lay', layShort: 'tet.cat.lay.short', layOver: 'tet.cat.lay.over', layGood: 'tet.cat.lay.good',
  thanks: { [PERSON]: 'tet.cat.thanks.grandma', 'npc:fisher': 'tet.cat.thanks.fisher', 'npc:healer': 'tet.cat.thanks.healer', 'npc:smith': 'tet.cat.thanks.smith', 'npc:woodcutter': 'tet.cat.thanks.woodcutter', 'npc:teacher': 'tet.cat.thanks.teacher' },
});
