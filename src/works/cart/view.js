// The cart in the world: it stands with one wheel in the mud, and at the end it goes away over the stones of the
// child, in view (#217: after "Xe lên rồi!" the cart was gone). The man goes beside it, and near the end he turns to
// the hero and waves.
import { ROLL } from './data.js';

// The cart in the mud at a spot of the road ([x, y] in cells).
export function cartAt(id, [x, y], day, ground, chunk) {
  return { id: `event:${id}:cart`, chunk, dayEvent: { id, day, at: [x, y] }, position: { x: x * 2 + 1, y: ground - SUNK, z: y * 2 + 1, facing: 0.3 }, solid: { r: 2.2 }, look: 'cart' };
}

// How deep the wheel is in the mud: with no stone SUNK half blocks, and with the right stones it stands on them.
const SUNK = 0.5;
const LIFT = 1.2; // half blocks a second
export function lift(cart, part, groundY, dt) {
  const up = groundY(cart.position.x / 2, cart.position.z / 2) - SUNK * (1 - Math.max(0, Math.min(1, part)));
  const d = up - cart.position.y;
  cart.position.y += Math.sign(d) * Math.min(Math.abs(d), LIFT * dt);
}

// The way with the most open ground, and then the smallest turn of the cart: { a (its angle), d (half blocks) }.
export function wayOut(from, walkable) {
  const free = (a) => {
    let d = 0;
    while (d < ROLL.far && walkable(Math.floor((from.x + Math.sin(a) * (d + 2)) / 2), Math.floor((from.z + Math.cos(a) * (d + 2)) / 2))) d += 2;
    return d;
  };
  return Array.from({ length: 16 }, (_, i) => {
    const turn = ((i + 1) >> 1) * (i % 2 ? 1 : -1) * (Math.PI / 8);
    return { a: (from.facing ?? 0) + turn, turn: Math.abs(turn), d: free((from.facing ?? 0) + turn) };
  }).sort((p, q) => q.d - p.d || p.turn - q.turn)[0];
}

// One moment of the roll: the places of the cart and of the man. r: { t, from, to, a, man (where he stood) }.
export function rollStep(r, cart, man, hero, dt, groundY) {
  const k = Math.min(1, r.t / ROLL.time) ** 1.5; // it starts slowly, out of the hole
  const turned = Math.min(1, r.t / 0.8);
  const spin = Math.atan2(Math.sin(r.a - r.from.facing), Math.cos(r.a - r.from.facing));
  const x = r.from.x + (r.to.x - r.from.x) * k;
  const z = r.from.z + (r.to.z - r.from.z) * k;
  Object.assign(cart.position, { x, z, y: groundY(x / 2, z / 2), facing: r.from.facing + spin * turned });
  if (r.t < ROLL.wave) {
    // The place of the man: at the left side of the cart, one step behind its middle.
    const beside = { x: x + Math.cos(r.a) * 2.6 - Math.sin(r.a) * 1, z: z - Math.sin(r.a) * 2.6 - Math.cos(r.a) * 1 };
    const near = Math.min(1, r.t / 1.2);
    const q = { x: r.man.x + (beside.x - r.man.x) * near, z: r.man.z + (beside.z - r.man.z) * near };
    const go = Math.hypot(q.x - man.position.x, q.z - man.position.z);
    Object.assign(man.position, { ...q, y: groundY(q.x / 2, q.z / 2), facing: r.a });
    man.motion = { ...man.motion, speed: go / dt };
  } else {
    man.position.facing = Math.atan2(hero.x - man.position.x, hero.z - man.position.z);
    man.motion = { ...man.motion, speed: 0 };
    man.gesture = { act: 'wave', t: 1 };
  }
}
