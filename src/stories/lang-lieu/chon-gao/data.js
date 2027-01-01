// Chọn gạo (#224): the places on the mat in front of the house of Lang Liêu, and the lines. No DOM.
export const PERSON = 'npc:lang-lieu';
export const CENTRE = Object.freeze({ frame: 'du-lau', at: [19, 28] });

// u to the right, v down the screen (half blocks). The two persons sit at the back, and the grains lie before them.
export const PLACES = Object.freeze({
  child: [-4.4, -8.6], host: [4.4, -8.6], look: [0, 4], sack: -6.7, row: -4.9, cell: 1.16,
  heap: [-3.4, 9.4], half: [0.2, 9.4], key: [4.9, 9.4], bowl: [-0.2, 9.2], cake: [0, 9], broom: [8, 10.4],
  lamps: [[-8, 11.4], [8, 11.4]],
});
// The rows: two for each sack in K (good grains and broken ones), else one for each sack. In K the two rows of the child are
// far from each other, so that a finger that ends 20 pixels beside one row is still not on the other one (#231); a cloth
// under the two rows of a sack keeps them together.
export const rowV = (count, i) => (count === 4 ? [-5.2, 0.2, 4.6, 7.6][i] : count === 2 ? -4 + i * 3.4 : -5 + i * 3.1);
export const UNDER = Object.freeze([{ v: -2.5, deep: 8.2 }, { v: 6.1, deep: 5.8 }]);
// The loose grains in their two lines, where the cake of a sack lies, and the mat and the view: K has more rows.
export const WIDE = Object.freeze({ loose: [11.4, 14], cake: [0, 12.6], mat: { at: [0, 3], size: [17, 26] }, view: [[-8.2, 0], [8.2, 0], [0, -8.6, 5.6], [0, 15.2]] });
export const SMALL = Object.freeze({ loose: [7.1, 9.7], cake: PLACES.cake, mat: { at: [0, 1.6], size: [17, 23] }, view: [[-8.2, 0], [8.2, 0], [0, -8.6, 5.6], [0, 11.6]] });

const L = 'lang.rice';
export const LINES = Object.freeze({
  start: `${L}.start`, mine: `${L}.mine`,
  sort: { how: `${L}.sort.how`, two: `${L}.sort.two`, one: `${L}.sort.one`, help: `${L}.sort.help`, broken: `${L}.sort.broken`, whole: `${L}.sort.whole`, good: `${L}.sort.good` },
  count: { ask: `${L}.count.ask`, broken: `${L}.count.broken`, is: `${L}.count.is` },
  key: `${L}.key`,
  lay: { how: [`${L}.lay.how`, `${L}.lay.how.many`], ask: `${L}.lay.ask`, short: `${L}.lay.short`, over: `${L}.lay.over`, help: `${L}.lay.help`, good: `${L}.lay.good`, enough: `${L}.enough` },
  more: { how: `${L}.more.how`, ask: `${L}.more.ask`, short: `${L}.more.short`, over: `${L}.more.over`, help: `${L}.more.help`, good: `${L}.more.good`, scaled: `${L}.more.scaled` },
  choose: { how: [`${L}.choose.how`, `${L}.choose.how.many`], ask: `${L}.choose.ask`, touch: `${L}.choose.touch`, help: `${L}.choose.help`, bad: `${L}.choose.bad`, again: `${L}.choose.again`, good: `${L}.choose.good` },
  name: { sack: `${L}.name.sack`, good: `${L}.name.good`, broken: `${L}.name.broken`, half: `${L}.name.half`, bowl: `${L}.name.bowl` },
  end: `${L}.end`,
});
