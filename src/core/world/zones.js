// Placement zones: what fits in a zone, where a thing snaps, and what a placement means. Pure
// functions on plain data, no DOM; the place system (systems/place.js) uses them.
//
// A zone is an entity { id: 'zone:<id>', keep: true, zone, position }. The position is the
// point that the hero must be near to put a thing in the zone (the reach point).
//   zone (all rules): { id, task, rule, accepts, items: [ids of the things in the zone, in order] }
//   pile: things lie in rows, one row for each size: { x, y, z, sizes }.
//   span: things go end to end across a gap, from the near end of the gap. The gap goes to +z.
//     { x0, x1 (the columns of cells), start, end (the zone from north to south), lane (the x of
//     the middle of the things), cx (the x of the middle of the zone), deckY (the top of the deck),
//     round, repair (a gap that the rain made), from, gap, sizes (the pile of this gap), levels
//     (of the skills for this gap), fails (world failures on this gap), commits (steps on the last
//     plank on this gap), guess ('pending', null when skipped, or the number of planks that the
//     child predicted), attempt (the times and sizes since the last commit, for the mashing
//     signs), set (the span is solid), done (the last round is set), day (the day of the last
//     set), effect (a tip, a wobble, a slide), hint (seconds), made (a count for new ids), tried (the
//     lengths that did not go at each place of the gap, #210) }
// A thing that the hero can carry is an entity { id, item: { kind, size, task, zone, held, set },
// position, look }. task: the zone that owns it; zone: the zone where it lies now, or null.
// Units: half blocks. A thing snaps to the half-block grid: its position is whole numbers.

import { getEntity } from './state.js';

export const REACH = 5; // half blocks: how near the hero must be to pick up or put down
// How near the hero must be to put a thing on a place of a task, over REACH. One press takes a thing from
// its heap and puts it on its place, so the reach goes from each side of the heap to the place (#9): the
// rods of the teacher to the mat, the beds of the healer to the basket, and the ore of the horse to the
// hearth. Without it, the press at the far side only took the thing, and the next tap on
// the heap put it back, without an end.
const OVER = { bundle: 4, basket: 6, hearth: 4 };
export const putReach = (zone) => REACH + (OVER[zone.rule] ?? 2) + (zone.over ?? 0);
export const PILE_REACH = 4; // half blocks: a pile is long and deep, and the hands reach this much farther there
// The floor of the basket of the healer over the ground (half blocks): the basket is a woven giỏ
// on the ground (#89; on a low stand in #64, it looked like a table). The figure
// (src/world/figures.js) and the places of the bunches in it (src/core/world/systems/work.js) use
// it.
export const BASKET_FLOOR = 0.15;
// The first work of a child of K or grade 1 (#241): the sticks of the teacher and the mat of ten places are this much larger.
export const MAT_BIG = 1.4;
// The space between two planks of a row, and between two rows (#85: on a phone the three lengths
// of the pile looked the same).
export const PILE_GAP = 2; // half blocks between two things in a row of a pile
export const PILE_ROW = 4; // half blocks from one row of a pile to the next
// The planks lie on low logs across the rows (#197: at two turns of the view, the bank hid the row of
// the short planks).
export const PILE_UP = 0.6; // half blocks: the top of the logs over the ground
// The count of a right row on the bridge: the person counts the units of the planks one by one, "một, hai,
// ba, bốn", and each unit turns gold at its word (#71). Gold and a count are only for work that is right
// (#210: after a plank that was too long, the fisher counted to twelve in gold, and the children thought
// that they had won).
export const UNIT_PACE = 0.6; // seconds between two counted units
export const COUNT_LEAD = 1.2; // seconds from the start of the count to its first unit
// Seconds: a plank that is too long stays with its red part while the person says how long the rest is, and
// a plank that is too short stays with the red frames of the empty part (#210).
export const WRONG_SHOW = 4;
// The times of the count after a wrong tie or a wrong give, for the world and for the person who
// counts (src/core/mentoring.js), so that the things go back after their words (#74).
export const SPRING_TIME = 1.2; // seconds from the commit to the first counted rod or bunch
export const COUNT_TIME = 0.9; // seconds: the count of one rod or bunch aloud
export const ROLL_STEP = 1.2; // seconds between two extra rods that roll back to the heap
export const ROLL_TIME = 1; // seconds of the roll of one rod (#69: slow, so that the child sees it go)
export const LAY_STEP = 0.5; // seconds between two bunches of the healer that go back after a wrong give
export const ROW_NAME = 1.2; // seconds: the name of a row of the healer before its count (#74)
export const EXTRA_LINE = 2.4; // seconds: the line of the extra bunches of one kind (#74)
// The teacher: the extra rods of a tie of n rods start to roll back at springTime(n), and the last
// one is on the heap at springEnd(n, extras).
export const springTime = (n) => SPRING_TIME + n * COUNT_TIME;
export const springEnd = (n, extras) => springTime(n) + Math.max(0, extras - 1) * ROLL_STEP + ROLL_TIME;
// The healer: after a give of n bunches in rows of kinds (extraKinds of them with extra bunches),
// the extra bunches start to go back at layTime, and the last one is back at layEnd.
export const layTime = (n, kinds, extraKinds) => SPRING_TIME + (n + kinds) * COUNT_TIME + kinds * (0.4 + ROW_NAME) + extraKinds * EXTRA_LINE;
export const layEnd = (n, kinds, extraKinds, extras) => layTime(n, kinds, extraKinds) + Math.max(0, extras - 1) * LAY_STEP;
// The woodcutter (#75): after a cut that is not right, the pieces lie side by side, and he counts the
// rings of each piece ("Khúc này: một, hai, ba."), says the number of pieces when it is not the
// number that he asked for, and then the wrong piece glows. The pieces stay a little, and
// then the stem is whole again.
export const PIECE_NAME = 1; // seconds: "Khúc này:" before the count of a piece
export const PIECES_LINE = 2.6; // seconds: "Hai khúc. Anh cần ba khúc."
export const SHORT_SHOW = 1.8; // seconds: the wrong piece glows, and the woodcutter says it
export const CUT_STAY = 3; // seconds: the pieces stay after the count (and after the break)
export const CUT_STAY_RIGHT = 1.5; // seconds: after the count of a right cut, the pieces stay, and then the bundle comes (#80)
// The time of the line of the number of pieces is in each count, said or not, so that the time of
// the pieces does not depend on the number of the task (#63: the button is blind to it).
// quick: the count of a child of K and grade 1 (#118: "Every time anh counts slow slow slow and then
// says no."): one number for each piece ("Khúc này bảy đốt."), and the glow of the difference.
export const QUICK_PIECE = 2 * UNIT_PACE; // seconds: the line of the count of one piece
export const DIFF_SHOW = 2.4; // seconds: the part of the long piece that sticks out glows, and the line
export const cutCount = (pieces, quick = false) => COUNT_LEAD + pieces.length * (PIECE_NAME + 0.4) + (quick ? pieces.length * QUICK_PIECE : pieces.reduce((a, b) => a + b, 0) * UNIT_PACE) + PIECES_LINE;
// The check of a cut of parts of a stem (#102): the woodcutter lays a piece along another, one
// time after another, and counts. unit: the short piece along the long one (the short piece itself
// is "một"); equiv: the short piece along the long one; unlike: the piece of one third and the
// piece of one fourth along the whole stem (an outline beside the pieces). Each lay: { piece, onto
// (the index of a piece, or 'stem'), n (the lays), from (the first number), part ({ a, b }, when the
// lays fit with no rest) }. A wrong number of pieces has no lays.
export const LAY_PACE = 0.8; // seconds for each lay (and for the "một" of the short piece)
export const LAY_LINE = 1.8; // seconds: the line of the part ("Một phần tư cây tre.")
export const BAD_LINE = 2; // seconds: the piece that is not its length glows, and he says it
// seconds: the line of the rest at grade 5, with its fraction and the whole (#118)
export const REST_LINE = 5;
export function layPlan(pieces, plan) {
  if (pieces.length !== plan.want.length) return [];
  if (plan.form === 'unlike') {
    return plan.want.slice(0, 2).map((w) => pieces.indexOf(w)).filter((i, k, all) => i >= 0 && all.indexOf(i) === k)
      .map((i) => ({ piece: i, onto: 'stem', n: Math.ceil(plan.length / pieces[i]), from: 1, part: plan.length % pieces[i] === 0 ? { a: 1, b: plan.length / pieces[i] } : null }));
  }
  const short = pieces[0] <= pieces[1] ? 0 : 1;
  const long = 1 - short;
  const n = Math.ceil(pieces[long] / pieces[short]);
  const even = pieces[long] % pieces[short] === 0;
  if (plan.form === 'unit') return [{ piece: short, onto: long, n, from: 2, part: even ? { a: 1, b: n + 1 } : null }];
  return [{ piece: short, onto: long, n, from: 1, part: even ? { a: n, b: n + 1 } : null }];
}
// The seconds of the check of a cut of parts: its lays and lines, the line of the rest (a right cut
// of grade 5), and the piece that is not its length (bad).
export function layCount(pieces, plan, solved, bad) {
  if (pieces.length !== plan.want.length) return COUNT_LEAD + PIECES_LINE;
  let t = COUNT_LEAD;
  for (const op of layPlan(pieces, plan)) t += (op.from === 2 ? LAY_PACE : 0) + op.n * LAY_PACE + (op.part ? LAY_LINE + (op.onto === 'stem' ? 1.4 : 0) : 0);
  if (solved && plan.form === 'unlike') t += REST_LINE;
  return t + (bad ? BAD_LINE : 0);
}
// The index of the short piece of a cut (shorter than the longest), or null when all are equal.
export const shortPiece = (pieces) => {
  const min = Math.min(...pieces);
  return min < Math.max(...pieces) ? pieces.indexOf(min) : null;
};
// The piece of a wrong cut that the woodcutter names (#98): { i, long }, or null. With the right
// number of pieces that are not equal, the shortest piece is short. With a wrong number, a piece
// that is longer than a right piece (the stem in `parts` equal pieces) is long, and no piece is
// short: a piece of the right length is never called short.
export function badPiece(pieces, parts) {
  if (pieces.length === parts) {
    const i = shortPiece(pieces);
    return i === null ? null : { i, long: false };
  }
  const right = pieces.reduce((a, b) => a + b, 0) / parts;
  const max = Math.max(...pieces);
  return max > right ? { i: pieces.indexOf(max), long: true } : null;
}

// A new zone from the map (a rectangle in map cells) and its kind (data/world/zones.json).
// env: for the height of the ground and the named places.
export function makeSpan(rect, def, task, env) {
  const deckY = env.groundY(rect.x + def.lane + 0.5, rect.y + 0.5);
  const zone = {
    id: rect.id,
    task,
    rule: 'span',
    accepts: def.accepts,
    items: [],
    x0: rect.x,
    x1: rect.x + rect.w - 1,
    start: rect.y * 2,
    end: (rect.y + rect.h) * 2,
    lane: (rect.x + def.lane) * 2 + 1,
    cx: (rect.x + rect.w / 2) * 2,
    deckY,
    round: 0,
    repair: false,
    from: 0,
    gap: 0,
    sizes: [],
    levels: {},
    fails: 0,
    commits: 0,
    guess: 'pending',
    attempt: null,
    set: false,
    done: false,
    day: -1,
    effect: null,
    hint: 0,
    made: 0,
  };
  openRound(zone, def, 0);
  return { id: `zone:${rect.id}`, keep: true, zone, position: reachOf(zone) };
}

export function makePile(id, def, place) {
  const zone = { id, task: id, rule: 'pile', accepts: def.accepts, items: [], x: place.x, y: place.y, z: place.z, sizes: [...def.sizes] };
  return { id: `zone:${id}`, keep: true, zone, position: { x: place.x + 4, y: place.y, z: place.z + PILE_ROW, facing: 0 } };
}

// A span from an older save has no numbers of its gap yet: give it the numbers of its round, as a
// gap with nothing tried on it (the planks on it stay).
export function upgradeSpan(zone, def) {
  if (zone.sizes !== undefined) return false;
  const r = def.rounds[zone.round] ?? def.rounds[0];
  zone.repair = false;
  zone.sizes = [...r.pile];
  zone.levels = { ...r.levels };
  zone.commits = 0;
  zone.guess = zone.items.length ? null : 'pending';
  zone.attempt = null;
  return true;
}

// The numbers of a round of a span.
export function openRound(zone, def, round) {
  const r = def.rounds[round];
  zone.round = round;
  zone.repair = false;
  openGap(zone, zone.start + r.from, r.gap, r.pile, r.levels);
}

// A new gap: from (half blocks along the zone), its length, the sizes of its pile, and the
// levels of its skills. Nothing is tried on it yet.
export function openGap(zone, from, gap, sizes, levels) {
  zone.from = from;
  zone.gap = gap;
  zone.sizes = [...sizes];
  zone.levels = { ...levels };
  zone.fails = 0;
  zone.commits = 0;
  zone.guess = 'pending';
  zone.attempt = null;
  zone.tried = {};
  zone.set = false;
  zone.effect = null;
  zone.hint = 0;
}

// The point near the zone where the hero stands to put a thing (the near end of the gap).
export function reachOf(zone) {
  if (zone.rule === 'span') return { x: zone.lane, y: zone.deckY, z: zone.from - 1, facing: 0 };
  return { x: zone.x, y: zone.y, z: zone.z, facing: 0 };
}

export const sizesOf = (world, ids) => ids.map((id) => getEntity(world, id)?.item.size ?? 0);
export const sum = (list) => list.reduce((a, b) => a + b, 0);

// Can this thing go into the zone now?
export function canPut(zone, item) {
  const kinds = [].concat(zone.accepts);
  if (!kinds.includes(item.item.kind)) return false;
  // A plank that is too long goes back at once when the next plank comes (#210).
  if (zone.rule === 'span') return !zone.set && zone.effect?.kind !== 'tip';
  // The bunches of the model basket of the healer go only onto its leaves and back (#101).
  if (zone.rule === 'leaf' || zone.model) return Boolean(item.item.model);
  if (zone.rule === 'basket' || zone.rule === 'heap') return !item.item.model;
  return true;
}

// The point of a zone nearest to p (half blocks): in its rect, or its point. The action button
// and the put of the world measure the reach of a place to this point (#54).
export function nearestPoint(zoneEnt, p) {
  const r = zoneEnt.zone.rect;
  return r ? { x: Math.max(r.x0, Math.min(r.x1, p.x)), z: Math.max(r.z0, Math.min(r.z1, p.z)) } : zoneEnt.position;
}

// Can the hero take this thing out of the zone? From a span each thing (the child chooses the plank that goes
// back, #215), but not while the span is solid or something happens on it.
export function canTake(zone, id) {
  if (zone.rule === 'span') return !zone.set && !zone.effect && zone.items.includes(id);
  return true;
}

// The place of a thing in a span: at the end of the things before it, in the lane. A thing that
// is too long lies on the far deck, so it is a little higher.
export function spanSlot(zone, before, size) {
  const long = before + size > zone.gap;
  return { x: zone.lane, y: zone.deckY - (long ? 0 : 0.8), z: zone.from + before, facing: 0 };
}

// The places of all the things of a pile, in rows by size. Things lie along +x.
export function packPile(world, zone) {
  const rows = new Map();
  for (const id of zone.items) {
    const e = getEntity(world, id);
    if (!e) continue;
    // The small planks of the young grades (#210) share one row before the others, on the land: the river is on
    // the other side.
    const row = zone.sizes.indexOf(e.item.size);
    const x = rows.get(row) ?? 0;
    rows.set(row, x + e.item.size + PILE_GAP);
    e.position = { x: zone.x + x, y: zone.y + PILE_UP, z: zone.z + row * PILE_ROW, facing: Math.PI / 2 };
  }
}

// The planks that did not go at a place of a span, by the length of the planks before it (#210): a plank that
// was too long, or a plank that left a rest that nothing fits. The places after it start again.
export function noteTried(zone, before, size) {
  zone.tried = Object.fromEntries(Object.entries(zone.tried ?? {}).filter(([k]) => Number(k) <= before));
  zone.tried[before] = [...new Set([...(zone.tried[before] ?? []), size])];
}

// The next plank after a plank that did not go (#210): the one rule for the red circle, for the voice, and
// for the big button. { planks: [ids] }: the planks of the pile that fit the rest and that did not go at this place,
// the next one of the button first: a plank after which the pile can still fill the gap. { lift: id }: with no such
// plank, the last plank on the span comes off. Null: nothing failed at this place, and the child chooses.
export function nextPlank(world, zone) {
  // (The plank that is too long still wobbles on the gap.)
  const stay = zone.items.filter((id) => id !== zone.effect?.id);
  const before = sum(sizesOf(world, stay));
  const rest = zone.gap - before;
  const tried = zone.tried?.[before] ?? [];
  if (zone.set || rest <= 0 || !tried.length) return null;
  const last = tried.at(-1);
  // The longest plank that is shorter than the last one comes first, and then the longer ones.
  const rank = (n) => (n < last ? last - n : 100 + n);
  const pile = world.entities.filter((e) => e.item?.task === zone.id && !e.item.held && getEntity(world, `zone:${e.item.zone}`)?.zone.rule === 'pile');
  const fills = (e) => minParts(rest - e.item.size, pile.filter((q) => q !== e).map((q) => q.item.size)) < Infinity;
  const planks = pile.filter((e) => e.item.size <= rest && !tried.includes(e.item.size));
  const good = new Set(planks.filter(fills).map((e) => e.item.size));
  if (good.size) return { planks: planks.sort((a, b) => good.has(b.item.size) - good.has(a.item.size) || rank(a.item.size) - rank(b.item.size)).map((e) => e.id) };
  return stay.length ? { lift: stay.at(-1) } : null;
}

// What the things in a span make against the gap: 'short', 'exact', or 'long'. A span that is
// short or exact waits for the commit (the hero steps on the last plank); a long one answers at
// once, because the plank sticks out past the far end.
export function judge(total, gap) {
  if (total === gap) return 'exact';
  return total > gap ? 'long' : 'short';
}

// The fewest things from a pile (a list of sizes) that make exactly the target, or Infinity.
export function minParts(target, sizes) {
  let best = new Map([[0, 0]]); // sum -> the fewest things
  for (const s of sizes) {
    const next = new Map(best);
    for (const [v, n] of best) {
      if (v + s > target) continue;
      if (!next.has(v + s) || next.get(v + s) > n + 1) next.set(v + s, n + 1);
    }
    best = next;
  }
  return best.get(target) ?? Infinity;
}

// The skill events of one commit: the sum of the things against the gap, and, when all the things
// are the same size and there are enough of them, the groups. The child never sees these.
//   solved: the span is exact. efficient: solved with the fewest things on the first commit on
//   this gap (this carries most of the evidence). mashing: the signs of guessing without
//   thought; such a commit is no evidence (and never an error).
//   attempt: the attempt since the last commit (for the learning log): latencies (the seconds
//   to choose each plank), resets (planks taken back), hint (the level of the hint that the
//   child saw), and hintSeen (the seconds of the hint before the next action, or null).
export function skillEvents(zone, def, parts, { solved, mashing, attempt = {} }) {
  const s = def.skills ?? {};
  // A plank that was too long, or a rest that nothing fits, was a try too (#215).
  const first = zone.commits === 1 && !zone.fails;
  const efficient = solved && first && parts.length === minParts(zone.gap, zone.sizes);
  const info = {
    correct: solved, solved, efficient, first, mashing, evidence: !mashing, parts: [...parts], target: zone.gap, task: zone.task,
    latencies: [...(attempt.thinks ?? [])], resets: attempt.resets ?? 0, hint: attempt.hint ?? 0, hintSeen: attempt.hintSeen ?? null,
  };
  const out = [];
  if (s.sum) out.push({ skill: s.sum, level: zone.levels[s.sum] ?? 1, ...info });
  const same = parts.length >= (s.groupsMin ?? 3) && parts.every((x) => x === parts[0]);
  if (s.groups && same) out.push({ skill: s.groups, level: zone.levels[s.groups] ?? 1, ...info });
  return out;
}

// What a skill event gives the learner: { level, correct }, or null when the commit is no
// evidence (the signs of mashing). An efficient success is correct at the level of the gap; a
// success with more planks than needed (or on a later commit) is correct at the lowest level, so
// that a right sum with a long plan is not wrong; a commit that is not solved is not correct at
// the level of the gap.
export function learnerRecord(ev) {
  if (!ev.evidence) return null;
  if (ev.efficient) return { level: ev.level, correct: true };
  if (ev.solved) return { level: 1, correct: true };
  return { level: ev.level, correct: false };
}

// The collision of the cells of a span: the old deck at both ends, the lane where the things
// cover it, or all of it when it is solid. covered: the length that the things cover.
export function spanCells(zone, covered) {
  const out = [];
  const laneCell = Math.floor(zone.lane / 2);
  const overlap = (a0, a1, b0, b1) => Math.max(0, Math.min(a1, b1) - Math.max(a0, b0));
  for (let cz = zone.start / 2; cz < zone.end / 2; cz++) {
    const z0 = cz * 2;
    const z1 = z0 + 2;
    const deck = overlap(z0, z1, zone.start, zone.from) >= 1 || overlap(z0, z1, zone.from + zone.gap, zone.end) >= 1;
    for (let cx = zone.x0; cx <= zone.x1; cx++) {
      const lane = cx === laneCell && overlap(z0, z1, zone.from, zone.from + covered) >= 0.5;
      out.push({ x: cx, y: cz, blocked: !(zone.set || deck || lane) });
    }
  }
  return out;
}

// The old deck of a span at the near end and at the far end of the gap: { n, s } lengths.
export function oldDeck(zone) {
  return { n: zone.from - zone.start, s: zone.end - (zone.from + zone.gap) };
}
