// The finger pulls a thing of the open world (#241): a rod of the teacher, a plank, a stake, a bunch of herbs. The thing follows the
// finger, and it lies down in the place under it, or it goes back. The rules of each place stay the same as for the hands: this file
// only gives the take and the put to the world. What is not for the hands makes the small sign. The mats of the later works have
// their own pull (src/works/table.js). No DOM.
import { query, getEntity } from './world/state.js';
import { canPut, canTake, nearestPoint } from './world/zones.js';
import { canTakeWork, hasRoom } from './world/systems/work.js';

export const DROP_PAD = 1.6; // half blocks: a finger lets go this near a place, and the place takes the thing
const SELF = new Set(['heap', 'pile']); // the places where things come from

// o: { state(), hero(), open(task) (is this work open now?), put(item, zone, at), sign(target), act(id) }
// act(id): a thing that does an act where the finger lets go, and lies in no place: the hot iron at the trough, the chalk on the
// bamboo, the rope on the mat, a trap on the road. Null, or { near(p) (is the finger at its place?), run(p), at }.
export function createHandPull(o) {
  let held = null; // { id, from: its position before the pull }
  const zoneOf = (e) => (e.item.zone ? getEntity(o.state(), `zone:${e.item.zone}`) : null);
  const away = (z, p) => { const q = nearestPoint(z, p); return Math.hypot(q.x - p.x, q.z - p.z); };
  function can(id) {
    const e = getEntity(o.state(), id);
    if (e?.position && !e.hidden && !e.item?.held && !o.hero().hands?.holds && !o.hero().fall && o.act(id)) return true;
    if (!e?.item || e.hidden || e.item.held || e.item.fixed || e.item.set || e.item.model || e.item.inHand || !e.position) return false;
    const h = o.hero();
    if (h.hands?.holds || h.fall || !o.open(e.item.task)) return false;
    const z = zoneOf(e);
    return z && !z.zone.items.includes(id) ? false : z?.zone.rule === 'span' || z?.zone.rule === 'pile' ? canTake(z.zone, id) : canTakeWork(o.state(), e);
  }
  // The places that would take this thing, but not the one where it lies.
  function takers(id) {
    const e = getEntity(o.state(), id);
    if (!e?.item) return [];
    return query(o.state(), 'zone', 'position').filter((z) => z.zone.accepts && z.zone.id !== e.item.zone && o.open(z.zone.task ?? z.zone.id) && canPut(z.zone, e) && hasRoom(z.zone, e));
  }
  function back() {
    const e = held && getEntity(o.state(), held.id);
    if (e && !e.item?.held) e.position = { ...held.from };
    held = null;
  }
  return {
    can,
    takers,
    place: (id) => o.act(id)?.at ?? null,
    back,
    get id() { return held?.id ?? null; },
    // The finger is over a point now ({ x, z }, half blocks; y: the top of the ground there).
    move(id, p) {
      if (held?.id !== id) {
        back();
        if (!can(id)) return false;
        held = { id, from: { ...getEntity(o.state(), id).position } };
      }
      const e = getEntity(o.state(), id);
      if (!e || e.item?.held) { held = null; return false; }
      Object.assign(e.position, { x: p.x, z: p.z, y: (p.y ?? held.from.y) + 0.6 });
      return true;
    },
    // The finger is up at a point. Return the id of the place that got the thing, or null.
    drop(id, p) {
      if (held?.id !== id) return null;
      back();
      const e = getEntity(o.state(), id);
      if (!p || !can(id)) return null;
      const act = o.act(id);
      if (act) {
        if (act.near(p)) act.run(p);
        else o.sign({ ground: { x: p.x / 2, y: p.z / 2 } });
        return null;
      }
      const own = zoneOf(e);
      const all = takers(id).map((z) => ({ z, d: away(z, p) })).filter((q) => q.d <= DROP_PAD);
      // In its own place the thing stays; where two places touch, the one under the finger wins, and a place to work before a heap.
      if (own && away(own, p) === 0) return null;
      all.sort((a, b) => a.d - b.d || SELF.has(a.z.zone.rule) - SELF.has(b.z.zone.rule));
      const to = all[0]?.z ?? null;
      if (!to) { o.sign({ ground: { x: p.x / 2, y: p.z / 2 } }); return null; }
      o.put(id, to, { x: p.x, z: p.z });
      return to.zone.id;
    },
  };
}
