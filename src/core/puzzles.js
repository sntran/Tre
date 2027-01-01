// The puzzles solved by doing (#104; docs/PUZZLES.md, data/world/puzzles.json): side quests that a
// person offers on some days. The answer of each puzzle is an act in the world, never a word, and
// the world shows a wrong try as it shows any other. Nothing in the story waits for a puzzle; it has
// no count of mistakes and no score of mastery of its own. No DOM.
//
//   ferry: a traveler at the river with a dog, a chicken, and a sack of rice. The boat takes the hero
//     and one thing. A dog left alone with the chicken runs after it, and a chicken left alone with
//     the rice pecks at it; then all come back to where they were before that crossing.
//   pots: the healer at the well needs a number of bowls of water, with a pot of 5 and a pot of 3.
//
// deps: data (puzzles), profile, world(), env() (groundY), map() (its objects), day(), seed(),
// grade(), busy(), quiet() (no thing in the hands, and no open work: a talk can start by itself), chosen() (the id of the last tap), tapped() (a tap since the last act), say(id, textKey, params), sound(name),
// give(gift, from), skill(ev), log(kind, data), look(points) (the view shows these points with the
// hero, half blocks), must(id) (a job of the day: the puzzle comes today).
import { getEntity, addEntity, removeEntity } from './world/state.js';
import { hashSeed } from './rng.js';
import { GUIDE_FAILS, GUIDE_PRESSES } from './guide.js';
import { borrow, giveBack } from './world/systems/schedule.js';

const CELL = 2; // half blocks in a map cell
const SCENE = 3.5; // seconds: a wrong pair on a bank, before all come back
const POUR = 1; // seconds of a pour
const DEMO_STEP = 1.6; // seconds between the two steps that the healer shows
// Half blocks: the person of a puzzle says it, and a wave gets its hint, only this near, and only
// after the person said the puzzle (#110: a wave 40 half blocks away gave a hint before the puzzle).
export const OFFER_NEAR = 12;
const BOAT_TAP = 4.4; // half blocks: a tap this near the middle of the boat is a tap on the boat
const CHASE_R = 1.5; // half blocks: the circle of the dog and the chicken
const CHASE_OUT = 1.4; // half blocks from the spot of the chicken to the middle of the circle
const OFFER_LINE = 3.6; // seconds between the short lines of the offer of the ferry
const LIGHT_LINE = 3.5; // s after the line of the banks: the rule of the empty boat
const WAIT_HINT = 60; // seconds with no crossing after the offer: the next hint of the ferry comes
const OFFER_VIEW = 1.5; // seconds: the view frames the river before the first line of the riddle
export const STAR_WAIT = 40; // seconds with no move at a side work: the stars of the story show again
const RIDDLE_BOAT = 8; // half blocks a second: the boat of the riddle crosses in about 2 s (#190: a trip of more than 5 s, and the next move came late)

// Is today a day of the puzzle (one day in `every`, by the seed and the day)?
export const puzzleDay = (def, seed, day) => hashSeed(`${seed}:puzzle:${def.id}:${day}`) % def.every === 0;

// The ferry: the things on a bank with no hero there that cannot stay alone ([eater, eaten, scene]),
// or null. side: { thing: 'a' | 'b' | 'boat' }.
// The riddle of the ferry at a grade (#182): the easy riddle at its grades, else the full one.
export function ferryLevel(def, grade) {
  const easy = def?.easy;
  const g = Number(grade ?? 1);
  if (easy && g >= easy.grades[0] && g <= easy.grades[1]) return { ...def, ...easy };
  return def;
}
export function wrongPair(def, where, bank) {
  const on = def.things.filter((t) => where[t] === bank);
  return def.pairs.find(([a, b]) => on.includes(a) && on.includes(b)) ?? null;
}

// The ferry: the next right crossing from the banks as they are (#122: "Con gà đi trước." came after
// the child had taken the chicken over). where: { thing: 'a' | 'b' | 'boat' }; side: the bank of
// the boat and the hero. Return { thing (or null: the boat goes with nothing), to }, or null when
// all things are on the far bank or no way is left. The shortest way, by a search of the states.
export function nextCrossing(def, where, side) {
  const at = Object.fromEntries(def.things.map((t) => [t, where[t] === 'boat' ? side : where[t]]));
  const keyOf = (w, s) => `${def.things.map((t) => w[t]).join('')}${s}`;
  const goal = (w) => def.things.every((t) => w[t] === 'b');
  if (goal(at)) return null;
  const seen = new Set([keyOf(at, side)]);
  let front = [{ w: at, s: side, first: null }];
  while (front.length) {
    const next = [];
    for (const { w, s, first } of front) {
      const to = s === 'a' ? 'b' : 'a';
      for (const thing of [null, ...def.things.filter((t) => w[t] === s)]) {
        const nw = { ...w, ...(thing ? { [thing]: to } : {}) };
        if (wrongPair(def, nw, s)) continue;
        const move = first ?? { thing, to };
        if (goal(nw)) return move;
        const k = keyOf(nw, to);
        if (seen.has(k)) continue;
        seen.add(k);
        next.push({ w: nw, s: to, first: move });
      }
    }
    front = next;
  }
  return null;
}

// The pots: a pour from a pot into another (or into the jar) until the other is full or the first is
// empty. Return the new levels [from, to].
export function pourInto(from, to, cap) {
  const n = Math.min(from, cap - to);
  return [from - n, to + n];
}

// The level of the pots for a grade.
export const potsLevel = (def, grade) => def.levels.find((l) => grade >= l.grades[0] && grade <= l.grades[1]) ?? def.levels[0];

// The next act at the pots on a shortest way to `need` bowls in one pot: { act, pot } (#210). levels: the water of
// each pot; held: the pot in the hands, or null.
export function nextPotAct(sizes, need, levels, held) {
  const key = (s) => `${s.levels.join()}:${s.held}`;
  const start = { levels: [...levels], held };
  const from = new Map([[key(start), null]]);
  const queue = [start];
  while (queue.length) {
    const s = queue.shift();
    const h = s.held;
    if (h !== null && s.levels[h] === need) {
      let k = key(s);
      let first = { act: 'jar', pot: h };
      for (let p = from.get(k); p; p = from.get(p.key)) first = p.move;
      return first;
    }
    const to = (act, pot, next, hand) => ({ move: { act, pot }, next: { levels: next, held: hand } });
    const set = (i, n) => s.levels.map((v, j) => (j === i ? n : v));
    const moves = [];
    if (h === null) sizes.forEach((_, i) => moves.push(to('take', i, s.levels, i)));
    else {
      const o = 1 - h;
      const [mine, other] = pourInto(s.levels[h], s.levels[o], sizes[o]);
      moves.push(to('fill', h, set(h, sizes[h]), h), to('pour', o, h === 0 ? [mine, other] : [other, mine], h), to('empty', h, set(h, 0), h), to('set', h, s.levels, null));
    }
    for (const { move, next } of moves) {
      if (from.has(key(next))) continue;
      from.set(key(next), { key: key(s), move });
      queue.push(next);
    }
  }
  return null;
}

// The healer shows the way after so many pots that were not right (#210): the red circle marks the next thing.
const POTS_GUIDE = 2;

export function createPuzzles(deps) {
  const data = deps.data;
  const w = () => deps.world();
  const st = (id) => ((deps.profile.puzzles ??= {})[id] ??= { tries: 0, solved: null, days: [] });
  const hero = () => getEntity(w(), 'hero');
  const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  // A place of a puzzle: cells from the top left corner of its map object, as half blocks.
  function placeOf(def, [dx, dy]) {
    const o = (deps.map()?.layers?.objects ?? []).find((x) => x.id === def.anchor && (!x.place || x.place === def.map));
    if (!o) return null;
    const x = (o.x + dx) * CELL;
    const z = (o.y + dy) * CELL;
    return { x, y: deps.env().groundY((o.x + dx), (o.y + dy)), z };
  }
  let ferry = null; // { where, snapshot, scene, back, hint }
  // A puzzle that a story or the debug panel brings today.
  const forced = new Set();
  const isDay = (def) => forced.has(def.id) || Boolean(deps.must?.(def.id)) || puzzleDay(def, deps.seed(), deps.day());
  let pots = null; // { levels: { pot5, pot3 }, held, jar, need, cap, hint, demo }
  const later = [];
  const after = (t, fn) => later.push({ t, fn });

  // ---- The ferry ------------------------------------------------------------------------------
  let F = data.ferry;
  const thingId = (t) => `pz:${t}`;
  const LOOK = { dog: 'dog', chicken: 'chicken', rice: 'sack' };
  function setFerry() {
    const s = st('ferry');
    const day = deps.day();
    // A puzzle that the child started goes on past midnight, until it is solved (#104: at night the
    // ferry went away in the middle of the crossings).
    if (ferry?.day === day || (ferry?.started && !ferry.solved)) return;
    clearFerry();
    F = ferryLevel(data.ferry, deps.grade());
    if (!F || !isDay(F) || s.solved === day) return;
    const at = placeOf(F, F.at);
    if (!at) return;
    const q = (c) => placeOf(F, c);
    const a = q(F.a);
    const b = q(F.b);
    addEntity(w(), { keep: true, id: 'pz:traveler', person: { kind: 'puzzle', ref: 'ferry' }, position: { ...at, facing: Math.PI }, motion: { vx: 0, vz: 0, speed: 0 }, solid: { r: 1.8 }, look: F.person });
    addEntity(w(), { keep: true, id: 'pz:mark:ferry', position: { x: at.x, y: at.y + 4.2, z: at.z, facing: 0 }, look: 'mark-side' });
    addEntity(w(), { keep: true, id: 'ferry:pz', ferry: { a: { x: a.x, z: a.z }, b: { x: b.x, z: b.z }, landA: q(F.landA), landB: q(F.landB), side: 'a', state: 'wait', riders: [], from: [], t: 0, man: null, speed: RIDDLE_BOAT }, position: { x: a.x, y: a.y + 1.2, z: a.z, facing: Math.atan2(b.x - a.x, b.z - a.z) }, look: 'skiff-mid' });
    ferry = { day, where: Object.fromEntries(F.things.map((t) => [t, 'a'])), snapshot: null, scene: null, back: false, hint: 0, offered: false, load: null, wrong: 0, idle: 0, demo: null, undone: 0, seen: new Set(), still: 0, asks: 0, ask: false, helped: false };
    F.things.forEach((t) => addEntity(w(), { keep: true, id: thingId(t), item: { kind: 'pz', size: 1, task: null, zone: null, held: null, set: true, fixed: true }, position: { ...spotOf('a', t), facing: 0 }, look: LOOK[t] }));
    pack();
  }
  // A riddle that did not start yet follows the grade of now (#182: a parent who set the grade in
  // the day got the riddle of the old grade). Returns true when the ferry is there.
  function ferryToGrade() {
    if (ferry && !ferry.started && !ferry.solved && ferryLevel(data.ferry, deps.grade()).things.length !== F.things.length) {
      clearFerry();
      setFerry();
    }
    return Boolean(ferry);
  }
  function clearFerry() {
    for (const id of ['pz:traveler', 'pz:mark:ferry', 'ferry:pz', 'pz:spill', ...(F?.things ?? []).map(thingId)]) if (getEntity(w(), id)) removeEntity(w(), id);
    ferry = null;
  }
  // The spot of a thing on a bank (its own spot, in the order of the data).
  function spotOf(bank, t) {
    const spots = bank === 'a' ? F.spotsA : F.spotsB;
    const p = placeOf(F, spots[F.things.indexOf(t)]);
    return { x: p.x, y: p.y, z: p.z };
  }
  function pack() {
    for (const t of F.things) {
      const e = getEntity(w(), thingId(t));
      if (!e || ferry.where[t] === 'boat') continue;
      e.position = { ...spotOf(ferry.where[t], t), facing: 0 };
    }
  }
  const boat = () => getEntity(w(), 'ferry:pz');
  const heroSide = () => {
    const f = boat()?.ferry;
    const h = hero()?.position;
    if (!f || !h) return null;
    return dist(h, f.landA) < dist(h, f.landB) ? 'a' : 'b';
  };
  // The landing of the boat while the hero is on the other bank without it, or null (#209: the child went back
  // over the river on foot in the middle of the riddle, and no star, no button, and no voice led to the boat).
  // The boat keeps its bank: the riddle goes on from there.
  function boatAway() {
    const f = boat()?.ferry;
    if (!f || !ferry?.started || ferry.solved || ferry.scene || ferry.demo || f.state !== 'wait' || heroSide() === f.side) return null;
    return f.side === 'a' ? f.landA : f.landB;
  }
  const atOtherLanding = () => {
    const f = boatAway() ? boat().ferry : null;
    return Boolean(f && dist(hero().position, f.side === 'a' ? f.landB : f.landA) <= OFFER_NEAR);
  };
  function load(t) {
    if (!ferry || ferry.load || ferry.scene || boat().ferry.state !== 'wait') return;
    ferry.load = t;
    deps.glow?.([]);
    if (!ferry.started) lookBoth(true);
    ferry.started = true;
    ferry.where[t] = 'boat';
    const p = boat().position;
    getEntity(w(), thingId(t)).position = { x: p.x, y: p.y + 0.7, z: p.z, facing: 0 };
    deps.sound(t === 'dog' ? 'bark' : t === 'chicken' ? 'cluck' : 'thud');
  }
  function unload() {
    const t = ferry.load;
    ferry.load = null;
    ferry.where[t] = boat().ferry.side;
    pack();
  }
  // An empty boat from the bank where all three things wait (#110): the traveler says it and points
  // at the things.
  function emptyBoat() {
    deps.say('pz:traveler', 'puzzle.ferry.empty', {});
    const pts = F.things.map((t) => getEntity(w(), thingId(t))?.position).filter(Boolean);
    pts.forEach((p, i) => after(i * 0.8, () => point(p, 1.2)));
  }
  function cross() {
    const e = boat();
    const f = e?.ferry;
    if (!ferry || ferry.scene || !f || f.state !== 'wait') return;
    deps.glow?.([]);
    ferry.snapshot = { where: { ...ferry.where }, side: f.side };
    const s = st('ferry');
    s.tries += 1;
    // A crossing that leaves a wrong pair alone fails at the moment, in view (#182: "Ôi, gà mổ gạo
    // rồi!" came only at the next tap, and the child never saw the peck): the boat stays, the scene
    // plays on this bank, and the thing in the boat goes back.
    const pair = wrongPair(F, ferry.where, f.side);
    if (pair) {
      ferry.wrong += 1;
      ferry.scene = { pair, t: 0, bank: f.side, stay: true };
      const pts = pair.slice(0, 2).map((t) => ({ ...getEntity(w(), thingId(t)).position }));
      deps.look(pts);
      deps.say('pz:traveler', `puzzle.ferry.${pair[2]}`, {});
      deps.sound(pair[2] === 'chase' ? 'bark' : 'peck');
      return;
    }
    const riders = ['hero', ...(ferry.load ? [thingId(ferry.load)] : [])];
    f.riders = riders;
    f.call = f.side;
    f.t = 0;
    f.from = riders.map((r) => ({ ...getEntity(w(), r).position }));
    f.state = 'board';
    deps.sound('splash');
  }
  // The end of a crossing (the ferry system sends ferried): the thing steps onto the bank, and the
  // bank that the boat left shows a wrong pair at once.
  function ferried(ev) {
    if (!ferry || ev.id !== 'ferry:pz') return;
    const f = boat().ferry;
    // The tap on the boat was for this crossing (#182: after it, the press crossed empty again).
    deps.unchoose?.('ferry:pz');
    if (ferry.demo) {
      if (ferry.demo.step === 'go') {
        ferry.demo.step = 'back';
        after(1, () => { if (ferry?.demo) rideDemo(); });
        return;
      }
      ferry.demo = null;
      pack();
      lookBoth();
      return;
    }
    ferry.idle = 0;
    if (ferry.back) {
      // All come back to where they were before that crossing (a thing that was in the boat goes
      // back onto its bank).
      ferry.back = false;
      ferry.where = { ...ferry.snapshot.where };
      for (const t of F.things) if (ferry.where[t] === 'boat') ferry.where[t] = ferry.snapshot.side;
      ferry.load = null;
      pack();
      lookBoth();
      return;
    }
    if (ferry.load) {
      ferry.where[ferry.load] = f.side;
      ferry.load = null;
    }
    pack();
    const left = f.side === 'a' ? 'b' : 'a';
    const pair = wrongPair(F, ferry.where, left);
    if (pair) {
      ferry.wrong += 1;
      ferry.scene = { pair, t: 0, bank: left };
      // The view shows the scene on the other bank with the hero (#104: the scene was out of the
      // frame).
      const pts = pair.slice(0, 2).map((t) => ({ ...getEntity(w(), thingId(t)).position }));
      deps.look(pts);
      deps.say('pz:traveler', `puzzle.ferry.${pair[2]}`, {});
      deps.sound(pair[2] === 'chase' ? 'bark' : 'peck');
      return;
    }
    lookBoth();
    if (F.things.every((t) => ferry.where[t] === 'b')) {
      const s = st('ferry');
      s.solved = deps.day();
      ferry.solved = true;
      s.days.push(deps.day());
      s.crossings = s.tries;
      deps.log('puzzle', { id: 'ferry', moves: s.tries, least: F.least, need: null, hint: ferry.asks + (ferry.helped ? 1 : 0) });
      // A way that the game showed is no first try of the child (#215).
      deps.solved?.({ id: 'ferry', first: !ferry.wrong && !ferry.undone && !ferry.helped && !ferry.asks, wrong: ferry.wrong });
      deps.say('pz:traveler', F.done ?? 'puzzle.ferry.done', {});
      // The traveler gives the eggs from his hand to the hero, in view, with a line that names them
      // (#110: the gift came as a small egg under the count of rice). He comes over to the bank of
      // the hero first, and his star goes (#190: he stayed across the water, and the eggs came from
      // there).
      const tr = getEntity(w(), 'pz:traveler');
      const mark = getEntity(w(), 'pz:mark:ferry');
      if (mark) mark.hidden = true;
      if (tr) {
        const hp = hero().position;
        const land = f.side === 'a' ? f.landA : f.landB;
        const side = { x: land.x + (hp.x >= land.x ? -2.6 : 2.6), z: land.z };
        tr.position = { ...tr.position, x: side.x, z: side.z, facing: Math.atan2(hp.x - side.x, hp.z - side.z) };
        delete tr.route;
        tr.gesture = { act: 'point', x: hp.x, z: hp.z, t: 2.5 };
      }
      after(OFFER_LINE, () => {
        deps.say('pz:traveler', 'puzzle.ferry.gift', { n: { key: `num.${F.gift.egg ?? 1}` } });
        deps.give(F.gift, 'pz:traveler');
      });
      s.tries = 0;
      return;
    }
    // After a crossing, the traveler says only what is on each bank (#215: the next move is the riddle, and the
    // voice said it after each crossing). With the help on, he says the next move, and its thing glows.
    ferry.ask = false;
    const banks = `${F.things.map((q) => ferry.where[q]).join('')}${f.side}`;
    if (!ferry.seen.has(banks)) ferry.still = 0;
    ferry.seen.add(banks);
    // The boat brought the last thing back: all is as it was, a try that did not fit.
    if (F.things.every((q) => ferry.where[q] === 'a')) ferry.undone += 1;
    const next = ferryHelp() ? stepHint() : null;
    if (!next) {
      sayBanks();
      // The rule of the empty boat, one time, after the first crossing (#215): the button is the nearest thing.
      if (!ferry.light && f.side === 'b') {
        ferry.light = true;
        after(LIGHT_LINE, () => { if (ferry && !ferry.solved && !ferry.scene && !ferry.load) deps.say('pz:traveler', 'puzzle.ferry.light', {}); });
      }
      return;
    }
    deps.say('pz:traveler', next.key, next.params);
    // The thing of the next move glows, so that a child sees which one the line names.
    const e = next.thing ? getEntity(w(), thingId(next.thing)) : null;
    if (e) deps.glow?.([e.id]);
  }
  // The help of the ferry (#215): after two tries that did not fit (a pair that went wrong, or a trip that
  // brought all things back to the first bank), or after GUIDE_PRESSES presses with no new state
  // of the banks. A wave gives the help for one move. Before it, the child finds the way alone.
  function ferryHelp() {
    if (ferry.wrong + ferry.undone >= GUIDE_FAILS || ferry.still >= GUIDE_PRESSES) ferry.helped = true;
    return Boolean(ferry.helped || ferry.ask);
  }
  // What is on this bank and on the other one.
  function sayBanks() {
    const side = boat().ferry.side;
    const here = namesOn(side);
    const there = namesOn(side === 'a' ? 'b' : 'a');
    if (here.length && there.length) deps.say('pz:traveler', 'puzzle.ferry.sides', { here, there });
    else if (there.length) deps.say('pz:traveler', 'puzzle.ferry.left', { list: there });
    else deps.say('pz:traveler', F.things.length === 2 ? 'puzzle.ferry.all.two' : 'puzzle.ferry.all', {});
  }
  // The view shows both landings, the boat, the things on each bank, and the traveler (#110: the
  // things on the far bank were out of the view, and a child could not tell who was on which side).
  // turn: the view may turn to a side where nothing covers them (when the child starts or asks for
  // the puzzle, not at the offer, #149).
  // The view frames the things on both banks, the boat, the landings, the traveler, and the hero
  // (#190: after a crossing a child did not see the thing that crossed).
  function lookBoth(turn = true) {
    const f = boat()?.ferry;
    if (!f) return;
    const pts = F.things.map((t) => ({ ...getEntity(w(), thingId(t)).position }));
    const t = getEntity(w(), 'pz:traveler');
    const h = getEntity(w(), 'hero');
    const y = boat().position.y;
    deps.look([...pts, { ...boat().position }, { ...f.landA, y }, { ...f.landB, y }, ...(t ? [{ ...t.position }] : []), ...(h ? [{ ...h.position }] : [])], turn);
  }
  // The well, the two pots, the jar, and the drain.
  // Is the hero at the pots: near bà lang, or at the well?
  // A pot in the hands is the riddle also before bà lang comes to the well (#210: the next press did nothing).
  const potsNear = () => Boolean(pots?.held != null && heroNear('pz:well', OFFER_NEAR)) || Boolean(healerNear() && (heroNear(healerNear().id, OFFER_NEAR) || heroNear('pz:well', OFFER_NEAR / 2)));
  function lookPots(turn) {
    const ids = ['pz:pot:0', 'pz:pot:1', 'pz:well', 'pz:jar', 'pz:drain'].filter((id) => getEntity(w(), id));
    deps.look(ids.map((id) => ({ ...getEntity(w(), id).position })), turn);
  }
  // The puzzle in short lines, one at a time (#110: three sentences in one bubble).
  function sayOffer(turn = true) {
    lookBoth(turn);
    // A wave gets a hint only after the last line of the puzzle (#110: in a play, a wave between the
    // lines gave the rule before the puzzle was said).
    // The first line after the view frames the river (#190: "a boat? I don't see any boat.").
    F.offer.forEach((key, i) => after(OFFER_VIEW + i * OFFER_LINE, () => {
      if (!ferry) return;
      deps.say('pz:traveler', key, {});
      if (i === F.offer.length - 1) ferry.told = true;
    }));
  }
  // The things on a bank, as a list of names ("con chó và bao gạo").
  const namesOn = (bank) => F.things.filter((t) => ferry.where[t] === bank).map((t) => ({ key: `puzzle.thing.${t}` }));
  // The traveler points at a point (half blocks) for a moment.
  function point(at, t = 2) {
    const e = getEntity(w(), 'pz:traveler');
    if (e && at) e.gesture = { act: 'point', x: at.x, z: at.z, t };
  }
  // The last hint of the ferry is a demonstration, as at the well (#110): the traveler takes the
  // chicken across and back in the boat, with no hero, and all is as it was.
  // The line of the next right crossing, for the middle hint of a wave.
  function stepHint() {
    const f = boat()?.ferry;
    const move = f ? nextCrossing(F, ferry.where, f.side) : null;
    if (!move) return null;
    const crossed = F.things.some((t) => ferry.where[t] === 'b');
    if (move.thing === 'chicken' && move.to === 'b' && !crossed) return { key: F.hints[1], params: {}, thing: 'chicken' };
    const params = move.thing ? { thing: { key: `puzzle.thing.${move.thing}` } } : {};
    const key = !move.thing ? 'puzzle.ferry.next.empty' : move.to === 'a' ? 'puzzle.ferry.next.back' : 'puzzle.ferry.next.over';
    return { key, params, thing: move.thing };
  }
  function startDemo() {
    const e = boat();
    const f = e?.ferry;
    const t = 'chicken';
    if (!f || f.state !== 'wait' || ferry.load || ferry.scene || ferry.where[t] !== f.side) return false;
    ferry.demo = { thing: t, step: 'go', side: f.side };
    rideDemo();
    return true;
  }
  function rideDemo() {
    const f = boat().ferry;
    const id = thingId(ferry.demo.thing);
    f.riders = [id];
    f.call = f.side;
    f.t = 0;
    f.from = [{ ...getEntity(w(), id).position }];
    f.state = 'board';
    lookBoth();
    deps.sound('splash');
  }
  // The scene of a wrong pair: the dog runs around the chicken, or the chicken pecks and some rice
  // spills. No animal is hurt. Then the boat brings the hero back, and all come back.
  function tickScene(dt) {
    const sc = ferry.scene;
    sc.t += dt;
    const [eater, eaten, kind] = sc.pair;
    const a = getEntity(w(), thingId(eater));
    const b = getEntity(w(), thingId(eaten));
    const home = spotOf(sc.bank, eaten);
    if (kind === 'chase') {
      const k = sc.t * 3;
      // The circle is on the side of the river: on the other side the edge of the road covered the dog.
      const mid = home.z + (sc.bank === 'a' ? CHASE_OUT : -CHASE_OUT);
      const run = (at) => ({ ...home, x: home.x + Math.cos(at) * CHASE_R, z: mid + Math.sin(at) * CHASE_R, facing: at + Math.PI / 2 });
      b.position = run(k);
      a.position = run(k - 0.9);
    } else {
      a.position = { ...a.position, y: spotOf(sc.bank, eater).y + Math.abs(Math.sin(sc.t * 8)) * 0.3 };
      if (!getEntity(w(), 'pz:spill')) addEntity(w(), { keep: true, id: 'pz:spill', position: { ...home, x: home.x + 0.6 }, look: 'rice-spill' });
    }
    if (sc.t < SCENE) return;
    ferry.scene = null;
    if (getEntity(w(), 'pz:spill')) removeEntity(w(), 'pz:spill');
    // A fail at the moment of the crossing: the thing in the boat goes back onto the bank.
    if (sc.stay) {
      if (ferry.load) unload();
      else pack();
      deps.say('pz:traveler', 'puzzle.ferry.again', {});
      // From the second fail, the traveler says the next right move and points at its thing (#182:
      // a hint is a next move).
      const next = ferryHelp() ? stepHint() : null;
      if (next) {
        after(OFFER_LINE, () => {
          if (!ferry || ferry.scene) return;
          deps.say('pz:traveler', next.key, next.params);
          const e = next.thing ? getEntity(w(), thingId(next.thing)) : null;
          if (e) {
            point(e.position, 2);
            deps.glow?.([e.id]);
          }
        });
      }
      return;
    }
    pack();
    // The boat comes back with the hero and the thing of that crossing.
    const f = boat().ferry;
    const crossed = Object.keys(ferry.snapshot.where).find((t) => ferry.snapshot.where[t] !== ferry.where[t]) ?? null;
    ferry.back = true;
    ferry.load = crossed;
    if (crossed) ferry.where[crossed] = 'boat';
    const riders = ['hero', ...(crossed ? [thingId(crossed)] : [])];
    f.riders = riders;
    f.call = f.side;
    f.t = 0;
    f.from = riders.map((r) => ({ ...getEntity(w(), r).position }));
    f.state = 'board';
    deps.say('pz:traveler', 'puzzle.ferry.again', {});
  }

  // ---- The pots at the well -------------------------------------------------------------------
  const PZ = data.pots;
  function setPots() {
    const day = deps.day();
    if (pots?.day === day || (pots?.started && !pots.solved)) return;
    clearPots();
    if (!PZ || !isDay(PZ) || !deps.profile.flags?.[PZ.after] || st('pots').solved === day) return;
    if (!placeOf(PZ, PZ.well)) return;
    const lv = potsLevel(PZ, deps.grade());
    pots = { day, lv, levels: [0, 0], held: null, jar: 0, hint: 0, offered: false, asked: false, idle: 0, demo: null, wrong: 0 };
    // The place of each pot: a ring of straw. A tap on it and a press put the pot in the hands back.
    lv.sizes.forEach((cap, i) => addEntity(w(), { keep: true, id: `pz:spot:${i}`, item: { kind: 'pzspot', size: 1, task: null, zone: null, held: null, set: true, fixed: true, covered: true }, position: { ...placeOf(PZ, PZ.spots[i]), facing: 0 }, look: 'band' }));
    lv.sizes.forEach((cap, i) => addEntity(w(), { keep: true, id: `pz:pot:${i}`, item: { kind: 'pzpot', size: 1, task: null, zone: null, held: null, set: true, fixed: true }, position: { ...placeOf(PZ, PZ.spots[i]), facing: 0 }, look: `pzpot-${cap}-0` }));
    addEntity(w(), { keep: true, id: 'pz:jar', item: { kind: 'pzjar', size: 1, task: null, zone: null, held: null, set: true, fixed: true }, position: { ...placeOf(PZ, PZ.jar), facing: 0 }, look: `pzjar-${lv.need}-0` });
    // The bucket of the well: a tap on it and a press fill the pot in the hands.
    addEntity(w(), { keep: true, id: 'pz:well', item: { kind: 'pzwell', size: 1, task: null, zone: null, held: null, set: true, fixed: true }, position: { ...placeOf(PZ, PZ.well), facing: 0 }, look: 'bucket' });
    addEntity(w(), { keep: true, id: 'pz:drain', item: { kind: 'pzdrain', size: 1, task: null, zone: null, held: null, set: true, fixed: true }, position: { ...placeOf(PZ, PZ.drain), facing: 0 }, look: 'drain' });
  }
  function clearPots() {
    for (const id of ['pz:pot:0', 'pz:pot:1', 'pz:spot:0', 'pz:spot:1', 'pz:jar', 'pz:well', 'pz:drain', 'pz:mark:pots']) if (getEntity(w(), id)) removeEntity(w(), id);
    pots = null;
  }
  const potLook = (i) => {
    const e = getEntity(w(), `pz:pot:${i}`);
    if (e) e.look = `pzpot-${pots.lv.sizes[i]}-${pots.levels[i]}`;
  };
  const healer = () => getEntity(w(), 'npc:healer');
  // On a day of the pots the healer stays at the well from 9:00 to 15:00, and while the hero is
  // near the well (#133: her plan put her there for about 43 seconds of play, and no child met the
  // pots in four play tests).
  const WELL_HOURS = [9, 15];
  const WELL_NEAR = 20; // half blocks
  function keepHealer() {
    const h = healer();
    if (!h?.schedule) return;
    const well = pots && !pots.solved && PZ ? placeOf(PZ, PZ.at ?? PZ.well) : null;
    const hour = (w().clock.minutes % 1440) / 60;
    const near = hero() && well && dist(hero().position, well) <= WELL_NEAR;
    // Her own work of the day comes first (#205: the riddle kept her at the well, and the child could not
    // give her the basket).
    const stay = Boolean(well && !h.hidden && !deps.works?.('healer') && ((hour >= WELL_HOURS[0] && hour < WELL_HOURS[1]) || near));
    if (stay && !h.potsWell) {
      h.potsWell = true;
      borrow(h, 'pots', { x: well.x, z: well.z });
    } else if (!stay && h.potsWell) {
      giveBack(h, 'pots');
      delete h.potsWell;
    }
  }
  const healerNear = () => {
    const h = healer();
    const well = placeOf(PZ, PZ.well);
    return h && !h.hidden && well && dist(h.position, well) <= 16 ? h : null;
  };
  function potAct(act, i = null) {
    const p = pots;
    if (!p || p.demo) return;
    const caps = p.lv.sizes;
    // The first move of the child starts the puzzle: the view turns to its things now, not at the
    // offer (#149: the offer turned the view while the child steered past).
    if (!p.started) lookPots(true);
    p.started = true;
    p.asked = true;
    // Only a move that the child chose with a tap is work: presses alone do not hide the stars.
    if (deps.tapped()) p.idle = 0;
    if (act === 'take') p.held = i;
    else if (act === 'set') {
      getEntity(w(), `pz:pot:${p.held}`).position = { ...placeOf(PZ, PZ.spots[p.held]), facing: 0 };
      p.held = null;
    } else if (act === 'fill') {
      p.levels[p.held] = caps[p.held];
      deps.sound('scoop');
    } else if (act === 'empty') {
      p.levels[p.held] = 0;
      deps.sound('pour');
    } else if (act === 'pour') {
      [p.levels[p.held], p.levels[i]] = pourInto(p.levels[p.held], p.levels[i], caps[i]);
      deps.sound('pour');
    } else if (act === 'jar') {
      // The healer checks: the water of the pot goes into her jar.
      const n = p.levels[p.held];
      p.levels[p.held] = 0;
      deps.sound('pour');
      const solved = n === p.lv.need;
      deps.skill({ skill: p.lv.skill, level: p.lv.level, task: 'puzzle-pots', correct: solved, solved, efficient: false, first: false, mashing: false, evidence: true, parts: [n], target: p.lv.need, latencies: [], resets: 0, hint: p.hint, hintSeen: null });
      const jar = getEntity(w(), 'pz:jar');
      jar.look = `pzjar-${p.lv.need}-${Math.min(n, p.lv.need)}${n > p.lv.need ? '-over' : ''}`;
      const h = healer();
      if (solved) {
        const s = st('pots');
        s.solved = deps.day();
        p.solved = true;
        s.days.push(deps.day());
        deps.log('puzzle', { id: 'pots', moves: null, least: null, need: p.lv.need, hint: p.hint });
        if (h) deps.say(h.id, 'puzzle.pots.done', {});
        deps.give(PZ.gift, h?.id ?? 'hero');
        after(3, () => clearPots());
      } else {
        p.wrong += 1;
        if (h) deps.say(h.id, n > p.lv.need ? 'puzzle.pots.over' : 'puzzle.pots.short', {});
        if (h && p.wrong === POTS_GUIDE) after(4, () => { if (pots === p && !p.solved) deps.say(h.id, PZ.hints[1], {}); });
        // She pours the jar back into the well, and the child can try again.
        after(2.5, () => { if (pots) getEntity(w(), 'pz:jar').look = `pzjar-${p.lv.need}-0`; });
      }
    }
    if (pots) [0, 1].forEach(potLook);
    // The circle and the button are the same act.
    const way = potGuide();
    if (way) deps.glow?.([way.target]);
  }
  const POT_ACT = { take: ['take', 'hand-pick'], set: ['set', 'hand-put'], fill: ['fill', 'water'], empty: ['empty', 'clear'], pour: ['pour', 'jar'], jar: ['give', 'hand-give'] };
  // The next act of the way that the healer shows, or null while the child finds it alone.
  function potGuide() {
    if (!pots || pots.solved || pots.demo || pots.wrong < POTS_GUIDE) return null;
    const m = nextPotAct(pots.lv.sizes, pots.lv.need, pots.levels, pots.held);
    if (!m) return null;
    const target = { take: `pz:pot:${m.pot}`, set: `pz:spot:${m.pot}`, fill: 'pz:well', empty: 'pz:drain', pour: `pz:pot:${m.pot}`, jar: 'pz:jar' }[m.act];
    const [act, icon] = POT_ACT[m.act];
    return { act, icon, target };
  }

  // ---- The step, the acts of the button, and the wave ------------------------------------------
  return {
    tick(dt) {
      for (const l of [...later]) {
        l.t -= dt;
        if (l.t <= 0) {
          later.splice(later.indexOf(l), 1);
          l.fn();
        }
      }
      setFerry();
      setPots();
      keepHealer();
      if (ferry?.scene) tickScene(dt);
      const h = hero()?.position;
      // The grade changed (in the parent area) before the first move: the riddle of the new grade,
      // and the traveler says it again (#193).
      if (ferry?.offered) ferryToGrade();
      // The traveler says the puzzle when the hero comes near, one time each day.
      if (ferry && !ferry.offered && h && !deps.busy() && deps.quiet()) {
        const t = getEntity(w(), 'pz:traveler');
        if (t && dist(t.position, h) <= OFFER_NEAR && ferryToGrade()) {
          ferry.offered = true;
          sayOffer(false);
        }
      }
      if (ferry?.offered && !ferry.solved) ferry.idle += dt;
      // The hero is at the river without the boat: the traveler says it one time, and the view shows the boat.
      if (ferry && !boatAway()) ferry.awaySaid = false;
      else if (ferry && !ferry.awaySaid && this.here() && !deps.busy()) {
        ferry.awaySaid = true;
        lookBoth(false);
        deps.say('pz:traveler', 'puzzle.ferry.boat', {});
      }
      if ((pots?.asked || pots?.held != null) && !pots.demo) pots.idle += dt;
      if (pots && h) {
        // The grade changed (in the parent area) before the first move: the need of the new grade,
        // and the healer says it again.
        const lv = potsLevel(PZ, deps.grade());
        if (!pots.started && lv.need !== pots.lv.need) {
          pots.lv = lv;
          pots.offered = false;
          const jar = getEntity(w(), 'pz:jar');
          if (jar) jar.look = `pzjar-${lv.need}-0`;
        }
        const healerE = healerNear();
        // The mark of a side quest over the healer while she is at the well.
        const mark = getEntity(w(), 'pz:mark:pots');
        if (healerE && !mark) addEntity(w(), { keep: true, id: 'pz:mark:pots', position: { ...healerE.position, y: healerE.position.y + 4.2 }, look: 'mark-side' });
        else if (healerE && mark) mark.position = { ...healerE.position, y: healerE.position.y + 4.2 };
        else if (!healerE && mark) removeEntity(w(), 'pz:mark:pots');
        if (!pots.offered && healerE && !deps.busy() && deps.quiet() && dist(healerE.position, h) <= OFFER_NEAR) {
          pots.offered = true;
          // The view shows the things of the puzzle, with no turn: the child may only pass by.
          lookPots(false);
          deps.say(healerE.id, pots.lv.need === 4 ? 'puzzle.pots.start' : 'puzzle.pots.start.two', {});
        }
        // The pot in the hands goes with the hero, in front. It takes a tap only on its body
        // (inHands, src/world/hit.js).
        for (const i of [0, 1]) {
          const e = getEntity(w(), `pz:pot:${i}`);
          if (e) e.item.inHands = pots.held === i;
          // A ring of straw with its pot on it takes no tap: the tap is for the pot.
          const r = getEntity(w(), `pz:spot:${i}`);
          if (r) r.item.covered = pots.held !== i;
        }
        // The hero goes away with a pot in the hands: the pot is back on its ring of straw (#203).
        if (pots.held !== null && dist(placeOf(PZ, PZ.well), h) > OFFER_NEAR * 2) {
          getEntity(w(), `pz:pot:${pots.held}`).position = { ...placeOf(PZ, PZ.spots[pots.held]), facing: 0 };
          pots.held = null;
        }
        if (pots.held !== null) {
          const e = getEntity(w(), `pz:pot:${pots.held}`);
          const f = hero().position.facing ?? 0;
          e.position = { x: h.x + Math.sin(f) * 0.9, y: (h.y ?? 0) + 1.1, z: h.z + Math.cos(f) * 0.9, facing: f };
        }
      }
    },
    // The acts of the button near a puzzle (the session adds them to its candidates).
    candidates(add, reach) {
      const h = hero()?.position;
      if (!h || deps.busy()) return;
      const chosen = deps.chosen();
      if (ferry && !ferry.solved && boat()?.ferry.state === 'wait' && !ferry.scene && !ferry.demo) {
        const f = boat().ferry;
        const side = f.side;
        const land = side === 'a' ? f.landA : f.landB;
        if (heroSide() === side && dist(h, land) <= reach + 8) {
          // With nothing in the boat, a press with no tap takes the thing that is nearest to the hero (#215: the
          // press was the next right move, and a child who only pressed solved the riddle at the first try). A tap
          // decides: a tapped thing goes into the boat, and a tap on the boat crosses in each case. The button
          // shows the thing (#139). With the help on, the press follows the voice (#193): it is the move that the
          // traveler names, or the empty boat when that move is a trip back with nothing.
          const here = F.things.filter((q) => ferry.where[q] === side);
          const far = (q) => dist(h, getEntity(w(), thingId(q)).position);
          // A tap on the traveler beside the hero is a talk with him, not a trip.
          if (chosen === 'pz:traveler' && !ferry.load && dist(h, getEntity(w(), chosen).position) <= reach + 3) return;
          const next = ferry.load ? null : ferryHelp() ? nextCrossing(F, ferry.where, side) : { thing: here.sort((a, b) => far(a) - far(b))[0] ?? null };
          const t = ferry.load;
          // A thing in the boat is a part of the boat: a finger on the boat hits it, and the press crosses
          // (#209: the press took the chicken out again, and the child put it in and out with no end). A
          // tap on another thing of the bank puts that thing in its place.
          const onBoat = chosen === 'ferry:pz' || Boolean(t && chosen === thingId(t));
          for (const x of F.things.filter((q) => ferry.where[q] === side && (!t || chosen === thingId(q)))) {
            const e = getEntity(w(), thingId(x));
            if (chosen !== e.id && x !== next?.thing) continue;
            add({ act: 'take', icon: 'hand-pick', thing: LOOK[x], target: e.id, at: e.position, rank: chosen === e.id ? -24 : -20, work: true, run: () => { ferry.still += 1; if (ferry.load) unload(); load(x); } }, reach + 24);
          }
          // The picture is the boat with what it carries (#110: a child pressed the boat to put the
          // dog in). From the bank where all the things wait, an empty boat does not cross.
          if (t || onBoat || !next?.thing) {
            const full = !t && F.things.every((q) => ferry.where[q] === side);
            add({ act: 'cross', icon: 'boat', thing: t ? LOOK[t] : null, target: 'ferry:pz', keys: ['ferry:pz', ...(t ? [thingId(t)] : [])], at: { x: land.x, y: h.y, z: land.z }, rank: onBoat ? -24 : -2, work: true, run: () => { ferry.still += 1; if (full) emptyBoat(); else cross(); } }, reach + 8);
          }
        }
      }
      if (pots && !pots.demo) {
        const at = (c) => placeOf(PZ, c);
        if (pots.held === null) {
          for (const i of [0, 1]) {
            const e = getEntity(w(), `pz:pot:${i}`);
            if (e) add({ act: 'take', icon: 'hand-pick', target: e.id, at: e.position, rank: chosen === e.id ? -1 : this.next()?.target === e.id ? -20 : 1, run: () => potAct('take', i) }, reach);
          }
        } else {
          const other = pots.held === 0 ? 1 : 0;
          // An empty pot goes to the well first, as the voice says (a press gave the empty pot to the
          // jar again and again).
          const dry = pots.levels[pots.held] === 0;
          const o = getEntity(w(), `pz:pot:${other}`);
          if (pots.levels[pots.held] < pots.lv.sizes[pots.held] || chosen === 'pz:well') add({ act: 'fill', icon: 'water', target: 'pz:well', at: at(PZ.well), rank: this.next()?.target === 'pz:well' ? -20 : chosen === 'pz:well' ? -1 : chosen === null ? 1 : 2, run: () => potAct('fill') }, reach + 1);
          if (o && ((!dry && pots.levels[other] < pots.lv.sizes[other]) || chosen === o.id)) add({ act: 'pour', icon: 'jar', target: o.id, at: o.position, rank: this.next()?.target === o.id ? -20 : chosen === o.id ? -1 : 1, run: () => potAct('pour', other) }, reach);
          add({ act: 'empty', icon: 'clear', target: 'pz:drain', at: at(PZ.drain), rank: this.next()?.target === 'pz:drain' ? -20 : chosen === 'pz:drain' ? -1 : 1, run: () => potAct('empty') }, reach);
          if (!dry || chosen === 'pz:jar') add({ act: 'give', icon: 'hand-give', target: 'pz:jar', at: at(PZ.jar), rank: this.next()?.target === 'pz:jar' ? -20 : chosen === 'pz:jar' ? -1 : 1, run: () => potAct('jar') }, reach);
          // A tap on the place of the pot in the hands (its ring of straw), and then a press, puts
          // it back there.
          const spot = getEntity(w(), `pz:spot:${pots.held}`);
          if (spot && (chosen === spot.id || this.next()?.target === spot.id)) add({ act: 'set', icon: 'hand-put', target: spot.id, at: spot.position, rank: this.next()?.target === spot.id ? -20 : -1, run: () => potAct('set') }, reach);
        }
      }
    },
    // A finger pulls a thing of a puzzle (#241): the places where it can go now, [{ id, act, at }]. The act is the same as the act of
    // the button at this place. A full pot goes to the jar, to the drain, and into the other pot; each pot goes to the well.
    pullPlaces(id) {
      const thing = ferry && !ferry.solved && !ferry.scene && !ferry.demo && boat()?.ferry.state === 'wait' ? F.things.find((t) => thingId(t) === id) : null;
      if (thing) return ferry.where[thing] === boat().ferry.side ? [{ id, act: null, at: boat().position }] : [];
      const i = pots && !pots.demo && pots.held === null ? [0, 1].find((k) => `pz:pot:${k}` === id) : undefined;
      if (i === undefined) return [];
      const other = 1 - i;
      const to = [];
      if (pots.levels[i] < pots.lv.sizes[i]) to.push(['pz:well', 'fill']);
      if (pots.levels[i]) to.push(['pz:jar', 'give'], ['pz:drain', 'empty']);
      if (pots.levels[i] && pots.levels[other] < pots.lv.sizes[other]) to.push([`pz:pot:${other}`, 'pour']);
      return to.map(([q, act]) => ({ id: q, act, at: getEntity(w(), q)?.position })).filter((q) => q.at);
    },
    // An event of the world: the end of a crossing of the boat of the ferry.
    worldEvent(ev) {
      if (ev.type === 'ferried') ferried(ev);
    },
    // A talk with the person of a puzzle: the puzzle again.
    talk(id) {
      if (id === 'ferry') ferryToGrade();
      // After the win the riddle does not start again (#182): the traveler thanks the child.
      if (id === 'ferry' && ferry?.solved) deps.say('pz:traveler', 'puzzle.ferry.thanks', {});
      else if (id === 'ferry' && ferry) {
        ferry.offered = true;
        sayOffer();
      }
      // The pots (#150: bà lang said her line of the day): the puzzle and its first step again, she
      // points at the well, and the view shows the well, the two pots, and the jar.
      const healerE = id === 'pots' && pots ? healerNear() : null;
      if (healerE) {
        pots.offered = true;
        pots.asked = true;
        if (deps.tapped()) pots.idle = 0;
        lookPots(true);
        const well = placeOf(PZ, PZ.well);
        if (well) healerE.gesture = { act: 'point', x: well.x, z: well.z, t: 3 };
        deps.say(healerE.id, pots.lv.need === 4 ? 'puzzle.pots.start' : 'puzzle.pots.start.two', {});
      }
    },
    // The puzzle that a person offered and the child has not solved (a talk with that person says
    // the puzzle again), or null.
    offerOf(entity) {
      const healerE = pots && pots.offered && !pots.solved ? healerNear() : null;
      return healerE && healerE.id === entity ? 'pots' : null;
    },
    // A puzzle goes on near the hero: the faces of the people of the story do not show on the screen
    // (#110: the rice of the ferry was under the arrows at the edge, and a tap on it walked the hero
    // to the woodcutter), as at a task.
    here: () => Boolean((ferry && ferry.offered && !ferry.solved && (heroNear('pz:traveler', OFFER_NEAR * 2) || heroNear('ferry:pz', OFFER_NEAR) || atOtherLanding())) || (pots && (pots.offered || pots.started) && !pots.solved && potsNear())), // started: a pot taken before the talk (#210)
    // The next act at the pots as bà lang says it: the big pot, the well, and then her jar. With no tap, a
    // press walks there (#203: the well was out of reach, and each press said the puzzle again). After a
    // time of presses only, the button is as before.
    next() {
      // The boat waits on the other bank: the press walks back to it.
      const away = boatAway();
      const tap = deps.chosen();
      if (away && !deps.busy() && (!tap || /^(pz:|ferry:pz)/.test(tap))) return { act: 'cross', icon: 'boat', target: 'ferry:pz', at: { x: away.x, y: hero().position.y, z: away.z } };
      // A touch on the well or on the jar with empty hands: a pot comes first, the nearest one (#211).
      if (this.potThing(tap) && pots.held === null) {
        const own = /^pz:(pot|spot):(\d)$/.exec(tap);
        const near = [0, 1].map((i) => getEntity(w(), `pz:pot:${i}`)).filter(Boolean).sort((a, b) => dist(a.position, hero().position) - dist(b.position, hero().position))[0];
        const e = own ? getEntity(w(), `pz:pot:${own[2]}`) : near;
        if (e) return { act: 'take', icon: 'hand-pick', target: e.id, at: e.position };
      }
      if (!(pots?.asked || pots?.held != null) || pots.solved || pots.demo || (pots.idle >= STAR_WAIT && pots.wrong < POTS_GUIDE)) return null;
      const to = (act, icon, target) => ({ act, icon, target, at: getEntity(w(), target)?.position ?? placeOf(PZ, PZ[target.slice(3)]) });
      const way = potGuide();
      const c = way ? to(way.act, way.icon, way.target) : pots.held === null ? to('take', 'hand-pick', 'pz:pot:0')
        : pots.levels[pots.held] === 0 ? to('fill', 'water', 'pz:well') : to('give', 'hand-give', 'pz:jar');
      // Another thing that the child tapped comes first.
      const chosen = deps.chosen();
      return !chosen || chosen === c.target || chosen === healerNear()?.id ? c : null;
    },
    // Is this a thing of the open riddle of the pots? A touch on it starts its work from each place (#211).
    potThing: (id) => Boolean(pots && !pots.solved && !pots.demo && /^pz:(pot:|spot:|well$|jar$|drain$)/.test(id ?? '')),
    // Does the child work at a puzzle now? The stars of the story do not show then. A side quest that a
    // person only offered never hides the way of the story, and a work with no move for a time shows it
    // again (#203: a child at K pressed the button on the way, bà lang said the puzzle of the pots, and
    // no star showed any more, until the night).
    working() {
      if (!this.here()) return false;
      if (pots && pots.offered && !pots.solved && potsNear()) return Boolean(pots.started) && pots.idle < STAR_WAIT;
      return !boatAway() && (!ferry?.offered || ferry.idle < STAR_WAIT);
    },
    // The place where the job of a person goes on, when it is not at the person (map cells), or null: the boat
    // on the other bank.
    placeOfJob(entity) {
      const away = entity === 'pz:traveler' ? boatAway() : null;
      return away ? { x: away.x / CELL, y: away.z / CELL } : null;
    },
    // The landing of the hero (half blocks) when a point of the map (cells) is on the boat that waits
    // there, or null. The boat is 3 cells long; a finger on its rim meets the water behind it.
    boatAt(x, y) {
      const e = ferry && ferry.offered && !ferry.solved ? boat() : null;
      if (!e || e.ferry.state !== 'wait' || ferry.scene || heroSide() !== e.ferry.side) return null;
      return dist({ x: x * CELL, z: y * CELL }, e.position) <= BOAT_TAP ? (e.ferry.side === 'a' ? e.ferry.landA : e.ferry.landB) : null;
    },
    // The riddle of the ferry goes on, and the hero is at one of its landings: the button is only the
    // riddle (#193: after a press the hero walked away from the boat).
    riddle: () => Boolean(ferry && ferry.started && !ferry.solved && (heroNear('ferry:pz', OFFER_NEAR) || heroNear('pz:traveler', OFFER_NEAR))),
    canWave: () => Boolean((ferryHint() && !ferry.demo) || (pots && pots.offered && potsNear())),
    // A wave: the next hint of the puzzle near the hero, only after the person said the puzzle. The
    // first hint of the ferry is the rule again, with the traveler pointing at each pair; "the
    // chicken first" comes only after a wrong crossing or a long wait; the last is a demonstration
    // (#110). The last hint of the pots shows the first two steps.
    wave() {
      if (ferryHint()) {
        if (ferry.demo) return true;
        const stuck = ferry.wrong > 0 || ferry.idle >= WAIT_HINT;
        const k = ferry.hint === 0 || !stuck ? 0 : Math.min(F.hints.length - 1, ferry.hint);
        ferry.hint = Math.max(ferry.hint, k + 1);
        // The middle hint is the next step from the banks as they are (#122): the traveler says
        // it and points at the thing to take. "The chicken first" only when the chicken has not
        // crossed.
        // The hand gives a next move, the same line as after a crossing (#190: the hand said the
        // rule again); the demonstration stays the last hint.
        const step = k < F.hints.length - 1 ? stepHint() : null;
        if (step) {
          ferry.ask = true;
          ferry.asks += 1;
          deps.say('pz:traveler', step.key, step.params);
          const e = step.thing ? getEntity(w(), thingId(step.thing)) : null;
          const p = e?.position ?? boat()?.position;
          if (p) after(0.4, () => point(p, 2.4));
          if (e) deps.glow?.([e.id]);
        } else deps.say('pz:traveler', F.hints[k], {});
        if (k === 0 && !step) {
          // The two pairs, one at a time.
          F.pairs.forEach(([a, b], i) => after(i * 2.4, () => {
            const p = getEntity(w(), thingId(a))?.position;
            const q = getEntity(w(), thingId(b))?.position;
            if (p && q) point({ x: (p.x + q.x) / 2, z: (p.z + q.z) / 2 }, 2);
          }));
        }
        if (k === F.hints.length - 1) startDemo();
        ferry.idle = 0;
        return true;
      }
      const hz = pots ? healerNear() : null;
      if (pots && pots.offered && hz && heroNear(hz.id, OFFER_NEAR)) {
        const k = Math.min(PZ.hints.length - 1, pots.hint);
        pots.hint += 1;
        deps.say(hz.id, PZ.hints[k], {});
        if (k === PZ.hints.length - 1 && !pots.demo) {
          // The healer shows the first two steps: the big pot full, then poured into the small one.
          pots.demo = true;
          if (pots.held !== null) getEntity(w(), `pz:pot:${pots.held}`).position = { ...placeOf(PZ, PZ.spots[pots.held]), facing: 0 };
          pots.held = null;
          pots.levels = [0, 0];
          [0, 1].forEach(potLook);
          after(DEMO_STEP, () => { if (!pots) return; pots.levels[0] = pots.lv.sizes[0]; potLook(0); deps.sound('scoop'); });
          after(DEMO_STEP * 2, () => { if (!pots) return; [pots.levels[0], pots.levels[1]] = pourInto(pots.levels[0], 0, pots.lv.sizes[1]); [0, 1].forEach(potLook); deps.sound('pour'); pots.demo = null; });
        }
        return true;
      }
      return false;
    },
    // A story or the debug panel brings a puzzle today.
    force(id) {
      forced.add(id);
      if (id === 'ferry' && ferry) ferry.day = null;
      if (id === 'pots' && pots) pots.day = null;
    },
    // For the tests and the debug panel.
    state: () => ({ ferry, pots }),
  };
  // A wave near the traveler, or near the boat on either bank (#122: on the far bank, after the
  // dog chased the chicken, a wave gave no hint).
  function ferryHint() {
    return Boolean(ferry && ferry.told && st('ferry').solved !== deps.day() && (heroNear('pz:traveler', OFFER_NEAR) || heroNear('ferry:pz', OFFER_NEAR)));
  }
  function heroNear(id, r) {
    const e = getEntity(w(), id);
    const h = hero()?.position;
    return Boolean(e && h && dist(e.position, h) <= r);
  }
}

