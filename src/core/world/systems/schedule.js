// Schedules: the day of each person and animal, from the plans in data/world/people.json and
// data/world/life.json and the clock. The system sets the goal of the steering. At home time a
// person walks to the foot of the ladder, climbs, and goes in (hidden); in the morning the person
// comes out and climbs down. A person with no house, or a person who is part of the quest at night
// (schedule.stay), stays out with a lantern. Chickens go to their coop and sit, ducks sit on the
// bank, the owl comes at night, the birds fly at dawn and at dusk, and the buffalo of another family
// sleeps in the shade at noon. In the day the mender (schedule.mends)
// walks to each pot that waits to be made whole, and sets a new one.
export const WRITES = ['schedule', 'steer', 'position', 'hidden', 'act', 'carry', 'broken', 'events'];

import { query, getEntity } from '../state.js';
import { faceOf } from '../move.js';
import { turnToward } from './react.js';
import { DAY_MINUTES } from '../clock.js';

// Half blocks from the wall of a raid that goes on: the area of the raid, where no sleeper snores.
const RAID_QUIET = 80;
const nearRaid = (world, p) => {
  const raid = world.entities.find((x) => x.id === 'raid')?.raid;
  return Boolean(raid && !raid.result && p && Math.hypot(p.x - raid.wall.x, p.z - raid.wall.z) < RAID_QUIET);
};

// A scene borrows a person: the person stays at the place of the scene until the scene ends (a talk at a
// work, a gathering, the well of the jars, the wall of a raid). Two scenes can hold a person at the same
// time: the last place counts, and the own place comes back when no scene is left (#209: the second scene
// kept the place of the first one as the home of bà lang).
export function borrow(e, scene, spot) {
  const sc = e.schedule;
  sc.own ??= { spot: sc.spot, hold: sc.hold ?? false };
  sc.lent = [...(sc.lent ?? []).filter((x) => x.scene !== scene), { scene, spot }];
  sc.spot = spot;
  sc.hold = true;
}
export function giveBack(e, scene) {
  const sc = e?.schedule;
  if (!sc?.lent) return;
  sc.lent = sc.lent.filter((x) => x.scene !== scene);
  sc.spot = sc.lent.at(-1)?.spot ?? sc.own.spot;
  if (sc.lent.length) return;
  if (!sc.own.hold) delete sc.hold;
  delete sc.own;
  delete sc.lent;
}

export const CLIMB_SECONDS = 2.5;
const TURN = 5; // radians a second
const WAITS = 12; // ticks: the session says again and again that the star is there (starPeopleWait)
const waitsFor = (e, world) => { const d = (world.tick ?? 0) - (e.schedule.waits ?? -Infinity); return d >= 0 && d <= WAITS; };

// The step of a plan at an hour: the last step that started before the hour (the plan wraps
// around midnight).
export function stepAt(plan, hour) {
  let out = plan[plan.length - 1];
  for (const s of plan) if (s.from <= hour) out = s;
  return out;
}

// A person at work now: in the world (not hidden), and not on the way home or at home by the plan
// of the day (unless the person stays out for the quest). The lines of a task come from a person at
// work; else from Nghé (#51).
export function atWork(e, minutes) {
  if (!e || e.hidden) return false;
  const sc = e.schedule;
  if (!sc?.plan || sc.stay || sc.hold) return true;
  const at = stepAt(sc.plan, (minutes % 1440) / 60).at;
  return at !== 'home' && at !== 'gone' && at !== 'bed';
}

// Put an entity at the place of its plan at an hour (when its chunk wakes, it is where its day put
// it: a villager whose day put her at the well is at the well; a person at home is in the house).
export function placeBySchedule(e, hour, env) {
  const sc = e.schedule;
  if (!sc || !e.position) return;
  const at = stepAt(sc.plan, hour).at;
  const home = sc.home ? env.homes[sc.home] : null;
  let p = null;
  if (at === 'home' && home && !sc.stay) {
    p = home.base;
    e.hidden = true;
  } else if (at === 'gone') e.hidden = true;
  else if (at === 'spot' || at === 'home') p = sc.spot;
  else if (at === 'bed') p = sc.bed;
  else if (env.places[at]) p = { x: env.places[at].x + (sc.offset?.x ?? 0), z: env.places[at].z + (sc.offset?.z ?? 0) };
  if (!p) return;
  e.position.x = p.x;
  e.position.z = p.z;
  e.position.y = env.groundY(p.x / 2, p.z / 2);
}

export function schedule(world, dt, rng, env) {
  const hour = (world.clock.minutes % DAY_MINUTES) / 60;
  const night = world.sky?.night ?? 0;
  for (const e of query(world, 'schedule', 'position')) {
    const sc = e.schedule;
    // The person of a task stays at the spot of the work while the child works there (hold, #74).
    const plan = sc.hold ? { at: 'spot' } : stepAt(sc.plan, hour);
    let at = plan.at;
    const home = sc.home ? env.homes[sc.home] : null;
    if (at === 'home' && (!home || sc.stay)) at = 'spot';
    e.carry = at === 'spot' && sc.home !== undefined && night > 0.3 ? 'lantern' : undefined;
    if (e.carry === undefined) delete e.carry;
    e.act = plan.act && e.steer?.arrived ? plan.act : undefined;
    if (e.act === undefined) delete e.act;
    // A sleeper snores now and then, but not near a raid that goes on (#121: a girl of grade 1
    // heard the snore as a clue of the raid).
    if (e.act === 'sleep' && rng.next() < dt / 4 && !nearRaid(world, e.position)) world.events.push({ type: 'snore', id: e.id, sound: 'snore' });
    // The star is on this person and the child is near (#237): they stand still and turn to the child.
    if (waitsFor(e, world) && at !== 'gone' && !e.hidden && !sc.hold && !(sc.climb > 0) && !(sc.down > 0)) {
      goTo(e, null, env);
      const h = getEntity(world, 'hero')?.position;
      if (h && !((e.motion?.speed ?? 0) > 0.5)) e.position.facing = turnToward(e.position.facing ?? 0, faceOf(h.x - e.position.x, h.z - e.position.z), dt * TURN);
      continue;
    }
    // In and out of the house.
    if (at === 'home') {
      if (e.hidden) continue;
      if (sc.climb > 0) {
        climb(e, home, dt, 1);
        if (sc.climb >= 1) {
          e.hidden = true;
          sc.climb = 0;
          world.events.push({ type: 'home', id: e.id, home: sc.home });
        }
        continue;
      }
      goTo(e, { x: home.base.x, z: home.base.z }, env);
      if (Math.hypot(home.base.x - e.position.x, home.base.z - e.position.z) < 0.8) {
        sc.climb = 0.001;
        e.climb = true;
      }
      continue;
    }
    // The plan changed in the middle of a climb up: climb down again from there.
    if (sc.climb > 0 && !e.hidden) {
      sc.down = sc.climb;
      sc.climb = 0;
    }
    if (sc.home && (e.hidden || sc.down > 0)) {
      // Morning: out of the door and down the ladder.
      if (e.hidden) {
        delete e.hidden;
        sc.down = 1;
        e.climb = true;
        world.events.push({ type: 'out', id: e.id, home: sc.home });
      }
      climb(e, home, dt, -1);
      continue;
    }
    if (at === 'gone') {
      e.hidden = true;
      continue;
    }
    if (e.hidden) {
      delete e.hidden;
      if (sc.spot) Object.assign(e.position, { x: sc.spot.x, z: sc.spot.z });
    }
    if (!e.steer) {
      // A thing that does not walk (the owl) sits at its spot.
      if (sc.spot) Object.assign(e.position, { x: sc.spot.x, y: sc.spot.y ?? e.position.y, z: sc.spot.z });
      continue;
    }
    let target = null;
    if (at !== 'bed') delete sc.bank;
    // The mender goes to a broken pot first.
    if (sc.mends && at === 'spot' && night < 0.5) {
      const pot = query(world, 'broken', 'position').find((p) => p.broken.due);
      if (pot) {
        if (Math.hypot(pot.position.x - e.position.x, pot.position.z - e.position.z) < 2.6) pot.broken.mended = true;
        else {
          goTo(e, pot.position, env);
          continue;
        }
      }
    }
    // The place of a person in a talk (scene, #158: side by side for the camera) wins for its time.
    if (sc.scene && (sc.scene.until ?? 0) > (world.tick ?? 0) && at !== 'gone' && !e.hidden) {
      goTo(e, sc.scene, env);
      continue;
    }
    // The person of a task steps to the side while the child works (aside, #87).
    if (at === 'spot') target = (sc.hold && sc.aside) || sc.spot;
    else if (at === 'bed' && e.steer.medium === 'water') target = (sc.bank ??= env.bankNear(e.position.x, e.position.z));
    else if (at === 'bed') target = sc.bed;
    else if (at !== 'range' && env.places[at]) target = { x: env.places[at].x + (sc.offset?.x ?? 0), z: env.places[at].z + (sc.offset?.z ?? 0) };
    goTo(e, target, env);
  }
}

// Walk to a target on a way around houses and water (a path of cells); the steering goes from
// point to point and slows down only at the end.
function goTo(e, target, env) {
  const sc = e.schedule;
  const s = e.steer;
  if (!target) {
    s.goal = null;
    s.pass = false;
    delete sc.way;
    return;
  }
  const key = `${Math.round(target.x * 10)},${Math.round(target.z * 10)}`;
  if (sc.wayTo !== key || !sc.way) {
    sc.wayTo = key;
    const far = Math.hypot(target.x - e.position.x, target.z - e.position.z) > 4;
    const way = far && s.medium === 'land' ? env.path(e.position, target) : null;
    sc.way = way ? [...way.slice(0, -1), { x: target.x, z: target.z }] : [{ x: target.x, z: target.z }];
  }
  while (sc.way.length > 1 && Math.hypot(sc.way[0].x - e.position.x, sc.way[0].z - e.position.z) < 1.2) sc.way.shift();
  s.goal = { ...sc.way[0] };
  s.pass = sc.way.length > 1;
}

// Up the ladder (dir 1) or down (dir -1): from the foot to the top, and in at the door.
function climb(e, home, dt, dir) {
  const sc = e.schedule;
  const key = dir > 0 ? 'climb' : 'down';
  sc[key] = dir > 0 ? Math.min(1, sc[key] + dt / CLIMB_SECONDS) : Math.max(0, sc[key] - dt / CLIMB_SECONDS);
  const k = sc[key];
  const a = home.base;
  const b = home.top;
  e.position.x = a.x + (b.x - a.x) * k;
  e.position.y = a.y + (b.y - a.y) * k;
  e.position.z = a.z + (b.z - a.z) * k;
  e.position.facing = dir > 0 ? Math.PI : 0;
  if (e.motion) e.motion.speed = 3;
  if (dir < 0 && k <= 0) {
    delete sc.down;
    delete e.climb;
  }
  if (dir > 0 && k >= 1) delete e.climb;
}
