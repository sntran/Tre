// The night by the pot (#220): the places, the times, and the lines. No DOM.
export const PERSON = 'npc:grandma';
export const FISHER = 'npc:fisher';
export const NGHE = 'friend:nghe';
export { CENTRE } from '../place.js';
export const CAKES = 4;

export const PLACES = Object.freeze({
  child: [-5.6, 3.9], host: [5.6, 3.6], pot: [0, -3], look: [0, 8], fisher: [6.4, -3.4], nghe: [-2.7, 3.7],
  cakes: [[-3.8, 9.2], [-1.3, 9.2], [1.2, 9.2], [3.7, 9.2]], fire: [0, 0.6], top: [0, -12], torch: [0, 11], cards: [[-5.4, 11.8], [-1.8, 11.8], [1.8, 11.8], [5.4, 11.8]],
  bed: [-4.8, 8], open: [0, 8.4], wood: [6.4, 6.6],
});
// The mat lies before the pot: the fire is on the ground, and the persons and their things are on the mat.
export const MAT = Object.freeze({ at: [0, 8], size: [16.4, 12.8] });
export const VIEW = Object.freeze([[-8.1, 4], [8.1, 4], [0, -3, 7], [0, 14.2]]);
export const HOURS_A_SECOND = 1.5; // how fast the torch burns between two marks
export const START = 18 * 60; // six in the evening
export const DAWN = 24 * 60 + 6 * 60 + 45;
export const CARD_TIMES = Object.freeze([15 * 60, 18 * 60 + 40, 24 * 60, DAWN]);

export const LINES = Object.freeze({
  start: 'tet.noi.start', fire: 'tet.noi.fire', torch: 'tet.noi.torch', six: 'tet.noi.torch.six', sleep: 'tet.noi.sleep', sleeps: 'tet.noi.sleeps',
  good: { all: 'tet.noi.good.all', water: 'tet.noi.good.water', both: 'tet.noi.good.both', done: 'tet.noi.good.done' },
  early: { water: 'tet.noi.early.water', both: 'tet.noi.early.both', done: 'tet.noi.early.done', wood: 'tet.noi.early.wood', pour: 'tet.noi.early.pour' },
  fresh: 'tet.noi.torch.new', freshSix: 'tet.noi.torch.new.six',
  late: { water: 'tet.noi.late.water', both: 'tet.noi.late.water', done: 'tet.noi.late.done' },
  name: ['tet.noi.name.0', 'tet.noi.name.1', 'tet.noi.name.2', 'tet.noi.name.3'], // what the four pictures of the youngest show
  past: 'tet.noi.past', marked: 'tet.noi.marked', how: { card: 'tet.noi.how.card', notch: 'tet.noi.how.notch' }, help: { card: 'tet.noi.help.card', notch: 'tet.noi.help.notch', all: 'tet.noi.help.all' },
  morning: 'tet.noi.morning', open: 'tet.noi.open', rice: 'tet.noi.rice', iron: 'tet.noi.iron', taste: 'tet.noi.taste',
  small: { fisher: ['tet.noi.small.fisher'], owl: ['tet.noi.small.owl'], mother: ['tet.noi.small.mother.s1', 'tet.noi.small.mother.s2', 'tet.noi.small.mother.s3'], nghe: ['tet.noi.small.nghe'] },
  star: 'tet.noi.star',
});
