// Routes: an entity with a route walks from point to point (a walk to a tapped place, a person,
// or a thing). At the end it sends the event "arrived" with the token of the route. A person in
// the way: the walker steps around. When it cannot move for some time, the route stops with
// "stuck".
export const WRITES = ['route', 'intent', 'events'];

import { query } from '../state.js';
import { inputToward } from '../move.js';

export const ROUTE = Object.freeze({ reach: 0.6, stuck: 0.6, runAfter: 10, clear: 2.5, place: 0.5, placeFor: 1.5, gain: 0.5, gainFor: 4 }); // half blocks, seconds, points, half blocks, half blocks, seconds, half blocks, seconds
const SLIDE = 0.95; // half blocks: the margin of a box of a thing of a task for the walk around it (the walker's radius)
const BODY = 0.85; // half blocks: a little less than the radius of the walker, who can touch a box
const GRAZE = 0.1; // half blocks: a point beside the box, a little in its margin
const TURN = 0.2; // seconds: a walker who stands still so long at a box looks for the open side

export function route(world, dt) {
  for (const e of query(world, 'route', 'position')) {
    const r = e.route;
    const p = e.position;
    // Stuck: the entity did not move in the last steps.
    if (r.last && Math.hypot(p.x - r.last.x, p.z - r.last.z) < 2e-3) r.still += dt;
    else r.still = 0;
    r.last = { x: p.x, z: p.z };
    const end = (type) => {
      // A walk that is stuck tells the next points of its way (the walker plans around them).
      world.events.push({ type, id: e.id, token: r.token, ...(type === 'stuck' ? { ahead: r.points.slice(0, 2).map((q) => ({ x: q.x, z: q.z })) } : {}) });
      delete e.route;
      delete e.intent;
    };
    // It moves, and stays at one place: a walk against a person shakes from side to side (#196: the
    // hero walked against Gióng for a hundred seconds at the end of the way to Sóc Sơn).
    if (!world.paused) {
      if (r.place && Math.hypot(p.x - r.place.x, p.z - r.place.z) < ROUTE.place) r.place.t += dt;
      else r.place = { x: p.x, z: p.z, t: 0 };
    }
    // It moves in a larger ring and comes no nearer (#241: the hero went to and fro between the mat and the heap of the rods
    // without end, and each press waited for the end of this walk).
    const left = r.points.length ? Math.hypot(r.points[0].x - p.x, r.points[0].z - p.z) : 0;
    if (!r.gain || r.gain.n !== r.points.length || left < r.gain.d - ROUTE.gain) r.gain = { n: r.points.length, d: left, t: 0 };
    else if (!world.paused) r.gain.t += dt;
    if (r.still > ROUTE.stuck || r.place?.t > ROUTE.placeFor || r.gain.t > ROUTE.gainFor) {
      end('stuck');
      continue;
    }
    if (r.near && Math.hypot(r.near.x - p.x, r.near.z - p.z) <= r.near.d) {
      end('arrived');
      continue;
    }
    // A fast walker (Nghé on a long ride, #155) passes more than the reach of a point in one step:
    // the reach grows with the step, so that the walker does not turn back to a point behind it.
    const reach = Math.max(ROUTE.reach, (e.motion?.speed ?? 0) * dt * 1.5);
    while (r.points.length && Math.hypot(r.points[0].x - p.x, r.points[0].z - p.z) < reach) r.points.shift();
    if (!r.points.length) {
      end('arrived');
      continue;
    }
    // A point of the way where a person stands cannot be reached: go on to the point after it.
    while (r.points.length > 1 && underPerson(world, e, r.points[0])) r.points.shift();
    const next = r.points[0];
    const i = inputToward({ x: p.x / 2, y: p.z / 2 }, { x: next.x / 2, y: next.z / 2 }, { run: r.points.length > ROUTE.runAfter, stop: 0.05 });
    // The step around a person can push the walker against the corner of a closed cell on the other side (#215: at the
    // flood the hero stood between the farmer and the ditch, and no press moved the hero). A walker who stands still
    // there goes straight to the next point.
    if (r.still > TURN && r.straight === undefined) r.straight = r.points.length;
    if (r.straight > r.points.length) delete r.straight;
    const way = slide(world, e, r.straight ? { dx: i.dx, dz: i.dy } : around(world, e, i.dx, i.dy, next), next);
    e.intent = { dx: way.dx, dz: way.dz, strength: i.strength, run: i.run };
  }
}

// Is a point under a person (in the round body of a solid thing), or in the box of a solid thing
// of a task (a trough, a heap)?
function underPerson(world, e, q) {
  return query(world, 'solid', 'position').some((s) => {
    if (s === e || s.hidden || (e.riding && s.passes)) return false;
    const b = s.solid.rect;
    if (b) return q.x > b.x0 - 0.8 && q.x < b.x1 + 0.8 && q.z > b.z0 - 0.8 && q.z < b.z1 + 0.8;
    return Math.hypot(s.position.x - q.x, s.position.z - q.z) < s.solid.r + 0.8;
  });
}

// A person stands in the way: the walker steps to the side of the person that is nearer to the
// next point, and so walks around, as a child walks around a grown-up. dx, dz: the direction to
// the next point.
function around(world, e, dx, dz, next) {
  let ax = dx;
  let az = dz;
  const p = e.position;
  for (const s of query(world, 'solid', 'position')) {
    // A box of a thing of a task does not walk: the route goes to its edge. A thing that stands
    // still (a pot, a cart) is in the path of the walk already: no step around it, which in a
    // narrow way pushes the walker into a wall (#53).
    if (s === e || s.hidden || s.solid.rect || (e.riding && s.passes)) continue;
    if (!s.person && !((s.motion?.speed ?? 0) > 0.05)) continue;
    const sx = s.position.x - p.x;
    const sz = s.position.z - p.z;
    const d = Math.hypot(sx, sz);
    const r = s.solid.r + ROUTE.clear;
    if (d > r || d < 1e-6) continue;
    // Only a person ahead, not one behind or far to the side.
    if ((sx * dx + sz * dz) / d < 0.3) continue;
    const tx = -sz / d;
    const tz = sx / d;
    const side = tx * (next.x - p.x) + tz * (next.z - p.z) >= 0 ? 1 : -1;
    const w = 2 * (1 - d / r) + 0.5;
    ax += tx * side * w;
    az += tz * side * w;
  }
  const n = Math.hypot(ax, az) || 1;
  return { dx: ax / n, dz: az / n };
}

// A box of a thing of a task (a trough, a heap) in the way: the walker goes along its side to the
// corner that is nearer to the next point, and so walks around it. When it stands still there (#203: in the
// corner between the trough and the jar of the smith, the hero pushed against the jar), it chooses the open
// side one time in a walk, and keeps it to the end of that side of the box.
function slide(world, e, way, next) {
  const p = e.position;
  const r = e.route;
  const boxes = query(world, 'solid', 'position').filter((s) => s.solid.rect && s !== e && !s.hidden);
  // Does a box other than s close the next stride in the direction dx, dz?
  const closed = (s, dx, dz) => boxes.some(({ id, solid: { rect: b } }) => id !== s.id
    && p.x + dx > b.x0 - BODY && p.x + dx < b.x1 + BODY && p.z + dz > b.z0 - BODY && p.z + dz < b.z1 + BODY);
  for (const s of boxes) {
    const b = s.solid.rect;
    // A walker who stands still can touch the box: then it is beside the box, not in it.
    const m = (r.still > TURN && !r.turn) || r.turn?.id === s.id ? BODY : SLIDE;
    const x0 = b.x0 - m;
    const x1 = b.x1 + m;
    const z0 = b.z0 - m;
    const z1 = b.z1 + m;
    // The point one stride ahead: is it in the box (and the walker not)?
    const ax = p.x + way.dx * 0.5;
    const az = p.z + way.dz * 0.5;
    if (ax <= x0 || ax >= x1 || az <= z0 || az >= z1) continue;
    if (p.x > x0 && p.x < x1 && p.z > z0 && p.z < z1) continue;
    // At the west or east side, the walker goes along it to the north or south corner; at the north or
    // south side, to the west or east corner.
    const side = p.x <= x0 ? 'west' : p.x >= x1 ? 'east' : p.z <= z0 ? 'north' : 'south';
    const [at, to, c0, c1] = side === 'west' || side === 'east' ? [p.z, next.z, z0, z1] : [p.x, next.x, x0, x1];
    const go = (d) => (side === 'west' || side === 'east' ? { dx: 0, dz: d } : { dx: d, dz: 0 });
    // The next point is at the same side, beside the box: along the side to it, and not to a corner (#237: the hero went
    // to and fro at the corner of a bed of herbs, the walk to the healer stopped there, and the press was lost).
    const same = { west: next.x <= x0 + GRAZE, east: next.x >= x1 - GRAZE, north: next.z <= z0 + GRAZE, south: next.z >= z1 - GRAZE }[side];
    if (same && to > c0 && to < c1 && !r.turn) return go(Math.sign(to - at) || 1);
    const corner = Math.abs(to - c0) + Math.abs(at - c0) < Math.abs(to - c1) + Math.abs(at - c1) ? c0 - 0.3 : c1 + 0.3;
    const near = Math.sign(corner - at) || 1;
    if (r.still > TURN && !r.turn) r.turn = { id: s.id, side, d: closed(s, go(near).dx, go(near).dz) ? -near : near };
    return go(r.turn?.id === s.id && r.turn.side === side ? r.turn.d : near);
  }
  return way;
}
