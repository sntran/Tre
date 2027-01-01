// The wrap of the cakes (#219): the places on the mat, the sizes, and the lines. No DOM.
export const PERSON = 'npc:grandma';
export { CENTRE } from '../place.js';
export const CAKES = 2; // two cakes, each with other numbers

// The places (u to the right, v down the screen; half blocks).
export const PLACES = Object.freeze({
  child: [-5.8, -4.2], host: [2.3, -6.4], cake: [0, 0], model: [6, -1.2], look: [0, 0],
  rice: [-4.6, 11], bean: [0, 11], meat: [4.6, 11], strings: [-5.6, 5.5],
  left: [-4.6, 13], middle: [0, 13], right: [4.6, 13],
  lamps: [[-7.8, 7.6], [7.8, 6.4]],
  light: [[0, 1, 13]],
  wide: 7.4, // the wide trays and the long strings lie under each other from here (see wideAt)
  done: [-1.9, -7],
});
// The woven mat under all of it, straight to the picture: { at (its middle), size }.
export const MAT = Object.freeze({ at: [0, 3.2], size: [16.6, 24] });
export const VIEW = Object.freeze([[-8.2, 2.4], [8.2, 2.4], [0, -6.4, 6], [0, 15]]);

export const RICE = Object.freeze(['rice', 'bean', 'meat', 'bean', 'rice']);
export const LETTER = Object.freeze({ rice: 'r', bean: 'b', meat: 'm' });

export const LINES = Object.freeze({
  start: 'tet.goi.start', next: 'tet.goi.next', order: 'tet.goi.order', layer: ['tet.goi.layer.ask.0', 'tet.goi.layer.ask.1'], ties: 'tet.goi.ties', pull: 'tet.goi.pull', neat: 'tet.goi.neat', crooked: 'tet.goi.crooked', leans: 'tet.goi.leans',
  word: { rice: 'tet.goi.word.rice', bean: 'tet.goi.word.bean', meat: 'tet.goi.word.meat' }, wait: 'tet.goi.wait', orderHelp: 'tet.goi.order.help',
  square: { how: 'tet.goi.square.how', ask: 'tet.goi.square.ask', miss: 'tet.goi.square.miss', help: 'tet.goi.square.help', good: 'tet.goi.square.good' },
  parts: { how: 'tet.goi.parts.how', ask: { 0: 'tet.goi.parts.ask.0', 1: 'tet.goi.parts.ask.1' }, miss: 'tet.goi.parts.miss', full: 'tet.goi.parts.full', fit: 'tet.goi.parts.fit', help: 'tet.goi.parts.help', out: 'tet.goi.parts.out', good: 'tet.goi.parts.good' },
  // The names that bà says when the child touches a thing.
  name: { frame: 'tet.goi.name.frame', tray: 'tet.goi.name.tray', rice: 'tet.goi.name.rice-tray', string: 'tet.goi.name.string', small: 'tet.goi.name.small', half: 'tet.goi.name.half', corner: 'tet.goi.name.corner' },
  rows: { how: 'tet.goi.rows.how', ask: 'tet.goi.rows.ask', short: 'tet.goi.rows.short', over: 'tet.goi.rows.over', help: 'tet.goi.rows.help', good: 'tet.goi.rows.good' },
  cover: { how: 'tet.goi.cover.how', ask: 'tet.goi.cover.ask', short: 'tet.goi.cover.short', over: 'tet.goi.rows.over', help: 'tet.goi.rows.help', good: 'tet.goi.rows.good' },
  blocks: { how: 'tet.goi.blocks.how', ask: 'tet.goi.blocks.ask', short: 'tet.goi.blocks.short', over: 'tet.goi.blocks.over', help: 'tet.goi.blocks.help', good: 'tet.goi.blocks.good' },
  string: { how: 'tet.goi.string.how', ask: 'tet.goi.string.ask', again: 'tet.goi.string.again', short: 'tet.goi.string.short', over: 'tet.goi.string.over', help: 'tet.goi.string.help', good: 'tet.goi.string.good' },
});
