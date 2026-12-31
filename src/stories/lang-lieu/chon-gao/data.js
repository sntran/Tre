// Chọn gạo (#224): the places on the mat in front of the house of Lang Liêu, and the lines. No DOM.
export const PERSON = 'npc:lang-lieu';
export const CENTRE = Object.freeze({ frame: 'du-lau', at: [19, 28] });

// u to the right, v down the screen (half blocks). The two persons sit at the back, and the grains lie before them.
export const PLACES = Object.freeze({
  child: [-4.4, -8.6], host: [4.4, -8.6], look: [0, 4], sack: -6.7, row: -4.9, cell: 1.16,
  heap: [-3.4, 9.4], half: [0.2, 9.4], key: [4.9, 9.4], bowl: [-0.2, 9.2], cake: [0, 9], broom: [8, 10.4],
  lamps: [[-8, 11.4], [8, 11.4]],
});
export const MAT = Object.freeze({ at: [0, 1.6], size: [17, 23] });
export const VIEW = Object.freeze([[-8.2, 0], [8.2, 0], [0, -8.6, 5.6], [0, 11.6]]);
// The rows: two for each sack in K (good grains and broken ones), else one for each sack.
export const rowV = (count, i) => (count === 4 ? -5.2 + i * 2.5 + (i > 1 ? 0.8 : 0) : count === 2 ? -4 + i * 3.4 : -5 + i * 3.1);

const L = 'lang.rice';
export const LINES = Object.freeze({
  start: `${L}.start`, mine: `${L}.mine`,
  sort: { two: `${L}.sort.two`, one: `${L}.sort.one`, help: `${L}.sort.help`, broken: `${L}.sort.broken`, whole: `${L}.sort.whole`, good: `${L}.sort.good` },
  count: { ask: `${L}.count.ask`, broken: `${L}.count.broken`, is: `${L}.count.is` },
  key: `${L}.key`,
  lay: { ask: `${L}.lay.ask`, short: `${L}.lay.short`, over: `${L}.lay.over`, help: `${L}.lay.help`, good: `${L}.lay.good`, enough: `${L}.enough` },
  more: { ask: `${L}.more.ask`, short: `${L}.more.short`, over: `${L}.more.over`, help: `${L}.more.help`, good: `${L}.more.good`, scaled: `${L}.more.scaled` },
  choose: { ask: `${L}.choose.ask`, touch: `${L}.choose.touch`, help: `${L}.choose.help`, bad: `${L}.choose.bad`, again: `${L}.choose.again`, good: `${L}.choose.good` },
  name: { sack: `${L}.name.sack`, good: `${L}.name.good`, broken: `${L}.name.broken`, half: `${L}.name.half`, bowl: `${L}.name.bowl` },
  end: `${L}.end`,
});
