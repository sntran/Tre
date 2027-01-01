// Lang Liêu does the works of Tết with the child too (#225): the wrap, the night by the pot, and the cut. The works are
// the same (src/works/), and he says the lines of bà in his own words. No DOM.
import { CENTRE } from './chon-gao/data.js';

export const LIEU = 'npc:lang-lieu';
export const HILL_LIEU = 'npc:lang-lieu-hill';
export const KING = 'npc:hung-king';
export const COURT = Object.freeze({ frame: 'nghia-linh', at: [30, 34] }); // the mat in the yard of the king
// The lines of the works that bà says with "bà" and "cháu", and a line of his own for each of them (i18n/).
const OWN = new Set(['goi.start', 'noi.marked', 'goi.order.help', 'goi.wait', 'goi.crooked', 'goi.leans', 'goi.next', 'goi.square.miss', 'goi.parts.ask.0', 'goi.parts.ask.1', 'goi.rows.ask', 'goi.square.how', 'goi.parts.how', 'goi.rows.how', 'goi.cover.how', 'goi.blocks.how',
  'noi.start', 'noi.fire', 'noi.ask.evening', 'noi.ask.night', 'noi.ask.morning', 'noi.ask.water', 'noi.ask.done', 'noi.ask.each', 'noi.ask.hour', 'noi.ask.ten', 'noi.ask.half', 'noi.good.all', 'noi.early.water', 'noi.late.water', 'noi.late.done', 'noi.past', 'noi.help.card', 'noi.how.card',
  'noi.small.owl', 'noi.small.mother.s1', 'noi.small.mother.s2', 'noi.small.mother.s3', 'noi.small.nghe', 'noi.sleep', 'noi.sleeps', 'noi.open', 'noi.taste',
  'cat.open', 'cat.ask.2', 'cat.ask.guests', 'cat.ask.4', 'cat.ask.other', 'cat.ask.eight', 'cat.ask.38', 'cat.help.give', 'cat.help.lay', 'cat.touch', 'cat.follow', 'cat.same', 'cat.over', 'cat.part'].map((k) => `tet.${k}`));
export const words = (key) => (OWN.has(key) ? key.replace(/^tet\./, 'lang.') : key);
export const ownWords = () => [...OWN];

// The host at his house, and the host in the yard of the king. The cut there has its own people: the king, a brother,
// and the others who came to see.
export const HOUSE = Object.freeze({ id: 'lang', person: LIEU, centre: CENTRE, words });
export const YARD = Object.freeze({
  id: 'lang', person: HILL_LIEU, centre: COURT, words,
  // The king eats first, and the child gives him his piece (#234). two: who eats the first cake before grade 1: the king, and
  // the child for the two friends.
  first: 'npc:hung-king', two: ['npc:hung-king', 'hero'], offer: 'lang.cat.first',
  people: ['hero', HILL_LIEU, 'npc:hung-king', 'npc:brother-sea', 'npc:court-old', 'npc:brother-hill', 'npc:court-girl', 'npc:court-lady'],
  give: { 'npc:hung-king': 'lang.cat.give.king', 'npc:brother-sea': 'lang.cat.give.brother' },
  lay: { 'npc:hung-king': 'lang.cat.lay.king', 'npc:brother-sea': 'lang.cat.lay.brother' },
  fits: { 'npc:hung-king': 'lang.cat.fits.king', 'npc:brother-sea': 'lang.cat.fits.brother' },
  // Before grade 1 only the child and Lang Liêu eat the first cake: his thanks come then (#225).
  thanks: { [HILL_LIEU]: 'lang.cat.thanks.lieu', 'npc:hung-king': 'lang.cat.thanks.king', 'npc:brother-sea': 'lang.cat.thanks.brother-sea', 'npc:brother-hill': 'lang.cat.thanks.brother-hill', 'npc:court-old': 'lang.cat.thanks.people' },
});
// A harder need than with bà: one grade more, and at the last grade the larger numbers of the second cake.
export const harder = (grade) => ({ grade: Math.min(5, Number(grade ?? 1) + 1), hard: Number(grade ?? 1) >= 5 });
// Where the people of the feast stand in the yard of the king, on the plane of the mat (u to the right, v down the picture).
export const FEAST_PLACES = Object.freeze({
  'hung-king': [0, -13], 'brother-sea': [-7.7, -12.8], 'brother-hill': [-4.1, -13.4], 'brother-east': [7.7, -12.8],
  'court-girl': [4, -13.4], 'court-lady': [6.4, -17.6], 'court-old': [-6.4, -17.6], 'court-man': [-2.2, -17.8], 'court-boy': [2.2, -17.8],
});
// The dishes of the brothers stand in a row of their own before them, so that nobody stands in a dish (#234): the place on
// the mat plane, and the dish (kingthings.js, tiec).
export const DISHES = Object.freeze([[-7.6, -7.4, 1], [-3.7, -7.4, 0], [7.6, -7.4, 2]]);
// A place of the yard of the king: u to the right and v down the picture, in half blocks from the middle of the mat.
export const yardAt = (u, v) => ({ x: COURT.at[0] + (v + u) * 0.354, y: COURT.at[1] + (v - u) * 0.354 });
// Where Lang Liêu stands there, and what lies beside him from the way up the hill (#237). up: the pole lies on its basket.
export const BESIDE = Object.freeze({ host: [4.4, 1.6], tray: [8.2, 2.6], pole: [9.4, 6.6], up: 2 });
