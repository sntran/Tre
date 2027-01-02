// A work at a mat (#219): the child sits at one place, the things lie around, and a person of the village sits near.
// This is the part that all works at a mat share: the places on the mat, the things that move from one place to
// another, the hand of the child, and the help after two tries that do not fit (#215).
// The hand decides (#227): a touch chooses a thing, and the child sees and hears it at once (a hop, a pale ring, its
// name). A second touch on it, the big button, a touch on its place, or a finger that pulls it there does the act.
// No DOM, no WebGL, and no name of a work.
//
// The places are in half blocks from the middle of the mat, as the child sees them: u to the right, v down the
// screen, up over the ground. When the child turns the view, the mat turns with it: nothing hides behind a person.
import { getEntity, removeEntity } from '../core/world/state.js';
import { ON_MAT } from './place.js';
import { extentOf, tetKey } from '../world/tetthings.js';
import { VIEW as CAMERA } from '../world/view.js';

const SEAT = -0.55; // how low a person sits
const FAILS = 2; // so many tries that do not fit bring the help (#215)
const ASKS = 3; // so many presses with no choice bring the help too, and two in K (#232)
const PRESSES = 12; // so many presses with nothing new do the same
const IN_TURN = 0.13; // seconds from the hop of one thing to the hop of the next one
const FRONT = 6; // half blocks more before the mat, where a person would stand before the things
const LEAVE = 0.45; // seconds of the stick: the child stands up
const HALF = Math.SQRT1_2;
export const REACH = 2.4; // half blocks around a thing that a finger can touch
// So many half blocks down the mat look like one half block up, as the camera looks (#231: a guess of 1.7 laid each string
// 13 pixels beside the finger).
export const LOW = 1 / Math.tan(CAMERA.elevation);
const mix = (a, b, k) => a + (b - a) * k;

// The place on the ground: u, v (as the child sees them) to the side of the mat (x, z).
export const flat = (u, v) => ({ x: (v + u) * HALF, z: (v - u) * HALF });

// ctx: what a work can use of the game (src/works/index.js). o: { id, person (the entity of the person who sits
// with the child), child, host (places [u, v, up]), centre: { frame, at } (a cell of a frame of the map), room (the space that stays clear),
// extras (a function: things beside the work that answer a touch at each time: { id, u, v, r, touch(), still (a finger
// never pulls it: the gifts stood under the cake and went with it, #231) }),
// lamps (at night: [u, v]), light (the lights of the mat: [u, v, r, clear, flat], or a function that gives them), mat (the
// woven mat under the work, straight to the picture: { at, size }), view (what the camera shows: [u, v, up], or a function) }.
const VIEW_OF = (o) => (typeof o.view === 'function' ? o.view() : o.view) ?? [[-6, -5], [6, -5], [-6, 9], [6, 9]];
// Two works can hold the same person: the guests of the morning sit at the mat, and some of them eat at the cut (#229).
// The last work that seated a person moves them.
const HOLDS = new WeakMap(); // entity -> the id of the work
export function createTable(ctx, o) {
  const things = new Map(); // id -> { u, v, up, turn, look, fly, ... }
  let timers = [];
  let now = 0;
  let on = false; // the work is open (its things lie on the mat)
  let sits = false; // the child sits at the mat
  let freed = false; // the child plays in the yard, and Nghé and the others may walk over the mat
  let rests = false; // the persons and the things stay, and another work has the child (#229)
  let mid = null; // the middle of the mat, in half blocks of the world
  let step = null; // the part of the work that goes on (see begin)
  let chosen = null; // the thing that the child touched
  let pushed = 0; // seconds of the stick
  let back = null; // the child walks back to the mat after a touch on this thing
  let homes = null; // where the persons stood before
  let seated = new Map(); // entity -> { u, v }
  let framed = null;
  const guests = new Set(); // the persons who came only for this work

  // The same work with another person at another place (#225: the wrap with Lang Liêu). h: { person, centre, words (a key of
  // a line gives the key of the line of that person) }, or null for the first person again.
  const own = { person: o.person, centre: o.centre };
  let words = null;
  const host = (h) => { Object.assign(o, own, h ? { person: h.person, centre: h.centre } : {}); words = h?.words ?? null; };
  const world = () => ctx.world();
  const ent = (id) => getEntity(world(), id);
  const name = (id) => `${o.id}:${id}`;
  const turnNow = () => Math.round((ctx.view() - Math.PI / 4) / (Math.PI / 2)) * (Math.PI / 2);

  // A place of the mat in the world.
  function at(u, v, up = 0) {
    const p = flat(u, v);
    const a = turnNow();
    const x = mid.x + p.x * Math.cos(a) + p.z * Math.sin(a);
    const z = mid.z - p.x * Math.sin(a) + p.z * Math.cos(a);
    return { x, y: mid.y + up, z };
  }

  // The place of the mat under a point of the world: [u, v].
  function place({ x, z }) {
    const a = turnNow();
    const [dx, dz] = [x - mid.x, z - mid.z];
    const [px, pz] = [dx * Math.cos(a) - dz * Math.sin(a), dx * Math.sin(a) + dz * Math.cos(a)];
    return [(px - pz) * HALF, (px + pz) * HALF];
  }

  // The place of the mat where the finger is on a thing of the height up (#237). The point of a finger is on the ground, and
  // a thing over the ground looks higher in the picture: the grains fell 50 pixels beside the finger. down: the other way,
  // from a place on the thing to the point of the finger.
  let grip = {}; // the last thing under the finger and its height: its spot can go while the finger still pulls
  const highOf = (id) => { const s = spotOf(id); if (s) grip = { id, up: s.up ?? 0 }; return grip.id === id ? grip.up : 0; };
  const onThing = (id, p) => { const [u, v] = place(p); return [u, v + highOf(id) * LOW]; };
  const down = (id, [u, v]) => [u, v - highOf(id) * LOW];

  // ---------------------------------------------------------------- The things
  // A thing that is put again is a new thing: nothing of the old one stays (at the second cake of K, the square frame
  // was in sight and the long one was still hidden, #227).
  function put(id, look, u, v, extra = {}) {
    things.set(id, { up: 0, turn: 0, id, look, u, v, ...extra });
    return id;
  }
  const change = (id, look) => { if (things.has(id)) things.get(id).look = look; };
  function drop(...ids) {
    for (const id of ids) {
      things.delete(id);
      if (ent(name(id))) removeEntity(world(), name(id));
    }
  }
  const dropAll = (start) => drop(...[...things.keys()].filter((id) => id.startsWith(start)));
  // A thing flies in an arc to a place in t seconds, and then (then) something happens.
  function fly(id, u, v, { t = 0.45, up = 0, arc = 2, turn = null, then = null } = {}) {
    const e = things.get(id);
    if (!e) return;
    e.fly = { from: { u: e.u, v: e.v, up: e.up, turn: e.turn }, to: { u, v, up, turn: turn ?? e.turn }, arc, time: t, age: 0, then };
  }
  // Some things go as one thing (#231: the pieces of a portion): the others keep their places beside the first one.
  function tie(id, ids) {
    const e = things.get(id);
    e.with = ids.map((x) => { const t = things.get(x); delete t.fly; return { id: x, u: t.u - e.u, v: t.v - e.v, up: t.up - e.up }; });
  }
  function moveThings(dt) {
    for (const e of [...things.values()]) {
      if (e.fly) {
        const f = e.fly;
        f.age = Math.min(f.time, f.age + dt);
        const k = f.age / f.time;
        for (const key of ['u', 'v', 'up', 'turn']) e[key] = mix(f.from[key], f.to[key], k);
        e.up += Math.sin(Math.PI * k) * f.arc;
        if (k >= 1) {
          delete e.fly;
          f.then?.();
        }
      }
    }
    for (const e of things.values()) for (const w of e.with ?? []) { const t = things.get(w.id); if (t) Object.assign(t, { u: e.u + w.u, v: e.v + w.v, up: e.up + w.up }); }
    for (const e of things.values()) show(e);
  }
  function show(e) {
    const p = at(e.u, e.v, e.up);
    const old = ent(name(e.id)) ?? ctx.add({ id: name(e.id), keep: false, look: e.look, position: { ...p, facing: 0 } });
    old.look = e.look;
    Object.assign(old.position, p, { facing: e.turn + turnNow() });
    if (e.lamp) old.lamp = e.lamp;
    else delete old.lamp;
    if (e.hidden) old.hidden = true;
    else delete old.hidden;
  }

  // ---------------------------------------------------------------- The persons
  const face = (p, to) => Math.atan2(to.x - p.x, to.z - p.z);
  // A person at a place of the mat. sit: the person sits; to: the place where the person looks; up: so high over the mat.
  function seat(id, u, v, { sit = true, to = [0, 0], pose = null, lie = false, asleep = false, act = null, up = 0 } = {}) {
    const e = ent(id);
    if (!e?.position) return;
    homes ??= new Map();
    if (!homes.has(id)) homes.set(id, { position: { ...e.position }, look: e.look });
    seated.set(id, { u, v, up, sit, to, pose, lie, asleep, act });
    HOLDS.set(e, o.id);
    delete e.route;
    seatNow(id);
  }
  // A person walks from one place of the mat to another in t seconds, and then sits there (o as for seat; rise: [from, to],
  // the person comes through the air, and the legs do not walk).
  function walk(id, from, to, t, opts = {}, then = null) {
    if (!ent(id)?.position) return false;
    seat(id, ...from, opts);
    seated.get(id).go = { from, to, t, age: 0, rise: opts.rise ?? null, speed: opts.rise ? 0 : Math.hypot(to[0] - from[0], to[1] - from[1]) / t, then };
    return true;
  }
  function walkOn(dt) {
    for (const s of [...seated.values()]) {
      if (!s.go) continue;
      const g = s.go;
      g.age = Math.min(g.t, g.age + dt);
      s.u = mix(g.from[0], g.to[0], g.age / g.t);
      s.v = mix(g.from[1], g.to[1], g.age / g.t);
      if (g.rise) s.up = mix(...g.rise, 1 - (1 - g.age / g.t) ** 2);
      if (g.age < g.t) continue;
      delete s.go;
      g.then?.();
    }
  }
  function seatNow(id) {
    const s = seated.get(id);
    const e = ent(id);
    if (!s || !e?.position || (HOLDS.get(e) ?? o.id) !== o.id) return;
    HOLDS.set(e, o.id);
    const p = at(s.u, s.v, s.up);
    const go = s.go;
    Object.assign(e.position, p, { facing: face(p, at(...(go && !go.rise ? go.to : s.to))) });
    if (e.motion) Object.assign(e.motion, { speed: go ? go.speed : 0, vx: 0, vz: 0 });
    // A walk that began before the work has an end here. Its direction is no push of the stick (#235: the child stood up again).
    if (e.route) { delete e.route; delete e.intent; }
    delete e.hidden;
    if (s.sit && !go && !s.eats) e.sits = { seat: SEAT };
    else delete e.sits;
    for (const k of ['lie', 'asleep']) if (s[k]) e[k] = true; else delete e[k];
    if (s.eats) e.act = 'eat';
    else if (s.act) e.act = s.act;
    if (s.pose) e.pose = s.pose;
    else delete e.pose;
  }
  // A person who is far from this place now comes as a guest of the mat, with the same look, and goes at the end.
  function guest(who, look) {
    if (ent(who)?.position) return who;
    const id = name(who);
    if (!ent(id)) ctx.add({ id, keep: false, look, position: { ...at(...o.host), facing: 0 } });
    guests.add(id);
    return id;
  }
  // A person walks away from the mat in t seconds: a guest is gone then, and a person of the village is at their place.
  function leave(id, from, to, t) {
    walk(id, from, to, t, { sit: false }, () => {
      const e = ent(id);
      const home = homes?.get(id);
      rise(id);
      if (guests.delete(id)) removeEntity(world(), id);
      else if (e && home) Object.assign(e.position, home.position);
    });
  }
  // A person holds out both hands for a thing, or takes them back (#231).
  const HANDS = Object.freeze({ right: -1.25, both: true });
  const hands = (id, out = true) => { const e = ent(id); if (e) { if (out) e.arm = HANDS; else delete e.arm; } };
  function rise(id) {
    const e = ent(id);
    seated.delete(id);
    if (!e || (HOLDS.get(e) ?? o.id) !== o.id) return;
    HOLDS.delete(e);
    delete e.sits;
    delete e.pose;
    delete e.arm;
    delete e.asleep;
    delete e.lie;
    if (e.follow) delete e.act;
  }
  // The first line after a touch or a press answers the child: it ends the lines before (#229: the voice still spoke of
  // the ducks when the flowers came). So does the first line of a new part, for the lines before are of a part that is
  // over. The next lines wait for their turn.
  let answer = false;
  let lastSaid = { at: -1 };
  // What comes a moment after the act of the child is an answer too.
  const reply = () => { answer = true; };
  const say = (key, params = {}, who = o.person) => {
    if (!ent(who)) return;
    const over = lastSaid.step !== step && lastSaid.at !== now;
    lastSaid = { step, at: now };
    ctx.callout(who, words?.(key) ?? key, params, { asked: true, ...(answer || over ? { now: true } : {}) });
    answer = false;
  };
  // A line that points at a thing ("miếng này", "chỗ kia"): the red circle is on the thing for a moment (#227).
  let told = null; // { id, until }
  const TELL = 2.8; // seconds
  const tell = (key, id, params = {}, who = o.person) => { told = { id, until: now + TELL }; say(key, params, who); };
  const point = (u, v, who = o.person, t = 2.5) => {
    const e = ent(who);
    if (!e) return;
    const p = at(u, v);
    e.gesture = { act: 'point', x: p.x, z: p.z, t };
  };
  const sound = (key) => ctx.emit({ type: 'sound', sound: key });

  // ---------------------------------------------------------------- The mat is clear
  // The grass on the mat goes while the work is open, and no animal and no other person walks over the things: who
  // comes too near goes to the edge of the mat.
  let cleared = new Set();
  function clear() {
    const { u: [u0, u1], v: [v0, v1] } = o.room ?? { u: [-9, 9.5], v: [-11, 18] };
    const a = turnNow();
    for (const e of world().entities) {
      if (!e.position || e.item || e.id === 'hero' || e.id === ctx.hero()?.riding || e.id.startsWith(`${o.id}:`) || seated.has(e.id) || HOLDS.has(e) || e.hidden) continue;
      if (e.hamletTap || (!e.motion && !e.chunk)) continue;
      const dx = e.position.x - mid.x;
      const dz = e.position.z - mid.z;
      const x = dx * Math.cos(a) - dz * Math.sin(a);
      const z = dx * Math.sin(a) + dz * Math.cos(a);
      const u = (x - z) * HALF;
      const v = (x + z) * HALF;
      if (u <= u0 || u >= u1 || v <= v0 || v >= v1 + (e.person ? FRONT : 0)) continue;
      if (!e.steer && !e.follow && !e.person) {
        e.hidden = true;
        cleared.add(e.id);
        continue;
      }
      // The nearest edge, and never the edge to the child, where the lines and the button are.
      const [du, dv] = [[u0 - u, 0], [u1 - u, 0], [0, v0 - v]].sort((p, q) => Math.hypot(...p) - Math.hypot(...q))[0];
      Object.assign(e.position, at(u + du, v + dv), { facing: e.position.facing, y: e.position.y });
    }
  }
  // At night, oil lamps stand at the mat, and the mat is in the light, so that the child can count.
  const dark = () => { const m = world().clock.minutes % 1440; return m < 360 || m >= 1080; };
  function lamps() {
    for (const [i, [u, v]] of (o.lamps ?? []).entries()) {
      if (!dark()) drop(`lamp${i}`);
      else if (!things.has(`lamp${i}`)) put(`lamp${i}`, 'oil-lamp', u, v);
    }
  }
  function unclear() {
    for (const id of cleared) if (ent(id)) delete ent(id).hidden;
    cleared = new Set();
  }

  // ---------------------------------------------------------------- The parts of the work
  // begin(part): the next part of the work goes on. part:
  //   key      its name
  //   icon     the picture of the button (a word, or a function of the chosen place)
  //   act      the word of the act (for the tests and the robots)
  //   spots()  the places that a finger can choose: [{ id, u, v, r, thing (the thing on the mat, when it has another
  //            name), name (the line that says what it is), who (a
  //            person who sits there), fixed (a finger does not lift it) }]; the first one is the one that a press with no touch
  //            takes, so it is never the right one when the child must find it
  //   goal(id) the place where the things go: { id, u, v, r }. A touch there, or a pull to it, does the act of the
  //            thing that the child chose. any: a pull in any direction does the act
  //   pull(id, from, to, over)  the work takes the pull itself; true when it did. over: the taker under the finger, or null
  //   drag(id, at)  the finger pulls along a way and is here now, or null at the end. The places [u, v] of pull, drag, and
  //            pick are where the finger is on the thing, at the height up of its spot
  //   draws(id) only these things go along a way (drag); the finger lifts the others
  //   takers(id) what can take the thing (spots), when it is not only the goal. high: so many half blocks over its body
  //            take it too (the steam of a pot)
  //   keep     the thing stays chosen after its act: the next touch does the act again
  //   next()   what the hand of a child who knows does now, when it is not a touch on show() (see hand)
  //   pulls()  the pull of that hand, when another thing goes to the place of show() (the flame to a notch)
  //   press(id) the press at the chosen place
  //   pick(id) the touch itself did something (true): a touch that says "enough". 'keep': it did, and the thing is chosen too,
  //            and no second touch does the act (a knock on a fruit, #247)
  //   ask      the line that says what to do (also after a wave)
  //   askAt    the thing that this line points at ("cái này")
  //   show()   the place that the help shows
  //   told     the line of the help (or a function that gives it)
  //   gives()  in place of the help, for a guess: another person makes a guess of their own after so many presses with no
  //            choice, and the play goes on (a child with the big button only, #245)
  //   how()    the first help of the hand button (#237): { at: the places [u, v, up] that a pale hand touches, one after
  //            another, count: with a number at each one, line: [key, params] after them }. With none, the hand goes
  //            over the things that the child can choose, and the person asks again
  function begin(part) {
    letGo();
    endHow();
    step = { fails: 0, idle: 0, blind: 0, helped: false, asked: false, ...part };
    chosen = null;
    if (part.ask) {
      told = null; // the circle of an older line is not for the new question (#232)
      askNow();
    }
    ctx.emit({ type: 'hud' });
  }
  // The world shows something: nothing can be chosen, and the button waits.
  const wait = (key = 'wait') => begin({ key, spots: () => [], press() {} });
  // The hand button shows how, and then where (#237: the first press did nothing that one saw, and the second one gave the
  // answer away: "hand button = free answer!"). A touch of the child ends it.
  const EACH = 0.7; // seconds of the hand at one place
  const MOST = 4; // places that it touches, when the part says none
  const WAY_HAND = tetKey('ban-tay');
  let tour = null;
  function showHow() {
    const how = step.how?.() ?? null;
    const places = how?.at ?? (step.choices?.() ?? spotsNow()).map((s) => spotOf(s.id) ?? s).filter((s) => !s.who).map((s) => [s.u, s.v, s.up ?? 0]).slice(0, MOST);
    endHow();
    const mine = tour = {};
    const live = (fn) => () => { if (tour === mine) fn(); };
    places.forEach(([u, v, up = 0], i) => later(0.05 + i * EACH, live(() => {
      if (!things.has('way-hand')) put('way-hand', WAY_HAND, u, v, { up: up + HAND_UP, turn: Math.PI / 4 });
      else fly('way-hand', u, v, { t: EACH * 0.5, up: up + HAND_UP, arc: 0.7 });
      sound('notch');
      if (how?.count) ctx.callout(o.person, `num.${i + 1}`, {}, { asked: true, hand: true });
    })));
    const line = how?.line ?? (step.question ? [].concat(typeof step.question === 'function' ? step.question() : step.question) : null) ?? (step.ask ? [].concat(step.ask) : null);
    if (how?.count) after(0.3 + places.length * EACH, live(() => say(...line)));
    else if (line) say(...line);
    later(1.2 + places.length * EACH, live(endHow));
  }
  const HAND_UP = 0.5; // half blocks over the thing
  function endHow() { tour = null; if (things.has('way-hand')) drop('way-hand'); }
  const askNow = () => { say(...[].concat(step.ask)); if (step.askAt) told = { id: step.askAt, until: now + TELL }; };
  const spotsNow = () => (step?.spots?.() ?? []);
  const extrasNow = () => o.extras?.() ?? [];
  const spotOf = (id) => spotsNow().find((s) => s.id === id) ?? null;
  const helpSpot = () => (step?.helped ? spotOf(step.show?.()) : null);
  // Nothing chooses for the child (#232): the button is for the thing that the child chose, for the thing of the help, for
  // what the child made ready (now), or for the only thing that there is to do (one). Else it only asks.
  const only = () => Boolean(typeof step?.one === 'function' ? step.one() : step?.one);
  const spotNow = () => spotOf(chosen) ?? helpSpot() ?? spotOf(step?.now?.()) ?? (only() ? spotsNow()[0] : null) ?? null;
  const question = () => (typeof step?.question === 'function' ? step.question() : step?.question ?? step?.ask ?? null);
  const goalOf = (id) => { const g = step?.goal?.(id); return g ? { id: 'goal', r: REACH, ...g } : null; };
  // What can take the thing id: the finger that lets it go over the drawn body of one of them gives it there (#231).
  const takersOf = (id) => (step?.takers?.(id) ?? [goalOf(id)]).filter((g) => g && g.id !== id);
  // For a child who touches and does not pull: the places that take the chosen thing are for the second touch too (issue 243).
  // A step with its own pick says itself what a touch on one of its things is, and a place with touch: false only takes a pull.
  const secondTouch = () => (chosen && step?.takers ? takersOf(chosen).filter((g) => g.touch !== false && !(step.pick && spotOf(g.id))) : []);
  const whereIs = (id) => { const s = spotOf(id); const e = things.get(s?.thing ?? id); return e ? [e.u, e.v] : s ? [s.u, s.v] : [0, 0]; };
  // The thing that a finger chose makes a small hop.
  const HOP = 0.12; // seconds up, and down
  function hop(id) {
    const e = things.get(id);
    if (!e || e.fly) return;
    const { u, v, up } = e;
    fly(id, u, v, { t: HOP * 2, up, arc: 0.7 });
  }
  // o: { at (the point under the finger), drop (where the finger let go after a pull): { x, z, over (the id of the taker
  // whose drawn body is under the finger, see dropOver in src/world/hit.js) } }.
  function touch(id, { at: p = null, drop: to = null } = {}) {
    answer = true;
    endHow();
    // A thing beside the work answers a touch, also while another work has the child (a gift, #229).
    const more = spotOf(id) ? null : extrasNow().find((s) => s.id === id);
    if (more) { sound('tap'); more.touch(); return true; }
    const s = spotOf(id);
    const goal = goalOf(chosen);
    const taker = chosen !== id ? secondTouch().find((g) => g.id === id) : null;
    if (!s && goal?.id !== id && !taker) return false;
    // The child stands somewhere else: the touch brings the child back to the mat, and then the thing is chosen.
    if (!sits) {
      back = { id, d: Infinity, still: 0 };
      ctx.goTo(at(...o.child));
      return true;
    }
    if (to) return pull(id, p, to);
    // The place of the chosen thing: the thing goes there.
    if (goal?.id === id && chosen && chosen !== id) { press(); return true; }
    if (taker && step.pull?.(chosen, whereIs(chosen), [taker.u, taker.v], id)) { ctx.emit({ type: 'hud' }); return true; }
    if (!s) return true;
    const again = chosen === id;
    chosen = id;
    // The only thing to do, and the thing of the help: the first touch does it (#232).
    const first = only() || (step.helped && step.show?.() === id);
    const took = step.pick?.(id, again, p ? onThing(id, p) : null);
    if (took === 'keep') hop(id);
    else if (took) chosen = null;
    else if (again || first) { press(); return true; } else choose(s);
    ctx.emit({ type: 'hud' });
    return true;
  }
  // A press with no choice, or a choice that is not whole yet: the person asks the question again, and all the things that
  // the child can choose hop one after the other. Some of these bring the help.
  function ask() {
    const q = question();
    if (!q) return;
    answer = true;
    step.blind += 1;
    const list = step.choices?.() ?? spotsNow();
    for (const [i, s] of list.entries()) later(i * IN_TURN, () => (things.has(s.thing ?? s.id) ? hop(s.thing ?? s.id) : s.who ? wave2(s.who) : wink(s, i)));
    if (lost()) return;
    // A child who presses while the person still asks hears the question to its end.
    if (asks.step !== step || !ctx.voice()) say(...[].concat(q));
    asks = { step };
  }
  // So many presses or touches that did nothing bring the help.
  function lost() {
    const was = step;
    if (!(step.show || step.gives) || step.blind < (ctx.profile?.grade ? ASKS : ASKS - 1)) return false;
    if (step.gives) { step.blind = 0; after(0.3, () => { if (step === was) step.gives(); }); return true; }
    after(0.3, () => { if (step === was) help(); });
    return true;
  }
  // A touch on a place that means nothing: these things hop, and nobody speaks (#236).
  function nothing(ids) {
    sound('tap');
    for (const id of ids) hop(id);
    step.blind += 1;
    lost();
  }
  let asks = {}; // the step of the last question of a press
  const wave2 = (who) => { const e = ent(who); if (e) e.cheer = { t: 0, hops: 1, wave: false, hop: 0.3 }; };
  // A place with no thing (a notch of the torch) shows a small ring for a moment.
  function wink(s, i) {
    const id = `wink${i}`;
    const r = Math.round(Math.min(1, s.r ?? 1) * 5);
    put(id, tetKey('vanh', r, r), s.u, s.v, { up: s.up ?? 0.05 });
    later(0.35, () => drop(id));
  }
  function choose(s) {
    sound('tap');
    // A person waves, and a thing hops.
    const who = s.who ? ent(s.who) : null;
    if (who) who.cheer = { t: 0, hops: 1, wave: true, hop: 0.2 };
    hop(s.thing ?? s.id);
    if (s.name) say(...[].concat(s.name));
  }
  // ---------------------------------------------------------------- A finger that pulls
  let held = null; // { id, u, v, up }: the thing that hangs at the finger, and its place before
  const LIFT = 1; // how high it hangs (half blocks)
  // The finger lets the thing go. A thing that the work sent to its place flies on (#231: each grain went back to the
  // mat, and the work counted it in its row); a thing that nobody took goes back.
  function letGo() {
    if (!held) return;
    const e = things.get(held.id);
    if (e && e === held.e && !e.fly && e.u === held.at[0] && e.v === held.at[1]) fly(held.id, held.u, held.v, { t: 0.25, up: held.up, arc: 0.4 });
    held = null;
  }
  // The finger is at a point now ({ x, z }), or it is up (null).
  function drag(id, p) {
    if (!sits || !step) return false;
    if (p) endHow();
    if (!p) { if (step.draws?.(id) ?? true) step.drag?.(id, null); letGo(); return true; }
    if (step.drag && (step.draws?.(id) ?? true)) return step.drag(id, onThing(id, p));
    const s = spotOf(id);
    const e = s && !s.fixed ? things.get(s.thing ?? s.id) : null;
    if (!e) return false;
    if (held?.id !== e.id) {
      letGo();
      delete e.fly;
      held = { id: e.id, e, u: e.u, v: e.v, up: e.up };
    }
    const [u, v] = place(p);
    held.at = [u, v + LIFT * LOW];
    Object.assign(e, { u: held.at[0], v: held.at[1], up: held.up + LIFT });
    return true;
  }
  // The finger let the thing go: at its place (or more than half of the way there) the act is done; else the thing goes
  // back and it is only chosen.
  function pull(id, from, to) {
    const e = things.get(spotOf(id)?.thing ?? id);
    const start = held ? [held.u, held.v] : from ? place(from) : e ? [e.u, e.v] : null;
    const end = place(to);
    if (step.pull?.(id, held || !from ? start ?? onThing(id, to) : onThing(id, from), onThing(id, to), to.over ?? null)) { letGo(); return true; }
    const s = spotOf(id);
    if (!s) return true;
    const g = goalOf(id);
    const d = (a) => Math.hypot(a[0] - g.u, (a[1] - g.v) * 0.6);
    if (step.any || (g && g.id !== id && to.over === g.id) || (g && g.id !== id && start && d(end) <= Math.max(g.r, d(start) * 0.5))) {
      chosen = id;
      press();
      letGo(); // a tray of rice goes back to its place
      return true;
    }
    letGo();
    chosen = id;
    const took = step.pick?.(id, false, end);
    if (took === 'keep') hop(id);
    else if (took) chosen = null;
    else choose({ ...s, thing: 'none' });
    ctx.emit({ type: 'hud' });
    return true;
  }
  // What the hand of a child who knows the right place does now, for the robots: { press: true } when the button is next,
  // or { id, at (the touch), drop (where a pull ends) } in half blocks of the world.
  function hand() {
    if (!sits || !step) return null;
    const world2 = (q) => (q ? { x: at(...q).x, z: at(...q).z } : null);
    const on = (id, q) => (q ? world2(down(id, q)) : null); // the finger on the thing
    const n = step.next?.();
    if (n) return n.press ? n : { id: n.id, at: on(n.id, n.at), drop: on(n.id, n.drop), ...(n.from ? { from: on(n.id, n.from) } : {}) };
    const s = spotOf(step.show?.()) ?? spotsNow()[0];
    if (!s || !step.show) return { press: true };
    const g = goalOf(s.id);
    const drop = g && g.id !== s.id ? [g.u, g.v] : step.any ? [s.u + 3, s.v + 2] : null;
    const p = step.pulls?.();
    return { id: s.id, at: world2([s.u, s.v]), drop: world2(drop), chosen: chosen === s.id, ...(p ? { pull: { id: p.id, from: on(p.id, p.from), drop: on(p.id, p.drop) } } : {}) };
  }
  function press() {
    if (!step) return;
    const s = spotNow();
    if (!s) { ask(); return; }
    answer = true;
    endHow();
    step.idle += 1;
    step.blind = 0;
    const was = step;
    const chose = chosen === s.id;
    if (!step.keep) chosen = null; // the act is done: the next press is for the next thing
    step.press(s.id, { chose });
    // The help shows another thing now: the button goes with the circle, and not with the old choice.
    if (step === was && step.helped && chosen && step.show?.() !== chosen) chosen = null;
    ctx.emit({ type: 'hud' });
    if (step === was && step && !step.helped && step.idle >= PRESSES) help();
  }
  // A try that does not fit. The second one brings the help, and then the right place is not the find of the child.
  function miss(wait = 1.6) {
    if (!step) return;
    step.fails += 1;
    chosen = null;
    if (step.fails >= FAILS) {
      const was = step;
      // The child can find the right thing before the help comes: then there is no help.
      if (wait) later(wait, () => { if (step === was && step.fails >= FAILS) help(); });
      else help();
    }
  }
  function help() {
    if (!step || step.helped || !step.show) return;
    step.helped = true;
    chosen = null;
    const s = helpSpot();
    if (s) point(s.u, s.v);
    if (step.told) say(...toldNow());
    ctx.emit({ type: 'hud' });
  }
  const toldNow = () => [].concat(typeof step.told === 'function' ? step.told() : step.told);
  // A wave asks for help: the line again, and at the second time the hand of the person shows the place.
  function wave() {
    if (!on || !sits || !step) return false;
    if (step.asked && step.show && !step.helped) { endHow(); help(); }
    else if (step.helped && step.told) {
      const s = helpSpot();
      if (s) point(s.u, s.v);
      say(...toldNow());
    } else showHow();
    step.asked = true;
    return true;
  }
  // A child who stood up comes back: it sits down again, and hears again what to do.
  function again() {
    if (!sit()) return false;
    if (step?.ask) askNow();
    return true;
  }
  // The skill of a part: solved, and right at the first try with no help.
  function skill(id, solved, level = 1) {
    const first = solved && step.fails === 0 && !step.helped;
    ctx.skill({ type: 'skill', task: o.id, skill: id, level, evidence: true, solved, first, efficient: first, mashing: false, parts: [], resets: step.fails, latencies: [], hint: step.helped ? 1 : 0 });
    return first;
  }

  // ---------------------------------------------------------------- The time
  const later = (t, fn) => { timers.push({ at: now + t, fn }); };
  // The same for a line, or for what comes after a line: it also waits until the voice is ready, so that the voice and
  // the picture are together (#229). A voice that never ends does not hold the game.
  const VOICE_MAX = 6; // seconds
  const after = (t, fn) => { timers.push({ at: now + t, fn, voice: true }); };
  function tick(dt) {
    if (!on || !mid) return;
    now += dt;
    answer = false;
    const due = (q) => q.at <= now && (!q.voice || now > q.at + VOICE_MAX || !ctx.voice());
    for (const t of timers.filter(due).sort((a, b) => a.at - b.at)) {
      timers = timers.filter((q) => q !== t);
      t.fn();
      if (!on) return;
    }
    moveThings(dt);
    if (!freed) clear();
    lamps();
    // The ring of the place that the button works at.
    const s = sits ? spotNow() : null;
    const e = s && chosen ? things.get(s.thing ?? s.id) : null;
    // The pale ring lies around the whole thing, also around a frame.
    if (e && !e.fly && !e.hidden && !held) put('ring', ringOf(e.look), e.u, e.v, { up: 0.02, turn: e.turn });
    else if (s && !held && !things.has(s.thing ?? s.id) && !s.who && (chosen || (only() && !step.helped))) put('ring', ringOf(null), s.u, s.v, { up: 0.02 });
    else drop('ring');
    marker();
    if (!sits) {
      if (rests) { walkOn(dt); for (const id of seated.keys()) seatNow(id); } else comeBack(dt);
      return;
    }
    // The child sits on the mat, and never on the back of Nghé.
    if (ctx.hero()?.riding) delete ctx.hero().riding;
    walkOn(dt);
    for (const id of seated.keys()) seatNow(id);
    const h = ctx.hero();
    pushed = h?.intent && Math.hypot(h.intent.dx ?? 0, h.intent.dz ?? 0) > 0.3 ? pushed + dt : 0;
    if (pushed > LEAVE) stand();
    else frame();
  }
  const ringOf = (look) => { const [x, z] = extentOf(look) ?? [0.8, 0.8]; return tetKey('vanh', Math.round((x + 0.35) * 8), Math.round((z + 0.35) * 8)); };
  // A place of the help with no thing of its own (a notch, a place on the cake) gets a mark for the red circle, so that
  // "chỗ này" is always in the picture (#227).
  function marker() {
    const s = sits ? helpSpot() : null;
    const id = name('here');
    const old = ent(id);
    if (!s || thingOf(s)) { if (old) removeEntity(world(), id); return; }
    const p = at(s.u, s.v, s.up ?? 0);
    if (old) Object.assign(old.position, p);
    else ctx.add({ id, keep: false, mark: { r: s.mark ?? 1 }, position: { ...p, facing: 0 } });
  }
  const thingOf = (s) => { if (s.who) return ent(s.who); const e = ent(name(s.thing ?? s.id)); return e && !e.hidden && things.has(s.thing ?? s.id) ? e : null; };
  // The child arrives (or stops near) after a touch from far away.
  function comeBack(dt) {
    const h = ctx.hero();
    if (!back || !h?.position) return;
    const p = at(...o.child);
    const d = Math.hypot(h.position.x - p.x, h.position.z - p.z);
    back.still = h.route ? 0 : back.still + dt;
    if (d > 6 && back.still < 1) return;
    const { id } = back;
    back = null;
    delete h.route;
    if (d > 14) return;
    sit();
    touch(id);
  }
  // The camera shows the whole mat with the persons.
  function frame() {
    const key = `${turnNow()}:${VIEW_OF(o)}`;
    if (framed === key) return;
    framed = key;
    ctx.emit({ type: 'workView', key: o.id, points: view(), sight: [at(0, 0)], turn: false });
  }
  const view = () => (mid ? VIEW_OF(o).map(([u, v, up = 0]) => at(u, v, up)) : null);

  // In the free play the view stays on the yard while the child is there (#229): all the guests stay in the picture.
  const YARD = 16; // half blocks from the middle
  const frames = () => sits || (freed && Boolean(mid) && Math.hypot(ctx.hero().position.x - mid.x, ctx.hero().position.z - mid.z) < YARD);
  // Is a point (half blocks) on the mat or close to it? A finger that misses a thing there does nothing; a finger on
  // the ground farther away is the wish to walk there.
  const EDGE = 1.5; // half blocks
  function covers(p) {
    if (!mid) return false;
    const [x, z] = [p.x - mid.x, p.z - mid.z];
    const [u, v] = [(x - z) * HALF, (x + z) * HALF];
    const [us, vs] = [0, 1].map((i) => VIEW_OF(o).map((q) => q[i]));
    return u > Math.min(...us) - EDGE && u < Math.max(...us) + EDGE && v > Math.min(...vs) - EDGE && v < Math.max(...vs) + EDGE;
  }

  // ---------------------------------------------------------------- The start and the end
  function open() {
    const c = ctx.at(o.centre.frame, ...o.centre.at);
    mid = { x: c.x * 2, y: ctx.env().groundY(c.x, c.y) + ON_MAT, z: c.y * 2 };
    on = true;
    told = null;
    now = 0;
    timers = [];
    lastSaid = { at: -1 };
    if (o.mat) put('mat', tetKey('chieu-lon', ...o.mat.size), ...o.mat.at, { turn: Math.PI / 4 });
    sit();
  }
  const left = new Map(); // the seats of the guests while the child stands
  function sit() {
    const h = ctx.hero();
    if (!h || !on) return false;
    if (h.riding) ctx.command({ type: 'ride', id: 'hero' });
    ctx.command({ type: 'stop', id: 'hero' });
    sits = true;
    rests = false;
    freed = false;
    back = null;
    pushed = 0;
    framed = null;
    for (const [id, [u, v, up = 0]] of [[h.id, o.child], [o.person, o.host]]) if (ent(id)) seat(id, u, v, { to: o.look ?? [0, 0], up });
    for (const [id, s] of left) if (ent(id) && !seated.has(id) && (HOLDS.get(ent(id)) ?? o.id) === o.id) { seated.set(id, s); seatNow(id); }
    left.clear();
    ctx.emit({ type: 'workStart', key: o.id });
    ctx.emit({ type: 'hud' });
    return true;
  }
  // The child stands up; the things stay on the mat, and a press beside it goes on.
  // A person takes the bowl, eats two bites, and smiles (#229). food: the pieces, each one { id, bit (its look after the
  // first bite) }; bowl: the id of the bowl, or null for a piece in the hand.
  const EAT = { up: 0.4, bite: 0.9, last: 1.7, end: 2.3 }; // seconds
  function eat(id, food, bowl = null) {
    const s = seated.get(id);
    if (!s) return;
    const all = [...(bowl ? [bowl] : []), ...food.map((f) => f.id)].filter((x) => things.has(x));
    const was = new Map(all.map((x) => { const { u, v, up } = things.get(x); return [x, { u, v, up }]; }));
    const lift = 1.5;
    // The bowl comes up beside the face, so that the child sees both.
    const [hu, hv] = [s.u + 0.55 * Math.sign(-s.u || 1), s.v + 1.1];
    const base = bowl ? was.get(bowl)?.up ?? 0 : 0;
    for (const x of all) { const w = was.get(x); fly(x, hu + (bowl ? w.u - was.get(bowl).u : 0), hv, { t: EAT.up, up: lift + w.up - base, arc: 0.3 }); }
    Object.assign(s, { eats: true });
    const bite = () => sound('peck');
    later(EAT.bite, () => { bite(); for (const [i, f] of food.entries()) if (i && i >= food.length / 2) drop(f.id); else if (things.has(f.id)) change(f.id, f.bit); });
    later(EAT.last, () => { bite(); drop(...food.map((f) => f.id)); });
    later(EAT.end, () => {
      delete s.eats;
      const e = ent(id);
      if (e) { delete e.act; e.cheer = { t: 0, hops: 1, wave: false, hop: 0.35 }; }
      if (bowl && things.has(bowl)) { const w = was.get(bowl); fly(bowl, w.u, w.v, { t: 0.4, up: w.up, arc: 0.3 }); }
    });
  }
  // Another work has the child now, or the child plays in the yard (free): the persons and the things stay.
  function rest({ free = false } = {}) {
    letGo();
    if (free) rise('hero');
    else {
      const h = ent('hero');
      seated.delete('hero');
      if (h && HOLDS.get(h) === o.id) HOLDS.delete(h);
    }
    freed = free;
    [sits, rests, step, chosen, told, back] = [false, true, null, null, null, null];
    drop('ring', 'here');
    ctx.emit({ type: 'hud' });
  }
  function stand() {
    if (!sits && !rests) return;
    sits = false;
    rests = false;
    freed = false;
    letGo();
    if (ent(name('here'))) removeEntity(world(), name('here'));
    // The guests keep their places for the child who comes back, and a guest who was on the way goes on (#224: a child
    // stood up while the guest came, and the evening never went on).
    for (const [id, s] of seated) if (id !== ctx.hero()?.id && id !== o.person) left.set(id, s);
    for (const id of [...seated.keys()]) rise(id);
    chosen = null;
    ctx.emit({ type: 'hud' });
  }
  function close() {
    stand();
    left.clear();
    for (const [id, h] of homes ?? []) {
      const e = ent(id);
      if (e?.position && id !== 'hero' && !e.route) Object.assign(e.position, h.position);
    }
    for (const id of guests) if (ent(id)) removeEntity(world(), id);
    guests.clear();
    homes = null;
    seated = new Map();
    unclear();
    drop(...things.keys());
    on = false;
    step = null;
    timers = [];
  }
  // The one who asks has the mark of the button: the person of the mat, or the speaker of the question (#234).
  const asker = () => { const q = question(); return (Array.isArray(q) ? q[2] : null) ?? o.person; };
  // The acts of the big button.
  function act(add, reach) {
    if (!on || !step) return;
    const h = ctx.hero();
    if (!sits) {
      add({ act: 'play', icon: 'talk', target: o.person, at: at(...o.child), rank: -1, run: sit }, reach + 4);
      return;
    }
    const s = spotNow();
    // With no choice the button is the bubble of the person who asks. With nothing to choose there is no button.
    if (!s) {
      if (question() && spotsNow().length) add({ act: 'ask', icon: 'talk', target: asker(), at: { ...h.position }, rank: -20, run: press }, reach + 4);
      return;
    }
    const icon = typeof step.icon === 'function' ? step.icon(s.id) : step.icon;
    add({ act: step.act ?? 'put', icon, ...(s.look ? { thing: s.look } : {}), target: thingOf(s)?.id ?? name(sits && ent(name('here')) ? 'here' : s.id), ...(step.of ? { keys: [name(s.id), name(step.of)] } : {}), at: { ...h.position }, rank: -20, run: press }, reach + 4);
  }

  return {
    host, person: () => o.person, put, change, drop, dropAll, fly, tie, at, place, seat, walk, leave, guest, hands, rise, say, reply, point, sound, tell, begin, wait, ask, later, after, tick, miss, help, nothing, wave, touch, drag, hand, press, act, skill, open, sit, again, stand, rest, eat, close, view, frames, covers,
    // The place of the child at the mat while the child stands somewhere else (the star shows it), or null.
    seatLeft: () => (on && !sits && step ? at(...o.child) : null),
    thing: (id) => things.get(id) ?? null,
    has: (id) => things.has(id),
    on: () => on,
    rests: () => rests,
    // Is this person at the mat now?
    holds: (id) => on && seated.has(id),
    sits: () => on && sits,
    step: () => step,
    chosen: () => (chosen && (spotOf(chosen) || extrasNow().some((s) => s.id === chosen)) ? chosen : null),
    lights: () => (on && mid && dark() ? (typeof o.light === 'function' ? o.light() : o.light ?? []).map(([u, v, r, clear = 1, flat = 0.7]) => ({ ...at(u, v), r, clear, flat })) : []),
    // The place of the help, in the red circle of the game.
    marks() {
      const s = sits ? helpSpot() : null;
      const id = told && now < told.until ? name(told.id) : null;
      return [...new Set([...(s ? [thingOf(s)?.id ?? name('here')] : []), ...(id && things.has(told.id) ? [id] : [])])].filter((x) => ent(x));
    },
    // The only thing to do glows, with no circle (#232). More of the same kind glow together.
    glows: () => (sits && !held && only() && !step.helped ? spotsNow().map((s) => thingOf(s)?.id).filter((x) => x && ent(x)) : []),
    targets() {
      if (!on) return [];
      const spots = spotsNow();
      const g = goalOf(chosen);
      const more = [...(g && chosen ? [g] : []), ...secondTouch()].filter((q, i, all) => !spots.some((s) => s.id === q.id) && all.findIndex((x) => x.id === q.id) === i);
      return [...spots, ...more].concat(extrasNow()).map((s) => ({ id: s.id, at: at(s.u, s.v, s.up ?? 0.5), r: s.r ?? REACH, floor: mid.y, ...(s.who ? { body: s.who } : {}), ...(s.still ? { still: true } : {}) }));
    },
    // What can take the thing that the finger pulls: [{ id, at, r, body (an entity), high }].
    takers: (id) => (sits ? takersOf(id) : []).map((g) => ({ id: g.id, at: at(g.u, g.v, g.up ?? 0.5), r: g.r ?? REACH, floor: mid.y, high: g.high ?? 0, body: g.who ?? (ent(name(g.id)) ? name(g.id) : null) })),
  };
}
