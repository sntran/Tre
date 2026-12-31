// The ground of a small event of a day (#230). A child looked for trays of stones that lay behind the edge of a bank,
// and two of them were inside the ground. So the heap of an event lies on flat ground, as high as its person, in the
// view of a phone when the child talks to the person, and with nothing in front of it.
//
// deps (all in cells of the map): walkable(x, y), type(x, y), height(x, y) (the top of the ground of a point, half
// blocks), covers(point) (does a thing stand in front of a point of the ground, { x, y, z } in half blocks), az()
// (the angle of the view).
import { VIEW, viewSize, inView, REF } from '../world/view.js';

const SAME = 0.05; // half blocks: two heights that are the same
const FRONT = 6; // cells toward the camera where higher ground can hide a heap
const EDGE = 0.08; // the part of the screen at each side where a finger does not find a thing
export const HEAP_ROOM = 1; // cells around the middle of a heap
const FAR = 12; // cells from the spot to the last try for a heap
const WORK_FAR = 5; // cells from the spot to the work
const STANDS = 40; // the places for the person that the search tries

export function createEventGround(deps) {
  const free = (x, y) => deps.walkable(x, y) && deps.type(x, y) !== 'shallow';
  const h = (x, y) => deps.height(x, y);
  // The height of the ground when the cell and the cells around it are open and have one height, or null.
  function level(q, room = HEAP_ROOM) {
    const y = h(q.x, q.y);
    for (let dy = -room; dy <= room; dy++) for (let dx = -room; dx <= room; dx++) {
      if (!free(Math.floor(q.x) + dx, Math.floor(q.y) + dy) || Math.abs(h(q.x + dx, q.y + dy) - y) > SAME) return null;
    }
    return y;
  }
  // Is there nothing between the camera and a heap: no higher ground, and no thing?
  function clear(q) {
    const y = h(q.x, q.y);
    const az = deps.az();
    for (let d = 1; d <= FRONT; d++) if (h(q.x + Math.sin(az) * d, q.y + Math.cos(az) * d) - y > d * 2 * Math.tan(VIEW.elevation) * 0.5) return false;
    return !deps.covers({ x: q.x * 2, y, z: q.y * 2 });
  }
  // Is a heap on the screen of a phone while the child stands at another place?
  function seen(q, from) {
    const size = viewSize(REF.width, REF.height);
    const box = { x0: q.x - 0.5, x1: q.x + 0.5, y0: h(q.x, q.y) / 2, y1: h(q.x, q.y) / 2 + 0.5, z0: q.y - 0.5, z1: q.y + 0.5 };
    return inView(box, { x: from.x, y: h(from.x, from.y) / 2, z: from.y }, { az: deps.az(), size: { w: size.w * (1 - 2 * EDGE), h: size.h * (1 - 2 * EDGE) } });
  }
  // Is a point a good place for a heap of the person at `from`?
  const good = (q, from) => {
    const y = level(q);
    return y !== null && Math.abs(y - h(from.x, from.y)) <= SAME && seen(q, from) && clear(q);
  };
  // The cells from min to max cells from a point.
  function around([x, y], min, max) {
    const out = [];
    for (let dy = -max; dy <= max; dy++) for (let dx = -max; dx <= max; dx++) {
      const d = Math.hypot(dx, dy);
      if (d >= min && d <= max) out.push({ x: Math.floor(x) + dx + 0.5, y: Math.floor(y) + dy + 0.5 });
    }
    return out;
  }
  const gap = (q, at) => Math.hypot(q.x - at[0] - 0.5, q.y - at[1] - 0.5);
  const away = (q, taken, d = 2.5) => !taken.some((t) => Math.hypot(t.x - q.x, t.y - q.y) < d);
  // A place for the heap of a person who stands at `from`, from min to max cells from the spot, or null.
  function heap(at, from, rng, taken, min = 4, max = 7) {
    for (const [a, b] of [[min, max], [2, FAR]]) {
      const cells = around(at, a, b).filter((q) => away(q, taken) && good(q, from));
      if (cells.length) return rng.pick(cells);
    }
    return null;
  }
  // The three places of an event at a spot: { work (the hole, the ditch), stand (the person), pile (the heap) }, or
  // null when the ground of the spot has no place for them. The work is at the spot, or on the nearest open cell (the
  // spot of a field is in the rice).
  function places(at, rng, others = []) {
    const work = around(at, 0, WORK_FAR).filter((q) => away(q, others, 1.5) && level(q, 0) !== null).sort((p, q) => gap(p, at) - gap(q, at))[0];
    if (!work) return null;
    const y = h(work.x, work.y);
    for (const [a, b] of [[2, 5], [1, 6]]) {
      const stands = rng.shuffle(around(at, a, b).filter((q) => away(q, others) && away(q, [work], 1.5) && Math.abs(h(q.x, q.y) - y) <= SAME && level(q, a === 2 ? 1 : 0) !== null));
      for (const stand of stands.slice(0, STANDS)) {
        const pile = heap(at, stand, rng, [work, stand, ...others]);
        if (pile) return { work, stand, pile };
      }
    }
    return null;
  }
  return { height: h, level, clear, seen, good, heap, places };
}
