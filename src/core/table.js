// The table of a task of the test (#241: "ten tasks on a page of keys, with no picture"): the things of the task lie on a
// table, and the child moves them before it says the answer. Fruits and the plates of friends for a share, sticks and
// bundles of ten for numbers, pieces of bamboo and a long bamboo with marks for fractions. The table never says a number:
// the child counts. No DOM here (src/ui/table.js draws it).
export const TABLE = Object.freeze({ w: 360, h: 190 });
const LOOSE = 20; // up to this number each stick lies alone; above it, the tens are bundles
const SPARE = 3; // sticks beside a number, for "the next number"
const FEW = 12; // up to so many things, they are big
const BIG = 1.4;
const TENS_ROW = 10; // fruits in a row of the tray
// The room of each kind of thing, in the units of the table.
const SIZE = { fruit: [21, 21], stick: [11, 38], bundle: [30, 42], slice: [11, 38], tube: [30, 42], piece: [0, 26] };

const rods = (n) => (n <= LOOSE ? [0, n] : [Math.floor(n / 10), n % 10]);
function builder() {
  const spots = [];
  const things = [];
  return {
    spot(id, box, extra = {}) {
      spots.push({ id, x: box[0], y: box[1], w: box[2], h: box[3], ...extra });
      return id;
    },
    add(kind, n, spot, extra = {}) {
      for (let i = 0; i < n; i++) things.push({ id: `t${things.length}`, kind, spot, ...extra });
    },
    number(n, spot) {
      const [tens, ones] = rods(n);
      this.add('bundle', tens, spot);
      this.add('stick', ones, spot);
    },
    done: () => ({ spots, things }),
  };
}
const LEFT = [6, 6, 170, 178];
const RIGHT = [184, 6, 170, 178];
const HEAP = [276, 6, 78, 178];
const WIDE = [6, 6, 262, 178];

// The pile and a plate for each friend. rest: what is left stays at the pile.
function plates(b, n, k) {
  b.spot('pile', [6, 6, 348, 84], { pile: true });
  const w = Math.min(112, 348 / k);
  const x0 = 180 - (w * k) / 2;
  for (let i = 0; i < k; i++) b.spot(`plate${i}`, [x0 + i * w + 3, 98, w - 6, 86], { plate: true });
  b.add('fruit', n, 'pile');
}
// Pieces of bamboo and a long bamboo with d marks; two of them, one after the other, when the pieces are longer than one.
function pieces(b, groups, marks, wholes = 1) {
  b.spot('pile', [6, 6, 348, 106], { pile: true });
  b.spot('ruler', [18, 128, 324, 48], { marks: marks * wholes, wholes });
  groups.forEach(([n, d], row) => b.add('piece', n, 'pile', { part: 1 / d / wholes, row }));
}

// The table of a problem (src/core/generators.js), or null when it has none.
export function tableOf(problem) {
  const e = problem?.expr;
  if (!e) return null;
  const b = builder();
  switch (e.op) {
    case 'next': case 'prev': case 'plus10':
      b.spot('mat', WIDE);
      b.spot('pile', HEAP, { pile: true });
      b.number(e.n, 'mat');
      if (e.op === 'plus10') b.add('bundle', 1, 'pile');
      else if (e.op === 'next') b.add('stick', SPARE, 'pile');
      break;
    case 'add':
      b.spot('mat', LEFT);
      b.spot('mat2', RIGHT);
      b.number(e.a, 'mat');
      b.number(e.b, 'mat2');
      break;
    case 'sub':
      b.spot('mat', LEFT);
      b.spot('mat2', RIGHT);
      b.number(e.a, 'mat');
      break;
    case 'max': case 'min':
      if (e.values.length !== 2) return null;
      b.spot('mat', LEFT);
      b.spot('mat2', RIGHT);
      e.values.forEach((n, i) => b.number(n, i ? 'mat2' : 'mat'));
      break;
    case 'digit':
      if (e.n >= 100) return null;
      b.spot('mat', LEFT);
      b.spot('mat2', RIGHT);
      b.add('bundle', Math.floor(e.n / 10), 'mat');
      b.add('stick', e.n % 10, 'mat');
      break;
    case 'share': plates(b, e.n, e.k); break;
    case 'div': plates(b, e.a, e.b); break;
    // So many plates with so many fruits on each, and a tray with rows of ten.
    case 'mul': {
      const [each, many] = [e.a, e.b];
      if (each <= 10) {
        const w = Math.min(112, 348 / many);
        for (let i = 0; i < many; i++) {
          b.spot(`plate${i}`, [180 - (w * many) / 2 + i * w + 3, 6, w - 6, 66], { plate: true });
          b.add('fruit', each, `plate${i}`);
        }
        b.spot('tray', [66, 78, 228, 108], { row: TENS_ROW });
      } else {
        const w = 348 / many;
        for (let i = 0; i < many; i++) {
          b.spot(`mat${i}`, [6 + i * w, 6, w - 6, 88]);
          b.add('bundle', Math.floor(each / 10), `mat${i}`);
          b.add('stick', each % 10, `mat${i}`);
        }
        b.spot('all', [6, 100, 348, 84]);
      }
      break;
    }
    case 'fracMax': case 'fracMin': pieces(b, e.values, 1); break;
    case 'fracEquiv': pieces(b, [[e.n, e.d]], e.D); break;
    case 'fracUnlike': pieces(b, [[e.a, e.d1], [e.b, e.d2]], e.D, e.a / e.d1 + e.b / e.d2 > 1 ? 2 : 1); break;
    // A whole is a tube, and a tenth is a slice of it.
    case 'decimal':
      if (e.places !== 1) return null;
      b.spot('mat', LEFT);
      b.spot('mat2', RIGHT);
      [e.a, e.sub ? 0 : e.b].forEach((n, i) => {
        b.add('tube', Math.floor(n / 10), i ? 'mat2' : 'mat');
        b.add('slice', n % 10, i ? 'mat2' : 'mat');
      });
      break;
    default: return null;
  }
  return b.done();
}

export const thingsAt = (table, spot) => table.things.filter((t) => t.spot === spot);

// Put a thing on a place. The last thing that came lies last.
export function put(table, id, spot) {
  const i = table.things.findIndex((t) => t.id === id);
  if (i < 0 || !table.spots.some((s) => s.id === spot) || table.things[i].spot === spot) return false;
  const [t] = table.things.splice(i, 1);
  table.things.push({ ...t, spot });
  return true;
}

// Where a touched thing goes: from the pile to the place with the fewest things (one for you, one for me), from a place back
// to the pile; with no pile, to the tray, or to the other mat.
export function wayOf(table, id) {
  const t = table.things.find((x) => x.id === id);
  if (!t) return null;
  const pile = table.spots.find((s) => s.pile);
  const other = table.spots.filter((s) => s.id !== t.spot && !s.pile);
  if (pile && t.spot !== pile.id) return pile.id;
  if (!pile) {
    const all = table.spots.find((s) => s.row || s.id === 'all');
    if (all) return t.spot === all.id ? other.reduce((a, s) => (thingsAt(table, s.id).length < thingsAt(table, a.id).length ? s : a)).id : all.id;
  }
  return other.reduce((a, s) => (thingsAt(table, s.id).length < thingsAt(table, a.id).length ? s : a), other[0])?.id ?? null;
}

// The middle and the size of each thing: { id: { x, y, w, h, k } } (k: smaller things on a full place).
export function layout(table) {
  const at = {};
  for (const s of table.spots) {
    const list = thingsAt(table, s.id);
    if (!list.length) continue;
    if (list[0].kind === 'piece') {
      layPieces(at, s, list, table);
      continue;
    }
    // Big things first, in rows from the left; then the small ones.
    const order = [...list].sort((a, b) => SIZE[b.kind][0] - SIZE[a.kind][0]);
    for (let k = table.things.length <= FEW ? BIG : 1; k > 0.3; k -= 0.05) {
      const got = rows(order, s, k);
      if (!got) continue;
      Object.assign(at, got);
      break;
    }
  }
  return at;
}
const GAP = 3;
const PAD = 6;
function rows(list, s, k) {
  const out = {};
  let x = s.x + PAD;
  let y = s.y + PAD;
  let high = 0;
  let inRow = 0;
  let kind = null;
  for (const t of list) {
    const [w, h] = SIZE[t.kind].map((v) => v * k);
    // Loose sticks and slices lie in fives, so that the eye counts them.
    const five = ['stick', 'slice'].includes(t.kind) && kind === t.kind && inRow % 5 === 0 && inRow > 0 ? 7 * k : 0;
    if (kind !== t.kind) inRow = 0;
    if (x + five + w > s.x + s.w - PAD || (s.row && inRow === s.row)) {
      x = s.x + PAD;
      y += high + GAP;
      high = 0;
      inRow = 0;
    } else x += five;
    if (y + h > s.y + s.h - PAD + 0.01) return null;
    out[t.id] = { x: x + w / 2, y: y + h / 2, w, h, k };
    x += w + GAP * k;
    high = Math.max(high, h);
    inRow += 1;
    kind = t.kind;
  }
  return out;
}
// On the long bamboo the pieces lie end to end from its start; on the pile, each fraction has its row.
function layPieces(at, s, list, table) {
  const whole = table.spots.find((q) => q.id === 'ruler').w;
  const h = SIZE.piece[1];
  const two = s.pile ? 2 : new Set(list.map((t) => t.row)).size > 1 && s.marks === 1 ? 2 : 1;
  const ends = {};
  for (const t of list) {
    const row = two === 2 ? t.row : 0;
    const w = t.part * whole;
    const gap = s.pile ? 4 : 0;
    const x = (ends[row] ?? (s.pile ? s.x + PAD : s.x)) + w / 2;
    const y = two === 2 ? s.y + (s.h * (row * 2 + 1)) / 4 : s.y + s.h / 2;
    at[t.id] = { x, y, w, h: two === 2 && !s.pile ? 20 : h, k: 1 };
    ends[row] = x + w / 2 + gap;
  }
}
// The place under a point, or null.
export const spotAt = (table, x, y) => table.spots.find((s) => x >= s.x && x <= s.x + s.w && y >= s.y && y <= s.y + s.h) ?? null;
// The thing under a finger: the nearest one, at most reach from its edge.
export function thingAt(table, x, y, reach = 14) {
  const at = layout(table);
  let best = null;
  for (const t of table.things) {
    const q = at[t.id];
    if (!q) continue;
    const d = Math.hypot(Math.max(0, Math.abs(x - q.x) - q.w / 2), Math.max(0, Math.abs(y - q.y) - q.h / 2));
    if (d <= reach && (!best || d < best.d)) best = { id: t.id, d };
  }
  return best?.id ?? null;
}
