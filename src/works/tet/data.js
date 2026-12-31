// Tết in the yard of bà (#223): the places, the persons, the gifts, and the lines. No DOM.
export const PERSON = 'npc:grandma';
export const FISHER = 'npc:fisher';
export const HEALER = 'npc:healer';
export const NGHE = 'friend:nghe';
export { CENTRE } from '../place.js';
// The works of the evening, of the night, and of the morning, in this order.
export const PARTS = Object.freeze(['goi-banh', 'noi-banh', 'cat-banh']);
export const LAST = PARTS.length; // the last cake

export const CHILD = Object.freeze([-6.6, 6.6]);
export const HOST = Object.freeze([0, -13.6]);
export const LOOK = Object.freeze([0, 9]); // where the persons look, so that the child sees the faces
export const VIEW = Object.freeze([[-9.2, 0], [9.2, 0], [0, -14, 6.2], [0, 14.6]]);
export const MAT = Object.freeze({ at: [0, 6.9], size: [18.2, 15.4] }); // the mat of the morning

// The evening: the pot waits, and two neighbours come. from: where the person comes from. They stand between the child
// and bà, and look to the front, so that nobody hides a face (#228).
export const EVENING = Object.freeze([
  { id: FISHER, look: 'fisher', at: [2.3, 10.4], face: [3, 18], from: [14, 11], gift: 'tet:cui', to: [6.3, 10.6] },
  { id: HEALER, look: 'healer', at: [-2.3, 10.4], face: [-3, 18], from: [-14, 11], gift: 'tet:la-pile:6', to: [-6, 10.6] },
]);
export const POT = Object.freeze([0, -3]);
export const BESIDE = Object.freeze({ child: [-5.6, 3.9], host: [5.6, 3.6] }); // the child and bà at the pot

// The morning: the five helpers, chị Hến, and two children of the lò cò. Each one brings a small thing of their own.
// They sit in a half circle on the open ground of the yard, so that no face is behind another.
export const MORNING = Object.freeze([
  { id: 'npc:teacher', look: 'teacher', at: [-5, -12.8], from: [-15, -9], gift: 'rod-bundle' },
  { id: 'npc:smith', look: 'smith', at: [5.1, -8.5], from: [15, 0], gift: 'tet:kieng' },
  { id: FISHER, look: 'fisher', at: [7.7, -5.9], from: [16, 2], gift: 'fish' },
  { id: HEALER, look: 'healer', at: [-7.6, -8], from: [-16, -6], gift: 'herb-ngai' },
  { id: 'npc:woodcutter', look: 'woodcutter', at: [2.55, -11.1], from: [13, 0], gift: 'tet:ong' },
  { id: 'npc:duck-girl', look: 'duck-girl', at: [-2.5, -13.4], from: [-13, -7], gift: 'duckling-tet' },
  { id: 'npc:loco-child', look: 'loco-child', at: [6.8, 0.6], from: [15, 5], gift: 'stone' },
  { id: 'npc:loco-child-2', look: 'loco-child-2', at: [-7, -2.4], from: [-15, 1], gift: 'tet:hoa' },
]);
// The gifts lie on the mat in two rows.
export const giftAt = (i) => [-3.4 + (i % 4) * 2.4, 2 + Math.floor(i / 4) * 3];
export const RACK = Object.freeze([1.6, 13]); // the cakes hang in a row
export const CAKE = Object.freeze([0, 7.4]);
// The last picture: the child and the person stand in front of all the others.
export const PAIR = Object.freeze({ child: [-2.6, 6.4], other: [2.6, 6.4], cake: [0, 8.2] });
export const BROOM = Object.freeze([-8.2, 11.4]);
export const LAMPS = Object.freeze([[-8.4, 8.6], [8.4, 8.6]]);
// The lamps of the village on the nights of Tết: cells of the frame of the village, by the houses.
export const NIGHT_LAMPS = Object.freeze([[8.5, 25.5], [13, 26], [7.5, 31], [14.5, 31.5]]);

const line = (id) => `tet.line.${id.replace('npc:', '')}`;
export const LINES = Object.freeze({
  evening: 'tet.day.evening', morning: 'tet.day.morning', night: 'tet.day.night', cut: 'tet.day.cut',
  gift: { evening: { [FISHER]: 'tet.line.fisher.wood', [HEALER]: 'tet.line.healer.leaf' }, morning: Object.fromEntries(MORNING.map((g) => [g.id, line(g.id)])) },
  who: 'tet.last.ask', help: 'tet.last.help', tetLong: 'tet.day.long',
  thanks: Object.fromEntries([PERSON, ...MORNING.map((g) => g.id)].map((id) => [id, `tet.last.${id.replace('npc:', '')}`])),
});
