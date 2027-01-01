// Movement: an entity with an intent walks or runs in that direction, with collision against
// blocked cells and cliffs, and stands on the ground. People and enemies (solid) push it away a
// little, like round walls. While the world waits (a dialogue), nothing walks. On the back of
// Nghé (riding) the hero is faster. motion.idle counts the seconds that the hero stands still.
// A hero who falls into the water (fall) does not walk: the place system moves the hero. A jump
// (src/core/world/jump.js) goes in an arc from its start to its end, after a short crouch; a
// jump into the gap of a task ends in the water (a fall).
// Each step sends the event "step" with the ground under the foot (grass, wood, or water). A heavy
// thing in the hands (item.pace, such as a tray of five bowls) makes the walk slower, and so does
// the mist of the land of a later era.
export const WRITES = ['position', 'motion', 'jump', 'fall', 'events'];

import { query, getEntity } from '../state.js';
import { stepBody, moveCircle, collides, MOVE } from '../move.js';
import { arcAt } from '../jump.js';

export const RIDE_SPEED = 1.35; // the speed factor on the back of Nghé
// On a long ride on the back of Nghé, she runs (#155: the ride to Trâu Sơn took more than a minute,
// and the night came on the way): while the rest of the route is longer than GALLOP_FROM.
export const GALLOP = 4.4; // the speed factor of a long ride
const GALLOP_FROM = 80; // half blocks of the route that is left (a long ride, not a walk in the village)
// On a long way with the stick (#201), Nghé runs too, a little slower, so that the child can steer her.
export const STICK_GALLOP = 3;
export const RUSH = 1.25; // the speed factor of the two seconds after a press on the big button (#201)
const STRIDE = 2.4; // half blocks between two steps
const MIST_SLOW = 0.6; // the most that the mist takes from the speed

// Is the rest of the route of the entity longer than GALLOP_FROM (half blocks)? A far walk goes in
// legs: route.left is the way from the end of this leg to the goal (#196: she slowed down at each leg).
function longRoute(e) {
  const pts = e.route?.points;
  if (!pts?.length) return false;
  let d = e.route.left ?? 0;
  let a = e.position;
  for (const q of pts) {
    d += Math.hypot(q.x - a.x, q.z - a.z);
    if (d > GALLOP_FROM) return true;
    a = q;
  }
  return false;
}

// The stick pushes against a tree, a rock, or a post (#201: a push of eight seconds against a see-through
// tree moved the hero three half blocks): the walker goes around it. A thing wider than AROUND.wide is a
// wall: the walker slides along it, as before. Cells and seconds.
export const AROUND = Object.freeze({ wide: 3, after: 0.1, slow: 0.35, most: 1.5, ahead: [0.5, 1] });
const free = (x, y, near, solids) => !collides(x, y, MOVE.radius, near.isBlocked) && !solids.some((s) => (s.solid.rect
  ? x * 2 > s.solid.rect.x0 - 1 && x * 2 < s.solid.rect.x1 + 1 && y * 2 > s.solid.rect.z0 - 1 && y * 2 < s.solid.rect.z1 + 1
  : Math.hypot(s.position.x / 2 - x, s.position.z / 2 - y) < s.solid.r / 2 + 0.05));
// Is the way ahead free from a place, in a direction?
const ahead = (x, y, d, near, solids) => AROUND.ahead.every((k) => free(x + d.x * k, y + d.y * k, near, solids));
// The side of the shorter way around the thing in front: 1 or -1, or 0 for a wall.
export function sideOf(x, y, d, near, solids = []) {
  const shut = { 1: false, [-1]: false };
  for (let k = 0.5; k <= AROUND.wide; k += 0.5) {
    for (const side of [1, -1]) {
      const q = { x: x - d.y * side * k, y: y + d.x * side * k };
      shut[side] ||= !free(q.x, q.y, near, solids);
      if (!shut[side] && ahead(q.x, q.y, d, near, solids)) return side;
    }
  }
  return 0;
}

// The speed factor of the thing in the hands (1 for a light thing or empty hands).
function paceOf(world, e) {
  const held = e.hands?.holds ? getEntity(world, e.hands.holds) : null;
  return held?.item?.pace ?? 1;
}

export function move(world, dt, rng, env) {
  const solids = query(world, 'solid', 'position');
  for (const e of query(world, 'position', 'motion')) {
    if (e.jump && !e.fall) {
      jumpStep(world, e, dt, env);
      continue;
    }
    if (e.follow || e.steer || e.fall || (!e.control && !e.intent)) continue;
    const p = e.position;
    const m = e.motion;
    const i = world.paused ? null : e.intent;
    // The helpers work in map cells: one cell is 2 half blocks.
    // In the mist of the land of a later era the walk is slow, slower the deeper it goes.
    const mist = Math.min(MIST_SLOW, (env.mistAt?.(p.x / 2, p.z / 2) ?? 0) * 0.15);
    if (e.rush > 0) e.rush = Math.max(0, e.rush - dt);
    const ride = e.riding ? (longRoute(e) ? GALLOP : e.gallop ? STICK_GALLOP : RIDE_SPEED) * (e.rush > 0 ? RUSH : 1) : 1;
    const body = { x: p.x / 2, y: p.z / 2, vx: m.vx / 2, vy: m.vz / 2, facing: p.facing, speedFactor: ride * paceOf(world, e) * (1 - mist) };
    // The way around a thing (AROUND), only for a push of the stick: a route has its own way.
    const push = i && !e.route && e.control && (i.strength ?? 1) > 0.3 && Math.hypot(i.dx, i.dz) > 0 ? { x: i.dx / Math.hypot(i.dx, i.dz), y: i.dz / Math.hypot(i.dx, i.dz) } : null;
    const block = push ? solids.filter((s) => s !== e && !s.hidden && !(e.riding && (s.pushable || s.passes)) && s.id !== e.riding && Math.hypot(s.position.x - p.x, s.position.z - p.z) < 12) : [];
    if (!push) delete m.around;
    if (m.around && ((m.around.t += dt) > AROUND.most || ahead(body.x, body.y, push, env.near(body.x, body.y), block))) delete m.around;
    const from = { x: body.x, y: body.y };
    const go = m.around ? { dx: push.x * 0.2 - push.y * m.around.side, dy: push.y * 0.2 + push.x * m.around.side } : { dx: i?.dx, dy: i?.dz };
    stepBody(body, i ? { ...go, strength: i.strength, run: i.run } : { dx: 0, dy: 0, strength: 0 }, dt, env.near(body.x, body.y));
    for (const s of solids) {
      // A hidden thing (the rice cakes of Tết on another day) is not there: it does not block (#54).
      if (s === e || s.hidden || (e.riding && (s.pushable || s.passes))) continue;
      // A person who walks to a gathering does not push a child who stands still (#236: the elder pushed the child behind
      // the messenger, and the talk began there). The row of the helpers does: the child
      // stands before the row, and not in it.
      if (s.gathered && !s.gathered.row && !i && !body.speed) continue;
      if (s.solid.rect) {
        pushOutOfRect(body, s.solid.rect, env);
        continue;
      }
      const dx = body.x - s.position.x / 2;
      const dy = body.y - s.position.z / 2;
      const d = Math.hypot(dx, dy);
      const r = s.solid.r / 2;
      if (d >= r || d < 1e-6) continue;
      const k = (r - d) / d;
      const out = moveCircle(body, dx * k, dy * k, MOVE.radius, env.near(body.x, body.y).isBlocked);
      body.x = out.x;
      body.y = out.y;
    }
    if (push && !m.around) {
      const on = ((body.x - from.x) * push.x + (body.y - from.y) * push.y) / Math.max(1e-6, MOVE.walk * (i.strength ?? 1) * dt);
      m.block = on < AROUND.slow && body.speedFactor > 0.3 ? (m.block ?? 0) + dt : 0;
      if (m.block > AROUND.after) {
        // On foot, a thing that Nghé can push (the cart) stops the hero: the child must find Nghé.
        const cart = block.some((s) => s.pushable && !free(body.x + push.x * 0.5, body.y + push.y * 0.5, env.near(body.x, body.y), [s]));
        const side = cart ? 0 : sideOf(body.x, body.y, push, env.near(body.x, body.y), block);
        if (side) m.around = { side, t: 0 };
        m.block = 0;
      }
    } else if (!push) m.block = 0;
    p.x = body.x * 2;
    p.z = body.y * 2;
    p.facing = body.facing;
    p.y = env.groundY(body.x, body.y);
    m.vx = body.vx * 2;
    m.vz = body.vy * 2;
    m.speed = body.speed * 2;
    m.shallow = Boolean(body.shallow);
    m.wade = Boolean(body.wade);
    m.idle = m.speed < 0.2 ? (m.idle ?? 0) + dt : 0;
    m.stride = (m.stride ?? 0) + m.speed * dt;
    if (m.stride > STRIDE) {
      m.stride = 0;
      const ground = env.groundAt?.(p.x, p.z);
      world.events.push({ type: 'step', id: e.id, sound: ground === 'shallow' || ground === 'surf' || ground === 'water' ? 'step-water' : ground === 'bridge' || ground === 'bamboo' ? 'step-wood' : 'step-grass' });
    }
  }
}

// A solid box of a thing of a task (a trough, a heap; rect in half blocks): the body goes out of it
// on the shortest way, as out of a wall.
function pushOutOfRect(body, rect, env) {
  const r = MOVE.radius;
  const x0 = rect.x0 / 2 - r;
  const x1 = rect.x1 / 2 + r;
  const z0 = rect.z0 / 2 - r;
  const z1 = rect.z1 / 2 + r;
  if (body.x <= x0 || body.x >= x1 || body.y <= z0 || body.y >= z1) return;
  const ways = [[x0 - body.x, 0], [x1 - body.x, 0], [0, z0 - body.y], [0, z1 - body.y]];
  const [dx, dy] = ways.sort((a, b) => Math.abs(a[0] + a[1]) - Math.abs(b[0] + b[1]))[0];
  const out = moveCircle(body, dx * 1.001, dy * 1.001, r, env.near(body.x, body.y).isBlocked);
  body.x = out.x;
  body.y = out.y;
}

// One step of a jump: the crouch, then the arc. At the end: the landing (a puff of dust, or a
// splash in shallow water), or the water of the gap of a task (the fall of the place system).
function jumpStep(world, e, dt, env) {
  const j = e.jump;
  const p = e.position;
  Object.assign(e.motion, { vx: 0, vz: 0, speed: 0 });
  if (world.paused) return;
  if (j.crouch > 0) {
    j.crouch -= dt;
    return;
  }
  j.t += dt;
  const k = Math.min(1, j.t / j.time);
  const groundTo = env.groundY(j.to.x / 2, j.to.z / 2);
  p.x = j.from.x + (j.to.x - j.from.x) * k;
  p.z = j.from.z + (j.to.z - j.from.z) * k;
  p.y = j.from.y + (groundTo - j.from.y) * k + arcAt(j.top, k);
  if (k < 1) return;
  delete e.jump;
  if (j.fall) {
    e.fall = { t: 0, x: p.x, z: p.z, y: p.y, water: j.fall.water ?? 2, time: j.fall.time ?? 1.2, out: { ...j.fall.out }, zone: j.fall.zone };
    world.events.push({ type: 'tip', id: e.id, jump: true, sound: 'creak' });
    return;
  }
  p.y = groundTo;
  world.events.push({ type: 'land', id: e.id, at: { x: p.x, z: p.z }, sound: j.splash ? 'step-water' : 'step-grass' });
  if (j.splash) world.events.push({ type: 'splash', id: e.id, sound: 'splash' });
}
