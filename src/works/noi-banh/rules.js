// The hours of the night by the pot (#220). Pure functions, no DOM, no world.
import { gradeOf } from '../goi-banh/rules.js';
export { gradeOf };

const HOUR_NAMES = { 6: 'six', 7: 'seven', 8: 'eight', 9: 'nine', 10: 'ten', 11: 'eleven', 12: 'midnight', 13: 'one', 14: 'two', 15: 'three' };
const num = (n) => ({ key: `num.${n}` });
// A time in hours: in English "every three hours", "every hour and a half" (#230).
export const hours = (n) => ({ key: `tet.hours.${n < 2 ? 'one' : 'more'}${n % 1 ? '-half' : ''}`, params: { n: num(Math.floor(n)) } });

// The night of a grade: a list of rounds. A round: { n (the notches of its torch), from (where the flame is), need (the
// notches where bà needs the child: one, or a list when the child marks them all), act: 'water' | 'both' | 'done',
// water (the pot needs water each so many hours), ask: { key, params }, skill, level, fresh (a new torch) }.
// cards: the four pictures take the place of the torch.
export function nightOf(grade, rng) {
  const g = gradeOf(grade);
  if (g === 0) {
    const card = (need, key, act) => ({ cards: true, n: 3, from: need - 1, need: [need], act, water: 1, ask: { key }, skill: 'math.time.hour', level: 1 });
    return [card(1, 'tet.noi.ask.evening', 'water'), card(2, 'tet.noi.ask.night', 'water'), card(3, 'tet.noi.ask.morning', 'done')];
  }
  if (g === 1) {
    // The hour of the next water, and then the end: three ways of two to four hours on one torch. way: the hours from
    // the flame of now.
    const ways = rng.shuffle([2, 3, 4]);
    let from = 0;
    return ways.map((w, i) => {
      const r = { n: 12, from, need: [from + w], way: w, act: i === 2 ? 'done' : 'water', water: w, ask: { key: i === 2 ? 'tet.noi.ask.done' : 'tet.noi.ask.water', params: { n: hours(w) } }, skill: 'math.time.hour', level: 1 };
      from += w;
      return r;
    });
  }
  if (g === 2) {
    // Water each so many hours: the child marks them all before the time runs.
    return rng.shuffle([2, 3]).map((w, i) => {
      const n = w === 2 ? 8 : 9;
      const need = Array.from({ length: Math.floor(n / w) }, (_, k) => (k + 1) * w);
      return { n, from: 0, need, all: true, act: 'water', water: w, ask: { key: 'tet.noi.ask.each', params: { n: hours(w) } }, skill: 'math.mul.10', level: 1, fresh: i > 0 };
    });
  }
  if (g === 3) {
    // The hours of the clock, over midnight, from six in the evening.
    const first = 2 + Math.floor(rng.next() * 3); // eight, nine, or ten
    const then = 6 + Math.floor(rng.next() * 3); // midnight, one, or two
    const at = (h, from, water) => ({ n: 11, from, need: [h], act: 'water', water, ask: { key: 'tet.noi.ask.hour', params: { h: { key: `tet.hour.${HOUR_NAMES[6 + h]}` } } }, skill: 'math.time.passes', level: 1 });
    return [at(first, 0, first), at(then, first, then - first), { n: 11, from: then, need: [10], act: 'done', water: 10 - then, ask: { key: 'tet.noi.ask.ten' }, skill: 'math.time.passes', level: 2 }];
  }
  if (g === 4) {
    // Wood and water: the first time that the two come together.
    const second = rng.next() < 0.4 ? [3, 4] : [2, 5];
    return [[2, 3], second].map(([a, b], i) => {
      const [wood, water] = i ? rng.shuffle([a, b]) : [a, b];
      return { n: 12, from: 0, need: [lcm(a, b)], act: 'both', water, wood, ask: { key: 'tet.noi.ask.both', params: { a: hours(wood), b: hours(water) } }, skill: 'math.multiples.common', level: 1 + i, fresh: i > 0 };
    });
  }
  // Grade 5: hours and a half, some times.
  const second = rng.next() < 0.5 ? [1, 4] : [1, 6];
  return [[2, 4], second].map(([h, times], i) => ({
    n: 11, from: 0, need: [(h + 0.5) * times], act: 'water', water: h + 0.5, ask: { key: 'tet.noi.ask.half', params: { n: hours(h + 0.5), k: num(times) } }, skill: 'math.decimal', level: 1 + i, fresh: i > 0,
  }));
}
// The night at home some days after the night with Lang Liêu (#235): the same kinds of needs, one level higher, and one
// less of them, for it is the second night. grade: the grade of that night (one over the grade of the child, 1 to 5).
export function nextNight(grade, rng) {
  const g = Math.max(1, gradeOf(grade));
  const rounds = nightOf(g, rng);
  if (g === 1) {
    // Longer ways on one torch: seven to nine hours in two needs.
    const ways = rng.shuffle([rng.next() < 0.5 ? 3 : 4, 5]);
    return [rounds[0], rounds.at(-1)].map((r, i) => {
      const from = i ? ways[0] : 0;
      return { ...r, from, need: [from + ways[i]], way: ways[i], water: ways[i], ask: { ...r.ask, params: { n: hours(ways[i]) } }, level: 2 };
    });
  }
  if (g === 2) {
    // Every four hours on the whole torch: the fours after the twos and the threes.
    return [{ ...rounds[0], n: 12, need: [4, 8, 12], water: 4, ask: { ...rounds[0].ask, params: { n: hours(4) } }, level: 2, fresh: false }];
  }
  if (g === 3) {
    // One need before the end, and it is over midnight.
    const then = 7 + Math.floor(rng.next() * 3); // one, two, or three
    return [{ ...rounds[0], need: [then], water: then, ask: { key: 'tet.noi.ask.hour', params: { h: { key: `tet.hour.${HOUR_NAMES[6 + then]}` } } }, level: 2 }, { ...rounds.at(-1), from: then, water: 10 - then }];
  }
  if (g === 4) {
    // Two numbers with one common factor: the first time is not their product.
    const [wood, water] = rng.shuffle([4, 6]);
    return [{ ...rounds[0], need: [lcm(wood, water)], water, wood, ask: { key: 'tet.noi.ask.both', params: { a: hours(wood), b: hours(water) } }, level: 2 }];
  }
  const [h, times] = rng.next() < 0.5 ? [3, 2] : [1, 6];
  return [{ ...rounds[0], need: [(h + 0.5) * times], water: h + 0.5, ask: { key: 'tet.noi.ask.half', params: { n: hours(h + 0.5), k: num(times) } }, level: 2 }];
}
export function lcm(a, b) {
  let n = a;
  while (n % b) n += a;
  return n;
}

// How the mark (a notch) fits the need: 'good', 'early', 'late', or 'past' (the flame was there before).
export function fitOf(round, mark, pos) {
  if (mark <= pos) return 'past';
  const need = round.need[0];
  return mark === need ? 'good' : mark < need ? 'early' : 'late';
}
// The water in the pot, from 4 (full) to 1 (the red line) at the time of the need, and 0 when nobody adds water.
export function waterAt(round, pos, last) {
  const k = (pos - last) / round.water;
  return Math.max(0, Math.min(4, Math.round(4 - 3 * k)));
}

export const SMALL = Object.freeze(['fisher', 'owl', 'mother', 'nghe']);
// The small things of this night: none of the last night comes again.
export function smallOf(count, last, rng) {
  return rng.shuffle(SMALL.filter((x) => !last.includes(x))).slice(0, count);
}
