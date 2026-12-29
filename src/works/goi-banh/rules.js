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
    // The square from two or from four parts: rectangles (half), triangles (half), and small squares (a fourth).
    const need = n % 2 ? 4 : 2;
    const half = rng.next() < 0.5 ? 'half' : 'corner';
    const other = half === 'half' ? 'corner' : 'half';
    const list = need === 2 ? ['small', half, other, 'small', half] : [half, 'small', 'small', other, 'small', 'small'];
    return { kind: 'parts', n: 4, skill: 'math.shape.compose', level: need === 2 ? 1 : 2, need, choices: list.map((shape, i) => ({ id: `part${i}`, shape })), fits: need === 2 ? half : 'small' };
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

// The square of the parts: do these shapes cover it with no gap? The square has four fourths.
const FOURTHS = { small: 1, half: 2, corner: 2 };
export function covers(shapes, need) {
  if (shapes.length !== need) return false;
  const sum = shapes.reduce((a, s) => a + FOURTHS[s], 0);
  // Two halves close the square only when they have one shape.
  return sum === 4 && new Set(shapes).size === 1;
}
// The place of each part in the square, in fourths: [x, z, turn] of its corner. A part that finds no free place lies
// over another one, and a gap stays.
export function placeOf(shape, i) {
  if (shape === 'small') return [[0, 0], [1, 0], [0, 1], [1, 1]][i % 4];
  return [i % 2, 0];
}

// The next layer: rice, bean, meat, bean, rice.
export const LAYERS = Object.freeze(['rice', 'bean', 'meat', 'bean', 'rice']);
export const nextLayer = (done) => LAYERS[done.length] ?? null;
