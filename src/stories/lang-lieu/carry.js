// The way up the hill (#225): the child has one end of the pole, and Lang Liêu has the other one. He walks behind the
// child, where the child went, and the basket with the cakes hangs between the two. A press of the big button is one
// "Dô ta!" of the two, in step with the walk, and nothing depends on it (#236). No DOM.
import { addEntity, getEntity, removeEntity } from '../../core/world/state.js';
import { COURT, LIEU } from './host.js';

const WALKER = 'lang:walker';
const POLE = 'lang:pole';
const LONG = 7; // half blocks between the two
const STEP = 0.8; // half blocks between two points of the trail
const SHOULDER = 2.9; // half blocks over the ground
const THERE = 13; // half blocks from the mat in the yard of the king
const CALL = 'lang.carry.call';
const PACE = 2.6; // half blocks of two steps: the call comes with a foot on the ground
const CALLS = 3; // so many calls wait for their step, and not more
const QUIET = 2.4; // seconds of a line of Lang Liêu with no call over it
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

// there(): the two are in the yard of the king.
export function createCarry(ctx, there) {
  let trail = [];
  let told = 0;
  let from = 0;
  let calls = 0; // presses that wait for the next step
  let paces = 0; // half blocks since the last step
  let quiet = 0;
  const on = () => ctx.flag('lang.carry') && !ctx.flag('lang.hill') && ctx.map()?.id === ctx.data.world.regionOf(COURT.frame);
  const goal = () => { const p = ctx.at(COURT.frame, ...COURT.at); return { x: p.x * 2, z: p.y * 2 }; };
  const away = (p) => { const g = goal(); return Math.hypot(p.x - g.x, p.z - g.z); };
  const ground = (p) => ctx.env().groundY(p.x / 2, p.z / 2);
  function clear() {
    trail = [];
    for (const id of [WALKER, POLE]) if (getEntity(ctx.world(), id)) removeEntity(ctx.world(), id);
  }
  const house = () => { const e = getEntity(ctx.world(), LIEU); return e && !e.hidden ? e : null; };
  function start() {
    told = 0;
    from = 0;
    // He takes the pole where he stands, and he does not jump to another place.
    const [p, h] = [house()?.position, ctx.hero()?.position];
    trail = p && h ? [{ x: p.x, z: p.z }, { x: h.x, z: h.z }] : [];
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
    if (!on() || !h || !getEntity(ctx.world(), POLE)) return;
    add({ act: 'call', icon: 'talk', target: CALL, at: { ...h }, rank: 9, run: () => { calls = Math.min(CALLS, calls + 1); } }, 1);
  }
  function tick(dt) {
    if (!on()) { if (trail.length) clear(); return; }
    const h = ctx.hero()?.position;
    // He is at his house until the talk is over: never two of him (#234).
    if (!h || house()) return;
    if (ctx.hero().riding) ctx.command({ type: 'ride', id: 'hero' });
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
    from ||= away(h);
    const k = 1 - away(h) / from;
    callOn(dt, moved);
    const line = LINES[told];
    if (line && k >= line[0]) { told += 1; quiet = QUIET; ctx.callout(WALKER, line[1]); if (told === LINES.length) ctx.emit({ type: 'sound', sound: 'drum' }); }
    if (away(h) > THERE) return;
    clear();
    there();
  }
  return { start, tick, on, act };
}
