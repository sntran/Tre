// Does the camera of a raid look at the raid? (#203) The focus and the points of the frame of
// src/ui/raid.js must be near the hero and the wall. Return what is far away, or null.
import { getEntity } from '../src/core/world/state.js';
import { createRaidView } from '../src/ui/raid.js';

const NEAR = 40; // blocks
export function raidViewFar(session) {
  const raid = getEntity(session.state, 'raid')?.raid;
  if (!raid || raid.result || raid.away) return null;
  const h = getEntity(session.state, 'hero').position;
  const hero = { x: h.x / 2, y: h.y / 2, z: h.z / 2 };
  const view = createRaidView({ view: {}, figures: {}, session, layer: { getContext: () => ({}) }, send: () => {} });
  const far = (p) => !(Math.hypot(p.x - hero.x, p.z - hero.z) < NEAR);
  if (far(view.focus(hero))) return `the focus of the raid is far from the hero (hold: ${raid.hold?.tool ?? 'none'})`;
  return view.points().some(far) ? 'a point of the frame of the raid is far from the hero' : null;
}
