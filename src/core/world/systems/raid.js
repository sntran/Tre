// Raids in the world: the raid (the rules are in ../raids.js, the numbers in data/raids.json) and
// its figures in the world state. The session starts a raid (setupRaid): the distance posts, the
// pile of traps, the part of the road for traps, the sources of the elements, and the spots for
// the villagers go into the world. Each step, this system gives the raid the orders of the child
// (the command "raid"), the traps on the road, and the places of the hero and Nghé, steps the
// raid, and puts the enemies, the stones, the torches, the fires, the wet ground, and the
// villagers into the world as entities. The raid waits while the world waits (a talk, the map).
// When the raid is over, its things go away after a moment.
export const WRITES = ['raid', 'orders', 'over', 'horns', 'position', 'look', 'act', 'carry', 'item', 'zone', 'follow', 'raider', 'hot', 'source', 'raidTap', 'raidThing', 'fixedThing', 'raidAway', 'hidden', 'events'];

import { query, getEntity, addEntity, removeEntity } from '../state.js';
import { stepRaid, pressStep, shoot, predict, barGate, callHelper, charge, pour, pullBamboo, driveAway, setTraps, trapPut, stoneAt, torchAt, along, releaseHold, offRoad, KEEP_SIDE, walkAway, framePoints, across } from '../raids.js';
import { packHeap } from './work.js';
import { FIGURES, HERO_HEIGHTS, ELEVATION, clearOf } from '../sight.js';

const OVER = 4; // seconds: the things of the raid stay after the end (the enemies walk away, #124)
const OVER_WON = 1.5; // seconds after a win (#185)
const HORNS = 1.6; // seconds: Nghé lowers her horns when the hero is hurt
const LANE = 2; // half blocks: a trap snaps to the middle of the road within this distance
const AWAY = KEEP_SIDE + 6; // half blocks: the children of the court this near the road go home in a raid (#55)

const say = (world, type, id, extra = {}) => world.events.push({ type, id, ...extra });
const raidOf = (world) => getEntity(world, 'raid');
const friendOf = (world) => query(world, 'follow', 'position').find((f) => f.follow.target === 'hero') ?? null;

export function raid(world, dt, rng, env) {
  const r = raidOf(world);
  if (!r) return;
  const hero = getEntity(world, 'hero');
  const friend = friendOf(world);
  for (const o of r.orders ?? []) order(world, r, o, hero, friend);
  delete r.orders;
  // A scene of the legend moves the figures now (#195): the raid stands still.
  if (r.raid.scene) return;
  // The ride of the companion goes on while a line of the elder is open (#146).
  rideAway(world, r.raid, dt);
  if (world.paused) return;
  const raid = r.raid;
  if (raid.result) {
    r.over = (r.over ?? 0) + dt;
    walkAway(raid, dt);
    // After a win, the share comes soon after the last line (#185: four seconds of nothing, and
    // the child pressed an empty button).
    if (r.over >= (raid.result === 'won' ? OVER_WON : OVER) && raid.enemies.every((e) => e.state === 'gone')) endRaid(world, friend);
    else mirror(world, raid, env);
    return;
  }
  // The traps on the road, from the world.
  setTraps(raid, (getEntity(world, 'zone:raid-road')?.zone.items ?? []).map((id) => getEntity(world, id)).filter(Boolean)
    .map((t) => ({ id: t.id, x: t.position.x, z: t.position.z, sprung: t.item.set })));
  const events = stepRaid(raid, dt, { hero: hero?.position, nghe: raid.nghe ? friend?.position : null });
  for (const ev of events) {
    world.events.push(ev);
    react(world, r, ev, hero, friend, env);
  }
  // Nghé runs at the enemy of the charge; after the charge, Nghé follows the hero again.
  if (friend) {
    if (raid.nghe) friend.follow.goal = { x: raid.nghe.to.x, z: raid.nghe.to.z, fast: true, act: 'charge' };
    else if (r.horns > 0) {
      r.horns -= dt;
      friend.follow.goal = { x: friend.position.x, z: friend.position.z, act: 'horns' };
      if (r.horns <= 0) delete friend.follow.goal;
    } else if (friend.follow.goal?.act === 'charge') delete friend.follow.goal;
  }
  mirror(world, raid, env);
}

// The orders of the child: shoot (a count), predict (a post before the first shot), bar (the
// gate), call (a villager to a spot), charge (Nghé), pour (an element from a source to a point),
// and bamboo (the last phase of the boss).
function order(world, r, o, hero, friend) {
  const raid = r.raid;
  let evs = [];
  if (o.act === 'shoot') evs = shoot(raid, o.count, o.unit ?? 1, Boolean(o.demo));
  else if (o.act === 'drive') evs = driveAway(raid);
  else if (o.act === 'release') evs = releaseHold(raid, o.tool);
  else if (o.act === 'predict') evs = predict(raid, o.post);
  else if (o.act === 'bar') evs = barGate(raid);
  else if (o.act === 'call') evs = callHelper(raid, o.spot);
  else if (o.act === 'charge' && friend) evs = charge(raid, friend.position);
  else if (o.act === 'pour') evs = pour(raid, o.source, { x: o.x, z: o.z });
  else if (o.act === 'bamboo') evs = pullBamboo(raid);
  // The first use of a new tool: the raid that waited for it goes on (#135).
  const used = { call: 'helpers', charge: 'nghe', pour: raid.sources.find((x) => x.id === o.source)?.kind ?? 'fire' }[o.act];
  if (used && evs.length) evs.push(...releaseHold(raid, used));
  for (const ev of evs) {
    world.events.push(ev);
    react(world, r, ev, hero, friend, null);
  }
}

// The world answers some events of the raid.
function react(world, r, ev, hero, friend, env) {
  if (ev.type === 'hurt' && hero) {
    // The blow of the general pushes the hero back (not into a wall), and Nghé lowers her horns.
    const to = { x: hero.position.x + ev.push.x, z: hero.position.z + ev.push.z };
    if (env?.canEnter('land', hero.position, to)) {
      hero.position.x = to.x;
      hero.position.z = to.z;
      hero.position.y = env.groundY(to.x / 2, to.z / 2);
    }
    r.horns = HORNS;
    if (friend) say(world, 'horns', friend.id);
  }
  if (ev.type === 'snap' || ev.type === 'crush') {
    const trap = getEntity(world, ev.trap);
    if (trap) {
      trap.item.set = true;
      trap.look = 'trap-sprung';
    }
  }
}

// Put the raid into the world as entities (half blocks; y is the height).
function mirror(world, raid, env) {
  const gy = (p) => env.groundY(p.x / 2, p.z / 2);
  const keep = new Set();
  const put = (id, fields) => {
    keep.add(id);
    const e = getEntity(world, id) ?? addEntity(world, { id, raidThing: true });
    Object.assign(e, fields);
    return e;
  };
  for (const e of raid.enemies) {
    put(e.id, {
      position: { x: e.x, y: gy(e), z: e.z, facing: e.facing ?? 0 },
      look: e.look,
      act: e.state === 'walk' || e.state === 'back' ? 'walk' : e.state,
      // The lit torch before the throw, and the wet shield after fire.
      carry: e.state === 'torch' ? 'torch' : e.shield > 0 ? 'shield' : e.took ? 'sack' : e.state === 'retreat' ? raid.kinds[e.kind].gift ?? null : null,
      raider: { kind: e.kind, hits: e.hits, max: e.max, shield: e.shield > 0, torch: e.state === 'torch' },
    });
  }
  for (const s of raid.stones) {
    const p = stoneAt(raid, s);
    put(s.id, { position: { x: p.x, y: gy(raid.wall) + p.h, z: p.z, facing: 0 }, look: s.ball ?? 'stone' });
  }
  // A stone that missed lies on the road for a moment, so that short or long shows at the posts.
  for (const m of raid.marks) put(m.id, { position: { x: m.x, y: gy(m), z: m.z, facing: 0 }, look: m.look });
  // Before the first shot, the posts wait for a tap (the prediction): their caps are yellow.
  for (let i = 0; i < raid.posts.length; i++) {
    const post = getEntity(world, `post:${i + 1}`);
    if (!post) continue;
    const waiting = raid.predict.state === 'pending' && raid.enemies.some((e) => e.state !== 'retreat');
    // While the child sets a pull, the posts up to the pull light up (#55), also before the first
    // shot: the pull comes before the caps that wait for a tap.
    const on = (raid.pull ?? 0) >= raid.posts[i].d;
    post.look = `post-${i + 1}${on ? '-on' : waiting ? '-lit' : ''}`;
    if (waiting) post.raidTap = { what: 'post', id: raid.posts[i].d };
    else delete post.raidTap;
  }
  if (raid.per > 1) for (let n = 1; n < raid.posts.length * raid.per; n++) {
    const peg = n % raid.per ? getEntity(world, `peg:${n}`) : null;
    if (peg) peg.look = (raid.pull ?? 0) >= n * pressStep(raid) ? 'post-peg-on' : 'post-peg';
  }
  // A small ring on the road at the count of the pull: the count, not the arc and not the answer.
  if (raid.pull > 0) {
    const at = { x: raid.wall.x + raid.dir.x * raid.pull, z: raid.wall.z + raid.dir.z * raid.pull };
    put('ring:pull', { position: { ...at, y: gy(at), facing: 0 }, look: 'pull-ring' });
  }
  for (const t of raid.torches) {
    const p = torchAt(t);
    put(t.id, { position: { x: p.x, y: gy(t.from) + p.h, z: p.z, facing: 0 }, look: 'torch' });
  }
  // A torch that burns on the road: a source of fire only in a raid with fire.
  const fireTool = raid.tools.includes('fire');
  for (const f of raid.fires) put(f.id, { position: { x: f.x, y: gy(f), z: f.z, facing: 0 }, look: 'fire', hot: { r: 3 }, ...(fireTool ? { source: { id: f.id, kind: 'fire' } } : {}) });
  raid.wet.forEach((w, i) => put(`wet:${i}`, { position: { x: w.x, y: gy(w), z: w.z, facing: 0 }, look: w.r > 2.8 ? 'puddle' : 'puddle-small' }));
  for (const s of raid.spots) {
    if (!s.helper) continue;
    put(`helper:${s.id}`, { position: { x: s.helper.x ?? s.x, y: gy(s.helper.x ? s.helper : s), z: s.helper.z ?? s.z, facing: 0 }, look: s.look ?? 'woodcutter', act: s.helper.state === 'go' ? 'walk' : 'guard' });
  }
  // After two lost raids, a helper stands at the wall, beside the hero (#55).
  if (raid.helper) {
    const at = { x: raid.wall.x - raid.dir.z * 2.5 - raid.dir.x * 1.5, z: raid.wall.z + raid.dir.x * 2.5 - raid.dir.z * 1.5 };
    put('helper:wall', { position: { ...at, y: gy(at), facing: Math.atan2(raid.dir.x, raid.dir.z) }, look: raid.helper, act: 'guard' });
  }
  const bar = getEntity(world, 'bar:raid');
  if (bar) bar.look = bar.looks[raid.bar?.down > 0 ? 1 : 0];
  if (raid.bamboo) {
    put('bamboo:raid', { position: { x: raid.bamboo.x, y: gy(raid.bamboo), z: raid.bamboo.z, facing: 0 }, look: raid.bamboo.pulled ? 'bamboo-hole' : 'bamboo-clump', raidTap: { what: 'bamboo' } });
  }
  // The things of the raid that are gone now.
  for (const e of query(world, 'raidThing')) if (!keep.has(e.id) && !e.fixedThing) removeEntity(world, e.id);
}

// The end: the things of the raid go away, and Nghé follows the hero again.
function endRaid(world, friend) {
  for (const e of query(world, 'raidThing')) removeEntity(world, e.id);
  for (const id of ['zone:raid-traps', 'zone:raid-road']) removeEntity(world, id);
  for (const e of query(world, 'item')) if (e.item.task === 'raid') removeEntity(world, e.id);
  // The children of the court come back.
  for (const e of query(world, 'raidAway')) {
    delete e.raidAway;
    delete e.hidden;
  }
  // A trap in the hands went away too: the place system empties the hands in the next step.
  if (friend?.follow.goal) delete friend.follow.goal;
  removeEntity(world, 'raid');
  say(world, 'raidover', 'raid');
}

// Gióng rides away at the start of a raid of the soldiers (#142: "I didn't see him leave."): with
// his line he rides off to his side of the road and a little back, out of the view on a short way,
// and is gone. He never rides over the posts (#146: "Gióng came on his horse right to the bad
// soldier!"), and his ride goes on while the first lines of the elder are open, so that the posts
// are clear when the child counts.
const LEAVE = { speed: 8, far: 20 };
const STEED = 2; // blocks: the height of the seat of the iron horse (STEED_SEAT in src/world/figures.js)
function rideAway(world, raid, dt) {
  const c = getEntity(world, 'companion:raid');
  if (!c?.leave) return;
  c.leave.t += dt;
  const steed = getEntity(world, 'steed:raid');
  if (!c.leave.dir) {
    const s = Math.sign(across(raid, c.position)) || 1;
    const x = -raid.dir.z * s - raid.dir.x * 0.4;
    const z = raid.dir.x * s - raid.dir.z * 0.4;
    const n = Math.hypot(x, z);
    c.leave.dir = { x: x / n, z: z / n };
    c.leave.from = { x: c.position.x, z: c.position.z };
  }
  const d = c.leave.dir;
  for (const e of [c, steed].filter(Boolean)) {
    e.position.x += d.x * LEAVE.speed * dt;
    e.position.z += d.z * LEAVE.speed * dt;
    e.position.facing = Math.atan2(d.x, d.z);
  }
  if (Math.hypot(c.position.x - c.leave.from.x, c.position.z - c.leave.from.z) > LEAVE.far) for (const e of [c, steed].filter(Boolean)) removeEntity(world, e.id);
}
// The points of a raid that the companion must not hide (#146: "Gióng's horse was hiding the first
// post before!"): the posts, the road from the wall to the place where the enemies come in, and the
// hero. Half blocks.
export function raidSight(world, raid) {
  const posts = query(world, 'position').filter((e) => String(e.id).startsWith('post:')).map((e) => e.position);
  const hero = getEntity(world, 'hero')?.position;
  return [
    ...posts,
    ...framePoints(raid).map((p) => ({ ...p, y: posts[0]?.y ?? hero?.y ?? 0 })),
    raid.wall && { ...raid.wall, y: hero?.y ?? 0 },
    hero && { ...hero, heights: HERO_HEIGHTS },
  ].filter(Boolean);
}

// The place of the companion of a raid (#50): beside the road near the wall, as far as it can be
// from the sources (the jar, the brazier, the forge), the flags of the villagers, the pile of traps,
// and the gate, so that the companion never stands over a thing that the child must touch. A place
// where he hides no post, no part of the road, and not the hero comes first (#146). clear(p): he
// hides nothing there. Half blocks.
export function companionSpot(raid, pile = null, clear = () => true) {
  const side = { x: -raid.dir.z, z: raid.dir.x };
  const avoid = [...raid.sources, ...raid.spots, raid.gate, pile].filter(Boolean);
  let best = null;
  for (const s of [-9, -6, 6, 9]) {
    for (const b of [0, 3, 6]) {
      const p = { x: raid.wall.x + side.x * s - raid.dir.x * b, z: raid.wall.z + side.z * s - raid.dir.z * b };
      const score = Math.min(99, ...avoid.map((a) => Math.hypot(a.x - p.x, a.z - p.z))) - b * 0.2 + (clear(p) ? 100 : 0);
      if (!best || score > best.score) best = { p, score };
    }
  }
  return best.p;
}

// Set up a raid in the world: the raid (from createRaid), and its fixed things. def: the raid in
// data/raids.json. Units of def: map cells.
export function setupRaid(world, raid, def, env, looks = {}) {
  if (raidOf(world)) return null;
  const gy = (x, z) => env.groundY(x / 2, z / 2);
  const hb = (p) => ({ x: p[0] * 2, z: p[1] * 2 });
  const fixed = (id, p, look, extra = {}) => addEntity(world, { id, raidThing: true, fixedThing: true, position: { x: p.x, y: gy(p.x, p.z), z: p.z, facing: extra.facing ?? 0 }, look, ...extra });
  const r = addEntity(world, { id: 'raid', raid });
  // The children of the court by the road go home until the raid ends (#55): no child stands
  // between the posts and the enemies.
  for (const e of query(world, 'folkChild', 'position')) {
    if (e.hidden || offRoad(raid.keep, e.position).d >= AWAY) continue;
    e.hidden = true;
    e.raidAway = true;
  }
  // The distance posts, at the side of the road (a post shows its count as bands, no numeral).
  // postSide -1: on the far side of the road in the picture, so that no post hides who sits there (#236).
  const side = { x: -raid.dir.z, z: raid.dir.x };
  const row = { x: side.x * (def.postSide ?? 1) * 2.6, z: side.z * (def.postSide ?? 1) * 2.6 };
  const has = (t) => raid.tools.includes(t);
  if (has('sling')) raid.posts.forEach((p, i) => fixed(`post:${i + 1}`, { x: p.x + row.x, z: p.z + row.z }, `post-${i + 1}`));
  // Where a post stands for two or five presses (#236), a low peg stands at each press between the posts.
  if (has('sling') && raid.per > 1) {
    for (let n = 1; n < raid.posts.length * raid.per; n++) {
      const d = n * pressStep(raid);
      if (n % raid.per) fixed(`peg:${n}`, { x: raid.wall.x + raid.dir.x * d + row.x, z: raid.wall.z + raid.dir.z * d + row.z }, 'post-peg');
    }
  }
  // The line of each post across the road: an enemy who stands at the post stands on it (#151).
  if (has('sling')) raid.posts.forEach((p, i) => fixed(`postline:${i + 1}`, { x: p.x, z: p.z }, 'post-line', { facing: Math.atan2(raid.dir.x, raid.dir.z) }));
  const bars = def.barLooks ?? ['bar-up', 'bar-down'];
  if (raid.bar) fixed('bar:raid', { x: raid.gate.x - raid.dir.x * 1.5, z: raid.gate.z - raid.dir.z * 1.5 }, bars[0], { facing: Math.atan2(side.x, side.z), raidTap: { what: 'gate' }, looks: bars });
  for (const s of raid.spots) {
    s.look = looks.helpers?.[raid.spots.indexOf(s) % looks.helpers.length];
    fixed(`spot-mark:${s.id}`, s, 'spot', { raidTap: { what: 'spot', id: s.id } });
  }
  for (const s of raid.sources) fixed(`source:${s.id}`, s, s.kind === 'water' ? 'jar' : s.kind === 'fire' ? 'brazier' : 'forge', { source: { id: s.id, kind: s.kind } });
  if (def.companion) {
    // The posts are set: he hides none of them, nor the road or the hero at the wall.
    const az = env.view?.();
    const sight = raidSight(world, raid);
    const wallHero = { x: raid.wall.x, y: gy(raid.wall.x, raid.wall.z), z: raid.wall.z, heights: HERO_HEIGHTS };
    const clear = (p) => !Number.isFinite(az) || clearOf({ ...p, y: gy(p.x, p.z) }, FIGURES.rider, [...sight, wallHero], az, ELEVATION);
    const at = companionSpot(raid, def.pile ? hb(def.pile) : null, clear);
    const facing = Math.atan2(raid.dir.x, raid.dir.z);
    // Gióng grown rides his iron horse (#50): the horse, and Gióng on its back (steed: the height
    // of the seat in blocks, the same as STEED_SEAT of the figure in src/world/figures.js).
    // A companion that leaves (#142) rides his horse too.
    const steed = def.steed ?? (def.leaveKey ? STEED : null);
    if (steed) fixed('steed:raid', at, 'iron-steed', { facing });
    fixed('companion:raid', at, looks.companion ?? def.companion, { facing, ...(steed ? { riding: steed } : {}), ...(def.leaveKey ? { leave: { t: 0 } } : {}) });
  }
  // The pile of traps by the gate, and the part of the road for traps.
  if (has('traps') && def.pile && def.traps) {
    const p = hb(def.pile);
    addEntity(world, { id: 'zone:raid-traps', zone: { id: 'raid-traps', task: 'raid', rule: 'heap', accepts: 'trap', items: [], x: p.x, y: gy(p.x, p.z), z: p.z, cols: 3, step: 1.4 }, position: { x: p.x + 1, y: gy(p.x, p.z), z: p.z + 2, facing: 0 } });
    const zone = getEntity(world, 'zone:raid-traps').zone;
    for (let i = 0; i < def.traps; i++) {
      addEntity(world, { id: `trap:${i + 1}`, item: { kind: 'trap', size: 1, task: 'raid', zone: 'raid-traps', home: 'raid-traps', held: null, set: false }, position: { x: p.x, y: gy(p.x, p.z), z: p.z, facing: 0 }, look: 'trap' });
      zone.items.push(`trap:${i + 1}`);
    }
    packHeap(world, zone);
    // At grades K to 3 a trap goes only up to the last post: no enemy sits in a trap past it (#141).
    const to = raid.aimHold && raid.posts.length ? Math.min(def.road.to, Math.max(...raid.posts.map((q) => q.d))) : def.road.to;
    const a = { x: raid.wall.x + raid.dir.x * def.road.from, z: raid.wall.z + raid.dir.z * def.road.from };
    const b = { x: raid.wall.x + raid.dir.x * to, z: raid.wall.z + raid.dir.z * to };
    addEntity(world, {
      id: 'zone:raid-road',
      zone: {
        id: 'raid-road', task: 'raid', rule: 'road', accepts: 'trap', items: [], from: def.road.from, to,
        rect: { x0: Math.min(a.x, b.x) - LANE, x1: Math.max(a.x, b.x) + LANE, z0: Math.min(a.z, b.z) - LANE, z1: Math.max(a.z, b.z) + LANE },
      },
      position: { ...a, y: gy(a.x, a.z), facing: 0 },
    });
  }
  return r;
}

// The place system gives a trap in the hands to a zone of the raid: back on the pile, or on the
// road at the point of the tap (it snaps to the middle of the road, on the half-block grid). A
// place that has a trap already takes no other. Return true when the trap went in.
export function putRaid(world, e, zone, thing, at, env) {
  const r = raidOf(world);
  if (!r) return false;
  if (zone.rule === 'heap') {
    thing.item.zone = zone.id;
    zone.items.push(thing.id);
    packHeap(world, zone);
    return true;
  }
  if (zone.rule !== 'road' || r.raid.result) return false;
  const raid = r.raid;
  const d = Math.round(Math.max(zone.from, Math.min(zone.to, along(raid, at ?? e.position))));
  const taken = zone.items.some((id) => getEntity(world, id)?.item.slot === d);
  if (taken) return false;
  thing.item.zone = zone.id;
  thing.item.slot = d;
  zone.items.push(thing.id);
  const x = raid.wall.x + raid.dir.x * d;
  const z = raid.wall.z + raid.dir.z * d;
  thing.position = { x, y: env.groundY(x / 2, z / 2), z, facing: Math.atan2(raid.dir.x, raid.dir.z) };
  const ev = trapPut(raid, d);
  if (ev) world.events.push(ev);
  // The place of the trap, for the line of the villager (#135: a girl never learned whether she put
  // it at the right post).
  world.events.push({ type: 'trapput', id: thing.id, d, right: Boolean(ev) });
  return true;
}

// The point of a trap on the road for a tap: the snapped point, or null when the tap is not on
// the part of the road for traps.
export function roadPoint(world, p) {
  const r = raidOf(world);
  const zone = getEntity(world, 'zone:raid-road')?.zone;
  if (!r || !zone) return null;
  const raid = r.raid;
  const d = along(raid, p);
  const off = Math.abs((p.x - raid.wall.x) * -raid.dir.z + (p.z - raid.wall.z) * raid.dir.x);
  if (d < zone.from - 1 || d > zone.to + 1 || off > LANE + 1) return null;
  const k = Math.round(Math.max(zone.from, Math.min(zone.to, d)));
  return { x: raid.wall.x + raid.dir.x * k, z: raid.wall.z + raid.dir.z * k, d: k };
}
