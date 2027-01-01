// The fade of the things in front of the hero: pure rules, no WebGL. The renderer
// (src/render/voxel.js) keeps one fade for each object of the terrain and draws it as a stipple.
// A thing fades when the line of sight from the hero to the camera goes through its blocks (#53:
// not only through its box); it comes back when the line leaves it. The fade snaps to exactly 0 and 1 at the ends, so that a thing that was
// in front once keeps no dots.

// Under this fade a thing draws whole: an object that only touches the edge of the line of sight
// gets no light scatter of dots.
export const FADE_MIN = 0.3;
// The look of a full fade (#53): the part of the dots of the faces that goes (the rest stays, a
// soft see-through shape), and the part of the outline that goes (no hard lines of wire).
export const FADE_HOLES = 0.6;
export const FADE_OUTLINE = 0.65;
const SPEED = 8; // a fade goes most of the way in about one eighth of a second
const SNAP = 0.02;

// The direction from the target to the camera, for the turn of the camera (az) and its elevation.
export const toCamera = (az, elevation) => ({ x: Math.cos(elevation) * Math.sin(az), y: Math.sin(elevation), z: Math.cos(elevation) * Math.cos(az) });

// Does the ray from o in the direction d cross the box b (world units)? From 0.3 to 80 units, so
// that a thing at the feet of the hero does not count. It makes no lists: each frame asks it hundreds of times (#226).
export function rayHits(b, o, d) {
  let t0 = 0.3;
  let t1 = 80;
  for (let k = 0; k < 3; k++) {
    const lo = k === 0 ? b.x0 : k === 1 ? b.y0 : b.z0;
    const hi = k === 0 ? b.x1 : k === 1 ? b.y1 : b.z1;
    const oo = k === 0 ? o.x : k === 1 ? o.y : o.z;
    const dd = k === 0 ? d.x : k === 1 ? d.y : d.z;
    if (Math.abs(dd) < 1e-9) {
      if (oo < lo || oo > hi) return false;
      continue;
    }
    const a = (lo - oo) / dd;
    const c = (hi - oo) / dd;
    t0 = Math.max(t0, Math.min(a, c));
    t1 = Math.min(t1, Math.max(a, c));
    if (t0 > t1) return false;
  }
  return true;
}

// The points of the hero that the camera must see: the feet, the head, and the two sides (so that
// a thing near the line of sight fades too). hero: { x, y, z } (world units, y at the feet).
export function heroPoints(hero, az) {
  const rx = Math.cos(az) * 0.9;
  const rz = -Math.sin(az) * 0.9;
  return [
    { x: hero.x, y: hero.y + 0.4, z: hero.z },
    { x: hero.x, y: hero.y + 2.4, z: hero.z },
    { x: hero.x + rx, y: hero.y + 1.2, z: hero.z + rz },
    { x: hero.x - rx, y: hero.y + 1.2, z: hero.z - rz },
  ];
}

// Is a box in front of the hero (the line of sight from one of its points crosses the box)?
export function inFront(box, hero, az, elevation) {
  const d = toCamera(az, elevation);
  return heroPoints(hero, az).some((p) => rayHits(box, p, d));
}

// Does a building hide the hero: does the line of sight from the feet, the body, or the head of
// the hero to the camera go through a block or the roof of the building (not only through its box,
// which takes the air around a roof and the yard, #53)? hits(x, y, z): is a point (world units) in
// the building. A sample each quarter of a unit, in the box.
const SIGHT = [0.4, 1.2, 2.2];
export function hidesHero(box, hero, az, elevation, hits) {
  const d = toCamera(az, elevation);
  for (const h of SIGHT) {
    const o = { x: hero.x, y: hero.y + h, z: hero.z };
    const span = rayRange(box, o, d);
    if (!span) continue;
    for (let t = span[0]; t <= span[1]; t += 0.25) {
      if (hits(o.x + d.x * t, o.y + d.y * t, o.z + d.z * t)) return true;
    }
  }
  return false;
}

// The part of the ray (from 0.3 to 80 units) in a box: [t0, t1], or null.
function rayRange(b, o, d) {
  let t0 = 0.3;
  let t1 = 80;
  for (const [lo, hi, oo, dd] of [[b.x0, b.x1, o.x, d.x], [b.y0, b.y1, o.y, d.y], [b.z0, b.z1, o.z, d.z]]) {
    if (Math.abs(dd) < 1e-9) {
      if (oo < lo || oo > hi) return null;
      continue;
    }
    let a = (lo - oo) / dd;
    let c = (hi - oo) / dd;
    if (a > c) [a, c] = [c, a];
    t0 = Math.max(t0, a);
    t1 = Math.min(t1, c);
    if (t0 > t1) return null;
  }
  return [t0, t1];
}

// What a thing of the terrain does for the points that the child must see: { hit, full, local }.
// points: the hero first, then the points of the work of an open task and its person (work: true).
// covers(p): the thing covers the point. A building never fades for the hero alone: the outline of
// the hero shows through it (#87). It fades only for a point of the work or of its person, and only
// near the lines of sight of those points (local), so that the rest of the roof is drawn whole (#94:
// a roof showed as dots over half of the screen). Another thing (a tree, a stack) fades for the
// hero, and fully for a point of the work. bush: a person of a talk: each tree and stack in front goes fully, and a building
// waits for its window (#236).
export function fadeFor(building, points, covers) {
  const full = points.some((p) => (p.work || (p.bush && !building)) && covers(p));
  if (building) return { hit: full, full, local: full };
  return { hit: full || points.some((p) => !p.work && covers(p)), full, local: false };
}
// Is a thing in front of the mat of a work (#228: a roof took the lowest quarter of the picture, and the steps of a house
// covered bà)? mat: { mid, points } (world units: the middle of the mat, its things, and the bodies around it). A
// building nearer to the camera than the mat goes, and so does each thing that covers a point. It goes fully.
const MAT_NEAR = 3; // world units toward the camera from the middle of the mat
export function beforeMat(b, building, mat, az, elevation) {
  const d = toCamera(az, elevation);
  if (building && ((b.x0 + b.x1) / 2 - mat.mid.x) * Math.sin(az) + ((b.z0 + b.z1) / 2 - mat.mid.z) * Math.cos(az) > MAT_NEAR) return true;
  return mat.points.some((p) => rayHits(b, p, d));
}
// World units from the line of sight of a point of the work: in this tube a building fades (local).
export const SIGHT_R = 2.2;
// The most points of the work that a local fade keeps (the shader has room for this many).
export const SIGHT_MAX = 8;

// One step of a fade toward 1 (in front) or 0, with a snap at the ends.
export function stepFade(fade, hit, dt) {
  const target = hit ? 1 : 0;
  const next = fade + (target - fade) * Math.min(1, dt * SPEED);
  return Math.abs(target - next) < SNAP ? target : next;
}

// The stipple of a fade: 0 under FADE_MIN (the thing draws whole), else the fade itself.
export const stippleOf = (fade) => (fade < FADE_MIN ? 0 : fade);

// ---------------------------------------------------------------- The work in sight (#38)
// When a task or an example starts, the view turns (in its steps of 90 degrees) to an angle where
// no house or roof covers the places of the work and its person.
export const BUILDINGS = new Set(['house', 'hut', 'giong-house', 'dinh', 'school', 'forge']);
const EAVES = 2; // cells: a building counts within its eaves (not a kite high over a school)
const REACH = 30; // cells: farther buildings never cover the work
const WORK_HEIGHTS = [0.3, 1.2]; // over the ground: a thing of the work, and the body of a person

// A thing this tall (blocks over its ground) or more covers the work when it stands in front: a
// gate post, a wall, a tall tree, a stack (#42). A bush or a fence is lower. A tall thing at the
// work (within AT_WORK cells of a point: the clumps of the grove where the woodcutter works) is the
// place of the work: no turn shows the work out of it, and it fades as the hero walks in.
// Only a tall thing within TALL_REACH cells counts: a far clump of bamboo fades as a small part of
// the view, and the gate post right by the work fades as a large dotted shape over it.
export const TALL = 2;
const AT_WORK = 1.5;
const TALL_REACH = 10;

// The boxes of the buildings and of the other tall things near the points of the work (world
// units: x, z in cells, y in blocks over the ground, as terrain.boxOf).
export function workBoxes(terrain, points) {
  const near = (o) => points.some((p) => Math.abs(o.x + o.w / 2 - p.x) < REACH && Math.abs(o.y + o.h / 2 - p.z) < REACH);
  const out = [];
  for (const o of terrain.objects) {
    if (o.gone || !near(o)) continue;
    const b = terrain.boxOf(o);
    if (BUILDINGS.has(o.kind)) out.push({ ...b, x0: Math.max(b.x0, o.x - EAVES), x1: Math.min(b.x1, o.x + o.w + EAVES), z0: Math.max(b.z0, o.y - EAVES), z1: Math.min(b.z1, o.y + o.h + EAVES), id: o.id ?? o.kind, building: true });
    else if (b.y1 - b.y0 >= TALL && points.some((p) => Math.abs(o.x + o.w / 2 - p.x) < TALL_REACH && Math.abs(o.y + o.h / 2 - p.z) < TALL_REACH) && !points.some((p) => p.x >= b.x0 - AT_WORK && p.x <= b.x1 + AT_WORK && p.z >= b.z0 - AT_WORK && p.z <= b.z1 + AT_WORK)) out.push({ ...b, id: o.id ?? o.kind });
  }
  return out;
}

// The boxes that cover a point of the work from the angle az. points: { x, y, z } (world units, y:
// the ground).
export function workCovers(boxes, points, az, elevation) {
  const d = toCamera(az, elevation);
  return boxes.filter((b) => points.some((p) => WORK_HEIGHTS.some((h) => rayHits(b, { x: p.x, y: p.y + h, z: p.z }, d))));
}

// The turn (in steps of 90 degrees) to the first angle that shows the work with nothing in front:
// none when the angle now shows it, then one step either way, then the back. inSight(az): the
// person and the example are on the screen from that angle (the screen of a phone held upright is
// narrow); an angle with them in sight comes first. When no angle is free of all tall things, the
// first angle with no building in front (a tall tree fades to a few dots; a house hides the work,
// #42). 0 when no angle is clear (the view stays).
export function workTurn(boxes, points, az, elevation, inSight = () => true) {
  const order = [0, 1, -1, 2];
  const covers = order.map((steps) => workCovers(boxes, points, az + (steps * Math.PI) / 2, elevation));
  const pick = (ok) => {
    const clear = order.filter((_, i) => ok(covers[i]));
    return clear.find((steps) => inSight(az + (steps * Math.PI) / 2)) ?? clear[0];
  };
  return pick((c) => !c.length) ?? pick((c) => !c.some((b) => b.building)) ?? 0;
}

// ---------------------------------------------------------------- The hero in sight (#111)
// When the hero stands still (the end of a walk, a talk, the start of a task) and a building covers
// the hero, the view turns one time, in its steps, to a side where nothing covers the hero and the
// person of the talk. objects: [{ b (box), building, hits(x, y, z) }]. One test for "hidden", the
// same as the outline that the child sees (#148: the outline showed for seconds, and no window
// came): rays from a grid on the body (ACROSS points across the view, HIGH heights), and the hero
// is hidden when COVER_PART of them go through a block of a building.
export const ACROSS = [-0.42, -0.21, 0, 0.21, 0.42];
export const HIGH = [0.15, 0.5, 0.85, 1.2, 1.55, 1.9, 2.25];
export const COVER_PART = 1 / 3;
export function bodyRays(p, az) {
  const rx = Math.cos(az);
  const rz = -Math.sin(az);
  return ACROSS.flatMap((a) => HIGH.map((h) => ({ x: p.x + rx * a, y: p.y + h, z: p.z + rz * a })));
}
// The march goes in steps of MARCH units: a thin eave is a part of a block (#148).
const MARCH = 0.1;
function hidesAt(b, o, d, hits) {
  const span = rayRange(b, o, d);
  if (!span) return false;
  for (let t = span[0]; t <= span[1]; t += MARCH) {
    if (hits(o.x + d.x * t, o.y + d.y * t, o.z + d.z * t)) return true;
  }
  return false;
}
export function coveredPart(objects, p, az, elevation) {
  const d = toCamera(az, elevation);
  const rays = bodyRays(p, az);
  const near = objects.filter((x) => x.building && rays.some((o) => rayHits(x.b, o, d)));
  if (!near.length) return 0;
  return rays.filter((o) => near.some((x) => hidesAt(x.b, o, d, x.hits))).length / rays.length;
}
export function heroCovered(objects, hero, az, elevation) {
  return coveredPart(objects, hero, az, elevation) >= COVER_PART - 1e-9;
}
// The window around the hero (#145: "A big roof is covering me."): when a building covers most of
// the hero for more than WINDOW_WAIT seconds and the view does not turn, the hero is a point of the
// work for the fade, so that the building opens a small see-through window around the hero and the
// ground at the feet (the local fade of #94); the rest of the roof stays whole. The window closes
// when the hero comes out. w: { t (seconds covered), open }; covered: a building covers the hero now.
export const WINDOW_WAIT = 1;
export function heroWindow(w, covered, dt) {
  const t = covered ? (w?.t ?? 0) + dt : 0;
  return { t, open: covered && t >= WINDOW_WAIT };
}
// The turn (in steps of 90 degrees) that shows the hero and the person: 0 when the hero shows now,
// then one step either way, then the back. 0 when no side shows them.
export function stillTurn(objects, hero, person, az, elevation) {
  if (!heroCovered(objects, hero, az, elevation)) return 0;
  const clear = (a) => !heroCovered(objects, hero, a, elevation) && (!person || !heroCovered(objects, person, a, elevation));
  return [1, -1, 2].find((s) => clear(az + (s * Math.PI) / 2)) ?? 0;
}
