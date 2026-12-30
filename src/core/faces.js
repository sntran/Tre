// Two faces in each talk (#213): pure rules, no WebGL. In a talk the child sees the face of the person and the
// face of the hero, side by side on the screen. A figure is a box on the ground (a radius r and a height h in
// blocks, src/core/world/sight.js); on the screen it is a rectangle. Points are in half blocks, as in the world.
import { ELEVATION } from './world/sight.js';

export const FACES = Object.freeze({
  most: 0.08, // the largest part of a figure that the other one covers
  apart: [3.4, 4, 4.8, 5.6], // half blocks between the two on the screen, the nearest first
  deep: [0, 1, -1, 2, -2], // half blocks that the hero stands in front of the person (more) or behind
  near: 9, // half blocks: the hero and the person of a talk
  turn: (35 / 180) * Math.PI, // how much each face turns from the other person to the camera
  speed: 9, // half blocks a second: the step to the side
  time: 0.45, // seconds, at most
  room: 10, // half blocks: how far a third figure goes to make room
});

// The rectangle of a figure on the screen, in blocks: { x0, x1, y0, y1 } (y up), and its depth (more: nearer
// to the camera). az: the turn of the camera around the vertical.
export function onScreen(p, size, az, elevation = ELEVATION) {
  const x = p.x / 2;
  const z = p.z / 2;
  const depth = x * Math.sin(az) + z * Math.cos(az);
  const at = { x: x * Math.cos(az) - z * Math.sin(az), y: ((p.y ?? 0) / 2) * Math.cos(elevation) - depth * Math.sin(elevation) };
  // A box seen across its corner is wider: half its width is r (|cos| + |sin|).
  const half = size.r * (Math.abs(Math.cos(az)) + Math.abs(Math.sin(az)));
  return { x0: at.x - half, x1: at.x + half, y0: at.y - half * Math.sin(elevation), y1: at.y + size.h * Math.cos(elevation) + half * Math.sin(elevation), depth };
}

// The part (0 to 1) of the figure b that the figure a covers on the screen.
export function coverOn(a, b) {
  if (a.depth <= b.depth) return 0;
  const w = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0);
  const h = Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0);
  return w > 0 && h > 0 ? (w * h) / ((b.x1 - b.x0) * (b.y1 - b.y0)) : 0;
}

// The larger part that the two figures share on the screen, as a part of one of them: hero, person:
// { x, y, z, size }. Two people at one depth who touch are too near also.
export function hidden(hero, person, az, elevation = ELEVATION) {
  const [h, q] = [onScreen(hero, hero.size, az, elevation), onScreen(person, person.size, az, elevation)];
  return Math.max(coverOn({ ...h, depth: q.depth + 1 }, q), coverOn({ ...q, depth: h.depth + 1 }, h));
}

// Does the hero hide one of these people?
export const hidesOne = (hero, others, az, elevation = ELEVATION) => others.some((o) => coverOn(onScreen(hero, hero.size, az, elevation), onScreen(o, o.size, az, elevation)) > FACES.most);

// The spot of the hero beside the person, on the side of the screen where the hero already is, or null when no
// spot is free. free(q): the ground there is open. ground(q): its height in half blocks. others: the people that the
// line names (the row of the five helpers): the hero does not hide them.
export function faceSpot(hero, person, az, { free, ground = () => person.y, elevation = ELEVATION, others = [] }) {
  const right = { x: Math.cos(az), z: -Math.sin(az) };
  const front = { x: Math.sin(az), z: Math.cos(az) };
  const side = (hero.x - person.x) * right.x + (hero.z - person.z) * right.z >= 0 ? 1 : -1;
  const wide = hero.size.r + person.size.r - 1.1; // a rider and a large person need more room
  let best = null;
  for (const s of [side, -side]) for (const k of FACES.apart) for (const d of FACES.deep) {
    const off = (k + wide * 2) * s;
    const q = { x: person.x + right.x * off + front.x * d, z: person.z + right.z * off + front.z * d };
    q.y = ground(q);
    if (!free(q) || hidden({ ...q, size: hero.size }, person, az, elevation) > FACES.most || hidesOne({ ...q, size: hero.size }, others, az, elevation)) continue;
    const far = Math.hypot(q.x - hero.x, q.z - hero.z) + (s === side ? 0 : 2);
    if (!best || far < best.far) best = { ...q, far };
  }
  return best && { x: best.x, y: best.y, z: best.z };
}

// Is a figure inside another one (#216: "I am sitting inside the gray animal")? Half blocks on the ground. A person
// is a circle (body: half its width, wider for a person who lies); Nghé is long: a line from her back to her nose
// with a width.
const BODY = 0.75; // half blocks: half the width of a body
const LONG = [-1, -0.4, 0.3, 1, 1.7]; // half blocks: the points of Nghé from her back to her nose
export function insideOf(a, b) {
  const line = (f) => (f.long ? LONG.map((d) => ({ x: f.x + Math.sin(f.facing ?? 0) * d, z: f.z + Math.cos(f.facing ?? 0) * d })) : [f]);
  const wide = (a.body ?? BODY) + (b.body ?? BODY);
  return line(a).some((p) => line(b).some((q) => Math.hypot(p.x - q.x, p.z - q.z) < wide));
}
// Two figures of a talk are too near: one is inside the other, or one hides more than a small part of the other.
export const tooNear = (a, b, az, elevation = ELEVATION) => insideOf(a, b) || hidden(a, b, az, elevation) > FACES.most;

// Room for each figure of a talk (#216): the figures in `fixed` stay, and each figure of `moving` (the first one
// first) that is too near to a figure with a place goes to the nearest free spot. free(q, f): the ground there is
// open for f. loose(q, f): the same with fewer wishes, for a figure that finds no spot. Return [{ id, x, y, z }] of the
// figures that move.
export function spaceFor(fixed, moving, az, { free, loose = null, ground, elevation = ELEVATION }) {
  const placed = [...fixed];
  const out = [];
  for (const f of moving) {
    const clear = (q) => placed.every((g) => !tooNear(q, g, az, elevation));
    let at = f;
    if (!clear(f)) {
      for (const open of [free, loose]) for (let r = 1; open && r <= FACES.room && at === f; r += 0.75) for (let i = 0; i < 16 && at === f; i++) {
        const q = { ...f, x: f.x + Math.sin((i * Math.PI) / 8) * r, z: f.z + Math.cos((i * Math.PI) / 8) * r };
        q.y = ground(q);
        if (open(q, f) && clear(q)) at = q;
      }
      if (at !== f) out.push({ id: f.id, x: at.x, y: at.y, z: at.z });
    }
    placed.push(at);
  }
  return out;
}

// The way that a person at p looks in a talk with a person at q: to q, and a little to the camera, so that the
// child sees the face. When q is right behind or in front on the screen, the face goes to the camera side.
export function faceTo(p, q, az) {
  const across = (q.x - p.x) * Math.cos(az) - (q.z - p.z) * Math.sin(az);
  const s = across >= 0 ? 1 : -1;
  const a = Math.cos(FACES.turn) * s;
  const b = Math.sin(FACES.turn);
  return Math.atan2(Math.cos(az) * a + Math.sin(az) * b, -Math.sin(az) * a + Math.cos(az) * b);
}
