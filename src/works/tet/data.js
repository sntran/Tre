// Tết in the yard of bà (#223): the places, the persons, the gifts, and the lines. No DOM.
export const PERSON = 'npc:grandma';
export const FISHER = 'npc:fisher';
export const HEALER = 'npc:healer';
export const NGHE = 'friend:nghe';
export { CENTRE } from '../place.js';
// The works of the evening, of the night, and of the morning, in this order.
export const PARTS = Object.freeze(['goi-banh', 'noi-banh', 'cat-banh']);
export const LAST = PARTS.length; // the last cake

// The morning (#229): the child, bà, and the eight guests sit around one large mat, from the first greeting to the last
// cake. The cakes hang in the middle, the cut is in the middle, and the gifts lie at the front, beside the child.
export const CHILD = Object.freeze([-6.8, 6.4]);
export const HOST = Object.freeze([0, -12.4]);
export const LOOK = Object.freeze([0, 9]); // where the persons look, so that the child sees the faces
export const VIEW = Object.freeze([[-10, 0], [10, 0], [0, -12.4, 5.6], [0, 14.4]]);
export const MAT = Object.freeze({ at: [0, -0.6], half: 15.4 }); // from the middle to a corner: a corner is to the child

// The evening: the pot waits, and two neighbours come. from: where the person comes from. They stand between the child
// and bà, and look to the front, so that nobody hides a face (#228).
export const EVENING = Object.freeze([
  { id: FISHER, look: 'fisher', at: [2.3, 10.4], face: [3, 18], from: [14, 11], gift: 'tet:cui', to: [6.3, 10.6] },
  { id: HEALER, look: 'healer', at: [-2.3, 10.4], face: [-3, 18], from: [-14, 11], gift: 'tet:la-pile:6', to: [-6, 10.6] },
]);
export const POT = Object.freeze([0, -3]);
export const BESIDE = Object.freeze({ child: [-5.6, 3.9], host: [5.6, 3.6] }); // the child and bà at the pot

// The morning: the five helpers, chị Hến, and two children of the lò cò. Each one brings a small thing of their own.
// They sit in a half circle, so that no face is behind another. bowl: the place of the bowl of the person at the cut.
export const MORNING = Object.freeze([
  { id: 'npc:teacher', look: 'teacher', at: [-6.2, -10.4], bowl: [-6, -7.9], from: [-15, -13], gift: 'rod-bundle' },
  { id: 'npc:duck-girl', look: 'duck-girl', at: [-3.4, -12.6], bowl: [-3.2, -9.9], from: [-13, -15], gift: 'duckling-tet' },
  { id: 'npc:smith', look: 'smith', at: [6.2, -10.4], bowl: [6, -7.9], from: [15, -13], gift: 'tet:kieng' },
  { id: 'npc:woodcutter', look: 'woodcutter', at: [3.4, -12.6], bowl: [3.2, -9.9], from: [13, -15], gift: 'tet:ong' },
  { id: FISHER, look: 'fisher', at: [8.3, -5.8], bowl: [6.5, -4.3], from: [16, -4], gift: 'fish' },
  { id: HEALER, look: 'healer', at: [-8.3, -5.8], bowl: [-6.5, -4.3], from: [-16, -4], gift: 'herb-ngai' },
  { id: 'npc:loco-child', look: 'loco-child', at: [8.5, -0.4], bowl: [7, 0.6], from: [16, 3], gift: 'stone' },
  { id: 'npc:loco-child-2', look: 'loco-child-2', at: [-8.5, -0.4], bowl: [-7, 0.6], from: [-16, 3], gift: 'tet:hoa' },
]);
// The guests come in pairs: one of the two speaks, and the other one speaks when the child touches this person (#229).
export const PAIRS = Object.freeze([[0, 1], [2, 3], [4, 5], [6, 7]]);
// Who eats at the cut, in this order (src/works/cat-banh): the child, bà, and the guests.
export const EATERS = Object.freeze([FISHER, HEALER, 'npc:smith', 'npc:woodcutter', 'npc:teacher', 'npc:duck-girl']);
export const BOWLS = Object.freeze({ child: [-4.6, 5], host: [0, -10.5] });
export const NGHE_AT = Object.freeze([-8, 11.6]);
// The gifts lie beside the mat (#231: the herbs of a guest lay under the cake and went with it), and no gift lies on
// another one or hides behind it.
export const GIFTS = Object.freeze([[9.1, 7.2], [-5.4, 13], [6.9, 9.7], [9.3, 9.7], [5.7, 12], [8.1, 12], [-3.2, 14.1], [6.9, 14.1]]);
export const giftAt = (i) => GIFTS[i];
export const RACK = Object.freeze([0, 2]); // the cakes hang in a row
export const CAKE = Object.freeze([0, 0.6]);
export const RED = Object.freeze([-3.4, 9.6]); // the red paper of the last guest lies beside the child
// The last picture: the child and the person stand in front of all the others.
// Free play: the two guests who call to the lò cò (places in MORNING).
export const PLAYERS = Object.freeze([6, 7]);
export const PAIR = Object.freeze({ child: [-2.6, 6.4], other: [2.6, 6.4], cake: [0, 8.2], look: [0, 16] });
export const BROOM = Object.freeze([-9, -4]); // the yard is clean before the guests of the evening come
// The evening of a story (#235): the mat with the leaves and the rice, and where the three are.
export const TEACH = Object.freeze({
  mat: { at: [0, 4.6], size: [16, 11] }, child: [-4.8, 2.4], host: [4.8, 2.4], nghe: [-7, 8],
  things: [['leaves', 'tet:la-pile:6', -2.6, 6.8], ['frame', 'tet:khung:4:0', 2.6, 6.4]],
});
export const COME = 2.6; // seconds of the way of one more guest to the mat
export const LATE = Object.freeze([20, 5]); // hours: so late the guests of the free play go home (#236)
export const DAWN_END = 12; // before this hour of the clock a part is in a morning
export const LAMPS = Object.freeze([[-8.4, 8.6], [8.4, 8.6]]);
// The lamps of the village on the nights of Tết: cells of the frame of the village, by the houses.
export const NIGHT_LAMPS = Object.freeze([[8.5, 25.5], [13, 26], [7.5, 31], [14.5, 31.5]]);

const line = (id) => `tet.line.${id.replace('npc:', '')}`;
export const LINES = Object.freeze({
  evening: 'tet.day.evening', morning: 'tet.day.morning', night: 'tet.day.night', cut: 'tet.day.cut',
  gift: { evening: { [FISHER]: 'tet.line.fisher.wood', [HEALER]: 'tet.line.healer.leaf' }, morning: Object.fromEntries(MORNING.map((g) => [g.id, line(g.id)])) },
  // What a gift is, at a touch.
  thing: Object.fromEntries(MORNING.map((g) => [g.id, `tet.gift.${g.id.replace('npc:', '')}`])),
  who: 'tet.last.ask', help: 'tet.last.help', tetLong: 'tet.day.long',
  free: 'tet.day.free', late: 'tet.day.late', play: 'tet.day.play',
  // The end of a story in the yard (#235).
  more: 'tet.day.more', // the second cake goes around (#237)
  teach: 'tet.story.teach', learn: 'tet.story.learn', both: 'tet.story.both', again: 'tet.story.again', eat: 'tet.story.eat', year: 'tet.story.year', day: 'tet.story.day',
  parents: 'tet.last.parents', // bà, while the card for the parents shows
  thanks: Object.fromEntries([PERSON, NGHE, ...MORNING.map((g) => g.id)].map((id) => [id, `tet.last.${id.replace(/^(npc|friend):/, '')}`])),
});
