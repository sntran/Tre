// What a child can see of a thing (#193: the dog and the chicken of the ferry were drawn, but the
// edge of the road was in front of them): the line from the camera to the middle of the thing, against
// the land and the houses. Pure: no DOM, no WebGL. The land never fades, so a thing behind an edge
// stays hidden until the child turns the view; a house in front of the work fades.
import { VIEW } from './view.js';
import { BUILDINGS, toCamera, rayHits } from './fade.js';
import { columnTop, pickTopOf } from './terrain.js';

const FAR = 24; // cells: no land and no house farther than this is in the line of a thing
const STEP = 0.1;
const FACE = 0.02; // the top of the ground under the thing itself is not in front of it
export const MIDDLE = 0.4; // blocks over the feet: the middle of a dog, a chicken, a sack
export const HOUSE_HIGH = 4; // blocks: a house up to the edge of its roof
export const TURNS = [0, 1, 2, 3].map((k) => Math.PI / 4 + (k * Math.PI) / 2);

// The first land in front of a point (world units: cells, and blocks over the zero of the map), or null.
export function landBefore(tileMap, p, az, elevation = VIEW.elevation) {
  const d = toCamera(az, elevation);
  for (let t = STEP; t < FAR; t += STEP) {
    const x = Math.floor(p.x + d.x * t);
    const z = Math.floor(p.z + d.z * t);
    if (!tileMap.inside(x, z)) return null;
    if (p.y + d.y * t < pickTopOf(tileMap.type(x, z), columnTop(tileMap.heightAt(x, z))) - FACE) return { x, z };
  }
  return null;
}
// The house in front of a point, or null. objects: the objects of the map ({ kind, x, y, w, h }).
export function houseBefore(objects, tileMap, p, az, elevation = VIEW.elevation) {
  const d = toCamera(az, elevation);
  return objects.find((o) => {
    if (!BUILDINGS.has(o.kind) || Math.abs(o.x - p.x) > FAR || Math.abs(o.y - p.z) > FAR) return false;
    const y0 = columnTop(tileMap.heightAt(Math.floor(o.x), Math.floor(o.y)));
    return rayHits({ x0: o.x, x1: o.x + o.w, y0, y1: y0 + HOUSE_HIGH, z0: o.y, z1: o.y + o.h }, p, d);
  }) ?? null;
}
// The middle of an entity (half blocks) as a point of the world.
export const middleOf = (e) => ({ x: e.position.x / 2, y: (e.position.y ?? 0) / 2 + MIDDLE, z: e.position.z / 2 });
// What covers an entity from an angle: 'land', a house (its id), or null.
export function coverOf(map, tileMap, e, az = TURNS[0]) {
  const p = middleOf(e);
  // A stake in the river: the part of it over the water.
  const [cx, cz] = [Math.floor(p.x), Math.floor(p.z)];
  if (tileMap.inside(cx, cz)) p.y = Math.max(p.y, pickTopOf(tileMap.type(cx, cz), columnTop(tileMap.heightAt(cx, cz))) + 0.1);
  if (landBefore(tileMap, p, az)) return 'land';
  return houseBefore(map.layers?.objects ?? [], tileMap, p, az)?.id ?? null;
}
