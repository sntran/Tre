// The great moments of the legend, shown while the voice says them (#195: "Rắc! Cái roi sắt gãy làm
// đôi!", and no whip broke on the screen). People learn better when the words and the picture of the
// same thing come at the same time (Mayer 2009). Pure: no DOM, and no change of the world. The session
// (src/core/session.js) puts the cast of each moment into the world, and the view (src/ui/village.js)
// frames the points and shows the line, with no bar, card, arrow, or button.
//
// A scene: { id, time (seconds), lines: [{ t, key, speaker (none: the narrator) }], steps (the times
// that a tap goes to; none: a tap ends the scene), marks: [{ t, type, ... }] (the events of the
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
export function blow(t, hit, rest = { arm: -0.9, tool: 0.2 }) {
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
// The place of the iron horse beside Gióng on the hill, before the goodbye and at its start.
const upOf = (giong, top) => {
  const n = Math.hypot(top.x - giong.x, top.z - giong.z) || 1;
  return { x: (top.x - giong.x) / n, z: (top.z - giong.z) / n };
};
export function farewellHorse(giong, top) {
  const up = upOf(giong, top);
  return { x: giong.x - up.z * 4, z: giong.z + up.x * 4 };
}
export function farewellScene({ giong, hero, top, giongId, ground, seat, look, ids }) {
  const UP = 3.2; // he rides up the slope
  const AIR = 5; // he leaves the top
  const CLOSE = 6.2; // the clouds come
  const HIDE = 8.6; // they are over him
  const AWAY = 9.6; // they go
  const time = 12.4;
  const dirUp = upOf(giong, top);
  const side = { x: -dirUp.z, z: dirUp.x };
  // The horse waits at his side, and he gets on it with one jump.
  const horse = farewellHorse(giong, top);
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

// The show of the smith (#200: "Cháu xem này", and there was nothing to see): he hits a gray bar and it
// does not bend; the bar turns red in the hearth; he hits it, and it bends; he puts it into the water,
// the steam goes up, and the bar is gray. Each part comes with its words (Mayer 2009).
// ctx: { anvil, hearth, trough (the middles, on the ground), smith, hero (positions now), watch (the place
// where the hero looks on), camera (the angle of the view), smithId, ground }.
const SHOW_OFF = 2.6; // half blocks: the smith stands this far beside the anvil, so that the hammer comes down on the bar
export function forgeScene({ anvil, hearth, trough, smith, hero, watch, camera, smithId, ground }) {
  const FIRE = 4;
  const SOFT = 8.8;
  const WATER = 13.6;
  const IN = 15.4; // the bar is in the water
  const OUT = 17.6;
  const time = 19.6;
  const HITS = [1.9, 2.8, 10.9, 11.8];
  const back = { x: -Math.sin(camera), z: -Math.cos(camera) };
  const right = { x: Math.cos(camera), z: -Math.sin(camera) };
  // On the right of each thing on the screen: his blows and the bar in his hands show from the side.
  const beside = (p, r, b = 0) => ({ x: p.x + right.x * r + back.x * b, z: p.z + right.z * r + back.z * b });
  const at = { anvil: beside(anvil, SHOW_OFF), hearth: beside(hearth, 2.3, -1.3), trough: beside(trough, 2.7, 0.4) };
  const across = Math.atan2(-right.x, -right.z); // the bar lies across the screen, and its bent end is away from him
  const steps = [
    { t0: 0, t1: 1, to: at.anvil, look: anvil },
    { t0: FIRE, t1: FIRE + 1.6, to: at.hearth, look: hearth },
    { t0: SOFT, t1: SOFT + 1.4, to: at.anvil, look: anvil },
    { t0: WATER, t1: WATER + 0.9, to: at.trough, look: trough },
  ];
  const lying = (p, up) => ({ x: p.x, y: ground(p.x, p.z) + up, z: p.z, facing: across });
  return {
    id: 'forge',
    time,
    close: 0.5,
    lines: [{ t: 0.3, key: 'dlg.smith.forge.iron', speaker: 'smith' }, { t: FIRE, key: 'dlg.smith.forge.fire', speaker: 'smith' }, { t: SOFT, key: 'dlg.smith.forge.soft', speaker: 'smith' }, { t: WATER, key: 'dlg.smith.forge.water', speaker: 'smith' }],
    marks: [
      ...HITS.map((t) => ({ t, type: 'forgehit', x: anvil.x, z: anvil.z, sound: 'keng' })),
      { t: FIRE + 1.8, type: 'sound', sound: 'fire' },
      { t: IN, type: 'sound', sound: 'sizzle' },
    ].sort((a, b) => a.t - b.t),
    at(t) {
      const p = ride({ ...smith }, steps, t, ground);
      const h = ride(hero, [{ t0: 0, t1: 1, to: watch }], t, ground);
      const hit = HITS.find((h) => t > h - 1.1 && t < h + 0.25);
      const dip = t < IN - 0.3 ? 0 : t < OUT - 0.4 ? ease(part(t, IN - 0.3, IN + 0.2)) : 1 - ease(part(t, OUT - 0.4, OUT + 0.2));
      const holds = (t > FIRE && t < FIRE + 1.7) || (t > SOFT && t < SOFT + 1.4) || t > WATER;
      const cast = {
        [smithId]: { position: { x: p.x, y: p.y, z: p.z, facing: p.facing }, motion: { speed: p.speed * 0.8, vx: 0, vz: 0 }, carry: hit ? 'sledge' : undefined, arm: hit ? { right: Math.min(-0.9, blow(t, hit).arm + 0.45 * part(t, hit - SWING, hit)), both: false, tool: 0 } : holds ? { right: t > WATER + 1 ? mix(-1.35, -0.8, dip) : -1.1, both: true, tool: 0 } : undefined },
        hero: { position: { ...h, facing: face(h, p) }, motion: { speed: h.speed, vx: 0, vz: 0 } },
      };
      const gone = [];
      // The color and the shape of the bar.
      const bend = t < HITS[2] ? 0 : t < HITS[3] ? 30 : 60;
      const color = t < FIRE + 2.2 ? '0' : t < FIRE + 3.2 ? 'dark' : t < IN + 0.4 ? 'cherry' : '0';
      const inHand = { x: p.x + Math.sin(p.facing) * 1.7, y: p.y + 2.3, z: p.z + Math.cos(p.facing) * 1.7, facing: p.facing + Math.PI / 2 };
      const place = t < FIRE + 0.2 ? lying(anvil, 1)
        : t < FIRE + 1.7 ? inHand
        : t < SOFT + 0.1 ? lying(hearth, 1.2)
        : t < SOFT + 1.4 ? inHand
        : t < WATER + 0.1 ? lying(anvil, 1)
        : t < WATER + 1 ? inHand
        : lying(trough, mix(2.6, 0.75, dip));
      cast['forge:bar'] = { look: `forge-bar-${color}-${bend}`, position: place };
      // The fire burns high while the bar is in it.
      if (t > FIRE + 0.8 && t < SOFT + 1.2) cast['forge:fire'] = { look: `forge-fire-${Math.floor(t * 5) % 2}`, position: { ...lying(beside(hearth, 0, 0.7), 1), facing: camera } };
      else gone.push('forge:fire');
      // The steam goes up from the water.
      if (t > IN && t < OUT + 0.6) cast['forge:steam'] = { look: 'steam-puff', position: lying(trough, 1 + 1.6 * part(t, IN, OUT + 0.6)) };
      else gone.push('forge:steam');
      const to = t < FIRE + 0.6 ? anvil : t < SOFT + 0.5 ? hearth : t < WATER ? anvil : trough;
      const y = ground(to.x, to.z);
      return { cast, gone, view: [...feetAndTop({ x: to.x, y, z: to.z }, 3), ...feetAndTop(p, MAN_TOP + 2)] };
    },
  };
}

// The end of the story (#198): the drum sounds, the people of the village and Nghé come to the
// messenger, he names the hero, he ties a yellow band like his own around the head of the hero, and
// all of them cheer. The hero stands in the middle and looks at the camera.
// The places on the screen, from the hero: right (across the screen) and back (away from the camera),
// in half blocks. The people stand behind the hero in rows of two, three, and two, each between two
// people of the row in front, so that each face shows and all fit on a phone.
const TITLE_SPOTS = [[-2, 3.6], [2, 3.6], [-4.2, 7], [0, 7], [4.2, 7], [-2.1, 10.4], [2.1, 10.4]];
const TITLE_MESSENGER = [3.4, 0];
const TITLE_NGHE = [-4.2, 0.4];
const TITLE_FROM = 13; // half blocks: from here the people walk in
// The places of the scene around a middle for the camera angle az: each must be free ground.
export function titlePlaces(mid, az) {
  const right = { x: Math.cos(az), z: -Math.sin(az) };
  const back = { x: -Math.sin(az), z: -Math.cos(az) };
  const at = ([r, b]) => ({ x: mid.x + right.x * r + back.x * b, z: mid.z + right.z * r + back.z * b });
  const people = TITLE_SPOTS.map(at);
  // They come from both sides of the screen.
  const from = TITLE_SPOTS.map(([r, b]) => at([r + (r > 0 ? 1 : -1) * TITLE_FROM, b]));
  return { hero: { x: mid.x, z: mid.z }, messenger: at(TITLE_MESSENGER), close: at([1.9, 0.5]), nghe: at(TITLE_NGHE), ngheFrom: at([TITLE_NGHE[0] - TITLE_FROM, TITLE_NGHE[1]]), people, from, camera: Math.atan2(-back.x, -back.z) };
}
// ctx: { places (titlePlaces), hero, messenger (positions now), ids: { messenger, nghe, people: [ids] }, ground }.
export function titleScene({ places, hero, messenger, ids, ground }) {
  const NAME = 4.4; // he names the hero
  const TIE = 8; // the line of the band
  const ON = 10; // the band is on the head of the hero
  const JOY = 11.8; // the people cheer
  const time = 16;
  const stand = (p, facing) => ({ position: { x: p.x, y: ground(p.x, p.z), z: p.z, facing }, motion: { speed: 0, vx: 0, vz: 0 }, act: undefined, carry: undefined, hidden: false });
  const walk = (a, b, t, t0, t1, facing) => {
    const k = part(t, t0, t1);
    const p = { x: mix(a.x, b.x, k), z: mix(a.z, b.z, k) };
    const way = Math.hypot(b.x - a.x, b.z - a.z);
    const on = k > 0 && k < 1 && way > 0.3;
    return { ...stand(p, k < 1 && way > 0.3 ? face(a, b) : turn(face(a, b), facing, way > 0.3 ? part(t, t1, t1 + 0.4) : 1)), motion: { speed: on ? way / (t1 - t0) : 0, vx: 0, vz: 0 } };
  };
  // The jumps of joy: two jumps and a wave, again and again, each person a little later.
  const joy = (t, i) => {
    const s = t - JOY - i * 0.13;
    return s > 0 ? { t: s % 2, hops: 2, wave: true, hop: 0.5 } : undefined;
  };
  return {
    id: 'title',
    time,
    // On a wide screen the view comes closer than in the other scenes: these are faces.
    close: 0.55,
    steps: [NAME, TIE, JOY],
    lines: [{ t: 0.2, key: 'title.scene.drum' }, { t: NAME, key: 'title.scene.name', speaker: 'messenger' }, { t: TIE, key: 'title.scene.band' }, { t: JOY, key: 'title.scene.joy' }],
    marks: [{ t: 0.1, type: 'sound', sound: 'drum' }, { t: 1, type: 'sound', sound: 'drum' }, { t: 1.9, type: 'sound', sound: 'drum' }, { t: ON, type: 'heroBand', sound: 'win' }, { t: JOY, type: 'sound', sound: 'win' }],
    at(t) {
      const cam = places.camera;
      const cast = {};
      // A jump of joy with the band, and then with all the people.
      const jump = t > ON && t < ON + 0.5 ? { t: t - ON, hops: 1, wave: false, hop: 0.5 } : undefined;
      cast.hero = { ...walk(hero, places.hero, t, 0, 1.6, cam), riding: undefined, cheer: joy(t, 0) ?? jump };
      // He stands beside the hero, comes close for the band, and goes back.
      const near = t < TIE ? 0 : t < ON + 0.6 ? ease(part(t, TIE, TIE + 0.7)) : 1 - ease(part(t, ON + 0.6, ON + 1.4));
      const spot = { x: mix(places.messenger.x, places.close.x, near), z: mix(places.messenger.z, places.close.z, near) };
      const toHero = turn(face(places.messenger, places.hero), cam, 0.35);
      const m = t < 2 ? walk(messenger, places.messenger, t, 0, 1.6, toHero) : stand(spot, near > 0 ? face(spot, places.hero) : toHero);
      const lift = ease(part(t, TIE + 0.6, TIE + 1.3)) * (1 - ease(part(t, ON + 0.3, ON + 0.8)));
      cast[ids.messenger] = { ...m, cheer: joy(t, 1), carry: t > TIE - 0.6 && t < ON ? 'head-band' : undefined, arm: lift > 0 ? { right: mix(-0.6, -2.1, lift), both: true, tool: 0 } : undefined };
      ids.people.forEach((id, i) => {
        const p = places.people[i];
        cast[id] = { ...walk(places.from[i], p, t, 0.2 + i * 0.12, 3.2 + i * 0.12, turn(face(p, places.hero), cam, 0.5)), lie: undefined, cheer: joy(t, i + 2) };
      });
      if (ids.nghe) cast[ids.nghe] = { ...walk(places.ngheFrom, places.nghe, t, 0.2, 3, turn(face(places.nghe, places.hero), cam, 0.6)), hop: t > JOY ? { t: 0 } : undefined };
      // The view: all of them; the hero and the messenger close while he names the hero and ties the
      // band; and all of them again.
      const at = (p) => ({ x: p.x, y: ground(p.x, p.z), z: p.z });
      const two = [...feetAndTop(at(places.hero), MAN_TOP), ...feetAndTop(at(places.messenger), MAN_TOP + 1), ...feetAndTop(at(places.nghe), 3)];
      const all = [...two, ...places.people.flatMap((p) => feetAndTop(at(p), MAN_TOP + 1))];
      return { cast, gone: [], view: t > NAME - 0.4 && t < JOY - 0.4 ? two : all };
    },
  };
}

// The end of a day (#213: "Morning already? I did not eat cơm! I did not see me sleep."): bà, the hero, and
// Nghé around the mat with a lamp, the food that the child brought home, and then the sleep in view: the lamp goes
// out, the hero lies down, the stars turn, and the rooster calls.
// ctx: { at (the middle of the mat), hero, camera (the angle of the view), clock: { from, eve, night, dawn, wake }
// (minutes), food: { fish, eggs, greens } (true: it is on the tray), gift (the look of the gift beside the mat, or
// null), line (what bà says about the food), ground, ids: { grandma, nghe } }.
const SIT = -0.55; // blocks: how low a person sits on the mat
const SEAT = 3.8; // half blocks from the middle of the mat to each person
const EATS = 3.4; // seconds of the meal, from the first bite to the empty bowl
export const DINNER = Object.freeze({ food: 4.2, sleep: 8.4, crow: 13, time: 15.4 });
export function dinnerScene({ at, hero, camera, clock, food, gift = null, line, ground, ids }) {
  const { food: FOOD, sleep: SLEEP, crow: CROW, time } = DINNER;
  const right = { x: Math.cos(camera), z: -Math.sin(camera) };
  const front = { x: Math.sin(camera), z: Math.cos(camera) };
  const spot = (r, f) => {
    const q = { x: at.x + right.x * r + front.x * f, z: at.z + right.z * r + front.z * f };
    return { ...q, y: ground(q.x, q.z) };
  };
  // Each face is to the food and a little to the camera.
  const toward = spot(0, 3.2);
  const ba = spot(-SEAT, 0);
  const up1 = spot(-1.9, 0); // bà and the hero stand beside each other in the morning
  const up2 = spot(1.9, 0);
  const seat = spot(SEAT, 0);
  const bed = spot(2.4, 0);
  const calf = spot(SEAT - 0.6, -5);
  const still = { speed: 0, vx: 0, vz: 0 };
  const on = ['fish', 'eggs', 'greens'].filter((k) => food[k]).map((k) => k[0]).join('') || 'r';
  // The clock goes to the evening, then on into the night, and to the morning after the rooster.
  const hours = [[0, clock.from], [1.6, clock.eve], [SLEEP, clock.eve], [SLEEP + 1.2, clock.night], [CROW, clock.dawn], [time - 0.4, clock.wake]];
  const minutes = (t) => {
    const k = Math.max(0, hours.findLastIndex(([a]) => a <= t));
    const [a, m] = hours[k];
    const [b, n] = hours[k + 1] ?? [a + 1, m];
    return mix(m, n, part(t, a, b));
  };
  return {
    id: 'dinner',
    time,
    close: 0.5,
    lines: [{ t: 0.5, key: 'day.supper.1', speaker: 'grandma' }, { t: FOOD, key: line, speaker: 'grandma' }, { t: SLEEP, key: 'day.supper.2', speaker: 'grandma' }],
    // One press ends the line and not the meal (#217: "I did not get to eat, it went to sleep so fast"): the bowl gets
    // empty in view, and then the sleep comes.
    steps: [FOOD, SLEEP],
    whole: [{ from: FOOD, to: FOOD + EATS }],
    marks: [{ t: SLEEP + 0.4, type: 'sound', sound: 'lantern' }, { t: CROW, type: 'sound', sound: 'crow' }, { t: CROW, type: 'legendQuiet' }],
    at(t) {
      const night = t >= SLEEP + 0.4;
      const walk = ride(hero, [{ t0: 0, t1: 0.9, to: seat }], t, ground);
      const bowl = t < FOOD ? 3 : t < FOOD + 1.6 ? 2 : t < FOOD + 3 ? 1 : 0;
      const up = t > time - 0.9;
      const cast = {
        [ids.grandma]: { hidden: false, position: up ? { ...up1, facing: face(up1, spot(1, 2.4)) } : { ...ba, facing: face(ba, toward) }, motion: still, sits: up ? undefined : { seat: SIT }, carry: night && !up ? 'fan' : undefined, arm: night && !up ? { right: -1 + Math.sin(t * 2.4) * 0.3, both: false, tool: 0.2 } : undefined },
        hero: t < 0.9
          ? { position: walk, motion: { ...still, speed: walk.speed } }
          : up
            ? { position: { ...up2, facing: face(up2, spot(-1, 2.4)) }, motion: still, pose: undefined, lie: undefined, asleep: undefined, sits: undefined }
            : night
              ? { position: { ...bed, facing: camera }, motion: still, pose: undefined, lie: true, asleep: true, sits: undefined }
              : { position: { ...seat, facing: face(seat, toward) }, motion: still, ...(t > FOOD && bowl ? { pose: 'eat', sits: undefined } : { pose: undefined, sits: { seat: SIT } }), lie: undefined },
        'dinner:mat': { look: night ? 'meal-night' : `meal-${on}-${bowl}`, position: { ...spot(0, 0), facing: camera } },
      };
      if (ids.nghe) cast[ids.nghe] = { position: { ...calf, facing: face(calf, spot(0, 4)) }, motion: still, pose: 'rest', asleep: night && !up ? true : undefined };
      if (gift && !night) cast['dinner:gift'] = { look: gift, position: { ...spot(-2.4, 5), facing: camera } };
      const view = [...feetAndTop(ba, 4), ...feetAndTop(seat, 4), ...feetAndTop(spot(0, 4), 0.5), ...feetAndTop(calf, 2)];
      return { cast, gone: gift && night ? ['dinner:gift'] : [], view, minutes: minutes(t), light: night ? { ...spot(0, 0.5), r: 9, dim: true } : { ...spot(0, 0.5), r: 9.5 }, stars: night ? { on: Math.min(part(t, SLEEP + 0.4, SLEEP + 1.4), 1 - part(t, CROW, CROW + 1)), turn: (t - SLEEP) * 0.22 } : null };
    },
  };
}

// The ids that a scene adds to the world, and that go away at its end or with the raid.
export const SCENE_IDS = [...GUARDS, 'dinner:mat', 'dinner:gift', 'legend:half', 'title:messenger', 'title:teacher', 'title:grandma', 'title:healer', 'title:smith', 'title:fisher', 'title:woodcutter', 'title:elder', 'legend:cloud:1', 'legend:cloud:2', 'legend:cloud:3', 'legend:cloud:4', 'legend:cloud:5', 'farewell:steed', 'farewell:giong', 'forge:bar', 'forge:steam', 'forge:fire'];
