// Raids: the defense of the village, in light real time on the map of the village. The pure rules
// (data/raids.json), with no DOM and no world state: a raid is plain data, and stepRaid moves it
// on. The raid system (systems/raid.js) keeps the figures of the raid in the world state.
//
//   Enemies walk on a straight path from their start to the gate, and never run. An enemy that is
//   hit enough times retreats (a creature becomes calm and swims away). An enemy at the gate takes
//   a bowl of rice from the store and leaves (nothing at the lowest level; Era 1 has no coins, #26). Nobody is hurt.
//   The slingshot: the child pulls back and lets go. The pull counts in steps of one half block
//   (the band has a tick at each step and a red band at every fifth, the same marks as the posts),
//   and the stone lands exactly at the count along the road, on a real arc at one angle. Short or
//   long shows on the road against the posts, so the next shot is a correction. Before the first
//   shot of a raid, the child taps the post nearest the enemy (a prediction).
//   Traps: a scout or a soldier that steps on a trap sits down for some seconds. The general
//   breaks a trap.
//   The gate bar: a scout lights a torch (the tell) and then throws it at the gate. A barred gate
//   stops the torch, and it falls on the road and burns there (a fire to drag from).
//   Villagers at spots: an enemy that passes a villager stops for a moment, once.
//   Nghé charges once in a raid: the first enemy takes a hit and goes back some steps.
//   The flow of the elements is a drag from a source to a point: water makes a wet zone and puts
//   out a fire; fire makes a soldier raise his wet shield (stones bounce off it, and it drips);
//   lightning from the forge into a wet zone shocks every enemy in the wet zones.
//   The boss: phases of soldiers, then the general, then the iron staff breaks (a talk), and a tap
//   on the bamboo lets Gióng pull it for the strike that ends the raid.
// The tools come one raid after the other (tools in the data): a tool that is not in the raid is
// not on the map. Each shot at an enemy, a trap at the post that a villager names, and each
// strike of lightning is one skill event for the learner (the child never sees it).
// Units: half blocks (one map cell is 2) and seconds. The data gives places in map cells.
import { byGrade } from '../grades.js';
import { hashSeed } from '../rng.js';

const WET = 3; // half blocks: the radius of a wet zone from the water
const DRIP = 2.5; // half blocks: the radius of the wet zone under a wet shield
const DRY = 14; // seconds: a wet zone dries
const FLAME = 3; // half blocks: the reach of fire at a point
const BURN = 9; // seconds: a torch on the road burns
const CHARGE = 0.7; // seconds: Nghé runs to the first enemy
const STEAL = 1.2; // seconds: an enemy at an open gate takes a bowl of rice
const HELPER = 2; // half blocks each second: a villager walks to a spot
const PAUSE = 2.5; // seconds: an enemy stops in front of a villager
const NEAR_SPOT = 5; // half blocks: an enemy stops when it passes this near a villager
const TRAP = 0.9; // half blocks: an enemy steps on a trap this near
const HURT = 3; // half blocks: the blow of the general pushes the hero back
const MARK = 4; // seconds: a stone lies where it landed, so that short or long shows on the road
const AIM = 8; // half blocks: the shot is for the enemy nearest to the count, within this distance
const LANE = 2.5; // half blocks: a stone hits an enemy this far to the side of the line of the road
const AWAY = 24; // half blocks from the road at the wall: a hero farther away makes the raid wait (#86)
// The first raid of a tool waits for the child (#50, #135: each new tool): with a tool that acts on
// an enemy (the slingshot, Nghé, the fire, the lightning), the first enemy stops this far from the
// wall (half blocks) until the child uses the tool, and no other wave comes; with a tool that the
// child sets before the enemies come (the traps, the villagers, the water), no enemy comes until
// the child uses it (a trap in the hands).
export const HOLD_AT = 20;
export const HOLD_TOOLS = Object.freeze(['sling', 'traps', 'helpers', 'nghe', 'water', 'fire', 'lightning']);
const HOLD_STAND = Object.freeze(['sling', 'nghe', 'fire', 'lightning']);
// No enemy stands past the last post (#141: a soldier walked past the fourth post for about twenty
// seconds, and no count hit him): at grades K to 3 (aimHold) an enemy comes in this far past the
// last post (half blocks), and the next wave waits while an enemy is near the last post.
export const ENTER = 2;
// Half blocks to the side of the road where an enemy waits while the post in front of it has an
// enemy (#141: two soldiers stood at one post, and their dots were one red group).
export const ASIDE = 3;

// The slingshot (world units are half blocks). max: the longest count of a pull.
export const SLING = Object.freeze({ g: 20, h0: 2.2, angle: 0.7, max: 30, hit: 1.5, reload: 0.6 });

// The level (0, 1, or 2) of the raids for a grade: grade 1 and lower is 0 (a lost raid takes
// nothing).
// The cells near the road of each raid of a map (#121: a girl of grade 1 counted the green bamboo
// stems and the gate post as posts): from the wall to past the farthest post, and the width of the
// posts and CLEAR_SIDE cells more on each side. Plants that stand tall there grow low
// (src/world/terrain.js), so that the posts with their red bands are the only posts. A tall tree
// some cells beside the road still stands over the posts in the view from above (in a play, the
// see-through trunks of two trees stood between the posts), so the band is wide. Cells,
// { x0, x1, z0, z1 }.
export const CLEAR_SIDE = 6; // cells on each side of the road
export function raidClear(raids, mapId) {
  const far = Math.max(...(raids?.posts ?? [20])) / 2 + 1.5;
  const out = [];
  for (const def of Object.values(raids?.raids ?? {})) {
    if (def.map !== mapId || !def.wall || !def.dir) continue;
    const [wx, wy] = def.wall;
    const [dx, dy] = def.dir;
    const ex = wx + dx * far;
    const ey = wy + dy * far;
    out.push({ x0: Math.floor(Math.min(wx, ex) - (dx ? 0 : CLEAR_SIDE)), x1: Math.ceil(Math.max(wx, ex) + (dx ? 0 : CLEAR_SIDE)), z0: Math.floor(Math.min(wy, ey) - (dy ? 0 : CLEAR_SIDE)), z1: Math.ceil(Math.max(wy, ey) + (dy ? 0 : CLEAR_SIDE)) });
  }
  return out;
}
// The enemies of a raid (#121: "How many are there? There is no counter for soldiers."): all the
// waves of all the phases, and the ones that are done: not the waves that did not come yet, and
// not the enemies that are still in the raid (an enemy that is gone leaves the list).
export function raidTally(raid) {
  const waves = (raid?.phases ?? []).flatMap((p) => p.waves ?? []);
  const waiting = waves.filter((w) => !w.in).length;
  const inRaid = (raid?.enemies ?? []).filter((e) => e.state !== 'retreat' && e.state !== 'gone').length;
  return { total: waves.length, done: Math.max(0, waves.length - waiting - inRaid) };
}

// The tools of a raid for a child (#135: a girl of grade 1 met the traps, the straw flag, Nghé, and
// the slingshot in one raid): the tools that the child has (the flag raid.tool.<tool>), and at most
// one new tool, the first new one in the order of the story; the other new tools stay out of the
// raid. A raid with usedOnly (the boss) brings no new tool at grades up to it. A tool with no line
// (the bamboo of the boss) is a part of the story, not a tool. Return { tools, teach (the new
// tool, or none), unused (the new tools that stay out) }.
// Up to ONE_TOOL_GRADE a raid has one tool (#157: a boy of K had the trap, the straw flags, and the
// slingshot in one raid; a child of five holds about two new things in mind, Cowan 2016): the tool
// that the raid teaches (the traps of a raid that asks for a trap, else the new tool), and the
// slingshot that the hits need. In a raid of the traps the slingshot comes after the first trap is
// down (lesson: the tool that comes first; slingAfter: the tool that the slingshot waits for).
export const ONE_TOOL_GRADE = 1;
export function raidTools(raids, id, flags = {}, grade = 1) {
  const def = raids.raids[id];
  const all = def?.tools ?? ['sling'];
  const fresh = all.filter((tool) => !flags[`raid.tool.${tool}`] && raids.toolLines?.[tool]);
  const teach = Number(grade ?? 1) <= (def?.usedOnly ?? -Infinity) ? [] : fresh.slice(0, 1);
  if (Number(grade ?? 1) <= ONE_TOOL_GRADE) {
    const lesson = def?.trapPost != null && all.includes('traps') ? 'traps' : teach[0] ?? 'sling';
    const keep = all.filter((tool) => tool === lesson || tool === 'sling');
    return { tools: keep, teach: teach.filter((t) => keep.includes(t)), unused: all.filter((tool) => !keep.includes(tool)), lesson, slingAfter: lesson === 'traps' && keep.includes('sling') ? 'traps' : null };
  }
  const unused = fresh.filter((tool) => !teach.includes(tool));
  return { tools: all.filter((tool) => !unused.includes(tool)), teach, unused, lesson: teach[0] ?? null, slingAfter: null };
}

// The line of a tool in a raid: the raid's own line of its coach, else the line of all raids.
export function toolLine(raids, id, tool) {
  const def = raids.raids[id];
  return def?.lines?.[tool] ? { speaker: def.coach, textKey: def.lines[tool] } : raids.toolLines?.[tool] ?? null;
}

export function raidLevel(raids, grade) {
  const level = byGrade(raids.grades ?? {}, grade) ?? 1;
  return Math.max(0, Math.min(2, level - 1));
}

// The flight --------------------------------------------------------------------------------

// The flight of a stone that lands at `count` half blocks: the speed at the angle of the
// slingshot, and the time in the air. The count is a whole number from 1 to max.
export function flightFor(count, cfg = SLING) {
  const d = Math.max(1, Math.min(cfg.max, Math.round(count)));
  const c = Math.cos(cfg.angle);
  const speed = Math.sqrt((cfg.g * d * d) / (2 * c * c * (cfg.h0 + d * Math.tan(cfg.angle))));
  return { count: d, speed, angle: cfg.angle, t: d / (speed * c) };
}

// The stone at t seconds after the release: d along the road, and h over the ground.
export function positionAt(shot, t, cfg = SLING) {
  const vx = shot.speed * Math.cos(shot.angle);
  const vy = shot.speed * Math.sin(shot.angle);
  return { d: vx * t, h: cfg.h0 + vy * t - (cfg.g * t * t) / 2 };
}

// A raid ----------------------------------------------------------------------------------------

const hb = (p) => ({ x: p[0] * 2, z: p[1] * 2 });
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const unit = (v) => {
  const n = Math.hypot(v.x, v.z) || 1;
  return { x: v.x / n, z: v.z / n };
};

// A new raid from its definition (data/raids.json), at a level. loss: what an enemy at the gate
// takes ('none', 'small', or 'normal': twice as much; see lossLevel in src/core/profile.js); by
// default nothing at the lowest level. The raid is plain data.
// teach: the tools that are new to the child in this raid (the first raid of each tool).
// The part of the road that the animals and the children of the court leave in a raid (#55): from
// behind the wall to the start of the farthest enemy, KEEP_SIDE half blocks to each side.
export const KEEP_SIDE = 12;
const KEEP_BACK = 4; // half blocks behind the wall
function keepOf(wall, dir, phases, posts) {
  const starts = phases.flatMap((p) => p.waves ?? []).filter((w) => w.from).map((w) => hb(w.from));
  const far = Math.max((posts.at(-1) ?? 0) + 5, ...starts.map((s) => (s.x - wall.x) * dir.x + (s.z - wall.z) * dir.z));
  return { a: { x: wall.x - dir.x * KEEP_BACK, z: wall.z - dir.z * KEEP_BACK }, b: { x: wall.x + dir.x * far, z: wall.z + dir.z * far } };
}

// The distance of a point (half blocks) from the part of the road of a raid (keep), and the way off
// the road: a unit vector away from the middle line.
export function offRoad(keep, p) {
  const ax = keep.b.x - keep.a.x;
  const az = keep.b.z - keep.a.z;
  const t = Math.max(0, Math.min(1, ((p.x - keep.a.x) * ax + (p.z - keep.a.z) * az) / (ax * ax + az * az || 1)));
  const x = p.x - (keep.a.x + ax * t);
  const z = p.z - (keep.a.z + az * t);
  const d = Math.hypot(x, z);
  if (d > 1e-6) return { d, x: x / d, z: z / d };
  const l = Math.hypot(ax, az) || 1;
  return { d, x: -az / l, z: ax / l };
}

// easy (#55): { stop: seconds that each enemy stops at each post (0: none; then the next wave
// comes only when no enemy walks), fewer: waves less (after a loss), help: a helper at the wall
// gives each enemy one hit (after two losses), helper: the look of the helper, without: tools
// that are not in this raid (the gate in the first raid of the slingshot) }.
export function createRaid(raids, id, level = 0, loss = null, teach = [], easy = {}) {
  const def = raids.raids[id];
  const sling = { ...SLING, ...raids.sling };
  const wall = hb(def.wall);
  const gate = hb(def.gate);
  const dir = unit({ x: def.dir[0], z: def.dir[1] });
  const phases = (def.phases ?? [{ id: 'raid', waves: def.waves }]).map((p, i) => {
    const waves = p.waves ?? [];
    // One enemy less after a loss: the last waves of the first phase go (one always stays).
    return i === 0 && easy.fewer ? { ...p, waves: waves.slice(0, Math.max(1, waves.length - easy.fewer)) } : p;
  });
  const tools = (def.tools ?? ['sling']).filter((t) => !(easy.without ?? []).includes(t));
  const has = (t) => tools.includes(t);
  return {
    id,
    level,
    t: 0,
    phase: 0,
    phaseT: 0,
    phases: phases.map((p) => ({ ...p, waves: (p.waves ?? []).map((w) => ({ ...w })) })),
    spawned: 0,
    result: null,
    wall,
    gate,
    dir,
    tools: [...tools],
    bar: def.bar && has('gate') ? { down: 0, cool: 0, tapped: null, ...(raids.gateBar ?? { hold: 3, rest: 1 }) } : null,
    // The post where a villager asks for a trap (half blocks from the wall), and whether the child
    // put one there.
    trapPost: has('traps') ? def.trapPost ?? null : null,
    trapDone: false,
    ball: def.ball ?? null,
    // How many presses one post stands for (#236: from grade 2 the count is more than "one to four"): { level: presses }.
    per: def.per?.[level] ?? 1,
    posts: (raids.posts ?? []).map((d) => ({ d, x: wall.x + dir.x * d, z: wall.z + dir.z * d })),
    keep: keepOf(wall, dir, phases, raids.posts ?? []),
    // The prediction before the first shot: pending (the posts wait for a tap), then the post that
    // the child tapped (guess) and the distance of the enemy then (gap), or skipped.
    predict: { state: 'pending', guess: null, gap: null },
    // The tool that the raid waits for (the first raid of the tool), or null.
    hold: HOLD_TOOLS.find((t) => has(t) && teach.includes(t)) ? { tool: HOLD_TOOLS.find((t) => has(t) && teach.includes(t)) } : null,
    marks: [],
    shots: 0,
    enemies: [],
    count: 0, // the enemies so far (raider:1, raider:2, ...)
    made: 0, // the other things so far (stones, fires)
    stones: [],
    torches: [],
    fires: [],
    wet: [],
    traps: [],
    spots: has('helpers') ? (def.spots ?? []).map((p, i) => ({ id: `spot:${i + 1}`, ...hb(p), helper: null })) : [],
    helpers: has('helpers') ? def.helpers ?? 0 : 0,
    sources: (def.sources ?? []).filter((s) => has(s.kind)).map((s) => ({ ...s, ...hb(s.at), cool: 0 })),
    charge: has('nghe') ? 'ready' : 'none',
    nghe: null,
    reload: 0,
    losses: 0,
    taken: {},
    allow: def.allow ?? 1,
    take: def.take ?? { rice: 1 },
    loss: loss ?? (level > 0 ? 'small' : 'none'),
    aims: {},
    bamboo: null,
    // The posts where a hungry creature ate a rice ball (kind.roam, #214).
    fed: [],
    stop: easy.stop ?? 0,
    // One enemy at a time (an easy raid, #55); every: an enemy stops at each post, with no post that
    // it skips (up to grade 3 at every raid, #194).
    single: easy.single ?? (easy.stop ?? 0) > 0,
    every: Boolean(easy.every),
    // The enemy that the child aims at stands while the stone flies (#124: at grades K to 3, at
    // every raid); { id } while the child pulls and the stone flies, set by the session.
    aimHold: Boolean(easy.aimHold),
    aim: null,
    // The seed of the stops at the posts: each enemy stops at its own posts (#124).
    seed: easy.seed ?? 0,
    // The post where the enemy before this one came to stand first (half blocks), also of the raid before (#241: "They all
    // stand at 4, ha ha, easy"): the next one goes on to another post.
    lastFirst: easy.lastPost ?? 0,
    help: Boolean(easy.help),
    helper: easy.help ? easy.helper ?? null : null,
    sling,
    kinds: raids.enemies,
    skills: raids.skills,
  };
}

// How far a point is from the part of the road at the wall (from the wall to the last post or the
// end of the road for traps), in half blocks.
export function awayFrom(raid, p) {
  const end = Math.max(0, ...raid.posts.map((q) => q.d), raid.road?.to ?? 0);
  const d = Math.max(0, Math.min(end, along(raid, p)));
  return Math.hypot(p.x - (raid.wall.x + raid.dir.x * d), p.z - (raid.wall.z + raid.dir.z * d));
}

// The distance of a point along the road from the wall, and to the side of the line of the road.
// The post where an enemy stands (#135): the post within AT_POST half blocks of its distance, or null.
export const AT_POST = 1;
export const RETREAT_TIME = 2; // seconds: an enemy that retreats is gone after this (#186)
export const postAt = (raid, d) => raid.posts.find((q) => Math.abs(q.d - d) <= AT_POST) ?? null;
// The distance of the last post from the wall, or null with no posts.
export const lastPost = (raid) => (raid.posts.length ? Math.max(...raid.posts.map((q) => q.d)) : null);
// An enemy who stands at a post stands on the line of the post across the road (#151: "is he at
// post 3 or post 4? He's kind of in between."), with a stamp of the feet and a puff of dust, one
// time at each post.
function onLine(raid, e, post, out) {
  const d = along(raid, e);
  e.x += raid.dir.x * (post.d - d);
  e.z += raid.dir.z * (post.d - d);
  if (e.on === post.d) return;
  e.on = post.d;
  out.push({ type: 'stamp', id: e.id, at: { x: e.x, z: e.z }, post: post.d, sound: 'thud' });
}
// The points of the road that the frame of the view of a raid shows (half blocks): the wall, the
// posts, and the place where the enemies come in. No enemy is a point of the frame (#141: "The screen
// moves every time I throw."), so the view stands still while the enemies walk.
export function framePoints(raid) {
  const end = (lastPost(raid) ?? 0) + ENTER + 1;
  const at = (d) => ({ x: raid.wall.x + raid.dir.x * d, z: raid.wall.z + raid.dir.z * d });
  return [...raid.posts.map((q) => ({ x: q.x, z: q.z })), at(end)];
}
export const along = (raid, p) => (p.x - raid.wall.x) * raid.dir.x + (p.z - raid.wall.z) * raid.dir.z;
export const across = (raid, p) => (p.x - raid.wall.x) * -raid.dir.z + (p.z - raid.wall.z) * raid.dir.x;

const alive = (e) => e.state !== 'retreat' && e.state !== 'gone';
const active = (raid) => raid.enemies.filter(alive);
// An enemy that stands at a post now: it waits, sits in a trap, takes rice, or the child aims at it.
const STANDS = new Set(['wait', 'sit', 'stunned', 'steal', 'torch', 'sword', 'back']);
const held = (raid, e) => Boolean(raid.aim && (raid.aim.all || raid.aim.id === e.id) && postAt(raid, along(raid, e)));
// The post with an enemy that stands at it, other than e, or null.
function standsAt(raid, q, e) {
  return raid.enemies.some((o) => o !== e && alive(o) && postAt(raid, along(raid, o)) === q && (STANDS.has(o.state) || held(raid, o)));
}

// One step of the raid. ctx: { hero, nghe } (where they are, in half blocks). Return the events
// of the step.
export function stepRaid(raid, dt, ctx = {}) {
  const out = [];
  if (raid.result) return out;
  // A hero far from the wall (#86: a tap on a star walked the child to the river while the raid
  // went on at the gate): the raid waits, with the enemies where they are, until the hero comes
  // back.
  const away = Boolean(ctx.hero) && awayFrom(raid, ctx.hero) > AWAY;
  if (away !== Boolean(raid.away)) {
    raid.away = away;
    out.push({ type: away ? 'away' : 'back', id: 'raid' });
  }
  if (away) return out;
  raid.t += dt;
  // While the raid waits for the child, no new wave comes; and none while the coach shows a throw
  // (#156: the raid of the river was lost during the throw of the fisher).
  if (!raid.hold && !raid.demo && !raid.returning) raid.phaseT += dt;
  tickReturn(raid, dt, ctx);
  raid.reload = Math.max(0, raid.reload - dt);
  if (!raid.demo) spawn(raid, out);
  tickGate(raid, dt, out);
  tickHelpers(raid, dt, out);
  tickCharge(raid, dt, ctx, out);
  for (const e of raid.enemies) {
    if (e.anchor == null) trackPost(raid, e, dt);
    tickEnemy(raid, e, dt, ctx, out);
  }
  tickStones(raid, dt, out);
  for (const m of raid.marks) m.t -= dt;
  raid.marks = raid.marks.filter((m) => m.t > 0);
  if (!raid.demo) tickTorches(raid, dt, out);
  for (const f of raid.fires) f.t -= dt;
  raid.fires = raid.fires.filter((f) => f.t > 0);
  for (const w of raid.wet) w.t -= dt;
  raid.wet = raid.wet.filter((w) => w.t > 0);
  for (const s of raid.sources) s.cool = Math.max(0, s.cool - dt);
  raid.enemies = raid.enemies.filter((e) => e.state !== 'gone');
  nextPhase(raid, out);
  return out;
}

// The hero walks back to the wall after the trap (#194: a child counted the posts from the place
// where she stood, between posts 3 and 4, and the soldiers walked through her): until the hero is at
// the wall, no enemy comes in, and no enemy passes the post RETURN_POST. RETURN_MOST: a hero who
// walks to another place holds the raid no longer than this.
const RETURN_POST = 3; // the number of the post
const RETURN_NEAR = 3; // half blocks from the wall
const RETURN_MOST = 12; // seconds
export function startReturn(raid) {
  raid.returning = { t: 0 };
}
function tickReturn(raid, dt, ctx) {
  const r = raid.returning;
  if (!r) return;
  r.t += dt;
  if (r.t >= RETURN_MOST || !ctx.hero || dist(ctx.hero, raid.wall) <= RETURN_NEAR) raid.returning = null;
}

// The count is right at the first press (#194: a child counted the post of the soldier right, and he
// walked on to the next post while she counted). At the first press, each enemy on the road gets the
// post nearest to it (its anchor), one enemy for each post, goes there (one step on or one step back),
// and stands until the stone lands; the count of that post hits. The last word of a count is the
// number of the things (Gelman and Gallistel 1978): a right count never misses.
const MOVES = new Set(['walk', 'wait', 'back']);
const TO_POST = 5; // half blocks each second: the step to the post
const AFTER = 1.5; // seconds: it stands there a moment longer after the stone
export function anchorAll(raid) {
  const free = new Set(raid.posts.map((q) => q.d));
  const off = (e, d) => Math.abs(along(raid, e) - d);
  const live = raid.enemies.filter((e) => alive(e) && e.state !== 'stunned');
  const best = (e, posts) => posts.reduce((a, d) => (a === null || off(e, d) < off(e, a) ? d : a), null);
  const all = [...free];
  for (const e of live) {
    e.anchor = null;
    trackPost(raid, e, 0);
    e.seen = { ...e.near };
  }
  for (const e of live.sort((a, b) => off(a, best(a, all)) - off(b, best(b, all)))) {
    e.anchor = best(e, [...free]) ?? best(e, all);
    free.delete(e.anchor);
  }
}
// A child looks, counts the post of the soldier, and presses a moment later: he can pass the middle
// to the next post in that time (#194: a count after a look of 1.5 seconds hit only 73 to 87 times in
// 100). So the post where he was up to LOOK seconds before the first press is right too: at the shot
// he steps back to it, when no enemy stands at the count.
const LOOK = 2.5; // seconds
function trackPost(raid, e, dt) {
  const d = raid.posts.reduce((a, q) => (a === null || Math.abs(q.d - along(raid, e)) < Math.abs(a - along(raid, e)) ? q.d : a), null);
  e.near ??= { d, was: null, t: 0 };
  if (e.near.d !== d) e.near = { d, was: e.near.d, t: 0 };
  else e.near.t += dt;
}
function stepBack(raid, count) {
  const live = raid.enemies.filter((e) => alive(e) && e.state !== 'stunned' && e.anchor != null);
  if (live.some((e) => e.anchor === count)) return;
  const e = live.find((x) => x.seen?.was === count && x.seen.t <= LOOK);
  if (e) e.anchor = count;
}
export function freeAnchors(raid) {
  for (const e of raid.enemies) {
    if (e.anchor == null) continue;
    // A creature that ate goes to its next post at once.
    if (MOVES.has(e.state) && raid.aimHold && e.goal !== null) {
      e.state = 'wait';
      e.t = Math.max(e.t, AFTER);
    }
    e.anchor = null;
  }
}
// The post of an enemy for a count: its anchor, or the post nearest to it now.
export const postOf = (raid, e) => e.anchor ?? raid.posts.reduce((a, q) => (a === null || Math.abs(q.d - along(raid, e)) < Math.abs(a - along(raid, e)) ? q.d : a), null);

// The waves of the phase that are due come in at their start.
function spawn(raid, out) {
  const phase = raid.phases[raid.phase];
  if (raid.returning) return;
  for (const w of phase.waves) {
    if (w.in || raid.phaseT < (w.at ?? 0)) continue;
    // A new tool that the child sets first (a trap in the hands): no enemy until the child uses it.
    if (raid.hold && !HOLD_STAND.includes(raid.hold.tool)) continue;
    // In an easy raid, the next wave comes only when no enemy walks to the gate (#55).
    if (raid.single && active(raid).length) continue;
    // At grades K to 3, the next wave waits off the road while an enemy is near the last post (#141).
    const last = lastPost(raid);
    if (raid.aimHold && last !== null && active(raid).some((o) => along(raid, o) > last - AT_POST - 0.5)) continue;
    w.in = true;
    const kind = raid.kinds[w.kind];
    const from = hb(w.from);
    const to = w.to ? hb(w.to) : { x: raid.gate.x + (w.side ?? 0) * -raid.dir.z, z: raid.gate.z + (w.side ?? 0) * raid.dir.x };
    // It comes in at most ENTER half blocks past the last post, and goes back to where it came from.
    const past = raid.aimHold && last !== null ? Math.max(0, along(raid, from) - last - ENTER) : 0;
    const e = {
      id: `raider:${++raid.count}`, kind: w.kind, look: kind.look, x: from.x - raid.dir.x * past, z: from.z - raid.dir.z * past, from, to,
      hits: 0, max: kind.hits, state: 'walk', t: 0, cool: kind.torch?.first ?? kind.sword?.first ?? 0, waited: [], shield: 0, phase: raid.phase,
    };
    // The posts where it stops (an easy raid): all the posts but one, and the post that it skips
    // changes from one enemy to the next (#124: each enemy stopped at the fourth post and then at
    // the third, each time).
    if (raid.stop > 0 && !raid.every && raid.posts.length > 1) {
      const n = raid.posts.length;
      let skip = hashSeed(`${raid.seed}:${raid.id}:${raid.count}`) % n;
      if (skip === raid.lastSkip) skip = (skip + 1) % n;
      raid.lastSkip = skip;
      e.stops = raid.posts.filter((_, i) => i !== skip).map((q) => q.d);
    }
    // Each enemy comes to another post (#241): it walks past the far posts with no stop, stands at its first post, and then at
    // each nearer one. Nobody comes to the first post at once: it is too near to the wall.
    if (raid.stop > 0 && raid.every && !kind.roam && raid.posts.length > 2) {
      // The enemy that waits for a new tool of the child waits at the far post (HOLD_AT): its work is the tool, not the count.
      const waits = raid.hold && HOLD_STAND.includes(raid.hold.tool) && raid.count <= 1;
      const firsts = waits ? [raid.posts.at(-1).d] : raid.posts.slice(1).map((q) => q.d).filter((d) => d !== raid.lastFirst);
      e.first = firsts[hashSeed(`${raid.seed}:${raid.id}:first:${raid.count}`) % firsts.length];
      raid.lastFirst = e.first;
      e.stops = raid.posts.filter((q) => q.d <= e.first).map((q) => q.d);
    }
    // After two lost raids, a helper at the wall gives each enemy one hit (#55).
    if (raid.help && e.max > 1) {
      e.hits = 1;
      out.push({ type: 'helped', id: e.id, sound: 'hit' });
    }
    raid.enemies.push(e);
    out.push({ type: 'come', id: e.id, kind: e.kind });
  }
}

// The facing of an enemy toward a point (the same angle as the facing of the world).
const faceTo = (e, p) => Math.atan2(p.x - e.x, p.z - e.z);

function walkTo(e, p, speed, dt) {
  const d = dist(e, p);
  e.facing = faceTo(e, p);
  if (d <= speed * dt) {
    e.x = p.x;
    e.z = p.z;
    return true;
  }
  e.x += ((p.x - e.x) / d) * speed * dt;
  e.z += ((p.z - e.z) / d) * speed * dt;
  return false;
}

function tickEnemy(raid, e, dt, ctx, out) {
  const kind = raid.kinds[e.kind];
  // While the coach throws (#156, raid.still from his count to the end of the throw), every enemy
  // stands where it is: on its post or on the road. Its timers wait too, so no enemy takes at the
  // gate. An enemy that a stone hit still goes away.
  if (raid.still && e.state !== 'retreat') {
    if (e.state !== 'gone' && e.state !== 'stunned') e.facing = faceTo(e, raid.wall);
    return;
  }
  if (raid.aim && (raid.aim.all || raid.aim.id === e.id) && e.anchor != null && MOVES.has(e.state)) {
    const side = Math.max(-LANE / 2, Math.min(LANE / 2, across(raid, e)));
    const at = { x: raid.wall.x + raid.dir.x * e.anchor - raid.dir.z * side, z: raid.wall.z + raid.dir.z * e.anchor + raid.dir.x * side };
    const there = walkTo(e, at, TO_POST, dt);
    e.facing = faceTo(e, raid.wall);
    e.aside = false;
    if (there) {
      if (!e.waited.includes(`post:${e.anchor}`)) e.waited.push(`post:${e.anchor}`);
      onLine(raid, e, { d: e.anchor }, out);
    }
    return;
  }
  e.t = Math.max(0, e.t - dt);
  e.cool = Math.max(0, e.cool - dt);
  e.shield = Math.max(0, e.shield - dt);
  if (e.state === 'retreat') {
    // An enemy that retreats leaves the road in RETREAT_TIME seconds (#186: "Why is he still
    // there?"): it walks away fast, and then it is gone.
    e.away = (e.away ?? 0) + dt;
    if (walkTo(e, e.from, kind.speed * 3, dt) || e.away >= RETREAT_TIME) {
      e.state = 'gone';
      out.push({ type: 'gone', id: e.id });
    }
    return;
  }
  if (e.state === 'gone' || e.state === 'stunned') return;
  if (e.state === 'sit' || e.state === 'wait' || e.state === 'back') {
    if (e.state === 'back') walkTo(e, e.back, kind.speed * 2, dt);
    if (e.t <= 0) e.state = 'walk';
    return;
  }
  if (e.state === 'torch') {
    // The tell is over: the scout throws the torch at the gate.
    if (e.t > 0) return;
    const fly = kind.torch.fly;
    raid.torches.push({ id: `torch:${e.id}:${raid.t.toFixed(2)}`, by: e.id, from: { x: e.x, z: e.z }, to: { ...raid.gate }, t: 0, fly, lit: e.lit });
    out.push({ type: 'throw', id: e.id, sound: 'whoosh' });
    e.state = 'walk';
    e.cool = kind.torch.every;
    return;
  }
  if (e.state === 'sword') {
    if (e.t > 0) return;
    // The big blow: the hero in reach is pushed back, and Nghé lowers her horns.
    e.state = 'walk';
    e.cool = kind.sword.every;
    out.push({ type: 'blow', id: e.id, sound: 'thud' });
    if (ctx.hero && dist(e, ctx.hero) <= kind.sword.reach + 1) {
      const away = unit({ x: ctx.hero.x - e.x, z: ctx.hero.z - e.z });
      out.push({ type: 'hurt', id: 'hero', by: e.id, push: { x: away.x * HURT, z: away.z * HURT } });
    }
    return;
  }
  if (e.state === 'steal') {
    if (raid.bar?.down > 0) {
      e.t = STEAL;
      return;
    }
    if (e.t > 0) return;
    // The enemy takes rice from the store at the open gate, and leaves (nothing at the lowest level).
    raid.losses += 1;
    const give = {};
    if (raid.loss !== 'none') for (const [k, n] of Object.entries(raid.take)) give[k] = n * (raid.loss === 'normal' ? 2 : 1);
    for (const [k, n] of Object.entries(give)) raid.taken[k] = (raid.taken[k] ?? 0) + n;
    // The enemy shows what it took (#124): a small sack in the hands.
    if (Object.keys(raid.take).length) e.took = true;
    out.push({ type: 'take', id: e.id, take: give, sound: 'pickup' });
    if (kind.boss) {
      // The general does not leave: he steps back and comes again.
      e.state = 'back';
      e.back = { x: e.x + raid.dir.x * 10, z: e.z + raid.dir.z * 10 };
      e.t = 10 / (kind.speed * 2);
    } else e.state = 'retreat';
    return;
  }
  // Walk. The tells come first: the torch of a scout, the sword of the general.
  const d = along(raid, e);
  // The enemy that the child aims at stands while the child pulls and while the stone flies
  // (#124: a right count missed an enemy that walked on). It stands only at a post that the child
  // sees (#135: a soldier behind the last post needed a count of five): an enemy between two posts,
  // or behind the last post, walks on to the next post, and stands there.
  if (raid.aim && (raid.aim.all || raid.aim.id === e.id) && postAt(raid, d)) {
    e.facing = faceTo(e, raid.wall);
    onLine(raid, e, postAt(raid, d), out);
    return;
  }
  if (kind.roam && raid.posts.length && !raid.returning && e.goal !== 'wall') return roam(raid, e, kind, dt, out);
  // One enemy at a post (#141): while an enemy stands at the post in front, the next one stands at
  // the post behind, or waits at the side of the road between two posts.
  const front = raid.posts.filter((q) => q.d < d - AT_POST).reduce((a, q) => (!a || q.d > a.d ? q : a), null);
  if (front && standsAt(raid, front, e)) {
    e.facing = faceTo(e, raid.wall);
    if (!postAt(raid, d)) {
      const side = across(raid, e) >= across(raid, e.to) ? 1 : -1;
      const off = across(raid, e.to) + side * ASIDE;
      const at = { x: raid.wall.x + raid.dir.x * d - raid.dir.z * off, z: raid.wall.z + raid.dir.z * d + raid.dir.x * off };
      walkTo(e, at, kind.speed, dt);
      e.facing = faceTo(e, raid.wall);
      e.aside = true;
    }
    return;
  }
  e.aside = false;
  const third = raid.posts[RETURN_POST - 1]?.d;
  if (raid.returning && third && d <= third + AT_POST) {
    e.facing = faceTo(e, raid.wall);
    return;
  }
  // A new slingshot: the enemy stops on the road and waits for the first shot of the child.
  if (raid.hold && HOLD_STAND.includes(raid.hold.tool) && d <= HOLD_AT) {
    e.facing = faceTo(e, raid.wall);
    return;
  }
  const gateD = along(raid, raid.gate);
  // A torch only where the child has the gate to stop it (#55: the first raid of the slingshot has
  // no gate, and so no torch).
  // No torch while the elder shows a throw (#151: the first torch came while a line of help was on
  // the screen).
  // No torch before the enemy stood at its first post (#241): the child counts to this post first.
  const came = !e.first || e.waited.includes(`post:${e.first}`);
  if (kind.torch && came && raid.tools.includes('gate') && !raid.demo && e.cool <= 0 && d - gateD <= kind.torch.range && d - gateD > 1) {
    e.state = 'torch';
    e.t = kind.torch.tell;
    e.lit = raid.t;
    out.push({ type: 'light', id: e.id, sound: 'fire' });
    return;
  }
  if (kind.sword && e.cool <= 0 && ctx.hero && dist(e, ctx.hero) <= kind.sword.reach) {
    e.state = 'sword';
    e.t = kind.sword.tell;
    out.push({ type: 'sword', id: e.id });
    return;
  }
  // In an easy raid, the enemy stops at each post for some seconds (#55): the child has time to
  // count the post and to press.
  if (raid.stop > 0 && !kind.roam) {
    const post = raid.posts.find((q) => (!e.stops || e.stops.includes(q.d)) && !e.waited.includes(`post:${q.d}`) && d <= q.d + 0.2 && d > q.d - 2);
    if (post) {
      e.waited.push(`post:${post.d}`);
      e.state = 'wait';
      // At its first post it stands also for the time of the far posts that it walked past: a near post is no less time.
      e.t = raid.stop * (post.d === e.first ? 1 + raid.posts.filter((q) => q.d > e.first).length : 1);
      e.facing = faceTo(e, raid.wall);
      onLine(raid, e, post, out);
      out.push({ type: 'pause', id: e.id, post: post.d });
      return;
    }
  }
  // A villager at a spot: the enemy stops for a moment, once for each spot.
  for (const s of raid.spots) {
    if (s.helper?.state !== 'there' || e.waited.includes(s.id) || dist(e, s) > NEAR_SPOT) continue;
    e.waited.push(s.id);
    e.state = 'wait';
    e.t = PAUSE;
    e.facing = faceTo(e, s);
    out.push({ type: 'pause', id: e.id, spot: s.id });
    return;
  }
  // A trap under the feet.
  for (const trap of raid.traps) {
    if (trap.sprung || dist(e, trap) > TRAP) continue;
    trap.sprung = true;
    if (!kind.trap) {
      out.push({ type: 'crush', id: e.id, trap: trap.id, sound: 'crack' });
      continue;
    }
    e.state = 'sit';
    e.t = kind.trap;
    out.push({ type: 'snap', id: e.id, trap: trap.id, sound: 'snap' });
    return;
  }
  if (walkTo(e, e.to, kind.speed, dt)) {
    // At the gate. A barred gate holds the enemy until the bar lifts.
    e.state = 'steal';
    e.t = STEAL;
    e.facing = faceTo(e, raid.wall);
    out.push({ type: 'gate', id: e.id });
  }
}

// Half blocks of one press of the big button: one press is one post (#55, #237), and the posts stand POST_STEP half blocks
// from each other. Where a post stands for more (raid.per), the voice counts by the post: five, ten, fifteen.
export const POST_STEP = 5;

// A hungry creature swims (kind.roam, #214: the baby thuồng luồng always stood at post four, and a child stopped
// the count). It goes to a post and waits for its rice ball. Each rice ball that it eats sends the next one to
// another post, so that a child counts anew. With no ball for some seconds it swims one post nearer, and from
// the first post to the wall.
const ROAM = { speed: 5, stay: 12 }; // half blocks a second, and seconds at a post
function nextPost(raid) {
  const free = (d) => !raid.enemies.some((o) => o.goal === d && alive(o));
  // Where a post stands for more, nobody comes to the last one: three presses at most, and a stone that flies too far has a
  // place to fall (questions 234 and 235).
  const order = raid.posts.slice(0, raid.per > 1 ? -1 : undefined).map((q) => q.d).sort((a, b) => hashSeed(`${raid.seed}:${raid.id}:roam:${a}`) - hashSeed(`${raid.seed}:${raid.id}:roam:${b}`));
  const open = order.filter((d) => !raid.fed.includes(d));
  return open.find(free) ?? order.find((d) => free(d) && d !== raid.fed.at(-1)) ?? order[0];
}
function roam(raid, e, kind, dt, out) {
  if (e.goal == null) {
    e.goal = nextPost(raid);
    e.stay = 0;
  }
  const side = across(raid, e.to);
  const at = { x: raid.wall.x + raid.dir.x * e.goal - raid.dir.z * side, z: raid.wall.z + raid.dir.z * e.goal + raid.dir.x * side };
  if (!walkTo(e, at, ROAM.speed, dt)) return;
  e.facing = faceTo(e, raid.wall);
  if (e.on !== e.goal) out.push({ type: 'pause', id: e.id, post: e.goal });
  onLine(raid, e, { d: e.goal }, out);
  if (!raid.hold) e.stay += dt;
  if (e.stay < Math.max(ROAM.stay, raid.stop * 2)) return;
  e.stay = 0;
  e.goal = raid.posts.map((q) => q.d).filter((d) => d < e.goal).at(-1) ?? 'wall';
}

// A hit on an enemy: the damage pops up, and an enemy with enough hits retreats. A general at the
// last hit of his phase stands, stunned, for the next phase.
function hit(raid, e, damage, by, out) {
  if (!alive(e) || e.state === 'stunned') return false;
  // The first hit of a new slingshot: the raid goes on (a short or a long shot shows on the road,
  // and the enemy waits for the next try).
  if (raid.hold?.tool === 'sling') raid.hold = null;
  e.hits = Math.min(e.max, e.hits + damage);
  if (raid.kinds[e.kind].roam) {
    raid.fed = [...(raid.fed.length >= raid.posts.length ? raid.fed.slice(-1) : raid.fed), postOf(raid, e)];
    e.goal = null;
  }
  // A rice ball is food, not a blow: the creature eats it.
  out.push({ type: 'hit', id: e.id, by, damage, left: e.max - e.hits, sound: by === 'riceball' ? 'pickup' : 'hit' });
  if (e.hits < e.max) return true;
  if (raid.kinds[e.kind].boss) {
    e.state = 'stunned';
    out.push({ type: 'stunned', id: e.id });
    return true;
  }
  e.state = 'retreat';
  out.push({ type: 'retreat', id: e.id, calm: Boolean(raid.kinds[e.kind].calm) });
  return true;
}

// The gate bar comes down for some seconds, and then it lifts.
function tickGate(raid, dt, out) {
  const bar = raid.bar;
  if (!bar) return;
  bar.cool = Math.max(0, bar.cool - dt);
  if (bar.down <= 0) return;
  bar.down -= dt;
  // A torch that a scout lifts or throws while the bar is down keeps the bar down until it falls
  // (#135: a bar that came down when the scout lifted the torch lifted 0.1 s before the torch came).
  const coming = raid.torches.some((t) => !t.done) || raid.enemies.some((e) => e.state === 'torch');
  if (bar.down <= 0 && coming) {
    bar.down = dt;
    bar.cool = Math.max(bar.cool, bar.rest + dt);
  }
  if (bar.down <= 0) {
    bar.down = 0;
    out.push({ type: 'unbar', id: 'raid', sound: 'plank-up' });
  }
}

function tickHelpers(raid, dt, out) {
  for (const s of raid.spots) {
    const h = s.helper;
    if (!h || h.state !== 'go') continue;
    h.t += dt;
    const d = dist(h.from, s);
    const k = Math.min(1, (h.t * HELPER) / (d || 1));
    h.x = h.from.x + (s.x - h.from.x) * k;
    h.z = h.from.z + (s.z - h.from.z) * k;
    if (k >= 1) {
      h.state = 'there';
      out.push({ type: 'spot', id: s.id });
    }
  }
}

// Nghé runs to the enemy (ctx.nghe: where Nghé is now; without it, the run takes CHARGE
// seconds), and butts it.
function tickCharge(raid, dt, ctx, out) {
  const n = raid.nghe;
  if (!n) return;
  n.t += dt;
  const e = raid.enemies.find((x) => x.id === n.target);
  if (e) n.to = { x: e.x, z: e.z };
  const there = ctx.nghe && e ? dist(ctx.nghe, e) <= 2.5 : n.t >= CHARGE;
  if (!there && n.t < CHARGE * 5) return;
  raid.nghe = null;
  if (!e || !alive(e)) return;
  out.push({ type: 'butt', id: e.id, sound: 'thud' });
  hit(raid, e, 1, 'nghe', out);
  if (alive(e) && e.state !== 'stunned') {
    // Pushed back along the road, toward where it came from.
    e.state = 'back';
    e.back = { x: e.x + raid.dir.x * 6, z: e.z + raid.dir.z * 6 };
    e.t = 6 / (raid.kinds[e.kind].speed * 2);
  }
}

function tickStones(raid, dt, out) {
  for (const s of raid.stones) {
    s.t += dt;
    if (s.t < s.flight.t) continue;
    s.done = true;
    const at = { x: raid.wall.x + raid.dir.x * s.count, z: raid.wall.z + raid.dir.z * s.count };
    // The enemy where the stone lands, at that moment: the count along the road, and anywhere in
    // the lane of the road (an enemy that walks a little to the side is on the road too, #50).
    // The stone of the elder hits the real enemy at its post (#151), and it is no try of the child:
    // no skill event.
    if (s.demo) {
      const on = (e) => Math.abs(along(raid, e) - s.count) <= Math.max(raid.sling.hit, (s.unit ?? 1) / 2) && Math.abs(across(raid, e)) <= LANE;
      const foe = raid.enemies.filter((e) => alive(e) && e.state !== 'stunned' && on(e)).sort((a, b) => dist(a, at) - dist(b, at))[0] ?? null;
      const struck = foe && !(foe.shield > 0) ? hit(raid, foe, 1, 'stone', out) : false;
      out.push({ type: 'land', id: s.id, at, count: s.count, hit: struck, demo: true, sound: struck ? null : 'thud' });
      if (!struck) raid.marks.push({ id: `mark:${s.id}`, ...at, t: MARK, look: 'stone' });
      continue;
    }
    // The enemy that the child aimed at (it stood still) is hit by a count of the post nearest to
    // it: the count of the post where it stands always hits (#124).
    const reach = (e) => (raid.aimHold && raid.aim?.id === e.id && s.unit > 1 ? Math.max(raid.sling.hit, s.unit / 2) : raid.sling.hit);
    const onLane = (e) => (raid.aimHold && s.unit > 1 && e.anchor != null ? e.anchor === s.count : Math.abs(along(raid, e) - s.count) <= reach(e) && Math.abs(across(raid, e)) <= LANE);
    const target = raid.enemies.filter((e) => alive(e) && e.state !== 'stunned' && onLane(e)).sort((a, b) => dist(a, at) - dist(b, at))[0] ?? null;
    let solved = false;
    if (target && target.shield > 0) out.push({ type: 'block', id: target.id, sound: 'plank-down' });
    else if (target) solved = hit(raid, target, 1, s.ball ?? 'stone', out);
    // The shot was for the enemy nearest to the count (on the road, now).
    const aimed = raid.enemies.filter((e) => alive(e) && e.state !== 'stunned' || e === target)
      .map((e) => ({ e, off: Math.abs((s.unit > 1 ? e.anchor ?? along(raid, e) : along(raid, e)) - s.count) })).filter((q) => q.off <= AIM).sort((a, b) => a.off - b.off)[0]?.e ?? null;
    // The post at the count of the enemy that the stone was for, also far from the count (#194).
    const front = aimed ?? raid.enemies.filter((e) => alive(e) && e.anchor != null).sort((a, b) => a.anchor - b.anchor)[0] ?? null;
    const standing = front ? postOf(raid, front) : null;
    const goal = aimed ? Math.round((s.unit > 1 ? aimed.anchor : null) ?? along(raid, aimed)) : null;
    out.push({ type: 'land', id: s.id, at, count: s.count, unit: s.unit ?? 1, hit: solved, target: target?.id ?? null, left: target ? Math.max(0, target.max - target.hits) : null, off: goal === null ? null : s.count - goal, post: standing, sound: solved ? null : 'thud' });
    if (!solved) raid.marks.push({ id: `mark:${s.id}`, ...at, t: MARK, look: s.ball ?? 'stone' });
    // The prediction of the first shot goes to the log with the result.
    if (s.first) {
      const p = raid.predict;
      out.push({ type: 'prediction', id: 'raid', task: `raid-${raid.id}`, gap: p.gap ?? goal ?? s.count, guess: p.guess, used: s.count, solved: solved && target === aimed });
    }
    // The skill event: the count of the shot against the distance of the enemy it was for. The next
    // shot at the same enemy after a miss is a correction (the difference on the road). A shot of
    // the big button counts posts (#55): the presses against the post nearest to the enemy.
    if (aimed) {
      const was = raid.aims[aimed.id];
      const hitAimed = solved && target === aimed;
      const kinds = raid.skills.shot[Math.min(raid.skills.shot.length - 1, raid.level)];
      const correct = Boolean(was);
      const u = s.unit ?? 1;
      const got = Math.round(s.count / u);
      const want = Math.round(goal / u);
      out.push(skill(raid, correct ? 'correct' : 'shot', {
        skill: correct ? kinds.correct : kinds.first, solved: hitAimed, efficient: hitAimed && !correct, first: !correct,
        parts: correct ? [was.got, got] : [got], target: want, gap: correct ? Math.abs(want - was.got) : want, unit: u,
      }));
      raid.aims[aimed.id] = hitAimed ? null : { got };
    }
  }
  raid.stones = raid.stones.filter((s) => !s.done);
}

// The torches in the air: a barred gate stops them.
function tickTorches(raid, dt, out) {
  for (const t of raid.torches) {
    t.t += dt;
    if (t.t < t.fly) continue;
    t.done = true;
    const bar = raid.bar;
    const barred = Boolean(bar && bar.down > 0);
    if (barred) {
      // The torch hits the bar and falls on the road in front of the gate. It burns there.
      const at = { x: raid.gate.x + raid.dir.x * 2, z: raid.gate.z + raid.dir.z * 2 };
      raid.fires.push({ id: `fire:${raid.made++}`, ...at, t: BURN });
      out.push({ type: 'stop', id: t.id, at, sound: 'thud' });
    } else {
      // Over the open gate: the torch lands inside, and the villagers put it out. It costs.
      raid.losses += 1;
      out.push({ type: 'burn', id: t.id, at: { x: raid.wall.x - raid.dir.x * 3, z: raid.wall.z - raid.dir.z * 3 }, sound: 'fire' });
    }
    // The gate is timing, not a skill: a fact of the raid (was the bar down, and did it come down
    // after the tell), and no skill event.
    const tapped = bar?.tapped;
    if (bar && (barred || (tapped !== null && tapped >= t.lit))) out.push({ type: 'gated', id: 'raid', barred, afterTell: barred && tapped !== null && tapped >= t.lit });
  }
  raid.torches = raid.torches.filter((t) => !t.done);
}

// The next phase when this one is over; the end of the raid after the last phase.
function nextPhase(raid, out) {
  const phase = raid.phases[raid.phase];
  if (phase.bamboo) return; // it waits for the tap on the bamboo (bamboo())
  const allIn = phase.waves.every((w) => w.in);
  const mine = raid.enemies.filter((e) => e.phase === raid.phase);
  const over = phase.boss
    ? mine.some((e) => e.kind === phase.boss && e.state === 'stunned')
    : allIn && mine.every((e) => !alive(e));
  if (!over) return;
  if (raid.phase < raid.phases.length - 1) {
    raid.phase += 1;
    raid.phaseT = 0;
    const next = raid.phases[raid.phase];
    out.push({ type: 'phase', id: 'raid', phase: next.id, dialogue: next.dialogue ?? null, scene: next.scene ?? null });
    if (next.bamboo) raid.bamboo = { ...hb(next.bamboo), pulled: false };
    return;
  }
  // The end at the last hit (#124: the end line waited until the last enemy walked back to its
  // start, 20 seconds in a play); the enemies walk away after it (walkAway).
  end(raid, raid.losses <= raid.allow, out);
}

// After the end, every enemy runs back along the road, in view (#124), and is gone after RUN_TIME
// seconds (#197: a soldier stood on the road during the line that says "chạy về báo tin").
export const RUN_TIME = 3.5; // seconds
const RUN_SPEED = 8; // half blocks each second: a run
export function walkAway(raid, dt) {
  for (const e of raid.enemies) {
    if (e.state === 'gone') continue;
    if (e.state !== 'retreat') e.away = 0;
    e.state = 'retreat';
    e.ran = (e.ran ?? 0) + dt;
    if (walkTo(e, e.from, RUN_SPEED, dt) || e.ran >= RUN_TIME) e.state = 'gone';
  }
}

function end(raid, won, out) {
  raid.result = won ? 'won' : 'lost';
  out.push({ type: 'end', id: 'raid', won, taken: { ...raid.taken }, sound: won ? 'drum' : null });
}

// A skill event of the raid (the child never sees it).
function skill(raid, what, r) {
  const s = raid.skills[what] ?? {};
  let level = s.level ?? 1;
  // The distance in half blocks (a count of posts is five half blocks each).
  const u = r.unit ?? 1;
  if (what === 'shot') level = r.target * u <= (raid.skills.near ?? 20) ? 1 : 2;
  if (what === 'correct') level = r.gap * u <= 5 ? 1 : r.gap * u <= 10 ? 2 : 3;
  return {
    type: 'skill', id: 'raid', skill: r.skill ?? s.skill, level, task: `raid-${raid.id}`, solved: r.solved, correct: r.solved,
    efficient: r.efficient, first: r.first, evidence: true, mashing: false, parts: r.parts, target: r.target,
    latencies: [], resets: 0, hint: 0, hintSeen: null,
  };
}

// Commands of the child ------------------------------------------------------------------------

// A shot from the slingshot at the wall, along the road: the pull counts `count` half blocks,
// and the stone lands exactly there. Return the events (none when the slingshot is not ready).
// ball: what flies (a rice ball for the creatures of the river), from the data of the raid.
// unit: half blocks of one step of the pull (5: a press of the big button is one post, #55).
// demo: a stone of a person who shows the quick presses (#93): it hits the enemy at the count (#151), and it sends no skill
// event and no prediction.
export function shoot(raid, count, unit = 1, demo = false) {
  if (raid.result || (raid.reload > 0 && !demo) || !(count >= 1)) return [];
  const flight = flightFor(count, raid.sling);
  if (demo) {
    const s = { id: `stone:${++raid.made}`, count: flight.count, flight, t: 0, first: false, unit, demo: true };
    raid.stones.push(s);
    return [{ type: 'shoot', id: s.id, count: flight.count, sound: 'sling', demo: true }];
  }
  raid.reload = raid.sling.reload;
  if (raid.aimHold && unit > 1) stepBack(raid, flight.count);
  // The first shot of the raid carries the prediction; a pull with no tap on a post skips it.
  const first = raid.shots === 0;
  raid.shots += 1;
  if (raid.predict.state === 'pending') raid.predict.state = 'skipped';
  const s = { id: `stone:${++raid.made}`, count: flight.count, flight, t: 0, first, unit, ...(raid.ball ? { ball: raid.ball } : {}) };
  raid.stones.push(s);
  return [{ type: 'shoot', id: s.id, count: flight.count, sound: 'sling' }];
}

// The child has the tool that the raid waits for (a trap in the hands): the raid goes on.
export function releaseHold(raid, tool) {
  if (raid.hold?.tool !== tool) return [];
  raid.hold = null;
  return [{ type: 'release', id: 'raid', tool }];
}

// A tap on a post before the first shot: the child says where the enemy is (the post nearest to
// it). Return the events.
export function predict(raid, post) {
  const p = raid.predict;
  if (raid.result || p.state !== 'pending' || !raid.posts.some((q) => q.d === post)) return [];
  const first = active(raid).filter((e) => e.state !== 'stunned').sort((a, b) => along(raid, a) - along(raid, b))[0];
  if (!first) return [];
  p.state = 'done';
  p.guess = post;
  p.gap = Math.round(along(raid, first));
  const near = raid.posts.reduce((a, q) => (Math.abs(q.d - p.gap) < Math.abs(a.d - p.gap) ? q : a)).d;
  return [{ type: 'predict', id: 'raid', post, near, gap: p.gap, sound: 'tap' }];
}

// The place of a stone in the air (half blocks, h over the ground at the wall).
export function stoneAt(raid, s) {
  const p = positionAt(s.flight, Math.min(s.t, s.flight.t), raid.sling);
  return { x: raid.wall.x + raid.dir.x * p.d, z: raid.wall.z + raid.dir.z * p.d, h: Math.max(0, p.h) };
}

// The place of a torch in the air: a low arc from the scout to the gate.
export function torchAt(t) {
  const k = Math.min(1, t.t / t.fly);
  return { x: t.from.x + (t.to.x - t.from.x) * k, z: t.from.z + (t.to.z - t.from.z) * k, h: 3 + 5 * k * (1 - k) * 2 };
}

// A tap on the gate: the bar comes down.
export function barGate(raid) {
  const bar = raid.bar;
  if (!bar || raid.result || bar.cool > 0) return [];
  bar.down = bar.hold;
  bar.cool = bar.hold + bar.rest;
  bar.tapped = raid.t;
  return [{ type: 'bar', id: 'raid', sound: 'thud' }];
}

// Call a villager to a spot (the first villager walks from the wall).
export function callHelper(raid, spotId) {
  const s = raid.spots.find((x) => x.id === spotId);
  if (!s || s.helper || raid.helpers <= 0 || raid.result) return [];
  raid.helpers -= 1;
  s.helper = { state: 'go', t: 0, from: { ...raid.wall }, x: raid.wall.x, z: raid.wall.z };
  return [{ type: 'summon', id: s.id }];
}

// Nghé charges at the first enemy (the nearest one to the gate), once in a raid.
export function charge(raid, from) {
  if (raid.charge !== 'ready' || raid.result) return [];
  const first = active(raid).filter((e) => e.state !== 'stunned').sort((a, b) => along(raid, a) - along(raid, b))[0];
  if (!first) return [];
  raid.charge = 'used';
  raid.nghe = { target: first.id, t: 0, from: { x: from.x, z: from.z }, to: { x: first.x, z: first.z } };
  return [{ type: 'charge', id: first.id, sound: 'moo' }];
}

// The drag of an element from a source to a point (half blocks). source: the id of a source of
// the raid (data), or the id of a fire on the road.
export function pour(raid, sourceId, at) {
  if (raid.result) return [];
  const fire = raid.tools.includes('fire') ? raid.fires.find((f) => f.id === sourceId) : null;
  const src = fire ? { kind: 'fire', cool: 0 } : raid.sources.find((s) => s.id === sourceId);
  if (!src || src.cool > 0) return [];
  const out = [];
  const inWet = (p) => raid.wet.some((w) => dist(w, p) <= w.r);
  if (src.kind === 'water') {
    src.cool = src.every ?? 2;
    raid.wet.push({ x: at.x, z: at.z, r: WET, t: DRY });
    const out1 = raid.fires.filter((f) => dist(f, at) <= WET + 1);
    raid.fires = raid.fires.filter((f) => !out1.includes(f));
    out.push({ type: 'water', id: sourceId, at, out: out1.map((f) => f.id), sound: 'splash' });
    return out;
  }
  if (src.kind === 'fire') {
    if (fire) raid.fires = raid.fires.filter((f) => f !== fire);
    else src.cool = src.every ?? 4;
    // Fire on water: steam, and the wet ground there dries.
    raid.wet = raid.wet.filter((w) => dist(w, at) > w.r);
    out.push({ type: 'flame', id: sourceId, at, sound: 'fire' });
    for (const e of raid.enemies) {
      if (!alive(e) || dist(e, at) > FLAME) continue;
      if (raid.kinds[e.kind].shield) {
        // A soldier raises his wet shield: stones bounce off it, and it drips.
        e.shield = raid.kinds[e.kind].shield;
        raid.wet.push({ x: e.x, z: e.z, r: DRIP, t: DRY, by: e.id });
        out.push({ type: 'shield', id: e.id });
      } else hit(raid, e, 1, 'fire', out);
    }
    return out;
  }
  if (src.kind === 'lightning') {
    src.cool = src.every ?? 6;
    // Lightning into a wet zone: every enemy in the wet zones is shocked. On dry ground: a spark.
    const wet = inWet(at);
    const shocked = wet ? raid.enemies.filter((e) => alive(e) && inWet(e)) : [];
    out.push({ type: wet ? 'shock' : 'spark', id: sourceId, at, shocked: shocked.map((e) => e.id), sound: wet ? 'thunder' : 'snap' });
    for (const e of shocked) {
      e.shield = 0;
      hit(raid, e, 1, 'lightning', out);
    }
    out.push(skill(raid, 'chain', { solved: shocked.length > 0, efficient: shocked.length > 1, first: true, parts: [shocked.length], target: shocked.length }));
    return out;
  }
  return out;
}

// The child and Nghé drive the enemies away together (#93: a child who never hit stayed in the first
// raid with no end): every enemy walks away, and the raid ends as won with help.
export function driveAway(raid) {
  if (raid.result) return [];
  const out = [{ type: 'drive', id: 'raid', sound: 'drum-small' }];
  for (const e of raid.enemies) {
    if (e.state === 'gone') continue;
    e.state = 'retreat';
    e.hits = e.max;
    out.push({ type: 'retreat', id: e.id, calm: false });
  }
  raid.helped = true;
  raid.result = 'won';
  out.push({ type: 'end', id: 'raid', won: true, helped: true, taken: { ...raid.taken }, sound: 'drum' });
  return out;
}

// The tap on the bamboo in the last phase of the boss: Gióng pulls it for the strike that ends
// the raid. Every enemy retreats.
export function pullBamboo(raid) {
  const phase = raid.phases[raid.phase];
  if (!phase?.bamboo || raid.bamboo?.pulled || raid.result) return [];
  raid.bamboo.pulled = true;
  const out = [{ type: 'phase', id: 'raid', phase: 'strike', dialogue: null }, { type: 'strike', id: 'giong' }];
  for (const e of raid.enemies) {
    if (e.state === 'gone') continue;
    e.state = 'retreat';
    e.hits = e.max;
    out.push({ type: 'retreat', id: e.id, calm: false });
  }
  end(raid, true, out);
  return out;
}

// A trap that the child put on the road at `d` half blocks: at the post that the villager named,
// it is counting on the number line (one skill event, once in a raid); anywhere else it is play
// and sends nothing. Return the event, or null.
export function trapPut(raid, d) {
  if (raid.trapPost === null || raid.trapDone || d !== raid.trapPost) return null;
  raid.trapDone = true;
  return skill(raid, 'trap', { solved: true, efficient: true, first: true, parts: [d], target: raid.trapPost });
}

// Traps on the road: the places of the traps that the child put (from the world), as
// { id, x, z }. A trap that snapped stays snapped.
export function setTraps(raid, list) {
  const was = new Map(raid.traps.map((t) => [t.id, t]));
  raid.traps = list.map((t) => ({ ...t, sprung: was.get(t.id)?.sprung ?? Boolean(t.sprung) }));
}
