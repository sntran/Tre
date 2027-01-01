// What the voice names is on the screen (#202): Sóng, the young thuồng luồng that stays with the child;
// the lump of iron ore on its rock; and the iron horse that waits at the forge. Pure: no DOM.
//
// deps: profile, world(), env(), emit, hero(), view() (the angle of the view), command(cmd), goTo(point),
// calm() (no raid, no work, and no riddle here), screen() (the open screen, or null), inSight(point) (on the
// screen, and not behind a house), inReach(point) (the whole body is clear of the edges and the buttons).

import { addEntity, removeEntity, getEntity } from './world/state.js';
import { STEP } from './world/step.js';

export const SONG = 'friend:song';
const SONG_NEAR = 26; // half blocks: the hero is near the river
const SONG_HOME = 220; // half blocks from the yard of Gióng: the river of Phù Đổng, the home of Sóng
const SONG_FAR = 44; // half blocks: Sóng swims away
const SONG_SPOTS = [6, 7.5, 9, 11, 13]; // half blocks from the hero
const SONG_SPEED = 3.2; // half blocks a second: a slow swim
const SONG_REST = 3; // seconds at a place of the bank before the next place
const SONG_HOP = 1.6; // seconds between two jumps of Sóng while it talks
const ROOM = 1.6; // half blocks of water around the middle of Sóng
const BOAT = [7, 2.6]; // half blocks from the middle of a boat to its end, and to its side
const POST = 0.8; // half blocks: a post, a stone, or another thing in the water
const SIT_TIME = 6; // seconds of the child on the iron horse
const SIT_SEAT = 2; // blocks: the back of the iron horse (the seat of Gióng, data/npcs.json)
const SIT_NEAR = 7; // half blocks
const STAND = 4.6; // half blocks from the middle of the horse to the place of the hero beside it
const NOD = 1.4; // seconds of the nod of the horse

export function createShown(deps) {
  const { profile, emit } = deps;
  const world = () => deps.world();
  const hero = () => deps.hero();
  const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

  // Sóng ------------------------------------------------------------------------

  // A boat or a thing that stands in the water there: Sóng swims around it (#233: it waited inside the boat).
  function blocked(q) {
    for (const e of world().entities) {
      if (!e.position || e.id === SONG || e.steer || e.motion || e.hidden) continue;
      const [dx, dz] = [q.x - e.position.x, q.z - e.position.z];
      if (Math.abs(dx) > BOAT[0] + ROOM || Math.abs(dz) > BOAT[0] + ROOM) continue;
      if (e.look === 'ferry' || /^boat/.test(e.look ?? '')) {
        const [s, c] = [Math.sin(e.position.facing ?? 0), Math.cos(e.position.facing ?? 0)];
        if (Math.abs(dx * s + dz * c) < BOAT[0] + ROOM && Math.abs(dx * c - dz * s) < BOAT[1] + ROOM) return true;
      } else if (Math.hypot(dx, dz) < POST + ROOM && deps.env().canEnter('water', e.position, e.position)) return true;
    }
    return false;
  }
  // Water around a point, so that the whole body of Sóng is in the river.
  function wet(q) {
    const env = deps.env();
    return !blocked(q) && [[0, 0], [ROOM, 0], [-ROOM, 0], [0, ROOM], [0, -ROOM]].every(([dx, dz]) => {
      const p = { x: q.x + dx, z: q.z + dz };
      return env.canEnter('water', p, p);
    });
  }
  // The places of the river near the hero that the child sees, the nearest first.
  function songSpots() {
    const h = hero().position;
    const out = [];
    for (const r of SONG_SPOTS) {
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2;
        const q = { x: h.x + Math.sin(a) * r, z: h.z + Math.cos(a) * r };
        if (!wet(q)) continue;
        q.y = deps.env().groundY(q.x / 2, q.z / 2);
        // Not behind the hero, and not in front of the hero (the hero covers it, or it covers the hero).
        const side = Math.abs((q.x - h.x) * Math.cos(deps.view()) - (q.z - h.z) * Math.sin(deps.view()));
        if (side < 3 || !deps.inSight(q)) continue;
        out.push({ ...q, r, reach: deps.inReach(q) });
      }
    }
    // First the places where a finger finds it (#236: at the edge and under the stick, two of three touches missed).
    return out.some((q) => q.reach) ? out.filter((q) => q.reach) : out;
  }
  const facing = (from, to) => Math.atan2(to.x - from.x, to.z - from.z);
  let talk = false; // Sóng is in a talk now
  let speaks = false; // Sóng says the line of the talk
  // A line of a talk shows. names: the ids that the line names; speaker: the person of the line.
  function line(speaker, names) {
    speaks = speaker === 'song';
    if (!speaks && !names.includes(SONG)) return;
    talk = true;
    const spots = songSpots();
    const h = hero().position;
    let e = getEntity(world(), SONG);
    if (!e || dist(e.position, h) > SONG_SPOTS.at(-1) || !deps.inSight(e.position) || (!deps.inReach(e.position) && spots[0]?.reach)) {
      const q = spots[0] ?? null;
      if (!q) return;
      if (e) removeEntity(world(), SONG);
      e = come(q);
      emit({ type: 'sound', sound: 'splash' });
    }
    e.position.facing = facing(e.position, h);
    e.song.to = null;
    e.hop = { t: 0 };
  }
  // The end of the talk of the river.
  function lineEnd() {
    talk = false;
    speaks = false;
  }
  function come(q) {
    return addEntity(world(), { id: SONG, kind: 'song', look: 'song', position: { x: q.x, y: q.y, z: q.z, facing: 0 }, motion: { vx: 0, vz: 0, speed: 0 }, song: { to: null, wait: SONG_REST, hop: 0 } });
  }
  const atVillage = (p) => {
    const yard = deps.env().places['giong-yard'];
    return Boolean(yard && dist(p, yard) <= SONG_HOME);
  };
  const straight = (a, b) => [0.25, 0.5, 0.75, 1].every((k) => wet({ x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k }));
  // Sóng swims along the bank beside the hero, stops, looks at the hero, and swims on.
  function stepSong() {
    const st = world();
    let e = getEntity(st, SONG);
    const s = e?.song;
    const stop = () => Object.assign(e.motion, { vx: 0, vz: 0, speed: 0 });
    if (talk) {
      if (!e) return;
      stop();
      s.hop += STEP;
      if (speaks && s.hop > SONG_HOP) {
        s.hop = 0;
        e.hop = { t: 0 };
      }
      return;
    }
    const h = hero()?.position;
    const home = profile.flags['river.calmed'] && h && atVillage(h) && deps.calm();
    if (!home || (e && dist(e.position, h) > SONG_FAR)) {
      if (e) removeEntity(st, SONG);
      return;
    }
    if (deps.screen()) {
      if (e) stop();
      return;
    }
    if (!e) {
      if (st.tick % 30 !== 7) return;
      const bank = deps.env().bankNear(h.x, h.z);
      if (dist(bank, h) > SONG_NEAR) return;
      const q = songSpots()[0];
      if (q) come(q);
      return;
    }
    if (s.to) {
      const d = dist(e.position, s.to);
      const step = SONG_SPEED * STEP;
      if (d <= step) {
        s.to = null;
        s.wait = SONG_REST;
        stop();
        e.position.facing = facing(e.position, h);
        return;
      }
      e.position.facing = facing(e.position, s.to);
      const vx = ((s.to.x - e.position.x) / d) * SONG_SPEED;
      const vz = ((s.to.z - e.position.z) / d) * SONG_SPEED;
      e.position.x += vx * STEP;
      e.position.z += vz * STEP;
      e.position.y = deps.env().groundY(e.position.x / 2, e.position.z / 2);
      Object.assign(e.motion, { vx, vz, speed: SONG_SPEED });
      return;
    }
    s.wait -= STEP;
    if (s.wait > 0) return;
    s.wait = SONG_REST;
    // The next place: the nearest one that is a little way along the bank.
    const next = songSpots().filter((q) => dist(q, e.position) > 3 && straight(e.position, q)).sort((a, b) => a.r - b.r || dist(a, e.position) - dist(b, e.position))[0];
    if (next) s.to = { x: next.x, z: next.z };
    // The hero went on along the river, and Sóng is out of the view: it comes up beside the hero.
    else if (!deps.inSight(e.position) || (!deps.inReach(e.position) && songSpots()[0]?.reach)) removeEntity(st, SONG);
  }
  // A tap on Sóng: a jump, a splash, and a happy sound.
  function tapSong() {
    const e = getEntity(world(), SONG);
    if (!e) return;
    e.position.facing = facing(e.position, hero().position);
    e.hop = { t: 0 };
    e.song.to = null;
    e.song.wait = SONG_REST;
    emit({ type: 'petted', id: SONG });
    emit({ type: 'sound', sound: 'splash' });
    emit({ type: 'sound', sound: 'happy' });
  }

  // The ore -----------------------------------------------------------------------

  const oreId = (id) => `find:${String(id).replace(/-early$/, '')}`;
  function stand(z, look) {
    const p = { x: (z.x + z.w / 2) * 2, z: (z.y + z.h / 2) * 2 };
    addEntity(world(), { id: oreId(z.id), look, position: { ...p, y: deps.env().groundY(p.x / 2, p.z / 2), facing: Math.PI / 4 } });
  }
  // Each ore of the map lies on its rock, until the child takes it; the rock stays. After the farewell of
  // Gióng, the golden bamboo stands at the road of Sóc Sơn, where the elder shows it.
  function stepOre(list) {
    if (world().tick % 15 !== 0) return;
    for (const z of list) {
      if (z.figure === 'gold' && profile.flags['giong.farewell'] && !getEntity(world(), oreId(z.id))) stand(z, 'bamboo-gold');
      if (z.figure !== 'ore' || /-early$/.test(z.id)) continue;
      const id = oreId(z.id);
      const look = profile.flags[z.action.set] ? 'ore-rock-bare' : 'ore-rock';
      const e = getEntity(world(), id);
      if (e) e.look = look;
      else stand(z, look);
    }
  }

  // The iron horse ------------------------------------------------------------------

  const steed = () => getEntity(world(), 'steed:giong');
  // The place of the hero beside the horse, on the side that the view shows.
  function besideSteed() {
    const s = steed().position;
    const az = deps.view();
    const env = deps.env();
    for (const turn of [0, 0.5, -0.5, 1, -1, 1.5, -1.5]) {
      const q = { x: s.x + Math.sin(az + turn) * STAND, z: s.z + Math.cos(az + turn) * STAND };
      if (!env.near(q.x / 2, q.z / 2).isBlocked(Math.floor(q.x / 2), Math.floor(q.z / 2))) return q;
    }
    return null;
  }
  // "Keng": the horse moves its head.
  function nod() {
    const s = steed();
    if (!s) return;
    s.nod = { t: 0 };
    emit({ type: 'sound', sound: 'keng' });
  }
  const mayOn = () => {
    const s = steed();
    const h = hero();
    return Boolean(s && !s.hidden && !h.riding && !h.sits && !h.hands?.holds && dist(s.position, h.position) <= SIT_NEAR);
  };
  // The child sits on the iron horse for a moment. The horse stands still: it waits for Gióng.
  function sit() {
    const h = hero();
    const s = steed();
    if (!s) return;
    deps.command({ type: 'stop', id: 'hero' });
    h.sits = { t: 0, seat: SIT_SEAT };
    Object.assign(h.position, { x: s.position.x, z: s.position.z, facing: s.position.facing });
    nod();
    emit({ type: 'open', screen: 'callout', id: 'hero', textKey: 'steed.sit', params: {} });
  }
  function getDown() {
    const h = hero();
    if (!h?.sits) return;
    delete h.sits;
    const q = steed() ? besideSteed() : null;
    if (q) Object.assign(h.position, { ...q, y: deps.env().groundY(q.x / 2, q.z / 2) });
  }
  function stepHorse() {
    const s = steed();
    if (s?.nod) {
      s.nod.t += STEP;
      if (s.nod.t > NOD) delete s.nod;
    }
    const h = hero();
    if (h?.sits && !h.sits.bench) {
      h.sits.t += STEP;
      const i = h.intent;
      const goes = h.route || (i && Math.hypot(i.dx ?? 0, i.dz ?? 0) > 0.1);
      if (!s || goes || h.sits.t > SIT_TIME) getDown();
      else Object.assign(h.position, { x: s.position.x, z: s.position.z, facing: s.position.facing });
      return;
    }
    // The hero never stands in the horse, and not behind it: the hero walks to the side that the view
    // shows (#202: the horse went pale over the hero, "a ghost horse").
    if (!s || !h || h.riding || h.route || h.jump || h.fall || deps.screen() || world().tick % 10 !== 0) return;
    if ((h.motion?.speed ?? 0) > 0.2) return;
    const dx = h.position.x - s.position.x;
    const dz = h.position.z - s.position.z;
    const az = deps.view();
    const depth = dx * Math.sin(az) + dz * Math.cos(az);
    const side = Math.abs(dx * Math.cos(az) - dz * Math.sin(az));
    const inside = Math.hypot(dx, dz) < 2.6;
    if (!inside && !(depth < 0 && depth > -7 && side < 3)) return;
    const q = besideSteed();
    if (q && dist(q, h.position) > 1) deps.goTo(q);
  }

  return {
    line, lineEnd, tapSong, sit, mayOn, nod, getDown, oreId,
    beside: () => (steed() ? besideSteed() : null),
    step(triggers) {
      stepSong();
      stepOre(triggers);
      stepHorse();
    },
  };
}
