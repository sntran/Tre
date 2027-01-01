// The dream (#225, #234): the child sleeps at the house of Lang Liêu, and the world goes away. On light paper the sun of
// the bronze drum turns, and the clouds drift (src/world/dreamsky.js). A person of light speaks: first a riddle, and the child gives the person the thing that feeds everybody; then
// the round cake goes to the sky and the square one to the earth. In the morning Lang Liêu has had the same dream.
// The hand of the child decides, as at each mat (src/works/table.js). No DOM.
import { getEntity } from '../../core/world/state.js';
import { createTable } from '../../works/table.js';
import { matWork } from '../../works/mat.js';
import { tetKey } from '../../world/tetthings.js';
import { CENTRE } from './chon-gao/data.js';
import { LIEU } from './host.js';

export const DREAM = 'giac-mo';
export const NIGHT = 19.6; // the hour when the two go to sleep
export const MORNING = 30.2; // the first light of the next day
const AT = Object.freeze({ child: [-3.6, 2.6], host: [4.8, 2.6], look: [0, 10] }); // in the evening and in the morning
export const VIEW = Object.freeze([[-8.2, 0], [8.2, 0], [0, -4.6, 6.6], [0, 10.6]]);
// The dream: its mat, the two who look up, and the one who speaks, on a cloud before the sun. up: half blocks.
const BED = Object.freeze({ at: [0, 3], size: [16.4, 16] });
const FAIR = Object.freeze({ at: [0, 4.8], size: [16.4, 12.4] });
const SKY = Object.freeze({ at: [0, -1.4], feet: 4.5, sun: 7.8, high: 16.5, top: 15.4 });
const PAIR = Object.freeze({ hero: [[-5.7, 3.1], [1, 7]], [LIEU]: [[5.6, 3.1], [-1, 7]] });
const DREAM_VIEW = Object.freeze([[-8.5, 0], [8.5, 0], [...SKY.at, SKY.top], [0, 12]]);
const PLATES = Object.freeze([[-4.95, 7.3], [-1.65, 7.3], [1.65, 7.3], [4.95, 7.3]]);
const SIDES = Object.freeze([[-4, 6.8], [4, 6.8]]); // the picture of the sky and the picture of the earth
const CAKE = Object.freeze([0, 8.8]);
const HANDS = Object.freeze([0, 0.2]); // before the one who speaks
const RISE = 3; // seconds: the world goes away
const SHINE = 0.5; // seconds: the gold shines, and the steam of the rice goes up
const FOODS = Object.freeze({ fish: 0, meat: 1, gold: 2, rice: 3 });
const dish = (k, beat = 0) => tetKey('mon', FOODS[k], beat);
const RIGHT = 'rice';
const ROUND = tetKey('banh-day');
const SQUARE = tetKey('goi', 4, 4, 0);
const L = 'lang.dream';
export const LINES = Object.freeze({
  tired: `${L}.tired`, sleep: `${L}.sleep`, come: `${L}.come`,
  riddle: { ask: `${L}.riddle.ask`, help: `${L}.riddle.help`, good: `${L}.rice`, why: `${L}.rice.why` },
  shapes: { ask: `${L}.shapes.ask`, miss: `${L}.shapes.miss`, help: `${L}.shapes.help` },
  inside: [`${L}.inside`, `${L}.parents`], morning: [`${L}.morning.s1`, `${L}.morning.s2`, `${L}.morning.s3`], narrator: `${L}.narrator`,
});

// The order of the four things.
export function foodsOf(rng) {
  const list = Object.keys(FOODS);
  for (let i = list.length - 1; i > 0; i--) { const k = rng.int(0, i); [list[i], list[k]] = [list[k], list[i]]; }
  return list;
}

// The room for the night: the mat, the lamp, and the two places. Each night at his house is the same (#237).
export const ROOM = Object.freeze({ person: LIEU, child: AT.child, host: AT.host, look: AT.look, centre: CENTRE, lamps: [[7.6, 9]], mat: BED, light: [[0, 2, 12, 0.95, 0.6]] });
// The button for the bed: a press, or a touch on the place of the child on the mat, and the two lie down.
export function toBed(table, then) {
  table.begin({
    key: 'sleep', act: 'rest', icon: 'mat', one: true, ask: LINES.sleep, told: LINES.sleep, show: () => 'bed',
    spots: () => [{ id: 'bed', u: AT.child[0], v: AT.child[1] + 1.4, r: 3 }],
    pick() { this.press(); return true; },
    press() {
      table.wait();
      for (const [id, p] of [['hero', [AT.child[0] + 2.2, AT.child[1]]], [LIEU, AT.host]]) table.seat(id, ...p, { sit: false, lie: true, asleep: true, to: AT.look });
      table.drop('lamp0');
      then();
    },
  });
}
export const getUp = (table) => { for (const [id, p] of [['hero', AT.child], [LIEU, AT.host]]) table.seat(id, ...p, { to: AT.look }); };

export function createDream(ctx) {
  let run = null;
  const table = createTable(ctx, { id: DREAM, ...ROOM, view: () => (run?.asleep ? DREAM_VIEW : VIEW) });
  const { put, fly, say, begin, wait, later, after } = table;
  const ent = (id) => getEntity(ctx.world(), id);
  const cheer = (id, hops = 1) => { const e = ent(id); if (e) e.cheer = { t: 0, hops, wave: true, hop: 0.4 }; };
  const lines = (list, who, then, gap = 3.4) => { const [key, ...rest] = list; if (!key) return then(); say(key, {}, who); after(gap, () => lines(rest, who, then, gap)); };

  // ---------------------------------------------------------------- The evening
  function evening() {
    ctx.clock(NIGHT * 60);
    table.open();
    wait();
    say(LINES.tired);
    after(3.2, () => toBed(table, () => {
      later(1.2, () => { run.to = 1; });
      later(1.2 + RISE / 2, dream); // the paper covers the world now
    }));
  }

  // ---------------------------------------------------------------- The dream
  function dream() {
    ctx.clock(MORNING * 60); // the light of the day, and the morning after it
    run.asleep = true;
    put('mat', tetKey('chieu-mo', ...FAIR.size), ...FAIR.at, { turn: Math.PI / 4 });
    for (const [id, [p, to]] of Object.entries(PAIR)) table.seat(id, ...p, { sit: false, pose: 'up', to });
    run.light = table.guest('person-of-light', 'person-of-light');
    table.walk(run.light, SKY.at, SKY.at, 3, { sit: false, rise: [SKY.high, SKY.feet], up: SKY.high, to: AT.look }, () => {
      say(LINES.come, {}, run.light);
      after(3, riddle);
    });
  }
  // What feeds everybody, and nobody gets tired of it? The child gives the thing to the person of light.
  function riddle() {
    run.foods.forEach((k, i) => put(k, dish(k), ...PLATES[i], { turn: Math.PI / 4 }));
    const spots = () => run.foods.filter((k) => table.has(k)).map((k) => ({ id: k, u: PLATES[run.foods.indexOf(k)][0], v: PLATES[run.foods.indexOf(k)][1], r: 1.7, name: [`${L}.name.${k}`, {}, run.light] }));
    begin({
      key: 'riddle', act: 'give', icon: 'hand-give', ask: [LINES.riddle.ask, {}, run.light], told: [LINES.riddle.help, {}, run.light], show: () => RIGHT, spots,
      goal: () => ({ id: 'light', who: run.light, u: SKY.at[0], v: SKY.at[1], up: SKY.feet + 2, r: 3.4 }),
      press(id) {
        const at = PLATES[run.foods.indexOf(id)];
        if (id !== RIGHT) {
          fly(id, ...HANDS, { t: 0.7, up: SKY.feet, arc: 1.4, then: () => later(1.1, () => fly(id, ...at, { t: 0.6, up: 0, arc: 1.2 })) });
          table.reply();
          say(`${L}.tired.${id}`, {}, run.light);
          table.miss(2.4);
          return;
        }
        wait();
        fly(id, ...HANDS, { t: 0.7, up: SKY.feet, arc: 1.6, then: () => { table.sound('win'); cheer(run.light); } });
        for (const k of run.foods) if (k !== RIGHT) table.drop(k);
        lines([LINES.riddle.good, LINES.riddle.why], run.light, shapes);
      },
    });
  }
  // The round cake is the sky, and the square one is the earth.
  function shapes() {
    table.drop(RIGHT);
    run.sides.forEach((k, i) => put(k, tetKey(k), ...SIDES[i], { turn: Math.PI / 4 }));
    next(0);
  }
  function next(i) {
    const cake = run.cakes[i];
    if (!cake) return inside();
    const right = cake === 'round' ? 'troi' : 'dat';
    put('cake', cake === 'round' ? ROUND : SQUARE, ...CAKE, { turn: Math.PI / 4 });
    const at = (id) => SIDES[run.sides.indexOf(id)];
    // The picture that a press with no touch takes is the wrong one.
    const sides = [...run.sides].sort((a, b) => (a === right) - (b === right));
    let lifted = false;
    const lay = (id) => {
      if (id !== right) {
        fly('cake', at(id)[0], at(id)[1], { t: 0.5, up: 0.15, arc: 1.4, then: () => later(1, () => fly('cake', ...CAKE, { t: 0.5, arc: 1 })) });
        table.reply();
        // The second time the help comes at once, and not the same line again (#226: a child who only presses was faster).
        if (!table.step().fails) say(LINES.shapes.miss, {}, run.light);
        table.miss(0);
        return;
      }
      table.skill('math.shapes', true, 1);
      wait();
      table.sound('pickup');
      fly('cake', ...at(id), { t: 0.5, up: 0.15, arc: 1.4, then: () => { table.drop('cake'); put(`laid${i}`, cake === 'round' ? ROUND : SQUARE, ...at(id), { up: 0.15, turn: Math.PI / 4 }); run.laid.push([`laid${i}`, id]); } });
      later(1, () => next(i + 1));
    };
    begin({
      key: 'shapes', act: 'put', icon: 'hand-give', ...(i ? {} : { ask: [LINES.shapes.ask, {}, run.light] }), question: [LINES.shapes.ask, {}, run.light], told: [LINES.shapes.help, {}, run.light], show: () => right,
      spots: () => [...sides.map((id) => ({ id, u: at(id)[0], v: at(id)[1], r: 2.4, fixed: true })), { id: 'cake', u: CAKE[0], v: CAKE[1], r: 1.6, name: [`${L}.name.${cake}`, {}, run.light] }],
      next: () => (lifted ? { id: right, at: at(right), drop: null } : { id: 'cake', at: CAKE, drop: at(right) }),
      // A touch on the cake, and then on its picture, lays the cake there.
      pick(id) {
        if (id === 'cake') { lifted = true; return false; }
        if (!lifted) return false;
        lifted = false;
        lay(id);
        return true;
      },
      pull(id, from, to) {
        if (id !== 'cake') return false;
        const [side, d] = run.sides.map((k) => [k, Math.hypot(at(k)[0] - to[0], at(k)[1] - to[1])]).sort((a, b) => a[1] - b[1])[0];
        if (d > 3.4) return false;
        lay(side);
        return true;
      },
      press(id) {
        if (id === 'cake') { say(LINES.shapes.ask, {}, run.light); return; }
        lifted = false;
        lay(id);
      },
    });
  }
  function inside() {
    table.sound('win');
    lines(LINES.inside, run.light, () => {
      cheer(run.light);
      table.walk(run.light, SKY.at, SKY.at, RISE / 2, { sit: false, rise: [SKY.feet, SKY.high], up: SKY.feet, to: AT.look });
      run.to = 0;
      later(RISE / 2, morning); // the paper covers the dream now
    });
  }

  // ---------------------------------------------------------------- The morning
  function morning() {
    run.asleep = false;
    for (const k of ['troi', 'dat', 'laid0', 'laid1']) table.drop(k);
    put('mat', tetKey('chieu-lon', ...BED.size), ...BED.at, { turn: Math.PI / 4 });
    getUp(table);
    const e = ent(run.light);
    if (e) e.hidden = true;
    table.rise(run.light);
    cheer(LIEU);
    lines(LINES.morning, LIEU, () => {
      ctx.say(LINES.narrator);
      after(0.5, () => { const { done } = run; end(); done?.(); });
    });
  }
  // Where the work has its things now, for the eye of the tests: the four dishes, and the cakes that lie on a picture.
  function lies() {
    const step = table.step()?.key;
    if (step === 'riddle') return run.foods.map((k, i) => ({ id: k, u: PLATES[i][0], v: PLATES[i][1] }));
    if (step !== 'shapes') return [];
    return [...run.laid.map(([id, side]) => ({ id, u: SIDES[run.sides.indexOf(side)][0], v: SIDES[run.sides.indexOf(side)][1] })), { id: 'cake', u: CAKE[0], v: CAKE[1] }];
  }
  function end() {
    table.close();
    ctx.clock(null);
    run = null;
  }

  return matWork(table, {
    // o: { done } what comes after the morning
    open({ done = null } = {}) {
      if (table.on()) return table.again();
      const rng = ctx.rng(`${DREAM}:${ctx.day()}`);
      const flip = rng.int(0, 1);
      run = { done, laid: [], light: null, print: 0, to: 0, t: 0, beat: 0, asleep: false, foods: foodsOf(rng), sides: flip ? ['troi', 'dat'] : ['dat', 'troi'], cakes: rng.int(0, 1) ? ['round', 'square'] : ['square', 'round'] };
      evening();
      return true;
    },
    tick(dt) {
      table.tick(dt);
      if (!run) return;
      run.print += Math.max(-dt / RISE, Math.min(dt / RISE, run.to - run.print));
      run.t += dt;
      const beat = Math.floor(run.t / SHINE) % 2;
      if (beat !== run.beat) { run.beat = beat; for (const k of ['gold', 'rice']) if (table.has(k)) table.change(k, dish(k, beat)); }
    },
    // The dream is the picture now (src/ui/village.js): how far, who is in it, and where the sun and the cloud are.
    dream: () => (run?.print ? { k: run.print, cast: (id) => id in PAIR || String(id).startsWith(`${DREAM}:`), sun: table.at(...SKY.at, SKY.sun), feet: ent(run.light)?.hidden ? null : ent(run.light)?.position ?? null } : null),
    sounds: () => (run?.to || run?.print ? { tune: 'pot' } : null),
    end(why) { if (why === 'away') table.stand(); else if (run) end(); },
    state: () => (run ? { lies: lies(), key: table.step()?.key ?? null, sits: table.sits(), chosen: table.chosen(), helped: Boolean(table.step()?.helped), print: run.print } : null),
  });
}
