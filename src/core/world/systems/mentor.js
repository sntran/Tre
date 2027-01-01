// The moves of the mentors in the world (src/core/mentor.js; docs/MENTOR.md). The session puts a
// script for a move: steps at times (seconds from the start of the script). The person points, says
// a short line, puts marks on the ground, lays the things of a demonstration on another instance,
// or puts some parts into the place for the child (a shared task). This system plays the scripts,
// turns a pointing person to what it points at, and takes the marks away after their time.
//   point { id, x, z, time }: the person turns and points (the gesture of the person).
//   say { id, key, params }: a line in a bubble over the person (the event call).
//   mark { x, z, ttl }: a mark on the ground (a red ring and a flag).
//   spawn { look, x, z, facing, dy, stay }: a thing of a demonstration (it goes at the end of the script,
//     or with stay at the next press of the child;
//     dy: half blocks over the ground, as a trap on the water; y: the height itself, as the glow of a
//     unit of a plank on the bridge).
//   look { k, look }: the k-th thing of the demonstration takes another look (a bundle that becomes
//     a row of seedlings, the feed in a trough, a trap full of fish).
//   hop { k }, gesture { k, act, t }: the k-th thing of the demonstration hops, or pecks.
//   shows { id, icon }: the button picture of an act over the person (the event shows).
//   sound { id, sound }: a sound of the demonstration (the event example; at the end of the
//     script of an example, the event example with done).
//   put { zone, item, person }: the person puts a thing of the pile into the place.
//   back { item }: the thing that the person put goes back from the place to its own heap (the
//     end of a first step).
//   sit { ids, time, act, face }: the person and the hero sit (a break, #94; act eat: the hero eats;
//     face: the point that they turn to; apart: a person this close to that entity moves a little away).
//   gone { k }: the k-th thing of the demonstration goes (the rice ball that the hero ate).
//   cue { zone }: Nghé shows the gap of the bridge (the hint of the place system).
//   view { key, points, close }: the view shows these points (the event workView, #113); close: the
//     frame may come this close (a part of the near view, #144).
//   nudge { x, z, time, from }: Nghé goes next to a place (from: its offset, else 2.5 to the -x
//     side) and stretches its neck toward it.
//   end: the things of the demonstration go, and the script ends.
//   seq { ids }: things that glow for a moment (the event glowSeq).
// A script with quiet waits while the child presses (QUIET).
export const WRITES = ['script', 'gesture', 'position', 'mentorMark', 'follow', 'item', 'zone', 'hidden', 'hands', 'carry', 'look', 'hop', 'events'];

import { query, getEntity, addEntity, removeEntity } from '../state.js';
import { faceOf } from '../move.js';
import { handPut, backHome } from './work.js';
import { cueHint } from './place.js';

let made = 0;
const SIT_APART = 2.6; // half blocks between the hero and a person who sits next to the hero

export function mentor(world, dt, rng, env) {
  // A pointing person turns to what it points at, until the end of the gesture (a gesture with no
  // point, as a duck that pecks or a drummer who laughs, keeps the facing).
  for (const e of query(world, 'gesture', 'position')) {
    const g = e.gesture;
    g.t -= dt;
    if (g.t <= 0) {
      // A gesture can have a next gesture (#85: a point at one end of the gap, then at the other).
      if (g.then) e.gesture = g.then;
      else delete e.gesture;
      continue;
    }
    if (g.x !== undefined) e.position.facing = faceOf(g.x - e.position.x, g.z - e.position.z);
  }
  // The marks go after their time.
  for (const m of query(world, 'mentorMark')) {
    m.mentorMark.ttl -= dt;
    if (m.mentorMark.ttl <= 0) removeEntity(world, m.id);
  }
  if (world.paused) return;
  for (const s of query(world, 'script')) play(world, s, dt, env);
}

// Seconds after a press: a quiet script (the help of the healer, #144) waits this long after the last
// press of the child, so that no help line comes between two puts.
export const QUIET = 2.5;

function play(world, ent, dt, env) {
  const sc = ent.script;
  if (sc.quiet && world.pressAt !== undefined && (world.tick - world.pressAt) * dt < QUIET) return;
  // The task ends its lines (#176: after the win of the staffs, the count of the sample and "Em giữ
  // nút lớn…" still came): a script that started in the task stops at the end of the task. A script
  // that starts after the end (a count at the give) plays.
  const key = String(sc.key ?? '');
  if (key.startsWith('trial-')) {
    sc.inTask ??= !taskDone(world, key);
    if (sc.inTask && taskDone(world, key)) {
      endScript(world, ent, { early: true });
      return;
    }
  }
  sc.t += dt;
  while (sc.i < sc.steps.length && sc.steps[sc.i].at <= sc.t) {
    const st = sc.steps[sc.i];
    sc.i += 1;
    if (st.point) {
      const who = getEntity(world, st.point.id);
      if (who?.position) who.gesture = { act: 'point', x: st.point.x, z: st.point.z, t: st.point.time ?? 1.2 };
    }
    // A line of the next step (ready) never comes after the end of its task (#96: after the give
    // of the basket, "Cháu đưa giỏ cho bà nhé." came, and the big button glowed).
    if (st.say?.ready && taskDone(world, st.say.ready)) continue;
    // The child went away from the open work: nobody talks to him or her about the mat (#206: "Chiếu còn chỗ
    // trống." came while the child was with a chicken at the other end of the village).
    const away = sc.inTask && env.here && !env.here(key);
    if (st.say && !away) world.events.push({ type: 'call', id: st.say.id, key: st.say.key, params: st.say.params ?? {}, ...(st.say.happened ? { happened: true } : {}), ...(st.say.ready ? { ready: st.say.ready } : {}), ...(st.say.asked ? { asked: true } : {}), ...(st.say.hand ? { hand: true } : {}) });
    // The star of a person pulses (the view shows it, also at the edge of the screen).
    if (st.star) world.events.push({ type: 'starPulse', id: st.star });
    if (st.mark) {
      const y = env.groundY(st.mark.x / 2, st.mark.z / 2);
      const id = `mark:mentor:${made++}`;
      addEntity(world, { id, mentorMark: { ttl: st.mark.ttl ?? 3 }, position: { x: st.mark.x, y, z: st.mark.z, facing: 0 }, look: 'mentor-mark' });
      (sc.marks ??= []).push(id);
    }
    if (st.spawn) {
      const id = `demo:${sc.key}:${made++}`;
      const y = env.groundY(st.spawn.x / 2, st.spawn.z / 2);
      // A thing that stays (stay: the glow of the piece that a line names, #145) does not go at the
      // end of the script: it goes at the next press of the child (the session).
      addEntity(world, { id, ...(st.spawn.stay ? { untilPress: true } : { demo: { key: sc.key } }), position: { x: st.spawn.x, y: st.spawn.y ?? y + (st.spawn.dy ?? 0), z: st.spawn.z, facing: st.spawn.facing ?? 0 }, look: st.spawn.look });
      sc.spawned.push(st.spawn.stay ? null : id);
    }
    const spawned = (k) => getEntity(world, sc.spawned[k]);
    if (st.look && spawned(st.look.k)) spawned(st.look.k).look = st.look.look;
    if (st.gone && spawned(st.gone.k)) spawned(st.gone.k).hidden = true;
    if (st.sit) {
      for (const id of st.sit.ids) {
        const who = getEntity(world, id);
        if (!who?.position) continue;
        // A person in the body of the hero sits a little apart (the play of #94: the person sat in
        // the same place, and the hero showed only as its outline).
        const other = st.sit.apart ? getEntity(world, st.sit.apart)?.position : null;
        if (other) {
          const dx = who.position.x - other.x;
          const dz = who.position.z - other.z;
          const d = Math.hypot(dx, dz);
          if (d < SIT_APART) {
            const [ux, uz] = d > 0.1 ? [dx / d, dz / d] : [1, 0];
            Object.assign(who.position, { x: other.x + ux * SIT_APART, z: other.z + uz * SIT_APART });
          }
        }
        if (st.sit.face) who.position.facing = faceOf(st.sit.face.x - who.position.x, st.sit.face.z - who.position.z);
        who.gesture = { act: st.sit.act ?? 'sit', t: st.sit.time };
      }
    }
    if (st.hop && spawned(st.hop.k)) spawned(st.hop.k).hop = { t: 0 };
    if (st.gesture && spawned(st.gesture.k)) spawned(st.gesture.k).gesture = { act: st.gesture.act, t: st.gesture.t ?? 1 };
    if (st.shows) world.events.push({ type: 'shows', id: st.shows.id, icon: st.shows.icon });
    if (st.sound) world.events.push({ type: 'example', id: st.sound.id, sound: st.sound.sound });
    if (st.put) {
      const person = getEntity(world, st.put.person) ?? { id: st.put.person, position: null };
      const thing = getEntity(world, st.put.item);
      const zone = getEntity(world, st.put.zone);
      // A thing that the child already put on a place stays where it is: the step never takes it
      // and never takes it back later (#61: one press put the bunch of the example in the basket).
      const lies = thing?.item?.zone ? getEntity(world, `zone:${thing.item.zone}`)?.zone : null;
      const free = !lies || lies.rule === 'heap' || lies.rule === 'pile';
      if (thing && zone && free && !thing.item?.held && handPut(world, person, thing, zone, env)) (sc.put ??= []).push(thing.id);
    }
    // Only a thing that the person put goes back (the child can take the same thing first).
    if (st.back && sc.put?.includes(st.back.item)) {
      backHome(world, getEntity(world, st.back.item));
      sc.put = sc.put.filter((id) => id !== st.back.item);
    }
    if (st.cue) cueHint(world, getEntity(world, st.cue.zone), env);
    // Things that glow until the child takes one of them (the shorter planks of the bridge, #85).
    if (st.glow) world.events.push({ type: 'glowThings', ids: st.glow.ids });
    // Things that glow for a moment, with the line that names them (#144).
    if (st.seq) world.events.push({ type: 'glowSeq', ids: st.seq.ids });
    if (st.view) world.events.push({ type: 'workView', key: st.view.key, points: st.view.points, sight: st.view.points, ...(st.view.close ? { close: st.view.close } : {}) });
    if (st.nudge) {
      const friend = query(world, 'follow')[0];
      // from: where Nghé stands, from the point (the rice ball of a break: from the side, so that
      // Nghé never stands in front of the hero, #94).
      const off = st.nudge.from ?? { x: -2.5, z: 0 };
      if (friend && (!friend.follow.goal || friend.follow.goal.clear)) friend.follow.goal = { x: st.nudge.x + off.x, z: st.nudge.z + off.z, face: faceOf(-off.x, -off.z), act: 'stretch', nudge: true };
    }
    if (st.unnudge) for (const f of query(world, 'follow')) if (f.follow.goal?.nudge) delete f.follow.goal;
    if (st.end) {
      end(world, ent);
      return;
    }
  }
}

// Is the task of a key done (its trial zone, zone:trial-<task>)?
function taskDone(world, key) {
  const k = String(key);
  return Boolean(getEntity(world, `zone:${k.startsWith('trial-') ? k : `trial-${k}`}`)?.zone?.done);
}

// The end of a script: the things of its demonstration go. early: the script stops before its
// end (the greeting of a place when the child starts a station, #38): its marks go too.
export function endScript(world, ent, { early = false } = {}) {
  if (!ent?.script) return;
  if (early) for (const id of ent.script.marks ?? []) removeEntity(world, id);
  end(world, ent);
}

function end(world, ent) {
  for (const id of ent.script.spawned) removeEntity(world, id);
  // A script that ends before a step back (a new move of the task, a wave): the things that a step
  // put and that a later step takes back go back to their heap now, so that no thing of the
  // example stays on the place (#61). The things that smaller and share put stay.
  const sc = ent.script;
  const later = new Set(sc.steps.slice(sc.i).filter((s) => s.back).map((s) => s.back.item));
  for (const id of sc.put ?? []) {
    const thing = getEntity(world, id);
    if (later.has(id) && thing) backHome(world, thing);
  }
  // The example of a station ends (src/core/examples.js): the round of the child comes next.
  if (ent.script.move === 'example') world.events.push({ type: 'example', key: ent.script.key, done: true });
  for (const f of query(world, 'follow')) if (f.follow.goal?.nudge) delete f.follow.goal;
  removeEntity(world, ent.id);
}
