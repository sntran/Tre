// The shapes that the things on a mat are made of (src/world/tetthings.js, src/world/lieuthings.js). Pure data, no WebGL.
// Units: half blocks.
import { P } from './parts.js';

export const still = (parts, height, extra = {}) => ({ kind: 'still', parts, scale: 1, height, shadow: 0, ...extra });
export const box = (name, x0, x1, y0, y1, z0, z1, color, extra) => P(name, [x1 - x0, y1 - y0, z1 - z0], color, [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], extra);

// A straight bar from one point of the ground to another ([x, z]), y0 to y1 high and w wide.
export function bar(name, [x0, z0], [x1, z1], y0, y1, w, color, extra = {}) {
  return P(name, [Math.hypot(x1 - x0, z1 - z0), y1 - y0, w], color, [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], { ...extra, turn: Math.atan2(-(z1 - z0), x1 - x0) });
}
// A flat body with straight sides and any corners (convex, [[x, z], ...]): slices with three corners.
export function slab(name, points, y0, y1, color, extra = {}) {
  const [a, ...rest] = points;
  return rest.slice(1).map((c, i) => {
    const tri = [a, rest[i], c];
    const at = [0, 1].map((k) => (Math.min(...tri.map((p) => p[k])) + Math.max(...tri.map((p) => p[k]))) / 2);
    const size = [0, 1].map((k) => Math.max(...tri.map((p) => p[k])) - Math.min(...tri.map((p) => p[k])));
    return P(`${name}${i}`, [size[0], y1 - y0, size[1]], color, [at[0], (y0 + y1) / 2, at[1]], { ...extra, tri: tri.map((p) => [p[0] - at[0], p[1] - at[1]]) });
  });
}
// The ink lines along the sides of such a body at a height.
export const LINE = 0.09;
export const rim = (name, points, y, color = 'ink', w = LINE) => points.map((p, i) => bar(`${name}${i}`, p, points[(i + 1) % points.length], y - w / 2, y + w / 2, w, color, { mark: true }));
// The same parts at another place, with n before their names.
export const move = (parts, x, y, z, n = 'm') => parts.map((p) => ({ ...p, name: `${n}${p.name}`, at: [p.at[0] + x, p.at[1] + y, p.at[2] + z] }));
// The same parts k times as large, from the middle on the ground.
export const sized = (parts, k) => parts.map((p) => ({ ...p, at: p.at.map((v) => v * k), size: p.size.map((d) => d * k) }));
