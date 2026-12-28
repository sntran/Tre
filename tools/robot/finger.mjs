// The finger of the headless child (#209): a tap of a play goes through the camera of the game, as on the
// phone, so that it chooses what the finger touches and not what the child means. With exact taps, a child
// who tapped the boat never touched the chicken in it, and the loop of the ferry showed only in a browser.
import { tapTarget, sessionCamera, sessionScreen } from '../../src/world/hit.js';
import { partsOf, middleOfBody } from '../../src/world/body.js';
import { getEntity } from '../../src/core/world/state.js';

const SIZE = { width: 390, height: 844 };
const EDGE = 24; // pixels: nearer to the edge of the screen, the child walks nearer first
// The places of the next tries of the child around the first point (tools/era/hands.js).
const AROUND = [[0, 0], [0, -8], [8, 0], [-8, 0], [0, 8], [0, -18], [14, -10], [-14, -10], [18, 0], [-18, 0], [0, 16], [0, -28], [0, -40], [24, 12], [-24, 12]];

const idOf = (t) => t?.person ?? t?.thing ?? t?.pet ?? t?.animal ?? null;

// The middle of the thing or the place of the tap, in blocks.
function middleOf(session, target, point) {
  const e = idOf(target) ? getEntity(session.state, idOf(target)) : null;
  if (e?.position) {
    const at = { x: e.position.x / 2, y: (e.position.y ?? 0) / 2, z: e.position.z / 2 };
    if (target.along !== undefined && point) return { x: point.x, y: at.y + 0.3, z: point.y };
    return e.look ? middleOfBody(at, e.position.facing ?? 0, partsOf(e.look, session.lookOf(e.look))) : at;
  }
  const g = target.ground ?? (target.plotStake ? { x: getEntity(session.state, target.plotStake.id).position.x / 2, y: getEntity(session.state, target.plotStake.id).position.z / 2 } : null);
  return g && !g.goal ? { x: g.x, y: session.env.groundY(g.x, g.y) / 2, z: g.y } : null;
}

// The target that the finger takes for this target, or the same target when the place is off the screen.
export function fingerOn(session, target, point = null) {
  const m = middleOf(session, target, point);
  if (!m) return target;
  // The view as the child turned it (#209: the taps went through the first view after each turn).
  const cam = sessionCamera(session, { az: session.viewAz(), ...SIZE });
  const p = cam.project(m.x, m.y, m.z);
  if (p.x < EDGE || p.y < EDGE || p.x > SIZE.width - EDGE || p.y > SIZE.height - EDGE) return target;
  const world = sessionScreen(session, cam);
  const id = idOf(target);
  // A stake of a plot of the planter is thin: the finger takes the plot under it.
  const stake = target.plotStake ? getEntity(session.state, target.plotStake.id)?.position : null;
  const cell = stake ? { x: stake.x / 2, y: stake.z / 2 } : target.ground;
  const hits = AROUND.map(([dx, dy]) => tapTarget({ x: p.x + dx, y: p.y + dy }, world)).filter(Boolean);
  const good = hits.find((t) => (id ? idOf(t) === id : t.ground && cell && Math.hypot(t.ground.x - cell.x, t.ground.y - cell.y) < 1.2));
  return good ?? hits[0] ?? target;
}
