// The way of a work, one step at a time (#210): after some tries that did not fit, the red circle marks the next
// right thing, and the big button does the same act. A child who only follows the signs ends each work. Before
// that the child finds the way alone: no sign says a number that the child must find (#63).
// Each function reads the world and gives { id, along?, out? } (the thing or the place of the next act; along: the
// point on a stem; out: the thing comes out of the basket), or null.
import { getEntity, query } from './world/state.js';
import { nextBeat } from './hamlet.js';
import { hasRoom } from './world/systems/work.js';

export const GUIDE_FAILS = 2; // the way shows after so many tries that did not fit
export const GUIDE_HINT = 3; // the level of this help in the event of a try (0: no help)
export const GUIDE_PRESSES = 12; // or after so many presses with no try and nothing new on the place (#215)

const itemsIn = (world, zone) => (zone?.items ?? []).map((id) => getEntity(world, id)).filter((e) => e?.item);
const zoneOf = (world, id) => getEntity(world, `zone:${id}`)?.zone ?? null;
const heapsOf = (world, task) => query(world, 'zone').filter((z) => z.zone.task === task && z.zone.rule === 'heap');

// The things to have on the place so that their sizes make `need`, with as many of `on` as possible: a set of the
// indexes of [...on, ...off], or null.
export function groupFor(on, off, need) {
  const sizes = [...on, ...off];
  // sum > the best choice: { keep (things of `on`), n, list }
  let best = new Map([[0, { keep: 0, n: 0, list: [] }]]);
  sizes.forEach((s, i) => {
    const next = new Map(best);
    for (const [sum, b] of best) {
      const to = sum + s;
      if (to > need) continue;
      const c = { keep: b.keep + (i < on.length ? 1 : 0), n: b.n + 1, list: [...b.list, i] };
      const old = next.get(to);
      if (!old || c.keep > old.keep || (c.keep === old.keep && c.n < old.n)) next.set(to, c);
    }
    best = next;
  });
  return best.has(need) ? new Set(best.get(need).list) : null;
}

// A place with things of unlike sizes (the stones of the cart, the buckets of the flood).
function sumWay(world, task, person, held) {
  const place = query(world, 'zone').find((z) => z.zone.task === task && z.zone.rule === 'exact')?.zone;
  const need = getEntity(world, `zone:${task}`)?.zone.need;
  const heap = heapsOf(world, task)[0];
  if (!place || !need || !heap) return null;
  const on = itemsIn(world, place);
  const off = [...(held ? [held] : []), ...itemsIn(world, heap.zone)];
  const all = [...on, ...off];
  const want = groupFor(on.map((e) => e.item.size), off.map((e) => e.item.size), need);
  if (!want) return null;
  if (held) return { id: want.has(on.length) ? `zone:${place.id}` : heap.id };
  const extra = on.find((e, i) => !want.has(i));
  if (extra) return { id: extra.id };
  const more = all.find((e, i) => i >= on.length && want.has(i));
  return { id: more ? more.id : person };
}

// The basket of bà lang: a bunch too many comes out, a bunch that is missing goes in, and then the basket is hers.
function basketWay(world, task, person, held) {
  const z = zoneOf(world, 'basket');
  if (!z?.need || typeof z.need !== 'object') return null;
  const inIt = itemsIn(world, z);
  const of = (kind) => inIt.filter((e) => e.item.kind === `herb-${kind}`);
  const bed = (kind) => getEntity(world, `zone:bed-${kind}`);
  if (held) {
    const kind = held.item.kind.replace('herb-', '');
    return { id: of(kind).length < (z.need[kind] ?? 0) ? 'zone:basket' : bed(kind)?.id ?? 'zone:basket' };
  }
  for (const kind of z.kinds) if (of(kind).length > z.need[kind]) return { id: 'basket:healer', out: true };
  for (const kind of z.kinds) if (of(kind).length < z.need[kind]) return { id: bed(kind)?.zone.items.at(-1) ?? null };
  return { id: person };
}

const worth = (e) => ({ rodbundle: 10, bigbundle: 100 })[e.item.kind] ?? 1;
const total = (list) => list.reduce((a, e) => a + worth(e), 0);

// The share of the rods (grade 4): each desk gets the same, a bundle that is left opens on the mat of the teacher, and
// the rest goes into the box.
function shareWay(world, task, person, held, plan) {
  const desks = Array.from({ length: plan.k }, (_, i) => zoneOf(world, `desk-${i}`)).filter(Boolean);
  const mat = zoneOf(world, 'mat');
  const box = zoneOf(world, 'box');
  const free = [...itemsIn(world, zoneOf(world, 'rods')), ...itemsIn(world, mat)];
  const lacks = (d) => plan.each - total(itemsIn(world, d));
  const takes = (e) => desks.find((d) => lacks(d) >= worth(e));
  // A bundle that no desk takes opens on the mat; while the mat still has the rods of a bundle, it goes to the heap.
  if (held) return { id: `zone:${takes(held)?.id ?? (held.item.kind !== 'rodbundle' ? box.id : hasRoom(mat, held) ? mat.id : 'rods')}` };
  const over = desks.find((d) => lacks(d) < 0);
  if (over) {
    const on = itemsIn(world, over);
    return { id: (on.find((e) => worth(e) <= -lacks(over)) ?? on.at(-1)).id };
  }
  if (desks.every((d) => lacks(d) === 0)) {
    const left = free.find((e) => e.item.kind !== 'bigbundle');
    return { id: left ? left.id : person };
  }
  if (total(itemsIn(world, box)) > plan.rest) return { id: itemsIn(world, box)[0].id };
  const bundle = free.find((e) => e.item.kind === 'rodbundle');
  const next = (bundle && takes(bundle) ? bundle : null) ?? free.find((e) => worth(e) === 1) ?? bundle;
  return next ? { id: next.id } : null;
}

// The big bundle of grade 5: the table has as much as the teacher asks.
function tableWay(world, task, person, held, plan) {
  const table = zoneOf(world, 'table');
  const rods = zoneOf(world, 'rods');
  const on = itemsIn(world, table);
  const sum = total(on);
  if (held) return { id: sum + worth(held) <= plan.x ? 'zone:table' : 'zone:rods' };
  if (sum > plan.x) return { id: (on.filter((e) => worth(e) <= sum - plan.x).sort((a, b) => worth(b) - worth(a))[0] ?? on.at(-1)).id };
  if (sum === plan.x) return { id: person };
  const off = [...itemsIn(world, rods), ...itemsIn(world, zoneOf(world, 'mat'))];
  const next = off.filter((e) => worth(e) <= plan.x - sum).sort((a, b) => worth(b) - worth(a))[0];
  return next ? { id: next.id } : null;
}

// The marks of the woodcutter: a mark at a wrong ring goes away, a mark that is missing comes, and then the cut.
export function marksOf(plan) {
  const parts = plan.form === 'equal' ? Array.from({ length: plan.parts }, () => plan.length / plan.parts) : plan.want;
  let at = 0;
  return parts.slice(0, -1).map((p) => (at += p));
}
function stemWay(world, task, person, held, plan) {
  const z = getEntity(world, `zone:${task}`).zone;
  if (held) return { id: 'zone:woodpile' };
  if (z.cut) return null;
  // The pieces are cut: they go to the wood pile.
  const sticks = query(world, 'item').find((e) => e.item.task === task && e.item.kind === 'sticks' && !e.hidden && !e.item.zone);
  if (sticks) return { id: sticks.id };
  const want = marksOf(plan);
  const wrong = z.marks.find((m) => !want.includes(m));
  if (wrong !== undefined) return { id: 'stem:woodcutter', along: wrong };
  const more = want.find((m) => !z.marks.includes(m));
  return more !== undefined ? { id: 'stem:woodcutter', along: more } : { id: person };
}

// The equal bundles (grade 3): one band for each bundle that is still to tie, then the rods of one bundle on the mat,
// and then the teacher.
function bandsWay(world, task, person, held, plan) {
  const mat = zoneOf(world, 'mat');
  const row = zoneOf(world, 'bandrow');
  const rods = itemsIn(world, zoneOf(world, 'rods'));
  const on = itemsIn(world, mat);
  if (!mat || !row) return null;
  const bundles = Math.ceil((rods.length + on.length + (held?.item.kind === 'rod' ? 1 : 0)) / plan.g);
  if (held) return held.item.kind === 'band' ? { id: 'zone:bandrow' } : { id: on.length < plan.g ? 'zone:mat' : 'zone:rods' };
  const band = itemsIn(world, zoneOf(world, 'bands')).at(-1);
  if (row.items.length < bundles && band) return { id: band.id };
  if (on.length > plan.g) return { id: on.at(-1).id };
  if (on.length === plan.g) return { id: person };
  return rods.length ? { id: rods.at(-1).id } : { id: person };
}

// The lumps of the iron horse: as many as the smith needs, and then the bellows.
function hearthWay(world, task, person, held) {
  const need = zoneOf(world, task).ore;
  const hearth = zoneOf(world, 'hearth');
  if (!need || !hearth) return null;
  const on = itemsIn(world, hearth);
  const heap = heapsOf(world, task).find((z) => z.zone.accepts === 'ore');
  if (held) return held.item.kind === 'ore' ? { id: on.length < need ? 'hearth:horse' : heap?.id } : null;
  if (on.length > need) return { id: on.at(-1).id };
  if (on.length === need) return { id: 'bellows:horse' };
  const lump = itemsIn(world, heap?.zone).at(-1);
  return lump ? { id: lump.id } : null;
}

// The bar of the smith and of the iron horse: the circle comes with the red, never before it. Before the bar, the
// lumps; and after some bars the water of the trough is warm, and a pail of cold water comes first.
function forgeWay(world, task, person, held) {
  const z = zoneOf(world, task);
  if (task === 'trial-horse' && (z.heat === null || z.heat === undefined)) return hearthWay(world, task, person, held);
  if (z.warmAfter && (zoneOf(world, 'trough')?.warm ?? 0) >= z.warmAfter) {
    const pail = itemsIn(world, zoneOf(world, 'jar')).at(-1);
    return held ? { id: 'zone:trough' } : pail ? { id: pail.id } : null;
  }
  const iron = z.iron ?? 'iron:smith';
  const look = getEntity(world, iron);
  // The guess of the fair test: the pebble goes by the bar that was in the water.
  if (!held && z.test?.guessWait) return { id: z.test.tries.find((q) => q.how === 'water')?.id ?? null };
  // The fair test: one bar into the water, and the other one onto the rack.
  if (!held && z.test && z.test.check == null) return z.test.tries.length === 1 && z.test.tries[0].how === 'water' ? { id: 'rack:smith' } : null;
  if (held || !look || z.heat === null || z.heat === undefined || z.bent || z.demo || z.reheat || z.hammer) return null;
  return (look.color ? look.color === 'cherry' : look.look === 'iron-hot') ? { id: iron } : null;
}

// The drum of the group that jumps next.
function drumWay(world, task) {
  const r = zoneOf(world, task).round;
  // The stick is up already: the drum sounds with the jump.
  if (r?.stick !== undefined) return null;
  const next = r?.dance ? nextBeat(r.dance, r) : null;
  const g = next === null ? 0 : r.groups.findIndex((n) => next % n === 0);
  return { id: `hamlet:drum:${Math.max(0, g)}` };
}

// The next culm of the staffs.
function culmWay(world, task) {
  const z = zoneOf(world, task);
  const i = z.cut || !z.pieces ? -1 : z.pieces.indexOf(null);
  return i < 0 ? null : { id: `culm:staffs:${i}` };
}

const WAYS = { groups: bandsWay, share: shareWay, decimal: tableWay, equal: stemWay, unit: stemWay, equiv: stemWay, unlike: stemWay };

// The next step of the open work `task` (the id of its trial zone), or null: person: the entity of the person of the
// work; held: the thing in the hands of the child, or null.
// The planting (#210): the big bundles that fit, the small ones for the rest, and then the planter. A plot of
// two stakes to choose has its own circles (stepPlots), and the row stakes of a divide plot go to the right count.
function plotWay(world, task, person, held) {
  const p = query(world, 'plantPlot').find((e) => (zoneOf(world, `plant-edge-${e.plantPlot.pid}`)?.items ?? []).length)?.plantPlot ?? query(world, 'plantPlot')[0]?.plantPlot;
  const r = zoneOf(world, task)?.round;
  if (!p || !r || r.anim || p.plot.form === 'choose' || (p.plot.form !== 'divide' && p.done >= p.plot.need)) return null;
  if (p.plot.form === 'divide') {
    const n = itemsIn(world, zoneOf(world, `plant-rows-${p.pid}`)).length;
    const [rows] = p.plot.fact;
    if (held) return { id: n < rows ? `zone:plant-rows-${p.pid}` : `zone:plant-stakes-${p.pid}` };
    if (n === rows) return { id: person };
    const from = itemsIn(world, zoneOf(world, n < rows ? `plant-stakes-${p.pid}` : `plant-rows-${p.pid}`));
    return from.length ? { id: from.at(-1).id } : null;
  }
  const edge = `zone:plant-edge-${p.pid}`;
  const left = p.plot.need - p.done - itemsIn(world, getEntity(world, edge)?.zone).reduce((a, e) => a + e.item.size, 0);
  if (held) return { id: held.item.size <= left ? edge : 'zone:plant-seedbed' };
  if (left <= 0) return { id: person }; // the planter takes the extra ones back
  const next = itemsIn(world, zoneOf(world, 'plant-seedbed')).filter((e) => e.item.size <= left).sort((a, b) => b.item.size - a.item.size)[0];
  return next ? { id: next.id } : { id: person };
}

export function guideWay(world, task, person, held) {
  const tz = getEntity(world, `zone:${task}`)?.zone;
  if (!tz || tz.done) return null;
  const way = tz.event ? sumWay : task === 'trial-healer' ? basketWay : task === 'trial-smith' || task === 'trial-horse' ? forgeWay : task === 'trial-drum' ? drumWay : task === 'trial-staffs' ? culmWay : task === 'trial-plant' ? plotWay : WAYS[tz.plan?.form] ?? null;
  const next = way?.(world, task, person, held, tz.plan) ?? null;
  return next?.id && getEntity(world, next.id) ? next : null;
}
