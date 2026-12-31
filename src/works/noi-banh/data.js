// The night by the pot (#220): the places, the times, and the lines. No DOM.
export const PERSON = 'npc:grandma';
export const FISHER = 'npc:fisher';
export const NGHE = 'friend:nghe';
export const CENTRE = Object.freeze({ frame: 'phu-dong', at: [10.5, 29] });
export const CAKES = 4;

export const PLACES = Object.freeze({
  child: [-5.4, -1.6], host: [5.6, -2.4], pot: [0, -2], look: [0, 1.5], fisher: [1.6, -9.6], nghe: [-6.6, 1.4],
  cakes: [[-3.6, 7.4], [-1.2, 7.4], [1.2, 7.4], [3.6, 7.4]], fire: [0, 2.6], top: [0, -11], torch: [0, 11], cards: [[-5.4, 11.8], [-1.8, 11.8], [1.8, 11.8], [5.4, 11.8]],
  bed: [-5, 4.4], open: [0, 8.4], wood: [5.6, 3.4],
});
export const VIEW = Object.freeze([[-7.4, -9, 3], [7.4, -9, 3], [-7.4, 13], [7.4, 13]]);
export const HOURS_A_SECOND = 1.5; // how fast the torch burns between two marks
export const START = 18 * 60; // six in the evening
export const DAWN = 24 * 60 + 6 * 60 + 45;
export const CARD_TIMES = Object.freeze([15 * 60, 18 * 60 + 40, 24 * 60, DAWN]);

export const LINES = Object.freeze({
  start: 'tet.noi.start', fire: 'tet.noi.fire', torch: 'tet.noi.torch', six: 'tet.noi.torch.six', sleep: 'tet.noi.sleep', sleeps: 'tet.noi.sleeps',
  good: { all: 'tet.noi.good.all', water: 'tet.noi.good.water', both: 'tet.noi.good.both', done: 'tet.noi.good.done' },
  early: { water: 'tet.noi.early.water', both: 'tet.noi.early.both', done: 'tet.noi.early.done' },
  late: { water: 'tet.noi.late.water', both: 'tet.noi.late.water', done: 'tet.noi.late.done' },
  name: ['tet.noi.name.0', 'tet.noi.name.1', 'tet.noi.name.2', 'tet.noi.name.3'], // what the four pictures of the youngest show
  past: 'tet.noi.past', help: { card: 'tet.noi.help.card', notch: 'tet.noi.help.notch', all: 'tet.noi.help.all' },
  morning: 'tet.noi.morning', open: 'tet.noi.open', rice: 'tet.noi.rice', iron: 'tet.noi.iron',
  small: { fisher: ['tet.noi.small.fisher'], owl: ['tet.noi.small.owl'], mother: ['tet.noi.small.mother.s1', 'tet.noi.small.mother.s2', 'tet.noi.small.mother.s3'], nghe: ['tet.noi.small.nghe'], star: ['tet.noi.small.star'] },
});
