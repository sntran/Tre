// The world state: plain data for one map. It holds the entities, the clock, the seed, the map
// id, the commands for the next step, and the events of the last step. No functions, no DOM,
// no WebGL, so that the state can be saved, compared, and tested.
//
// An entity is a plain object with an `id` and optional components, for example
// { id: 'hero', position: { x, y, z, facing }, motion: { vx, vz, speed }, look: 'hero' }.
// Components hold only data: numbers, strings, booleans, arrays, and plain objects.
//
// Units: a position is on the half-block grid. x goes east, z goes south (map y), and y goes up.
// One map cell is 2 half blocks, so map x = position.x / 2.

export const HALF = 2; // half blocks in one map cell

// seed: a 32-bit number. map: the id of the map. clock: { minutes } (see clock.js).
export function createWorldState({ seed = 1, map = null, clock = { minutes: 0 } } = {}) {
  return {
    seed: seed >>> 0,
    rng: seed >>> 0, // the state of the seeded random numbers (src/core/rng.js)
    map,
    clock: { minutes: clock.minutes },
    paused: false, // true while a dialogue or a panel is open
    sky: null, // the light, the rain, and the river of this hour (see systems/sky.js)
    wind: null, // the wind: { x, z (the direction it blows to), strength (0 to 1) } (see systems/sky.js)
    tick: 0, // the number of steps
    nextId: 1,
    entities: [],
    commands: [], // input for the next step: { type, id, ... }
    events: [], // what happened in the last step: { type, id, ... }
  };
}

// The entities by their id (#226: four times slower, one frame of the yard at Tết took 40 ms, and most of the time went
// into the search for one entity in the list). The index is not a part of the world: it belongs to the list, and a list
// that somebody changed directly gets a new index.
const INDEX = new WeakMap(); // the list of entities → { ids, n, last }
function idsOf(list) {
  let ix = INDEX.get(list);
  if (ix && ix.n === list.length && ix.last === list[list.length - 1]) return ix.ids;
  ix = { ids: new Map(), n: list.length, last: list[list.length - 1] };
  for (const e of list) if (!ix.ids.has(e.id)) ix.ids.set(e.id, e);
  INDEX.set(list, ix);
  return ix.ids;
}

// Add an entity. Give an id (a string) or get the next number. Return the entity.
export function addEntity(world, components = {}) {
  const id = components.id ?? world.nextId++;
  const ids = idsOf(world.entities);
  if (ids.has(id)) throw new Error(`The entity ${id} is already in the world`);
  const entity = { ...structuredClone(components), id };
  world.entities.push(entity);
  ids.set(id, entity);
  Object.assign(INDEX.get(world.entities), { n: world.entities.length, last: entity });
  return entity;
}

export function removeEntity(world, id) {
  const e = getEntity(world, id);
  if (!e) return null;
  world.entities.splice(world.entities.indexOf(e), 1);
  INDEX.delete(world.entities);
  return e;
}

export function getEntity(world, id) {
  return idsOf(world.entities).get(id) ?? null;
}

// All entities that have each of the named components, in the order they were added.
export function query(world, ...names) {
  const out = [];
  each: for (const e of world.entities) {
    for (const n of names) if (e[n] === undefined) continue each;
    out.push(e);
  }
  return out;
}

// Input for the next step. The step reads the commands and then clears them.
export function command(world, cmd) {
  world.commands.push(structuredClone(cmd));
}

// The acts of the work of an entity that a system takes (the commands of one step, in their
// order): the acts that match go out of the list; the others stay for the next system.
export function takeWork(e, match) {
  const list = e.work ?? [];
  const mine = list.filter(match);
  const rest = list.filter((w) => !match(w));
  if (rest.length) e.work = rest;
  else delete e.work;
  return mine;
}
