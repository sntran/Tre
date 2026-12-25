// The great moments of the legend, shown while the voice says them (#195: "Rắc! Cái roi sắt gãy làm
// đôi!", and no whip broke on the screen). People learn better when the words and the picture of the
// same thing come at the same time (Mayer 2009). Pure: no DOM, and no change of the world. The session
// (src/core/session.js) puts the cast of each moment into the world, and the view (src/ui/village.js)
// frames the points and shows the line, with no bar, card, arrow, or button.
//
// A scene: { id, time (seconds), lines: [{ t, key }], marks: [{ t, type, ... }] (the events of the
// moments), at(t) }. at(t) gives { cast: { id: fields of an entity }, gone: [ids], view: [points] }.
// Units: half blocks for places; a point of the view is { x, y, z, top (true: the top of a figure) }. The view holds
// all of them, and each figure gives its feet and the top of its head or of the thing in its hands.

export const SKIP_AFTER = 1.5; // seconds: a tap before this is a press that began the scene
const RIDER_TOP = 8.6; // half blocks: the top of the head of a rider of the iron horse
const MAN_TOP = 4.6;
const CLUMP_TOP = 8.8;
const SWING = 0.35; // seconds: the arm comes down

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const part = (t, a, b) => clamp((t - a) / (b - a));
const ease = (k) => k * k * (3 - 2 * k);
const mix = (a, b, k) => a + (b - a) * k;
const face = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
const turn = (a, b, k) => {
  const d = Math.atan2(Math.sin(b - a), Math.cos(b - a));
  return a + d * k;
};
const feetAndTop = (p, top) => [{ x: p.x, y: p.y, z: p.z }, { x: p.x, y: p.y + top, z: p.z, top: true }];

// A ride through points: legs [{ t0, t1, to: { x, z } }] from a start. Return the place, the
// facing, and the speed at the time t.
function ride(from, legs, t, ground) {
  let p = { x: from.x, z: from.z };
  let facing = from.facing ?? 0;
  let speed = 0;
  for (const leg of legs) {
    if (t < leg.t0) break;
    const k = part(t, leg.t0, leg.t1);
    const way = Math.hypot(leg.to.x - p.x, leg.to.z - p.z);
    const look = way > 0.5 ? face(p, leg.to) : facing;
    const start = p;
    p = { x: mix(start.x, leg.to.x, ease(k)), z: mix(start.z, leg.to.z, ease(k)) };
    facing = k >= 1 && leg.look ? turn(look, face(p, leg.look), part(t, leg.t1, leg.t1 + 0.3)) : turn(facing, look, clamp(k * 5));
    speed = k > 0 && k < 1 ? way / (leg.t1 - leg.t0) : 0;
  }
  return { x: p.x, y: ground(p.x, p.z), z: p.z, facing, speed };
}

// Gióng and his horse at a place. arm: the turn of the right arm (radians, up is negative); hold:
// the thing in his hand (a tool of src/world/parts.js), or null.
function rider(ids, p, seat, { arm = -0.5, tool = 0.3, hold = null, both = false } = {}) {
  const position = { x: p.x, y: p.y, z: p.z, facing: p.facing };
  return {
    [ids.steed]: { position, motion: { speed: p.speed * 0.8, vx: 0, vz: 0 } },
    [ids.giong]: { position: { ...position }, riding: seat, arm: { right: arm, both, tool }, carry: hold },
  };
}
// The arm and the thing in the hand at a blow: from a rest, up and back, then forward and down at the
// time of the hit. arm: radians (up is negative); tool: 0 stands up, more leans forward.
function blow(t, hit, rest = { arm: -0.9, tool: 0.2 }) {
  const up = ease(part(t, hit - SWING - 0.7, hit - SWING));
  const down = part(t, hit - SWING, hit);
  return { arm: mix(mix(rest.arm, -2.5, up), -1.35, down), tool: mix(mix(rest.tool, -0.6, up), 1.5, down) };
}

// The place from where Gióng strikes an enemy: before him, on the side of the road where Gióng is, so
// that one does not cover the other.
function besideRoad(giong, foe, dir, along, off) {
  const side = { x: -dir.z, z: dir.x };
  const s = Math.sign((giong.x - foe.x) * side.x + (giong.z - foe.z) * side.z) || 1;
  return { x: foe.x + side.x * s * off - dir.x * along, z: foe.z + side.z * s * off - dir.z * along };
}
// The two soldiers of the general: they stand behind him on the road.
const GUARDS = ['legend:soldier:1', 'legend:soldier:2'];
const guardAt = (foe, dir, i) => ({ x: foe.x + dir.x * (4 + i * 2.2) - dir.z * (i ? 1.4 : -1.4), z: foe.z + dir.z * (4 + i * 2.2) + dir.x * (i ? 1.4 : -1.4) });

// The whip breaks: Gióng rides to the general and strikes; the whip falls in two pieces.
// ctx: { giong, foe (positions), foeId, dir (from the wall along the road), ground(x, z), seat, ids }.
export function whipScene({ giong, foe, foeId, dir, ground, seat, ids }) {
  const HIT = 2.1;
  const near = besideRoad(giong, foe, dir, 6, 3);
  const back = { x: giong.x, z: giong.z };
  const time = 6.6;
  return {
    id: 'whip',
    time,
    lines: [{ t: HIT, key: 'dlg.staff.breaks.n1' }],
    marks: [{ t: 0.1, type: 'sound', sound: 'whoosh' }, { t: HIT, type: 'whipcrack', id: foeId, x: foe.x, z: foe.z, sound: 'clatter' }],
    at(t) {
      const p = ride(giong, [{ t0: 0, t1: 1.4, to: near, look: foe }, { t0: 5, t1: time, to: back, look: foe }], t, ground);
      const broke = t >= HIT;
      const cast = {
        ...rider(ids, p, seat, { ...(broke ? { arm: mix(-1.35, -1.8, part(t, HIT + 0.3, HIT + 0.9)), tool: mix(1.5, 0.1, part(t, HIT + 0.3, HIT + 0.9)) } : blow(t, HIT)), hold: broke ? 'whip-half' : 'whip' }),
        [foeId]: { position: { ...foe, y: ground(foe.x, foe.z), facing: turn(foe.facing ?? 0, face(foe, near), part(t, 0.8, 1.4)) }, act: t > HIT - 0.4 && t < HIT + 0.5 ? 'guard' : 'idle' },
      };
      const gone = broke ? [] : ['legend:half'];
      if (broke) {
        // The other half flies up a little, turns over, and lies on the rice in front of the two, on the
        // side of the road where nobody stands.
        const k = part(t, HIT, HIT + 0.8);
        const away = Math.sign((foe.x - near.x) * -dir.z + (foe.z - near.z) * dir.x) || 1;
        const to = { x: foe.x - dir.x * 2.5 - dir.z * away * 5, z: foe.z - dir.z * 2.5 + dir.x * away * 5 };
        const x = mix(foe.x, to.x, k);
        const z = mix(foe.z, to.z, k);
        cast['legend:half'] = { look: 'whip-piece', position: { x, y: ground(x, z) + 1.4 * k + 6 * (1 - k) * (1 + 1.4 * k), z, facing: Math.atan2(dir.x, dir.z) + (1 - k) * 7 } };
      }
      // His soldiers run up behind the general.
      GUARDS.forEach((id, i) => {
        const to = guardAt(foe, dir, i);
        const k = part(t, 2.6, 5);
        const q = { x: mix(to.x + dir.x * 16, to.x, k), z: mix(to.z + dir.z * 16, to.z, k) };
        if (k > 0) cast[id] = { look: 'soldier', act: k < 1 ? 'walk' : 'idle', motion: { speed: k < 1 ? 7 : 0, vx: 0, vz: 0 }, position: { x: q.x, y: ground(q.x, q.z), z: q.z, facing: Math.atan2(-dir.x, -dir.z) } };
        else gone.push(id);
      });
      return { cast, gone, view: [...feetAndTop({ ...p }, RIDER_TOP + (t > 1 && t < HIT ? 3 : 0)), ...feetAndTop({ ...foe, y: ground(foe.x, foe.z) }, MAN_TOP)] };
    },
  };
}

// The bamboo: Gióng rides to the clump, pulls it out with its roots, holds it up, and strikes; the
// general and his soldiers run off the road.
export function bambooScene({ giong, foe, foeId, clump, dir, ground, seat, ids, spare = false }) {
  const HOLD = 2.6; // the clump is out of the ground
  const HIT = 5.6;
  const HIGH = { arm: -2.2, tool: 0.1 };
  const time = 8.4;
  const reach = Math.hypot(clump.x - giong.x, clump.z - giong.z) || 1;
  const beside = reach < 3.5 ? { x: giong.x, z: giong.z } : { x: clump.x + ((giong.x - clump.x) / reach) * 3, z: clump.z + ((giong.z - clump.z) / reach) * 3 };
  const near = besideRoad(clump, foe, dir, 6.5, 3);
  const side = { x: -dir.z, z: dir.x };
  return {
    id: 'bamboo',
    time,
    lines: [{ t: 0.6, key: 'dlg.bamboo.found.n1' }, { t: 3, key: 'dlg.bamboo.found.n2' }],
    marks: [{ t: 1.4, type: 'sound', sound: 'dig' }, { t: HOLD - 0.3, type: 'uproot', id: 'bamboo:raid', x: clump.x, z: clump.z, sound: 'whoosh' }, { t: HIT, type: 'bamboohit', id: foeId, x: foe.x, z: foe.z, sound: 'thunder' }],
    at(t) {
      const p = ride(giong, [{ t0: 0, t1: 1.1, to: beside, look: clump }, { t0: 4, t1: 5.1, to: near, look: foe }], t, ground);
      const out = t >= HOLD;
      const pull = part(t, 1.4, HOLD);
      const cast = {
        ...rider(ids, p, seat, {
          // He pulls, holds it up so that all see it, strikes, and holds it up again.
          ...(!out ? { arm: t < 1.1 ? -0.5 : mix(-1.2, -1.9, pull) } : t < HIT ? blow(t, HIT, HIGH) : { arm: mix(-1.35, HIGH.arm, ease(part(t, HIT + 0.5, HIT + 1.2))), tool: mix(1.5, HIGH.tool, ease(part(t, HIT + 0.5, HIT + 1.2))) }),
          both: t > 1.1 && t < HOLD,
          hold: out ? 'bamboo' : spare ? 'whip-half' : null,
        }),
        // It shakes, and comes up with its roots.
        'bamboo:raid': out
          ? { look: 'bamboo-hole', tilt: 0, position: { ...clump, y: ground(clump.x, clump.z), facing: 0 } }
          : { look: 'bamboo-roots', tilt: Math.sin(t * 22) * 0.05 * Math.min(1, pull * 3), position: { ...clump, y: ground(clump.x, clump.z) + 2.4 * pull * pull, facing: 0 } },
      };
      const gone = ['legend:half'];
      // The run: along the road to the far side, then off the road into the fields.
      const run = (id, from, i, look) => {
        const k = t - HIT - i * 0.12;
        if (k <= 0) {
          cast[id] = { ...(look ? { look } : {}), act: 'idle', motion: { speed: 0, vx: 0, vz: 0 }, position: { x: from.x, y: ground(from.x, from.z), z: from.z, facing: face(from, i ? { x: from.x - dir.x, z: from.z - dir.z } : near) } };
          return from;
        }
        const d = 13 * k;
        const s = (i === 1 ? -1 : 1) * Math.max(0, d - 6) * 0.45;
        const q = { x: from.x + dir.x * d + side.x * s, z: from.z + dir.z * d + side.z * s };
        cast[id] = { ...(look ? { look } : {}), act: 'walk', motion: { speed: 13, vx: dir.x * 13, vz: dir.z * 13 }, position: { ...q, y: ground(q.x, q.z), facing: Math.atan2(dir.x + side.x * Math.sign(s) * 0.45, dir.z + side.z * Math.sign(s) * 0.45) } };
        return q;
      };
      const foeNow = run(foeId, foe, 0, null);
      GUARDS.forEach((id, i) => run(id, guardAt(foe, dir, i), i + 1, 'soldier'));
      const view = [...feetAndTop(p, RIDER_TOP + (out ? 6 : 0)), ...feetAndTop({ ...foe, y: ground(foe.x, foe.z) }, MAN_TOP)];
      // The clump is in the view until Gióng rides away with it.
      if (t < 4) view.push(...feetAndTop({ ...clump, y: ground(clump.x, clump.z) }, CLUMP_TOP));
      // The view follows the general a part of his way.
      if (t > HIT) {
        const f = { x: mix(foe.x, foeNow.x, 0.7), z: mix(foe.z, foeNow.z, 0.7) };
        view.push(...feetAndTop({ ...f, y: ground(f.x, f.z) }, MAN_TOP));
      }
      return { cast, gone, view };
    },
  };
}

// The farewell: he gets on his horse, rides up the slope to the top and on into the sky, and the
// clouds close. Then the clouds go, and the hero looks up for a moment.
// ctx: { giong, hero (positions), top (the top of the hill: { x, z }), giongId, ground, seat, look, ids }.
export function farewellScene({ giong, hero, top, giongId, ground, seat, look, ids }) {
  const UP = 3.2; // he rides up the slope
  const AIR = 5; // he leaves the top
  const CLOSE = 6.2; // the clouds come
  const HIDE = 8.6; // they are over him
  const AWAY = 9.6; // they go
  const time = 12.4;
  const dirUp = (() => {
    const n = Math.hypot(top.x - giong.x, top.z - giong.z) || 1;
    return { x: (top.x - giong.x) / n, z: (top.z - giong.z) / n };
  })();
  const side = { x: -dirUp.z, z: dirUp.x };
  // The horse waits at his side, and he gets on it with one jump.
  const horse = { x: giong.x + side.x * 4, z: giong.z + side.z * 4 };
  const sky = { x: top.x + dirUp.x * 5, z: top.z + dirUp.z * 5, y: ground(top.x, top.z) + 12 };
  const puffs = [[-13, 1, 1.5], [13, -1, -1.5], [-9, 6, -2], [10, 5.5, 2], [0, 12, 0]];
  return {
    id: 'farewell',
    time,
    lines: [{ t: 0.5, key: 'dlg.giong.farewell.turn' }, { t: UP, key: 'dlg.giong.farewell.up' }, { t: CLOSE, key: 'dlg.giong.farewell.cloud' }],
    marks: [{ t: 1.5, type: 'sound', sound: 'clatter' }, { t: UP, type: 'sound', sound: 'whoosh' }, { t: AIR, type: 'sound', sound: 'win' }],
    at(t) {
      const cast = { [giongId]: { hidden: true } };
      const gone = [];
      const on = 1.4;
      let p;
      if (t < AIR) p = ride({ ...horse, facing: face(horse, hero) }, [{ t0: on + 0.3, t1: UP - 0.2, to: { x: horse.x + dirUp.x * 0.4, z: horse.z + dirUp.z * 0.4 }, look: top }, { t0: UP, t1: AIR, to: top }], t, ground);
      else {
        const k = part(t, AIR, HIDE);
        p = { x: mix(top.x, sky.x, k), y: mix(ground(top.x, top.z), sky.y, Math.sin((k * Math.PI) / 2)), z: mix(top.z, sky.z, k), facing: face(top, sky), speed: 11 };
      }
      if (t < on) {
        // He walks to the horse and jumps on it.
        const k = part(t, 0.3, on);
        const q = { x: mix(giong.x, horse.x, k), z: mix(giong.z, horse.z, k) };
        const y = ground(q.x, q.z) + seat * 2 * ease(part(k, 0.45, 1)) + Math.sin(Math.PI * part(k, 0.45, 1)) * 2;
        cast[ids.steed] = { look: 'iron-steed', position: { x: horse.x, y: ground(horse.x, horse.z), z: horse.z, facing: p.facing }, motion: { speed: 0, vx: 0, vz: 0 } };
        cast[ids.giong] = { look, position: { ...q, y, facing: face(giong, horse) }, motion: { speed: k > 0 && k < 0.45 ? 5 : 0, vx: 0, vz: 0 }, riding: false };
      } else if (t < HIDE) {
        const r = rider(ids, p, seat, { arm: t < UP ? mix(-0.5, -2.6, Math.sin(Math.PI * part(t, 1.8, UP))) : -0.7 });
        cast[ids.steed] = { look: 'iron-steed', ...r[ids.steed] };
        cast[ids.giong] = { look, ...r[ids.giong] };
      } else gone.push(ids.steed, ids.giong);
      // The clouds come from both sides and from above, and close over him; then they go up.
      const here = t < HIDE ? p : { ...sky, facing: 0 };
      const shut = ease(part(t, CLOSE, HIDE - 0.3));
      const off = part(t, AWAY, AWAY + 1.4);
      puffs.forEach(([a, up, b], i) => {
        const id = `legend:cloud:${i + 1}`;
        if (t < CLOSE - 0.4 || off >= 1) {
          gone.push(id);
          return;
        }
        const wide = mix(2.4, 0.42, shut) + off * 3;
        // The camera is to the south-east: the clouds stand in front of him.
        const x = here.x + side.x * a * wide + dirUp.x * b + (1 - 0) * 2.4;
        const z = here.z + side.z * a * wide + dirUp.z * b + 2.4;
        cast[id] = { look: 'cloud', position: { x, y: here.y + up * mix(1.8, i === 4 ? 0.66 : 0.5, shut) - 1 + off * 14, z, facing: Math.PI / 4 } };
      });
      const heroTop = feetAndTop(hero, MAN_TOP);
      const him = feetAndTop(here, RIDER_TOP);
      // The hero stays in the view, and the view holds the way before he takes it (the slope, then the
      // sky), so that the child sees him go up. At the end it comes back to the hero.
      const hill = feetAndTop({ ...top, y: ground(top.x, top.z) }, RIDER_TOP);
      const high = feetAndTop(sky, RIDER_TOP + 1);
      const view = [...heroTop, ...(t < AWAY + 0.6 ? him : []), ...(t > UP - 0.9 && t < AWAY + 0.6 ? hill : []), ...(t > AIR - 0.9 && t < AWAY + 0.6 ? high : [])];
      return { cast, gone, view };
    },
  };
}

// The ids that a scene adds to the world, and that go away at its end or with the raid.
export const SCENE_IDS = [...GUARDS, 'legend:half', 'legend:cloud:1', 'legend:cloud:2', 'legend:cloud:3', 'legend:cloud:4', 'legend:cloud:5', 'farewell:steed', 'farewell:giong'];
