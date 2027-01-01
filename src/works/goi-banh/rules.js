// The numbers and the shapes of the wrap (#219). Pure functions, no DOM, no world.

export const gradeOf = (grade) => Math.max(0, Math.min(5, Math.round(Number(grade ?? 1)) || 0));

// The task of cake n (0, 1) of a grade. rng: a seeded random source. No simple rule finds the right thing (#232: a child
// took the longest string each time, and did not count): it is the smallest, the middle one, and the largest about
// equally often, and its place on the mat is free too.
export function taskOf(grade, n, rng) {
  const g = gradeOf(grade);
  if (g === 0) {
    // Two frames: a square and a long one, that has sometimes less room and sometimes more.
    const a = n % 2 ? 3 : 4;
    const long = a + (rng.next() < 0.5 ? 1 : 2);
    const sides = rng.next() < 0.5 ? { w: long, d: a - 1 } : { w: a - 1, d: long };
    return { kind: 'square', n: a, skill: 'math.shapes', level: 1, choices: rng.shuffle([{ id: 'long', ...sides }, { id: 'square', w: a, d: a }]), right: 'square' };
  }
  if (g === 1) return { kind: 'parts', n: 4, skill: 'math.shape.compose', level: n % 2 ? 2 : 1, choices: leavesOf(n, rng).map((shape, k) => ({ id: `part${k}`, shape })) };
  if (g === 2) {
    const a = 3 + (n % 2);
    return trays({ kind: 'rows', n: a, skill: 'math.rows.columns', level: 2 }, { r: a, c: a }, [{ r: a - 1, c: a }, { r: a - 1, c: a - 1 }], [{ r: a, c: a + 1 }, { r: a + 1, c: a + 1 }], rng);
  }
  const of = (list) => list.map((count) => ({ count }));
  if (g === 3) {
    const a = 4 + (n % 2);
    return trays({ kind: 'cover', n: a, skill: 'math.area', level: 1 }, { count: a * a }, of([a * (a - 1), a * (a - 2)]), of([a * (a + 1), a * (a + 2)]), rng);
  }
  if (g === 4) {
    const a = 4 + (n % 2);
    const knot = 2;
    // The usual slips: the four sides with no knot, and one side that is not there, or is there two times.
    return trays({ kind: 'string', n: a, knot, skill: 'math.perimeter', level: 2 }, { count: 4 * a + knot }, of([4 * a, 3 * a + knot]), of([4 * a + 2 * knot, 5 * a + knot]), rng);
  }
  const a = 3 + (n % 2);
  const h = a === 3 ? 2 + Math.floor(rng.next() * 2) : 2;
  const all = a * a * h;
  // One floor of blocks that is not there or is there two times, and one row of each of two floors.
  return trays({ kind: 'blocks', n: a, h, skill: 'math.volume', level: 2 }, { count: all }, of([all - a * a, all - 2 * a]), of([all + a * a, all + 2 * a]), rng);
}
// Three trays on their places: the right one, and two others. less and more: the slips that are too small and too large.
function trays(task, right, less, more, rng) {
  const rank = Math.floor(rng.next() * 3); // how many of the two others are smaller
  const wrong = [...rng.shuffle([...less]).slice(0, rank), ...rng.shuffle([...more]).slice(0, 2 - rank)];
  const choices = rng.shuffle([right, ...wrong]).map((t, i) => ({ id: `tray${i}`, ...t }));
  return { ...task, choices, right: choices.find((c) => Object.keys(right).every((k) => c[k] === right[k])).id };
}
// The leaves of grade 1: rectangles (half), triangles (corner), and small squares (a fourth). Each way that covers the
// bottom is right (#227), and there is always one. Of the four simple rules (the largest leaf first, the smallest one,
// the first one, and the last one) at most one leads to it.
const LEAVES = [[['small', 'small', 'half', 'corner'], ['small', 'half', 'corner', 'corner']], [['small', 'small', 'small', 'half', 'corner'], ['small', 'small', 'small', 'small', 'half', 'corner']]];
const ROOM = { small: 1, half: 2, corner: 2 };
export const RULES = Object.freeze({
  largest: (list) => list.reduce((a, b) => (ROOM[b] > ROOM[a] ? b : a)),
  smallest: (list) => list.reduce((a, b) => (ROOM[b] < ROOM[a] ? b : a)),
  first: (list) => list[0],
  last: (list) => list.at(-1),
});
// Does a child who always takes the leaf of one rule cover the bottom?
export function ruleCovers(list, rule) {
  const left = [...list];
  const laid = [];
  for (;;) {
    const fit = left.filter((s) => placeOf(s, laid) >= 0);
    if (!fit.length || covers(laid)) return covers(laid);
    const shape = rule(fit);
    laid.push({ shape, place: placeOf(shape, laid) });
    left.splice(left.indexOf(shape), 1);
  }
}
function leavesOf(n, rng) {
  const may = rng.shuffle(Object.keys(RULES))[0]; // the one rule that can be right this time
  for (;;) {
    const list = rng.shuffle([...rng.shuffle([...LEAVES[n % 2]])[0]]);
    if (Object.entries(RULES).every(([k, rule]) => k === may || !ruleCovers(list, rule))) return list;
  }
}

// How a choice fits: 0 fits, less than 0 is short, and more than 0 is too much (in squares, blocks, or marks).
export function offOf(task, id) {
  const c = task.choices.find((x) => x.id === id);
  if (task.kind === 'rows') return c.r * c.c - task.n * task.n;
  if (task.kind === 'cover') return c.count - task.n * task.n;
  if (task.kind === 'blocks') return c.count - task.n * task.n * task.h;
  if (task.kind === 'string') return c.count - (4 * task.n + task.knot);
  return id === task.right ? 0 : -1;
}

// The square of the parts. It has four fourths; the triangles cut two of them in halves: a (at the back) in a1 and a2, d
// (in front) in d1 and d2. The places of a shape, each with the parts of the square that it covers, in the order in
// which a leaf looks for a free place. at: the column and the row of its corner; turn: a triangle on the other side.
export const PLACES_OF = Object.freeze({
  small: [{ at: [0, 0], of: ['a1', 'a2'] }, { at: [0, 1], of: ['c'] }, { at: [1, 0], of: ['b'] }, { at: [1, 1], of: ['d1', 'd2'] }],
  half: [{ at: [0, 0], of: ['a1', 'a2', 'c'] }, { at: [1, 0], of: ['b', 'd1', 'd2'] }],
  corner: [{ at: [0, 0], of: ['a1', 'c', 'd1'] }, { at: [1, 0], turn: 1, of: ['a2', 'b', 'd2'] }],
});
const ALL = ['a1', 'a2', 'b', 'c', 'd1', 'd2'];
// laid: [{ shape, place (an index of PLACES_OF[shape]) }]
const taken = (laid) => new Set(laid.flatMap((l) => PLACES_OF[l.shape][l.place].of));
export const openOf = (laid) => { const t = taken(laid); return ALL.filter((x) => !t.has(x)); };
export const covers = (laid) => openOf(laid).length === 0;
// The first free place where a leaf fits, or -1.
export function placeOf(shape, laid) {
  const open = new Set(openOf(laid));
  return PLACES_OF[shape].findIndex((p) => p.of.every((x) => open.has(x)));
}
// The next leaf on the way to a square with no gap (its index in the list of free shapes), or -1 when these leaves on
// the floor cannot be a part of one.
export function nextPart(free, laid) {
  if (covers(laid)) return -1;
  const ends = (list, on) => covers(on) || list.some((shape, i) => { const place = placeOf(shape, on); return place >= 0 && ends(list.filter((_, k) => k !== i), [...on, { shape, place }]); });
  return free.findIndex((shape, i) => { const place = placeOf(shape, laid); return place >= 0 && ends(free.filter((_, k) => k !== i), [...laid, { shape, place }]); });
}

// The next layer: rice, bean, meat, bean, rice.
export const LAYERS = Object.freeze(['rice', 'bean', 'meat', 'bean', 'rice']);
export const nextLayer = (done) => LAYERS[done.length] ?? null;
