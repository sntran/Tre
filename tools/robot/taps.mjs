// The law of the finger (#199): a tap on the middle of the drawn body of a thing that a line names, or
// that a work asks for, chooses that thing: on the phone and on the iPad, at the four turns of the view.
// The robot child (tools/robot/robot.mjs) and the child of the whole era (tests/era-whole.js) check it.
import { tapTarget, matFinger, matPoint, dropOver, sessionCamera, sessionScreen, bodyUnder, animalOf } from '../../src/world/hit.js';
import { partsOf, middleOfBody, rayMeets } from '../../src/world/body.js';
import { TURNS } from '../../src/world/sight.js';
import { getEntity } from '../../src/core/world/state.js';

const landAnimal = (e) => Boolean(animalOf(e)) && !e.item;

export const SCREENS = [{ width: 390, height: 844 }, { width: 1180, height: 820 }];
const EDGE = 24; // pixels: a thing nearer to the edge of the screen than this is not in the view

// The things that a child can be asked to tap now: [{ id, e }].
export function asked(session) {
  const list = session.state.entities;
  const out = new Map();
  const add = (e) => { if (e?.position && !e.hidden && e.look && !e.item?.inHands && !e.item?.held) out.set(e.id, e); };
  for (const e of list) {
    if (e.follow?.target === 'hero') add(e);
    // The smith bends the bars himself: a bar in his hands is over the other bar, and no line asks for a tap.
    else if (e.item?.kind === 'iron' && list.some((q) => q.zone?.test?.stage != null)) continue;
    // The boat of the fisher takes no tap on its trip, and no line asks for one.
    else if (e.item?.kind === 'boat' && list.some((q) => q.zone?.trial === 'fisher' && q.zone.trip)) continue;
    else if (e.raidTap) add(e);
    else if (e.item?.fixed && session.openThing(e.id) && ['boat', 'bellows', 'trough', 'rack', 'iron', 'pz', 'pzpot', 'pzjar'].includes(e.item.kind)) add(e);
    else if (/^mat:share-/.test(e.id)) add(e);
    // The person of a small event ("chạm vào cô"), and an animal of the land (the answer of a riddle).
    else if ((e.person && /^event:/.test(e.id)) || landAnimal(e)) add(e);
    // A stem of the staffs, and a stake of the row that the fisher asks to pull out.
    else if (['culm', 'stake'].includes(e.item?.kind) && (e.item.kind === 'culm' || (e.item.zone === 'line' && !e.item.set)) && session.openThing(e.id)) add(e);
  }
  add(getEntity(session.state, session.helper() ?? ''));
  if (session.calling()?.asked) for (const ref of ['smith', 'healer', 'teacher', 'fisher', 'woodcutter']) add(getEntity(session.state, `npc:${ref}`));
  return [...out.values()];
}
// Is this the target of a tap on e?
function chose(t, e, session) {
  if (!t) return false;
  if (e.raidTap) return JSON.stringify(t.raid) === JSON.stringify(e.raidTap) || t.thing === e.id;
  const id = t.pet ?? t.person ?? t.thing ?? t.animal ?? null;
  if (id === e.id) return true;
  // One animal of a flock is as good as the animal beside it.
  if (t.animal && landAnimal(e)) return getEntity(session.state, t.animal)?.kind === e.kind;
  // While a person shows a work, the thing of the show lies on the thing of the child.
  if (id === `${e.id}-demo`) return true;
  // A tap on a stake in the boat is a tap on the boat (src/core/session.js), and a tap on a mat of the
  // share is a tap on its ground.
  if (e.id === 'boat:fisher' && getEntity(session.state, id ?? '')?.item?.zone === 'boat') return true;
  // The bars of the smith lie on the place of his work.
  if (e.item?.kind === 'iron' && t.ground) return Boolean(session.taskPlaceAt(t.ground.x, t.ground.y, 0));
  if (/^mat:share-/.test(e.id) && getEntity(session.state, 'hero').hands?.holds) return Boolean(t.ground) && session.taskPlaceIdAt(t.ground.x, t.ground.y) === e.id.slice(4);
  if (/^mat:share-/.test(e.id)) return getEntity(session.state, id ?? '')?.item?.zone === e.id.slice(4) || (t.ground && session.taskPlaceAt(t.ground.x, t.ground.y, 0));
  return false;
}
// The places that a line asks to touch: a bed of bà lang ("Chạm vào luống nào"), a desk of the teacher, and
// a row of planks of the guess at the bridge: [{ id, at (blocks), ok(target) }].
function places(session) {
  const list = session.state.entities;
  const out = [];
  for (const e of list) {
    const place = e.zone?.id ?? '';
    if (/^(bed|desk)-/.test(place) && session.taskPlaceAt(e.position.x / 2, e.position.z / 2, 0)) {
      out.push({ id: e.id, at: { x: e.position.x / 2, y: e.position.y / 2 + 0.1, z: e.position.z / 2 }, ok: (t) => {
        const thing = getEntity(session.state, t?.thing ?? '');
        return thing?.item?.zone === place || thing?.item?.home === place || Boolean(t?.ground && session.taskPlaceAt(t.ground.x, t.ground.y, 0));
      } });
    } else if (e.guess && e.guess.left === undefined && !e.hidden && !getEntity(session.state, 'hero').hands?.holds) {
      out.push({ id: e.id, at: { x: e.position.x / 2, y: e.position.y / 2 + 0.1, z: e.position.z / 2 + (e.guess.len ?? 4) / 4 }, ok: (t) => t?.guess?.n === e.guess.n });
    }
  }
  return out;
}
// The taps that choose another thing: [{ id, got, screen, turn }]. A thing with another body in front
// of its middle is not under the finger there.
export function wrongTaps(session) {
  const out = [];
  const hero = getEntity(session.state, 'hero');
  // With a thing in the hands, the row of the fisher and the places of the work take the tap for the put.
  const busy = (e) => hero.hands?.holds && (landAnimal(e) || e.item?.zone === 'line');
  const list = asked(session).filter((e) => !busy(e) && Math.hypot(e.position.x - hero.position.x, e.position.z - hero.position.z) < 30);
  const spots = places(session).filter((q) => Math.hypot(q.at.x - hero.position.x / 2, q.at.z - hero.position.z / 2) < 15);
  if (!(list.length || spots.length) || session.screen) return out;
  // At a mat the view has one turn, the turn of the moment when the child sat down (#230: the buttons of the turn are away).
  const open = session.workOpen?.();
  const turns = open && session.workState(open)?.sits ? [session.viewAngle()] : TURNS;
  for (const size of SCREENS) {
    for (const [turn, az] of turns.entries()) {
      const cam = sessionCamera(session, { az, ...size });
      const w = sessionScreen(session, cam);
      for (const q of spots) {
        const p = cam.project(q.at.x, q.at.y, q.at.z);
        if (p.x < EDGE || p.y < EDGE || p.x > size.width - EDGE || p.y > size.height - EDGE) continue;
        if (bodyUnder(p, cam, w.bodies)) continue; // a person or Nghé stands in front of the middle
        const t = tapTarget(p, w);
        if (!q.ok(t)) out.push({ id: q.id, got: JSON.stringify(t).slice(0, 110), screen: size.width, turn });
      }
      for (const e of list) {
        const at = { x: e.position.x / 2, y: (e.position.y ?? 0) / 2, z: e.position.z / 2 };
        const parts = partsOf(e.look, session.lookOf(e.look));
        const m = middleOfBody(at, e.position.facing ?? 0, parts);
        const p = cam.project(m.x, m.y, m.z);
        if (p.x < EDGE || p.y < EDGE || p.x > size.width - EDGE || p.y > size.height - EDGE) continue;
        const own = rayMeets(cam.ray(p.x, p.y), at, e.position.facing ?? 0, parts);
        const front = bodyUnder(p, cam, w.bodies);
        // With a sack in the hands, a mat of the share comes before each person in front of it (#203).
        const mat = hero.hands?.holds && /^mat:share-/.test(e.id);
        if (!mat && front && front.id !== e.id && front.target.pet !== e.id && (own === null || front.t < own)) continue;
        const t = tapTarget(p, w);
        // Nghé steps out of the way of a work: a thing of the work under the finger comes before her.
        const work = (e.follow || landAnimal(e)) && (t?.ground ? session.taskPlaceAt(t.ground.x, t.ground.y, 0) : t?.thing && session.openThing(t.thing));
        if (work) continue;
        // A work, a raid, and the guess at the bridge come before an animal and before Nghé: the broken span,
        // and a post of the road for the trap in the hands.
        if (landAnimal(e) && (t?.guess || t?.raid)) continue;
        // So do the things on the mat of a work (#224): Nghé and the chickens sit beside it.
        if ((landAnimal(e) || e.follow) && t?.work && session.workOpen()) continue;
        if (e.follow && t?.ground && session.openSpanAt(t.ground.x, t.ground.y)) continue;
        if (/^post:/.test(t?.thing ?? '') && getEntity(session.state, hero.hands?.holds ?? '')?.item?.kind === 'trap') continue;
        // A thing of the raid or of the work that stands in front of its middle covers it too (a stem of the
        // staffs in front of the woodcutter).
        const other = t?.thing ? getEntity(session.state, t.thing) : t?.raid && session.state.entities.find((q) => q.raidTap && q.look && q.position && JSON.stringify(q.raidTap) === JSON.stringify(t.raid));
        const cover = other ? rayMeets(cam.ray(p.x, p.y), { x: other.position.x / 2, y: (other.position.y ?? 0) / 2, z: other.position.z / 2 }, other.position.facing ?? 0, partsOf(other.look, session.lookOf(other.look))) : null;
        if (cover !== null && (own === null || cover < own)) continue;
        if (!chose(t, e, session)) out.push({ id: e.id, got: JSON.stringify(t).slice(0, 110), screen: size.width, turn });
      }
    }
  }
  return out;
}

// The pull of a real finger, in pixels (#226, #231): it goes down at h.from, a point of the mat, or on the drawn thing at
// its own height, and it goes up at h.drop, or on the middle of the drawn body of the person or the pot there. h: the hand
// of the work (session.workHand()); off: how far beside that point the finger goes up (pixels). Return { work, at, drop }
// for the command of a tap, or null when the finger takes nothing.
export function fingerPull(session, h, { size = SCREENS[0], off = [0, 0] } = {}) {
  const spots = session.workTargets();
  const own = spots.find((s) => s.id === h.id);
  if (!own) return null;
  const cam = sessionCamera(session, { az: session.viewAngle(), ...size });
  const px = (q) => cam.project(q.x / 2, q.y / 2, q.z / 2);
  const p = px(h.from ? { x: h.from.x, y: own.floor ?? 0, z: h.from.z } : own.at);
  const to = session.workTakers(h.id).filter((t) => t.body).map((t) => ({ t, d: Math.hypot(t.at.x - h.drop.x, t.at.z - h.drop.z) })).sort((a, b) => a.d - b.d)[0]?.t.body;
  const end = to ? cam.project(...Object.values(middleOfBody(to, to.facing, partsOf(to.key, to.look)))) : px({ x: h.drop.x, y: own.floor ?? 0, z: h.drop.z });
  return pullFrom(session, cam, p, { x: end.x + off[0], y: end.y + off[1] });
}
// The same between two points of the screen.
export function pullFrom(session, cam, p, q) {
  const spots = session.workTargets();
  const { pull } = matFinger(p, cam, spots, null);
  if (!pull) return null;
  const floor = spots[0].floor;
  return { work: pull, at: matPoint(p, cam, floor), drop: { ...matPoint(q, cam, floor), over: dropOver(q, cam, session.workTakers(pull)) } };
}
