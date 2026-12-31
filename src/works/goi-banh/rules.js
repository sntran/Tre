// The numbers and the shapes of the wrap (#219). Pure functions, no DOM, no world.

export const gradeOf = (grade) => Math.max(0, Math.min(5, Math.round(Number(grade ?? 1)) || 0));

// The task of cake n (0, 1) of a grade. rng: a seeded random source. In each list the first thing is the one that a
// press with no touch takes, so it is never the right one.
export function taskOf(grade, n, rng) {
  const g = gradeOf(grade);
  if (g === 0) {
    // Two frames: a square and a long one. The two are of about one size, so a bigger one is not the answer.
    const a = n % 2 ? 3 : 4;
    const long = rng.next() < 0.5 ? { w: a + 1, d: a - 1 } : { w: a - 1, d: a + 1 };
    return { kind: 'square', n: a, skill: 'math.shapes', level: 1, choices: [{ id: 'long', ...long }, { id: 'square', w: a, d: a }], right: 'square' };
  }
  if (g === 1) {
    // The square from parts: rectangles (half), triangles (corner), and small squares (a fourth). Each way that covers
    // the bottom is right (#227). The first two parts that a press takes do not go together, so a press with no touch
    // never covers the frame.
    const main = rng.next() < 0.5 ? 'half' : 'corner';
    const list = n % 2 ? ['small', 'corner', 'small', 'half', 'small', 'small'] : main === 'half' ? ['small', 'corner', 'half', 'small', 'half'] : ['small', 'corner', 'corner', 'small', 'half'];
    return { kind: 'parts', n: 4, skill: 'math.shape.compose', level: n % 2 ? 2 : 1, choices: list.map((shape, k) => ({ id: `part${k}`, shape })) };
  }
  if (g === 2) {
    const a = 3 + (n % 2);
    const wrong = rng.shuffle([{ r: a - 1, c: a }, { r: a, c: a + 1 }]);
    return trays({ kind: 'rows', n: a, skill: 'math.rows.columns', level: 2 }, { r: a, c: a }, wrong, rng);
  }
  if (g === 3) {
    const a = n % 2 ? 5 + Math.floor(rng.next() * 2) : 4;
    const wrong = rng.shuffle([{ count: 4 * a - 4 }, { count: a * (a + 1) }]);
    return trays({ kind: 'cover', n: a, skill: 'math.area', level: 1 }, { count: a * a }, wrong, rng);
  }
  if (g === 4) {
    const a = n % 2 ? 5 + Math.floor(rng.next() * 2) : 4;
    const knot = 2;
    // The usual slips: two sides and the knot, and the four sides with no knot.
    const wrong = rng.shuffle([{ count: 4 * a }, { count: 3 * a + knot }]);
    return trays({ kind: 'string', n: a, knot, skill: 'math.perimeter', level: 2 }, { count: 4 * a + knot }, wrong, rng);
  }
  const a = 3 + (n % 2);
  const h = 2 + Math.floor(rng.next() * 2);
  const wrong = rng.shuffle([{ count: a * a }, { count: a * a * (h + 1) }]);
  return trays({ kind: 'blocks', n: a, h, skill: 'math.volume', level: 2 }, { count: a * a * h }, wrong, rng);
}
// Three trays: the first one (the one that a press takes) is a wrong one; the right one is the second or the third.
function trays(task, right, wrong, rng) {
  const at = rng.next() < 0.5 ? 1 : 2;
  const list = at === 1 ? [wrong[0], right, wrong[1]] : [wrong[0], wrong[1], right];
  return { ...task, choices: list.map((t, i) => ({ id: `tray${i}`, ...t })), right: `tray${at}` };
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
