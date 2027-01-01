// Work: the Five Trials as tasks in the village (the rules are in ../trials.js, the numbers in
// data/trials.json). The talk of a person starts a task (setupTrial): its things lie in the
// world, and the child works with the hands and with taps (the command "work"). The place system
// carries the things; this system puts them in the zones of the tasks, keeps the timed parts (the
// glow of the iron, the tide), and answers each commit with the world, never with a text:
//   bundle: ten rods tie into a bundle; more or fewer, and the band snaps.
//   forge: the iron hisses in the water and becomes hard; too early or too late, it bends.
//   stakes: at the tide, the fish stay in the trap, or they swim out through the widest space.
//   basket: the healer takes the basket; or gives it back, and the extra herbs fly to their beds.
//   cut: equal sticks tie into a bundle; if not, a new stem comes, and the wrong piece lies beside it until the next cut.
//   horse (the iron horse): with the lumps that the smith needs in the hearth, the bellows light
//     the fire, and the iron on the anvil becomes the horse in the water; with too few, the fire
//     puffs and dies; with too many, the extra rolls back to the heap.
//   slash (bamboo staffs for the boss): the child slashes each standing culm of a clump at the
//     height of the hand; the piece is as long as the height of the cut. Equal pieces tie into a
//     bundle of staffs; if not, the pieces that are not equal break, and their culms grow again.
//   share (the loot after a raid): equal sacks of rice on the mats make all happy; if not, Nghé sulks.
//   feed (rice for Gióng): each ten bowls in the pot, Gióng eats and grows one head taller.
//   exact (a small event of the day, ../days.js): things of sizes go on a place (stones under the
//     wheel of a cart, pails of water into the ditch, goods on the mat of a seller, lost ducks into
//     the pen); the action button is the commit of the sum (a tap on the person asks for help). Exact: done. Too few: the person
//     waits. Too many: the last things go back to the pile.
// When a task is done, the event "trial" goes out (the session sets the flag and gives the reward).
export const WRITES = ['work', 'zone', 'item', 'position', 'hidden', 'look', 'keep', 'glow', 'follow', 'solid', 'slide', 'events'];

import { query, getEntity, addEntity, removeEntity, takeWork } from '../state.js';
import { REACH, nearestPoint, BASKET_FLOOR, MAT_BIG, ROLL_STEP, ROLL_TIME, LAY_STEP, springTime, layTime, cutCount, badPiece, layCount, SHORT_SHOW, CUT_STAY, CUT_STAY_RIGHT, DIFF_SHOW } from '../zones.js';
import { taskOf, basketPlan, rodsPlan, rowPlan, rowAtFloat, boatResult, stemPlan, fracCut, colorAt, colorRight, fairResult, MODEL_DOSES, tieResult, tightSlot, allowedSlots, nearSlot, evenSlots, takeBackSlot, glowAt, quenchResult, stakeResult, basketResult, cutResult, staffResult, trialSkill, feedResult, tenResult, hearthResult, shareResult } from '../trials.js';
import { exactResult } from '../days.js';
import { GUIDE_FAILS } from '../../guide.js';
import { createRng, hashSeed } from '../../rng.js';
import { STEP } from '../step.js';
import { atWork } from './schedule.js';

const BEND = 1.2; // seconds: the bent iron cools before it goes back into the fire
const REHEAT = 2.5; // seconds: the bar of the iron horse in the fire after a bend (#179)
const TIDE_IN = 2.5; // seconds: the tide stands high over the stakes
const TIDE_OUT = 3; // seconds: the tide goes out and shows the trap
const NEW_STEM = 1.2; // seconds: a new culm comes after staffs that are not equal
// The cut of the woodcutter that is not right (#48, #75): the pieces lie side by side while the
// woodcutter counts them (cutCount in src/core/world/zones.js). PIECE_ROW: the space between the
// rows of the pieces (half blocks).
const PILE_GAP = 4; // half blocks from the end of the stem to the wood pile of a practice
// The two stakes that the fisher put himself (the space of the row): not a try of the child.
const FISHER_STAKES = new Set(['stake:fisher:a', 'stake:fisher:b']);
// The row of the fisher at the float (#78): this many seconds with no put or pick, and then the
// water rises, FLOAT_RISE seconds before the tide.
const FLOAT_WAIT = 4;
const FLOAT_RISE = 3;
// The stakes that the fisher brings to an empty pile (#78).
const EMPTY_IDLE = 20; // seconds with an empty pile after the marks of the narrow gaps: then the help (#88)
const SHORT_WAIT = 1; // seconds with an empty pile and a row that is only too short: then the fisher brings stakes (#209)
const SPARE_WAIT = 10; // seconds with an empty pile, a too wide space, and a stake that is too much in the row (#203)
const NARROW_MARKS = 12; // seconds that the marks of the narrow gaps show
const HELP_WAIT = 1.5; // seconds after the end of the demonstration, before the new stakes
// The band of the teacher that snaps (#48): the rods lie this far from the middle of the mat (half
// blocks) for SPRING_TIME seconds. BUNDLE_STEP: the space of the bundles in their row.
const BUNDLE_STEP = 1.3;
const PIECE_ROW = 2;
const CULM_STEP = 2.5; // half blocks between two culms of the bamboo clump (a row along -z)
export const AIM_RISE = 0.45; // seconds: the mark of a slash goes up one half block of the culm in this time
// The ring of the mark of a slash after a hold of t seconds (#161): the mark shows at the first ring
// at once and stays there for two steps, so that a hold of one step cuts at the first ring; a
// release before one step is a quick tap, which does not cut.
export const aimAt = (t, reach, rise = AIM_RISE) => Math.min(reach, 1 + Math.floor(Math.max(0, t - AIM_RISE) / rise));
// After AIM_MISSES misses at K and grade 1, the mark goes up more slowly (#197).
export const AIM_SLOW = 0.8; // seconds for each ring
const AIM_MISSES = 2;
export const aimRise = (zone) => ((zone.level ?? 0) === 0 && (zone.fails ?? 0) >= AIM_MISSES ? AIM_SLOW : AIM_RISE);
const QUICK_SHOW = 1.5; // seconds: the mark of a quick tap stays at the first ring
const MAT_MAX = 14; // the most rods on the mat of the teacher
// The mats lie one mat wide apart (#177: the mats touched, and the press put the sack on the mat
// next to the one that the child wanted).
const SHARE_GAP = 7; // half blocks from a mat of the share to the next one
const SHARE_BACK = 3.2; // half blocks from the middle of a mat of the share to its friend
const SHARE_BACK_BIG = 4; // half blocks from the middle of the mat of Gióng to Gióng, who is big
const SHARE_FRONT = 24; // half blocks: a row with the friends in front of the mats counts as this much farther
const SHARE_MAT = 1.7; // half blocks from the middle of a mat of the share to its edge
const SHARE_FAR = 16; // half blocks: a pile farther than this from the middle mat is far
const SHARE_PILE = SHARE_MAT * 5 + 2.5; // half blocks from the middle of the pile to the middle of a mat
const DEMO_WAIT = 0.8; // seconds: the smith quenches his demo piece this long after it turns hot
const DEMO_NEXT = 1.6; // seconds: then the iron of the child comes on the anvil

// The boat of the fisher from grade 3 (#102): its length (half blocks), the seconds of its way to
// the row and back, and the seconds for each stake that it sets.
// 6 half blocks: a load of nine stakes stands apart in the boat (#119: four half blocks put eight
// stakes 7 pixels apart on a phone).
const BOAT_LONG = 6;
const BOAT_GO = 2.5;
const BOAT_STAKE = 0.8;
const BOAT_SIDE = 1.8; // half blocks: the boat goes along the row on the side of the river
const MEASURE_SIDE = 0.9; // half blocks: the pole lies along the row on the side of the bank
const BACK_AGAIN = 1; // seconds: a stake that came back does not go into the same hole with no walk (#97)
const WATER_UP = 1.3; // half blocks over the bed of the river: just over its surface (WATER.river of src/world/terrain.js)
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const PERSON_AWAY = 40; // half blocks: a person farther than this from the hero is not at the task (#51)
const say = (world, type, id, extra = {}) => world.events.push({ type, id, ...extra });
const trialZone = (world, id) => getEntity(world, `zone:trial-${id}`);
const zoneEnt = (world, id) => getEntity(world, `zone:${id}`);

export function work(world, dt, rng, env) {
  for (const e of query(world, 'work', 'position')) {
    for (const want of takeWork(e, () => true)) if (!e.fall) act(world, e, want, env);
  }
  if (world.paused) return;
  for (const e of query(world, 'slide', 'position')) tickSlide(e, dt);
  for (const z of query(world, 'zone')) if (z.zone.rule === 'trial' && !z.zone.done && GROUP_TASKS.has(z.zone.trial)) tickGroup(world, z, dt, env);
  for (const z of query(world, 'zone')) {
    if (z.zone.rule !== 'trial' || z.zone.done) continue;
    if (z.zone.task === 'forge' || z.zone.task === 'horse') tickForge(world, z, dt, env);
    if (z.zone.task === 'stakes') tickTide(world, z, dt, env);
    if (z.zone.task === 'cut') tickStem(world, z, dt, env);
    if (z.zone.task === 'bundle') {
      tickSpring(world, z, dt);
      tickEnding(world, z, dt);
    }
    if (z.zone.task === 'basket') tickLay(world, z, dt);
    if (z.zone.task === 'slash') tickSlash(world, z, dt, env);
    if (z.zone.task === 'share') tickShare(world, z, dt, env);
  }
}

// The definition of a trial and the numbers of its task at the level of the child.
function taskFor(env, zone) {
  // A small event of the day keeps its work in its zone.
  if (zone.work) return zone.work;
  const def = env.trials?.trials.find((t) => t.id === zone.trial);
  return def ? taskOf(def, zone.level, zone.vary) : null;
}

// A commit: one skill event, and the count of commits of the trial.
function commit(world, tz, task, result) {
  tz.zone.commits += 1;
  if (!result.solved) tz.zone.fails += 1;
  // Each ten of the rice is a new try of its own (first); in the other tasks only the first commit is.
  say(world, 'skill', tz.id, trialSkill(task, { ...result, first: result.first ?? tz.zone.commits === 1, resets: tz.zone.resets }));
}

// A success that a child sees with the sound off (#62): the person of the task jumps (the session),
// and a small burst of leaves comes from the thing (the view). at: the place of the thing (half
// blocks); end: the end of the task.
function success(world, tz, at = null, end = false) {
  const p = at ?? tz.position;
  say(world, 'success', tz.id, { trial: tz.zone.trial, end, at: { x: p.x, y: p.y, z: p.z } });
}

function finish(world, tz, at = null) {
  tz.zone.done = true;
  success(world, tz, at, true);
  say(world, 'trial', tz.id, { trial: tz.zone.trial, done: true, sound: 'drum' });
}

// The lamp of the work of each kind of task (#65); null: the task has a light of its own.
const LAMPS = Object.freeze({ bundle: 'oil-lamp', stakes: 'work-torch', basket: null, forge: null });

// Set up the things of a trial in the world, at the named places of the map (env.places).
// level: the level of the task (0, 1, or 2). A trial that has its things already stays as it is.
// opts: demo (false: the smith does not show his quench again, in a later round of a practice),
// practice (a visit from a practice link: the places of the task are close together).
export function setupTrial(world, def, level, env, opts = {}) {
  if (trialZone(world, def.id)) return trialZone(world, def.id);
  // A job of the days after the story: the numbers of the list again of the level, in turn (#205).
  const list = opts.again === undefined ? [] : def.levels[Math.min(level, def.levels.length - 1)].again ?? [];
  const { more, ...vary } = list[(opts.again ?? 0) % (list.length || 1)] ?? {};
  const task = taskOf(def, level, vary);
  const P = (name) => env.places[name];
  // The share after a raid has no places of the map: it lies behind the wall of the raid (at).
  // A small event of the day has its places in def.at too: the zone of the task is at its place.
  const spot = def.at?.target ?? def.at;
  const first = spot ? { x: spot.x, y: env.groundY(spot.x / 2, spot.z / 2), z: spot.z } : P(Object.values(def.places).flat()[0]);
  const tz = addEntity(world, {
    id: `zone:trial-${def.id}`,
    keep: true,
    zone: { id: `trial-${def.id}`, rule: 'trial', trial: def.id, task: def.task, level, commits: 0, fails: 0, resets: 0, done: false, made: 0, ...(list.length ? { vary, more: Boolean(more) } : {}) },
    position: { x: first.x, y: first.y, z: first.z, facing: 0 },
  });
  const owner = `trial-${def.id}`;
  // The light of the work at dusk and at night (#65): a lamp at the edge of the work. The healer
  // has the lamp of her basket, and the smith the fire of his forge.
  const lamp = LAMPS[def.task] === undefined ? 'work-lamp' : LAMPS[def.task];
  if (lamp && !def.at) addEntity(world, { id: `lamp:${def.id}`, keep: true, position: { x: first.x - 2.5, y: first.y, z: first.z - 2.5, facing: 0 }, look: lamp });
  const heap = (id, place, accepts, extra = {}) => addEntity(world, {
    id: `zone:${id}`,
    keep: true,
    zone: { id, task: owner, rule: 'heap', accepts, items: [], x: place.x, y: place.y, z: place.z, cols: 4, step: 1, ...extra },
    position: { x: place.x + 1, y: place.y, z: place.z + 1, facing: 0 },
  });
  const things = (zone, kind, n, look = kind) => {
    for (let i = 0; i < n; i++) {
      const id = `${kind}:${def.id}:${tz.zone.made++}`;
      addEntity(world, { id, keep: true, item: { kind, size: 1, task: owner, zone: zone.zone.id, home: zone.zone.id, held: null, set: false }, position: { x: zone.zone.x, y: zone.zone.y, z: zone.zone.z, facing: 0 }, look });
      zone.zone.items.push(id);
    }
    packHeap(world, zone.zone);
    // A heap of a trial is solid: the hero stands next to it, never in it (the box of its full rows).
    if (def.kind === 'task') return;
    const z = zone.zone;
    const step = z.step ?? 1;
    const cols = Math.min(z.cols ?? 4, z.items.length);
    const rows = Math.ceil(z.items.length / (z.cols ?? 4));
    zone.solid = { rect: { x0: z.x - 0.25, x1: z.x + (cols - 1) * step + 0.25, z0: z.z - 0.25, z1: z.z + (rows - 1) * step + 0.25 } };
  };
  const rect = (p, w, d) => ({ x0: p.x - 1, x1: p.x + w + 1, z0: p.z - 1, z1: p.z + d + 1 });

  if (def.task === 'bundle') {
    // The rods of the level (#101): its plan.
    const plan = rodsPlan(task, createRng(hashSeed(`${world.seed}:${def.id}:${level}:${world.tick}`)));
    tz.zone.plan = plan;
    const m = P(def.places.mat);
    // The heap ends a step before the rect of the mat, so that no rod lies on the mat and a tap on
    // the mat chooses the mat (#47): 8 columns 0.7 apart, a rod as long as about one half block.
    const h = P(def.places.heap);
    const tens = plan.form === 'share' || plan.form === 'decimal';
    // K and grade 1 (level 0): large sticks in 5 columns, and a large mat (#241).
    const big = level <= 0 ? MAT_BIG : 1;
    const grid = big > 1 ? { cols: 5, step: 0.9, over: BIG_ARM } : { cols: 8, step: 0.7 };
    const rods = heap('rods', big > 1 ? { x: m.x + BIG_HEAP.x, y: m.y, z: m.z + BIG_HEAP.z } : { ...h, x: Math.min(h.x, m.x - 1 - 1 - 1 - (grid.cols - 1) * grid.step) }, tens ? ['rod', 'rodbundle', 'bigbundle'] : 'rod', grid);
    // Grades 4 and 5 (#101): the rods lie as bundles of ten and loose rods.
    if (tens) addRods(world, rods.zone, 'rodbundle', plan.form === 'share' ? plan.tens : plan.bundles, owner, tz);
    things(rods, 'rod', plan.form === 'share' ? plan.ones : plan.form === 'decimal' ? plan.rods : plan.n, big > 1 ? 'rod-big' : 'rod');
    const size = plan.g ?? task.bundle;
    // The mat of grade 4 opens a bundle into ten rods; the mat of grade 5 ties ten bundles into a
    // big bundle.
    const accepts = plan.form === 'share' ? ['rod', 'rodbundle'] : plan.form === 'decimal' ? 'rodbundle' : 'rod';
    addEntity(world, { id: 'zone:mat', keep: true, zone: { id: 'mat', task: owner, rule: 'bundle', accepts, items: [], x: m.x, y: m.y, z: m.z, tied: 0, bundle: size, shown: tens && opts.again !== undefined, untie: plan.form === 'share', oneMove: !tens, ...(big > 1 ? { big } : {}), rect: rect(m, big > 1 ? BIG_WIDE : 7.5, 3 * big) }, position: { x: m.x - 1.5, y: m.y, z: m.z + 1.6, facing: 0 } });
    // A pot of the yard steps aside for the large mat.
    if (big > 1) for (const e of query(world, 'position')) if (e.kind === 'pot' && e.solid && e.position.x > m.x - 1 && e.position.x < m.x + BIG_WIDE + 2 && e.position.z > m.z - 1 && e.position.z < m.z + 3 * big) e.position = { ...e.position, x: m.x + BIG_WIDE + 2.2 };
    // The desks of the pupils around the heap on open ground, each at most 3 cells from it, so that
    // a trip is short (#107: 66 rods were 12 long trips), each with a mat of its own color, so that
    // the child knows each desk after a turn of the view; and the box of the teacher by the heap
    // (grade 4); the table of the teacher (grade 5).
    if (plan.form === 'share') {
      const box = { x: rods.zone.x + 2, y: m.y, z: m.z + 3.2 };
      deskSpots(rods.zone, plan.k, env, [rect(m, 7.5, 3), { x0: box.x - 1.4, x1: box.x + 1.4, z0: box.z - 1.4, z1: box.z + 1.4 }]).forEach((p, i) => addDesk(world, `desk-${i}`, { x: p.x, y: m.y, z: p.z }, ['rod', 'rodbundle'], owner, `share-mat-${DESK_COLORS[i % DESK_COLORS.length]}`));
      addDesk(world, 'box', box, ['rod', 'rodbundle'], owner, 'rod-box');
    } else if (plan.form === 'decimal') {
      addDesk(world, 'table', { x: rods.zone.x - TABLE.wide / 2 - 1, y: m.y, z: rods.zone.z }, ['rod', 'rodbundle', 'bigbundle'], owner, 'rod-table', { x: TABLE.wide / 2, z: TABLE.deep / 2 });
    }
    // For grade 1 and below (level 0), the mat shows the places of a frame of ten; for the grades
    // above it fades, as the representation fades inside a skill (#69). Equal bundles of g (grade 3)
    // have a frame of g places.
    // The mat is solid: the hero stands beside it, not on the rods (#69).
    addEntity(world, { id: 'mat:scholar', keep: true, position: { x: m.x, y: m.y, z: m.z, facing: 0 }, look: plan.g ? `mat-frame-${plan.g}` : level <= 0 ? 'mat-frame' : 'mat', solid: { rect: { x0: m.x + 0.1, x1: m.x + (big > 1 ? BIG_WIDE - 0.1 : 7.1), z0: m.z + 0.2, z1: m.z + 2.8 * big } } });
    if (plan.form === 'groups') {
      // A basket of bands by the teacher, and the row of the bands that the child took, beside the
      // mat: a press at the basket takes one band to the row (the prediction of the child: one band
      // for each bundle). A tie of g rods takes one band of the row.
      const at = { x: m.x - 3.2, y: m.y, z: m.z + 3.6 };
      const bands = heap('bands', at, 'band', { cols: 3, step: 0.6 });
      things(bands, 'band', plan.bands);
      addEntity(world, { id: `basket:${def.id}:bands`, keep: true, position: { x: at.x - 0.6, y: at.y, z: at.z - 0.6, facing: 0 }, look: 'basket-small' });
      const row = { x: m.x + 0.5, y: m.y, z: m.z + 3.8 };
      addEntity(world, { id: 'zone:bandrow', keep: true, zone: { id: 'bandrow', task: owner, rule: 'bandrow', accepts: 'band', items: [], x: row.x, y: row.y, z: row.z, rect: { x0: row.x - 0.8, x1: row.x + 7, z0: row.z - 0.7, z1: row.z + 0.7 } }, position: { x: row.x + 3, y: row.y, z: row.z - 1.5, facing: 0 } });
    }
    // A coil of straw rope by the mat: only a picture. The tie is at the teacher (the finish of the
    // task), so the coil is no target of a tap (#47).
    addEntity(world, { id: 'band:scholar', keep: true, position: { x: m.x + (big > 1 ? BIG_WIDE + 0.9 : 8.3), y: m.y, z: m.z + (big > 1 ? 4 : 1.5), facing: 0 }, look: 'band' });
  } else if (def.task === 'forge') {
    // The quench is the skill of this trial (#34): the fire burns when the child comes. The ore is
    // in the forge and the water is in the trough. The smith quenches one piece himself first (the
    // demo), and then the iron of the child goes on the anvil.
    const f = P(def.places.forge);
    const forge = addEntity(world, { id: 'zone:forge', keep: true, zone: { id: 'forge', task: owner, rule: 'forge', accepts: 'ore', items: [], need: task.ore, x: f.x, y: f.y, z: f.z, rect: rect(f, 3, 2) }, position: { x: f.x + 1, y: f.y, z: f.z + 2, facing: 0 } });
    for (let i = 0; i < task.ore; i++) {
      const id = `ore:${def.id}:${tz.zone.made++}`;
      addEntity(world, { id, keep: true, item: { kind: 'ore', size: 1, task: owner, zone: 'forge', held: null, set: true, fixed: true }, position: { x: f.x + 0.5 + i * 0.8, y: f.y + 1, z: f.z + 0.8, facing: 0 }, look: 'ore-hot' });
      forge.zone.items.push(id);
    }
    const t = P(def.places.trough);
    addEntity(world, { id: 'zone:trough', keep: true, zone: { id: 'trough', task: owner, rule: 'trough', accepts: 'bucket', items: [], full: true, x: t.x, y: t.y, z: t.z, rect: rect(t, 3, 2) }, position: { x: t.x + 1.5, y: t.y, z: t.z + 2, facing: 0 } });
    addEntity(world, { id: 'trough:smith', keep: true, position: { x: t.x, y: t.y, z: t.z, facing: 0 }, look: 'trough-full', solid: { rect: { x0: t.x - 0.2, x1: t.x + 3.4, z0: t.z, z1: t.z + 2 } } });
    const a = P(def.places.anvil);
    // From grade 3 (#102): the colors of the fire and pieces of a number (pieces); the warm water
    // and the jar with its pails (water, grade 4); the fair test with the rack in the air (fair,
    // grade 5).
    const form = task.form ?? 'pulse';
    Object.assign(tz.zone, { anvil: { x: a.x, y: a.y, z: a.z }, heat: 0, form, hard: 0, plan: { form } });
    addEntity(world, { id: 'anvil:smith', keep: true, position: onAnvil(a), look: 'anvil', solid: { rect: { x0: a.x - 0.8, x1: a.x + 0.8, z0: a.z - 0.8, z1: a.z + 0.8 } } });
    const fire = fireSpot(a);
    addEntity(world, { id: 'hearth:smith', keep: true, position: { ...fire, facing: 0 }, look: 'hearth', solid: { rect: { x0: fire.x - 1.7, x1: fire.x + 1.7, z0: fire.z - 1.2, z1: fire.z + 1.2 } } });
    if (form === 'water') {
      getEntity(world, 'zone:trough').zone.warm = 0;
      tz.zone.warmAfter = task.warmAfter;
      const j = { x: t.x + 4.8, y: t.y, z: t.z + 0.4 };
      const jar = heap('jar', j, 'bucket', { cols: 2, step: 1.1 });
      things(jar, 'bucket', 2);
      addEntity(world, { id: 'jar:smith', keep: true, position: { x: j.x + 0.5, y: j.y, z: j.z - 1.6, facing: 0 }, look: 'jar' });
    }
    // A gấc lies on the bench of the smith (#120): the color to quench is the red of the gấc, a
    // fruit of the village, not "đỏ anh đào" (cherries are not a thing of the village).
    if (task.colors) addEntity(world, { id: 'gac:smith', keep: true, position: { ...gacBench(a), facing: 0 }, look: 'gac' });
    if (form === 'fair') {
      const r = { x: a.x + 3.4, y: a.y, z: a.z - 1.2 };
      tz.zone.rack = r;
      addEntity(world, { id: 'rack:smith', keep: true, item: { kind: 'rack', size: 2.4, task: owner, zone: null, held: null, set: true, fixed: true }, position: { ...r, facing: 0 }, look: 'iron-rack' });
    }
    if (opts.demo === false && form === 'fair') startTest(world, tz);
    else if (opts.demo === false) addIron(world, tz, 'iron:smith');
    else {
      Object.assign(tz.zone, { demo: true, iron: 'iron:smith-demo' });
      addIron(world, tz, 'iron:smith-demo');
    }
  } else if (def.task === 'horse') {
    // The done trial of the smith leaves its forge: its ore, its bucket, and its blade go.
    if (def.clears) {
      for (const t of query(world, 'item')) if (t.item.task === `trial-${def.clears}`) removeEntity(world, t.id);
      for (const z of query(world, 'zone')) if (z.zone.task === `trial-${def.clears}`) z.zone.items = [];
      // Its small hearth and its anvil go too: the horse has its own at these places.
      for (const id of [`hearth:${def.clears}`, `anvil:${def.clears}`]) removeEntity(world, id);
    }
    const ore = heap('horse-ore', P(def.places.ore), 'ore', { cols: 3 });
    things(ore, 'ore', task.ore + (def.extra ?? 3));
    const f = P(def.places.forge);
    addEntity(world, { id: 'zone:hearth', keep: true, zone: { id: 'hearth', task: owner, rule: 'hearth', accepts: 'ore', items: [], x: f.x, y: f.y, z: f.z, rect: rect(f, 3, 2) }, position: { x: f.x + 1, y: f.y, z: f.z + 2, facing: 0 } });
    // The hearth is a thing that a child sees (#126: the lumps lay on nothing, and the children took
    // the big oven of the forge for the place): a low clay hearth with a fire mouth.
    addEntity(world, { id: 'hearth:horse', keep: true, position: { x: f.x + 1.5, y: f.y, z: f.z + 1, facing: 0 }, look: 'hearth' });
    // The bellows by the hearth: a tap on them blows on the fire (the commit of the count).
    addEntity(world, { id: 'bellows:horse', keep: true, item: { kind: 'bellows', size: 1, task: owner, zone: null, held: null, set: true, fixed: true }, position: { x: f.x - 1.2, y: f.y, z: f.z + 1, facing: 0 }, look: 'bellows' });
    const a = P(def.places.anvil);
    // The trough of the trial of the smith, or a new one.
    if (!getEntity(world, 'trough:smith')) {
      const w = P(def.places.trough);
      addEntity(world, { id: 'trough:horse', keep: true, position: { x: w.x, y: w.y, z: w.z, facing: 0 }, look: 'trough-full', solid: { rect: { x0: w.x - 0.2, x1: w.x + 3.4, z0: w.z, z1: w.z + 2 } } });
    }
    // The anvil stands there from the start: the smith shows on it what the fire does (#200).
    addEntity(world, { id: 'anvil:horse', keep: true, position: { x: a.x, y: a.y + 1, z: a.z, facing: Math.PI / 2 }, look: 'anvil', solid: { rect: { x0: a.x - 0.8, x1: a.x + 0.8, z0: a.z - 0.8, z1: a.z + 0.8 } } });
    Object.assign(tz.zone, { anvil: { x: a.x, y: a.y, z: a.z }, heat: null, iron: 'iron:horse', blows: 0, quenches: 0, ore: task.ore });
  } else if (def.task === 'stakes') {
    // The row of the level (#102): its plan. From grade 3 the stakes go in a boat, and the boat
    // brings them in one trip: the child finds the number of the stakes first.
    const plan = rowPlan(task, createRng(hashSeed(`${world.seed}:${def.id}:${level}:${world.tick}`)));
    tz.zone.plan = plan;
    const boat = plan.form !== 'gaps';
    const stakes = heap('stakes', P(def.places.stakes), 'stake', { cols: 4 });
    const length = plan.length;
    things(stakes, 'stake', boat ? plan.need + (def.extra ?? 2) : task.gaps + 1 - 2 + (def.extra ?? 2));
    const l = P(def.places.line);
    const line = addEntity(world, {
      id: 'zone:line',
      keep: true,
      zone: { id: 'line', task: owner, rule: 'line', accepts: boat ? [] : 'stake', items: [], x: l.x, y: l.y, z: l.z, length, space: plan.space, rect: { x0: l.x - 1, x1: l.x + length + 1, z0: l.z - 2, z1: l.z + 2 } },
      position: { x: l.x + length / 2, y: l.y, z: l.z - 3, facing: 0 },
    });
    // The fisher put the first two stakes: the space between them is the space of the row. With the
    // boat, one stake at the start (measure), or none: the row starts at the bank.
    const first = boat ? (plan.start ? [['a', 0]] : []) : [['a', 0], ['b', task.space]];
    for (const [n, at] of first) {
      addEntity(world, { id: `stake:fisher:${n}`, keep: true, item: { kind: 'stake', size: 1, task: owner, zone: 'line', held: null, set: true, slot: at }, position: { x: l.x + at, y: l.y, z: l.z, facing: 0 }, look: 'stake-set' });
    }
    if (boat) {
      // The boat lies in the water by the pile: a press at the pile puts one stake into it. The pole
      // of the fisher (one gap long) lies on the bank at the start of the row: a press at the row lays
      // it along the row, one length at a time.
      const h = stakes.zone;
      // The east end of the boat stays one half block west of the pile (the boat grew to the west).
      const at = { x: h.x - 1 - (BOAT_LONG - 4), y: l.y, z: l.z };
      addEntity(world, { id: 'zone:boat', keep: true, zone: { id: 'boat', task: owner, rule: 'boat', accepts: 'stake', items: [], x: at.x, y: at.y, z: at.z, home: { x: at.x, z: at.z }, rect: { x0: at.x - 0.4, x1: at.x + BOAT_LONG + 0.4, z0: at.z - 1, z1: at.z + 1 } }, position: { x: at.x + BOAT_LONG / 2, y: at.y, z: at.z, facing: 0 } });
      // The boat and the pole are things that a tap chooses (fixed: the hands do not take them).
      const fixed = (kind, size) => ({ kind, size, task: owner, zone: null, held: null, set: true, fixed: true });
      addEntity(world, { id: 'boat:fisher', keep: true, item: fixed('boat', BOAT_LONG), position: { x: at.x, y: at.y + WATER_UP, z: at.z, facing: Math.PI / 2 }, look: 'skiff-long' });
      const px = l.x - plan.pole - 0.6;
      addEntity(world, { id: 'pole:fisher', keep: true, item: fixed('pole', plan.pole), position: { x: px, y: env.groundY(px / 2, (l.z - 3) / 2), z: l.z - 3, facing: Math.PI / 2 }, look: plan.form === 'half' ? `pole-${plan.pole}-half` : `pole-${plan.pole}` });
      Object.assign(tz.zone, { measured: 0, trip: null, near: 0 });
      tz.zone.tideStarted = true;
    }
    addEntity(world, { id: 'mark:fisher:end', keep: true, position: { x: l.x + length, y: l.y, z: l.z, facing: 0 }, look: 'end-mark' });
    addEntity(world, { id: 'tide:fisher', keep: true, position: { x: l.x, y: l.y, z: l.z, facing: 0 }, look: 'tide-0', tide: { length } });
    tz.zone.tide = { t: 0, every: task.tide ?? 80, phase: 'low', started: Boolean(tz.zone.tideStarted) };
    delete tz.zone.tideStarted;
    void line;
  } else if (def.task === 'basket') {
    // The basket of the level (#101): the number of each kind, and the numbers of its form.
    const plan = basketPlan(task, def.kinds, createRng(hashSeed(`${world.seed}:${def.id}:${level}:${world.tick}`)));
    tz.zone.plan = plan;
    def.kinds.forEach((kind, i) => {
      const at = P(def.places.beds[i]);
      const bed = heap(`bed-${kind}`, at, `herb-${kind}`, { cols: 4 });
      things(bed, `herb-${kind}`, Math.max(def.bed ?? 7, plan.need[kind] + 3));
      // A small sign with a picture of the herb at the far corner of the bed (#61).
      addEntity(world, { id: `sign:${def.id}:bed-${kind}`, keep: true, position: { x: at.x - 1, y: at.y, z: at.z - 1, facing: 0 }, look: `herb-sign-${kind}` });
    });
    const b = P(def.places.basket);
    // A basket of a number of bunches by fractions (grade 5) has a place for each bunch, in rows of
    // six, so that one half and one third are rows (GRID_ROW).
    const grid = plan.form === 'fraction' ? plan.n : null;
    const depth = grid ? Math.ceil(grid / GRID_ROW) * GRID_STEP : 1.6;
    addEntity(world, { id: 'zone:basket', keep: true, zone: { id: 'basket', task: owner, rule: 'basket', accepts: def.kinds.map((k) => `herb-${k}`), kinds: def.kinds, each: plan.each ?? null, need: plan.need, grid, items: [], x: b.x, y: b.y, z: b.z, rect: rect(b, 3 * BASKET_PART, depth) }, position: { x: b.x + 1.5 * BASKET_PART, y: b.y, z: b.z - 1.5, facing: 0 } });
    addEntity(world, { id: 'basket:healer', keep: true, position: { x: b.x, y: b.y, z: b.z, facing: 0 }, look: grid ? `basket-grid-${grid}` : 'basket' });
    // Each part of the basket has the picture of its herb on the back wall (#61); a basket of places
    // has no parts.
    if (!grid) def.kinds.forEach((kind, k) => addEntity(world, { id: `sign:${def.id}:basket-${kind}`, keep: true, position: { x: b.x + (k + 0.5) * BASKET_PART, y: b.y, z: b.z - 0.1, facing: 0 }, look: `herb-tag-${kind}` }));
    // Grade 3: one dose of the recipe lies on a leaf beside the basket, so that the recipe is seen
    // as things. Grade 4: a model basket of two doses, and two empty leaves: the child can deal its
    // bunches onto the leaves (a press at a leaf puts one), and one leaf is one dose.
    const side = { x: b.x - 4.2, z: b.z + 0.6 };
    if (plan.form === 'doses') {
      addEntity(world, { id: `leaf:${def.id}:dose`, keep: true, position: { x: side.x, y: b.y, z: side.z, facing: 0 }, look: 'herb-leaf' });
      layDose(world, def, plan.recipe, side, b.y, 'dose');
    } else if (plan.form === 'model') {
      // The model basket is a thing of its own (#108: the child could not tell the model from the
      // basket of the healer): on a mat of its own with its two leaves, in a row, on free ground
      // away from the basket.
      const avoid = world.entities.filter((e) => e.position && e !== tz && (e.item?.task === owner || e.zone?.task === owner || e.id.startsWith(`sign:${def.id}:`))).flatMap((e) => {
        const r = e.zone?.rect;
        return r ? [{ x: r.x0, z: r.z0 }, { x: r.x1, z: r.z0 }, { x: r.x0, z: r.z1 }, { x: r.x1, z: r.z1 }] : [{ x: e.position.x, z: e.position.z }];
      });
      const g = modelSpot(b, env, avoid);
      addEntity(world, { id: `mat:${def.id}:model`, keep: true, position: { x: g.x + MODEL_MAT_X, y: b.y, z: g.z, facing: 0 }, look: 'model-mat' });
      const model = heap('model', { x: g.x - 3.4, y: b.y, z: g.z - 0.6 }, def.kinds.map((k) => `herb-${k}`), { cols: 6, step: 0.5 });
      for (const k of def.kinds) {
        for (let i = 0; i < plan.recipe[k] * MODEL_DOSES; i++) {
          const id = `herb-${k}:model:${tz.zone.made++}`;
          addEntity(world, { id, keep: true, item: { kind: `herb-${k}`, size: 1, task: owner, zone: 'model', home: 'model', held: null, set: false, model: true }, position: { ...model.position }, look: `herb-${k}` });
          model.zone.items.push(id);
        }
      }
      model.zone.model = true;
      packHeap(world, model.zone);
      addEntity(world, { id: `basket:${def.id}:model`, keep: true, position: { x: g.x - 3.8, y: b.y, z: g.z - 1.0, facing: 0 }, look: 'basket-small' });
      for (let j = 0; j < MODEL_DOSES; j++) {
        // A leaf is one dose, big enough to see and to tap on a phone (#125: "it is tiny on the
        // screen"): about 60 by 45 pixels in the frame of the task.
        const at = { x: g.x + LEAF.first + j * LEAF.step, y: b.y, z: g.z };
        addEntity(world, { id: `zone:leaf-${j}`, keep: true, zone: { id: `leaf-${j}`, task: owner, rule: 'leaf', accepts: def.kinds.map((k) => `herb-${k}`), kinds: def.kinds, items: [], x: at.x, y: at.y, z: at.z, rect: { x0: at.x - LEAF.w / 2, x1: at.x + LEAF.w / 2, z0: at.z - LEAF.d / 2, z1: at.z + LEAF.d / 2 } }, position: { x: at.x, y: at.y, z: at.z + LEAF.d / 2 + 0.3, facing: 0 } });
        addEntity(world, { id: `leaf:${def.id}:${j}`, keep: true, position: { x: at.x, y: at.y, z: at.z, facing: 0 }, look: 'herb-leaf' });
      }
    }
  } else if (def.task === 'feed') {
    // Trays of 3 and 5 bowls on the path of the paddies, and the pot in front of the house of Gióng.
    const trays = heap('trays', P(def.places.trays), 'bowls', { cols: 3, step: 1.6 });
    for (const [size, n] of Object.entries(def.trays)) for (let i = 0; i < n; i++) addTray(world, trays.zone, Number(size), owner, tz, def.pace);
    packHeap(world, trays.zone);
    const p = P(def.places.pot);
    addEntity(world, { id: 'zone:pot', keep: true, zone: { id: 'pot', task: owner, rule: 'feed', accepts: 'bowls', items: [], x: p.x, y: p.y, z: p.z, rect: rect(p, 2, 2) }, position: { x: p.x + 1, y: p.y, z: p.z + 2.5, facing: 0 } });
    addEntity(world, { id: 'pot:rice', keep: true, position: { x: p.x, y: p.y, z: p.z, facing: 0 }, look: 'rice-pot-0' });
    Object.assign(tz.zone, { ones: 0, heads: 0, group: [], start: 0 });
  } else if (def.task === 'share') {
    // Behind the wall: the pile, and a row of three mats across the road, with the friends
    // behind their mats (the basket of the hero, Nghé, and Gióng).
    const gy = (x, z) => env.groundY(x / 2, z / 2);
    const back = { x: -def.dir.x, z: -def.dir.z };
    const side = { x: -def.dir.z, z: def.dir.x };
    const pt = (b, s) => { const x = def.at.x + back.x * b + side.x * s; const z = def.at.z + back.z * b + side.z * s; return { x, y: gy(x, z), z }; };
    const loot = pt(3, 0);
    // The row of the mats lies on open, level ground (#167: at Trâu Sơn two mats lay in the paddies
    // and only the mat of Nghé showed): the place nearest to the pile, across the road or along it,
    // where each mat and the place of its friend are dry ground and level with the pile. A row has
    // the axis of the mats (u) and the side of the friends (v), half blocks from a middle (c).
    const open = (q) => {
      const g = env.groundAt?.(q.x, q.z);
      const y = gy(q.x, q.z);
      return g !== 'field' && g !== 'water' && g !== 'shallow' && !env.isBlocked?.(Math.floor(q.x / 2), Math.floor(q.z / 2)) && Math.abs(y - loot.y) < 0.6;
    };
    const at = (c, u, v, a, b) => ({ x: c.x + u.x * a + v.x * b, z: c.z + u.z * a + v.z * b });
    const corners = [[0, 0], [SHARE_MAT, SHARE_MAT], [-SHARE_MAT, SHARE_MAT], [SHARE_MAT, -SHARE_MAT], [-SHARE_MAT, -SHARE_MAT]];
    // The pile lies at least two mats away from the nearest mat (#177).
    const clear = (q) => Math.hypot(q.x - loot.x, q.z - loot.z) >= SHARE_PILE;
    const fits = (c, u, v) => def.who.every((_, i) => corners.every(([a, b]) => open(at(c, u, v, (i - 1) * SHARE_GAP + a, b))) && open(at(c, u, v, (i - 1) * SHARE_GAP, def.who[i] === 'giong' ? SHARE_BACK_BIG : SHARE_BACK)) && clear(at(c, u, v, (i - 1) * SHARE_GAP, 0)));
    // The friends sit behind the mats, away from the camera (#196: Gióng sat in front of his mat, and
    // his sacks did not show): a row with the friends in front comes last. def.az: the turn of the view
    // now (after a raid, the view can have another turn).
    const az = def.az ?? Math.PI / 4;
    const front = (v) => (v.x * Math.sin(az) + v.z * Math.cos(az) > 0 ? SHARE_FRONT : 0);
    const rows = [];
    for (let b = -12; b <= 30; b += 1) {
      for (let o = -30; o <= 30; o += 1) {
        const c = pt(b, o);
        const d = Math.hypot(b - 13, o);
        for (const s of [1, -1]) {
          const across = { x: back.x * s, z: back.z * s };
          const along = { x: side.x * s, z: side.z * s };
          rows.push({ c, u: side, v: across, d: d + front(across) }, { c, u: back, v: along, d: d + 0.5 + front(along) });
        }
      }
    }
    rows.sort((p, q) => p.d - q.d);
    const row = rows.find((r) => fits(r.c, r.u, r.v)) ?? { c: pt(13, 0), u: side, v: back };
    // The pile lies behind the wall. When the open ground for the mats is far from there, the pile lies
    // at the mats (#196: at Trâu Sơn the pile was 13 cells from them, so on a phone the view showed the
    // mats very small): the nearest open place to the wall that is not on a mat or on a friend.
    if (Math.hypot(row.c.x - loot.x, row.c.z - loot.z) > SHARE_FAR) {
      const seats = def.who.map((who, i) => at(row.c, row.u, row.v, (i - 1) * SHARE_GAP, SHARE_BACK_BIG));
      const mats = def.who.map((_, i) => at(row.c, row.u, row.v, (i - 1) * SHARE_GAP, 0));
      const from = (q, r) => Math.hypot(q.x - r.x, q.z - r.z);
      let best = null;
      for (let a = -SHARE_FAR; a <= SHARE_FAR; a += 1) {
        for (let b = -SHARE_FAR; b <= 0; b += 1) {
          const q = at(row.c, row.u, row.v, a, b);
          if (from(q, row.c) > SHARE_FAR || mats.some((m) => from(q, m) < SHARE_PILE - 2) || seats.some((m) => from(q, m) < SHARE_PILE - 2)) continue;
          if (!corners.every(([i, j]) => open(at(q, row.u, row.v, i, j)))) continue;
          if (!best || from(q, loot) < from(best, loot)) best = q;
        }
      }
      if (best) Object.assign(loot, { x: best.x, y: gy(best.x, best.z), z: best.z });
    }
    const pile = heap('loot', loot, 'sack', { cols: 4, step: 1.1 });
    things(pile, 'sack', def.loot);
    // The mats lie SHARE_GAP half blocks apart, and each friend stands behind the mat: no figure
    // stands on a mat (#138: "Gióng is so big, he blocks the trays."). Gióng sits behind his mat too
    // (#196), a little farther back.
    const place = (q) => ({ x: q.x, y: gy(q.x, q.z), z: q.z });
    def.who.forEach((who, i) => {
      const m = place(at(row.c, row.u, row.v, (i - 1) * SHARE_GAP, 0));
      const edge = SHARE_MAT;
      addEntity(world, { id: `zone:share-${who}`, keep: true, zone: { id: `share-${who}`, task: owner, rule: 'share', accepts: 'sack', who, items: [], x: m.x, y: m.y, z: m.z, rect: { x0: m.x - edge, x1: m.x + edge, z0: m.z - edge, z1: m.z + edge } }, position: { x: m.x - row.v.x * 2, y: m.y, z: m.z - row.v.z * 2, facing: 0 } });
      addEntity(world, { id: `mat:share-${who}`, keep: true, position: { x: m.x, y: m.y, z: m.z, facing: 0 }, look: 'share-mat' });
      // A friend stands behind the mat; where the ground there is not level with the mat (a paddy),
      // in front of it.
      const behind = place(at(row.c, row.u, row.v, (i - 1) * SHARE_GAP, who === 'giong' ? SHARE_BACK_BIG : SHARE_BACK));
      const by = open(behind) ? behind : place(at(row.c, row.u, row.v, (i - 1) * SHARE_GAP, -SHARE_BACK));
      const face = Math.atan2(m.x - by.x, m.z - by.z);
      if (who === 'hero') addEntity(world, { id: 'by:share-hero', keep: true, position: { ...by, facing: face }, look: 'basket-low' });
      // The Gióng who rides with the hero goes to his mat (#146: "there are two big guys with red
      // headbands now"): the zone keeps the place, and the work adds no second figure.
      getEntity(world, `zone:share-${who}`).zone.by = { x: by.x, y: by.y, z: by.z, facing: face };
      // Gióng sits behind his mat (#177: standing, he was as tall as the screen over the mats).
      if (who === 'giong' && !env.rider?.()) addEntity(world, { id: 'by:share-giong', keep: true, act: 'sit', position: { ...by, facing: face }, look: 'giong-hero' });
      const friend = friendOf(world);
      if (who === 'nghe' && friend) friend.follow.goal = { x: by.x, z: by.z, face };
    });
    Object.assign(tz.zone, { loot: def.loot, who: def.who, settled: null, leave: null, face: Math.atan2(-row.v.x, -row.v.z) });
  } else if (def.task === 'exact') {
    // A small event of the day: the things of sizes on a pile (or a lost duck alone at each of its
    // places), and the place where they go. The things that are there from the start (the ducks
    // that did not run away) are set.
    const at = (p) => ({ x: p.x, y: env.groundY(p.x / 2, p.z / 2), z: p.z });
    const add = (zone, size, extra = {}, look = def.thing === 'duck' ? 'duck' : `${def.thing}-${size}`) => {
      const id = `${def.thing}:${def.id}:${tz.zone.made++}`;
      addEntity(world, { id, keep: true, item: { kind: def.thing, size, task: owner, zone: zone.zone.id, home: zone.zone.id, held: null, set: false, ...extra }, position: { x: zone.zone.x, y: zone.zone.y, z: zone.zone.z, facing: 0 }, look });
      zone.zone.items.push(id);
      return id;
    };
    // The things of another owner (ducks of another farm) at their own yard: they count on the
    // place too, and too many go back there.
    (def.at.strays ?? []).forEach((p, k) => {
      const h = heap(`${def.id}-stray-${k}`, at(p), def.thing, { cols: 1 });
      add(h, 1, { stray: true }, def.strayLook);
      packHeap(world, h.zone);
    });
    if (def.lost) {
      def.at.lost.forEach((p, k) => {
        const h = heap(`${def.id}-lost-${k}`, at(p), def.thing, { cols: 1 });
        // A place of a lost thing: the area of the task holds it (#113).
        h.zone.lost = true;
        add(h, def.pile[k] ?? 1);
        packHeap(world, h.zone);
      });
    } else {
      // The pile lies in the middle of its free cells (three by three).
      const p = at({ x: def.at.pile.x - 1, z: def.at.pile.z - 1 });
      // Each thing lies on the ground below it (#230: two trays were inside the ground).
      const pile = heap(`${def.id}-pile`, p, def.thing, { cols: 3, step: 1, ys: def.pile.map((_, i) => at({ x: p.x + (i % 3), z: p.z + Math.floor(i / 3) }).y) });
      for (const size of def.pile) add(pile, size);
      packHeap(world, pile.zone);
    }
    // The hole of a cart in the mud is in front of the wheel, toward the camera, and its stones lie
    // in one row across the view, a space between two stones (#147: "I dont see the stone. Did it
    // go in the hole?"): a child counts them on the screen. Under the cart they were hidden.
    const az = env.view?.();
    const row = def.target === 'mud' && Number.isFinite(az) ? { x: Math.cos(az), z: -Math.sin(az) } : null;
    const t = row ? at({ x: def.at.target.x + Math.sin(az) * HOLE_OUT, z: def.at.target.z + Math.cos(az) * HOLE_OUT }) : at(def.at.target);
    const place = addEntity(world, { id: `zone:${def.id}-place`, keep: true, zone: { id: `${def.id}-place`, task: owner, rule: 'exact', accepts: def.thing, items: [], x: t.x, y: t.y, z: t.z, rect: { x0: t.x - (row ? ROW_HALF : 2.5), x1: t.x + (row ? ROW_HALF : 2.5), z0: t.z - (row ? ROW_HALF : 2.5), z1: t.z + (row ? ROW_HALF : 2.5) }, ...(row ? { row } : {}) }, position: { x: t.x, y: t.y, z: t.z + 2.5, facing: 0 } });
    // The hole of the cart has a pit for each stone, along the row (facing: the row is its x); the
    // ditch of the flood is dry at the start, and its water rises with each bucket (#191).
    addEntity(world, { id: `mark:${def.id}`, keep: true, position: { ...t, facing: row ? az : 0 }, look: row ? `mud-hole-${def.need}` : def.target === 'ditch' ? 'ditch-0' : def.target });
    for (let i = 0; i < (def.keep ?? 0); i++) add(place, 1, { set: true, fixed: true });
    packExact(world, place.zone);
    // The goods of a seller (barter) lie on her tray, for all to see: in front of her, beside the
    // mat (def.at.wares, #42), or else on her side of the mat.
    if (def.give) {
      const [goods, n] = Object.entries(def.give)[0];
      const w = def.at.wares ? at(def.at.wares) : { x: t.x, y: t.y, z: t.z - 3.5 };
      addEntity(world, { id: `wares:${def.id}`, keep: true, position: { x: w.x, y: w.y, z: w.z, facing: 0 }, look: `wares-${goods}-${n}` });
    }
    Object.assign(tz.zone, { work: { id: def.id, skill: def.skill, level: def.level, need: def.need }, need: def.need, day: def.day, event: def.event, give: def.give ?? null });
  } else if (def.task === 'slash') {
    const c = P(def.places.clump);
    Object.assign(tz.zone, { clump: { x: c.x, y: c.y, z: c.z }, pieces: Array(task.parts).fill(null) });
    for (let i = 0; i < task.parts; i++) addCulm(world, tz, task, i);
    // The sample staff of the woodcutter stands at the head of the row: each staff must be as long
    // as it, so that the child looks at the rings (#54: two quick taps cut two equal short staffs).
    if (task.length) addEntity(world, { id: 'sample:staffs', keep: true, item: { kind: 'stump', size: task.length, slot: -1, task: owner, zone: null, held: null, set: true, fixed: true }, position: { x: c.x, y: c.y, z: c.z + CULM_STEP, facing: 0 }, look: `stump-${task.length}` });
  } else if (def.task === 'cut') {
    const s = P(def.places.stem);
    // The stem of the level (#102): equal pieces, or parts of the stem.
    const plan = stemPlan(task, createRng(hashSeed(`${world.seed}:${def.id}:${level}:${world.tick}`)));
    tz.zone.plan = plan;
    const length = plan.length;
    tz.zone.stem = { x: s.x, y: s.y, z: s.z, length };
    tz.zone.marks = [];
    // The stem is solid: the hero stands beside it, never on it (#75: the body covered the ring of
    // the mark).
    addEntity(world, { id: 'stem:woodcutter', keep: true, item: { kind: 'stem', size: length, task: owner, zone: null, held: null, set: true, fixed: true }, position: { x: s.x, y: s.y, z: s.z, facing: Math.PI / 2 }, look: `stem-${length}`, solid: { rect: { x0: s.x - 0.2, x1: s.x + length + 0.2, z0: s.z - 0.6, z1: s.z + 0.6 } } });
    // The things of the first lines, one new word at a time (#75): a stick of chalk on the ground at
    // the start of the stem, and a sample of equal pieces of a short stick (another thing, not this
    // stem), one piece for each part, side by side. The sample lies by the far end of the stem, away
    // from the woodcutter and the hero who talks to him (#91: it lay under them, and a child did not
    // see "như thế này").
    addEntity(world, { id: 'tool:woodcutter:chalk', keep: true, position: { x: s.x - 1.2, y: s.y, z: s.z + 2.2, facing: 0.4 }, look: 'chalk-stick' });
    // A stem of parts (#102) has no sample: the woodcutter names the part in words.
    if (plan.form === 'equal') for (let i = 0; i < task.parts; i++) addEntity(world, { id: `sample:woodcutter:${i}`, keep: true, position: { x: s.x + length - 3, y: s.y, z: s.z + 2.2 + i * 1.3, facing: Math.PI / 2 }, look: 'piece-2' });
    // In a practice the wood pile is next to the end of the stem, so that a round is the math and
    // not a long walk to the bridge (#48).
    const w = opts.practice ? { x: s.x + length + PILE_GAP, y: env.groundY((s.x + length + PILE_GAP) / 2, s.z / 2), z: s.z } : P(def.places.pile);
    addEntity(world, { id: 'zone:woodpile', keep: true, zone: { id: 'woodpile', task: owner, rule: 'woodpile', accepts: 'sticks', items: [], x: w.x, y: w.y, z: w.z, rect: rect(w, 3, 2) }, position: { x: w.x + 1, y: w.y, z: w.z + 2, facing: 0 } });
    if (!getEntity(world, 'pile:woodcutter')) addEntity(world, { id: 'pile:woodcutter', keep: true, position: { x: w.x, y: w.y, z: w.z, facing: 0 }, look: 'woodpile' });
  }
  // The point of each place of the task is the middle of its rect (the button and the light aim
  // there), and the hero stands at the old point (stand) to work there (#47).
  for (const z of query(world, 'zone')) {
    const r = z.zone.rect;
    if (z.zone.task !== owner || !r || z.zone.stand) continue;
    z.zone.stand = { x: z.position.x, z: z.position.z };
    z.position = { ...z.position, x: (r.x0 + r.x1) / 2, z: (r.z0 + r.z1) / 2 };
  }
  return tz;
}

// Take away the things of a trial, so that a new round of a practice starts with new things: its
// zones, its things, and the things that only show it (the mat, the trough, the marks, the bundles).
// A person and the friend stay. A hand that held a thing of the trial is empty.
export function clearTrial(world, id) {
  const owner = `trial-${id}`;
  const shows = (e) => !e.item && !e.zone && !e.person && !e.follow && !e.control && String(e.id).split(':')[1] === id;
  for (const e of [...world.entities]) {
    if (e.id === `zone:${owner}` || e.item?.task === owner || e.zone?.task === owner || shows(e)) removeEntity(world, e.id);
  }
  for (const e of query(world, 'hands')) {
    if (e.hands.holds && !getEntity(world, e.hands.holds)) {
      e.hands.holds = null;
      delete e.carry;
    }
  }
}

// A tray of bowls of rice (3 or 5) in the heap on the path of the paddies. pace: the speed factor
// of the walk with a tray of each size (a tray of five is heavy).
function addTray(world, zone, size, owner, tz, pace = {}) {
  const id = `bowls:${size}:${tz.zone.made++}`;
  addEntity(world, { id, keep: true, item: { kind: 'bowls', size, pace: pace?.[size] ?? 1, task: owner, zone: zone.id, home: zone.id, held: null, set: false }, position: { x: zone.x, y: zone.y, z: zone.z, facing: 0 }, look: `bowls-${size}` });
  zone.items.push(id);
}

// The things of a heap lie close together in a small grid (rods, ore, stakes, herbs).
export function packHeap(world, zone) {
  const step = zone.step ?? 1;
  zone.items.forEach((id, i) => {
    const e = getEntity(world, id);
    if (!e) return;
    const col = i % (zone.cols ?? 4);
    const row = Math.floor(i / (zone.cols ?? 4));
    e.position = { x: zone.x + col * step, y: zone.ys?.[i] ?? zone.y, z: zone.z + row * step, facing: e.item.kind === 'rod' ? ((i * 7) % 5) * 0.3 : 0 };
  });
}

// The rods on the mat lie in rows of five, with a space between two rods: a full row is five, and
// two full rows are ten (#61). A child sees how many in a known pattern, as in a frame of ten. The
// rods over ten (a wrong tie) lie outside the frame, beside it.
export const MAT_ROW = 5;
export const MAT_GAP = 1.0; // half blocks from the middle of a rod to the next one
export const MAT_ROW_GAP = 1.8; // half blocks from a row of rods to the next one
export const MAT_TEN = 10; // the places of the frame
export const MAT_FRAME = MAT_ROW * MAT_GAP; // half blocks: the length of the frame of ten
const MAT_SIDE = MAT_FRAME + 0.9; // half blocks from the start of the mat: the rods over ten
const MAT_SIDE_GAP = 1.0;
const MAT_Z = 0.7; // half blocks from the north edge of the mat to the middle of the first row
// The large mat of K and grade 1 (MAT_BIG, #241): the stick lies at the
// right of its place, so that the number of the place shows at the left of it.
export const BIG_WIDE = 8.4; // half blocks: the length of the large mat, with the place of the sticks over ten
const BIG_OVER = { x: 7.9, z: 0.9, step: 1.1 }; // the sticks over ten lie across, one under the other
const BIG_HEAP = { x: 5.8, z: 6.4 }; // the heap from the corner of the large mat: under it, so that both are near on a phone held upright
const BIG_ARM = 5; // half blocks over REACH: the child stands beside the large mat and takes each stick from there, with no step between two sticks
const BIG_SIDE = -0.36; // half blocks from the middle of a place to its stick
const NUM_SIDE = 0.26; // half blocks from the middle of a place to its number: on the side of the camera, so that no stick covers it
// The place of the rod i on the mat: two rows of five (a frame of ten, #69), and the rods over ten
// outside the frame, beside it, in two columns (#87, #98: the rods looked stacked, and a child could
// not count them). Between two rods there is a space wider than a rod.
export function matSlot(zone, i) {
  const big = zone.big ?? 1;
  const side = big > 1 ? BIG_SIDE : 0;
  if (i >= MAT_TEN) {
    const k = i - MAT_TEN;
    if (big > 1) return { x: zone.x + BIG_OVER.x, z: zone.z + BIG_OVER.z + k * BIG_OVER.step, facing: Math.PI / 2 };
    return { x: zone.x + MAT_SIDE + (k % 2) * MAT_SIDE_GAP, z: zone.z + MAT_Z + Math.floor(k / 2) * MAT_ROW_GAP };
  }
  return { x: zone.x + (MAT_GAP / 2 + (i % MAT_ROW) * MAT_GAP) * big + side, z: zone.z + (MAT_Z + Math.floor(i / MAT_ROW) * MAT_ROW_GAP) * big };
}
// The numbers on the large mat (#241): one at each place where a stick lies now, [{ x, y, z, n }] (half blocks). The picture
// draws them (src/render/folk3d.js), so the numbers are the count of the sticks that one sees.
export function matNumbers(world) {
  const zone = zoneEnt(world, 'mat')?.zone;
  if (!zone?.big || zone.big <= 1) return [];
  return zone.items.slice(0, MAT_TEN).map((id, i) => {
    const p = matSlot(zone, i);
    return { x: p.x - BIG_SIDE + NUM_SIDE, y: zone.y + 0.2, z: p.z + 0.15, n: i + 1 };
  });
}
function packMat(world, zone) {
  zone.items.forEach((id, i) => {
    const e = getEntity(world, id);
    const p = matSlot(zone, i);
    if (e) e.position = { x: p.x, y: zone.y + 0.15, z: p.z, facing: p.facing ?? 0 };
  });
}

// The things in the basket, by kind: one part of the basket for each kind.
// The basket of the healer has three parts, BASKET_PART half blocks wide, one for each kind. The
// bunches stand up in a row in their part, so that each bunch shows from the camera (#61).
export const BASKET_PART = 1.6;
// A basket of places (grade 5, #101): rows of GRID_ROW places, GRID_STEP half blocks apart. The
// bunches fill the places in the order of the kinds of one half, one third, and the rest.
export const GRID_ROW = 6;
export const GRID_STEP = 0.8;
export const gridAt = (zone, i) => ({ x: zone.x + 0.4 + (i % GRID_ROW) * GRID_STEP, z: zone.z + 0.4 + Math.floor(i / GRID_ROW) * GRID_STEP });
function packBasket(world, zone) {
  if (zone.grid) {
    const order = [...zone.kinds].reverse();
    const list = zone.items.map((id) => getEntity(world, id)).filter((e) => e && !e.item.set)
      .sort((a, b) => order.indexOf(a.item.kind.slice(5)) - order.indexOf(b.item.kind.slice(5)));
    list.forEach((e, i) => {
      const p = gridAt(zone, i);
      e.position = { x: p.x, y: zone.y + BASKET_FLOOR, z: p.z, facing: 0 };
    });
    return;
  }
  const n = {};
  for (const id of zone.items) {
    const e = getEntity(world, id);
    if (!e || e.item.set) continue;
    const k = zone.kinds.indexOf(e.item.kind.slice(5));
    const i = (n[k] = (n[k] ?? -1) + 1);
    // Rows of five, so that a child counts the bunches by fives on the screen (#160: "I can't count
    // them, it's too small"; #101 had rows of five only for more than eight).
    const cols = 5;
    const step = 0.27;
    e.position = { x: zone.x + 0.3 + k * BASKET_PART + (i % cols) * step, y: zone.y + BASKET_FLOOR, z: zone.z + 0.45 + Math.floor(i / cols) * (cols === 5 ? 0.42 : 0.6), facing: 0 };
  }
}

// A dose of the recipe as things on a leaf (#101): each kind in its row, the bunches side by side.
// They only show the recipe: no tap takes them.
function layDose(world, def, recipe, at, y, tag) {
  def.kinds.forEach((k, row) => {
    for (let i = 0; i < recipe[k]; i++) addEntity(world, { id: `${tag}:${def.id}:${k}:${i}`, keep: true, position: { x: at.x - 0.6 + i * 0.45, y: y + 0.05, z: at.z - 0.45 + row * 0.45, facing: 0 }, look: `herb-${k}` });
  });
}
// Bundles of ten (or big bundles of a hundred) on a heap of the teacher (#101). The number of rods
// of a thing is its value; its size stays one (the size of a thing is its length on the ground).
const VALUE_OF = { rod: 1, rodbundle: 10, bigbundle: 100 };
const LOOK_OF = { rod: 'rod', rodbundle: 'rod-bundle', bigbundle: 'rod-bigbundle' };
function addRods(world, zone, kind, n, owner, tz) {
  for (let i = 0; i < n; i++) {
    const id = `${kind}:scholar:${tz.zone.made++}`;
    addEntity(world, { id, keep: true, item: { kind, size: 1, value: VALUE_OF[kind], task: owner, zone: zone.id, home: zone.id, held: null, set: false }, position: { x: zone.x, y: zone.y, z: zone.z, facing: 0 }, look: LOOK_OF[kind] });
    zone.items.push(id);
  }
  packHeap(world, zone);
}
// A desk of a pupil, the box, or the table of the teacher (#101): a place for bundles and rods.
export const DESK_STEP = 3.2;
// The middle of the group of the model basket of the healer and its two leaves (#108): on free
// ground west, south, or east of the basket of the healer, away from the beds and the basket, with room for the hero to stand at each
// of them (a group in front of a bed stopped the walk to the bed). The group is about 10 half
// blocks long (the model, then the two leaves) and 3 deep. Avoid: the points of the things of the
// task (the bunches of the beds, the corners of the basket).
export const MODEL_ROOM = 2;
// The leaves of the model (half blocks): the size of a leaf, the gap between two bunches on it, and
// the place of the first leaf and of the next from the middle of the group.
// A leaf is one pack of the model, at least 60 points wide on a phone (#178).
export const LEAF = Object.freeze({ w: 5.0, d: 3.6, gap: 1.0, first: 1.7, step: 5.6 });
const MODEL_MAT_X = 2.4; // the middle of the mat of the model from the middle of the group
export function modelSpot(basket, env, avoid = []) {
  const free = (p) => {
    const box = { x0: p.x - 5.6, x1: p.x + LEAF.first + LEAF.step + LEAF.w / 2 + 0.6, z0: p.z - LEAF.d / 2 - 0.6, z1: p.z + LEAF.d / 2 + 0.6 };
    for (let x = box.x0; x <= box.x1; x += 1) for (let z = box.z0; z <= box.z1; z += 1) if (env?.isBlocked?.(Math.floor(x / 2), Math.floor(z / 2))) return false;
    return !avoid.some((a) => a.x > box.x0 - MODEL_ROOM && a.x < box.x1 + MODEL_ROOM && a.z > box.z0 - MODEL_ROOM && a.z < box.z1 + MODEL_ROOM);
  };
  const spots = [
    // Beside the basket of the child first (#178: the model was far at the left of the view).
    ...[0, 2, 5].map((d) => ({ x: basket.x + 3 * BASKET_PART + 6.2 + d, z: basket.z + 0.6 })),
    ...[0, 2, 5].map((d) => ({ x: basket.x - 10.5 - d, z: basket.z + 0.6 })),
    ...[6, 8].map((d) => ({ x: basket.x + 1, z: basket.z + d })),
  ];
  return spots.find(free) ?? { x: basket.x - 4.2, z: basket.z + 1.8 };
}
// The colors of the mats of the desks (#107), in order.
export const DESK_COLORS = ['red', 'blue', 'yellow', 'green', 'white'];
// The places of k desks around a heap (heap: its zone; x, z, and 8 columns 0.7 apart), each at most
// 3 cells from it, with a lane of about two cells between a desk and the heap, so that a walk goes
// between them: a column of three west of the heap, then a row south of it and a row north of it.
// A place on a blocked cell, or on another place (avoid: rects), is not used.
const DESK_OUT = 5; // half blocks from the edge of the heap to the middle of a desk
export function deskSpots(heap, k, env, avoid = []) {
  const x0 = heap.x;
  const x1 = heap.x + 7 * 0.7;
  const spots = [
    { x: x0 - DESK_OUT, z: heap.z }, { x: x0 - DESK_OUT, z: heap.z - DESK_STEP }, { x: x0 - DESK_OUT, z: heap.z + DESK_STEP },
    { x: x0 + 0.8, z: heap.z + DESK_OUT + 0.7 }, { x: x1 - 0.8, z: heap.z + DESK_OUT + 0.7 }, { x: x0 + 0.8, z: heap.z - DESK_OUT }, { x: x1 - 0.8, z: heap.z - DESK_OUT },
  ];
  const free = (p) => {
    for (const [dx, dz] of [[-1.2, -1.2], [1.2, -1.2], [-1.2, 1.2], [1.2, 1.2], [0, 0]]) {
      if (env?.isBlocked?.(Math.floor((p.x + dx) / 2), Math.floor((p.z + dz) / 2))) return false;
    }
    return !avoid.some((r) => p.x + 1.2 > r.x0 && p.x - 1.2 < r.x1 && p.z + 1.2 > r.z0 && p.z - 1.2 < r.z1);
  };
  const out = spots.filter(free);
  // Too few free places: the places in order, so that each desk is there.
  for (const p of spots) if (out.length < k && !out.includes(p)) out.push(p);
  return out.slice(0, k);
}
function addDesk(world, id, at, accepts, owner, look, half = { x: 1.2, z: 1.2 }) {
  addEntity(world, { id: `zone:${id}`, keep: true, zone: { id, task: owner, rule: 'desk', accepts, items: [], x: at.x, y: at.y, z: at.z, rect: { x0: at.x - half.x, x1: at.x + half.x, z0: at.z - half.z, z1: at.z + half.z } }, position: { x: at.x, y: at.y, z: at.z + half.z + 0.6, facing: 0 } });
  addEntity(world, { id: `${look}:scholar:${id}`, keep: true, position: { x: at.x, y: at.y, z: at.z, facing: 0 }, look });
}
// The table of grade 5 has a row for each kind, so that a child sees each thing and the parts of the
// number (#9: the things lay half inside each other, and nine bundles went over the edge into the
// heap): the big bundles at the back, the bundles in two rows of five, and the rods in front.
export const TABLE = { wide: 4.8, deep: 6.6 }; // half blocks
const TABLE_ROWS = { 100: { z: -2.3, x: -1.4, step: 1.8 }, 10: { z: -0.55, x: -1.8, step: 0.9 }, 1: { z: 2.55, x: -2.05, step: 0.45 } };
const TENS_DEEP = 1.6; // half blocks from a row of bundles to the next one
function packTable(world, zone) {
  const n = {};
  for (const id of zone.items) {
    const e = getEntity(world, id);
    if (!e) continue;
    const value = e.item.value ?? 1;
    const row = TABLE_ROWS[value];
    const i = n[value] ?? 0;
    n[value] = i + 1;
    const second = value === 10 && i >= 5 ? 1 : 0;
    e.position = { x: zone.x + row.x + (i - second * 5) * row.step, y: zone.y + 0.1, z: zone.z + row.z + second * TENS_DEEP, facing: 0 };
  }
}
// The things on a desk: the bundles in a row, and the rods in rows of five.
function packDesk(world, zone) {
  if (zone.id === 'table') {
    packTable(world, zone);
    return;
  }
  const list = zone.items.map((id) => getEntity(world, id)).filter(Boolean).sort((a, b) => (b.item.value ?? 1) - (a.item.value ?? 1));
  let big = 0;
  let rod = 0;
  for (const e of list) {
    if ((e.item.value ?? 1) >= 10) {
      e.position = { x: zone.x - 0.9 + big * 0.6, y: zone.y + 0.1, z: zone.z - 0.5, facing: Math.PI / 2 };
      big += 1;
    } else {
      e.position = { x: zone.x - 0.9 + (rod % 5) * 0.45, y: zone.y + 0.1, z: zone.z + 0.3 + Math.floor(rod / 5) * 0.5, facing: 0 };
      rod += 1;
    }
  }
}
// The sum of the sizes of the things of a zone (bundles count ten, big bundles a hundred).
const sizeSum = (world, zone) => (zone?.items ?? []).reduce((a, id) => a + (getEntity(world, id)?.item.value ?? getEntity(world, id)?.item.size ?? 0), 0);

// The bands that the child took lie in a row beside the mat (#101).
export const BAND_STEP = 0.9;
// The stakes in the boat of the fisher stand upright in a row along the boat, as far apart as the
// boat lets them (#119: they lay flat in two layers, and on a phone they were one grey thing; a
// girl of grade 5 counted the sounds), and go with it.
export const RACK_STEP = 0.9; // half blocks between two stakes in the boat, at most
function packBoat(world, zone) {
  const boat = getEntity(world, 'boat:fisher');
  const at = boat?.position ?? { x: zone.x, y: zone.y, z: zone.z };
  const n = zone.items.length;
  const step = n > 1 ? Math.min(RACK_STEP, (BOAT_LONG - 0.6) / (n - 1)) : 0;
  const from = at.x + BOAT_LONG / 2 - (step * (n - 1)) / 2;
  zone.items.forEach((id, i) => {
    const e = getEntity(world, id);
    if (!e) return;
    e.position = { x: from + i * step, y: at.y + 0.2, z: at.z, facing: 0 };
    e.look = 'stake-rack';
  });
}
function packBandRow(world, zone) {
  zone.items.forEach((id, i) => {
    const e = getEntity(world, id);
    if (e) e.position = { x: zone.x + i * BAND_STEP, y: zone.y, z: zone.z, facing: 0 };
  });
}
// The bunches on a leaf of the model (#101): each kind in its row.
function packLeaf(world, zone) {
  const n = {};
  for (const id of zone.items) {
    const e = getEntity(world, id);
    if (!e) continue;
    const row = zone.kinds.indexOf(e.item.kind.slice(5));
    const i = (n[row] = (n[row] ?? -1) + 1);
    // Each bunch apart from the next, so that a child can count the bunches of a dose (#125).
    e.position = { x: zone.x - LEAF.w / 2 + 0.7 + i * LEAF.gap, y: zone.y + 0.05, z: zone.z - LEAF.gap + row * LEAF.gap, facing: 0 };
  }
}

// After a wrong give, the healer lays each kind in a row in front of the basket (#61): row k is the
// kind k of the basket, and the bunch i of a row lies at basketRowAt(zone, k, i).
export const ROW_GAP = 0.7;
export function basketRowAt(zone, row, i) {
  return { x: zone.rect.x0 + 1 + i * ROW_GAP, z: zone.rect.z1 + 0.6 + row * 0.9 };
}

// A thing goes back to its heap.
export function toHeap(world, thing) {
  const home = thing.item.home ? zoneEnt(world, thing.item.home) : null;
  if (!home) return;
  thing.item.zone = home.zone.id;
  thing.item.held = null;
  thing.hidden = false;
  if (thing.look === 'stake-lie') thing.look = 'stake';
  if (!home.zone.items.includes(thing.id)) home.zone.items.push(thing.id);
  packHeap(world, home.zone);
}

// A thing goes back from its place to its own heap: the end of the first step that a person
// shows (src/core/world/systems/mentor.js), and the undo of a drag. Return true when it went back.
export function backHome(world, thing) {
  if (!thing?.item?.home || thing.item.held || thing.item.zone === thing.item.home) return false;
  takeOut(world, thing);
  delete thing.item.slot;
  toHeap(world, thing);
  return true;
}

// The person of a task puts a thing of the pile into the place for the child (a move of the mentor:
// smaller or share, src/core/mentor.js). Return true when the thing went in.
export function handPut(world, person, thing, zoneEnt, env) {
  if (!thing?.item || thing.item.held || thing.item.set || !zoneEnt?.zone) return false;
  const zone = zoneEnt.zone;
  takeOut(world, thing);
  if (zone.rule === 'bundle') {
    thing.item.zone = zone.id;
    zone.items.push(thing.id);
    packMat(world, zone);
    say(world, 'add', zoneEnt.id, { item: thing.id, by: person.id, sound: 'tap' });
    return true;
  }
  return putWork(world, person, zone, thing, null, env);
}

// Take a thing out of the zone where it lies (a take back with the hands too: src/core/world/systems/place.js).
export function takeOut(world, thing) {
  const z = thing.item.zone ? zoneEnt(world, thing.item.zone) : null;
  if (!z) return;
  z.zone.items = z.zone.items.filter((i) => i !== thing.id);
  if (z.zone.rule === 'heap') packHeap(world, z.zone);
  if (z.zone.rule === 'leaf') packLeaf(world, z.zone);
  if (z.zone.rule === 'bandrow') packBandRow(world, z.zone);
  if (z.zone.rule === 'desk') packDesk(world, z.zone);
  if (z.zone.rule === 'bundle') packMat(world, z.zone);
  if (z.zone.rule === 'basket') packBasket(world, z.zone);
  if (z.zone.rule === 'hearth') packHearth(world, z.zone);
  if (z.zone.rule === 'share') packShare(world, z.zone);
  if (z.zone.rule === 'exact') packExact(world, z.zone);
  if (z.zone.rule === 'boat') {
    thing.look = 'stake';
    packBoat(world, z.zone);
  }
}

// The sacks on a mat lie in rows of three, and then in a second layer.
function packShare(world, zone) {
  zone.items.forEach((id, i) => {
    const e = getEntity(world, id);
    if (e) e.position = { x: zone.x + (i % 3) * 1.05 - 1.05, y: zone.y + 0.1 + Math.floor(i / 6) * 1.1, z: zone.z + (Math.floor(i / 3) % 2) * 1.05 - 0.52, facing: 0 };
  });
}

// The lumps on the hearth lie in rows of three, each apart from the next, so that a child counts
// them (#126: in rows of four, close, they stacked up in the view).
export const HEARTH_ROW = 3;
const HEARTH_GAP = 1.0;
function packHearth(world, zone) {
  zone.items.forEach((id, i) => {
    const e = getEntity(world, id);
    if (e) e.position = { x: zone.x + 0.5 + (i % HEARTH_ROW) * HEARTH_GAP, y: zone.y + 1, z: zone.z + 0.5 + Math.floor(i / HEARTH_ROW) * HEARTH_GAP, facing: 0 };
  });
}

// The count of the hearth after a blow that does not light the fire (#126: a blow with too few was
// only a tap, and the children pressed again and again): the lumps glow, and the smith says the
// count and the need.
function hearthCount(world, hearth, n, need) {
  world.events.push({ type: 'glowThings', ids: [...hearth.zone.items] });
  const smith = getEntity(world, 'npc:smith');
  if (smith && !smith.hidden) smith.gesture = { act: 'point', x: hearth.zone.x + 1.5, z: hearth.zone.z + 1, t: 2.5 };
  say(world, 'call', 'npc:smith', { key: 'horse.count', params: { n: { key: `num.${Math.min(30, n)}` }, need: { key: `num.${need}` } }, happened: true });
}

// The things on the place of a small event lie in rows of four (a duck in a pen: in rows of three).
const HOLE_OUT = 3.5; // half blocks: the hole of the cart from the middle of the cart, toward the camera
export const ROW_STEP = 1.6; // half blocks between two stones in the row of the hole
export const ROW_LONG = 6; // stones in one row
const ROW_HALF = 5; // half blocks: the place of a row of stones reaches this far from its middle
function packExact(world, zone) {
  if (zone.row) {
    // Rows of six across the view, from the left: the first stone at the left end; a seventh stone
    // starts the row behind (a row of ten is wider than the screen of a phone).
    zone.items.forEach((id, i) => {
      const e = getEntity(world, id);
      const k = (i % ROW_LONG) * ROW_STEP - ROW_STEP * (ROW_LONG - 1) / 2;
      const back = Math.floor(i / ROW_LONG) * ROW_STEP;
      // The row is across the view (row: the right of the screen); behind is away from the camera.
      // Each stone lies in its pit of the hole (#191).
      if (e) e.position = { x: zone.x + zone.row.x * k + zone.row.z * back, y: zone.y + 0.1, z: zone.z + zone.row.z * k - zone.row.x * back, facing: 0 };
    });
    return;
  }
  const cols = zone.accepts === 'duck' ? 3 : 4;
  const step = zone.accepts === 'duck' ? 1.4 : 1;
  zone.items.forEach((id, i) => {
    const e = getEntity(world, id);
    if (e) e.position = { x: zone.x - 1.5 + (i % cols) * step, y: zone.y + (zone.accepts === 'duck' ? 0 : 0.2), z: zone.z - 1.2 + Math.floor(i / cols) * step, facing: zone.accepts === 'duck' ? (i % 4) * 1.5 : 0 };
  });
}

// The free spot of a zone of spots nearest to a point (half blocks), or the first free spot with
// no point. Return its index, or -1 when every spot has a thing.
export function freeSlot(world, zone, at = null) {
  const taken = new Set(zone.items.map((id) => getEntity(world, id)?.item.slot));
  let best = -1;
  let bestD = Infinity;
  zone.slots.forEach((q, k) => {
    if (taken.has(k)) return;
    const d = at ? Math.hypot(q.x - at.x, q.z - at.z) : k;
    if (d < bestD) {
      best = k;
      bestD = d;
    }
  });
  return best;
}

// Can the hero take this thing? A thing that is set (the stakes of the fisher, a stem) cannot
// move; the stakes on the line wait for the tide while the tide is in.
export function canTakeWork(world, thing) {
  if (thing.item.fixed || thing.item.set) return false;
  // The thing of an example that a person shows (the first step) is the person's until the person
  // takes it back: a press of the child during the example never takes it (#61).
  if (query(world, 'script').some((e) => e.script.put?.includes(thing.id))) return false;
  // The teacher says how many tens there are (#241): the sticks that are left stay on the heap.
  if (thing.item.kind === 'rod' && trialZone(world, 'scholar')?.zone.ending) return false;
  if (thing.item.zone === 'forge') return false;
  if (thing.item.task === 'trial-share' && trialZone(world, 'share')?.zone.leave !== null) return false;
  if (thing.item.zone === 'hearth') return trialZone(world, 'horse')?.zone.heat === null;
  if (thing.item.zone === 'boat') return !trialZone(world, 'fisher')?.zone.trip;
  if (thing.item.zone === 'line') {
    const tz = trialZone(world, 'fisher');
    return tz?.zone.tide?.phase === 'low';
  }
  return true;
}

// Can the hero give the basket to the healer now (#79: the button showed the basket, and a press
// did nothing, because the button and the world had two rules)? The basket has bunches and no
// count lies in rows, and the hero is next to the basket, or next to the healer while she is at her
// beds. The button of the session and the give of the world use this one rule.
const GIVE_AT_BEDS = 16; // half blocks: the healer this near the basket is at her beds
export function giveReady(world, at) {
  const tz = trialZone(world, 'healer');
  const basket = zoneEnt(world, 'basket');
  if (!tz || tz.zone.done || tz.zone.lay || !basket?.zone.items.length || !at) return false;
  if (dist(at, basket.position) <= REACH + 4) return true;
  const healer = query(world, 'person').find((p) => p.person.ref === 'healer' && !p.hidden);
  return Boolean(healer && dist(at, healer.position) <= REACH + 3 && dist(healer.position, basket.position) <= GIVE_AT_BEDS);
}

// Has a place of a task room for one more thing now? The mat of the teacher takes MAT_MAX rods
// (#68: the button showed the put on a full mat, and the press did nothing).
// thing: the thing in the hands. A bundle opens into ten rods on the mat of grade 4, so it needs room for
// all of them next to the rods that are left (at most 4 rods for 5 desks).
export function hasRoom(zone, thing = null) {
  if (zone.rule === 'bundle') return zone.items.length + (zone.untie && thing?.item?.kind === 'rodbundle' ? 10 : 1) <= MAT_MAX;
  // The boat of the fisher takes stakes only at the bank (#102).
  if (zone.rule === 'boat') return !zone.away;
  // The trough of the smith takes a pail only when its water is warm (#102).
  if (zone.rule === 'trough') return zone.warm > 0;
  return true;
}

// The place system gives a thing in the hands to a zone of a task. at: the point of the tap (the
// line of stakes). Return true when the thing went in.
export function putWork(world, e, zone, thing, at, env) {
  const tz = trialZone(world, thing.item.task.slice(6));
  if (!tz) return false;
  // A handful of the share at a desk: one rod to each desk in turn (#116).
  const hand = handRods(world, thing);
  if (hand.length && zone.rule === 'desk' && /^desk-/.test(zone.id)) return dealHand(world, e, tz, thing, hand, at ? zone.id : null);
  if (hand.length) {
    // At another place (the mat, the box, the heap) the rods of the handful go with the first one.
    const done = putWork(world, e, zone, dropHand(world, thing), at, env);
    if (!done) {
      gatherBack(world, thing, hand);
      return false;
    }
    for (const r of hand) {
      r.hidden = false;
      delete r.item.inHand;
      r.item.zone = zone.id;
      zone.items.push(r.id);
    }
    if (zone.rule === 'desk') packDesk(world, zone);
    else if (zone.rule === 'bundle') packMat(world, zone);
    else if (zone.rule === 'heap') packHeap(world, zone);
    return true;
  }
  if (zone.rule === 'heap') {
    // The bunches of the model basket go back only to it, and the others only to their beds (#101).
    if (Boolean(zone.model) !== Boolean(thing.item.model)) return false;
    thing.item.zone = zone.id;
    zone.items.push(thing.id);
    packHeap(world, zone);
  } else if (zone.rule === 'bundle') {
    if (!hasRoom(zone, thing)) return false;
    // Grade 4 (#101): a bundle on the mat of the teacher opens into ten rods, next to the rods that are
    // left from the bundle before it (#9: with one rod left, the mat took no bundle, and the button
    // showed the put: a child with 83 rods for 3 desks could not end the task).
    if (zone.untie && thing.item.kind === 'rodbundle') {
      removeEntity(world, thing.id);
      const tz2 = tz;
      for (let i = 0; i < 10; i++) {
        const id = `rod:scholar:${tz2.zone.made++}`;
        addEntity(world, { id, keep: true, item: { kind: 'rod', size: 1, task: thing.item.task, zone: zone.id, home: 'rods', held: null, set: false }, position: { x: zone.x, y: zone.y, z: zone.z, facing: 0 }, look: 'rod' });
        zone.items.push(id);
      }
      packMat(world, zone);
      tz.zone.opened = true;
      say(world, 'untie', e.id, { zone: zone.id, sound: 'plank-up' });
      return true;
    }
    thing.item.zone = zone.id;
    zone.items.push(thing.id);
    packMat(world, zone);
  } else if (zone.rule === 'hearth') {
    if (tz.zone.heat !== null) return false;
    thing.item.zone = zone.id;
    zone.items.push(thing.id);
    packHearth(world, zone);
  } else if (zone.rule === 'share') {
    if (tz.zone.leave !== null) return false;
    thing.item.zone = zone.id;
    zone.items.push(thing.id);
    packShare(world, zone);
  } else if (zone.rule === 'line') {
    if (tz.zone.tide?.phase !== 'low') return false;
    let slot = Math.max(1, Math.min(zone.length, Math.round((at?.x ?? zone.x) - zone.x)));
    const taken = query(world, 'item').some((s) => s.item.zone === 'line' && s.item.slot === slot && s.id !== thing.id);
    if (taken) return false;
    // No stake of the child into a space that is already too narrow (#109): the fisher points at
    // the last stake of the row and says to go on from it.
    const slots = query(world, 'item').filter((s) => s.item.zone === 'line' && s.item.slot != null && s.id !== thing.id).map((s) => s.item.slot);
    if (e.id === 'hero') slot = nearSlot(slots, slot, zone.space, zone.length);
    if (e.id === 'hero' && tightSlot(slots, slot, zone.space, zone.length)) {
      tightHint(world, tz, zone);
      return false;
    }
    if (e.id === 'hero') tz.zone.tights = 0;
    // A stake that comes back goes to a new place (#97: after a take-back, a press at once put the
    // stake into the same hole): a put from the point where it came from, with no walk, in the first
    // second, does nothing.
    const from = thing.item.from;
    if (from?.zone === zone.id && world.tick - from.tick < BACK_AGAIN / STEP && dist(e.position, from.at) < 1) return false;
    delete thing.item.from;
    thing.item.zone = zone.id;
    thing.item.slot = slot;
    zone.items.push(thing.id);
    thing.position = { x: zone.x + slot, y: zone.y, z: zone.z, facing: 0 };
  } else if (zone.rule === 'trough') {
    // A pail of cold water from the jar into the trough of the smith (#102): the water is cold
    // again, and the pail goes back to the jar.
    if (zone.warm == null) return false;
    zone.warm = 0;
    const look = getEntity(world, 'trough:smith');
    if (look) look.look = 'trough-full';
    toHeap(world, thing);
    say(world, 'pour', e.id, { zone: zone.id, sound: 'splash' });
    return true;
  } else if (zone.rule === 'boat') {
    // The boat of the fisher takes stakes while it lies at the bank (#102).
    if (tz.zone.trip || zone.away) return false;
    thing.item.zone = zone.id;
    zone.items.push(thing.id);
    packBoat(world, zone);
    // The fisher says the load at each put of the child (#119): "Thuyền có bốn cọc."
    const fisher = e.id === 'hero' ? query(world, 'person').find((p) => p.person.ref === 'fisher' && !p.hidden) : null;
    const n = zone.items.length;
    if (fisher) say(world, 'call', fisher.id, { key: n === 1 ? 'fisher.load.one' : 'fisher.load', params: { n: { key: `num.${Math.min(30, n)}` } }, happened: true });
  } else if (zone.rule === 'basket') {
    // A bunch of the model basket stays out of the basket of the child (#101).
    if (thing.item.model) return false;
    thing.item.zone = zone.id;
    zone.items.push(thing.id);
    packBasket(world, zone);
  } else if (zone.rule === 'desk') {
    thing.item.zone = zone.id;
    zone.items.push(thing.id);
    packDesk(world, zone);
  } else if (zone.rule === 'bandrow') {
    thing.item.zone = zone.id;
    zone.items.push(thing.id);
    packBandRow(world, zone);
  } else if (zone.rule === 'leaf') {
    if (!thing.item.model) return false;
    thing.item.zone = zone.id;
    zone.items.push(thing.id);
    packLeaf(world, zone);
  } else if (zone.rule === 'feed') {
    feed(world, tz, thing, env);
    return true;
  } else if (zone.rule === 'exact') {
    thing.item.zone = zone.id;
    zone.items.push(thing.id);
    packExact(world, zone);
    // A duck walks from the hands of the hero to the others in the pen (#100: a duck went in with
    // no sign, and a child could not tell).
    if (thing.item.kind === 'duck') walkFrom(thing, e.position);
  } else if (zone.rule === 'spots') {
    // A spot for one thing (a fish trap in the stream): the free spot nearest to the tap.
    const k = freeSlot(world, zone, at);
    if (k < 0) return false;
    thing.item.zone = zone.id;
    thing.item.slot = k;
    zone.items.push(thing.id);
    thing.position = { x: zone.slots[k].x, y: zone.y, z: zone.slots[k].z, facing: 0 };
  } else if (zone.rule === 'woodpile') {
    thing.item.zone = zone.id;
    thing.item.set = true;
    zone.items.push(thing.id);
    thing.position = { x: zone.x + 0.5, y: zone.y, z: zone.z + 0.5, facing: Math.PI / 2 };
    finish(world, tz, thing.position);
  } else return false;
  say(world, 'put', e.id, { item: thing.id, zone: zone.id, sound: thingSound(thing) });
  return true;
}

// The handful of the share of grade 4 (#116: each rod was one trip, 13 trips for one desk). With
// empty hands, a press at the heap or at the mat takes one loose rod for each desk, when the place
// has that many; a press at a desk deals them, one to each desk in turn, and the teacher says the
// count of each desk. Young children share by dealing one to each in turn (Frydman and Bryant
// 1988): the deal is the division, and a trip for each rod does not add to it. The other rods of
// the handful are hidden, with no place, and item.inHand names the rod in the hands.
export function gatherHand(world, thing, from) {
  const tz = trialZone(world, 'scholar');
  const plan = tz?.zone.plan;
  if (!plan || plan.form !== 'share' || tz.zone.done || thing.item.kind !== 'rod' || thing.item.task !== 'trial-scholar' || !thing.item.held) return;
  const zone = from ? zoneEnt(world, from)?.zone : null;
  // Out of the box too, when it has one more for each desk (#211).
  const box = zone?.id === 'box';
  if (!zone || !(box || ['heap', 'bundle'].includes(zone.rule))) return;
  const loose = zone.items.map((id) => getEntity(world, id)).filter((r) => r && r.item.kind === 'rod' && !r.item.held && !r.hidden && !r.item.set);
  // The rest of the share, which is not enough for a round, goes in one handful too (#206).
  const heap = zoneEnt(world, 'rods')?.zone;
  const all = ['rods', 'mat'].reduce((n, id) => n + freeThings(world, zoneEnt(world, id)?.zone).length, 0);
  const rest = !box && loose.length < plan.k - 1 && loose.length === all && !freeThings(world, heap, 'rodbundle').length;
  if (plan.k < 2 || !loose.length || (loose.length < plan.k - 1 && !rest)) return;
  const more = loose.slice(-(plan.k - 1));
  for (const r of more) {
    zone.items = zone.items.filter((id) => id !== r.id);
    r.item.zone = null;
    r.item.inHand = thing.id;
    r.hidden = true;
  }
  thing.item.with = more.map((r) => r.id);
  thing.look = `rod-hand-${more.length + 1}`;
  const holder = getEntity(world, thing.item.held);
  if (holder) holder.carry = thing.look;
  if (zone.rule === 'heap') packHeap(world, zone);
  else if (box) packDesk(world, zone);
  else packMat(world, zone);
}
// The other rods of a handful (entities).
function handRods(world, thing) {
  return (thing.item.with ?? []).map((id) => getEntity(world, id)).filter(Boolean);
}
// The rod in the hands without its handful (a rod again).
function dropHand(world, thing) {
  delete thing.item.with;
  thing.look = 'rod';
  return thing;
}
// The rods of a handful whose first rod left the hands another way (a thing of another place taken, a
// walk away, the sleep) go back to their heap: they stayed hidden for ever, and the share could not end
// (found by the child who makes mistakes, #199).
export function looseHand(world, thing) {
  if (thing.item.with && !thing.item.held) dropHand(world, thing);
  if (!thing.item.inHand) return;
  const first = getEntity(world, thing.item.inHand);
  if (first?.item.held && first.item.with?.includes(thing.id)) return;
  delete thing.item.inHand;
  toHeap(world, thing);
}
// A put of a handful that did not go: the handful stays in the hands.
function gatherBack(world, thing, hand) {
  thing.item.with = hand.map((r) => r.id);
  thing.look = `rod-hand-${hand.length + 1}`;
}
// The rods of the handful in the hands, for a count of the rods that are not shared yet.
export function inHands(world) {
  const h = getEntity(world, 'hero');
  const held = h?.hands?.holds ? getEntity(world, h.hands.holds) : null;
  if (!held?.item || held.item.task !== 'trial-scholar') return 0;
  return (held.item.value ?? held.item.size ?? 1) + (held.item.with?.length ?? 0);
}
// The deal: one rod to each desk in turn, from the first desk; the teacher points at each desk and
// says its count ("mười ba, mười ba, mười ba"). After a mistake, when a desk has more than another, each
// rod goes to the desk with the fewest (#206: a deal to each desk kept the difference, and a child who put
// one bundle too many on a desk needed sixty turns to come out of it). tapped: the desk of the tap of the
// child gets the first rod, also when it has more.
function dealHand(world, e, tz, thing, hand, tapped = null) {
  const desks = Array.from({ length: tz.zone.plan.k }, (_, i) => zoneEnt(world, `desk-${i}`)).filter(Boolean);
  const rods = [dropHand(world, thing), ...hand];
  const teacher = query(world, 'person').find((p) => p.person.ref === 'teacher' && !p.hidden);
  const sums = desks.map((d) => sizeSum(world, d.zone));
  const equal = sums.every((n) => n === sums[0]);
  const given = new Set();
  rods.forEach((r, i) => {
    const own = i === 0 ? desks.findIndex((x) => x.zone.id === tapped) : -1;
    const to = own >= 0 && !equal ? own : equal ? i % desks.length : sums.indexOf(Math.min(...sums));
    const d = desks[to];
    sums[to] += 1;
    given.add(d);
    r.hidden = false;
    delete r.item.inHand;
    r.item.held = null;
    r.item.zone = d.zone.id;
    d.zone.items.push(r.id);
    packDesk(world, d.zone);
  });
  tz.zone.dealt = true;
  say(world, 'put', e.id, { item: thing.id, zone: [...given][0].zone.id, sound: 'plank-down', deal: true });
  desks.forEach((d) => {
    if (!given.has(d)) return;
    const n = sizeSum(world, d.zone);
    if (teacher) say(world, 'call', teacher.id, { key: `num.${Math.min(150, n)}`, params: {}, happened: true });
  });
  world.events.push({ type: 'glowThings', ids: rods.map((r) => r.id) });
  return true;
}

// The fast hands (#206). One law: the child shows the idea one time, and then one press does one whole
// group. A boy of grade 3 knew that forty rods are five bundles of eight, and then had to put forty rods
// on the mat, one press each. groupOf is the group that the hands can do now, or null; the button of the
// session and the press use this one rule. It never reads the number that the child must find: the child
// decides how many bundles, rounds, and doses, and one too many still shows in the world.
//   { kind (tie, round, open, dose), look (the picture of the button), ids (the things), to (their zones) }
const GROUP_TASKS = new Set(['scholar', 'healer', 'share']);
const BY_HAND = 2; // the bundles that a child of K or grade 1 makes stick by stick
const GROUP_TIME = 0.55; // seconds: the things of a group go to their places
const GROUP_FAR = REACH + 6; // half blocks from the hero to the things or to one of the places
export function groupOf(world, trial) {
  const tz = trialZone(world, trial);
  if (!tz || tz.zone.done || tz.zone.group || tz.zone.spring || tz.zone.ending || tz.zone.lay) return null;
  if (getEntity(world, 'hero')?.hands?.holds) return null;
  if (trial === 'scholar') return scholarGroup(world, tz);
  if (trial === 'healer') return doseGroup(world, tz);
  return trial === 'share' ? roundGroup(world, tz) : null;
}
const freeThings = (world, zone, kind = null) => (zone?.items ?? []).map((id) => getEntity(world, id)).filter((e) => e && !e.hidden && !e.item.held && !e.item.set && (kind === null || e.item.kind === kind));
const idsOf = (list) => list.map((e) => e.id);
// The share of grade 4: fewer bundles than desks (the desks that have less) are left in the heap, and no rod lies on the mat. The next step is to
// open a bundle on the mat (#217).
export function bundleToOpen(world) {
  const plan = trialZone(world, 'scholar')?.zone.plan;
  if (plan?.form !== 'share' || trialZone(world, 'scholar').zone.done) return null;
  const heap = zoneEnt(world, 'rods')?.zone;
  const tens = freeThings(world, heap, 'rodbundle');
  const sums = Array.from({ length: plan.k }, (_, i) => sizeSum(world, zoneEnt(world, `desk-${i}`)?.zone ?? { items: [] }));
  const less = sums.filter((n) => n < Math.max(...sums)).length || plan.k;
  return tens.length && tens.length < less && !zoneEnt(world, 'mat')?.zone.items.length ? tens.at(-1).id : null;
}
function scholarGroup(world, tz) {
  const plan = tz.zone.plan;
  const heap = zoneEnt(world, 'rods')?.zone;
  const mat = zoneEnt(world, 'mat')?.zone;
  if (!plan || !heap || !mat) return null;
  if (plan.form !== 'share') {
    // The first bundle is rod by rod, and the child ties it. Then a press brings the rods of a whole
    // bundle (or what the mat still needs), and ties them.
    const need = mat.bundle - mat.items.length;
    const from = freeThings(world, heap, plan.form === 'decimal' ? 'rodbundle' : 'rod');
    // K and grade 1: the child makes the first two bundles stick by stick (#241: "Huh? Did I do that?").
    if (!mat.shown || need <= 0 || from.length < need || (mat.big > 1 && mat.tied < BY_HAND)) return null;
    return { kind: 'tie', look: plan.form === 'decimal' ? 'rod-bigbundle' : 'rod-bundle', ids: idsOf(from.slice(-need)), to: ['mat'] };
  }
  // The desks (grade 4). Only while they are equal: a round never hides a desk that has more.
  const desks = Array.from({ length: plan.k }, (_, i) => zoneEnt(world, `desk-${i}`)?.zone).filter(Boolean);
  const sums = desks.map((d) => sizeSum(world, d));
  if (desks.length < 2 || !sums.every((n) => n === sums[0])) return null;
  const to = desks.map((d) => d.id);
  const tens = freeThings(world, heap, 'rodbundle');
  if (sums[0] >= 10 && tens.length >= plan.k) return { kind: 'round', look: 'rod-bundle', ids: idsOf(tens.slice(-plan.k)), to };
  const rods = [...freeThings(world, mat, 'rod'), ...freeThings(world, heap, 'rod')];
  if (tz.zone.dealt && rods.length >= plan.k) return { kind: 'round', look: `rod-hand-${plan.k}`, ids: idsOf(rods.slice(0, plan.k)), to };
  // The child opened a bundle on the mat before: the next bundle that is not enough for a round.
  if (tz.zone.opened && tens.length && tens.length < plan.k && rods.length < plan.k) return { kind: 'open', look: 'rod-bundle', ids: idsOf(tens.slice(-1)), to: ['mat'] };
  return null;
}
// Bà lang from grade 3: with whole doses in the basket and nothing more, a press brings one dose more. A
// child who fills the basket kind by kind goes on bunch by bunch.
function doseGroup(world, tz) {
  const { plan } = tz.zone;
  const basket = zoneEnt(world, 'basket')?.zone;
  if (!basket || !plan?.recipe) return null;
  const kinds = Object.keys(plan.recipe).filter((k) => plan.recipe[k] > 0);
  const have = (k) => basket.items.filter((id) => getEntity(world, id)?.item.kind === `herb-${k}`).length;
  const doses = Math.min(...kinds.map((k) => Math.floor(have(k) / plan.recipe[k])));
  if (doses < 1 || kinds.some((k) => have(k) !== doses * plan.recipe[k])) return null;
  const ids = [];
  for (const k of kinds) {
    const bed = freeThings(world, zoneEnt(world, `bed-${k}`)?.zone, `herb-${k}`);
    if (bed.length < plan.recipe[k]) return null;
    ids.push(...idsOf(bed.slice(-plan.recipe[k])));
  }
  return { kind: 'dose', look: `herb-dose-${Object.values(plan.recipe).join('-')}`, ids, to: ['basket'] };
}
// The rice: after a round with one sack for each, a press gives one sack more to each mat.
function roundGroup(world, tz) {
  const mats = tz.zone.who.map((w) => zoneEnt(world, `share-${w}`)?.zone).filter(Boolean);
  const pile = freeThings(world, zoneEnt(world, 'loot')?.zone);
  const n = mats[0]?.items.length ?? 0;
  if (tz.zone.leave !== null || n < 1 || pile.length < mats.length || !mats.every((m) => m.items.length === n)) return null;
  return { kind: 'round', look: 'sack', ids: idsOf(pile.slice(-mats.length)), to: mats.map((m) => m.id) };
}
// The hero is near enough for the group: near its things or near one of its places.
export function groupNear(world, g, at) {
  return [...g.ids.map((id) => getEntity(world, id)?.position), ...g.to.map((id) => nearestPoint(zoneEnt(world, id), at))].some((p) => p && dist(at, p) <= GROUP_FAR);
}
// The press of a group: the things go to their places at once in the rules, and in GROUP_TIME seconds for
// the eyes. A press during that time does the next group after it (no press is lost).
function doGroup(world, e, tz, env) {
  const trial = tz.zone.trial;
  if (tz.zone.group) {
    tz.zone.group.again = e.id;
    return;
  }
  const g = groupOf(world, trial);
  if (!g || !groupNear(world, g, e.position)) return;
  const plan = tz.zone.plan;
  // Each bundle of grade 3 takes a band of the child; with no band, the teacher says where the bands are.
  if (g.kind === 'tie' && plan.form === 'groups' && !zoneEnt(world, 'bandrow')?.zone.items.length) return noBand(world);
  const from = g.ids.map((id) => ({ ...getEntity(world, id).position }));
  if (g.kind === 'open') {
    const thing = getEntity(world, g.ids[0]);
    takeOut(world, thing);
    putWork(world, e, zoneEnt(world, 'mat').zone, thing, null, env);
    tz.zone.group = { t: GROUP_TIME, kind: 'open' };
    return;
  }
  g.ids.forEach((id, i) => {
    const thing = getEntity(world, id);
    takeOut(world, thing);
    const zone = zoneEnt(world, g.to[i % g.to.length]).zone;
    thing.item.zone = zone.id;
    zone.items.push(id);
  });
  for (const id of g.to) packPlace(world, zoneEnt(world, id).zone);
  g.ids.forEach((id, i) => {
    const thing = getEntity(world, id);
    thing.slide = { from: from[i], to: { ...thing.position }, t: 0, time: GROUP_TIME, set: false };
    thing.item.set = true;
    thing.position = { ...from[i] };
  });
  tz.zone.group = { t: GROUP_TIME, kind: g.kind };
  say(world, 'group', e.id, { trial, kind: g.kind, item: g.ids[0], zone: g.to[0], sound: 'plank-up' });
  if (g.kind === 'tie') return;
  const one = zoneEnt(world, g.to[0]).zone;
  // The voice counts in groups: "Mỗi chiếu hai bao.", "Mỗi bàn mười ba que.", "Hai thang."
  if (trial === 'share') say(world, 'call', friendOf(world)?.id ?? 'hero', { key: 'share.each', params: { n: { key: `num.${one.items.length}` } }, happened: true });
  else if (trial === 'scholar') say(world, 'call', 'npc:teacher', { key: 'scholar.each', params: { n: { key: `num.${Math.min(150, sizeSum(world, one))}` } }, happened: true });
  else {
    const doses = Math.min(...Object.keys(plan.recipe).filter((k) => plan.recipe[k]).map((k) => Math.floor(one.items.filter((id) => getEntity(world, id).item.kind === `herb-${k}`).length / plan.recipe[k])));
    say(world, 'call', 'npc:healer', { key: 'count.dose', params: { n: { key: `num.${doses}` } }, happened: true });
  }
}
const packPlace = (world, zone) => ({ bundle: packMat, desk: packDesk, basket: packBasket, share: packShare }[zone.rule])(world, zone);
// The end of a group: the bundle is tied; and the first time that a group can come, a person says so.
function tickGroup(world, tz, dt, env) {
  const g = tz.zone.group;
  if (g) {
    if ((g.t -= dt) > 0) return;
    delete tz.zone.group;
    if (g.kind === 'tie') tieBundle(world, tz, true);
    const e = g.again ? getEntity(world, g.again) : null;
    if (e && !tz.zone.done) doGroup(world, e, tz, env);
    return;
  }
  const next = groupOf(world, tz.zone.trial);
  const word = next ? `${next.kind}.${next.look.replace(/-\d.*$/, '')}` : null;
  if (!word || next.kind === 'open' || (tz.zone.told ?? []).includes(word)) return;
  tz.zone.told = [...(tz.zone.told ?? []), word];
  const who = { scholar: 'npc:teacher', healer: 'npc:healer' }[tz.zone.trial] ?? friendOf(world)?.id ?? 'hero';
  say(world, 'call', who, { key: `hands.${word}`, params: {} });
}
// No band for the bundle: the teacher says where the bands are, and they glow.
function noBand(world) {
  const teacher = getEntity(world, 'npc:teacher');
  if (teacher && !teacher.hidden) say(world, 'call', teacher.id, { key: 'scholar.band.none', params: {}, happened: true });
  world.events.push({ type: 'glowThings', ids: [...(zoneEnt(world, 'bands')?.zone.items ?? [])] });
}

// A right bundle on the mat: the rods tie. fast: a press of the fast hands (#206), which is no new try of the
// child; the teacher says the sum ("Mười sáu que.").
function tieBundle(world, tz, fast = false) {
  const mat = zoneEnt(world, 'mat');
  const { plan } = tz.zone;
  const size = mat.zone.bundle;
  const row = plan?.form === 'groups' ? zoneEnt(world, 'bandrow') : null;
  const heapZone = zoneEnt(world, 'rods');
  const teacher = getEntity(world, 'npc:teacher');
  const tell = (key, n) => teacher && !teacher.hidden && say(world, 'call', teacher.id, { key, params: { n: { key: `num.${n}` } }, happened: true });
  mat.zone.shown = true;
  for (const id of mat.zone.items) removeEntity(world, id);
  mat.zone.items = [];
  if (plan?.form === 'decimal') {
    // Ten bundles tie into a big bundle (#101): it lies on the heap, for the table.
    addRods(world, heapZone.zone, 'bigbundle', 1, `trial-${tz.zone.trial}`, tz);
    say(world, 'tie', mat.id, { sound: 'plank-up' });
    success(world, tz, mat.position);
    return;
  }
  // Ten rods (or g rods, #101) tie into a bundle, and the bundle goes to the row by the teacher.
  if (row) {
    removeEntity(world, row.zone.items.pop());
    packBandRow(world, row.zone);
  }
  const k = mat.zone.tied++;
  // The bundles stand in a row on the side of the mat away from the teacher and the heap, in
  // view of the work (#48).
  const r = mat.zone.rect;
  const bundle = addEntity(world, { id: `bundle:scholar:${k}`, keep: true, position: { x: r.x0 + 1.4 + k * BUNDLE_STEP, y: mat.zone.y, z: r.z1 + 1.2, facing: Math.PI / 2 }, look: 'rod-bundle' });
  say(world, 'tie', mat.id, { sound: 'plank-up', ...(fast ? { fast, n: size } : {}) });
  const loose = heapZone?.zone.items.length ?? 0;
  if (row && !loose) {
    // All the rods are tied: a band that is left stays, and the teacher counts the bundles and it.
    // The trial ends after his count (tickEnding, #192: the trial was done before he counted, the
    // count threw an error, and the child got no thanks).
    if (row.zone.items.length) {
      say(world, 'bands', mat.id, { left: row.zone.items.length, loose: 0, g: size, end: true });
      tz.zone.ending = { t: 0, at: { ...bundle.position } };
    } else finish(world, tz, bundle.position);
  } else if (mat.zone.big > 1 && loose < size) {
    // K and grade 1 (#241): the bundles lie side by side, and he says how many tens they are. Then the work ends.
    tell('scholar.tens', k + 1);
    world.events.push({ type: 'glowThings', ids: Array.from({ length: k + 1 }, (_, i) => `bundle:scholar:${i}`) });
    tz.zone.ending = { t: 0, least: TENS_SHOW, at: { ...bundle.position } };
  } else if (!row && loose < size) finish(world, tz, bundle.position);
  else if (row && k === 0) {
    // Equal bundles: after the first one he says how many he needs, and the next thing glows (#214: "I need
    // twenty-five rods, five rods in each bundle" was too much in one line).
    success(world, tz, bundle.position);
    tell('scholar.bundles', plan.bundles);
    world.events.push({ type: 'glowThings', ids: [...((row.zone.items.length ? heapZone : zoneEnt(world, 'bands'))?.zone.items ?? [])] });
  }
  else if (row && !row.zone.items.length) {
    // The bands ran out and rods are left: the teacher counts the bundles by g and the rods that
    // are left, and the child can take more bands.
    success(world, tz, bundle.position);
    say(world, 'bands', mat.id, { left: 0, loose, g: size, end: false });
  } else {
    success(world, tz, bundle.position);
    if (fast) return tell('scholar.sum', Math.min(150, (k + 1) * size));
    // A right part has its line (#74: the pip turned orange, and nobody spoke).
    tell('scholar.tied', k + 1);
    // He says at once how many bundles are left, and the heap glows (#96: after the first
    // bundle nobody spoke, and the children guessed from the goal bar).
    const left = Math.floor(loose / size);
    if (left > 0) {
      tell('scholar.more', left);
      world.events.push({ type: 'glowThings', ids: [...heapZone.zone.items] });
    }
  }
}

// The sound of a thing that goes down: a duck quacks; other things knock (#100).
// A bucket of the flood pours into the ditch with a splash (#191: each put was a thud only).
export const thingSound = (thing) => (thing?.item?.kind === 'duck' ? 'quack' : thing?.item?.kind === 'pails' ? 'splash' : 'plank-down');
const WALK_PACE = 2.5; // half blocks each second: a duck that walks to its place
// A thing that walks from a point to its place now (a duck): a slide with the time of a walk, and
// the thing turns the way that it goes.
export function walkFrom(thing, from) {
  const to = { ...thing.position };
  const d = Math.hypot(to.x - from.x, to.z - from.z);
  if (d < 0.3) return;
  thing.slide = { from: { ...to, x: from.x, z: from.z }, to, t: 0, time: Math.max(0.4, Math.min(3, d / WALK_PACE)), face: true, set: thing.item?.set ?? false };
  thing.position = { ...thing.slide.from, facing: Math.atan2(to.x - from.x, to.z - from.z) };
}

// The work of the hands: tie (the teacher ties the rods on the mat), exact (the person of a small
// event checks the place), blow (the bellows), quench (the iron into the water), give (the basket
// to the healer), mark (a chalk mark on the stem, or away), aim and slash (a culm of the staffs),
// and cut (the woodcutter cuts at the marks).
function act(world, e, want, env) {
  const tz = trialZone(world, want.trial);
  if (!tz || tz.zone.done) return;
  const task = taskFor(env, tz.zone);
  if (!task) return;
  const near = (p, r = REACH + 2) => p && dist(e.position, p) <= r;
  const thing = want.item ? getEntity(world, want.item) : null;
  if (want.act === 'group') return doGroup(world, e, tz, env);
  if (want.act === 'tie') {
    // The teacher ties the rods on the mat (the hero stands at the teacher, or at the mat).
    const mat = zoneEnt(world, 'mat');
    const teacher = query(world, 'person').find((p) => p.person.ref === 'teacher');
    const form = tz.zone.plan?.form;
    // Grade 4 (#101): the press at the teacher is the check of the desks. Grade 5: with no bundle on
    // the mat, the check of the table. Bundles that are left on the mat are no fault when the table has the number (#237: a
    // child had the right table and three bundles on the mat, and the teacher counted the three, again and again).
    const ready = form === 'decimal' && mat?.zone.items.length < mat?.zone.bundle && sizeSum(world, zoneEnt(world, 'table').zone) === tz.zone.plan.x;
    if ((form === 'share' || (form === 'decimal' && (!mat?.zone.items.length || ready))) && !tz.zone.spring) {
      if (!(near(mat?.position, REACH + 3) || near(teacher?.position, REACH + 3))) return;
      return form === 'share' ? checkDesks(world, tz, task, teacher) : checkTable(world, tz, task, teacher);
    }
    if (!mat || !mat.zone.items.length || tz.zone.spring || tz.zone.ending || !(near(mat.position, REACH + 3) || near(teacher?.position, REACH + 3))) return;
    const n = mat.zone.items.length;
    const size = mat.zone.bundle ?? task.bundle;
    const plan = tz.zone.plan;
    const row = plan?.form === 'groups' ? zoneEnt(world, 'bandrow') : null;
    if (row) {
      // Equal bundles (#101): a tie takes a band of the row. With no band, the teacher says where
      // the bands are, and nothing is tied.
      if (!row.zone.items.length) return noBand(world);
      // The first tie: more than one band is a prediction of the child (one band for each bundle). With one
      // band the child does what the teacher asked: the first bundle (#214).
      if (!tz.zone.predicted) {
        tz.zone.predicted = row.zone.items.length;
        if (row.zone.items.length > 1) say(world, 'skill', tz.id, { ...trialSkill({ ...task, skill: task.band ?? 'math.div.10', level: 1 }, { solved: row.zone.items.length === plan.bundles, parts: [row.zone.items.length], target: plan.bundles, first: true, resets: 0 }), predict: true });
      }
    }
    const solved = tieResult(n, size);
    commit(world, tz, task, { solved, parts: [n], target: size });
    if (solved) tieBundle(world, tz);
    else {
      // The band snaps (a puff of dust), and the rods stay on the mat in their rows, so that the
      // teacher counts them aloud with the child (#61: before, all the rods went back to the heap,
      // and the count counted nothing). After the count, only the rods over a bundle roll back to
      // the heap, one at a time. With too few, all the rods stay. While the extra rods wait, a tap
      // does not take them.
      const c = { x: (mat.zone.rect.x0 + mat.zone.rect.x1) / 2, z: (mat.zone.rect.z0 + mat.zone.rect.z1) / 2 };
      const extra = mat.zone.items.slice(size);
      for (const id of extra) {
        const rod = getEntity(world, id);
        if (rod) rod.item.set = true;
      }
      if (extra.length) tz.zone.spring = { t: springTime(n), ids: extra };
      say(world, 'snap', mat.id, { count: n, at: { x: c.x, z: c.z }, sound: 'plank-down' });
    }
  } else if (want.act === 'send') {
    // The boat of the fisher (#102): the load of the boat is the commit; the boat brings the stakes
    // to the row in one trip, and sets them at the gap from the last stake.
    const boat = zoneEnt(world, 'boat');
    const line = zoneEnt(world, 'line');
    const fisher = query(world, 'person').find((p) => p.person.ref === 'fisher');
    if (!boat || !line || tz.zone.trip || !boat.zone.items.length || tz.zone.tide?.phase !== 'low') return;
    if (!(near(boat.position, REACH + 3) || near(fisher?.position, REACH + 3))) return;
    const placed = query(world, 'item').filter((t) => t.item.zone === 'line').length;
    const load = boat.zone.items.length;
    const r = boatResult(load, placed, tz.zone.plan);
    commit(world, tz, task, { solved: r.solved, parts: [load], target: r.need });
    tz.zone.trip = { phase: 'go', t: 0, ...r, made: 0 };
    boat.zone.away = true;
    removeEntity(world, 'why:fisher:open');
    say(world, 'boat', boat.id, { load, sound: 'splash' });
  } else if (want.act === 'measure') {
    // The pole of the fisher (#102): each press lays it one length further along the row, with a knot
    // at its end, so that the child can count the lengths. After the float, it starts again.
    const line = zoneEnt(world, 'line');
    const plan = tz.zone.plan;
    const pole = getEntity(world, 'pole:fisher');
    if (!line || !pole || !plan?.pole || tz.zone.trip) return;
    let m = tz.zone.measured ?? 0;
    if (m * plan.pole >= line.zone.length) {
      for (const e of query(world, 'position').filter((x) => String(x.id).startsWith('measure:fisher:'))) removeEntity(world, e.id);
      m = 0;
    }
    const from = m * plan.pole;
    const y = line.zone.y + WATER_UP;
    pole.position = { x: line.zone.x + from, y, z: line.zone.z - MEASURE_SIDE, facing: Math.PI / 2 };
    addEntity(world, { id: `measure:fisher:${m}`, keep: true, position: { x: line.zone.x + Math.min(line.zone.length, from + plan.pole), y, z: line.zone.z - MEASURE_SIDE, facing: 0 }, look: 'pole-knot' });
    tz.zone.measured = m + 1;
    say(world, 'measure', tz.id, { n: m + 1, sound: 'tap' });
  } else if (want.act === 'exact') {
    // The person of a small event checks the work: the sum of the sizes on the place is the commit.
    // The person of the event is event:<the id of the event> (event:duck), not of the trial (#100).
    const place = zoneEnt(world, `${task.id}-place`);
    if (!place || !(near(place.position, REACH + 6) || near(getEntity(world, `event:${tz.zone.event}`)?.position, REACH + 3))) return;
    const things = place.zone.items.map((id) => getEntity(world, id)).filter(Boolean);
    const brought = things.filter((t) => !t.item.fixed);
    if (!brought.length) return say(world, 'short', place.id, { sound: 'tap' });
    const sum = things.reduce((a, t) => a + t.item.size, 0);
    // A thing of another owner on the place (a duck of another farm) is never right: it goes back
    // to its own yard, and the person says why.
    const strays = brought.filter((t) => t.item.stray);
    const r = strays.length ? { solved: false, over: strays.length } : exactResult(sum, task.need);
    commit(world, tz, task, { solved: r.solved, parts: brought.map((t) => t.item.size), target: task.need });
    if (strays.length) {
      for (const t of strays) {
        place.zone.items = place.zone.items.filter((id) => id !== t.id);
        toHeap(world, t);
      }
      packExact(world, place.zone);
      say(world, 'roll', place.id, { sound: 'plank-down' });
    } else if (r.solved) {
      for (const t of things) t.item.set = true;
      say(world, 'exact', place.id, { sound: 'plank-up' });
      finish(world, tz, place.position);
    } else if (r.over) {
      // Too many: the last things go back to the pile, until the place is not over.
      let rest = sum;
      while (rest > task.need && brought.length) {
        // First a thing that is not more than the extra (#210: for four extra bowls, a tray of five went back).
        const k = brought.findLastIndex((x) => x.item.size <= rest - task.need);
        const [t] = brought.splice(k >= 0 ? k : brought.length - 1, 1);
        place.zone.items = place.zone.items.filter((id) => id !== t.id);
        rest -= t.item.size;
        toHeap(world, t);
      }
      packExact(world, place.zone);
      say(world, 'roll', place.id, { sound: 'plank-down' });
    } else {
      say(world, 'short', place.id, { sound: 'tap', n: sum });
    }
  } else if (want.act === 'blow') {
    // The bellows: the count of the lumps in the hearth is the commit.
    const hearth = zoneEnt(world, 'hearth');
    if (!hearth || tz.zone.heat !== null || !near(hearth.position, REACH + 3)) return;
    const count = hearth.zone.items.length;
    const r = hearthResult(count, task.ore);
    tz.zone.blows += 1;
    commit(world, tz, { ...task, ...task.count }, { solved: r.solved, first: tz.zone.blows === 1, parts: [count], target: task.ore });
    if (r.solved) {
      // The fire burns high: the lumps melt, and the bar turns red in the hearth (#214, answer 147: iron turns red
      // in a fire, and not on an anvil).
      for (const id of hearth.zone.items) removeEntity(world, id);
      hearth.zone.items = [];
      addEntity(world, { id: tz.zone.iron, keep: true, item: { kind: 'iron', size: 2, task: `trial-${tz.zone.trial}`, zone: null, held: null, set: true, fixed: true }, position: inHearth(world), look: 'iron-0' });
      tz.zone.heat = 0;
      // The first iron waits for the child at the anvil before it starts to cool (#126: a boy walked
      // over to look, and the iron was cold).
      if (!tz.zone.fired) tz.zone.waitHero = true;
      tz.zone.fired = true;
      say(world, 'fire', tz.id, { sound: 'lantern' });
    } else if (r.short) {
      say(world, 'puff', hearth.id, { sound: 'tap' });
      hearthCount(world, hearth, count, task.ore);
    } else {
      // The fire chokes: the smith says the count, and the extra lumps roll back to the heap.
      hearthCount(world, hearth, count, task.ore);
      for (let i = 0; i < r.over; i++) {
        const lump = getEntity(world, hearth.zone.items.pop());
        if (lump) toHeap(world, lump);
      }
      packHearth(world, hearth.zone);
      say(world, 'roll', hearth.id, { sound: 'plank-down' });
    }
  } else if (want.act === 'pebble') {
    if (tz.zone.test && near(tz.zone.anvil, REACH + 6)) guessPebble(world, tz, want.item);
  } else if (want.act === 'quench' || want.act === 'rack') {
    // The fair test of grade 5 (#102): a piece into the water, or onto the rack.
    if (tz.zone.test) {
      if (near(tz.zone.anvil, REACH + 3) || (want.act === 'rack' && near(tz.zone.rack, REACH + 3))) testMove(world, tz, want.act === 'rack' ? 'rack' : 'water');
      return;
    }
    if (want.act === 'rack') return;
    const iron = getEntity(world, tz.zone.iron ?? 'iron:smith');
    // No dip while the bar goes back into the fire (#188).
    if (!iron || tz.zone.heat === null || tz.zone.bent || tz.zone.demo || tz.zone.reheat || !near(tz.zone.anvil, REACH + 3)) return;
    const value = glowAt(tz.zone.heat, task.glow, task.hold);
    // From grade 3 (#102): the color of the iron, and at grade 4 the water of the trough too.
    const color = task.colors ? colorAt(tz.zone.heat, task.colors) : null;
    const trough = zoneEnt(world, 'trough');
    const warm = tz.zone.form === 'water' && (trough?.zone.warm ?? 0) >= task.warmAfter;
    const right = color ? colorRight(color) : quenchResult(value, task.glow);
    // After two bent bars the smith holds the tongs (#210): a press before the red does not spoil the bar, and
    // he says what to wait for.
    if (!right && forgeHelped(tz) && color !== 'orange' && color !== 'yellow') {
      say(world, 'call', 'npc:smith', { key: 'mentor.show.smith.rest', happened: true });
      return;
    }
    const solved = right && !warm;
    if (tz.zone.quenches !== undefined) tz.zone.quenches += 1;
    commit(world, tz, task, { solved, first: tz.zone.quenches === undefined ? undefined : tz.zone.quenches === 1, parts: color ? [['dark', 'cherry', 'orange', 'yellow', 'cool'].indexOf(color)] : [Math.round(value * 10)], target: color ? 1 : Math.round(task.glow.hot * 10) });
    // The heat of the iron goes into the water: the steam over the trough grows with each piece.
    if (tz.zone.form === 'water' && trough) {
      trough.zone.warm += 1;
      const look = getEntity(world, 'trough:smith');
      if (look) look.look = `trough-steam-${Math.min(3, trough.zone.warm)}`;
    }
    // Out of the fire: what the water made lies on the anvil.
    delete tz.zone.pulled;
    delete tz.zone.hammer;
    iron.position = onAnvil(tz.zone.anvil);
    if (solved) {
      iron.look = task.made ?? 'blade';
      iron.item.set = true;
      tz.zone.heat = null;
      say(world, 'hiss', iron.id, { sound: 'sizzle', at: iron.position });
      // One word after each bar (#120: "no right/wrong per bar"): a right quench has its word too,
      // information about the task, not praise.
      // A level of more than one bar (grade 1 too, #127: "I pressed only one time and it was
      // finished."): each bar has its word and its pip.
      const bars = task.colors || (task.pieces ?? 1) > 1;
      if (bars) say(world, 'call', 'npc:smith', { key: 'smith.good', params: {}, happened: true });
      if (bars) hardPiece(world, tz, task, iron);
      else finish(world, tz, iron.position);
    } else {
      iron.look = 'iron-bent';
      tz.zone.bent = BEND;
      // The errors of the ore before the fire are no bent bars (#210).
      tz.zone.bends = (tz.zone.bends ?? 0) + 1;
      const early = color ? color === 'dark' || color === 'cool' : value > 0 && tz.zone.heat % (task.glow.rise + task.hold + task.glow.dim + task.glow.cold) < task.glow.rise;
      say(world, 'bend', iron.id, { sound: 'plank-down', early, color, warm });
      // The smith says what happened first, in words that a child knows (#70): not hot enough yet,
      // or cold again. From grade 3, the color that it had (#102); in warm water, the water, and he
      // points at the jar.
      // The iron horse says the color then and the color to wait for (#179: "Sắt chưa đủ nóng" did not
      // say when), and the bar goes back into the fire with the smith.
      const horse = tz.id === 'zone:trial-horse';
      const key = warm && right ? 'smith.warm' : color ? `smith.color.${color}.gac` : horse ? (early ? 'horse.bend.early' : 'horse.bend.late') : early ? 'smith.bend.early' : 'smith.bend.late';
      say(world, 'call', 'npc:smith', { key, happened: true });
      if (horse) {
        say(world, 'call', 'npc:smith', { key: 'horse.again', happened: true });
        const hearth = zoneEnt(world, 'hearth');
        if (hearth) {
          tz.zone.reheat = true;
          world.events.push({ type: 'glowThings', ids: [hearth.id] });
        }
      }
      // After a wrong color the smith names the right one and holds the gấc up next to the iron
      // again (#127: "Why doesn't he just tell me what color he wants?").
      const gac = color && key !== 'smith.warm' ? getEntity(world, 'gac:smith') : null;
      if (gac) {
        tz.zone.gacBack = GAC_SHOW;
        gac.position = { x: iron.position.x + 0.8, y: iron.position.y + 1.2, z: iron.position.z, facing: 0 };
      }
      if (key === 'smith.warm') {
        const smith = getEntity(world, 'npc:smith');
        const jar = zoneEnt(world, 'jar');
        if (smith && jar) smith.gesture = { act: 'point', x: jar.position.x, z: jar.position.z, t: 3 };
        if (jar) world.events.push({ type: 'glowThings', ids: [...jar.zone.items] });
      }
    }
  } else if (want.act === 'give') {
    const basket = zoneEnt(world, 'basket');
    const healer = query(world, 'person').find((p) => p.person.ref === 'healer');
    if (!giveReady(world, e.position)) return;
    const counts = {};
    for (const id of basket.zone.items) {
      const k = getEntity(world, id)?.item.kind.slice(5);
      if (k) counts[k] = (counts[k] ?? 0) + 1;
    }
    const need = basket.zone.need ?? task.each;
    const want = (k) => (typeof need === 'number' ? need : need[k]);
    const result = basketResult(counts, basket.zone.kinds, need);
    // A part of the basket is empty: the child is not done yet, and this is no count (#237: the bunches came out after two
    // of three kinds, "NOOO my leaves are out of the basket!"). Each bunch stays in, and she points at the empty part.
    const empty = basket.zone.kinds.find((k) => want(k) > 0 && !counts[k]);
    if (empty) {
      tz.zone.fails += 1;
      const sign = getEntity(world, `sign:healer:basket-${empty}`);
      const p = sign?.position ?? basket.position;
      if (healer) {
        healer.gesture = { act: 'point', x: p.x, z: p.z, t: 3 };
        say(world, 'call', healer.id, { key: 'healer.empty', params: { herb: { key: `herb.name.${empty}` } } });
      }
      world.events.push({ type: 'glowThings', ids: [sign?.id, `sign:healer:bed-${empty}`, `zone:bed-${empty}`].filter((id) => id && getEntity(world, id)) });
      return;
    }
    commit(world, tz, task, { solved: result.solved, parts: basket.zone.kinds.map((k) => counts[k] ?? 0), target: basket.zone.kinds.reduce((a, k) => a + want(k), 0) });
    if (result.solved) {
      for (const id of basket.zone.items) removeEntity(world, id);
      basket.zone.items = [];
      const b = getEntity(world, 'basket:healer');
      if (b) b.look = 'basket-full';
      say(world, 'given', basket.id, { sound: 'pickup' });
      finish(world, tz, b?.position);
    } else {
      // The healer takes the bunches out and lays each kind in a row in front of the basket, so
      // that she counts each row aloud with the child (#61: before, the extra herbs flew back at
      // once, and the count counted nothing). After the count, all the bunches go back into the
      // basket: the child takes the extra out (#160: the extra went back to the beds with no act of
      // the child, and then bà lang praised a basket that the child did not fix). While they lie in
      // the rows, a tap does not take them.
      const extra = [];
      basket.zone.kinds.forEach((k, row) => {
        const bunches = basket.zone.items.map((id) => getEntity(world, id)).filter((h) => h?.item.kind === `herb-${k}`);
        bunches.forEach((h, i) => {
          h.item.set = true;
          h.position = { ...basketRowAt(basket.zone, row, i), y: basket.zone.y, facing: 0 };
          if (i >= want(k)) extra.push(h.id);
        });
      });
      const n = basket.zone.items.length;
      // The count of the healer: each bunch, and the empty end of each short row (src/core/mentoring.js).
      const extraKinds = new Set(extra.map((id) => getEntity(world, id)?.item.kind)).size;
      tz.zone.lay = { t: layTime(n, basket.zone.kinds.length, extraKinds), ids: [] };
      say(world, 'nope', healer?.id ?? basket.id, { sound: 'tap' });
    }
  } else if (want.act === 'mark') {
    const stem = getEntity(world, 'stem:woodcutter');
    const s = tz.zone.stem;
    if (!stem || stem.hidden || tz.zone.cut) return;
    const at = Math.round(want.at);
    if (at <= 0 || at >= s.length) return;
    const id = `chalk:woodcutter:${at}`;
    const off = tz.zone.marks.includes(at);
    if (off) {
      tz.zone.marks = tz.zone.marks.filter((m) => m !== at);
      tz.zone.resets += 1;
      removeEntity(world, id);
    } else {
      tz.zone.marks.push(at);
      addEntity(world, { id, keep: true, position: { x: s.x + at, y: s.y, z: s.z, facing: 0 }, look: 'chalk-band' });
    }
    say(world, 'mark', stem.id, { at, off, sound: 'tap' });
    // At the first mark of the child, the woodcutter says once what the see-through chalk is (#109).
    if (!off && e.id === 'hero' && !tz.zone.ghostSaid) {
      tz.zone.ghostSaid = true;
      const person = query(world, 'person').find((p) => p.person.ref === 'woodcutter' && !p.hidden);
      if (person) say(world, 'call', person.id, { key: 'woodcutter.ghost', params: {} });
      // A level of more than two pieces (#118: after one mark the button was the knife, and a girl
      // of grade 5 cut with one mark two times): the button stays the chalk until the marks are
      // enough, and the woodcutter says it once.
      const parts = marksFor(tz, task) + 1;
      if (person && parts > 2) say(world, 'call', person.id, { key: 'woodcutter.needMarks', params: { m: { key: `num.${parts}` }, k: { key: `num.${parts - 1}` } } });
    }
  } else if (want.act === 'restem') {
    // After a wrong cut the child waits for no whole count (#241: twelve seconds with an empty button): the new stem comes.
    if (canRestem(tz.zone)) tz.zone.cut = 1e-3;
  } else if (want.act === 'aim') {
    // While the button is down, the mark of the slash goes up the culm, one ring at a time.
    const culm = getEntity(world, `culm:staffs:${want.culm}`);
    if (!culm || tz.zone.cut) return;
    tz.zone.aim = { culm: want.culm, at: 1, t: 0 };
    delete tz.zone.quick;
    // A second press (a double tap) starts the mark again at the first ring.
    removeEntity(world, 'aim:staffs');
    addEntity(world, { id: 'aim:staffs', position: { ...culm.position, y: culm.position.y + 1 }, look: 'chalk' });
    // The first ring has its count too (#168: the voice counts the rings while the button is down).
    say(world, 'ring', tz.id, { culm: want.culm, at: 1, sound: 'tap' });
  } else if (want.act === 'slash') {
    // A slash at the height of the hand on a standing culm: the top falls away, and the piece from
    // the ground to the cut stands in its place (the staff). The pieces stand side by side in the
    // row, so that the heights are easy to compare.
    const c = tz.zone.clump;
    const i = want.culm;
    const culm = getEntity(world, `culm:staffs:${i}`);
    // The height of the slash: the mark that went up while the button was down.
    const aim = tz.zone.aim;
    delete tz.zone.aim;
    removeEntity(world, 'aim:staffs');
    if (want.at == null && aim?.culm !== i) return;
    // The cut is at the mark that the screen showed at the release (#168: the cut followed the clock
    // of the touch and the mark the clock of the world, and on a slow phone a boy of K got six
    // rings, two, six, three, and never four; Shneiderman 1983): the height of the mark of the
    // world, never the time of the touch. A quick tap does not cut (#161: each tap of a girl of
    // grade 1 cut at the first ring, and she never learned to hold the button): the mark shows at
    // the first ring, and the person says to hold the button longer.
    const heldFor = aim?.t ?? want.held ?? 0;
    const goal = ringHelp(tz, task);
    if (want.at == null && aim?.culm === i && (heldFor < AIM_RISE || (goal && aim.at < goal)) && culm && !tz.zone.cut) {
      addEntity(world, { id: 'aim:staffs', position: { ...culm.position, y: culm.position.y + 1 }, look: 'chalk' });
      tz.zone.quick = QUICK_SHOW;
      return say(world, 'quick', tz.id, { culm: i, sound: 'tap' });
    }
    const at = Math.round(want.at ?? aim.at);
    if (!c || !culm || tz.zone.cut || at < 1 || at >= task.height) return;
    if (at > task.reach) return say(world, 'high', tz.id, { culm: i, sound: 'tap' });
    removeEntity(world, culm.id);
    tz.zone.pieces[i] = at;
    addEntity(world, { id: `stump:staffs:${i}`, keep: true, item: { kind: 'stump', size: at, slot: i, task: 'trial-staffs', zone: null, held: null, set: true, fixed: true }, position: { ...culm.position }, look: `stump-${at}` });
    say(world, 'slash', tz.id, { culm: i, at, sound: 'plank-up' });
    if (tz.zone.pieces.includes(null)) return;
    const result = staffResult(tz.zone.pieces, task.length ?? null);
    commit(world, tz, task, { solved: result.solved, parts: [...tz.zone.pieces], target: task.height });
    if (result.solved) {
      // Equal staffs, tied into a bundle for the men of the village.
      tz.zone.pieces.forEach((_, j) => removeEntity(world, `stump:staffs:${j}`));
      removeEntity(world, 'sample:staffs');
      addEntity(world, { id: 'staffs:bamboo', keep: true, position: { x: c.x + 3, y: c.y, z: c.z - (task.parts - 1) * CULM_STEP / 2, facing: 0 }, look: `staffs-${task.parts}` });
      say(world, 'chop', tz.id, { sound: 'plank-up', pieces: [...tz.zone.pieces] });
      finish(world, tz, getEntity(world, 'staffs:bamboo')?.position);
    } else {
      // The pieces that are not equal to the others break, and their culms grow again.
      const pieces = [...tz.zone.pieces];
      for (const j of result.broken) {
        removeEntity(world, `stump:staffs:${j}`);
        tz.zone.pieces[j] = null;
      }
      tz.zone.cut = NEW_STEM;
      // The pieces of the break, for the count of the person (#161).
      tz.zone.snapped = { pieces, broken: [...result.broken] };
      say(world, 'snap', tz.id, { pieces, broken: result.broken, sound: 'plank-down' });
    }
  } else if (want.act === 'cut') {
    const s = tz.zone.stem;
    const person = query(world, 'person').find((p) => p.person.ref === 'woodcutter');
    if (!s || !tz.zone.marks.length || tz.zone.cut || (person && !near(person.position, REACH + 3))) return;
    // A stem of parts (#102): each piece against the length that the task asks for.
    const plan = tz.zone.plan?.form && tz.zone.plan.form !== 'equal' ? tz.zone.plan : null;
    const parts = plan ? plan.want.length : task.parts;
    const equal = cutResult(tz.zone.marks, s.length, parts);
    const frac = plan ? fracCut(equal.pieces, plan) : null;
    const result = frac ? { solved: frac.solved, pieces: equal.pieces } : equal;
    commit(world, tz, task, { solved: result.solved, parts: result.pieces, target: s.length });
    for (const m of tz.zone.marks) removeEntity(world, `chalk:woodcutter:${m}`);
    for (const e of query(world, 'position').filter((x) => String(x.id).startsWith('old:woodcutter:'))) removeEntity(world, e.id);
    // The marks of this try, for the grey chalk on the new stem (#118).
    tz.zone.lastMarks = plan ? null : [...tz.zone.marks];
    tz.zone.marks = [];
    const stem = getEntity(world, 'stem:woodcutter');
    // The pieces lie side by side, so that the child sees them, and the woodcutter counts the
    // rings of each piece (the move count, src/core/mentoring.js). After a wrong cut the wrong one
    // glows, and then a new stem comes, with that piece beside it (#48, #75, #209: the pieces were gone
    // before the child saw which one was short). After a right cut he says that the pieces are equal, and
    // then they are tied into a bundle (#80: the stem went away with no count and no line). With a
    // wrong number of pieces, the piece that glows is a long one, never a piece of the
    // right length (#98).
    if (result.solved) for (const e of query(world, 'position').filter((x) => /^(sample|tool):woodcutter:/.test(x.id))) removeEntity(world, e.id);
    const bad = result.solved ? null : frac ? frac.bad : badPiece(result.pieces, task.parts);
    const short = bad ? bad.i : null;
    if (stem) stem.hidden = true;
    const n = result.pieces.length;
    result.pieces.forEach((len, i) => {
      addEntity(world, { id: `piece:woodcutter:${i}`, keep: true, position: { x: s.x, y: s.y, z: s.z + (i - (n - 1) / 2) * PIECE_ROW, facing: Math.PI / 2 }, look: `piece-${len}` });
    });
    // The check of a cut of parts is the lays of the woodcutter (layCount), with the line of the
    // piece that is not its length in it.
    // The levels of K, grade 1, and grade 2 (#118): the count of a child of K and grade 1 is one
    // number for each piece, and after a wrong cut with the right number of pieces, the part of the
    // long piece that sticks out glows ("Khúc này dài hơn.").
    const quick = !plan && (tz.zone.level ?? 0) === 0;
    const diff = !plan && (tz.zone.level ?? 0) <= 1 && !result.solved && result.pieces.length === parts && Math.max(...result.pieces) > Math.min(...result.pieces);
    const count = plan ? layCount(result.pieces, plan, result.solved, bad) : cutCount(result.pieces, quick);
    const show = plan ? 0 : diff ? DIFF_SHOW : SHORT_SHOW;
    tz.zone.cutQuick = quick;
    tz.zone.cutDiff = diff;
    tz.zone.cutPieces = [...result.pieces];
    tz.zone.cutParts = parts;
    tz.zone.cutPlan = plan;
    tz.zone.cutBad = bad;
    tz.zone.cutAt = 0;
    tz.zone.cut = (short === null ? count : count + show) + (result.solved ? CUT_STAY_RIGHT : CUT_STAY);
    tz.zone.cutSolved = result.solved;
    // After a cut with too many pieces, the woodcutter shows one time that a tap on a mark takes it
    // off, when the child marks too many again (#80: no child found that).
    if (!result.solved && result.pieces.length > parts) tz.zone.tooMany = parts;
    // A stem of parts gives one piece for the bridge; the other pieces stay by the stem.
    tz.zone.sticks = plan ? 1 : task.parts;
    if (!result.solved) say(world, 'snap', `zone:trial-woodcutter`, { pieces: result.pieces, short: short === null || bad.long ? null : result.pieces[short], long: bad?.long ? result.pieces[short] : null, sound: 'plank-down' });
  }
}

// A child can go on this long after a wrong cut (seconds).
export const CUT_AGAIN = 3;
export const canRestem = (zone) => Boolean(zone?.cut && !zone.cutSolved && zone.cutPieces && (zone.cutAt ?? 0) >= CUT_AGAIN);
// The marks that a cut of the woodcutter needs: one less than the pieces of the level (#118).
export function marksFor(tz, task) {
  const plan = tz.zone.plan?.form && tz.zone.plan.form !== 'equal' ? tz.zone.plan : null;
  return (plan ? plan.want.length : task?.parts ?? 2) - 1;
}
// After a wrong cut of two pieces (#118: a boy of K cut five times and nobody told him which way to
// move the chalk): the new stem keeps the chalk of the last try, thin and grey, and the woodcutter
// points from it toward the long piece: "Vạch dịch về phía này một chút."
const HAND_ID = 'why:woodcutter:hand';
const HAND_TIME = 5; // seconds
const HAND_OUT = 2.1; // half blocks beside the bamboo
const HAND_GO = 1.4; // seconds of one way of the hand
const HAND_FAR = 2.4; // half blocks: always the same way, so that the hand shows a direction and no place
function moveHint(world, tz, pieces) {
  const marks = tz.zone.lastMarks;
  delete tz.zone.lastMarks;
  if (!marks || marks.length !== 1 || pieces.length !== 2 || pieces[0] === pieces[1]) return;
  const s = tz.zone.stem;
  const m = marks[0];
  addEntity(world, { id: `old:woodcutter:${m}`, keep: true, position: { x: s.x + m, y: s.y, z: s.z, facing: 0 }, look: 'chalk-old' });
  // The first piece lies from the start of the stem to the mark: when it is the long one, the mark
  // moves toward the start.
  const way = pieces[0] > pieces[1] ? -1 : 1;
  const person = query(world, 'person').find((p) => p.person.ref === 'woodcutter' && !p.hidden);
  if (!person) return;
  say(world, 'call', person.id, { key: 'woodcutter.move', params: {}, happened: true });
  person.gesture = { act: 'point', x: s.x + m + way * 1.5, z: s.z, t: HAND_TIME };
  // A hand goes along the bamboo from the old chalk to the long side, again and again (#217: "về phía này một chút"
  // did not say which way). It goes with the next mark, in front of the bamboo, where the camera sees it.
  addEntity(world, { id: HAND_ID, keep: true, position: { x: s.x + m, y: s.y, z: s.z, facing: (way * Math.PI) / 2 }, look: 'way-hand', along: { x: s.x + m, z: s.z, way, t: 0 } });
  // The first time: a tap on the stem chooses the place of the mark.
  if (!tz.zone.tapSaid) {
    tz.zone.tapSaid = true;
    say(world, 'call', person.id, { key: 'woodcutter.tap', params: {} });
  }
}

// The check of the desks of grade 4 (#101): the desks are equal, the box has less than one rod for
// each desk, and no rod is left on the heap or the mat. The count is the mentor's (deskSteps).
function checkDesks(world, tz, task, teacher) {
  const plan = tz.zone.plan;
  const sums = Array.from({ length: plan.k }, (_, i) => sizeSum(world, zoneEnt(world, `desk-${i}`)?.zone));
  const box = sizeSum(world, zoneEnt(world, 'box')?.zone);
  const left = sizeSum(world, zoneEnt(world, 'rods')?.zone) + sizeSum(world, zoneEnt(world, 'mat')?.zone) + inHands(world);
  const solved = left === 0 && sums.every((v) => v === sums[0]) && box < plan.k;
  commit(world, tz, task, { solved, parts: [...sums, box], target: plan.n });
  if (solved) finish(world, tz, zoneEnt(world, 'desk-0')?.position);
  else say(world, 'nope', teacher?.id ?? tz.id, { sound: 'tap' });
}
// The check of the table of grade 5 (#101): big bundles, bundles, and rods make the number.
function checkTable(world, tz, task, teacher) {
  const plan = tz.zone.plan;
  const table = zoneEnt(world, 'table');
  if (!table?.zone.items.length) return;
  const sum = sizeSum(world, table.zone);
  const solved = sum === plan.x;
  commit(world, tz, task, { solved, parts: [sum], target: plan.x });
  if (solved) {
    for (const id of table.zone.items) {
      const e = getEntity(world, id);
      if (e) e.item.set = true;
    }
    finish(world, tz, table.position);
  } else say(world, 'nope', teacher?.id ?? tz.id, { sound: 'tap' });
}

// A tray of bowls goes into the pot of Gióng: each full ten, Gióng eats and grows one head taller;
// the rest stays in the pot. Each ten is a commit. The tray comes back full to the path.
function feed(world, tz, thing, env) {
  const def = env.trials?.trials.find((t) => t.id === tz.zone.trial);
  const task = taskFor(env, tz.zone);
  const size = thing.item.size;
  const home = zoneEnt(world, thing.item.home);
  // The choice of the child: the size of the tray, and the steps of the walk with it (for the log).
  say(world, 'carry', tz.id, { task: tz.zone.trial, size, ticks: world.tick - (thing.item.since ?? world.tick) });
  removeEntity(world, thing.id);
  if (home) {
    addTray(world, home.zone, size, thing.item.task, tz, def.pace);
    packHeap(world, home.zone);
  }
  tz.zone.group.push(size);
  const r = feedResult(tz.zone.ones, size);
  if (r.grew) {
    const ten = tenResult(tz.zone.group, tz.zone.start, Object.keys(def.trays).map(Number).sort((a, b) => a - b));
    commit(world, tz, task, { solved: ten.solved, efficient: ten.efficient, first: true, parts: [...tz.zone.group], target: 10 - tz.zone.start });
    tz.zone.heads += r.grew;
    tz.zone.group = [];
    tz.zone.start = r.ones;
    const giong = getEntity(world, `npc:${def.grows ?? 'giong-boy'}`);
    if (giong) giong.look = `giong-boy-${Math.min(5, tz.zone.heads)}`;
    say(world, 'grow', tz.id, { heads: tz.zone.heads, ones: r.ones, sound: 'drum' });
  } else say(world, 'bowls', tz.id, { ones: r.ones, sound: 'tap' });
  tz.zone.ones = r.ones;
  const pot = getEntity(world, 'pot:rice');
  if (pot) pot.look = `rice-pot-${r.ones}`;
  if (tz.zone.heads >= task.heads) finish(world, tz, pot?.position);
}

// The iron of the trial of the smith turns red in the small hearth behind the anvil (#209: it turned red
// on the anvil while the smith said "trong lửa"). After the water it lies on the anvil: hard, or bent.
const FIRE_SPOT = { x: -2.8, z: -2.8 }; // half blocks from the anvil to the hearth: behind it in the first view
const fireSpot = (a) => ({ x: a.x + FIRE_SPOT.x, y: a.y, z: a.z + FIRE_SPOT.z });
const inFire = (a) => ({ ...fireSpot(a), y: a.y + 1, facing: Math.PI / 2 });
// The bar of the iron horse in the big hearth, on the side of the anvil. After the red it lies on the anvil, and the
// smiths hit it HAMMER seconds long; its heat waits, so the child has the same time to dip it as before.
const inHearth = (world) => {
  const h = getEntity(world, 'hearth:horse')?.position ?? zoneEnt(world, 'hearth').position;
  return { x: h.x, y: h.y + 1.2, z: h.z, facing: Math.PI / 2 };
};
export const HAMMER = 2.6;
export const HAMMER_HITS = [0.8, 1.6, 2.4]; // seconds of each blow
const onAnvil = (a) => ({ x: a.x, y: a.y + 1, z: a.z, facing: Math.PI / 2 });
// The iron in the fire (the demo piece of the smith, or the iron of the child).
function addIron(world, tz, id) {
  addEntity(world, { id, keep: true, item: { kind: 'iron', size: 2, task: 'trial-smith', zone: null, held: null, set: true, fixed: true }, position: inFire(tz.zone.anvil), look: 'iron-0' });
  say(world, 'fire', tz.id, { sound: 'lantern' });
}

// The help at the fire after GUIDE_FAILS bent bars, and the red of the bar now.
const RED_STAY = 15;
const forgeHelped = (tz) => (tz.zone.bends ?? 0) >= GUIDE_FAILS;
const forgeRed = (z, task) => (task.colors ? colorRight(colorAt(z.heat, task.colors)) : quenchResult(glowAt(z.heat, task.glow, task.hold), task.glow));

function tickForge(world, tz, dt, env) {
  const task = taskFor(env, tz.zone);
  if (tz.zone.gacBack) {
    tz.zone.gacBack -= dt;
    const gac = getEntity(world, 'gac:smith');
    if (tz.zone.gacBack <= 0) {
      delete tz.zone.gacBack;
      if (gac) gac.position = { ...gacBench(tz.zone.anvil), facing: 0 };
    }
  }
  // After the demo of the smith, the iron of the child comes on the anvil (at grade 5, the two
  // pieces of the fair test first).
  if (tz.zone.next) {
    tz.zone.next -= dt;
    if (tz.zone.next > 0) return;
    delete tz.zone.next;
    tz.zone.heat = 0;
    if (tz.zone.form === 'fair' && !tz.zone.tested) startTest(world, tz);
    else addIron(world, tz, 'iron:smith');
  }
  if (tz.zone.test) return tickTest(world, tz, task, dt);
  const iron = getEntity(world, tz.zone.iron ?? 'iron:smith');
  if (!iron || tz.zone.heat === null) return;
  if (tz.zone.bent) {
    tz.zone.bent -= dt;
    if (tz.zone.bent > 0) return;
    delete tz.zone.bent;
    tz.zone.heat = 0;
    // The bent bar of the trial goes back into the fire.
    if (tz.zone.reheat !== true) Object.assign(iron, { position: inFire(tz.zone.anvil), look: 'iron-0' });
    // The bar of the iron horse goes back into the fire for REHEAT seconds (#179: "Mình nung lại
    // nhé."), and then it turns red there again.
    if (tz.zone.reheat === true) {
      tz.zone.reheat = REHEAT;
      Object.assign(iron, { position: inHearth(world), look: 'iron-0' });
      return;
    }
  }
  if (typeof tz.zone.reheat === 'number') {
    tz.zone.reheat -= dt;
    if (tz.zone.reheat > 0) return;
    // Its heat waits for the child at the anvil (#179: the red came while the child was away at the pile of ore).
    delete tz.zone.reheat;
    iron.glow = 0;
    iron.look = 'iron-0';
    tz.zone.heat = 0;
    tz.zone.waitHero = true;
    say(world, 'fire', tz.id, { sound: 'lantern', again: true });
  }
  if (tz.zone.waitHero) {
    const h = getEntity(world, 'hero');
    if (!h || Math.hypot(h.position.x - tz.zone.anvil.x, h.position.z - tz.zone.anvil.z) > REACH + 3) return;
    delete tz.zone.waitHero;
  }
  // The blows on the red bar: its heat waits.
  if (tz.zone.hammer) {
    const from = HAMMER - tz.zone.hammer;
    tz.zone.hammer -= dt;
    for (const t of HAMMER_HITS) if (t > from && t <= from + dt) world.events.push({ type: 'forgehit', x: tz.zone.anvil.x, z: tz.zone.anvil.z, sound: 'keng' });
    if (tz.zone.hammer > 0) return;
    delete tz.zone.hammer;
    say(world, 'glow', iron.id, { sound: 'lantern' });
    return;
  }
  // With his help, the red stays until the child dips the bar (at most RED_STAY seconds).
  if (forgeHelped(tz) && forgeRed(tz.zone, task) && (tz.zone.redFor ?? 0) < RED_STAY) tz.zone.redFor = (tz.zone.redFor ?? 0) + dt;
  else {
    tz.zone.heat += dt;
    if (!forgeRed(tz.zone, task)) delete tz.zone.redFor;
  }
  let hot;
  if (task.colors) {
    // The colors of the fire (#102): no sound and no glow of the cue says when.
    const color = colorAt(tz.zone.heat, task.colors);
    iron.color = color;
    iron.look = color === 'cool' ? 'iron-0' : `iron-${color}`;
    hot = colorRight(color);
  } else {
    const value = glowAt(tz.zone.heat, task.glow, task.hold);
    // The iron turns hot: a sound, so that the child hears the moment too.
    if ((iron.glow ?? 0) < task.glow.hot && quenchResult(value, task.glow)) {
      if (tz.id === 'zone:trial-horse') {
        Object.assign(tz.zone, { pulled: true, hammer: HAMMER });
        iron.position = onAnvil(tz.zone.anvil);
        say(world, 'anvil', iron.id, { sound: 'plank-down' });
      } else say(world, 'glow', iron.id, { sound: 'lantern' });
    }
    // The red went out on the anvil, and no dip came: the bar goes back into the fire.
    if (tz.zone.pulled && value <= 0) {
      delete tz.zone.pulled;
      iron.position = inHearth(world);
      say(world, 'fire', tz.id, { sound: 'lantern', again: true });
    }
    // Round down, so that a glow at or over hot is truly hot (the cue reads it).
    iron.glow = Math.floor(value * 100) / 100;
    iron.look = ironLook(value, task.glow);
    hot = quenchResult(value, task.glow);
  }
  // The demo: a moment after the iron turns hot, the smith drops it into the water and says when.
  if (!tz.zone.demo || !hot) return;
  // The first time, he holds the gấc up next to the hot iron (#120): "Sắt đỏ như quả gấc này thì
  // nhúng."
  const gac = task.colors && !tz.zone.gacShown ? getEntity(world, 'gac:smith') : null;
  if (gac) {
    tz.zone.gacShown = true;
    tz.zone.gacBack = GAC_SHOW;
    gac.position = { x: iron.position.x + 0.8, y: iron.position.y + 1.2, z: iron.position.z, facing: 0 };
    say(world, 'call', 'npc:smith', { key: 'smith.gac', params: {} });
  }
  tz.zone.demoHot = (tz.zone.demoHot ?? 0) + dt;
  if (tz.zone.demoHot < DEMO_WAIT) return;
  const a = tz.zone.anvil;
  iron.look = task.made ?? 'blade';
  iron.position = { x: a.x - 2.4, y: a.y, z: a.z + 0.6, facing: Math.PI / 2 };
  delete iron.solid;
  delete iron.glow;
  delete tz.zone.demo;
  delete tz.zone.demoHot;
  delete tz.zone.iron;
  tz.zone.heat = null;
  tz.zone.next = DEMO_NEXT;
  say(world, 'hiss', iron.id, { sound: 'sizzle', at: iron.position });
  if (!task.colors) say(world, 'call', 'npc:smith', { key: 'smith.quench.show' });
}
// The gấc of the smith (#120): its place on the bench by the anvil, and the seconds that he holds
// it up next to the iron.
const GAC_SHOW = 3;
const gacBench = (a) => ({ x: a.x + 1.6, y: a.y + 0.5, z: a.z - 1.4 });

// A hard piece of the smith (#102): it goes to the row of pieces beside the anvil, and the next
// iron comes, until the pieces of the task are done.
const BLADE_ROW = 0.7; // half blocks between two pieces of the row
function hardPiece(world, tz, task, iron) {
  tz.zone.hard += 1;
  if (tz.zone.hard >= (task.pieces ?? 1)) return finish(world, tz, iron.position);
  const a = tz.zone.anvil;
  removeEntity(world, iron.id);
  addEntity(world, { id: `blade:smith:${tz.zone.hard}`, keep: true, position: { x: a.x - 2.4, y: a.y, z: a.z + 0.6 + tz.zone.hard * BLADE_ROW, facing: Math.PI / 2 }, look: 'bar-hard' });
  tz.zone.heat = null;
  tz.zone.next = DEMO_NEXT;
  success(world, tz, a);
}

// The fair test of grade 5 (#102): the smith takes two pieces out of the same fire at the same
// time, cherry red, and lays them on the anvil. A press puts one into the water, and a tap on the
// rack puts the other in the air. Then he bends both.
const TEST_CHECK = 1.6; // seconds after the second piece: the smith bends both
const TEST_SHOW = 4.5; // seconds: the bent piece and the hard piece lie there, and he says why
const BEND_EACH = 2.6; // seconds: the smith bends one bar, and says what it did (#120)
const BEND_SLOW = 1.4; // seconds: the bend itself, slowly, in the hands of the smith (#153)
const BAR_SIDE = 0.7; // half blocks: the two bars lie side by side on the anvil for the compare
function startTest(world, tz) {
  const a = tz.zone.anvil;
  ['iron:smith', 'iron:smith-b'].forEach((id, i) => {
    removeEntity(world, id);
    addEntity(world, { id, keep: true, item: { kind: 'iron', size: 2, task: 'trial-smith', zone: null, held: null, set: true, fixed: true }, position: { x: a.x, y: a.y + 1, z: a.z + (i ? 0.45 : -0.45), facing: Math.PI / 2 }, look: 'bar-cherry' });
  });
  tz.zone.heat = null;
  tz.zone.test = { t: 0, tries: [] };
  say(world, 'fire', tz.id, { sound: 'lantern' });
}
// A move of a piece of the test: into the water (how 'water') or onto the rack ('rack').
function testMove(world, tz, how) {
  const test = tz.zone.test;
  if (!test || test.check != null) return;
  const id = ['iron:smith', 'iron:smith-b'].find((x) => !test.tries.some((q) => q.id === x) && getEntity(world, x));
  if (!id) return;
  const iron = getEntity(world, id);
  const k = test.tries.length;
  test.tries.push({ id, how, t: test.t });
  if (how === 'water') {
    const t = zoneEnt(world, 'trough').zone;
    iron.position = { x: t.x + 1 + k * 1.2, y: t.y + 0.6, z: t.z + 1, facing: 0 };
    iron.look = 'bar-0';
    say(world, 'hiss', iron.id, { sound: 'sizzle', at: iron.position });
  } else {
    const r = tz.zone.rack;
    iron.position = { x: r.x, y: r.y + 1.45, z: r.z + 0.4 + k * 1.2, facing: 0 };
    say(world, 'rack', iron.id, { sound: 'plank-down' });
  }
  if (test.tries.length < 2) return;
  // A guess before the bend (#127: "it didn't ask me to guess first, it just showed me"): with one
  // bar in the water and one on the rack, the child puts a pebble by the bar that will stay
  // straight (a tap on a bar and a press). Two bars the same way are no test: the bend comes.
  if (new Set(test.tries.map((q) => q.how)).size === 2) {
    test.guessWait = true;
    world.events.push({ type: 'glowThings', ids: test.tries.map((q) => q.id) });
    say(world, 'call', 'npc:smith', { key: 'smith.guess.ask', params: {}, happened: true });
  } else test.check = TEST_CHECK;
}
// The pebble of the guess by a bar of the fair test; then the bend.
function guessPebble(world, tz, piece) {
  const test = tz.zone.test;
  const bar = test?.guessWait ? getEntity(world, piece) : null;
  if (!bar || !test.tries.some((q) => q.id === piece)) return;
  delete test.guessWait;
  test.guess = piece;
  addEntity(world, { id: 'pebble:smith', keep: true, position: { x: bar.position.x + 0.9, y: bar.position.y, z: bar.position.z, facing: 0 }, look: 'stone' });
  say(world, 'pebble', tz.id, { item: piece, sound: 'plank-down' });
  test.check = TEST_CHECK;
}
function tickTest(world, tz, task, dt) {
  const test = tz.zone.test;
  test.t += dt;
  // A piece on the rack cools in the air, slowly: it goes dark red.
  for (const q of test.tries) if (q.how === 'rack' && test.t - q.t > 2 && test.stage == null) getEntity(world, q.id).look = 'bar-dark';
  if (test.check == null) return;
  test.check -= dt;
  if (test.check > 0) return;
  const r = fairResult(test.tries);
  if (test.stage == null) {
    tz.zone.commits += 1;
    if (!r.compare) tz.zone.fails += 1;
    say(world, 'skill', tz.id, { ...trialSkill(task, { solved: r.compare, first: tz.zone.commits === 1, parts: test.tries.map((q) => (q.how === 'water' ? 1 : 0)), target: 1 }), fair: r.fair, compare: r.compare, ...(test.guess ? { guess: test.tries.find((q) => q.id === test.guess)?.how === 'water' } : {}) });
    test.stage = 0;
    test.stageT = 0;
    test.sub = 'take';
  }
  test.stageT -= dt;
  if (test.stageT > 0) return;
  const smith = getEntity(world, 'npc:smith');
  const anvil = getEntity(world, 'anvil:smith')?.position ?? tz.zone.anvil;
  // The smith bends each bar in his hands at the anvil, one after the other, in a close view (#120,
  // #153: "But I could not really SEE the bar bend, I only heard him say cong roi."): he takes the
  // bar to the anvil, bends it slowly (the bar from the rack goes to a V of about 60 degrees and
  // stays; the bar from the water bends a little under his push and springs back), says what it
  // did, and lays it on the anvil beside the other one.
  if (test.stage < test.tries.length) {
    const q = test.tries[test.stage];
    const bar = getEntity(world, q.id);
    const slot = (k) => ({ x: anvil.x, y: anvil.y, z: anvil.z + (k ? BAR_SIDE : -BAR_SIDE), facing: Math.PI / 2 });
    if (test.sub === 'take') {
      Object.assign(bar.position, { x: anvil.x, y: anvil.y, z: anvil.z, facing: Math.PI / 2 });
      bar.look = q.how === 'water' ? 'bar-spring' : 'bar-bend30';
      // The other bar waits at its side of the anvil.
      for (const [k, o] of test.tries.entries()) if (k !== test.stage) Object.assign(getEntity(world, o.id).position, slot(k));
      if (smith) smith.gesture = { act: 'point', x: anvil.x, z: anvil.z, t: BEND_SLOW };
      // The view of the task, wide (#159: "the camera is so close and my see-through body is in the
      // way"): the whole smith, the two bars, and the pebble.
      const wide = [{ ...anvil }, ...(smith?.position ? [{ ...smith.position }] : []), ...test.tries.map((o) => ({ ...slot(test.tries.indexOf(o)) }))];
      world.events.push({ type: 'workView', key: 'smith-bend', points: wide, sight: wide });
      world.events.push({ type: 'glowThings', ids: [bar.id] });
      say(world, 'bend', tz.id, { sound: 'plank-down', test: true });
      test.sub = 'bend';
      test.stageT = BEND_SLOW;
      return;
    }
    if (test.sub === 'bend') {
      bar.look = q.how === 'water' ? 'bar-straight' : 'bar-bent';
      say(world, 'call', 'npc:smith', { key: q.how === 'water' ? 'smith.fair.bar.water' : 'smith.fair.bar.rack', params: {}, happened: true });
      test.sub = 'lay';
      test.stageT = BEND_EACH;
      return;
    }
    Object.assign(bar.position, slot(test.stage));
    test.stage += 1;
    test.sub = 'take';
    test.stageT = 0.4;
    return;
  }
  if (test.stage === test.tries.length && test.guess && !test.guessSaid) {
    // The pebble shows the guess: by the bar that stayed straight, or by the bent one (#127).
    test.guessSaid = true;
    const right = test.tries.find((q) => q.id === test.guess)?.how === 'water';
    const pebble = getEntity(world, 'pebble:smith');
    // The pebble lies on the anvil by the bar of the guess, beside the two bars (#153).
    const g = getEntity(world, test.guess);
    if (pebble && g) Object.assign(pebble.position, { x: g.position.x + 1.2, y: g.position.y, z: g.position.z });
    if (pebble) world.events.push({ type: 'glowThings', ids: [pebble.id] });
    say(world, 'call', 'npc:smith', { key: right ? 'smith.guess.right' : 'smith.guess.wrong', params: {}, happened: true });
    test.stageT = BEND_EACH;
    return;
  }
  if (test.stage === test.tries.length) {
    // Then why, for a child (#120: "he did not say WHY"); or what to change in the test.
    const ways = new Set(test.tries.map((q) => q.how));
    say(world, 'call', 'npc:smith', { key: r.compare ? 'smith.fair.why' : ways.has('water') ? 'smith.fair.water' : 'smith.fair.rack', happened: true });
    test.stage += 1;
    test.stageT = TEST_SHOW;
    return;
  }
  for (const id of ['iron:smith', 'iron:smith-b', 'pebble:smith']) removeEntity(world, id);
  delete tz.zone.test;
  if (r.compare) {
    // The test showed the way: then the rest of the pieces, one at a time, in the fire.
    tz.zone.tested = true;
    say(world, 'call', 'npc:smith', { key: 'smith.fair.rest', happened: true });
    tz.zone.next = DEMO_NEXT;
  } else startTest(world, tz);
}

// The look of the iron of the smith at a glow value (#70): bright red, with a glow and sparks, for
// the whole hot time (a quench then is right); dark red-brown under it; grey when cold. Never
// yellow: the smith says "đỏ rực", and the child waits for red.
export function ironLook(value, glow) {
  if (quenchResult(value, glow)) return 'iron-hot';
  return value >= glow.hot / 2 ? 'iron-warm' : 'iron-0';
}

// A gap that is still too wide (#233: "Chỗ này còn rộng": a boy looked everywhere for the place): the fisher walks to it
// on the bank, and then he points and says his line. The frame of the gap blinks, and a small fish swims through it.
const GAP_SPOT = 3; // half blocks from the row to the bank where he stands
const GAP_WALK = 3.5; // seconds: the longest wait for him
const GAP_SWIM = 2.4; // seconds of the fish from the trap to the river
const GAP_SWIMS = 4; // times
function showGap(world, tz, line, gap, id, key, who) {
  const mid = { x: line.zone.x + gap.from + gap.size / 2, z: line.zone.z };
  tz.zone.gapShow = { id, key, who: who.id, mid, look: `gap-frame-${Math.max(1, Math.round(gap.size))}`, t: 0, said: false };
  addEntity(world, { id, keep: true, position: { x: line.zone.x + gap.from, y: line.zone.y + WATER_UP, z: line.zone.z, facing: Math.PI / 2 }, look: tz.zone.gapShow.look });
  if (who.schedule) who.schedule.scene = { x: mid.x, z: mid.z - GAP_SPOT, until: (world.tick ?? 0) + Math.round(10 / STEP) };
}
function tickGap(world, tz, dt) {
  const g = tz.zone.gapShow;
  if (!g) return;
  const frame = getEntity(world, g.id);
  const fish = getEntity(world, 'fish:gap');
  if (!frame) {
    delete tz.zone.gapShow;
    if (fish) removeEntity(world, 'fish:gap');
    return;
  }
  g.t += dt;
  frame.look = Math.floor(g.t * 2) % 2 ? `${g.look}-dim` : g.look;
  const who = getEntity(world, g.who);
  if (!g.said && (!who || g.t >= GAP_WALK || !who.schedule || (g.t > 0.4 && Math.hypot(who.position.x - g.mid.x, who.position.z - g.mid.z) < GAP_SPOT + 1.5))) {
    g.said = true;
    if (who) {
      who.gesture = { act: 'point', x: g.mid.x, z: g.mid.z, t: 4 };
      say(world, 'call', who.id, { key: g.key, params: {}, happened: true });
    }
  }
  if (!g.said) return;
  g.swim = (g.swim ?? 0) + dt;
  if (g.swim > GAP_SWIM * GAP_SWIMS) {
    if (fish) removeEntity(world, 'fish:gap');
    return;
  }
  const k = (g.swim % GAP_SWIM) / GAP_SWIM;
  const position = { x: g.mid.x, y: frame.position.y, z: g.mid.z - 2 + 6 * k, facing: 0 };
  if (fish) fish.position = position;
  else addEntity(world, { id: 'fish:gap', keep: false, position, look: 'fish-sign' });
}

// The row that the fisher praises has equal gaps (#233): he moves its stakes a little, in view.
const EVEN_TIME = 1; // seconds
function startEven(world, tz, line, row, fisher) {
  const to = evenSlots(row.map((s) => s.item.slot), line.zone.length);
  if (row.every((s) => Math.abs(to.get(s.item.slot) - s.item.slot) < 0.05)) return false;
  // What the child made is the try of the child.
  tz.zone.rowMade = row.map((s) => s.item.slot);
  tz.zone.even = { t: 0, from: Object.fromEntries(row.map((s) => [s.id, s.item.slot])) };
  for (const s of row) s.item.slot = to.get(s.item.slot);
  if (fisher) say(world, 'call', fisher.id, { key: 'fisher.even', params: {}, happened: true });
  return true;
}
function tickEven(world, tz, line, dt) {
  const even = tz.zone.even;
  if (!even) return;
  even.t = Math.min(EVEN_TIME, even.t + dt);
  for (const [id, from] of Object.entries(even.from)) {
    const s = getEntity(world, id);
    if (s?.item.zone === 'line') s.position = { ...s.position, x: line.zone.x + from + (s.item.slot - from) * (even.t / EVEN_TIME) };
  }
  if (even.t >= EVEN_TIME) delete tz.zone.even;
}

// The tide: it comes in after some seconds; the row of stakes is the commit. Then it goes out and
// shows the trap: the fish stay in, or they swim out through the widest space.
function tickTide(world, tz, dt, env) {
  const tide = tz.zone.tide;
  const line = zoneEnt(world, 'line');
  const water = getEntity(world, 'tide:fisher');
  if (!tide || !line) return;
  const task = taskFor(env, tz.zone);
  const row = query(world, 'item').filter((s) => s.item.zone === 'line');
  tickGap(world, tz, dt);
  tickEven(world, tz, line, dt);
  // After the water, a row that lost its fish can change again: the press takes a stake (#200).
  if (tide.phase !== 'low') delete tz.zone.full;
  // From grade 3 the boat brings the stakes (#102): the tide comes when the row is at the float.
  if (tide.phase === 'low' && tz.zone.plan && tz.zone.plan.form !== 'gaps') return tickBoat(world, tz, line, water, dt);
  const heldStake = query(world, 'item').some((s) => s.item.held === 'hero' && String(s.id).startsWith('stake:fisher:'));
  if (tide.phase === 'low') ghostLine(world, tz, line, heldStake);
  if (tide.phase === 'low') noRoomLine(world, tz, line.zone, heldStake);
  // The clock of the tide starts at the first stake of the child (#48): the wait is the time of the
  // child, not of the talk or of the first step that the fisher shows.
  if (!tide.started) {
    // A stake that the hero puts on the line in this step (the place system runs before this one);
    // the stake of the first step that the fisher shows does not count.
    if (!world.events.some((ev) => ev.type === 'put' && ev.id === 'hero' && ev.zone === 'line')) return;
    tide.started = true;
    tide.t = 0;
  }
  // The tide of a task that the child left waits, and so do the lines of the fisher (#78: "Cắm
  // thêm cọc trước đã …" came at the beds of the healer, far from the river).
  if (tide.phase === 'low' && env.here && !env.here(tz.id.slice(5))) return;
  tide.t += dt;
  const held = query(world, 'item').some((s) => s.item.held === 'hero' && String(s.id).startsWith('stake:fisher:'));
  // While the child carries a stake to the row, the tide does not come (#76: the tide came first,
  // and the stake in the hands could not go in): the water stays low.
  if (tide.phase === 'low' && held) tide.t = Math.min(tide.t, tide.every - 10);
  if (tide.phase === 'low') {
    emptyPile(world, tz, line, row, held, dt);
    const hole = tz.zone.hole;
    if (hole && row.some((s) => s.item.slot > hole.from && s.item.slot < hole.from + hole.size)) {
      delete tz.zone.hole;
      delete tz.zone.holeBrought;
      removeEntity(world, 'why:fisher:space');
    }
    backHint(world, tz, line, row);
    holeStake(world, tz, line, row, held);
    // The row is at the float: a few seconds after the last stake, the water rises, and the fisher
    // says it (#78: the child put the row to the float, and nothing happened for a minute).
    const atFloat = rowAtFloat(row.map((s) => s.item.slot), line.zone.length);
    const now = [...row.map((s) => s.item.slot)].sort((a, b) => a - b).join(',');
    // The row that the fisher called full ("Đủ hàng rồi"): until it changes, a press takes no stake (#200).
    if (tz.zone.full !== undefined && tz.zone.full !== now) {
      delete tz.zone.full;
      delete tz.zone.rowMade;
    }
    if (world.events.some((ev) => (ev.type === 'put' || ev.type === 'pick') && ev.id === 'hero')) tide.still = 0;
    else tide.still = (tide.still ?? 0) + dt;
    // A row at the float with a space wider than the space of the fisher: he points at the space,
    // the space glows, and he says it; the water waits for the child (#138: "Again? I thought I was
    // done at the red phao."). The glow goes when a stake stands in the space. After an escape, the
    // hole has its own help (#96).
    const wide = tz.zone.wide;
    if (wide && (now !== wide.row || !atFloat)) {
      delete tz.zone.wide;
      removeEntity(world, 'why:fisher:wide');
    }
    const slots = [...new Set([0, ...row.map((s) => s.item.slot)])].sort((a, b) => a - b);
    // A last stake beside the float counts as the end of the row, as in the try of the row (stakeResult).
    if (slots.at(-1) >= line.zone.length - 1) slots[slots.length - 1] = line.zone.length;
    let gap = null;
    for (let i = 1; i < slots.length; i++) if (slots[i] - slots[i - 1] > line.zone.space && (!gap || slots[i] - slots[i - 1] > gap.size)) gap = { from: slots[i - 1], size: slots[i] - slots[i - 1] };
    if (atFloat && gap && !held && !tz.zone.wide && !tz.zone.hole && tide.still >= FLOAT_WAIT && tide.t < tide.every - FLOAT_RISE) {
      tz.zone.wide = { row: now, ...gap };
      const fisher = query(world, 'person').find((p) => p.person.ref === 'fisher' && !p.hidden);
      showGap(world, tz, line, gap, 'why:fisher:wide', 'mentor.fisher.wide', fisher ?? { id: null });
    } else if (atFloat && (!gap || tz.zone.hole) && !held && now !== tide.last && tide.still >= FLOAT_WAIT && tide.t < tide.every - FLOAT_RISE) {
      tide.t = tide.every - FLOAT_RISE;
      const fisher = query(world, 'person').find((p) => p.person.ref === 'fisher' && !p.hidden);
      if (!gap) startEven(world, tz, line, row, fisher);
      tz.zone.full = [...row.map((s) => s.item.slot)].sort((a, b) => a - b).join(',');
      if (fisher) say(world, 'call', fisher.id, { key: 'fisher.full', params: {}, happened: true });
    }
    // The water rises in the last part of the wait, so that the child sees it come.
    const k = Math.max(0, (tide.t - (tide.every - 10)) / 10);
    // The first time, the fisher says it while it rises (#130: the line of the tide left the start
    // talk; the word comes when the thing comes).
    if (k > 0 && !tz.zone.tideTold) {
      tz.zone.tideTold = true;
      const fisher = query(world, 'person').find((p) => p.person.ref === 'fisher' && !p.hidden);
      if (fisher) say(world, 'call', fisher.id, { key: 'fisher.tide.up', params: {}, happened: true });
    }
    if (water) water.look = `tide-${Math.min(2, Math.floor(k * 3))}`;
    if (tide.t < tide.every) return;
    const offsets = tz.zone.rowMade ?? row.map((s) => s.item.slot);
    // A row that did not change since the last tide, or with no stake of the child, is no try
    // (#48): the water comes and goes, and the fisher says to put more stakes first.
    const key = [...offsets].sort((a, b) => a - b).join(',');
    // A row that did not change after an escape gets no new tide: the hole is still the next step
    // (#96: the child heard "Cắm thêm cọc trước đã …" with no stake to put).
    if (key === tide.last && tz.zone.hole) {
      tide.t = 0;
      return;
    }
    if (key === tide.last || !row.some((s) => !FISHER_STAKES.has(s.id))) {
      tide.phase = 'in';
      tide.t = 0;
      tide.result = null;
      if (water) water.look = 'tide-3';
      say(world, 'tide', tz.id, { sound: 'splash' });
      const fisher = query(world, 'person').find((p) => p.person.ref === 'fisher');
      if (fisher) say(world, 'call', fisher.id, { key: 'fisher.tide.more', params: {} });
      return;
    }
    tide.last = key;
    const result = stakeResult(offsets, line.zone.length, line.zone.space);
    commit(world, tz, task, { solved: result.solved, efficient: result.efficient, parts: result.gaps, target: line.zone.length });
    tide.phase = 'in';
    tide.t = 0;
    tide.result = { solved: result.solved, widest: result.widest };
    if (result.solved && !tz.zone.rowMade) startEven(world, tz, line, row, null);
    if (water) water.look = 'tide-3';
    say(world, 'tide', tz.id, { sound: 'splash' });
  } else if (tide.phase === 'in' && tide.t >= TIDE_IN) {
    tide.phase = 'out';
    tide.t = 0;
    if (water) water.look = 'tide-0';
    const r = tide.result;
    if (!r) return;
    const fish = r.solved ? 'fish-in' : 'fish-out';
    const at = r.solved ? line.zone.length / 2 : r.widest.from + r.widest.size / 2;
    // The fish stay in the trap, or they swim out at the space into the river (+z of the line; the
    // bank is on the other side).
    addEntity(world, { id: 'fish:fisher', keep: true, position: { x: line.zone.x + at, y: line.zone.y, z: line.zone.z + (r.solved ? 1 : 1.5), facing: 0 }, look: fish });
    say(world, r.solved ? 'catch' : 'escape', tz.id, { at: { x: line.zone.x + at, z: line.zone.z }, sound: 'splash' });
    if (!r.solved) {
      // The hole of the escape is the next step until a stake stands in it (#96, #97).
      tz.zone.hole = { from: r.widest.from, size: r.widest.size };
      // The answer of the world to a wrong row, at each level of help (#73: after the handover of
      // the checking, the fish swam out and nobody spoke): the widest space glows while the fish
      // swim through it, and the fisher (or Nghé, while the fisher is away) says it.
      // On the surface of the water (#97: at the height of the bed, the river covered it), until a
      // stake stands in the hole.
      const fisher = query(world, 'person').find((p) => p.person.ref === 'fisher' && !p.hidden);
      const nghe = getEntity(world, 'friend:nghe');
      const who = !env.here || env.here(tz.id.slice(5)) ? fisher ?? (nghe && !nghe.hidden ? nghe : null) : null;
      showGap(world, tz, line, r.widest, 'why:fisher:space', 'fisher.escape', who ?? { id: null });
    }
  } else if (tide.phase === 'out' && tide.t >= TIDE_OUT) {
    const r = tide.result;
    if (r?.solved) {
      finish(world, tz, getEntity(world, 'fish:fisher')?.position);
      return;
    }
    removeEntity(world, 'fish:fisher');
    tide.phase = 'low';
    tide.t = 0;
    tide.result = null;
  }
}

// The trip of the boat of the fisher (#102): it goes to the row, sets its stakes one at a time at
// the gap from the last stake, and comes back. Stakes over the float go back to the pile, and the
// fisher says how many. A row at the float: the tide comes in, and the fish stay in the trap. A row
// that stops short: the fisher says the gaps that are left (or, one stake short of a row from the
// bank, that the end at the float needs a stake too) and points at them, and the water comes a
// step nearer.
function tickBoat(world, tz, line, water, dt) {
  const trip = tz.zone.trip;
  const boat = zoneEnt(world, 'boat');
  const look = getEntity(world, 'boat:fisher');
  if (!trip || !boat || !look) return;
  const plan = tz.zone.plan;
  const l = line.zone;
  const home = boat.zone.home;
  const slotOf = (i) => Math.min(l.length, i * l.space);
  const placed = () => query(world, 'item').filter((t) => t.item.zone === 'line').length;
  const move = (to) => {
    look.position = { ...look.position, x: to.x, z: to.z };
    packBoat(world, boat.zone);
  };
  const lerp = (a, b, k) => ({ x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k });
  const along = (slot) => ({ x: l.x + slot - BOAT_LONG / 2, z: l.z + BOAT_SIDE });
  trip.t += dt;
  if (trip.phase === 'go') {
    const to = along(slotOf(placed()));
    trip.from ??= { x: look.position.x, z: look.position.z };
    move(lerp(trip.from, to, Math.min(1, trip.t / BOAT_GO)));
    if (trip.t < BOAT_GO) return;
    Object.assign(trip, { phase: 'set', t: 0, from: { x: look.position.x, z: look.position.z } });
    return;
  }
  if (trip.phase === 'set') {
    const n = placed();
    move(lerp(trip.from, along(slotOf(n)), Math.min(1, trip.t / BOAT_STAKE)));
    if (trip.t < BOAT_STAKE) return;
    if (trip.made < trip.need && boat.zone.items.length) {
      const stake = getEntity(world, boat.zone.items.shift());
      const slot = slotOf(n);
      Object.assign(stake.item, { zone: 'line', slot, set: true });
      stake.look = 'stake-set';
      stake.position = { x: l.x + slot, y: l.y, z: l.z, facing: 0 };
      l.items.push(stake.id);
      packBoat(world, boat.zone);
      trip.made += 1;
      say(world, 'drive', stake.id, { slot, sound: 'plank-down' });
      // The stakes go in with the count (#119).
      const counter = query(world, 'person').find((p) => p.person.ref === 'fisher' && !p.hidden);
      if (counter) say(world, 'call', counter.id, { key: `num.${Math.min(30, trip.made)}`, params: {}, happened: true });
      Object.assign(trip, { t: 0, from: { x: look.position.x, z: look.position.z } });
      if (trip.made < trip.need && boat.zone.items.length) return;
    }
    const last = Math.max(0, ...query(world, 'item').filter((t) => t.item.zone === 'line').map((t) => t.item.slot ?? 0));
    const full = query(world, 'item').some((t) => t.item.zone === 'line' && t.item.slot === l.length);
    // The end of the set: the stakes over the float go back to the pile. The good word comes first (#217: "Đủ hàng
    // rồi!"), and then the remark about the stakes too many.
    const fisher = query(world, 'person').find((p) => p.person.ref === 'fisher' && !p.hidden);
    const pile = zoneEnt(world, 'stakes');
    if (full && fisher) say(world, 'call', fisher.id, { key: 'fisher.held', params: {}, happened: true });
    if (boat.zone.items.length) {
      const over = boat.zone.items.length;
      for (const id of boat.zone.items.splice(0)) {
        const t = getEntity(world, id);
        if (t) toHeap(world, t);
      }
      if (pile) packHeap(world, pile.zone);
      if (fisher) say(world, 'call', fisher.id, { key: over === 1 ? 'fisher.over.one' : 'fisher.over', params: { n: { key: `num.${Math.min(30, over)}` } }, happened: true });
      say(world, 'roll', pile?.id ?? tz.id, { sound: 'plank-down' });
    }
    if (full) {
      // The row is at the float: the reason of the number in the words of the level (#119: two
      // children won and did not know why), and then the tide comes in.
      if (fisher && trip.solved) {
        const why = whyLine(plan, l);
        if (why) say(world, 'call', fisher.id, { ...why, happened: true });
      }
      // The boat stays, and the tide comes in.
      tz.zone.trip = null;
      boat.zone.away = false;
      const tide = tz.zone.tide;
      Object.assign(tide, { phase: 'in', t: 0, result: { solved: true, widest: { from: 0, size: 0 } } });
      if (water) water.look = 'tide-3';
      say(world, 'tide', tz.id, { sound: 'splash' });
      return;
    }
    // Short: the open part of the row glows on the water, the fisher points at it and says it.
    const from = last;
    const open = l.length - from;
    addEntity(world, { id: 'why:fisher:open', keep: true, position: { x: l.x + from, y: l.y + WATER_UP, z: l.z, facing: Math.PI / 2 }, look: `gap-frame-${Math.max(1, Math.round(open))}` });
    const gaps = Math.round(open / l.space);
    const key = !plan.start && gaps === 1 ? 'fisher.end' : gaps === 1 ? 'fisher.gaps.one' : 'fisher.gaps';
    if (fisher) {
      fisher.gesture = { act: 'point', x: l.x + (key === 'fisher.end' ? l.length : from + open / 2), z: l.z, t: 3 };
      say(world, 'call', fisher.id, { key, params: { n: { key: `num.${Math.min(30, gaps)}` } }, happened: true });
    }
    tz.zone.near = Math.min(2, (tz.zone.near ?? 0) + 1);
    if (water) water.look = `tide-${tz.zone.near}`;
    Object.assign(trip, { phase: 'back', t: 0, from: { x: look.position.x, z: look.position.z } });
    return;
  }
  if (trip.phase === 'back') {
    move(lerp(trip.from, home, Math.min(1, trip.t / BOAT_GO)));
    if (trip.t < BOAT_GO) return;
    tz.zone.trip = null;
    boat.zone.away = false;
  }
}

// The line of the reason of a right load (#119): at grade 3 the poles and a stake for each pole; at
// grade 4 the gaps and a stake at each end; at grade 5 the poles and a half, the gap of one pole and
// a half, the gaps and the stakes. { key, params } or null.
export function whyLine(plan, line) {
  const num = (n) => ({ key: `num.${Math.min(30, n)}` });
  const gaps = Math.round(line.length / line.space);
  if (plan.form === 'measure') return { key: 'fisher.why.measure', params: { k: num(plan.k), n: num(plan.k) } };
  if (plan.form === 'trees') return { key: 'fisher.why.trees', params: { g: num(plan.k), n: num(plan.k + 1) } };
  if (plan.form === 'half') return { key: plan.halves % 2 ? 'fisher.why.half' : 'fisher.why.halfWhole', params: { x: num(Math.floor(plan.halves / 2)), g: num(gaps), n: num(gaps + 1) } };
  return null;
}

// The pile keeps the stakes of the level (#88: since #78 the fisher brought more stakes each time
// the pile was empty, and presses alone finished the row). When the pile is empty, no stake is in
// the hands, and the row is not at the float:
// - the first time, the fisher says that a gap is narrower than his gap, and the narrow gaps of the
//   row glow (event empty, n 1);
// - when the pile is empty again after that, or after EMPTY_IDLE seconds, the fisher shows his gap on
//   a short row next to the child (event empty, n 2: the session starts the demonstration), and
//   after it he brings the stakes that the rest of the row needs at his gap. Later, he brings them
//   again with no demonstration, so that the task is never impossible (rule 12).
function emptyPile(world, tz, line, row, held, dt) {
  const z = tz.zone;
  const pile = zoneEnt(world, 'stakes');
  if (!pile) return;
  if (z.narrowT > 0) {
    z.narrowT -= dt;
    if (z.narrowT <= 0 || world.events.some((ev) => ev.type === 'pick' && ev.id === 'hero' && String(ev.item).startsWith('stake:'))) clearNarrow(world);
  }
  const inPile = pile.zone.items.some((id) => getEntity(world, id) && !getEntity(world, id).item.held);
  if (inPile) {
    if (z.empties === 1) z.refilled = true;
    z.emptyT = 0;
    return;
  }
  // A row at the float needs no stake, but not when a space of it is too wide (#203: with the heap
  // empty, the fisher said "chỗ này rộng quá", and the child had no stake for it).
  const slots = row.map((s) => s.item.slot);
  const atFloat = rowAtFloat(slots, line.zone.length);
  if (held || (atFloat && stakeResult(slots, line.zone.length, line.zone.space).solved)) return;
  z.emptyT = (z.emptyT ?? 0) + dt;
  // A stake of the row is too much there: the child can take it for the wide space, and gets the time for it.
  if (atFloat && !z.empties && z.emptyT < SPARE_WAIT && spareStake(line, row)) return;
  const fisher = query(world, 'person').find((p) => p.person.ref === 'fisher' && !p.hidden);
  // No stake of the row is too much, and the row needs more: the child did nothing that a mark or a show can
  // help, so the fisher brings the stakes (#209: a child took the last stake out and put it into the same
  // place again and again).
  if (!spareStake(line, row)) {
    const n = stakesNeeded(line, row);
    if (n > 0 && z.emptyT >= SHORT_WAIT) {
      z.emptyT = 0;
      bringStakes(world, tz, pile, n, fisher);
    }
    return;
  }
  if (!z.empties) {
    z.empties = 1;
    z.refilled = false;
    z.emptyT = 0;
    markNarrow(world, z, line, row);
    if (fisher) say(world, 'call', fisher.id, { key: 'fisher.empty', params: {}, happened: true });
    say(world, 'empty', tz.id, { n: 1 });
    return;
  }
  if (z.empties === 1 && (z.refilled || z.emptyT >= EMPTY_IDLE)) {
    z.empties = 2;
    z.helpT = HELP_WAIT;
    clearNarrow(world);
    say(world, 'empty', tz.id, { n: 2 });
    return;
  }
  if (z.empties < 2) return;
  // The stakes come after the demonstration (the session plays it) ends.
  if (query(world, 'demo').length) return;
  z.helpT = (z.helpT ?? 0) - dt;
  if (z.helpT > 0) return;
  // The narrow gaps glow again with each bring of stakes: the new stakes come with a pointer to the
  // gap, not only with more presses.
  markNarrow(world, z, line, row);
  // At once, the stakes for each gap that is too wide and for the rest to the float (#92: after the
  // demonstration, one stake came after each put, nine times, and each was a walk to the pile).
  // They lie next to the end of the row.
  const n = stakesNeeded(line, row);
  if (n <= 0) return;
  if (!z.nearPile) {
    const last = Math.max(0, ...row.map((s) => s.item.slot ?? 0));
    const side = Math.sign(pile.zone.z - line.zone.z) || 1;
    const x = line.zone.x + Math.min(line.zone.length, last + 2);
    Object.assign(pile.zone, { x, z: line.zone.z + side * NEAR_ROW });
    pile.position = { ...pile.position, x, z: line.zone.z + side * NEAR_ROW };
    z.nearPile = true;
  }
  bringStakes(world, tz, pile, n, fisher);
  z.helpT = HELP_WAIT;
}
// The fisher brings n stakes to the pile, and says it.
function bringStakes(world, tz, pile, n, fisher) {
  for (let i = 0; i < n; i++) {
    const id = `stake:fisher:${tz.zone.made++}`;
    addEntity(world, { id, keep: true, item: { kind: 'stake', size: 1, task: tz.id.slice(5), zone: pile.zone.id, home: pile.zone.id, held: null, set: false }, position: { x: pile.zone.x, y: pile.zone.y, z: pile.zone.z, facing: 0 }, look: 'stake' });
    pile.zone.items.push(id);
  }
  packHeap(world, pile.zone);
  if (fisher) say(world, 'call', fisher.id, { key: 'fisher.more', params: {}, happened: true });
  say(world, 'more', pile.id, { sound: 'plank-down', n, task: tz.id });
}
// After an escape with an empty pile and no stake to take back, the fisher brings one stake for the
// hole (#97, rule 12: the task is never impossible).
function holeStake(world, tz, line, row, held) {
  const z = tz.zone;
  const pile = zoneEnt(world, 'stakes');
  if (!z.hole || z.holeBrought || held || !pile || z.tide?.phase !== 'low') return;
  if (pile.zone.items.some((id) => getEntity(world, id) && !getEntity(world, id).item.held)) return;
  if (spareStake(line, row)) return;
  z.holeBrought = true;
  bringStakes(world, tz, pile, 1, query(world, 'person').find((p) => p.person.ref === 'fisher' && !p.hidden));
}
// The stakes that the row still needs: the stakes for each gap that is too wide (at the gap of the
// fisher), and the stakes from the last stake to the float (a stake stands at the float).
export function stakesNeeded(line, row) {
  const space = line.zone.space;
  const slots = [...new Set([0, ...row.filter((s) => s.item.slot != null).map((s) => s.item.slot)])].sort((a, b) => a - b);
  let n = 0;
  for (let i = 1; i < slots.length; i++) n += Math.max(0, Math.ceil((slots[i] - slots[i - 1]) / space) - 1);
  // The rest to the float at the gap that the child uses, when it is narrower than the gap of the
  // fisher (the play of #92: a child who only pressed put the stakes one apart, and the stakes came
  // six times), so that one bring finishes the row.
  const last = slots.length > 1 ? slots.at(-1) - slots.at(-2) : space;
  const step = last > 0 && last < space ? last : space;
  return n + Math.ceil((line.zone.length - slots.at(-1)) / step);
}
// The stake to take back (#97): the last stake of the child that the row does not need (the gap
// from the stake before it to the stake after it is not wider than the gap of the fisher), or null.
export function spareStake(line, row) {
  const stakes = row.filter((s) => s.item.slot != null).sort((a, b) => a.item.slot - b.item.slot);
  for (let i = stakes.length - 2; i >= 0; i--) {
    if (FISHER_STAKES.has(stakes[i].id)) continue;
    const before = i > 0 ? stakes[i - 1].item.slot : 0;
    if (stakes[i + 1].item.slot - before <= line.zone.space) return stakes[i];
  }
  return null;
}
// The gaps of the row that are narrower than the gap of the fisher show as frames on the water (a
// mark, rule 34), thin and grey. Only the stake to take back glows and bobs, and the fisher points
// at it (#97: with every gap narrow, every stake and frame glowed, and "cái cọc này" marked
// nothing; #109: the yellow frames looked like a glow).
function markNarrow(world, z, line, row) {
  clearNarrow(world);
  const stakes = row.filter((s) => s.item.slot != null).sort((a, b) => a.item.slot - b.item.slot);
  const slots = [0, ...stakes.map((s) => s.item.slot)];
  const spare = spareStake(line, row);
  slots.forEach((a, i) => {
    const b = slots[i + 1];
    if (b === undefined || b === a || b - a >= line.zone.space) return;
    // A frame on the surface of the water around the narrow gap, as clear as the ring of a cue
    // (#92: at the height of the bed, the river covered it).
    // Thin and grey (#109: the yellow frames looked like the glow of the stake to take back).
    addEntity(world, { id: `why:fisher:narrow:${i}`, keep: true, position: { x: line.zone.x + a, y: line.zone.y + WATER_UP, z: line.zone.z, facing: Math.PI / 2 }, look: `gap-frame-${Math.max(1, Math.round(b - a))}-thin` });
  });
  if (spare) {
    world.events.push({ type: 'glowThings', ids: [spare.id] });
    const fisher = query(world, 'person').find((p) => p.person.ref === 'fisher' && !p.hidden);
    if (fisher) fisher.gesture = { act: 'point', x: spare.position.x, z: spare.position.z, t: 2.5 };
  }
  z.narrowT = NARROW_MARKS;
}
// The first time that the hero comes to the row with a stake in the hands (the see-through stake
// shows where a press puts it), the fisher says once what it is (#109).
function ghostLine(world, tz, line, held) {
  if (!held || tz.zone.ghostSaid) return;
  const h = getEntity(world, 'hero');
  const l = line.zone;
  const x = Math.max(l.x, Math.min(l.x + l.length, h.position.x));
  if (Math.hypot(h.position.x - x, h.position.z - l.z) > REACH + 2) return;
  tz.zone.ghostSaid = true;
  const fisher = query(world, 'person').find((p) => p.person.ref === 'fisher' && !p.hidden);
  if (fisher) say(world, 'call', fisher.id, { key: 'fisher.ghost', params: {} });
}
// A stake in the hands and no free point of the row that the rule of narrow places allows (#115:
// a saved row from before #109): on load and after each put, the fisher points at once at the
// stake to take back, one time for each state of the row.
function noRoomLine(world, tz, line, held) {
  if (!held) return;
  const slots = query(world, 'item').filter((s) => s.item.zone === line.id && s.item.slot != null && !s.item.held).map((s) => s.item.slot);
  const key = [...slots].sort((a, b) => a - b).join(',');
  // A row that holds the fish needs no stake: then the stake in the hands goes back to the pile, and
  // the water comes (#203: the child waited with a stake in the hands, and so did the water).
  const ready = stakeResult(slots, line.length, line.space).solved;
  if (tz.zone.noRoom === key || (!ready && allowedSlots(slots, line.length, line.space).length)) return;
  tz.zone.noRoom = key;
  takeBackHint(world, line);
}
// A put into a space that is too narrow (#109): the fisher points at the last stake of the row,
// and it glows and bobs. At the second such press in a row, a ring shows the next point of the
// fisher (one gap after the last stake) when the rule allows it, else the free point that the rule
// allows nearest to the hero (#115: the ring went to the float, which the rule refused too), and
// he says to walk to it. A refused press after that says the ring again. The press never walks there by itself: a press never reads a number
// that the child must find (#63), and a tap at the ring chooses the place. When the rule allows no
// free point, he points at the stake to take back.
// The refused press that shows the ring: the first one (#130: "chật quá" twice before the ring felt
// like a "wrong" before the child knew there was a choice).
export const TIGHT_RING = 1;
// The child who only presses and never walks to the ring: after so many refused presses at one stake the press goes to
// the ring (#215). Before that a press puts nothing there, so presses alone do not show the space (#63).
export const TIGHT_GO = 7;
const RING_AGAIN = 4; // seconds: the line of the ring of the fisher again only after this
// The line of the ring. The child knows it after two times: then only each second time has the line, and between
// them the ring glows, the fisher points at it, and "not now" sounds (the robot child heard it five times in twelve
// lines, one time for each stake).
function sayRing(world, tz, fisher) {
  tz.zone.ringSaid = world.tick;
  tz.zone.ringSays = (tz.zone.ringSays ?? 0) + 1;
  if (tz.zone.ringSays > 2 && tz.zone.ringSays % 2) world.events.push({ type: 'nope' });
  else say(world, 'call', fisher.id, { key: 'fisher.tight.ring', params: {}, happened: true });
}
function tightHint(world, tz, line) {
  const row = query(world, 'item').filter((s) => s.item.zone === line.id && s.item.slot != null && !s.item.held);
  const last = row.reduce((a, s) => (!a || s.item.slot > a.item.slot ? s : a), null);
  const fisher = query(world, 'person').find((p) => p.person.ref === 'fisher' && !p.hidden);
  tz.zone.tights = (tz.zone.tights ?? 0) + 1;
  const slots = row.map((s) => s.item.slot);
  const h = getEntity(world, 'hero');
  const near = h ? h.position.x - line.x : 0;
  const free = allowedSlots(slots, line.length, line.space);
  if (!free.length) {
    takeBackHint(world, line, row);
    return;
  }
  // The ring shows already: a refused press says the line of the ring again, the fisher points at
  // it, and it glows (#115: in a play, a child who only pressed heard "Chỗ này chật quá." ten times,
  // and nothing new came).
  let ring = getEntity(world, 'why:fisher:next');
  // A ring at a point that the rule does not allow now (a ring of a row before, or a point that a
  // stake took) goes, and a new one comes (#174: the robot child heard "Đi tới vòng tròn này" again
  // and again at a ring where no stake could go).
  if (ring && !free.includes(Math.round(ring.position.x - line.x))) {
    removeEntity(world, ring.id);
    ring = null;
    tz.zone.tights = Math.max(tz.zone.tights ?? 0, TIGHT_RING);
  }
  if (ring) {
    // The line of the ring at most one time in RING_AGAIN seconds (#184: presses that did nothing
    // before now do their act, and a child who only pressed heard the line of the ring again and
    // again). A press between gets "not now", the glow of the ring, and the point of the fisher.
    const again = (world.tick - (tz.zone.ringSaid ?? -Infinity)) * STEP < RING_AGAIN;
    if (fisher) {
      if (!again) sayRing(world, tz, fisher);
      fisher.gesture = { act: 'point', x: ring.position.x, z: ring.position.z, t: 2.5 };
    }
    if (again) world.events.push({ type: 'nope' });
    world.events.push({ type: 'glowThings', ids: [ring.id] });
    return;
  }
  if (tz.zone.tights >= TIGHT_RING && last) {
    // The next point of the fisher (one gap after the last stake) when the rule allows it; else
    // the allowed point nearest to the hero (#115: the nearest point was between the two first
    // stakes of the fisher, half his gap).
    const next = Math.min(line.length, last.item.slot + line.space);
    const slot = free.includes(next) ? next : free.reduce((a, k) => (Math.abs(k - near) < Math.abs(a - near) ? k : a));
    addEntity(world, { id: 'why:fisher:next', keep: true, position: { x: line.x + slot, y: line.y + WATER_UP, z: line.z, facing: 0 }, look: 'pull-ring' });
    tz.zone.tightRing = true;
    // The ring shows the next point: from now on the row has help (#215).
    tz.zone.helped = true;
    if (fisher) {
      sayRing(world, tz, fisher);
      fisher.gesture = { act: 'point', x: line.x + slot, z: line.z, t: 2.5 };
    }
    return;
  }
  if (fisher) say(world, 'call', fisher.id, { key: 'fisher.tight.here', params: {}, happened: true });
  if (!last) return;
  world.events.push({ type: 'glowThings', ids: [last.id] });
  if (fisher) fisher.gesture = { act: 'point', x: last.position.x, z: last.position.z, t: 2.5 };
}
// No free point of the row that the rule allows (#115: a row from before #109 had none, and the
// wave said to put the stake in the row): the fisher points at the stake to take back, and it glows
// and bobs. Returns true when he did.
export function takeBackHint(world, line, row = null) {
  const stakes = row ?? query(world, 'item').filter((s) => s.item.zone === line.id && s.item.slot != null && !s.item.held);
  // A row that holds the fish already: the stake in the hands goes back to the pile.
  if (stakeResult(stakes.map((s) => s.item.slot), line.length, line.space).solved) {
    const fisher = query(world, 'person').find((p) => p.person.ref === 'fisher' && !p.hidden);
    const pile = getEntity(world, 'zone:stakes');
    const tz = getEntity(world, `zone:${line.task}`);
    if (tz) tz.zone.full = stakes.map((s) => s.item.slot).sort((a, b) => a - b).join(',');
    if (fisher) {
      say(world, 'call', fisher.id, { key: 'fisher.pile', params: {}, happened: true });
      if (pile) fisher.gesture = { act: 'point', x: pile.zone.x, z: pile.zone.z, t: 2.5 };
    }
    return true;
  }
  const h = getEntity(world, 'hero');
  const near = h ? h.position.x - line.x : 0;
  const k = takeBackSlot(stakes.map((s) => s.item.slot), line.length, line.space, near, stakes.filter((s) => s.item.set).map((s) => s.item.slot));
  const stake = stakes.find((s) => s.item.slot === k);
  if (!stake) return false;
  const fisher = query(world, 'person').find((p) => p.person.ref === 'fisher' && !p.hidden);
  removeEntity(world, 'why:fisher:next');
  if (fisher) {
    say(world, 'call', fisher.id, { key: 'fisher.takeback', params: {}, happened: true });
    fisher.gesture = { act: 'point', x: stake.position.x, z: stake.position.z, t: 2.5 };
  }
  world.events.push({ type: 'glowThings', ids: [stake.id] });
  return true;
}
// After a take-back from the row, the fisher says to walk toward the float, and the point at his
// gap from the last stake glows until the child puts the stake (#97: the stake went back into the
// same hole, and nobody said that the ghost stake follows the hero).
function backHint(world, tz, line, row) {
  const back = world.events.find((ev) => ev.type === 'pick' && ev.id === 'hero' && ev.from === line.zone.id);
  if (back) {
    // With a hole open (its frame shows), the ring and the line go to the middle of the hole (#109:
    // the line said to walk toward the float, and the hole stayed); else toward the float (#97).
    const hole = tz.zone.hole;
    const last = Math.max(0, ...row.map((s) => s.item.slot ?? 0));
    const slot = hole ? Math.round(hole.from + hole.size / 2) : Math.min(line.zone.length, last + line.zone.space);
    removeEntity(world, 'why:fisher:next');
    addEntity(world, { id: 'why:fisher:next', keep: true, position: { x: line.zone.x + slot, y: line.zone.y + WATER_UP, z: line.zone.z, facing: 0 }, look: 'pull-ring' });
    tz.zone.tightRing = false;
    const fisher = query(world, 'person').find((p) => p.person.ref === 'fisher' && !p.hidden);
    const nghe = getEntity(world, 'friend:nghe');
    const who = fisher ?? (nghe && !nghe.hidden ? nghe : null);
    if (who) {
      say(world, 'call', who.id, { key: hole ? 'mentor.fisher.back.hole' : fisher ? 'mentor.fisher.back' : 'mentor.nghe.fisher.back', params: {} });
      who.gesture = { act: 'point', x: line.zone.x + slot, z: line.zone.z, t: 2.5 };
    }
  }
  if (world.events.some((ev) => ev.type === 'put' && ev.id === 'hero' && ev.zone === line.zone.id)) {
    // The two sides of the rule, once, after the first stake at the ring of a refused press (#130).
    const ring = getEntity(world, 'why:fisher:next');
    const fisher = query(world, 'person').find((p) => p.person.ref === 'fisher' && !p.hidden);
    if (ring && tz.zone.tightRing && !tz.zone.ruleSaid && fisher) {
      tz.zone.ruleSaid = true;
      say(world, 'call', fisher.id, { key: 'fisher.tight.rule', params: {}, happened: true });
    }
    removeEntity(world, 'why:fisher:next');
  }
}
function clearNarrow(world) {
  for (const e of query(world, 'position').filter((x) => String(x.id).startsWith('why:fisher:narrow:'))) removeEntity(world, e.id);
}

// A new stem comes after sticks that were not equal.
// A standing culm of the bamboo clump, in its place (i) in the row, with a ring at each half block.
// The row goes along -z, so that the culms stand apart in the first view of the camera.
function addCulm(world, tz, task, i) {
  const c = tz.zone.clump;
  addEntity(world, { id: `culm:staffs:${i}`, keep: true, item: { kind: 'culm', size: task.height, slot: i, task: 'trial-staffs', zone: null, held: null, set: true, fixed: true }, position: { x: c.x, y: c.y, z: c.z - i * CULM_STEP, facing: 0 }, look: `culm-${task.height}` });
}

// Nghé follows the hero (the friend of the hero).
const friendOf = (world) => query(world, 'follow', 'position').find((f) => f.follow.target === 'hero') ?? null;

// The share of the loot: when the hands are empty and the pile has fewer sacks than friends, the
// share is the commit (once for each new share). Fair: all are happy, and the friends go home
// after a moment. If not, Nghé turns away and shakes her head.
function tickShare(world, tz, dt, env) {
  if (tz.zone.leave !== null) {
    tz.zone.leave -= dt;
    if (tz.zone.leave <= 0) finish(world, tz);
    return;
  }
  if (query(world, 'item').some((t) => t.item.task === 'trial-share' && t.item.held)) return;
  const counts = tz.zone.who.map((w) => zoneEnt(world, `share-${w}`)?.zone.items.length ?? 0);
  const left = zoneEnt(world, 'loot')?.zone.items.length ?? 0;
  const r = shareResult(counts, left);
  const friend = friendOf(world);
  const goal = friend?.follow.goal;
  if (!r.settled) {
    // Coins went back to the pile: Nghé looks at the mats again.
    if (goal && tz.zone.settled) Object.assign(goal, { face: tz.zone.face, act: undefined });
    tz.zone.settled = null;
    return;
  }
  const key = counts.join(',');
  if (key === tz.zone.settled) return;
  tz.zone.settled = key;
  commit(world, tz, taskFor(env, tz.zone), { solved: r.fair, parts: counts, target: tz.zone.loot });
  if (goal) Object.assign(goal, r.fair ? { face: tz.zone.face, act: 'stretch' } : { face: tz.zone.face + Math.PI, act: 'shake' });
  if (r.fair) {
    tz.zone.leave = 2.5;
    say(world, 'happy', tz.id, { counts, sound: 'pickup' });
  } else say(world, 'sulk', friend?.id ?? tz.id, { counts, sound: 'tap' });
}

// The mark of a slash goes up the culm while the button is down (up to the reach of the hand);
// after the pieces that are not equal break, their culms grow again.
// The right ring for the help after AIM_MISSES misses: of the sample staff, or of a staff that stands; else null.
const ringHelp = (tz, task) => ((tz.zone.fails ?? 0) >= AIM_MISSES ? task.length ?? tz.zone.pieces.find((p) => p !== null) ?? null : null);
function tickSlash(world, tz, dt, env) {
  const aim = tz.zone.aim;
  if (aim) {
    const task = taskFor(env, tz.zone);
    aim.t += dt;
    const was = aim.at;
    aim.at = aimAt(aim.t, task.reach, aimRise(tz.zone));
    // After two misses the knife stops at the right ring (#210).
    const goal = ringHelp(tz, task);
    if (goal && aim.at > goal) aim.at = goal;
    const culm = getEntity(world, `culm:staffs:${aim.culm}`);
    const mark = getEntity(world, 'aim:staffs');
    if (culm && mark) mark.position = { ...culm.position, y: culm.position.y + aim.at };
    // The mark passes a ring: a tick, so that the child hears each ring (#161).
    if (aim.at > was) say(world, 'ring', tz.id, { culm: aim.culm, at: aim.at, sound: 'tap' });
  } else if (tz.zone.quick && (tz.zone.quick -= dt) <= 0) {
    delete tz.zone.quick;
    removeEntity(world, 'aim:staffs');
  }
  if (!tz.zone.cut) return;
  tz.zone.cut -= dt;
  if (tz.zone.cut > 0) return;
  delete tz.zone.cut;
  const task = taskFor(env, tz.zone);
  tz.zone.pieces.forEach((p, i) => { if (p === null && !getEntity(world, `culm:staffs:${i}`)) addCulm(world, tz, task, i); });
  say(world, 'stem', tz.id, { sound: 'plank-down' });
}

// The trial of the teacher waits for his count of the bundles and of the tie that is left, and then
// it is done (#192). ENDING_MOST: never longer than this, with no count too.
const ENDING_MOST = 14;
const TENS_SHOW = 3; // seconds: the bundles side by side, with their line (#241)
function tickEnding(world, tz, dt) {
  const end = tz.zone.ending;
  if (!end) return;
  end.t += dt;
  if (end.t < (end.least ?? 0.5) || (end.t < ENDING_MOST && getEntity(world, `script:${tz.zone.id}`))) return;
  delete tz.zone.ending;
  finish(world, tz, end.at);
}

// The extra rods of a band that snapped roll back to the heap after the count, one at a time.
function tickSpring(world, tz, dt) {
  const sp = tz.zone.spring;
  if (!sp || (sp.t -= dt) > 0) return;
  const id = sp.ids.pop();
  if (sp.ids.length) sp.t = ROLL_STEP;
  else delete tz.zone.spring;
  const rod = getEntity(world, id);
  if (!rod) return;
  const mat = zoneEnt(world, 'mat');
  if (mat) {
    mat.zone.items = mat.zone.items.filter((x) => x !== id);
    packMat(world, mat.zone);
  }
  // The rod rolls back slowly, so that the child sees it go (#69): it lies on the heap already, and
  // a tap takes it only at the end of the roll.
  const from = { ...rod.position };
  toHeap(world, rod);
  rod.slide = { from, to: { ...rod.position }, t: 0 };
  rod.position = { ...from };
}

// A thing that rolls from one point to another in ROLL_TIME seconds (an extra rod back to its heap).
// A slide with `time` is a walk (a duck): it takes that time, and the thing keeps its set.
function tickSlide(e, dt) {
  const sl = e.slide;
  const time = sl.time ?? ROLL_TIME;
  sl.t = Math.min(time, sl.t + dt);
  const k = sl.t / time;
  e.position = { ...e.position, x: sl.from.x + (sl.to.x - sl.from.x) * k, y: sl.from.y + (sl.to.y - sl.from.y) * k, z: sl.from.z + (sl.to.z - sl.from.z) * k };
  if (sl.t < time) return;
  delete e.slide;
  if (sl.face) e.position.facing = sl.to.facing ?? e.position.facing;
  if (e.item) e.item.set = sl.set ?? false;
}

// The rows of a wrong give: after the count, the bunches go back into the basket (the bunches of
// lay.ids, when there are some, go back to their beds first, one at a time).
function tickLay(world, tz, dt) {
  const lay = tz.zone.lay;
  if (!lay) return;
  // With no bunch to send back, the rows end with her count (#160: the count of the doses is
  // shorter than the count of each bunch, and the rows stayed for 26 seconds after it).
  // With no bunch to send back, the rows also wait for the end of her count: the end of the rows
  // (the event counted) is the end of her count.
  const count = getEntity(world, 'script:trial-healer')?.script.move === 'count';
  if (count) lay.seen = true;
  else if (lay.seen && !lay.ids.length) lay.t = 0;
  if ((lay.t -= dt) > 0 || (count && !lay.ids.length)) return;
  const basket = zoneEnt(world, 'basket');
  const id = lay.ids.shift();
  const h = id ? getEntity(world, id) : null;
  if (h) {
    h.item.set = false;
    if (basket) basket.zone.items = basket.zone.items.filter((x) => x !== id);
    toHeap(world, h);
  }
  if (lay.ids.length) {
    lay.t = LAY_STEP;
    return;
  }
  delete tz.zone.lay;
  if (!basket) return;
  for (const x of basket.zone.items) {
    const e = getEntity(world, x);
    if (e) e.item.set = false;
  }
  packBasket(world, basket.zone);
  say(world, 'counted', basket.id, { sound: 'pickup' });
}

const NEAR_ROW = 3; // half blocks from the row of the fisher to the stakes that he brings (#92)
const ADD_MARK_WALK = 1.5; // half blocks: a walk this long ends the glow of the free rings
function tickStem(world, tz, dt, env) {
  const hand = getEntity(world, HAND_ID);
  if (hand) {
    hand.along.t += dt;
    const k = Math.min(1, (hand.along.t % (HAND_GO + 0.4)) / HAND_GO);
    // On the side of the camera.
    hand.position.z = hand.along.z + (Math.cos(env?.view?.() ?? 0) < 0 ? -HAND_OUT : HAND_OUT);
    hand.position.x = hand.along.x + hand.along.way * HAND_FAR * k;
    if (hand.along.t >= HAND_TIME || world.events.some((ev) => ev.type === 'mark')) removeEntity(world, HAND_ID);
  }
  // The free rings glow until the hero walks or makes a mark (#91).
  const free = tz.zone.addMark;
  if (free) {
    const hero = getEntity(world, 'hero');
    const marked = world.events.some((ev) => ev.type === 'mark');
    if (marked || !hero || Math.hypot(hero.position.x - free.x, hero.position.z - free.z) > ADD_MARK_WALK) {
      delete tz.zone.addMark;
      for (const e of query(world, 'position').filter((x) => String(x.id).startsWith('why:woodcutter:free:'))) removeEntity(world, e.id);
    }
  }
  if (!tz.zone.cut) return;
  tz.zone.cut -= dt;
  tz.zone.cutAt = (tz.zone.cutAt ?? 0) + dt;
  if (tz.zone.cut > 0) return;
  // A cut with too few pieces: the child must add a mark (#91: after one mark the button was the
  // knife, and a child cut too soon two times).
  const few = !tz.zone.cutSolved && (tz.zone.cutPieces?.length ?? 0) < (tz.zone.cutParts ?? 0);
  delete tz.zone.cut;
  delete tz.zone.cutAt;
  const pieces = tz.zone.cutPieces ?? [];
  const plan = tz.zone.cutPlan;
  const bad = tz.zone.cutBad;
  delete tz.zone.cutPieces;
  delete tz.zone.cutParts;
  delete tz.zone.cutPlan;
  delete tz.zone.cutBad;
  // A right cut of parts (#102): the piece for the bridge goes to the wood pile, and the rest stays
  // by the stem.
  if (tz.zone.cutSolved && plan) {
    const bridge = pieces.indexOf(plan.want[0]);
    pieces.forEach((len, i) => {
      const e = getEntity(world, `piece:woodcutter:${i}`);
      if (e && i !== bridge) addEntity(world, { id: `rest:woodcutter:${i}`, keep: true, position: { ...e.position }, look: e.look });
    });
  }
  // The wrong piece stays until the next cut (#209: "It is gone at the next mark"): it lies beside the new
  // stem from the same end, with the line of chalk of its part, so that the child compares them.
  if (bad) {
    const s = tz.zone.stem;
    const at = { x: s.x, y: s.y, z: s.z - PIECE_ROW, facing: Math.PI / 2 };
    addEntity(world, { id: 'old:woodcutter:piece', keep: true, position: at, look: `piece-${pieces[bad.i]}` });
    if (plan) addEntity(world, { id: 'old:woodcutter:line', keep: true, position: { ...at, z: at.z - 1 }, look: `chalk-line-${bad.want}` });
  }
  for (const e of query(world, 'position').filter((x) => String(x.id).startsWith('piece:woodcutter:'))) removeEntity(world, e.id);
  const stem = getEntity(world, 'stem:woodcutter');
  if (tz.zone.cutSolved) {
    // Equal sticks, tied into a bundle, to carry to the wood pile by the bridge.
    delete tz.zone.cutSolved;
    const s = tz.zone.stem;
    if (stem) removeEntity(world, stem.id);
    // Equal sticks (or the piece for the bridge, #102) lie in the middle of the stem; next to the
    // pieces that stay, they lie in front of them.
    const front = plan ? PIECE_ROW * (pieces.length / 2 + 0.5) : 0;
    addEntity(world, { id: 'sticks:woodcutter', keep: true, item: { kind: 'sticks', size: 2, task: 'trial-woodcutter', zone: null, home: null, held: null, set: false }, position: { x: s.x + s.length / 2 - 1, y: s.y, z: s.z - front, facing: Math.PI / 2 }, look: `sticks-${tz.zone.sticks ?? 2}` });
    say(world, 'chop', 'zone:trial-woodcutter', { sound: 'plank-up' });
    return;
  }
  if (stem) {
    stem.hidden = false;
    say(world, 'stem', stem.id, { sound: 'plank-down' });
    const hero = getEntity(world, 'hero');
    moveHint(world, tz, pieces);
    if (few && hero) {
      // The woodcutter says how to add a mark, and each ring where a mark can go glows.
      const s = tz.zone.stem;
      for (let j = 1; j < s.length; j++) addEntity(world, { id: `why:woodcutter:free:${j}`, why: { zone: tz.id }, position: { x: s.x + j, y: s.y, z: s.z, facing: 0 }, look: 'mark-glow' });
      tz.zone.addMark = { x: hero.position.x, z: hero.position.z };
      // The woodcutter says it, or Nghé while he is away (at home at night).
      const person = query(world, 'person').find((p) => p.person.ref === 'woodcutter' && atWork(p, world.clock.minutes) && dist(p.position, hero.position) <= PERSON_AWAY);
      const nghe = getEntity(world, 'friend:nghe');
      const who = person ?? (nghe && !nghe.hidden ? nghe : null);
      if (who) say(world, 'call', who.id, { key: person ? 'woodcutter.addMark' : 'mentor.nghe.woodcutter.addMark', params: {}, happened: true });
    }
  }
}
