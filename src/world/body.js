// The drawn body of a figure, for the finger of a child (#199): the parts of the figure as it is drawn
// at rest, as boxes, and the ray of a finger through them. So a tap chooses the body that the child
// touches, not the corner of a big box around it. Pure: no DOM, no WebGL.
// World units: blocks. The position of an entity is in half blocks.
import { figureOf } from './figures.js';

const cache = new Map();
// The boxes of the parts of a look, in blocks from the origin of the figure (facing 0). key: the name of
// the look; look: its data (lookOfKey in src/world/figures.js).
export function partsOf(key, look) {
  const id = `${key}|${look?.kind ?? ''}|${look?.hat ?? ''}`;
  const old = cache.get(id);
  if (old) return old;
  const f = figureOf(look, 'fine');
  const unit = f.scale * (f.grid ?? 0.5);
  const abs = {};
  const out = [];
  for (const p of f.parts) {
    const base = abs[p.parent] ?? [0, 0, 0];
    const at = [base[0] + p.at[0], base[1] + p.at[1], base[2] + p.at[2]];
    abs[p.name] = at;
    if (!p.size) continue;
    const y0 = p.pivotTop ? at[1] - p.size[1] : p.pivotBottom ? at[1] : at[1] - p.size[1] / 2;
    out.push({
      x0: (at[0] - p.size[0] / 2) * unit, x1: (at[0] + p.size[0] / 2) * unit,
      y0: y0 * unit, y1: (y0 + p.size[1]) * unit,
      z0: (at[2] - p.size[2] / 2) * unit, z1: (at[2] + p.size[2] / 2) * unit,
    });
  }
  cache.set(id, out);
  return out;
}

// Where a ray meets a body: the way along the ray (blocks), or null. at: { x, y, z } (blocks), facing
// (radians), parts (partsOf).
export function rayMeets(ray, at, facing, parts) {
  const c = Math.cos(facing);
  const s = Math.sin(facing);
  const turn = (x, z) => [x * c - z * s, x * s + z * c];
  const [ox, oz] = turn(ray.origin.x - at.x, ray.origin.z - at.z);
  const [dx, dz] = turn(ray.dir.x, ray.dir.z);
  const o = [ox, ray.origin.y - at.y, oz];
  const d = [dx, ray.dir.y, dz];
  let best = null;
  for (const b of parts) {
    let t0 = -Infinity;
    let t1 = Infinity;
    for (const [k, lo, hi] of [[0, b.x0, b.x1], [1, b.y0, b.y1], [2, b.z0, b.z1]]) {
      if (Math.abs(d[k]) < 1e-9) {
        if (o[k] < lo || o[k] > hi) t0 = Infinity;
        continue;
      }
      const a = (lo - o[k]) / d[k];
      const e = (hi - o[k]) / d[k];
      t0 = Math.max(t0, Math.min(a, e));
      t1 = Math.min(t1, Math.max(a, e));
    }
    if (t0 <= t1 && t1 > 0 && (best === null || t0 < best)) best = t0;
  }
  return best;
}

// The middle of the drawn body of a figure, as a point of the world (blocks).
export function middleOfBody(at, facing, parts) {
  const box = { x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity, z0: Infinity, z1: -Infinity };
  for (const b of parts) {
    for (const k of ['x', 'y', 'z']) {
      box[`${k}0`] = Math.min(box[`${k}0`], b[`${k}0`]);
      box[`${k}1`] = Math.max(box[`${k}1`], b[`${k}1`]);
    }
  }
  if (!parts.length) return { ...at };
  const x = (box.x0 + box.x1) / 2;
  const z = (box.z0 + box.z1) / 2;
  return { x: at.x + x * Math.cos(facing) + z * Math.sin(facing), y: at.y + (box.y0 + box.y1) / 2, z: at.z - x * Math.sin(facing) + z * Math.cos(facing) };
}
