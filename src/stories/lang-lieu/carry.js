// The way up the hill (#225): the child has one end of the pole, and Lang Liêu has the other one. He walks behind the
// child, where the child went, and the basket with the cakes hangs between the two. A press of the big button is one
// "Dô ta!" of the two, in step with the walk, and nothing depends on it (#236).
// The way is short, and one sees it (#237: "Are we lost?"): it begins on the path at the foot of the hill, the star stands
// at the next turn of the path, and one touch on it goes to the top. There the pole goes down beside Lang Liêu. No DOM.
import { addEntity, getEntity, removeEntity } from '../../core/world/state.js';
import { COURT, LIEU, BESIDE, yardAt } from './host.js';

const WALKER = 'lang:walker';
const POLE = 'lang:pole';
const LONG = 7; // half blocks between the two
const STEP = 0.8; // half blocks between two points of the trail
const SHOULDER = 2.9; // half blocks over the ground
const THERE = 13; // half blocks from the mat in the yard of the king
const CALL = 'lang.carry.call';
const PACE = 2.6; // half blocks of two steps: the call comes with a foot on the ground
const CALLS = 3; // so many calls wait for their step, and not more
const QUIET = 1.4; // seconds of a line of Lang Liêu with no call over it; the voice can take longer (ctx.voice)
// The path of the hill, from its foot to the yard: its start, each turn, and its end (cells of the frame, the road of the map).
export const PATH = Object.freeze([[34, 65], [28.5, 59.5], [28.5, 54], [38, 50.5], [37.5, 48.5], [20, 45.5], [20.5, 43], [35.5, 39.5], [32, 36]]);
const TURN_NEAR = 3.5; // cells: nearer than this, the star goes to the next turn
const OFF = 30; // cells from the path: a child so far away comes to the foot of the hill
const DOWN = 8; // half blocks a second: Lang Liêu goes to his place, and the pole goes down
const LINES = Object.freeze([[0.05, 'lang.carry.0'], [0.32, 'lang.carry.1'], [0.56, 'lang.carry.king'], [0.82, 'lang.carry.2']]);

// The point that is so far back on the trail (points from the oldest to the newest), and the way that it looks.
export function behind(trail, long) {
  let left = long;
  for (let i = trail.length - 1; i > 0; i--) {
    const [a, b] = [trail[i], trail[i - 1]];
    const d = Math.hypot(a.x - b.x, a.z - b.z);
    if (d >= left) { const k = left / d; return { x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k }; }
    left -= d;
  }
  return { ...trail[0] };
}

// The nearest place on a way of points: { s (the length to there), d (from the point to it) }.
export function along(points, p) {
  let best = { s: 0, d: Infinity };
  let s = 0;
  for (let i = 1; i < points.length; i++) {
    const [a, b] = [points[i - 1], points[i]];
    const long = Math.hypot(b.x - a.x, b.y - a.y);
    const k = Math.max(0, Math.min(1, ((p.x - a.x) * (b.x - a.x) + (p.y - a.y) * (b.y - a.y)) / (long * long)));
    const d = Math.hypot(a.x + (b.x - a.x) * k - p.x, a.y + (b.y - a.y) * k - p.y);
    if (d < best.d) best = { s: s + long * k, d };
    s += long;
  }
  return best;
}
const lengthOf = (points) => points.slice(1).reduce((n, b, i) => n + Math.hypot(b.x - points[i].x, b.y - points[i].y), 0);

// there(): the two are in the yard of the king.
export function createCarry(ctx, there) {
  let trail = [];
  let told = 0;
  let down = null; // the two are there: { at, pole } where he and the pole go now
  let calls = 0; // presses that wait for the next step
  let paces = 0; // half blocks since the last step
  let quiet = 0;
  const on = () => ctx.flag('lang.carry') && !ctx.flag('lang.hill') && ctx.map()?.id === ctx.data.world.regionOf(COURT.frame);
  const goal = () => { const p = ctx.at(COURT.frame, ...COURT.at); return { x: p.x * 2, z: p.y * 2 }; };
  const away = (p) => { const g = goal(); return Math.hypot(p.x - g.x, p.z - g.z); };
  const way = () => PATH.map(([x, y]) => ctx.at(COURT.frame, x, y));
  const cell = () => { const h = ctx.hero()?.position; return h ? { x: h.x / 2, y: h.z / 2 } : null; };
  const ground = (p) => ctx.env().groundY(p.x / 2, p.z / 2);
  function clear() {
    trail = [];
    down = null;
    for (const id of [WALKER, POLE]) if (getEntity(ctx.world(), id)) removeEntity(ctx.world(), id);
  }
  const house = () => { const e = getEntity(ctx.world(), LIEU); return e && !e.hidden ? e : null; };
  // The two stand at the foot of the hill, on the path, and he is behind the child.
  function start() {
    told = 0;
    const [a, b] = way();
    ctx.stand(a.x, a.y, Math.atan2(b.x - a.x, b.y - a.y));
    const long = Math.hypot(b.x - a.x, b.y - a.y);
    trail = [{ x: (a.x - ((b.x - a.x) / long) * LONG) * 2, z: (a.y - ((b.y - a.y) / long) * LONG) * 2 }, { x: a.x * 2, z: a.y * 2 }];
  }
  // The star of the way (src/core/stars.js): the next turn of the path, and the cells to the top.
  function ahead() {
    const p = cell();
    if (!on() || down || !p) return null;
    const points = way();
    const { s: at } = along(points, p);
    let s = 0;
    for (let i = 1; i < points.length; i++) {
      s += Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y);
      if (s > at + TURN_NEAR) return { ...points[i], rest: points.slice(i) };
    }
    return null;
  }
  // The call of the two, over the pole. Both make a small hop with it.
  function call() {
    calls -= 1;
    ctx.callout(POLE, CALL);
    ctx.emit({ type: 'sound', sound: 'tap' });
    for (const id of ['hero', WALKER]) { const e = getEntity(ctx.world(), id); if (e) e.cheer = { t: 0, hops: 1, wave: false, hop: 0.15 }; }
  }
  function callOn(dt, went) {
    quiet = Math.max(0, quiet - dt);
    paces += went;
    const foot = paces >= PACE || went < 0.01;
    if (paces >= PACE) paces = 0;
    if (calls && foot && !quiet && !ctx.voice()) call();
  }
  // The target is no thing, so that no soft light lies on the cakes.
  function act(add) {
    const h = ctx.hero()?.position;
    if (!on() || down || !h || !getEntity(ctx.world(), POLE)) return;
    add({ act: 'call', icon: 'talk', target: CALL, at: { ...h }, rank: 9, run: () => { calls = Math.min(CALLS, calls + 1); } }, 1);
  }
  function tick(dt) {
    if (!on()) { if (trail.length) clear(); return; }
    const h = ctx.hero()?.position;
    // He is at his house until the talk is over: never two of him (#234).
    if (!h || house()) return;
    if (ctx.hero().riding) ctx.command({ type: 'ride', id: 'hero' });
    if (down) return putDown(dt);
    // A save from the long way before #237, or a child who ran away over the fields.
    if (!trail.length && along(way(), cell()).d > OFF) start();
    if (!trail.length) trail = [{ x: h.x - Math.sin(h.facing ?? 0) * LONG, z: h.z - Math.cos(h.facing ?? 0) * LONG }, { x: h.x, z: h.z }];
    const last = trail.at(-1);
    const jump = Math.hypot(h.x - last.x, h.z - last.z);
    if (jump > 20) { trail = []; return; }
    if (jump > STEP) trail.push({ x: h.x, z: h.z });
    if (trail.length > 40) trail.shift();
    const p = behind([...trail, { x: h.x, z: h.z }], LONG);
    const w = getEntity(ctx.world(), WALKER) ?? addEntity(ctx.world(), { id: WALKER, keep: false, look: 'lang-lieu', position: { ...p, y: ground(p), facing: 0 }, motion: { speed: 0, vx: 0, vz: 0 } });
    const moved = Math.hypot(p.x - w.position.x, p.z - w.position.z);
    const y = ground(p);
    Object.assign(w.position, p, { y: w.position.y + (y - w.position.y) * Math.min(1, dt * 10), facing: Math.atan2(h.x - p.x, h.z - p.z) });
    if (w.motion) Object.assign(w.motion, { speed: moved / dt, vx: 0, vz: 0 });
    const pole = getEntity(ctx.world(), POLE) ?? addEntity(ctx.world(), { id: POLE, keep: false, look: 'tet:don', position: { ...p, y, facing: 0 } });
    Object.assign(pole.position, { x: (h.x + p.x) / 2, z: (h.z + p.z) / 2, y: Math.max(ground({ x: (h.x + p.x) / 2, z: (h.z + p.z) / 2 }) + 2.2, (h.y + w.position.y) / 2 + SHOULDER), facing: Math.atan2(h.x - p.x, h.z - p.z) + Math.PI / 2 });
    const k = along(way(), cell()).s / lengthOf(way());
    callOn(dt, moved);
    // A child who cuts the last turn hears the last words in the yard.
    if (away(h) <= THERE && told < LINES.length) told = LINES.length - 1;
    const line = LINES[told];
    if (line && (k >= line[0] || away(h) <= THERE)) { told += 1; quiet = QUIET; ctx.callout(WALKER, line[1]); if (told === LINES.length) ctx.emit({ type: 'sound', sound: 'drum' }); }
    if (away(h) > THERE) return;
    const yard = (u, v) => { const q = ctx.at(COURT.frame, yardAt(u, v).x, yardAt(u, v).y); return { x: q.x * 2, z: q.y * 2 }; };
    down = { at: yard(...BESIDE.host), pole: yard(...BESIDE.pole) };
  }
  // He goes to his place beside the mat and lays the pole down there: nothing of it is gone at once.
  function putDown(dt) {
    const go = (e, to, y) => {
      const left = Math.hypot(to.x - e.position.x, to.z - e.position.z);
      const k = Math.min(1, (DOWN * dt) / Math.max(left, 0.01));
      if (e.motion) e.motion.speed = k < 1 ? DOWN : 0;
      if (k < 1 && e.motion) e.position.facing = Math.atan2(to.x - e.position.x, to.z - e.position.z);
      Object.assign(e.position, { x: e.position.x + (to.x - e.position.x) * k, z: e.position.z + (to.z - e.position.z) * k, y: e.position.y + (y - e.position.y) * Math.min(1, k * 1.4) });
      return k >= 1;
    };
    const [w, pole] = [WALKER, POLE].map((id) => getEntity(ctx.world(), id));
    const done = [go(w, down.at, ground(down.at)), go(pole, down.pole, ground(down.pole) + BESIDE.up)];
    if (!done.every(Boolean)) return;
    ctx.emit({ type: 'sound', sound: 'plank-down' });
    clear();
    there();
  }
  return { start, tick, on, act, ahead };
}
