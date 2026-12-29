// The folk games of the village children (#30; data/world/folkgames.json; docs/FOLKGAMES.md):
// nhảy lò cò (hopscotch) in Phù Đổng and nhảy dây (jump rope) at the feast of Xóm Ruộng. Pure
// functions, no DOM. The math is inside the play:
//   the court of nhảy lò cò is a number line: the throw of the shard is an estimate of a place on
//     it, and the children say the number of each square where the hero lands (count on);
//   the rope counts by groups: each jump on the beat is one group ("năm, mười, mười lăm").

// ---------------------------------------------------------------- Nhảy lò cò
// The court of a level: the start number, the step, and the squares. The courts of a skill are in
// the order of the levels: the level of the child (1 is the first) chooses the court (#99), and rng
// picks a start among its starts.
export function courtPlan(levels, skill, rng, level = 1) {
  const list = levels[skill] ?? levels['math.count.120'];
  const c = list[Math.max(0, Math.min(list.length - 1, Math.round(level) - 1))];
  const start = c.starts ? rng.pick(c.starts) : c.start;
  return { skill, start, step: c.step, squares: c.squares, near: Boolean(c.near) };
}

// The squares of a court in the Vietnamese order: up one side (1 to 5) and back down the other (6
// to 10); the half circle to rest is at the top. Each square: { i (0 is the first), value, side
// (0 up, 1 down), row (0 at the start line) }.
export function courtOf(plan) {
  const half = Math.ceil(plan.squares / 2);
  return Array.from({ length: plan.squares }, (_, i) => ({
    i,
    value: plan.start + i * plan.step,
    side: i < half ? 0 : 1,
    row: i < half ? i : plan.squares - 1 - i,
  }));
}

// The square that the children call for a throw (never the same one twice in a row, and never
// the last one: the hero must have a square after the shard). reach: the farthest square of a call
// (#114: a child who never played got calls far up the court and never got to hop); at the first
// reach (FIRST_REACH) the call is the second or the third square. With near, the call is "two
// more than five": { square, base, more } (the square of base, then more squares).
export const FIRST_REACH = 2;
export function callSquare(court, rng, prev = null, near = false, reach = Infinity) {
  const top = Math.max(FIRST_REACH, reach);
  const options = court.map((s) => s.i).filter((i) => i < court.length - 1 && i !== prev && i <= top && (top > FIRST_REACH || i >= 1));
  const square = rng.pick(options);
  if (!near || square < 2) return { square, base: null, more: null };
  const more = rng.int(1, Math.min(3, square));
  return { square, base: square - more, more };
}

// The square of the see-through shard after a hold of so many seconds (#114: the throw was a blind
// guess of time). It shows on the first square at once and steps one square each `rate` seconds,
// in the order of the squares (up one side and back down the other); after the last square it is
// out (n, the number of squares).
export const aimSquare = (seconds, data, n = Infinity) => Math.min(n, Math.floor(Math.max(0, seconds) / data.rate));

// The place of the shard after a hold of so many seconds (in squares from the start line): the
// middle of the square of the see-through shard, never on a line; or past the last square.
export const throwPlace = (seconds, data, n = Infinity) => aimSquare(seconds, data, n) + 0.5;

// Where the shard lands. Return { result: 'in' (the called square), 'other' (another square),
// 'line', or 'out', square (the square, or null) }. A throw that the child aimed (throwPlace) lands
// in the middle of a square, so that it is never on a line.
export function judgeThrow(court, target, place, data) {
  const i = Math.floor(place);
  if (place <= 0 || i >= court.length) return { result: 'out', square: null };
  const part = place - i;
  if (part < data.line || part > 1 - data.line) return { result: 'line', square: null };
  return { result: i === target ? 'in' : 'other', square: i };
}

// The hops of a turn: one way around the court (#212). The path of the hero: -1 before the start line,
// 0 to h-1 the squares of the first side (h: half of the squares), h the half circle to rest at the top,
// h+1 to n the squares of the other side, and n+1 home, beside the start. The hero never stands on the
// square of the shard: a long press hops over it, and at home the shard is the hero's again.
export function createHops(court, shard) {
  return { court, shard, pos: -1, landed: [], last: -Infinity, slips: 0, done: false, end: null };
}

// The square of a place of the path (null: before the court, the half circle, or home).
export function squareAt(st, pos) {
  const n = st.court.length;
  const half = Math.ceil(n / 2);
  if (pos >= 0 && pos < half) return pos;
  if (pos > half && pos <= n) return pos - 1;
  return null;
}
// The next place of the path has the shard: the hop there is the long one.
export const beforeShard = (st) => !st.done && squareAt(st, st.pos + 1) === st.shard;

// A press of the jump at a time (seconds). long: a long press (two places, only over the shard: at each
// other place it is one hop too). Return the events: { type: 'land', square, value }, { type: 'rest' },
// { type: 'home' } (the end of the turn), or a slip that costs one square and not the turn: { type:
// 'line', square } (a press before the hero stands: back to the square before; square: null before the court) or
// { type: 'shard', square, back } (a short press at the shard: back to the square before it).
// A press while the hero steps back is no press.
export function hop(st, { long = false, time = 0 }, data) {
  if (st.done || time < st.last) return [];
  const n = st.court.length;
  if (time - st.last < data.settle) {
    st.pos = Math.max(-1, st.pos - 1);
    return slip(st, { type: 'line', square: squareAt(st, st.pos) }, time, data);
  }
  const over = beforeShard(st);
  if (over && !long) return slip(st, { type: 'shard', square: st.shard, back: squareAt(st, st.pos) }, time, data);
  st.pos += over ? 2 : 1;
  st.last = time;
  const square = squareAt(st, st.pos);
  if (square !== null) {
    st.landed.push(square);
    return [{ type: 'land', square, value: st.court[square].value }];
  }
  if (st.pos <= n) return [{ type: 'rest' }];
  st.done = true;
  st.end = 'home';
  return [{ type: 'home' }];
}

function slip(st, ev, time, data) {
  st.slips += 1;
  st.last = time + data.slip;
  return [ev];
}

// The numbers that the children say for the landings of a turn: the number of each square where
// the hero landed (count on), never a count of the hops.
export const saidNumbers = (st) => st.landed.map((i) => st.court[i].value);

// ---------------------------------------------------------------- Nhảy dây
// The rope of a level: the group of one jump and the jumps of a round (the number to reach is
// group × to).
export function ropePlan(levels, skill, rng) {
  const list = levels[skill] ?? levels['math.count.120'];
  const r = list.length > 1 ? rng.pick(list) : list[0];
  return { skill, group: r.group, to: r.to, target: r.group * r.to };
}

// The state of the rope: the time since the rope started (seconds), the period of a turn (the rope
// is at the bottom at each whole turn), the count, the last good jump.
export const createRope = (plan, period) => ({ plan, period, time: 0, count: 0, in: false, jumped: -1, misses: 0, wait: 0, done: false, jumps: 0 });

const turnAt = (st) => st.time / st.period;

// One step of the rope (dt seconds). A beat that passes its window with the hero in the rope and
// no jump is a miss. Return the events: { type: 'beat', k }, { type: 'miss', count }.
export function stepRope(st, dt, data) {
  if (st.done) return [];
  if (st.wait > 0) {
    st.wait = Math.max(0, st.wait - dt);
    return [];
  }
  const before = Math.floor(turnAt(st));
  st.time += dt;
  const now = turnAt(st);
  const out = [];
  for (let k = before + 1; k <= Math.floor(now); k++) out.push({ type: 'beat', k });
  if (st.ready && Math.floor(now) > before && Math.floor(now) >= 1) {
    st.ready = false;
    out.push(...jumpRope(st, data));
    if (st.done) return out;
  }
  const k = Math.floor(now - data.window / st.period);
  if (st.in && k >= 1 && k > st.jumped) out.push(...missRope(st, data));
  return out;
}

// After so many misses a press before the beat is no miss (#210): the hero bends the knees, and jumps with the rope.
export const ROPE_HELP = 2;

// A press of the jump. Right on a beat (within the window) that the hero did not jump yet: one
// group more. Return { type: 'count', count } (and { type: 'done' } at the number to reach), or a
// miss.
export function jumpRope(st, data) {
  if (st.done || st.wait > 0) return [];
  const t = turnAt(st);
  const k = Math.round(t);
  if (st.misses >= ROPE_HELP && t < Math.max(0, st.jumped) + 1 - data.window / st.period) {
    st.ready = true;
    return [{ type: 'ready' }];
  }
  if (k < 1 || Math.abs(t - k) * st.period > data.window || k <= st.jumped) return missRope(st, data);
  st.jumped = k;
  st.in = true;
  st.jumps += 1;
  st.count += st.plan.group;
  const out = [{ type: 'count', count: st.count }];
  if (st.count >= st.plan.target) {
    st.done = true;
    out.push({ type: 'done', clean: st.misses === 0 });
  }
  return out;
}

// A miss: the rope stops on the feet, then turns again a little slower, never slower than the slowest
// turn (#9). The count stays (the chant
// goes on from the last good jump; nothing is lost).
function missRope(st, data) {
  st.misses += 1;
  st.in = false;
  st.ready = false;
  st.period = Math.min(data.slowest, st.period * data.slower);
  st.time = 0;
  st.jumped = 0;
  st.wait = data.pause;
  return [{ type: 'miss', count: st.count }];
}

// The numbers of the chant of a round: the multiples of the group up to the number to reach.
export const chantOf = (plan) => Array.from({ length: plan.to }, (_, i) => (i + 1) * plan.group);
