// The headless session of the village: the story logic of a map, with no DOM and no WebGL. It
// owns the world state of the current map, the trigger zones, the people, the walks of the taps,
// the talks and their effects, the exits between maps, and what the commits at the placements
// give to the learner. The village scene is a thin view over it: the scene turns the input into
// commands, draws the state, and reacts to the events. The stories (tests/stories/) run the same
// session in node:test.
//
// Commands (command(cmd)):
// - the world commands move, stop, pet, ride, aim, pick, put, drop, guess, and face go to the
//   world state (with id 'hero' when there is no id);
// - tap { target }: the child tapped a thing. A tap only walks: the hero walks there, and a thing,
//   a place, or a person becomes the target of the action button. target is one of
//   { guess: { zone, n } }, { thing: id, along }, { person: entity id }, { sleeper: entity id } (a
//   sleeping animal), or { ground: { x, y, h, thing, object } } (a point on the ground in map
//   cells; object: the id of a map object there, or null);
// - hands: the action button (or E) acts on its target; hold { on }: the button stays down
//   (the jar of feed pours, the mark of a slash goes up a culm) or goes up.
//   targetAt(x, y) gives the target at a map cell, as a tap there;
// - talkTo { id }: walk to a person and talk;
// - talk { dialogue }: a talk now; travel: open the country map; refresh: the people again;
// - next, choose { n }: the next line of the open talk, or a choice;
// - closed: the view closed the screen that the session opened;
// - in a raid: shoot { count } (the slingshot at the wall: the pull counts half blocks along the
//   road), pour { source, x, y } (a drag of an element from a source to a map point), and pet (Nghé
//   charges). A tap on a post before the first shot is the prediction, a tap on the gate bars it,
//   a tap on a spot calls a villager, and a tap on the bamboo lets Gióng pull it.
//
// Events (events()): the events of the world (see src/core/world/), and the events of the
// session: open { screen, ... } (dialogue, say, callout, rest, or a screen of a story effect:
// worldmap, vanmieu, ...), close { screen }, map { map } (the hero went to another map), gift
// { from, give }, tapfx { x, y, h }, sound { sound }, busy { on }, hud (the counts or the goal
// changed), halt (a trigger zone stopped the hero: the view drops the input), raid { on, id } (a
// raid starts or its things went away), and lose { to, take } (the goods that an enemy took fly
// from the counter to it).
import { ROW_SIDE, ROW_STEP } from './world/systems/place.js';
import { lookOfKey } from '../world/figures.js';
import { fracWord } from './fracword.js';
import { findPath, pathNextTo, createPlaneTileMap, footprint } from './tilemap.js';
import { check } from './conditions.js';
import { createTriggers } from './triggers.js';
import { doneSteps, restOf } from './quests.js';
import { goalOfNow, planDay, doneJob, openJobs, daysOpen, mealOf, longAway, PROMISE_DAYS } from './daywork.js';
import { isDue } from './review.js';
import { storyStars } from './stars.js';
import { timeOfDay, DAY_MINUTES } from './world/clock.js';
import { addXp, questSteps } from './growth.js';
import { noteSeen, entriesOfKey, notebookOf, sentSkills } from './notebook.js';
import { dateOf, offerOf, callOf } from './tet.js';
import { offOf, weekOf } from './learnlog.js';
import { snapFacts } from './planting.js';
import { clueLine as clueOf, hiddenAt, areaOf, inArea, openFinds, wayOf, wayPoint, questMark, onWay } from './clues.js';
import { pickTalk, isPresent, applyEffects, conditionState } from './game.js';
import { createDialogue } from './dialogue.js';
import { timeStatus, addPlayTime, remainingMs } from './timelimit.js';
import { createWorldState, getEntity, query, addEntity, removeEntity, command as worldCommand } from './world/state.js';
import { step as worldStep, STEP } from './world/step.js';
import { envFor, placesOf } from './world/env.js';
import { addHero, addFriend, syncPeople, addLifeGroups, addLanterns, addZones, addVillagers, sleepChunk } from './world/populate.js';
import { placeBySchedule, atWork, borrow, giveBack } from './world/systems/schedule.js';
import { CHUNK, chunkOf, chunkKey } from '../world/terrain.js';
import { ground } from './world/systems/ground.js';
import { rainOf, nightAt, sky as skyStep, DEFAULT_DAY } from './world/systems/sky.js';
import { guideWay, GUIDE_FAILS, GUIDE_PRESSES, GUIDE_HINT } from './guide.js';
import { REACH, putReach, PILE_REACH, learnerRecord, canPut, canTake, spanSlot, nearestPoint, nextPlank } from './world/zones.js';
import { setupTrial, clearTrial, bundleToOpen, freeSlot, canTakeWork, toHeap, hasRoom, giveReady, groupOf, groupNear, matNumbers, DESK_COLORS, marksFor, canRestem, backHome, HAMMER, HAMMER_HITS, TIGHT_GO } from './world/systems/work.js';
import { taskPools, POOL } from '../world/light.js';
import { viewSize, inView, inSafe, figureBox, VIEW } from '../world/view.js';
import { workBoxes, workCovers } from '../world/fade.js';
import { costOf } from '../world/stand.js';
import { createEventGround } from './eventground.js';
import { ANIMAL_SOUNDS, animalOf } from '../world/hit.js';
import { FIGURES, THING_HEIGHTS, HERO_HEIGHTS, clearOf, clearSpot, ringSpots, gridOf, seeThrough, sizeOf } from './world/sight.js';
import { workRects, bodyIn, placeKey } from './world/systems/follow.js';
import { FACES, hidden, hidesOne, faceSpot, faceTo, spaceFor } from './faces.js';
import { levelFor, taskOf, trialLevel, tightSlot, allowedSlots, nearSlot, stakeResult, MODEL_DOSES } from './world/trials.js';
import { nextLevel } from './practice.js';
import { createMentoring, decimalWords, tieRingAt } from './mentoring.js';
import { playExample, stopExample } from './examples.js';
import { endScript } from './world/systems/mentor.js';
import { namesOf } from './naming.js';
import { createFolk } from './folk-session.js';
import { createShown } from './shown.js';
import { createRiddles } from './riddles.js';
import { createPuzzles, STAR_WAIT } from './puzzles.js';
import { nearHero as talksNear } from './lines.js';
import { placeLine, inEarshot } from './bubblevoice.js';
import { createPlanting } from './planting-session.js';
import { createHamlet } from './hamlet-session.js';
import { CENTRE, BARE } from '../works/place.js';
import { createWorks, FOLDERS } from '../works/index.js';
import { createHandPull } from './handpull.js';
import { STORIES, createStories, storyWorks, storyMats } from '../stories/index.js';
import { duckAt, scoopsOf } from './hamlet.js';
import { plotsOf } from './world/systems/plant.js';
import { jumpLength, planJump } from './world/jump.js';
import { MOVE, inputToward } from './world/move.js';
import { blow, whipScene, bambooScene, farewellScene, farewellHorse, forgeScene, dinnerScene, titleScene, titlePlaces, SCENE_IDS, SKIP_AFTER } from './legend.js';
import { createRaid, raidLevel, raidTools, toolLine, along, AT_POST, KEEP_SIDE, offRoad, raidTally, raidClear, postAt, postOf, anchorAll, freeAnchors, startReturn, POST_STEP } from './world/raids.js';
import { setupRaid, roadPoint } from './world/systems/raid.js';
import { lossLevel } from './profile.js';
import { loadWorld, saveWorld, heroPlace, setHeroPlace } from './world/save.js';
import { dayOf, eventsOfDay, isEventDay, notAgain, eventLevel, eventTask, barterTask } from './world/days.js';
import { createRng, hashSeed } from './rng.js';
import { TILE } from './gen/tiles.js';

export { STEP };

const ZONE_PAD = 2; // half blocks: a place of a task answers a tap this far outside its box
const CUE_IDLE = 6; // seconds with no action in a task before the next thing glows
// The screens of a talk that the child fills in: they open at once, and the talk waits for them.
const INPUT_SCREENS = new Set(['nameFriend']);
// The commands that are an action of the child (they stop the cue).
// The acts of the button that are no work: near them a riddle can come (#212).
const REST_ACTS = new Set([null, 'talk', 'play', 'ride', 'ride-off', 'look', 'sleep', 'pet', 'gift']);
const CHILD_ACTS = new Set(['tap', 'pull', 'hands', 'hold', 'wave', 'jump', 'move', 'pet', 'talkTo', 'fire']);
const WORLD = new Set(['move', 'stop', 'pet', 'ride', 'aim', 'pick', 'put', 'drop', 'guess', 'face']);
// The words of a greeting by the age of the person (greet in data/npcs.json, #49): an old person
// says "Cháu ngoan quá!", a child greets a child as a friend, and a person with no greet (Gióng,
// the enemies) does not greet. A person greets one time, and not again for GREET_AGAIN seconds.
const GREETS = {
  // A greeting never praises: "Cháu ngoan quá!" for a walk is praise for nothing (#113, rule 34).
  elder: ['world.greet.1', 'world.greet.2'],
  grown: ['world.greet.1', 'world.greet.2'],
  young: ['world.greet.1', 'world.greet.young'],
  child: ['world.greet.1', 'world.greet.child'],
};
const GREET_AGAIN = 300;
const CALM_CELLS = 2; // the hero is on the bridge when nearer than this to a span that is not solid
const LIVE = 2; // the live chunks: this many chunks on each side of the chunk of the hero (5 x 5)
const BACK = 1.5; // cells: two steps back from an edge of the world (a step of the hero is about 0.75 of a cell)

// data: the data of the game (src/ui/data.js). profile: the profile of the player. learner():
// the learner of the profile, or null. log(kind, fields): the learning log (ctx.log). save(reason):
// save the profile. now(): the time in milliseconds (for the time limit). terrainOf(map, tileMap):
// the terrain of a map (for the homes of the people). switches: the switches of the experiments.
// A full point of the world (half blocks) from a point that can have no height: the height is the
// top of the ground there (#65: a burst at a point with no height made its light NaN at night, and
// the frame threw). Null for a point with no x or z. groundY(x, y): the top of the ground of a cell.
export function fullPoint(at, groundY) {
  if (!at || !Number.isFinite(at.x) || !Number.isFinite(at.z)) return null;
  return { x: at.x, y: Number.isFinite(at.y) ? at.y : groundY(at.x / 2, at.z / 2), z: at.z };
}

export function createSession({ data, profile, learner = () => null, log = () => null, save = () => {}, now = () => Date.now(), terrainOf = () => ({ homes: {} }), switches = null }) {
  const out = [];
  const listeners = new Set();
  let opening = []; // the events of the last start
  for (const story of STORIES) story.mend?.(profile);
  let starting = false;
  // Every event goes to the queue of the view and to the listeners (the runner of a story).
  // The last work in view (the event workView): the camera of a story tap leads toward it.
  let lastWork = null;
  const taskViews = new Map(); // the view of the work of each trial, for a child who comes back to it (#203)
  // The person who talks now (#158): the speaker of the last line, for a few seconds.
  let talker = null;
  let handTick = -1; // the tick of the last thing that the child put down
  // The acts of the child at a work or in a raid, one number for each. Each line of a bubble has the number of the act
  // before it, so that the voice never judges an old act (#237, src/core/bubblevoice.js).
  let deeds = 0;
  const deed = () => { deeds += 1; wayLost.touches = 0; wayLost.tick = state.tick; emit({ type: 'deed', n: deeds }); };
  // A child who does not know the way (#241: twelve touches in the river at the bridge, no face at the edge, an empty button,
  // and a hand with nobody there): LOST_STILL seconds with no act and no walk, or LOST_TOUCHES touches with no act that counts.
  const LOST_STILL = 8; // seconds
  const LOST_TOUCHES = 5;
  const wayLost = { touches: 0, tick: 0 };
  const lost = () => wayLost.touches >= LOST_TOUCHES || (state.tick - wayLost.tick) * STEP >= LOST_STILL;
  const emit = (event) => {
    // A raid with its own coach has its own words for some lines (#225: Lang Liêu says "em").
    const fight = state && event.type === 'open' && event.textKey ? raidEnt()?.raid : null;
    const words = fight ? data.raids?.raids[fight.id]?.own : null;
    // A line for posts that stand for more: of this raid, or of every raid (#241).
    const own = words?.[`${event.textKey}.${fight.per}`] ?? words?.[event.textKey] ?? (fight ? data.raids?.own?.[`${event.textKey}.${fight.per}`] : null) ?? null;
    const ev = own ? { ...event, textKey: own } : event;
    // A count of what the hand just put down goes with the thing (#236, src/core/bubblevoice.js).
    if (ev.screen === 'callout' && state?.tick === handTick && (/^num\./.test(ev.textKey ?? '') || /^num\./.test(ev.params?.n?.key ?? ''))) ev.hand = true;
    if (ev.screen === 'callout') ev.act = deeds;
    if (ev.type === 'workView') lastWork = ev;
    if (ev.type === 'workView' && ev.key?.startsWith('trial-')) taskViews.set(ev.key, ev);
    if (ev.type === 'open' && (ev.speaker || ev.id)) {
      const id = ev.id && /^(npc|way|event|pz|friend|encounter):/.test(ev.id) ? ev.id : ev.speaker && !['narrator', 'hero'].includes(ev.speaker) ? `npc:${ev.speaker}` : null;
      if (id) talker = { id, tick: state?.tick ?? 0 };
    }
    out.push(ev);
    if (starting) opening.push(ev);
    for (const fn of listeners) fn(ev);
  };
  // The work in view now (the last workView while a task, a folk game, or an example goes on).
  // A touch on a thing of another work ends the frame of this work: the view goes with the hero to that thing (the
  // robot child touched a bed of bà lang from the bamboo, and the bed that she named was off the screen).
  const goesElsewhere = () => {
    const e = chosen && /^trial-/.test(lastWork?.key) ? getEntity(state, chosen.id) : null;
    const task = e?.item?.task ?? e?.zone?.task ?? null;
    return /^trial-/.test(task ?? '') && task !== lastWork.key;
  };
  const workNow = () => (lastWork && !goesElsewhere() && (mentoring.activeKey() || playing() || String(lastWork.key).startsWith('example-') || (lastWork.key === 'puzzle' && puzzles.here())) ? lastWork : null);
  // At the levels of the healer with a model, the view leaves the beds out, so that the model is big
  // (#144). The bed at which the hero stands is in the view: the child takes the bunches there (#9: at
  // grade 3 the bed of the mugwort was cut at the edge of the phone).
  const BED_AT = 4; // half blocks
  // The bed that she named last is in the view with all its bunches, while the hero is near it (#9: at
  // grade 4 she said "Đây là luống ngải cứu", and from two sides of the view the bed was cut off at the
  // edge of the phone, because the nearest bunch was of the bed next to it).
  const BED_NAMED = 9; // half blocks
  function healerView(work) {
    const h = work?.key === 'trial-healer' ? hero()?.position : null;
    if (!h) return work;
    // Only the bunch next to the hero: with all bunches of the beds, the view of grade 4 was so far
    // that the herbs were very small.
    const far = (p) => Math.hypot(p.x - h.x, p.z - h.z);
    const bunches = query(state, 'zone').filter((z) => /^bed-/.test(z.zone.id))
      .flatMap((z) => z.zone.items.map((id) => getEntity(state, id)).filter((e) => e?.position))
      .sort((a, b) => far(a.position) - far(b.position));
    const near = bunches[0]?.position;
    const kind = `herb-${String(herbSaid.key).split('.')[2]}`;
    const named = bunches.filter((e) => e.item.kind === kind).map((e) => e.position);
    const bed = named.length && far(named[0]) <= BED_NAMED ? named : [];
    // The leaves for the doses are in the view only while a dose lies on them or she lays one out: empty,
    // they make the view of grade 4 too far.
    const leaves = query(state, 'zone').filter((z) => /^leaf-/.test(z.zone.id) && z.zone.rect);
    const used = leaves.some((z) => z.zone.items.length) || getEntity(state, 'zone:trial-healer')?.zone.lay;
    const onLeaf = (p) => leaves.some(({ zone: { rect: r } }) => p.x >= r.x0 && p.x <= r.x1 && p.z >= r.z0 && p.z <= r.z1);
    const points = used ? work.points : work.points.filter((p) => !onLeaf(p));
    const at = [...(near && far(near) <= BED_AT ? [near] : []), ...bed];
    return { ...work, points: at.length ? [...points, ...at.map(({ x, y, z }) => ({ x, y, z }))] : points };
  }
  const SIGN_NEAR = 30; // half blocks
  function signsView(work) {
    const h = work && /^trial-/.test(work.key) ? hero()?.position : null;
    const signs = h ? signsOfWork(`why:${work.key.slice('trial-'.length)}:`).filter((p) => Math.hypot(p.x - h.x, p.z - h.z) <= SIGN_NEAR) : [];
    return signs.length ? { ...work, points: [...work.points, ...signs.map(({ x, y, z }) => ({ x, y, z }))] } : work;
  }
  const arrivals = new Map(); // the token of a walk -> what to do at its end
  let nextToken = 1;
  let map = null;
  let tileMap = null;
  let triggers = null;
  let terrain = null;
  let env = null;
  let state = null;
  let heroTile = null;
  let visit = null;
  let screen = null; // the screen that is open now, or null
  let busy = false; // true while the world waits for a screen
  let pending = []; // what to do when the screen closes, one after the other
  let later = []; // what to do after the next step of the world (a second command for the hands)
  let resting = false;
  // The practice of a visit from a practice link (src/core/practice.js), or null: { id, trial,
  // person, set, level, back, round, stayed }.
  let practice = null;
  let tetFrom = 0; // the first day of the game when bà can ask for Tết (#223)
  // The mentors of the tasks: the person who gives a task watches the child and answers (docs/MENTOR.md).
  const mentoring = createMentoring({
    data, profile, learner, log, emit, world: () => state, env: () => env, nameOf: (id) => nameOf(id), chosen: () => chosen?.id ?? null, choose: (id) => { chosen = { id, along: null, help: true }; },
    // A bigger task: the next round of a practice is one level higher. A move never makes the task in
    // progress bigger (its line says "next time"); the memory of the mentor (lift) raises the next
    // small event one level.
    raise: (key) => {
      if (practice && key === `trial-${practice.trial}`) practice.level = Math.min((trialDef(practice.trial)?.levels.length ?? 3) - 1, practice.level + 1);
    },
  });

  // The names of the people of the region of the map (src/core/naming.js, #38): id -> a text
  // parameter ("cô Năm" in the north).
  const names = () => namesOf(data, map?.region);
  const nameOf = (id) => names()[id] ?? { key: `npc.${id}.name` };
  // The small example of a station before its first round in this visit (#37; src/core/examples.js).
  const shownExamples = new Set();
  const examples = {
    play: (act, task) => {
      const shows = playExample(state, env, data, act, task, shownExamples);
      // The view turns so that nothing covers the example and its person (#38).
      const sc = shows ? getEntity(state, `script:example-${act}`)?.script : null;
      if (sc) {
        const who = getEntity(state, sc.steps.find((st) => st.say)?.say.id)?.position;
        const pts = [...sc.steps.filter((st) => st.spawn).map((st) => ({ x: st.spawn.x, y: env.groundY(st.spawn.x / 2, st.spawn.z / 2), z: st.spawn.z })), ...(who ? [who] : [])];
        emit({ type: 'workView', key: `example-${act}`, points: pts, sight: pts });
      }
      return shows;
    },
    stop: (act) => stopExample(state, act),
  };
  // The week of the device (src/core/learnlog.js, weekOf), for the history of the facts (#25).
  const week = () => weekOf(now(), profile.log?.tz ?? 0);
  if (profile.facts) snapFacts(profile, week());
  // The planting of Xóm Ruộng (docs/PLANTING.md): its sets, rounds, lines, and paddies.
  const planting = createPlanting({
    data, profile, learner, emit, mentoring, examples, week, world: () => state, env: () => env, map: () => map,
    seed: () => state.seed, clock: () => state.clock.minutes, rain: () => state.sky?.rain ?? 0,
    say: (...a) => say(...a), talk: (id) => talk(id), save: (why) => save(why), busy: () => busy,
    // The planter points to another station at the end of a set.
    point: () => hamlet.point('planting'),
    // A plot is full: a sheaf of the new rice goes to the feast table.
    sheaf: () => hamlet.sheaf(),
    // The end of a set of a practice of the planting: the practice ends there.
    rounds: (act) => dayRounds(act),
    setDone: (why) => {
      if (setOfDay('planting', why)) return true;
      if (practice?.task !== 'planting') return false;
      practiceEnd('planter');
      return true;
    },
  });
  // The ducks, the fish traps, and the drum dance of Xóm Ruộng (docs/HAMLET.md).
  const hamlet = createHamlet({
    data, profile, learner, emit, mentoring, examples, nameOf, week, world: () => state, env: () => env,
    seed: () => state.seed, clock: () => state.clock.minutes, rain: () => state.sky?.rain ?? 0,
    say: (...a) => say(...a), talk: (id) => talk(id), save: (why) => save(why), busy: () => busy,
    grow: (kind) => grow(kind),
    callout: (textKey, params, who, extra = {}) => emit({ type: 'open', screen: 'callout', id: `npc:${who}`, textKey, params, ...extra }),
    // The end of a set of a practice of an activity: the practice ends there.
    rounds: (act) => dayRounds(act),
    setDone: (act, why) => {
      if (setOfDay(act, why)) return true;
      if (practice?.task !== act) return false;
      practiceEnd(hamlet.personOf(act));
      return true;
    },
  });

  // The folk games of the village children: nhảy lò cò in Phù Đổng and nhảy dây at the feast of
  // Xóm Ruộng (docs/FOLKGAMES.md).
  const folk = createFolk({
    data: data.folkgames, profile, learner, emit, world: () => state, env: () => env, seed: () => state.seed,
    callout: (textKey, params, id, extra = {}) => emit({ type: 'open', screen: 'callout', id, textKey, params, ...extra }),
    command: (c) => worldCommand(state, c), goTo: (p) => goTo(p, null), skill: (ev) => skillEvent(ev),
    feastOn: () => Boolean(hamlet.feast), practice: () => practice?.task ?? null, busy: () => busy || Boolean(screen), day: () => today(), view: () => viewAz,
    // No invite while an enemy of an encounter is in reach, in a raid, or on the walk to a star (#86).
    quiet: () => raidOn() || encounterNear() || starWalk(),
    // A child of the game who sits at a mat, or who plays in the yard of bà (#229).
    away: (id) => works.holds(id),
    setDone: (game) => {
      if (practice?.task !== game) return false;
      practiceEnd(practice.person);
      return true;
    },
    // The prize of a full game (#203): the leaves, the growth, and a gift at the first game of the day.
    prize: (game, id, gift, at) => {
      grow('round');
      emit({ type: 'cheer', by: id, at: fullPoint(at, env.groundY), end: true, trial: `folk-${game}` });
      const p = (profile.folk ??= {});
      const first = p.prize !== today();
      if (first) {
        p.prize = today();
        applyEffects(profile, [{ give: gift }]);
        emit({ type: 'gift', from: id, give: gift, delay: 0.3 });
        emit({ type: 'hud' });
      }
      save('folk');
      dayDone(game);
      return first;
    },
  });
  // The works that live in their own folders (#218): src/works/<id>. This is all that they can use of the game.
  const forWorks = {
    data, profile, emit, say, queue: (fn) => queue(fn), world: () => state, env: () => env, hero: () => hero(), busy: () => busy || Boolean(screen),
    add: (e) => addEntity(state, e), chunkOf: (x, y) => chunkOf(x, y), walkable: (x, y) => tileMap.walkable(x, y),
    callout: (id, textKey, params = {}, extra = {}) => emit({ type: 'open', screen: 'callout', id, textKey, params, ...extra }),
    // A work of a heap of things and one place for them, as the small events have it.
    heap: (o) => { heapWork(o); emit({ type: 'hud' }); }, work: (id, act, o) => work(id, act, o), clear: (id) => clearEvent(id),
    helped: (task) => guideOn(task), help: (key) => mentoring.wave(key),
    // A work at a mat (src/works/table.js): the view, the cells of a frame of the map, the hero, the skills, and what
    // the child made (it stays in the profile).
    view: () => viewAz, at: (frame, x, y) => { const [px, py] = data.world.at(frame, x, y); return { x: px, y: py }; },
    command: (c) => worldCommand(state, c), goTo: (p) => goTo(p, null), skill: (ev) => { skillEvent(ev); emit(ev); }, rng: (key) => createRng(hashSeed(`${state.seed}:${key}`)),
    // Does the voice of the device say a line now, or does one wait for it? The view tells it (voiceIs, #229).
    voice: () => voiceNow,
    kept: (id) => profile.tet?.[id] ?? null, keep: (id, v) => { (profile.tet ??= {})[id] = { ...profile.tet[id], ...structuredClone(v) }; save('tet'); },
    cheer: (by, at, end) => { grow('round'); emit({ type: 'cheer', by, at, end, trial: 'tet' }); },
    done: (id, o) => { if (practice?.task === id) practiceEnd(practice.person, o); else stories.event({ type: 'work', id }); },
    // The hour of the sky for a work of a whole night: minutes from the midnight before this day.
    clock: (() => { let day = null; return (minutes) => { day ??= Math.floor(state.clock.minutes / DAY_MINUTES) * DAY_MINUTES; if (minutes === null) day = null; else setClock(day + minutes); }; })(),
    flag: (key) => Boolean(profile.flags?.[key]),
    // What Tết in the yard uses more (#223): the real time, the day of the game, a print of the notebook, a talk, the way
    // back, and a card.
    now, day: () => today(), note: (key) => noteKey(key), visit: (id) => visitTo(id), talk: (id) => talk(id), leave: () => practiceChoice(false),
    show: (name, params = {}) => queue(() => openScreen({ screen: name }, { cmd: { open: name, ...params } })),
  };
  // The works of the stories are works as the others (#224).
  const works = createWorks(forWorks, { ...FOLDERS, ...storyWorks() });
  const stories = createStories({
    ...forWorks, works,
    // What a story can use more than a work: the map, the way to another land, a scene, and the farewell of the first story.
    map: () => map, ground: (x, y) => tileMap.groundAt(Math.floor(x), Math.floor(y)), farewell: () => startFarewell(), scene: (scene, end) => startScene(scene, end), sayAs: (who, key, params) => say(key, params, null, who),
    raid: (id) => startStoryRaid(id), sail, stand, days: () => profile.days ?? null, gone: (days) => longAway(lastPlay, now(), days), practice: () => practice, refresh: () => refreshPeople(), come: (id, sec) => come(id, sec), hud: () => emit({ type: 'hud' }), save: (why) => save(why),
  });
  let voiceNow = false;
  // The child is at the place of a folk game or of a work at a mat: the button and the finger belong to it.
  const playing = () => Boolean(folk.active() || works.sits());
  // Sóng in the river, the ore on its rock, and the iron horse at the forge (#202).
  const shown202 = createShown({
    profile, emit, world: () => state, env: () => env, hero: () => hero(), view: () => viewAz,
    command: (c) => worldCommand(state, c), goTo: (p) => goTo(p, null, null, p, { exact: true }), screen: () => screen,
    calm: () => !raidOn() && !legend && !growing && !workKey() && !taskHere() && !puzzles.here() && !holdingPlank(),
    inSight: (p) => onScreen(p, hero().position) && !covered(p),
    // The whole body is in the part of the screen that the buttons do not cover, so a finger finds it (#236).
    inReach: (p) => inSafe(figureBox({ x: p.x / 2, y: (p.y ?? 0) / 2, z: p.z / 2 }), { x: hero().position.x / 2, y: (hero().position.y ?? 0) / 2, z: hero().position.z / 2 }, { az: viewAz, size: NOTE_SCREEN }) && !covered(p),
  });
  // The folk riddles of the evening and the trick questions of the children (#103,
  // docs/RIDDLES.md): optional, and nothing in the story waits for them.
  const riddles = createRiddles({
    data: data.riddles ?? { riddles: [], tricks: [], tellers: [], children: [], evening: [0, -1], near: 0, find: 0, wait: 0, rest: 0, keep: 0, chance: 0 },
    profile, world: () => state, map: () => map, day: () => today(), minutes: () => state.clock.minutes,
    busy: () => busy || Boolean(screen) || !quietHands(),
    near: () => Boolean(hero()?.route) || !REST_ACTS.has(btn?.a?.act ?? null),
    say: (id, textKey, params) => emit({ type: 'open', screen: 'callout', id, textKey, params }),
    sound: (name) => emit({ sound: name, type: 'sound' }),
    point: (who, p) => { who.gesture = { act: 'point', x: p.x, z: p.z, t: 3 }; },
    walkTo: (p) => goTo(p, null),
    rng: () => createRng(hashSeed(`${state.seed}:trick:${today()}:${state.tick}`)).next(),
  });
  // Is the child near enough to hear a line of a place (#230)? Each other line is heard everywhere.
  const hears = (id, key) => !placeLine(id, key) || inEarshot(getEntity(state, 'hero')?.position, getEntity(state, id)?.position);
  // The puzzles solved by doing (#104, docs/PUZZLES.md): side quests on some days.
  const puzzles = createPuzzles({
    data: data.puzzles ?? {}, profile, world: () => state, env: () => env, map: () => map, day: () => today(), seed: () => state.seed, grade: () => profile.grade ?? 1,
    busy: () => busy || Boolean(screen) || taskOn() || raidOn() || playing(),
    quiet: () => quietHands(),
    works: (ref) => dayJobs().some((id) => dayDefs.jobs[id].npc === ref),
    chosen: () => chosen?.id ?? null,
    tapped: () => tapTick > (lastDone?.tick ?? -Infinity),
    unchoose: (id) => { if (chosen?.id === id) chosen = null; },
    // The thing of the next move glows until the child takes it (#9: the glow went in the same second,
    // because the hero still stepped from the boat).
    glow: (ids) => {
      glowing = [...ids];
      setCue(ids);
    },
    say: (id, textKey, params) => { if (hears(id, textKey)) emit({ type: 'open', screen: 'callout', id, textKey, params }); },
    sound: (name) => emit({ sound: name, type: 'sound' }),
    look: (points, turn = true) => emit({ type: 'workView', key: 'puzzle', points, sight: points, ...(turn ? {} : { turn: false }) }),
    give: (gift, from) => {
      applyEffects(profile, [{ give: gift }]);
      emit({ type: 'gift', from: getEntity(state, from) ? from : 'hero', give: gift, delay: 0.3 });
      emit({ type: 'hud' });
      save('puzzle');
    },
    skill: (ev) => {
      skillEvent(ev);
      emit({ type: 'skill', ...ev });
    },
    log: (kind, d) => {
      log(kind, d);
      if (kind === 'puzzle') dayDone(d.id);
    },
    solved: (d) => emit({ type: 'riddle', ...d }),
    must: (id) => dayJobs().includes(id),
  });
  const FOLK = new Set(['loco', 'rope']);
  const ENCOUNTER_NEAR = 12; // half blocks
  const encounterNear = () => {
    const h = getEntity(state, 'hero')?.position;
    return Boolean(h) && persons().some((p) => p.kind === 'encounter' && !getEntity(state, p.entity)?.hidden && Math.hypot(p.x * 2 - h.x, p.y * 2 - h.z) <= ENCOUNTER_NEAR);
  };

  const hero = () => getEntity(state, 'hero');
  const heroCell = () => ({ x: hero().position.x / 2, y: hero().position.z / 2 });
  const groundY = (x, y) => env.groundY(x, y) / 2; // the top of the ground of a cell, in blocks
  // The state of the conditions of the story: the profile, and the dark (dusk and night, #181: the
  // line of rest came at 9 in the morning).
  const cond = () => ({ ...conditionState(profile), dark: isDark() });
  // The land of the village: the days, bà, and the first story are there (#224).
  const atHome = () => !map || map.id === data.world.start.region;
  function isDark() {
    return Boolean(state?.clock) && ['dusk', 'night'].includes(timeOfDay(state.clock).part);
  }

  // Start on a map (the map of a region on the plane). mapId: the map (or the map of the save, or
  // the start map; the id of a place of a region is its map). params: at (the hero cell on the
  // plane), facing, after (the ids of talks after the start, for example after a travel), clock
  // (the minute of the game clock at the start), and practice (the practice of a visit from a
  // practice link: practiceStart in src/core/practice.js).
  function start(mapId = null, params = {}) {
    opening = [];
    starting = true;
    if (params.clock !== undefined) profile.world.clock.minutes = params.clock;
    practice = params.practice ? { ...params.practice, round: 0, stayed: false } : null;
    try {
      begin(mapId, params);
    } finally {
      starting = false;
    }
  }
  // The map and the hero cell of a start (before the hero finds a free place near the cell), so
  // that a view can load the height tiles of the land there first.
  function startPlace(mapId = null, params = {}) {
    const worldMap = data.world;
    const savedPlace = heroPlace(profile.world);
    const savedMap = worldMap.map(savedPlace.map) ? savedPlace.map : null;
    // The map with the land of the seed of the world.
    const m = worldMap.map(mapId ?? savedMap ?? worldMap.start.map, profile.world.seed);
    const saved = profile.world.map === m.id && savedPlace.x !== null ? savedPlace : null;
    const at = params.at ?? saved ?? m.spawn;
    return { map: m, x: at.x, y: at.y };
  }
  function begin(mapId, params) {
    const savedPlace = heroPlace(profile.world);
    map = startPlace(mapId, params).map;
    tileMap = createPlaneTileMap(map, data.tiles.types, { gone: (o) => Boolean(terrain?.isFelled?.(o)) });
    triggers = createTriggers(map.layers.triggers);
    // Near the road of a raid, plants that stand tall grow low (#121, raidClear).
    // No grass grows at the mat of the works of Tết (#228).
    const mats = map.id === 'phu-dong' || map.plane ? [CENTRE, ...storyMats().filter((m) => isPresent(m, profile))].flatMap((c) => { const p = data.world?.at?.(c.frame, ...c.at); return p ? [{ x: p[0], y: p[1], r: BARE, ...(c.bed ? { r: c.bed, bed: c.bed } : {}) }] : []; }) : [];
    terrain = terrainOf({ ...map, clear: raidClear(data.raids, map.id), bare: mats }, tileMap) ?? { homes: {} };
    // The state of this map in the save, and the changes of the player to its land.
    profile.maps ??= {};
    if (atHome()) delete profile.away;
    else profile.away = map.id;
    const onThisMap = profile.world.map === map.id;
    visit = (profile.maps[map.id] ??= { first: Math.round(profile.world.clock.minutes), things: {} });
    terrain.loadEdits?.(visit.chunks ?? {});
    env = envFor(tileMap, { places: placesOf(map, tileMap), homes: terrain.homes ?? {}, fords: fordsOf(map), day: data.day, zones: data.zones, trials: data.trials, switches, joys: data.life?.joys ?? null, here: (task) => inTaskArea(task, hero()?.position), view: () => viewAz, rider: () => Boolean(withChild() && personOf('giong-hero')), grade: () => Number(profile.grade ?? 1) });

    // The world state of this map. The save keeps the hero, and the kept entities of each chunk; the
    // rest comes from the map and the seed.
    state = onThisMap ? loadWorld(profile.world) : createWorldState({ seed: profile.world.seed, map: map.id, clock: profile.world.clock });
    state.clock = profile.world.clock; // one clock: a travel on the country map moves it too
    // The light of the hour at once, before the first step (#133: the first frame after a load at
    // night drew the light of the day).
    skyStep(state, 0, null, env);
    if (onThisMap) for (const rec of Object.values(visit.chunks ?? {})) for (const e of rec.entities ?? []) if (!getEntity(state, e.id)) addEntity(state, e);
    // The placement zones and their cells, before the hero finds a free place.
    addZones(state, map, env);
    addFerries();
    ground(state, 0, null, env);
    const saved = onThisMap && savedPlace.x !== null ? savedPlace : null;
    // The land of an older save can be different now (#9): a hero in a place with no way out (a wall,
    // the river, a closed yard) starts at the nearest open ground, and all of the rest stays.
    const at = (!params.at && saved ? openSpot(tileMap, saved) : null) ?? freeSpot(tileMap, params.at ?? map.spawn) ?? map.spawn;
    const was = getEntity(state, 'hero');
    if (was && !params.at && saved) {
      was.position.x = at.x * 2;
      was.position.z = at.y * 2;
      was.position.y = env.groundY(at.x, at.y);
    } else {
      if (was) removeEntity(state, was.id);
      const h = addHero(state, env, { x: at.x, y: at.y, facing: params.facing ?? 0 });
      // A thing that travels (the rest of the loot) stays in the hands at the arrival.
      if (was?.hands?.holds && getEntity(state, was.hands.holds)) {
        h.hands.holds = was.hands.holds;
        if (was.carry) h.carry = was.carry;
      }
    }
    heroTile = { x: Math.floor(at.x), y: Math.floor(at.y) };
    live = new Set();
    liveAt = null;
    turning = null;
    arrivals.clear();
    raidEnc = null; // a raid does not go on in the save (its enemies leave with the map)
    mentoring.reset();
    screen = null;
    busy = false;
    pending = [];
    later = [];
    visit.last = Math.round(state.clock.minutes);
    tetFrom = profile.flags['intro.seen'] ? 1 : today() + 1;
    updateLive(true);
    refreshPeople();
    placeEvents();
    dayThings();
    planting.grow();
    hamlet.showTable();
    folk.mapStart();
    // A practice never has the prologue, and it does not set intro.seen (#37): the person of the
    // activity is ready and starts the task; in a practice of a whole place (no person) a person
    // of the place greets the child and points out the stations.
    if (FOLK.has(practice?.task)) folk.join(practice.task);
    else if (works.has(practice?.task)) works.open(practice.task, { grade: profile.grade ?? 1 });
    else if (practice?.person) talk(`${practice.person}.trial`);
    else if (practice) greetPlace();
    else if (!profile.flags['intro.seen']) talk('grandma.intro');
    for (const id of params.after ?? []) talk(id);
  }

  // The start of a practice of a whole place (#37): the person who greets turns to the child, says
  // in one line that each person here has work, and points at the stations one after the other
  // (a mark on the ground at each one). The script plays in the world (src/core/world/systems/
  // mentor.js); a tap or a walk of the child does not stop it.
  const GREET = { say: 0.6, first: 3.4, each: 3.2 };
  function greetPlace() {
    const greeter = getEntity(state, `npc:${practice.greeter}`);
    if (!greeter) return;
    const hp = hero().position;
    greeter.position.facing = Math.atan2(hp.x - greeter.position.x, hp.z - greeter.position.z);
    const n = names();
    const steps = [{ at: GREET.say, say: { id: greeter.id, key: 'hamlet.greet', params: { planter: n.planter, duckGirl: n['duck-girl'], fisherUncle: n['fisher-uncle'], drummer: n.drummer } } }];
    let t = GREET.first;
    // The work of each station (data/world/hamlet.json stations: the work -> the person).
    const workOf = Object.fromEntries(Object.entries(data.hamlet?.stations ?? {}).map(([act, who]) => [who, act]));
    for (const id of practice.stations ?? []) {
      const p = getEntity(state, `npc:${id}`)?.position;
      if (!p) continue;
      // The head points, a mark lies at the station, the star of the station pulses (the station
      // is often off the screen of a phone), and the head says the name and the work (#45).
      steps.push({ at: t, point: { id: greeter.id, x: p.x, z: p.z, time: 1.5 } }, { at: t, mark: { x: p.x, z: p.z, ttl: 2.5 } }, { at: t, star: `npc:${id}` });
      if (workOf[id]) steps.push({ at: t, say: { id: greeter.id, key: `hamlet.point.${workOf[id]}`, params: { who: nameOf(id) } } });
      t += GREET.each;
    }
    steps.push({ at: t + 0.5, end: true });
    addEntity(state, { id: 'script:greet', script: { key: 'greet', move: 'greet', t: 0, i: 0, steps, spawned: [] } });
  }
  // A person of the practice: the person of the task, the person who greets at a whole place, or
  // the person of a station. The talks of the other people are of the story (#51).
  const ofPractice = (ref) => ref === practice?.person || ref === practice?.greeter || Boolean(practice?.stations?.includes(ref));
  // The persons of the stations of a practice of a whole place (a star over each one).
  const stations = () => (practice && !practice.person ? practice.stations ?? [] : []);

  // The fords of the stamps of a map (the cells of shallow water that people walk through).
  // The stepping stones in a ford (rock with shallow water beside it) close with it.
  function fordsOf(m) {
    const out = [];
    for (const s of m.land?.stamps ?? []) {
      const at = (x, y) => m.legend[s.ground[y]?.[x]];
      s.ground.forEach((row, y) => {
        for (let x = 0; x < row.length; x++) {
          const t = m.legend[row[x]];
          const stone = t === 'rock' && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => at(x + dx, y + dy) === 'shallow');
          if (t === 'shallow' || stone) out.push({ x: s.x + x, y: s.y + y });
        }
      });
    }
    return out;
  }

  // The live chunks: the chunks around the hero, where the entities move and the systems run. When
  // a chunk wakes, its people and animals come (where their day puts them at this hour); when it
  // sleeps, they go, but a kept entity stays. The hero and Nghé never sleep.
  let live = new Set();
  let liveAt = null;
  let woken = new Set(); // the chunks that woke after the start, until the people come
  function updateLive(first = false) {
    const c = heroCell();
    const cx = Math.floor(c.x / CHUNK);
    const cz = Math.floor(c.y / CHUNK);
    const key = chunkKey(cx, cz);
    if (key === liveAt) return false;
    liveAt = key;
    const next = new Set();
    for (let dz = -LIVE; dz <= LIVE; dz++) for (let dx = -LIVE; dx <= LIVE; dx++) next.add(chunkKey(cx + dx, cz + dz));
    const woke = [...next].filter((k) => !live.has(k));
    const slept = [...live].filter((k) => !next.has(k));
    live = next;
    woken = first ? new Set() : new Set(woke);
    // The pages of the live chunks first: the houses of the people are there.
    terrain.hold?.('session', [...live]);
    for (const k of slept) sleepChunk(state, k);
    for (const k of woke) wake(k, first);
    return woke.length > 0 || slept.length > 0;
  }
  const inLive = (x, y) => live.has(chunkOf(Math.floor(x), Math.floor(y)));
  function wake(k, first) {
    const [cx, cz] = k.split(',').map(Number);
    const inK = (x, y) => chunkOf(Math.floor(x), Math.floor(y)) === k;
    const groups = [];
    map.layers.life.forEach((g, gi) => {
      if (inK(g.x, g.y)) groups.push({ ...g, key: gi, place: g.place ?? map.id, index: g.index ?? gi, chunk: k });
    });
    // A chunk lies in one tile of the land.
    const tx = Math.floor((cx * CHUNK) / TILE);
    const tz = Math.floor((cz * CHUNK) / TILE);
    const t = map.ready?.(tx, tz) ? map.land.tile(tx, tz) : null;
    t?.life.forEach((g, i) => {
      const id = `t${tx}_${tz}_${i}`;
      if (inK(g.x, g.y)) groups.push({ ...g, key: id, place: map.id, index: id, chunk: k });
    });
    const before = new Set(state.entities.map((e) => e.id));
    addLifeGroups(state, groups, env, data.life);
    const villagers = (t?.villagers ?? []).filter((v) => inK(v.x, v.y));
    for (const v of villagers) map.looks[v.id] = v.look;
    addVillagers(state, villagers.map((v) => ({ ...v, chunk: k })), env, data.life.people, data.people);
    addLanterns(state, env, { chunkOf: (x, z) => chunkOf(Math.floor(x / 2), Math.floor(z / 2)), only: (home, way) => inK(way.door.x / 2, way.door.z / 2) });
    // After the start, a chunk that wakes has its people where their day puts them now.
    if (!first) {
      const hour = (state.clock.minutes % 1440) / 60;
      for (const e of state.entities) if (!before.has(e.id) && e.schedule) placeBySchedule(e, hour, env);
    }
  }

  // A change of the land: fell a thing of the map, or dig a block. A felled thing opens its cells.
  function editLand(cmd) {
    const o = cmd.type === 'fell' ? terrain.objects?.find((x) => x.id === cmd.id) : null;
    const r = terrain.edit?.(cmd) ?? null;
    if (r && o) for (const [dx, dy] of footprint(o)) tileMap.setSolid(Math.floor(o.x) + dx, Math.floor(o.y) + dy, false);
    return r;
  }

  // Put the world into the save: the hero (and a thing that travels with the hero) in the world, and
  // for each chunk that the player changed, its changed cells and its kept entities. When the hero
  // went to another map, the save has the new place.
  function syncSave() {
    if (!state || profile.world.map !== state.map) return;
    const kept = saveWorld(state).entities;
    const hero = kept.find((e) => e.id === 'hero');
    const travels = kept.filter((e) => e.item?.travels && e.item.held === 'hero');
    profile.world.entities = [...(hero ? [hero] : []), ...travels];
    const chunks = terrain.edits?.() ?? {};
    for (const e of kept) {
      if (e.id === 'hero' || travels.includes(e) || !e.position) continue;
      const k = e.chunk ?? chunkOf(Math.floor(e.position.x / 2), Math.floor(e.position.z / 2));
      ((chunks[k] ??= {}).entities ??= []).push(e);
    }
    visit.chunks = chunks;
    delete visit.edits;
    // A practice does not move the hero of the save, until the child stays: the save keeps the
    // place before the visit (or no place).
    if (practice && !practice.stayed) keepBack();
  }
  function keepBack() {
    const b = practice.back;
    // A thing of the task in the hands stays at the task (a thing that travels goes with the hero).
    const h = profile.world.entities.find((e) => e.id === 'hero');
    if (h?.hands?.holds && !profile.world.entities.some((e) => e.id === h.hands.holds)) {
      h.hands = { holds: null };
      delete h.carry;
    }
    if (b) setHeroPlace(profile.world, b.map, b.x, b.y);
    else setHeroPlace(profile.world, profile.world.map, null, null);
  }

  // The end of the visit of this map (the scene closes, or the hero goes to another map).
  function leave() {
    if (!state) return;
    syncSave();
    const c = practice && !practice.stayed ? (practice.back ?? heroCell()) : heroCell();
    visit.at = { x: Math.round(c.x * 100) / 100, y: Math.round(c.y * 100) / 100 };
    visit.last = Math.round(state.clock.minutes);
  }

  // The legend in front of the child (#137: "And Gióng went away and I never saw him on his iron
  // horse."). The iron horse comes out of the forge at full size and stands by it; while the child is
  // away the smith leads it to the yard of the house of Gióng. At the end of the rice Gióng grows in
  // front of the child (the boy stands up, grows in a few steps, takes the armor and the staff, and
  // gets on the horse in the yard), and then he speaks from the horse. After "Có!" he rides behind
  // the child on the map of the village. A person with a mount (data/npcs.json) is on it whenever
  // the person is out of the house, and not in a raid (the raid has its own companion).
  const LEGEND = { away: 26, sky: 24, skyTime: 4, looks: ['giong-boy-5', 'giong-grow-1', 'giong-grow-2', 'giong-hero'], step: 1.1, walk: 1.8, ride: 0.8, behind: 5, ahead: 7, pace: 8 };
  let growing = null;
  const personOf = (ref) => query(state, 'person').find((e) => e.person.ref === ref) ?? null;
  const pointAt = (p, facing = 0) => ({ x: p.x, y: env.groundY(p.x / 2, p.z / 2), z: p.z, facing });
  // The horse before Gióng grows: by the forge, then in the yard.
  function stepSteed() {
    const want = profile.flags['horse.forged'] && !profile.flags['giong.grown'];
    let steed = getEntity(state, 'steed:giong');
    if (!want && !growing) {
      if (steed) removeEntity(state, 'steed:giong');
      return;
    }
    const forge = env.places['forge-steed'];
    const yard = env.places['giong-yard'];
    if (!forge || !yard || !want) return;
    const h = hero()?.position;
    if (!profile.flags['horse.yard'] && h && Math.hypot(h.x - forge.x, h.z - forge.z) > LEGEND.away && Math.hypot(h.x - yard.x, h.z - yard.z) > LEGEND.away) {
      profile.flags['horse.yard'] = true;
      if (steed) Object.assign(steed.position, pointAt(yard, Math.PI / 2));
    }
    if (!steed) steed = addEntity(state, { id: 'steed:giong', position: pointAt(profile.flags['horse.yard'] ? yard : forge, Math.PI / 2), look: 'iron-steed' });
  }
  // The horse comes out of the forge, with a sound of iron, and the view shows it with the smith.
  function steedOut() {
    stepSteed();
    const steed = getEntity(state, 'steed:giong');
    const smith = personOf('smith');
    if (!steed) return;
    emit({ type: 'sound', sound: 'clatter' });
    const s = steed.position;
    emit({ type: 'workView', key: 'steed', points: [...STEED_ENDS.map(([d, up]) => ({ ...s, x: s.x + Math.sin(s.facing) * d, y: (s.y ?? 0) + up, z: s.z + Math.cos(s.facing) * d })), ...(smith ? [{ ...smith.position }] : []), ...(hero() ? [{ ...hero().position }] : [])], sight: [{ ...steed.position }] });
  }
  // Gióng grows in front of the child at the end of the rice; then the talk of the legend.
  function startGrow(then) {
    const boy = personOf('giong-boy');
    const yard = env.places['giong-yard'];
    if (!boy || !yard) {
      then();
      return;
    }
    // The horse waits in the yard (the smith led it there).
    profile.flags['horse.yard'] = true;
    const steed = getEntity(state, 'steed:giong') ?? addEntity(state, { id: 'steed:giong', position: pointAt(yard, Math.PI / 2), look: 'iron-steed' });
    Object.assign(steed.position, pointAt(yard, Math.PI / 2));
    const from = { ...boy.position };
    growing = { t: 0, from, to: { ...steed.position }, then, k: 0 };
    // The boy of the story goes (the flag giong.grown is set), and the grown Gióng waits out of
    // sight until the scene ends: one Gióng at a time.
    refreshPeople();
    addEntity(state, { id: 'grow:giong', position: { ...from }, look: LEGEND.looks[0] });
    emit({ type: 'workView', key: 'grow', points: [{ ...from }, { ...steed.position }, ...(hero() ? [{ ...hero().position }] : [])], sight: [{ ...from }] });
  }
  function stepGrow() {
    if (!growing) return;
    const g = growing;
    g.t += STEP;
    const e = getEntity(state, 'grow:giong');
    if (!e) return;
    const n = LEGEND.looks.length - 1;
    const k = Math.min(n, Math.floor(g.t / LEGEND.step));
    if (k !== g.k) {
      g.k = k;
      e.look = LEGEND.looks[k];
      emit({ type: 'success', id: e.id, x: e.position.x, z: e.position.z, sound: k === n ? 'clatter' : 'whoosh' });
    }
    // Then he walks to the horse in the yard, and gets on it.
    const walked = g.t - n * LEGEND.step;
    if (walked > 0) {
      const a = Math.min(1, walked / LEGEND.walk);
      const x = g.from.x + (g.to.x - g.from.x) * a;
      const z = g.from.z + (g.to.z - g.from.z) * a;
      Object.assign(e.position, pointAt({ x, z }, Math.atan2(g.to.x - g.from.x, g.to.z - g.from.z)));
      if (a >= 1) {
        e.riding = data.raids?.raids?.boss?.steed ?? 1.8;
        e.position.facing = g.to.facing ?? Math.PI / 2;
      }
    }
    if (walked < LEGEND.walk + LEGEND.ride) return;
    // The scene ends: the grown Gióng on his horse in the yard is the person of the story now.
    removeEntity(state, 'grow:giong');
    removeEntity(state, 'steed:giong');
    growing = null;
    profile.flags['giong.place'] = 'yard';
    refreshPeople();
    stepMounts();
    g.then();
  }
  // The place of the grown Gióng: in the yard after he grows, and behind the hero after "Có!".
  function placeGiong() {
    const g = personOf('giong-hero');
    const yard = env.places['giong-yard'];
    if (!g || !g.schedule) return;
    // While he grows, the grown Gióng of the story is not on the map yet (one Gióng at a time).
    if (growing) {
      g.hidden = true;
      return;
    }
    if (profile.flags['giong.place'] === 'yard' && yard) {
      Object.assign(g.position, pointAt(yard, Math.PI / 2));
      g.schedule.spot = { x: yard.x, z: yard.z };
      g.schedule.stay = true;
      delete g.route;
    }
    if (profile.flags['giong.place']) delete g.hidden;
  }
  // After "Có!" (the flag giong.follow), Gióng rides with the hero on the map of the village: he
  // keeps the pace of the hero, and he jumps near the hero when he is far (after a ferry or a ride).
  // From the battle to the goodbye he stays with the child too (#241: "Gióng is gone in the moment when the sacks are
  // shared"): withChild.
  // He is the biggest figure of the game, so he keeps out of the work as Nghé does (#146: "Gióng's
  // big horse is standing on top of the duck pen"): no part of him and his horse is on a place of a
  // task or between the camera and a point of the work or the hero. When no spot near the hero is
  // free, he waits farther away. At the share he gets off his horse at his mat.
  // back: half blocks from the hero to the middle of the horse (the horse is about three blocks
  // long: nearer, it stood over the back of the hero).
  const RIDER = { radii: [5, 7, 9, 12, 15, 19], hold: 9, jump: 24, body: 3.2, back: 7 };
  const RIDER_VIEW = viewSize(390, 844);
  const STAFFS_NEAR = 30; // half blocks: the hero at the clump of the staffs
  const STAFFS_SIDE = 9; // half blocks from the row of the culms to the place of Gióng
  function staffsWait() {
    const tz = trialZone('staffs');
    const c = tz && !tz.zone.done ? tz.zone.clump : null;
    const h = hero()?.position;
    if (!c || !h || Math.hypot(h.x - c.x, h.z - c.z) > STAFFS_NEAR) return null;
    const mid = c.z - ((tz.zone.pieces?.length ?? 1) - 1) * 1.25;
    // The side of the row away from the camera, else the other side.
    const away = -Math.sign(Math.sin(viewAz)) || 1;
    for (const s of [away, -away]) {
      const q = { x: c.x + s * STAFFS_SIDE, z: mid };
      if (tileMap.walkable(Math.floor(q.x / 2), Math.floor(q.z / 2))) return q;
    }
    return null;
  }
  const RIDER_FAST = 30; // half blocks per second
  const withChild = () => Boolean(profile.flags['giong.follow'] || profile.flags['era1.boss.won']);
  // The hill of the goodbye (#241): he rides with the child to Sóc Sơn. Near the top he rides ahead to his place, takes
  // off his armor (the flag giong.sky: the person giong-sky), and his iron horse stands beside him.
  let skyT = 0;
  const skyItem = () => map.npcs.find((n) => n.id === 'giong-sky') ?? null;
  const skyNear = () => {
    const at = skyItem();
    const h = hero()?.position;
    return Boolean(at && h && profile.flags['era1.boss.won'] && !profile.flags['giong.farewell'] && Math.hypot(h.x - at.x * 2, h.z - at.y * 2) <= LEGEND.sky);
  };
  function stepSky() {
    if (legend) return;
    const sky = profile.flags['giong.farewell'] ? null : personOf('giong-sky');
    const steed = getEntity(state, 'steed:sky');
    if (!sky && steed) removeEntity(state, 'steed:sky');
    const top = env.places['soc-top'] ?? null;
    if (sky && !steed) {
      const at = farewellHorse(sky.position, top ?? { x: sky.position.x, z: sky.position.z - 10 });
      addEntity(state, { id: 'steed:sky', position: pointAt(at, Math.PI / 2), look: 'iron-steed' });
    }
    if (profile.flags['giong.sky'] || !skyNear()) {
      skyT = 0;
      return;
    }
    skyT += STEP;
    const g = personOf('giong-hero');
    const at = skyItem();
    // He is there before the child is (a child on Nghé is fast).
    const first = distHb(hero().position, { x: at.x * 2, z: at.y * 2 }) > LEGEND.sky / 2;
    if (g && first && skyT < LEGEND.skyTime && Math.hypot(g.position.x - at.x * 2, g.position.z - at.y * 2) > 3) return;
    profile.flags['giong.sky'] = true;
    emit({ type: 'sound', sound: 'clatter' });
    refreshPeople();
    stepMounts();
    stepSky(); // his horse at his side in the same moment
  }
  function stepRider() {
    const g = personOf('giong-hero');
    const h = hero();
    if (!g?.schedule || !h || !withChild() || growing) return;
    if (profile.flags['giong.place'] !== 'follow') profile.flags['giong.place'] = 'follow';
    // He goes with the hero: his chunk is the chunk of the hero, so that he never sleeps with the
    // land behind (#142: on the long road he was gone).
    const hc = heroCell();
    g.chunk = chunkOf(Math.floor(hc.x), Math.floor(hc.y));
    const f = h.position.facing ?? 0;
    const d = Math.hypot(g.position.x - h.position.x, g.position.z - h.position.z);
    // Beside a gallop he looks where the hero is ten times a second (#201: half a second is 20 blocks).
    const hs = h.motion?.speed ?? 0;
    const every = hs > RIDER_FAST ? 3 : 15;
    // On a ride he is never in the way of Nghé: she passes close beside him (#201: his horse pushed her off
    // the road, and the ride to the crossroads took three seconds more).
    if (longWay && h.riding) g.passes = true;
    else delete g.passes;
    if (state.tick % every !== 0 && d <= RIDER.jump && !riderBlocks) return;
    // He stops for a talk (#163).
    if ((g.talkStop ?? 0) > state.tick) return;
    // At the share: his place behind his mat, on foot.
    const by = getEntity(state, 'zone:share-giong')?.zone.by ?? null;
    const afoot = Boolean(by);
    if (afoot !== Boolean(g.afoot)) {
      if (afoot) g.afoot = true;
      else delete g.afoot;
      stepMounts();
    }
    // He sits behind his mat at the share, so that he is not taller than the top of the view (#177).
    const atMat = by && Math.hypot(g.position.x - by.x, g.position.z - by.z) < 4;
    if (atMat && g.act !== 'sit') g.act = 'sit';
    else if (!atMat && g.act === 'sit') delete g.act;
    // On the way to a place to find, Gióng leads (#142: "But where did big Gióng go?"): he rides in
    // front of the hero toward the next person of the way, in the view, and waits when the hero
    // stops. Else he rides behind the hero.
    // At the staffs, he waits beside the clump, on the side away from the camera (#161: on his
    // horse he stood behind the hero as a big pale shape).
    const clump = by ? null : staffsWait();
    const sky = !by && skyNear() ? skyItem() : null;
    const lead = by || clump ? null : sky ? { x: sky.x, y: sky.y } : leadPoint();
    const ahead = lead ? Math.hypot(lead.x * 2 - h.position.x, lead.y * 2 - h.position.z) : 0;
    // Ahead of the hero by the walk until the next look.
    const more = hs * every * STEP;
    const k = lead ? Math.min(LEGEND.ahead + more, Math.max(0, ahead - 2)) / (ahead || 1) : 0;
    // Behind the hero is up the screen (away from the camera): there he never hides the hero, and
    // the screen of a phone held upright is tall, not wide. When the hero walks up the screen, he
    // rides at the side of the hero, on the side where he is.
    const cx = Math.sin(viewAz);
    const cz = Math.cos(viewAz);
    const up = hs > 1 && -(Math.sin(f) * cx + Math.cos(f) * cz) > 0.5;
    const side = Math.sign((g.position.x - h.position.x) * cz - (g.position.z - h.position.z) * cx) || 1;
    const want = by ?? clump ?? (lead
      ? { x: h.position.x + (lead.x * 2 - h.position.x) * k, z: h.position.z + (lead.y * 2 - h.position.z) * k }
      : up
        ? { x: h.position.x + cz * side * RIDER.back, z: h.position.z - cx * side * RIDER.back }
        : { x: h.position.x - cx * RIDER.back, z: h.position.z - cz * RIDER.back });
    // On his horse he keeps the pace of the hero. Behind the hero he rides faster until he is near
    // (#146: "Gióng is not with me, where did he go?").
    if (g.steer) g.steer.speed = lead ? Math.max(LEGEND.pace, hs * 1.3) : Math.max(LEGEND.pace, hs * 1.3, hs + Math.max(0, d - LEGEND.behind) * 2);
    // A Gióng who hides the work, the hero, or the speaker rides out of the way fast (#158).
    if (g.steer && riderBlocks && !lead) g.steer.speed = Math.max(g.steer.speed, RIDER_CLEAR_SPEED);
    const size = afoot ? FIGURES.grown : FIGURES.rider;
    const rects = workRects(state);
    const body = afoot ? 2 : RIDER.body;
    // While he leads on the road, he rides ahead of the hero, and only the work counts: a spot to
    // the side of the road stood in the walk of the hero.
    const pts = sightPoints().filter((p) => !lead || p.heights !== HERO_HEIGHTS);
    const gy = (q) => env.groundY(q.x / 2, q.z / 2);
    const open = (q) => tileMap.walkable(Math.floor(q.x / 2), Math.floor(q.z / 2))
      && Math.hypot(q.x - h.position.x, q.z - h.position.z) >= 3
      && !rects.some((r) => q.x > r.x0 - body && q.x < r.x1 + body && q.z > r.z0 - body && q.z < r.z1 + body);
    const clear = (q) => clearOf({ ...q, y: gy(q) }, size, pts, viewAz, VIEW.elevation);
    // He stays where he is while the hero stands and his place is near and clear (no small steps
    // after each step of the hero).
    if (!lead && !by && !clump && hs < 1 && d <= RIDER.hold && open(g.position) && clear(g.position) && !riderBlocks) return;
    if (clump && Math.hypot(g.position.x - clump.x, g.position.z - clump.z) < 2 && !riderBlocks) return;
    // While he leads, the spots are ahead of the hero on the way (a spot at the side stood in the
    // walk of the hero).
    const onWay = (q) => !lead || ((q.x - h.position.x) * (lead.x * 2 - h.position.x) + (q.z - h.position.z) * (lead.y * 2 - h.position.z)) / ((Math.hypot(q.x - h.position.x, q.z - h.position.z) * ahead) || 1) > 0.8;
    const spot = ((lead || open(want)) && clear(want) ? want : null)
      ?? clearSpot(ringSpots(by ?? h.position, lead ? RIDER.radii.filter((r) => r >= LEGEND.ahead + more) : RIDER.radii).map((q) => ({ ...q, y: gy(q) })), size, pts, viewAz, VIEW.elevation, (q) => open(q) && onWay(q), want)
      ?? want;
    // Out of the view of a phone (a narrow lane, a sharp turn), or far: he comes to the spot at
    // once, as Nghé does. Not while he leads: a jump ahead stood in the walk of the hero.
    const hp = h.position;
    const mid = { x: g.position.x / 2, y: g.position.y / 2 + 1, z: g.position.z / 2 };
    const seen = inView({ x0: mid.x, x1: mid.x, y0: mid.y, y1: mid.y, z0: mid.z, z1: mid.z }, { x: hp.x / 2, y: hp.y / 2, z: hp.z / 2 }, { az: viewAz, size: RIDER_VIEW });
    g.unseen = seen ? 0 : (g.unseen ?? 0) + every * STEP;
    if (d > RIDER.jump || (g.unseen > 0 && !by && !lead)) {
      Object.assign(g.position, pointAt(spot, f));
      g.unseen = 0;
    }
    if (Math.hypot(g.position.x - spot.x, g.position.z - spot.z) > 1.5) {
      g.schedule.spot = { x: spot.x, z: spot.z };
      g.schedule.stay = true;
      g.schedule.hold = true;
    }
  }
  // The points that a big figure must not hide (#146): the places of the open tasks (the middle
  // and the corners of each place), the places of a zone with no rect, the person and the prop of a
  // small event, the points of the work in view, and the hero. Near the hero only. Half blocks.
  const SIGHT_NEAR = 30;
  function sightPoints() {
    const h = hero()?.position;
    if (!h) return [];
    const out = [];
    const add = (p, heights = THING_HEIGHTS) => {
      if (p && Math.hypot(p.x - h.x, p.z - h.z) <= SIGHT_NEAR) out.push({ x: p.x, z: p.z, y: p.y ?? env.groundY(p.x / 2, p.z / 2), heights });
    };
    for (const r of workRects(state)) {
      for (const [x, z] of [[(r.x0 + r.x1) / 2, (r.z0 + r.z1) / 2], [r.x0, r.z0], [r.x1, r.z0], [r.x0, r.z1], [r.x1, r.z1]]) add({ x, z });
    }
    for (const z of query(state, 'zone')) {
      const task = String(z.zone.task ?? '');
      if (task.startsWith('trial-') && !z.zone.rect && Number.isFinite(z.zone.x) && !getEntity(state, `zone:${task}`)?.zone.done) add({ x: z.zone.x, z: z.zone.z, y: z.zone.y });
    }
    for (const e of state.entities) if (e.dayEvent && e.position && !e.hidden) add(e.position);
    for (const p of workNow()?.points ?? []) add(p);
    add(h, HERO_HEIGHTS);
    return out;
  }
  // The figures in front of a point of the work draw pale and see-through (#147). The points of
  // the work in view, near the hero. Each few steps.
  let seeIds = new Set();
  let throughIds = new Set();
  // The signs that a person of a work puts on the ground (the ring of the next post, the gap that is too wide): nobody
  // stands in front of them, and the picture holds them (#233).
  const signsOfWork = (of = 'why:') => query(state, 'position').filter((e) => String(e.id).startsWith(of) && !e.hidden).map((e) => e.position);
  function stepSeeThrough() {
    if (state.tick % 5 !== 0) return;
    const h = hero()?.position;
    const work = workNow();
    // In a raid the posts are the work (#147: "The posts are hard to count, the village man is
    // hiding one.").
    const posts = raidOn() ? query(state, 'position').filter((e) => String(e.id).startsWith('post:')).map((e) => e.position) : [];
    // The things of the open task (the iron, the pieces, the stones, the packets), the things that
    // glow with a line, and the things of a puzzle.
    const key = work ? mentoring.activeKey() : null;
    const things = query(state, 'item', 'position').filter((e) => !e.item.held && ((key && (e.item.task === key || e.item.task === `trial-${key}`)) || (puzzles.here() && String(e.item.kind).startsWith('pz')))).map((e) => e.position);
    const lit = cue.map((id) => getEntity(state, id)?.position).filter(Boolean);
    const pts = h ? [...(work?.points ?? []), ...(work?.sight ?? []), ...posts, ...things, ...lit, ...signsOfWork()].filter((p) => Math.hypot(p.x - h.x, p.z - h.z) <= SIGHT_NEAR) : [];
    // A rider in front of the hero who stands still (a talk with a person of the way, #150: Gióng on
    // his horse hid the hero and the person) also draws pale.
    const still = h && !hero().route;
    // The hero is never an outline behind Gióng or an iron horse (#180: "Mai could not tell if she
    // rode"): they are things for this rule, and they draw pale in front of the hero, also while the
    // hero walks or rides.
    // While the hero stands still, Gióng rides out of the way instead (#158).
    const moving = !still || Boolean(hero()?.riding);
    const bigs = h ? state.entities.filter((e) => ((moving && (e.id === 'npc:giong-hero' || e.id === 'mount:giong-hero')) || e.id === 'steed:raid') && e.position && !e.hidden && Math.hypot(e.position.x - h.x, e.position.z - h.z) <= SIGHT_NEAR).map((e) => ({ id: e.id, position: e.position, size: FIGURES.rider })) : [];
    const pale = bigs.length ? [...seeThrough(bigs, [{ ...h, heights: HERO_HEIGHTS }], viewAz, VIEW.elevation, (f) => f.size.r)] : [];
    if (!pts.length && !still) {
      seeIds = new Set(pale);
      throughIds = new Set();
      return;
    }
    const figs = state.entities.filter((e) => e.position && Math.hypot(e.position.x - h.x, e.position.z - h.z) <= SIGHT_NEAR)
      .map((e) => ({ id: e.id, position: e.position, size: sizeOf(e) ?? (e.raider ? FIGURES.person : null), rides: Boolean(e.riding) && e.id !== 'hero' })).filter((f) => f.size);
    // People step aside; only things go pale (#158: "there are see-through ghost people in a pile.
    // Which one is me?"; a see-through layer weakens the cues of depth, Elmqvist and Tsigas 2008).
    // The hero, the person who talks, the person of the open task, and Gióng are never pale and do
    // not move for this; each other person, animal, or Nghé in front of the work, the hero, or the
    // speaker steps to a free spot beside it.
    seeIds = new Set(pale);
    throughIds = new Set();
    const speaking = talker && (state.tick - talker.tick) * STEP < TALK_HOLD ? getEntity(state, talker.id) : null;
    // Gióng has his own rule of spots (stepRider): he takes a new spot when he hides the work, the
    // hero, or the speaker.
    const RIDER_IDS = new Set(['npc:giong-hero', 'mount:giong-hero']);
    const people = [{ ...h, heights: HERO_HEIGHTS }, ...(speaking?.position ? [{ ...speaking.position, heights: HERO_HEIGHTS }] : [])];
    const guard = [...pts, ...(still ? people : people.slice(1))];
    if (!guard.length) return;
    const riders = figs.filter((f) => RIDER_IDS.has(f.id)).map((f) => ({ ...f, size: getEntity(state, f.id).afoot ? FIGURES.grown : FIGURES.rider }));
    // Not while the hero walks, and not while Gióng leads on the way: there he leads in the view
    // (#142), and a block of a moment sent him far out of the view.
    riderBlocks = !walking() && !leadPoint() && seeThrough(riders, guard, viewAz, VIEW.elevation, (f) => f.size.r).size > 0;
    // The speaker never steps aside from the hero (the one who does not talk steps aside). The hero
    // has the rules of the stand at the work (besideWork, anvilStand).
    // The person of the open task has her own step to the side (stepFromBehind, #87).
    const taskPerson = key ? mentoring.personOf(key) : null;
    // Nghé has her own rule (she keeps out of the work, #147) and her own acts (she shows a gap).
    // The person that the child tapped, and a person right next to the hero (a talk), stay.
    const nextTo = (f) => Math.hypot(f.position.x - h.x, f.position.z - h.z) <= ASIDE_NEXT;
    // An animal of the land near the hero walks on its own way: a jump of it in front of the hero
    // stood in the way of the next walk of the hero (#81: no person closes every way).
    const animalNear = (f) => String(f.id).startsWith('life:') && Math.hypot(f.position.x - h.x, f.position.z - h.z) <= ANIMAL_STAY;
    const inScene = (f) => (getEntity(state, f.id)?.schedule?.scene?.until ?? 0) > state.tick;
    // The person of a riddle steps aside also next to the hero (#190: the hero was an outline behind
    // the traveler at the boat: "Where am I?").
    // The iron horse that waits stands still (#202), and so does Sóng in the river.
    const others = figs.filter((f) => !RIDER_IDS.has(f.id) && f.id !== 'steed:giong' && f.id !== 'friend:song' && f.id !== 'npc:giong-boy' && f.id !== 'hero' && f.id !== taskPerson && f.id !== chosen?.id && (!nextTo(f) || f.id === 'pz:traveler') && !animalNear(f) && !inScene(f) && !getEntity(state, f.id)?.follow);
    for (const id of seeThrough(others, guard, viewAz, VIEW.elevation, (f) => f.size.r)) {
      const e = getEntity(state, id);
      // An enemy of a raid keeps its place on the road (the count is its place), and it never
      // draws pale (#186: "Is the ghost not the real one?"): the post behind it shows through it as
      // an outline, as the hero does behind a house (#166: the soldier covered post 2).
      if (String(id).startsWith('raider:')) {
        const fig = figs.find((f) => f.id === id);
        for (const post of query(state, 'position').filter((x) => String(x.id).startsWith('post:'))) {
          if (seeThrough([fig], [post.position], viewAz, VIEW.elevation, (f) => f.size.r).size) throughIds.add(post.id);
        }
        continue;
      }
      const pointsFor = id === speaking?.id ? pts : guard;
      if (pointsFor.length && seeThrough([figs.find((f) => f.id === id)], pointsFor, viewAz, VIEW.elevation, (f) => f.size.r).size) stepAside(e, pointsFor);
    }
  }
  let riderBlocks = false;
  const ASIDE_NEXT = 3.5; // half blocks: a person this near to the hero does not step aside
  const ANIMAL_STAY = 10; // half blocks: an animal this near to the hero does not jump aside
  const RIDER_CLEAR_SPEED = 12; // half blocks per second: Gióng rides out of the way
  const TALK_HOLD = 4; // seconds: the speaker of a line is the person who talks now
  // Spots with the height of the ground there: on a hill a figure hides more or less than on the flat (#209).
  const onGround = (spots) => spots.map((q) => ({ ...q, y: env.groundY(q.x / 2, q.z / 2) }));
  // A figure steps to a free spot beside, out of the line from the camera to the points (#158).
  function stepAside(e, points, radii = [2.5, 4, 5.5], open = () => true, size = e ? sizeOf(e) : null) {
    // The people of a gathering have good places (goodSpot), and the person who talks to them stays (#203, #209).
    if (e.gathered || e.id === gatherAt) return;
    if (!e?.position || e.hidden || e.route) return;
    if (!size) return;
    // A free spot: open ground, no point in the body of the figure, and for an animal of the land not on the
    // road of a raid.
    const raid = e.steer && !e.follow ? raidEnt()?.raid : null;
    // Two people at one place push each other without end, and one of them comes back before the work (#236).
    const bodies = e.person ? query(state, 'person', 'position').filter((o) => o !== e && !o.hidden && o.solid).map((o) => o.schedule?.aside ?? o.position) : [];
    const free = (q) => tileMap.walkable(Math.floor(q.x / 2), Math.floor(q.z / 2)) && bodies.every((p) => distHb(p, q) >= PERSON_BODY) && !(raid && !raid.result && offRoad(raid.keep, q).d < KEEP_SIDE) && points.every((p) => distHb(p, q) > size.r * 2 + 0.5) && open(q);
    const spot = clearSpot(onGround(ringSpots(e.position, radii)), size, points, viewAz, VIEW.elevation, free, e.position);
    if (!spot) return;
    if (e.schedule) {
      e.schedule.aside = { x: spot.x, z: spot.z };
      // The place of the talk, which a person keeps for a while, is this one now (#236: the mother of Gióng went back to
      // it and stepped aside again, for eight seconds).
      if (e.schedule.scene) Object.assign(e.schedule.scene, { x: spot.x, z: spot.z });
    }
    Object.assign(e.position, { x: spot.x, z: spot.z });
    return true;
  }
  // The world stands still while a talk box is open, so Nghé steps out of the way of a named thing when its
  // line opens (#209: she stood on the bar of the smith while the line named it).
  function clearNamed(things) {
    // The child too (#241: "Thép là sắt nung lâu trong lửa than", and the child stood in front of the blade).
    const h = hero();
    const small = things.filter((e) => !e.zone && e.item && e.id !== holding()).map((e) => e.position).filter((p) => distHb(p, h.position) <= SIGHT_NEAR);
    if (small.length && !h.riding && !h.aboard && small.every((p) => seeThrough([{ id: h.id, position: h.position, size: FIGURES.person }], [p], viewAz, VIEW.elevation, () => -1).size)) stepAside(h, small, [1.5, 2.5, 4], () => true, FIGURES.person);
    const nghe = getEntity(state, 'friend:nghe');
    if (!nghe?.position || nghe.hidden || nghe.follow?.goal || nghe.aboard || hero().riding || things.includes(nghe)) return;
    const size = sizeOf(nghe);
    const points = things.map((e) => e.position).filter((p) => distHb(p, nghe.position) <= SIGHT_NEAR);
    const fig = { id: nghe.id, position: nghe.position, size };
    if (!size || !points.length || !seeThrough([fig], points, viewAz, VIEW.elevation, () => -1).size) return;
    stepAside(nghe, [...points, { ...hero().position, heights: HERO_HEIGHTS }], [2.5, 4, 5.5, 7.5, 9]);
  }
  // The person of the open work and Nghé never stand between the camera and the things of the work (#209:
  // the child turned the view, and then the iron was behind the smith: nobody could see when it was red).
  // While the hero stands still, a figure that hides a thing steps to the nearest free spot that hides none.
  const CLEAR_AFTER = 0.5; // seconds that a figure hides a thing before it steps
  const CLEAR_RINGS = [2.5, 3.5, 4.5, 5.5, 7];
  const CLEAR_FAR = [8.5, 10]; // half blocks: the last rings, but not for bà lang (the give needs her near)
  const CLEAR_KEEP = 16; // half blocks: Nghé waits at her clear place while the hero is this near
  const CLEAR_WALK = 1.5; // seconds: the longest walk of Nghé to her clear place
  const CLEAR_REACH = 8; // half blocks: bà lang stays this near to the hero and to her basket
  const CLEAR_GIVE = 14.5; // half blocks: bà lang never steps farther from the place of her basket (GIVE_AT_BEDS in work.js)
  // May the person of a work step to a point? The give of the basket needs bà lang near it (#209: she stepped
  // aside four times, and then no press gave her the basket).
  const inGive = (id, q) => id !== 'npc:healer' || !zoneOf('basket')?.position || distHb(q, zoneOf('basket').position) <= CLEAR_GIVE;
  const CLEAR_WIDE = 0.3; // blocks: a thing has a width too, so a figure counts this much wider
  const wide = (size) => ({ ...size, r: size.r + CLEAR_WIDE });
  let hidSince = {};
  // The works with no mentor, and their people (#209: after a turn of the view the smith stood in front of the
  // last lumps of the iron horse, and each tap on a lump chose him; the mother and Gióng stood in front of the pot).
  const TASK_PEOPLE = { 'trial-horse': ['npc:smith'], 'trial-rice': ['npc:mother', 'npc:giong-boy'] };
  const taskWork = () => Object.keys(TASK_PEOPLE).find((k) => {
    const tz = trialZone(k.slice(6));
    return tz && !tz.zone.done && hero() && inTaskArea(k, hero().position);
  }) ?? null;
  function stepClearWork() {
    if (state.tick % 5 !== 0) return;
    const mentor = mentoring.activeKey();
    const key = String(zoneTask(mentor) ?? taskWork() ?? '');
    const h = hero();
    const nghe = getEntity(state, 'friend:nghe');
    const waits = nghe?.follow?.goal?.clear ? nghe.follow.goal : null;
    if (waits && (!h || !key.startsWith('trial-') || h.riding || distHb(waits, h.position) > CLEAR_KEEP)) delete nghe.follow.goal;
    if (!h || !key.startsWith('trial-') || walking() || h.riding || screen || busy) {
      hidSince = {};
      return;
    }
    const low = [0.3];
    const rects = query(state, 'zone').filter((e) => e.zone.task === key && e.zone.rect).map((e) => e.zone.rect);
    const points = [
      ...query(state, 'item', 'position').filter((e) => e.item.task === key && !e.item.held && !e.hidden).map((e) => e.position),
      ...signsOfWork(),
      ...rects.flatMap((r) => gridOf(r).map((q) => ({ ...q, y: h.position.y }))),
    ].filter((p) => distHb(p, h.position) <= SIGHT_NEAR).map((p) => ({ x: p.x, z: p.z, y: p.y, heights: low }));
    if (!points.length) return;
    const guard = [...points, { ...h.position, heights: HERO_HEIGHTS }];
    const open = (q, r) => rects.every((k) => q.x < k.x0 - r || q.x > k.x1 + r || q.z < k.z0 - r || q.z > k.z1 + r);
    // In the first view, the place of bà lang is chosen by hand in the data: there only a true cover counts.
    const turned = Math.cos(viewAz - Math.PI / 4) < 0.9;
    const hidesWork = (e, at) => seeThrough([{ id: e.id, position: at, size: turned || e.person?.ref !== 'healer' ? wide(sizeOf(e)) : sizeOf(e) }], points, viewAz, VIEW.elevation, () => -1).size > 0;
    const late = (e, at) => {
      if (!hidesWork(e, at)) delete hidSince[e.id];
      else hidSince[e.id] ??= state.tick;
      if (hidSince[e.id] === undefined || (state.tick - hidSince[e.id]) * STEP < CLEAR_AFTER) return false;
      delete hidSince[e.id];
      return true;
    };
    for (const id of TASK_PEOPLE[key] ?? [mentoring.personOf(mentor)]) {
      const who = getEntity(state, id);
      if (!who?.position || !who.schedule?.hold || who.hidden || who.route || !sizeOf(who) || !late(who, who.position)) continue;
      // Bà lang gets the basket from the hands of the child: she stays near it when a clear place is there.
      const basket = key === 'trial-healer' ? getEntity(state, 'basket:healer')?.position : null;
      const near = (q) => !basket || (distHb(q, basket) <= CLEAR_REACH && distHb(q, h.position) <= CLEAR_REACH);
      // Beside the hero, the person steps away from the hero, never past the hero.
      const out = { x: who.position.x - h.position.x, z: who.position.z - h.position.z };
      const beside = Math.hypot(out.x, out.z) < 2.5;
      // A person whom the child tapped stays in reach of the talk.
      const talk = (q) => chosen?.id !== who.id || distHb(q, h.position) <= REACH + 2;
      const apart = (q) => open(q, 1.5) && distHb(q, h.position) >= 2 && talk(q) && inGive(who.id, q) && !(beside && (q.x - who.position.x) * out.x + (q.z - who.position.z) * out.z < 0);
      const moved = stepAside(who, guard, CLEAR_RINGS, (q) => apart(q) && near(q), wide(sizeOf(who)));
      if (!moved) stepAside(who, guard, basket ? CLEAR_RINGS : CLEAR_FAR, apart, wide(sizeOf(who)));
    }
    // A thing on her way holds her (the goal has no path around it): then she jumps, as she does behind a far hero.
    if (waits && distHb(waits, nghe.position) > 1 && (state.tick - waits.since) * STEP > CLEAR_WALK) Object.assign(nghe.position, { x: waits.x, z: waits.z });
    // Nghé walks to her place and waits there; the follow would bring her back to the hero, in front of the work.
    if (!nghe?.position || nghe.hidden || nghe.aboard || (nghe.follow.goal && !waits) || nghe.follow.stay || !late(nghe, waits && distHb(waits, nghe.position) > 1 ? onGround([waits])[0] : nghe.position)) return;
    const size = wide(sizeOf(nghe));
    const people = query(state, 'person', 'position').filter((e) => !e.hidden);
    const free = (q) => tileMap.walkable(Math.floor(q.x / 2), Math.floor(q.z / 2)) && open(q, 2) && distHb(q, h.position) > 3 && people.every((e) => distHb(e.position, q) > 3) && points.every((p) => distHb(p, q) > 2.5);
    const spot = clearSpot(onGround([...ringSpots(nghe.position, CLEAR_RINGS), ...ringSpots(h.position, [5, 7, 9, 11, 13, 15])]), size, guard, viewAz, VIEW.elevation, free, nghe.position);
    if (spot) nghe.follow.goal = { x: spot.x, z: spot.z, face: Math.atan2(h.position.x - spot.x, h.position.z - spot.z), clear: true, since: state.tick };
  }
  // A person with a mount rides it whenever the person is out of the house (and the mount stands
  // under the person); in a raid the raid has its own companion, so the person waits out of sight.
  function stepMounts() {
    for (const m of query(state, 'position')) {
      if (String(m.id).startsWith('mount:') && !personOf(m.id.slice(6))) removeEntity(state, m.id);
    }
    for (const e of query(state, 'person')) {
      const def = data.npcs.npcs[e.person.ref];
      if (!def?.mount) continue;
      const id = `mount:${e.person.ref}`;
      let m = getEntity(state, id);
      if (growing) e.hidden = true;
      const out = !e.hidden && !raidOn() && !e.raidAway && !e.afoot;
      if (raidOn() && !e.hidden) {
        e.hidden = true;
        e.raidAway = true;
      } else if (!raidOn() && e.raidAway) {
        delete e.hidden;
        delete e.raidAway;
      }
      if (!out) {
        if (m) m.hidden = true;
        if (e.afoot) delete e.riding;
        continue;
      }
      if (!m) m = addEntity(state, { id, position: { ...e.position }, look: def.mount.look });
      delete m.hidden;
      Object.assign(m.position, e.position);
      e.riding = def.mount.seat;
    }
  }

  // The great moments of the legend (#195, src/core/legend.js): the whip that breaks, the bamboo, and
  // the farewell. While a scene goes on, its figures play in the world, the raid stands still, no
  // screen and no card opens, and the button is empty; the view shows the line and frames the
  // figures. A tap ends the scene. end: what comes after it.
  let legend = null; // { scene, t, line, said, end }
  function startScene(scene, end) {
    if (legend) return;
    worldCommand(state, { type: 'stop', id: 'hero' });
    chosen = null;
    const r = raidEnt()?.raid;
    if (r) r.scene = true;
    legend = { scene, t: 0, line: null, said: 0, marked: 0, from: 0, end };
    emit({ type: 'legend', id: scene.id, on: true });
    showScene();
  }
  // The figures of the scene at its time now.
  function showScene() {
    const { scene, t } = legend;
    const now = scene.at(t);
    for (const [id, fields] of Object.entries(now.cast)) {
      const e = getEntity(state, id) ?? (fields.look ? addEntity(state, { id }) : null);
      // Each figure has its own motion: two figures with the same object moved each other for the whole next day.
      if (e) Object.assign(e, fields, fields.motion ? { motion: { ...fields.motion } } : {});
    }
    for (const id of now.gone) if (getEntity(state, id)) removeEntity(state, id);
    legend.view = now.view;
    legend.light = now.light ?? null;
    legend.stars = now.stars ?? null;
    // The hours of the scene (#213: the evening, the night with its stars, and the morning).
    if (Number.isFinite(now.minutes)) setClock(now.minutes);
  }
  function stepScene() {
    if (!legend) return;
    legend.t = Math.min(legend.scene.time, legend.t + STEP);
    if (legend.jump && legend.t >= legend.jump.at) {
      if (legend.jump.to) legend.t = legend.from = Math.max(legend.t, legend.jump.to);
      legend.jump = null;
    }
    const { scene, t } = legend;
    while (legend.said < scene.lines.length && scene.lines[legend.said].t <= t) {
      const { key, speaker = null } = scene.lines[legend.said];
      legend.line = key;
      legend.said += 1;
      emit({ type: 'legendLine', id: scene.id, textKey: key, speaker });
    }
    while (legend.marked < scene.marks.length && scene.marks[legend.marked].t <= t) {
      const { t: at, ...mark } = scene.marks[legend.marked];
      legend.marked += 1;
      if (mark.type === 'heroBand') wearBand();
      else emit({ ...mark, scene: scene.id });
      if (mark.type === 'heroBand') emit({ type: 'sound', sound: mark.sound });
    }
    showScene();
    if (t >= scene.time) endScene();
  }
  function endScene() {
    const { scene, end } = legend;
    legend.t = scene.time;
    showScene();
    legend = null;
    const r = raidEnt()?.raid;
    if (r) delete r.scene;
    emit({ type: 'legend', id: scene.id, on: false });
    end?.();
    runPending();
  }
  // A tap in a scene: the next moment of the scene (steps), or its end. The taps come one by one, so
  // that a child who presses again and again still sees each moment of the end of the story (#198).
  function skipScene() {
    if (legend.t - legend.from < SKIP_AFTER) return;
    const next = legend.scene.steps?.find((s) => s > legend.t);
    // A part that plays to its end (the meal of the day): the press ends the line, and the next moment comes after it.
    const whole = legend.scene.whole?.find((w) => legend.t >= w.from && legend.t < w.to);
    if (whole) {
      legend.line = null;
      legend.jump = { at: whole.to, to: next };
      emit({ type: 'legendQuiet', id: legend.scene.id, pressed: true });
      return;
    }
    if (next === undefined) endScene();
    else {
      legend.t = next;
      legend.from = next;
    }
  }
  // The things of a scene go away (the end of the raid, or the end of the farewell).
  function clearScene() {
    for (const id of SCENE_IDS) if (getEntity(state, id)) removeEntity(state, id);
  }
  const steedSeat = () => data.raids?.raids?.boss?.steed ?? 1.8;
  const groundHb = (x, z) => env.groundY(x / 2, z / 2);
  // The scene of a phase of the raid of the general (data/raids.json, scene), with Gióng, the general,
  // and the clump where they are now.
  function raidScene(id, end) {
    const r = raidEnt()?.raid;
    const giong = getEntity(state, 'companion:raid');
    const foe = r?.enemies.find((e) => e.kind === 'general');
    const foeEnt = foe && getEntity(state, foe.id);
    if (!r || !giong || !foeEnt || !getEntity(state, 'steed:raid')) return end();
    const ctx = { giong: { ...giong.position }, foe: { ...foeEnt.position }, foeId: foe.id, dir: r.dir, ground: groundHb, seat: steedSeat(), ids: { giong: 'companion:raid', steed: 'steed:raid' } };
    if (id === 'whip') return startScene(whipScene(ctx), end);
    const clump = getEntity(state, 'bamboo:raid');
    if (!clump) return end();
    return startScene(bambooScene({ ...ctx, clump: { ...clump.position }, spare: Boolean(giong.carry) }), end);
  }
  // The child takes the bamboo: the scene, and then the raid is won (the enemies ran off the road).
  function pullBamboo() {
    raidScene('bamboo', () => {
      // They ran away: the line of the win comes with an empty road.
      const r = raidEnt()?.raid;
      if (r) {
        for (const e of r.enemies) if (getEntity(state, e.id)) removeEntity(state, e.id);
        r.enemies = [];
      }
      clearScene();
      const g = getEntity(state, 'companion:raid');
      if (g) g.arm = { right: -0.9, both: false, tool: 0.1 };
      order({ act: 'bamboo' });
    });
  }
  // The end of the story (#198, titleScene in src/core/legend.js): after the last test, all come to the
  // messenger, and he ties his yellow band around the head of the hero, who keeps it. Then one card
  // ends the story, and the child wakes at home. It comes at the first calm moment after the test, also
  // when the child closed the game before it: before any press, and before the talk of the teacher (a press
  // in the half second before it opened that talk, and the talk ended the story with no band).
  const TITLE_PEOPLE = ['grandma', 'teacher', 'healer', 'smith', 'fisher', 'woodcutter', 'elder'];
  const TITLE_CLEAR = 14; // half blocks around the hero of the scene
  function wearBand() {
    if (profile.hero.band) return;
    profile.hero.band = true;
    emit({ type: 'heroBand', id: 'hero' });
  }
  // A free and level place near a point (half blocks) for a group: shape(mid) gives its points, and no
  // house or tree stands in front of them for the camera (the group stood in a house that faded away).
  // The nearest one, or the point itself.
  const OPEN_FAR = 32; // half blocks: how far a group goes for an open place
  const OPEN_WIDE = 7; // half blocks: the group, from its middle to its side
  const OPEN_FRONT = 24; // half blocks: a house nearer than this in front of a person covers the person
  function openPlace(near, shape) {
    const right = { x: Math.cos(viewAz), z: -Math.sin(viewAz) };
    const down = { x: Math.sin(viewAz), z: Math.cos(viewAz) };
    const cells = (OPEN_FAR * 1.5 + OPEN_FRONT) / 2;
    const tall = map.objectsNear(near.x / 2 - cells, near.z / 2 - cells, near.x / 2 + cells, near.z / 2 + cells)
      .filter((o) => Math.max(o.w ?? 1, o.h ?? 1) > 2 || /tree|banana|bamboo/.test(String(o.kind ?? o.id ?? '')))
      .map((o) => ({ x: o.x * 2 + (o.w ?? 1), z: o.y * 2 + (o.h ?? 1), r: (o.w ?? 1) + (o.h ?? 1) }));
    const covered = (mid) => tall.some((o) => {
      const r = Math.abs((o.x - mid.x) * right.x + (o.z - mid.z) * right.z);
      const d = (o.x - mid.x) * down.x + (o.z - mid.z) * down.z;
      return r < OPEN_WIDE + o.r * 0.7 && d > 0 && d < OPEN_FRONT + o.r * 0.7;
    });
    const cell = (p) => [Math.floor(p.x / 2), Math.floor(p.z / 2)];
    const rects = workRects(state);
    const works = (p) => rects.some((r) => p.x > r.x0 && p.x < r.x1 && p.z > r.z0 && p.z < r.z1);
    let best = null;
    for (let dx = -OPEN_FAR; dx <= OPEN_FAR; dx += 2) {
      for (let dz = -OPEN_FAR; dz <= OPEN_FAR; dz += 2) {
        const mid = { x: near.x + dx, z: near.z + dz };
        const d = Math.hypot(dx, dz);
        if (best && d >= best.d) continue;
        if (covered(mid)) continue;
        const h = tileMap.heightAt(...cell(mid));
        if (shape(mid).every((p) => tileMap.walkable(...cell(p)) && tileMap.heightAt(...cell(p)) === h && !works(p))) best = { mid, d };
      }
    }
    return best?.mid ?? { x: near.x, z: near.z };
  }
  function stepTitle() {
    const flag = stories.title();
    if (!flag || practice || screen || busy || legend || pending.length || raidOn()) return;
    const messenger = getEntity(state, 'npc:messenger');
    const near = messenger && !messenger.hidden ? messenger.position : hero().position;
    const spots = (mid) => {
      const p = titlePlaces(mid, viewAz);
      return [p.hero, p.messenger, p.nghe, ...p.people];
    };
    const places = titlePlaces(openPlace(near, spots), viewAz);
    // A person who is far away in the village has no figure in the world: one comes for the scene.
    const idOf = (ref) => (getEntity(state, `npc:${ref}`) ? `npc:${ref}` : `title:${ref}`);
    for (const ref of ['messenger', ...TITLE_PEOPLE]) if (idOf(ref) === `title:${ref}`) addEntity(state, { id: `title:${ref}`, look: ref, position: { ...near, facing: 0 } });
    const ids = { messenger: idOf('messenger'), nghe: getEntity(state, 'friend:nghe')?.id ?? null, people: TITLE_PEOPLE.map(idOf) };
    // Nobody else stands in the group (a farmer on her way stood in front of Nghé).
    const mine = new Set(['hero', ids.messenger, ids.nghe, ...ids.people]);
    const others = state.entities.filter((e) => e.look && e.position && !e.hidden && !mine.has(e.id) && (e.person || e.schedule || e.animal || e.steer) && distHb(e.position, places.hero) < TITLE_CLEAR);
    for (const e of others) e.hidden = true;
    delete hero().riding;
    // Nobody walks through a house on the straight way to the place: such a person comes from nearer.
    const wayTo = (a, b) => {
      const n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z));
      for (let i = n; i > 0; i--) {
        const p = { x: b.x + ((a.x - b.x) * i) / n, z: b.z + ((a.z - b.z) * i) / n };
        let free = true;
        for (let k = i; k > 0 && free; k--) free = tileMap.walkable(Math.floor((b.x + ((a.x - b.x) * k) / n) / 2), Math.floor((b.z + ((a.z - b.z) * k) / n) / 2));
        if (free) return { ...a, ...p };
      }
      return { ...a, x: b.x, z: b.z };
    };
    places.from = places.from.map((a, i) => wayTo(a, places.people[i]));
    if (places.ngheFrom) places.ngheFrom = wayTo(places.ngheFrom, places.nghe);
    startScene(titleScene({ places, hero: wayTo({ ...hero().position }, places.hero), messenger: wayTo({ ...near }, places.messenger), ids, ground: groundHb }), () => {
      clearScene();
      for (const e of others) delete e.hidden;
      for (const id of ['hero', ids.messenger, ids.nghe, ...ids.people]) {
        const e = id && getEntity(state, id);
        if (!e) continue;
        for (const k of ['cheer', 'arm', 'carry', 'act', 'hop', 'riding', 'lie']) delete e[k];
      }
      wearBand();
      profile.flags[flag] = true;
      save('title');
      openScreen({ screen: 'chapter' }, { cmd: { open: 'chapter' } });
      queue(goHome);
    });
  }

  // The show of the smith (#200, forgeScene in src/core/legend.js) at his anvil, his hearth, and his
  // trough. The hero looks on from a free place in front, and nobody else stands in the way.
  const SHOW_CLEAR = 9; // half blocks around the anvil, the hearth, and the trough
  function startForgeShow(end) {
    const smith = getEntity(state, 'npc:smith');
    const [anvil, hearth, trough] = [['anvil:horse'], ['hearth:horse'], ['trough:smith', 'trough:horse']].map((ids) => ids.map((id) => getEntity(state, id)).find(Boolean)?.position);
    if (!smith || smith.hidden || !anvil || !hearth || !trough) return end();
    const middle = { x: trough.x + 1.6, z: trough.z + 1 };
    const right = { x: Math.cos(viewAz), z: -Math.sin(viewAz) };
    const front = { x: Math.sin(viewAz), z: Math.cos(viewAz) };
    // On the right of the anvil on the screen, not in front of the things.
    const watch = [[6, 1], [7, 0], [5, 3], [7, 3], [6, -2], [8, 1]].map(([r, f]) => ({ x: anvil.x + right.x * r + front.x * f, z: anvil.z + right.z * r + front.z * f }))
      .find((p) => tileMap.walkable(Math.floor(p.x / 2), Math.floor(p.z / 2))) ?? { ...hero().position };
    const near = (e) => [anvil, hearth, middle].some((p) => distHb(e.position, p) < SHOW_CLEAR);
    const others = state.entities.filter((e) => e.look && e.position && !e.hidden && e.id !== 'hero' && e.id !== smith.id && (e.person || e.schedule || e.animal || e.steer || e.follow) && near(e));
    for (const e of others) e.hidden = true;
    delete hero().riding;
    delete hero().route;
    delete smith.route;
    delete smith.gesture;
    const from = { ...smith.position };
    startScene(forgeScene({ anvil, hearth, trough: middle, smith: from, hero: { ...hero().position }, watch, camera: viewAz, smithId: smith.id, ground: groundHb }), () => {
      clearScene();
      for (const e of others) delete e.hidden;
      for (const k of ['carry', 'arm']) delete smith[k];
      Object.assign(smith.position, from);
      end();
    });
  }

  // The choice of a calling (#198): the morning after the title, the five helpers stand in a row by
  // the teacher. A tap on one of them (or a talk) and the person says what the child learns there;
  // the big button chooses that person.
  const callingOf = (ref) => data.callings?.callings.find((c) => c.person === ref) ?? null;
  const callingOpen = () => Boolean(profile.flags['chapter1.end'] && !profile.flags['calling.chosen'] && !practice);
  const CALL_READ = 1.2; // seconds: the line comes before the choice on the button
  const CALL_NEAR = 16; // half blocks
  let call = null; // { asked, id (a calling), tick }
  function callingSay(ref) {
    const c = callingOf(ref);
    if (!c) return;
    call = { asked: true, id: c.id, tick: state.tick };
    const e = getEntity(state, `npc:${ref}`);
    if (e) e.cheer = { t: 0, hops: 1, wave: false, hop: CHEER.hop };
    emit({ type: 'open', screen: 'callout', id: `npc:${ref}`, textKey: `calling.${c.id}.say`, params: {} });
  }
  function callingMeet(ref) {
    if (call?.asked) return callingSay(ref);
    call = { asked: true, id: null, tick: state.tick };
    return say('calling.row', {}, null, 'teacher', data.callings.callings.map((c) => `npc:${c.person}`));
  }
  function callingAct() {
    if (!call?.id || !callingOpen() || (state.tick - call.tick) * STEP < CALL_READ) return null;
    const ref = data.callings.callings.find((c) => c.id === call.id).person;
    const e = getEntity(state, `npc:${ref}`);
    if (!e || e.hidden || distHb(e.position, hero().position) > CALL_NEAR) return null;
    return { act: 'calling', icon: 'heart', target: e.id, run: () => chooseCalling(ref) };
  }
  // The way to another land (#224): the view makes it there. to: { map, x, y } (cells of the plane).
  // A way is one step for the save (#237: a child closed the game in the boat home, and it opened on the hill, where nothing
  // was to do any more). The boat leaves, and the save is at the landing at once: a child who closes the game in the boat
  // wakes up there. flags: what this way means for the story, in the same save.
  function sail(way, to, flags = []) {
    for (const f of flags) profile.flags[f] = true;
    syncSave();
    setHeroPlace(profile.world, to.map, to.x, to.y);
    save('land');
    queue(() => openScreen({ screen: 'voyage' }, { cmd: { open: 'voyage', way } }));
    queue(() => emit({ type: 'goLand', to }));
  }
  // The view of the row: all five helpers and the hero, while the hero is near them.
  function callingView() {
    if (!callingOpen()) return null;
    const row = data.callings.callings.map((c) => getEntity(state, `npc:${c.person}`)).filter((e) => e && !e.hidden && distHb(e.position, hero().position) < CALL_NEAR + 6);
    return row.length < 3 ? null : { key: 'calling', person: null, points: row.flatMap((e) => [{ ...e.position }, { ...e.position, y: e.position.y + 5 }]) };
  }
  function chooseCalling(ref) {
    const c = callingOf(ref);
    call = null;
    delete hero().riding;
    profile.calling = c.id;
    profile.flags['calling.chosen'] = true;
    save('calling');
    for (const id of ['hero', ...data.callings.callings.map((x) => `npc:${x.person}`)]) {
      const e = getEntity(state, id);
      if (e) e.cheer = { t: 0, hops: 2, wave: true, hop: CHEER.hop };
    }
    emit({ type: 'sound', sound: 'win' });
    // The row stays in the view until the line ends, and then the helper takes the child to the first job
    // at once (#205: "I go to the river with the yellow hat uncle!", and no river came).
    say(`calling.${c.id}.yes`, {}, null, ref);
    rowStays = true;
    queue(() => {
      rowStays = false;
      profile.flags['chapter1.home'] = true;
      startDay({ first: true });
      updateStays();
      const job = dayJobOf(ref);
      if (job && !comeFirst(`${ref}.trial`, ref, () => openDayJob(job))) openDayJob(job);
    });
  }
  // The people of a gathering of the goal, and the row of the helpers while one of them answers.
  let rowStays = false;
  const gatherNow = () => goalOfNow(data, cond())?.step.gather ?? (rowStays ? data.quests.quests.find((q) => q.id === 'home')?.steps[0].gather : null) ?? null;

  const OTHER_PLACE = 160; // half blocks from the house: out of the village
  // The night, and the morning at the house of the hero. home: the view makes the land there, as it
  // does at the start of the game.
  function goHome() {
    dusk = null;
    const nghe = getEntity(state, 'friend:nghe');
    const from = state.clock.minutes;
    // The name of the place shows only when the child comes from another place (#213).
    const name = distHb(hero().position, { x: map.spawn.x * 2, z: map.spawn.y * 2 }) > OTHER_PLACE;
    delete hero().riding;
    state.clock.minutes = nextDawn(from, (env.day ?? DEFAULT_DAY).dawn[1]);
    placeHero(map.spawn.x, map.spawn.y);
    Object.assign(hero().position, { x: map.spawn.x * 2, z: map.spawn.y * 2 });
    if (nghe?.follow) {
      Object.assign(nghe.position, { x: map.spawn.x * 2 + 3, z: map.spawn.y * 2 + 2 });
      nghe.follow.trail = [];
    }
    emit({ type: 'sleep', from, to: state.clock.minutes });
    log('sleep', { from, to: state.clock.minutes });
    refreshPeople();
    save('home');
    emit({ type: 'wakeHome', x: map.spawn.x, y: map.spawn.y, name });
  }

  // The days after the story (#205; src/core/daywork.js, data/world/daywork.json). Each morning bà says
  // who needs the child today; the jobs are works that the game has already.
  const dayDefs = data.daywork ?? { jobs: {}, gifts: {} };
  const inDays = () => Boolean(data.daywork && profile.days && !practice && atHome() && daysOpen(profile.flags));
  const dayJobs = () => (inDays() ? openJobs(profile.days) : []);
  // The rounds of a set of Xóm Ruộng in a job of the day: two, and one more each time when the child asks for it
  // after the job (#214, answer 148). Null: a set as long as the data say.
  const dayRounds = (act) => (dayJobs().includes(act) ? dayDefs.rounds : inDays() && profile.days.done.includes(act) ? 1 : null);
  // The trial of a person that is a job of today, or null.
  const dayJobOf = (ref) => dayJobs().find((id) => dayDefs.jobs[id].kind === 'trial' && dayDefs.jobs[id].npc === ref) ?? null;
  const dayTrial = (id) => dayJobs().includes(id) && dayDefs.jobs[id].kind === 'trial';
  // A person with something to say today: the person of an open job, or bà at the end of the day.
  const dayTalk = (ref) => (ref === 'grandma' ? supperNow() : dayJobs().some((id) => dayDefs.jobs[id].npc === ref && !jobOpen(id)));
  // The work of the job is open now: its person has nothing new to say.
  const jobOpen = (id) => (dayDefs.jobs[id].kind === 'hamlet' ? (id === 'planting' ? planting.state : hamlet.stateOf(id)).active : Boolean(trialZone(id) && !trialZone(id).zone.done));
  // All the jobs of the day are done: bà cooks, and the child goes home to her.
  const supperNow = () => inDays() && !dayJobs().length;
  const nearHome = () => {
    const h = heroCell();
    return Boolean(map.spawn) && Math.hypot(map.spawn.x - h.x, map.spawn.y - h.y) <= dayDefs.near;
  };
  // The end of a set of Xóm Ruộng in a day after the story: the job is done, and the person thanks the child and
  // says that the child can ask for more.
  function setOfDay(act, why) {
    const own = inDays() && dayRounds(act) !== null;
    dayDone(act);
    if (!own || !['done', 'field'].includes(why)) return false;
    // The third round is the last one of the day (#217, answer 154).
    const more = profile.days.more ?? [];
    if (more.includes(act)) {
      profile.days = { ...profile.days, enough: [...(profile.days.enough ?? []), act] };
      enoughToday(act);
      save('day');
    } else say(`day.${act}.third`, {}, null, dayDefs.jobs[act].npc);
    return true;
  }
  // The child asks for more after the third round: the person says that it is enough for today. The first time
  // that the child asks, the third round starts.
  function enoughToday(act) {
    if (!inDays() || !profile.days.done.includes(act)) return false;
    if ((profile.days.enough ?? []).includes(act)) {
      say('day.enough', {}, null, dayDefs.jobs[act].npc);
      return true;
    }
    if (!(profile.days.more ?? []).includes(act)) profile.days = { ...profile.days, more: [...(profile.days.more ?? []), act] };
    return false;
  }
  // What the learner knows of the skill of a job; null with no evidence.
  function dayEntry(id) {
    const def = trialDef(id);
    const e = entryOf(def && dayDefs.jobs[id].kind === 'trial' ? taskOf(def, trialLevelOf(def)).skill : dayDefs.jobs[id].skill);
    return e?.n ? e : null;
  }
  const dayMastery = (id) => dayEntry(id)?.p ?? null;
  const dayDue = (id) => isDue(dayEntry(id), now()); // the time to do it again has come (#226)
  // A job that the child did already today, before the plan (the ducks, the ferry), does not come.
  const dayGone = (id) => {
    const j = dayDefs.jobs[id];
    if (j.kind === 'event') return visit.things[`event.${id}`] === today() || !eventSpot(id, today());
    return j.kind === 'puzzle' && profile.puzzles?.[id]?.solved === today();
  };
  function startDay({ first = false, back = false } = {}) {
    profile.days = planDay(dayDefs, { seed: state.seed, day: today(), grade: profile.grade, calling: profile.calling, days: profile.days ?? null, p: dayMastery, due: dayDue, off: Object.keys(dayDefs.jobs).filter(dayGone), back, late: longAway(lastPlay, now(), PROMISE_DAYS) });
    dayThings();
    placeEvents();
    emit({ type: 'hud' });
    const [one = null, two = null, third = null] = profile.days.jobs;
    const own = one === profile.calling ? one : null;
    log('day', { n: profile.days.n, own, village: own ? two : one, other: own ? null : two, hamlet: third });
    save('day');
    if (first) return;
    const jobs = profile.days.jobs.map((id) => dayDefs.jobs[id]);
    // A person of Xóm Ruộng has a name; the others have a word that goes inside a sentence.
    const [a, b, c] = profile.days.jobs.map((id, i) => (jobs[i].where === 'hamlet' ? nameOf(jobs[i].npc) : { key: `day.who.${id}` }));
    const grandma = getEntity(state, 'npc:grandma');
    const here = grandma && !grandma.hidden && distHb(grandma.position, hero().position) <= DAY_CALL;
    if (here) worldCommand(state, { type: 'face', id: 'hero', x: grandma.position.x, z: grandma.position.z });
    if (here) bandLine('grandma');
    // A story that waits is first, and bà names only it (#233).
    const goal = goalOfNow(data, cond());
    if (goal?.step.wait) {
      const who = goal.step.targets?.[0]?.npc ?? goal.step.target;
      const there = who && getEntity(state, `npc:${who}`)?.position;
      if (there && distHb(there, hero().position) <= DAY_CALL) return; // the child stands beside them
      queue(() => openScreen({ screen: 'say' }, { speaker: here ? 'grandma' : 'narrator', textKey: goal.step.wait, params: {}, faces: who ? [who] : [] }));
      return;
    }
    queue(() => openScreen({ screen: 'say' }, { speaker: here ? 'grandma' : 'narrator', textKey: `day.${here ? 'morning' : 'today'}.${jobs.length}`, params: { a, b, ...(c ? { c } : {}) }, faces: jobs.map((j) => j.npc ?? j.who) }));
  }
  // The place of a person of a job whose land sleeps (map cells), for the star.
  function jobSpot(entity) {
    const id = dayJobs().find((j) => dayDefs.jobs[j].entity === entity);
    if (!id) return null;
    const at = dayDefs.jobs[id].kind === 'event' ? eventSpot(id, profile.days.day) : dayDefs.jobs[id].at?.map((v, i) => v + [map.spawn.x, map.spawn.y][i]);
    return at ? { x: at[0], y: at[1] } : null;
  }
  const NO_MUSIC = new Set(['giong.speaks', 'giong.grown']); // the talks with no music (#222)
  const BAND_PEOPLE = ['grandma', 'elder', 'teacher', 'smith', 'fisher', 'healer', 'woodcutter'];
  const MAT_CLEAR = 9; // half blocks around the mat of the evening with no animal
  const DAY_CALL = 16; // half blocks: bà says who needs the child only when she is beside the child
  // The gifts of the helpers by the house of bà, and her pot when the jobs of the day are done.
  function dayThings() {
    const at = ([dx, dy]) => {
      const c = { x: map.spawn.x + dx, y: map.spawn.y + dy };
      return { x: c.x * 2, y: env.groundY(c.x, c.y), z: c.y * 2, facing: 0 };
    };
    const show = (id, look, spot, on) => {
      const e = getEntity(state, id);
      if (on && !e) addEntity(state, { id, keep: false, look, position: at(spot) });
      else if (on && e.look !== look) e.look = look;
      else if (!on && e) removeEntity(state, id);
    };
    if (!data.daywork || !map.spawn) return;
    for (const [id, g] of Object.entries(dayDefs.gifts)) if (g.look) show(`gift:${id}`, id === 'fisher' && profile.days?.fish ? 'lo-10' : g.look, g.at, Boolean(profile.days?.gifts?.[id]));
    show('home:pot', 'cook-pot', dayDefs.pot, supperNow());
    freshThings();
  }
  // The one new thing in the work of the chosen helper (#214, answer 139; fresh in daywork.json): a person who came
  // to the helper today (at the start), or the thing that the child helped to make (at the end). It stays beside the
  // helper until the next morning. profile.days.fresh: { <job>: { k, made } }.
  const FRESH_NEAR = [3, 8]; // half blocks from the helper
  const FRESH_LOOK = 30; // steps between two looks at the place of the thing
  const freshOf = (id) => dayDefs.fresh?.[id]?.[profile.days?.fresh?.[id]?.k ?? -1] ?? null;
  const freshShows = (id) => Boolean(freshOf(id) && (freshOf(id).comes || profile.days.fresh[id].made));
  function freshThings() {
    for (const id of Object.keys(dayDefs.fresh ?? {})) {
      const was = getEntity(state, `fresh:${id}`);
      const by = getEntity(state, `npc:${dayDefs.jobs[id].npc}`);
      if (!freshShows(id) || !by) {
        if (was) removeEntity(state, was.id);
        continue;
      }
      if (was && (by.route || distHb(was.position, by.position) >= 2)) continue;
      if (was) removeEntity(state, was.id);
      const at = freshSpot(by);
      addEntity(state, { id: `fresh:${id}`, keep: false, look: freshOf(id).look, position: { ...at, y: env.groundY(at.x / 2, at.z / 2), facing: freshOf(id).comes ? Math.atan2(by.position.x - at.x, by.position.z - at.z) : 0 } });
    }
  }
  // Open ground beside the helper, off the things of the work and off the hero.
  function freshSpot(by) {
    const p = by.position;
    // The way of the helper to and fro between the place of the day and the work stays open.
    const spot = by.schedule?.spot && distHb(by.schedule.spot, p) < 24 ? by.schedule.spot : p;
    const places = Object.values(trialDef(by.person.ref === 'teacher' ? 'scholar' : by.person.ref)?.places ?? {}).flat().map((n) => env.places[n]).filter((q) => q && distHb(q, p) < 24);
    const way = [spot, ...places].flatMap((q) => [0, 0.25, 0.5, 0.75, 1].map((k) => ({ x: p.x + (q.x - p.x) * k, z: p.z + (q.z - p.z) * k })));
    const others = [...query(state, 'position').filter((e) => e.id !== by.id && !/^(life|fresh):/.test(e.id) && !e.hidden && distHb(e.position, p) < 24).map((e) => e.position), ...way];
    const zones = query(state, 'zone').map((z) => z.zone).filter((z) => z.rect);
    let best = null;
    for (let r = FRESH_NEAR[0]; r <= FRESH_NEAR[1]; r += 1) for (let i = 0; i < 16; i += 1) {
      const q = { x: p.x + Math.cos(i * Math.PI / 8) * r, z: p.z + Math.sin(i * Math.PI / 8) * r };
      if (!tileMap.walkable(Math.floor(q.x / 2), Math.floor(q.z / 2))) continue;
      const free = Math.min(3, ...others.map((o) => distHb(o, q)), ...zones.map((z) => Math.hypot(Math.max(z.rect.x0 - q.x, 0, q.x - z.rect.x1), Math.max(z.rect.z0 - q.z, 0, q.z - z.rect.z1))));
      if (!best || free > best.free + 0.2) best = { ...q, free };
    }
    return best ? { x: best.x, z: best.z } : { x: p.x + 2, z: p.z + 2 };
  }
  // The gifts in the yard answer a touch (#213): the hero goes to the thing, and it does what it is for. The trap
  // has a fish each morning, and bà cooks it in the evening.
  const GIFT_NEAR = 2.4; // half blocks: a touch on the ground this near is a touch on the thing
  const BOX_OPEN = 5; // seconds
  let boxOpen = 0;
  let bench = null; // { x, z } where the hero stood before the bench
  const giftAt = (target) => {
    const p = target.ground ? { x: target.ground.x * 2, z: target.ground.y * 2 } : null;
    return query(state, 'position').filter((e) => String(e.id).startsWith('gift:') && dayDefs.gifts[e.id.slice(5)] && !e.hidden && (target.thing === e.id || (p && distHb(e.position, p) <= GIFT_NEAR)))
      .sort((a, b) => (p ? distHb(a.position, p) - distHb(b.position, p) : 0))[0] ?? null;
  };
  function giftTap(target) {
    if (holding() || raidOn()) return false;
    // The pot of bà in the evening: the dinner.
    const pot = getEntity(state, 'home:pot');
    if (pot && (target.thing === pot.id || (target.ground && distHb(pot.position, { x: target.ground.x * 2, z: target.ground.y * 2 }) <= GIFT_NEAR))) {
      chosen = null;
      walkToThing({ x: pot.position.x / 2, y: pot.position.z / 2 }, supper);
      return true;
    }
    const fresh = query(state, 'position').find((e) => String(e.id).startsWith('fresh:') && !e.hidden && (target.thing === e.id || (target.ground && distHb(e.position, { x: target.ground.x * 2, z: target.ground.y * 2 }) <= GIFT_NEAR)));
    if (fresh) {
      const id = fresh.id.slice(6);
      chosen = null;
      walkToThing({ x: fresh.position.x / 2, y: fresh.position.z / 2 }, () => {
        worldCommand(state, { type: 'face', id: 'hero', x: fresh.position.x, z: fresh.position.z });
        emit({ type: 'pulse', id: fresh.id });
        if (freshOf(id)) emit({ type: 'open', screen: 'callout', id: `npc:${dayDefs.jobs[id].npc}`, textKey: freshOf(id).touch, params: {} });
      });
      return true;
    }
    const e = giftAt(target);
    if (!e) return false;
    chosen = null;
    walkToThing({ x: e.position.x / 2, y: e.position.z / 2 }, () => giftDo(e.id.slice(5)));
    return true;
  }
  function giftDo(id) {
    const e = getEntity(state, `gift:${id}`);
    const h = hero();
    if (!e) return;
    worldCommand(state, { type: 'face', id: 'hero', x: e.position.x, z: e.position.z });
    emit({ type: 'pulse', id: e.id });
    const grandma = getEntity(state, 'npc:grandma');
    const near = grandma && !grandma.hidden && distHb(grandma.position, h.position) <= DAY_CALL;
    let key = `day.touch.${id}`;
    if (id === 'fisher') {
      if (profile.days.fish) key += '.none';
      else {
        profile.days = { ...profile.days, fish: true };
        e.look = 'lo-10';
        emit({ type: 'cheer', by: null, at: fullPoint(e.position, env.groundY), end: false, trial: 'gift' });
        emit({ type: 'sound', sound: 'splash' });
        save('gift');
      }
    }
    if (id === 'scholar') {
      e.look = 'rod-box-full';
      boxOpen = state.tick + BOX_OPEN / STEP;
      emit({ type: 'sound', sound: 'lantern' });
    }
    if (id === 'smith') {
      h.gesture = { act: 'catch', x: e.position.x, z: e.position.z, t: 0.5 };
      emit({ type: 'forgehit', x: e.position.x, z: e.position.z, sound: 'keng' });
    }
    if (id === 'woodcutter') {
      bench = { x: h.position.x, z: h.position.z };
      Object.assign(h.position, { x: e.position.x, z: e.position.z, facing: viewAz });
      h.sits = { t: 0, seat: 1.1, bench: true };
    }
    emit({ type: 'open', screen: 'callout', id: near ? grandma.id : 'hero', textKey: key, params: {} });
  }
  function stepGifts() {
    // The land of the helper wakes and sleeps, and the helper walks to the work.
    if (state.tick % FRESH_LOOK === 0) freshThings();
    if (boxOpen && state.tick >= boxOpen) {
      boxOpen = 0;
      const e = getEntity(state, 'gift:scholar');
      if (e) e.look = dayDefs.gifts.scholar.look;
    }
    const h = hero();
    if (bench && (h.route || pushing() || h.riding || h.jump || !h.sits)) standUp();
  }
  function standUp() {
    if (!bench) return;
    const h = hero();
    delete h.sits;
    Object.assign(h.position, bench);
    bench = null;
  }
  // A job of the day is done.
  function dayDone(id) {
    const next = inDays() ? doneJob(profile.days, id) : null;
    if (!next) return false;
    profile.days = next;
    dayThings();
    save('day');
    emit({ type: 'hud' });
    return true;
  }
  // The job with a helper: the trial again, with new numbers. The child knows its things, so the person
  // says what is new, and then the one box of the work.
  let dayJob = null; // the trial that is set up before its talk: the talk does not start it a second time
  function openDayJob(id) {
    const def = trialDef(id);
    const old = trialZone(id);
    if (!old || old.zone.done) startTrial(id);
    dayJob = id;
    const more = trialZone(id)?.zone.more;
    const list = dayDefs.fresh[id];
    if (!profile.days.fresh?.[id]) profile.days = { ...profile.days, fresh: { ...profile.days.fresh, [id]: { k: (profile.days.count[id] ?? 0) % list.length } } };
    freshThings();
    bandLine(def.npc);
    say(freshOf(id).line, {}, null, def.npc);
    if (more) say(`day.${id}.more`, {}, null, def.npc);
    talk(`${def.npc}.trial`, def.npc);
  }
  // The end of the job: thanks, and the first time a gift that shows by the house of bà or on the belt.
  function dayTrialDone(def) {
    const id = def.id;
    grow('task');
    applyEffects(profile, [{ give: def.reward }]);
    const from = `npc:${def.npc}`;
    const person = getEntity(state, from);
    if (Object.keys(def.reward ?? {}).length) emit({ type: 'gift', from: person ? from : 'hero', give: def.reward, delay: 0.3 });
    const g = dayDefs.gifts[id];
    const first = Boolean(g && !profile.days.gifts[id]);
    if (first) profile.days = { ...profile.days, gifts: { ...profile.days.gifts, [id]: true } };
    if (freshOf(id)) profile.days = { ...profile.days, fresh: { ...profile.days.fresh, [id]: { ...profile.days.fresh[id], made: true } } };
    dayDone(id);
    say(`day.${id}.done`, {}, null, def.npc);
    // The thing that they made stands beside the helper, and the helper says its name.
    if (freshOf(id) && !freshOf(id).comes) {
      queue(() => emit({ type: 'pulse', id: `fresh:${id}` }));
      say(freshOf(id).touch, {}, null, def.npc);
    }
    if (!first) return;
    queue(() => {
      // The person holds the gift while the line says it.
      if (person) person.carry = g.look ?? g.belt;
      if (g.belt) profile.hero.belt = g.belt;
    });
    say(`day.${id}.gift`, {}, null, def.npc);
    queue(() => {
      if (person) delete person.carry;
      if (g.belt) emit({ type: 'heroBand', id: 'hero' });
      save('gift');
    });
  }
  // The end of the day (#213, dinnerScene in src/core/legend.js): bà, the hero, and Nghé at the mat with a lamp,
  // the food of the day, and the sleep in view. A child far from the house comes home first.
  const BY_BA = 16; // half blocks: the child is with bà
  const HOME_IN_VIEW = 60; // half blocks: the yard is on the screen, and its land is awake
  let alone = null; // in the night of the sleep: each other person who comes into the yard goes again
  const YARD = [-3.4, 3.4]; // half blocks from the door of the house to the middle of the mat
  const GOODBYE_EVE = 'giong.farewell.eve'; // the evening after the goodbye of Gióng (#241)
  function supper() {
    const mat = { x: map.spawn.x * 2 + YARD[0], z: map.spawn.y * 2 + YARD[1] };
    const from = state.clock.minutes;
    const day = env.day ?? DEFAULT_DAY;
    const nghe = getEntity(state, 'friend:nghe');
    const goodbye = Boolean(profile.flags[GOODBYE_EVE]);
    if (distHb(hero().position, mat) > HOME_IN_VIEW) {
      if (!goodbye) profile.days = { ...profile.days, eve: true };
      delete hero().riding;
      placeHero(map.spawn.x, map.spawn.y);
      Object.assign(hero().position, { x: map.spawn.x * 2, z: map.spawn.y * 2 });
      if (nghe?.follow) Object.assign(nghe.position, { x: map.spawn.x * 2 + 3, z: map.spawn.y * 2 + 2 });
      save('home');
      emit({ type: 'wakeHome', name: false });
      return;
    }
    // A guest of a story has this evening at the mat of bà (#224).
    if (!goodbye && stories.supper(() => { delete profile.days?.eve; goHome(); })) return;
    dusk = null;
    delete hero().riding;
    const midnight = Math.floor(from / DAY_MINUTES) * DAY_MINUTES + (from % DAY_MINUTES < day.dawn[1] * 60 ? 0 : DAY_MINUTES);
    const wake = nextDawn(from, day.dawn[1]);
    const eve = Math.max(from, midnight - DAY_MINUTES + (day.dusk[0] + (day.dusk[1] - day.dusk[0]) * DUSK_LIGHT) * 60);
    const night = Math.max(eve, midnight - 60);
    const { food, gift, line } = goodbye ? { food: {}, gift: null, line: 'day.meal.giong' } : mealOf(profile.days?.done ?? [], dayDefs, { fish: Boolean(profile.days?.fish) });
    // The small animals of the yard are not on the mat, and only the family is in the yard (#236: a dark man stood at the
    // jar while the child slept).
    const family = new Set(['hero', 'npc:grandma', 'friend:nghe']);
    const body = (e) => Boolean(e.person || e.schedule || e.folkChild) || /^(npc|folk|villager|way|event|title):/.test(e.id);
    const away = new Set();
    alone = () => {
      for (const e of query(state, 'position')) {
        if (e.hidden || family.has(e.id) || distHb(e.position, mat) >= (body(e) ? HOME_IN_VIEW : /^(life|gift|home):/.test(e.id) ? MAT_CLEAR : 0)) continue;
        e.hidden = true;
        away.add(e);
      }
    };
    alone();
    const grandma = getEntity(state, 'npc:grandma') ?? addEntity(state, { id: 'npc:grandma', look: 'grandma', position: { x: mat.x, y: groundHb(mat.x, mat.z), z: mat.z, facing: 0 } });
    startScene(dinnerScene({ at: mat, hero: { ...hero().position }, camera: viewAz, clock: { from, eve, night, dawn: midnight + day.dawn[0] * 60, wake }, food, gift, line, ground: groundHb, ids: { grandma: grandma.id, nghe: nghe?.position ? nghe.id : null } }), () => {
      clearScene();
      alone = null;
      for (const e of away) delete e.hidden;
      for (const e of [hero(), grandma, nghe]) for (const k of ['pose', 'sits', 'lie', 'asleep', 'arm', 'carry']) if (e && !(k === 'carry' && e.hands?.holds)) delete e[k];
      if (nghe?.follow) nghe.follow.trail = [];
      haltFor(grandma.id);
      delete profile.days?.eve;
      delete profile.flags[GOODBYE_EVE];
      setClock(wake);
      log('sleep', { from, to: wake });
      refreshPeople();
      save('home');
    });
  }
  // The child goes to a practice from inside the game (#223: bà asks for Tết; #235: a friend calls to the lò cò).
  function visitTo(id) {
    syncSave();
    save('tet');
    emit({ type: 'visit', id });
  }
  // Does the step of a story wait for this person now?
  const storyWaitsFor = (id) => {
    const goal = goalOfNow(data, cond());
    return Boolean(goal && !goal.quest.beside && goal.step.target === id);
  };
  // Tết in the yard of bà (#223; src/core/tet.js, data/world/tet.json). In the days of Tết the invitation is the first
  // thing of the morning; on the other days bà says it when the child comes near her. One time in a day; a talk with
  // her says it again. A child who plays for the first time hears it on the next day, or at the next start.
  // The story of Lang Liêu ends with its own evening of Tết at bà: she asks for no second one before it (#225).
  // And a step of a story that waits for her comes first: she does not ask for Tết while the child brings her the seeds (#249).
  const tetOffer = () => {
    const why = practice || storyWaitsFor('grandma') ? null : offerOf(data.tet, profile, { date: dateOf(now()), day: today() });
    return why && stories.tet(why) ? null : why;
  };
  function stepTet() {
    if (state.tick % 15 || !data.tet || practice || !tetFrom || today() < tetFrom || profile.tet?.tet?.call === today()) return;
    if (screen || busy || legend || pending.length || raidOn() || taskOn() || holding() || rowStays || darkNow() || !profile.flags['intro.seen']) return;
    const why = tetOffer();
    if (!why || why === 'come') return;
    const grandma = getEntity(state, 'npc:grandma');
    if (why === 'day' && !(grandma && !grandma.hidden && distHb(grandma.position, hero().position) <= DAY_CALL)) return;
    tetCall();
  }
  function tetCall() {
    (profile.tet ??= {}).tet = { ...profile.tet.tet, call: today(), waits: tetOffer() !== 'season' };
    save('tet');
    talk(callOf(profile), 'grandma');
  }
  // A child who comes back after three days or more (#226, #236): the narrator says where the story was. In the days after a
  // story, the jobs of the day come new, with the works that are due, when the child did none of the old ones.
  const lastPlay = profile.updatedAt; // the end of the last play
  let away = longAway(lastPlay, now()) && Boolean(profile.flags['intro.seen']);
  const BACK_WAIT = 1.5; // seconds
  let backT = 0;
  function stepBack() {
    if (!away || practice) return;
    if (screen || pending.length || busy || legend || raidOn() || walking()) return;
    backT += STEP;
    if (backT < BACK_WAIT) return;
    away = false;
    profile.updatedAt = now(); // a landing starts a new session, and the line comes one time
    const goal = goalOfNow(data, cond());
    const story = goal && goal.quest.id !== 'day';
    queue(() => openScreen({ screen: 'say' }, { speaker: 'narrator', textKey: story ? 'back.story' : 'back.days', params: story ? { goal: { key: goal.step.goalKey } } : {} }));
    if (inDays() && !profile.days.eve && !profile.days.done.length && !dayJobs().some(jobOpen) && !darkNow() && !taskOn() && !holding()) startDay({ back: true });
  }
  // A new day starts when the child is awake and at no work (after a night with no sleep too).
  function stepDay() {
    if (away && !practice) return;
    if (state.tick % 15 || !data.daywork || practice || !atHome() || !daysOpen(profile.flags) || rowStays) return;
    if (screen || busy || legend || pending.length || raidOn() || stories.ending()) return; // the end of a story holds the day (#235)
    if (profile.days?.eve) return supper();
    if (!profile.days || (profile.days.day !== today() && !darkNow() && !taskOn() && !holding())) return startDay();
    // The land of a job of the day came back into the view: its person comes with it.
    if (state.tick % 60 === 0 && dayJobs().some((id) => dayDefs.jobs[id].kind === 'event' && !getEntity(state, dayDefs.jobs[id].entity))) placeEvents();
  }
  // The drum of the village hall: somebody came with news for a story (the messenger of the king, for the test of the
  // era, #134, or for the word of the king, #224). It comes one time, in the village, at a calm moment.
  const DRUM_WAIT = 2; // seconds
  const DRUM_NEAR = 24; // half blocks
  let drumT = 0;
  function stepDrum() {
    if (profile.flags[GOODBYE_EVE] && !practice && atHome()) {
      if (!screen && !pending.length && !busy && !legend) supper();
      return;
    }
    const news = practice || !atHome() ? null : stories.drum();
    if (!news) return;
    if (screen || pending.length || busy || legend || raidOn() || taskOn() || holding() || walking()) return;
    drumT += STEP;
    if (drumT < DRUM_WAIT) return;
    profile.flags[news.flag] = true;
    drumT = 0;
    refreshPeople();
    // A child who is with this person already needs no drum.
    const messenger = getEntity(state, `npc:${news.person}`);
    if (messenger && !messenger.hidden && distHb(messenger.position, hero().position) < DRUM_NEAR) return;
    save('drum');
    emit({ type: 'sound', sound: 'drum' });
    say(news.key);
  }
  // The light goes to dusk with the line "Trời tối dần" (#203: the line came in full daylight). The clock
  // goes on in a few seconds, also while the talk box is open.
  function setClock(minutes) {
    state.clock.minutes = minutes;
    if (state.sky) state.sky.night = nightAt((minutes % DAY_MINUTES) / 60, env.day ?? DEFAULT_DAY);
  }
  const DUSK_TIME = 2.5; // seconds
  const DUSK_LIGHT = 0.8; // the part of the way from the start of the dusk to the night
  let dusk = null; // { from, to, t }
  function startDusk() {
    const day = env.day ?? DEFAULT_DAY;
    const hour = (state.clock.minutes % DAY_MINUTES) / 60;
    const end = day.dusk[0] + (day.dusk[1] - day.dusk[0]) * DUSK_LIGHT;
    if (hour < day.dawn[1] || hour >= end) return;
    // The hours of the day before the dusk have the same light, so the dusk starts at once.
    const from = state.clock.minutes + Math.max(0, day.dusk[0] - hour) * 60;
    dusk = { from, to: state.clock.minutes + (end - hour) * 60, t: 0 };
  }
  function stepDusk() {
    if (!dusk) return;
    dusk.t = Math.min(DUSK_TIME, dusk.t + STEP);
    setClock(dusk.from + (dusk.to - dusk.from) * (dusk.t / DUSK_TIME));
    if (dusk.t >= DUSK_TIME) dusk = null;
  }
  // The farewell of Gióng (#51, #195): the flag, the print of the notebook, the new goal, and the drum
  // of the village hall come after the clouds are gone.
  function startFarewell() {
    const g = query(state, 'person').find((e) => e.person.ref === 'giong-sky');
    const done = () => {
      clearScene();
      startDusk();
      applyEffects(profile, [{ set: 'giong.farewell' }]);
      save('farewell');
      refreshPeople();
      emit({ type: 'hud' });
      emit({ type: 'farewell', on: false });
      // The evening comes, and Nghé brings the child home (#196: the way back had no new thing in it): one evening at the mat
      // of bà, and one night. The drum of the village hall comes on the next morning (stepDrum; #241: "He was my friend. I want
      // him to come back.", and the next thing was the test).
      say('dlg.giong.farewell.home');
      queue(() => {
        profile.flags[GOODBYE_EVE] = true;
        supper();
      });
    };
    if (!g) return done();
    const from = { ...g.position };
    const place = env.places['soc-top'] ?? { x: from.x, z: from.z - 10 };
    removeEntity(state, 'steed:sky'); // the scene has his horse now
    emit({ type: 'farewell', on: true, x: from.x / 2, y: from.z / 2 });
    return startScene(farewellScene({ giong: from, hero: { ...hero().position }, top: { x: place.x, z: place.z }, giongId: g.id, ground: groundHb, seat: steedSeat(), look: g.look, ids: { giong: 'farewell:giong', steed: 'farewell:steed' } }), done);
  }

  // A success in a task (#62): the person of the task jumps (two jumps and a wave at the end of the
  // task), and the view shows a burst of leaves and, at the end, the seal that flies to the goal
  // bar. The jump goes on while a talk box is open (the world waits, the session does not).
  const CHEER = { hop: 0.5, wave: 0.9 };
  function cheer(ev) {
    const id = String(ev.trial ?? '');
    const person = id.startsWith('event-') ? getEntity(state, `event:${id.slice(6)}`) : getEntity(state, `npc:${trialDef(id)?.npc}`);
    if (person) person.cheer = { t: 0, hops: ev.end ? 2 : 1, wave: Boolean(ev.end), hop: CHEER.hop };
    emit({ type: 'cheer', by: person?.id ?? null, at: fullPoint(ev.at, env.groundY), end: Boolean(ev.end), trial: id });
  }
  // The hero jumps up onto the back of Nghé (#171: the ride did not show).
  function mountHop(ev) {
    if (ev.id !== 'hero') return;
    const h = hero();
    if (h) h.cheer = { t: 0, hops: 1, wave: false, hop: CHEER.hop };
  }
  function stepCheer() {
    for (const e of state.entities) {
      if (!e.cheer) continue;
      e.cheer.t += STEP;
      if (e.cheer.t >= e.cheer.hops * CHEER.hop + (e.cheer.wave ? CHEER.wave : 0)) delete e.cheer;
    }
  }

  // The growth of the hero (#8, src/core/growth.js): experience from a task, a raid, a step of a
  // quest, and a small event; the bamboo of the HUD grows one section for each level.
  function grow(kind, times = 1) {
    const r = addXp(profile, kind, times);
    if (r) emit({ type: 'growth', kind, ...r });
    return r;
  }
  // The notebook (#8, src/core/notebook.js): the things that the child meets. The new pictures of a day wait together for
  // the evening (#236: "Tranh mới" came two or three times in a minute), also in the save: profile.notebook.wait = [id],
  // and shown = the last day with a card. A picture with a line (say): the person nearest to the hero says it at the next
  // calm moment (#113: nobody said that Nghé is a young buffalo).
  const sayings = [];
  function noteKey(key) {
    if (!data.notebook || !noteSeen(profile, key, state?.clock?.minutes ?? 0)) return;
    for (const e of entriesOfKey(data.notebook, key)) {
      newPrint(e.id);
      if (e.say) sayings.push(e.say);
    }
  }
  function newPrint(id) {
    const wait = (profile.notebook.wait ??= []);
    if (!wait.includes(id)) wait.push(id);
  }
  const NOTE_SAY = 30; // half blocks: the person who says the line of a print
  const SIGHT = 40; // half blocks: a thing farther from the hero than this is not in view
  const CARD_CALM = 2; // seconds of calm (no work, talk, screen, or count) before the card
  let calmAt = -Infinity; // the last tick that was not calm
  const counting = () => Boolean(trapPull || slingPull || dragPull > 0 || holdAct);
  // The card never comes while the child counts (the pull of a trap or of the slingshot), holds the button, reads a screen,
  // or plays a raid (#175), nor in a work, a feeding, a ceremony, or a walk.
  function cardsWait() {
    if (counting() || screen || busy || raidOn()) return true;
    if (query(state, 'script').some((x) => x.script?.waitChild === false)) return true;
    return Boolean(legend || comeTalk || workKey() || taskHere() || playing() || puzzles.here() || holdingPlank() || stories.ending() || hero()?.route);
  }
  const holdingPlank = () => Boolean(openSpan(getEntity(state, holding())?.item?.task));
  function stepCards() {
    const waits = profile.notebook?.wait;
    if (!waits?.length && !sayings.length) return;
    if (cardsWait()) {
      calmAt = state.tick;
      return;
    }
    if (state.tick - calmAt < CARD_CALM / STEP) return;
    const hp = hero()?.position;
    if (sayings.length && hp) {
      const who = persons().filter((p) => p.kind === 'npc' && !getEntity(state, p.entity)?.hidden).map((p) => getEntity(state, p.entity)).filter((x) => x?.position && distHb(x.position, hp) <= NOTE_SAY).sort((a, b) => distHb(a.position, hp) - distHb(b.position, hp))[0];
      const textKey = sayings.shift();
      calmAt = state.tick;
      if (who) emit({ type: 'open', screen: 'callout', id: who.id, textKey, params: {} });
      return;
    }
    if (!waits?.length || !darkNow() || profile.notebook.shown === today()) return;
    const all = notebookOf(data.notebook, data.skills?.skills ?? [], profile, sentSkills(data.trials ?? {}));
    const prints = waits.map((id) => all.find((e) => e.id === id)).filter((e) => e?.met).map(({ id, titleKey, look = null, kind, subject, holder }) => ({ id, titleKey, look, kind, ...(subject ? { subject } : {}), ...(holder ? { holder } : {}) }));
    profile.notebook.wait = [];
    profile.notebook.shown = today();
    if (prints.length) emit({ type: 'notebook', prints });
  }
  const NOTE_NEAR = 20; // half blocks: an animal this near the hero is met
  // An animal is met only while it is on the screen (#113: "Tranh mới: Con cú" came, and no owl was
  // in view): in the near view of a phone held upright, the narrowest screen.
  const NOTE_SCREEN = viewSize(390, 844, 0);
  const onScreen = (p, hp) => inView({ x0: p.x / 2 - 0.4, x1: p.x / 2 + 0.4, y0: (p.y ?? 0) / 2, y1: (p.y ?? 0) / 2 + 0.8, z0: p.z / 2 - 0.4, z1: p.z / 2 + 0.4 }, { x: hp.x / 2, y: (hp.y ?? 0) / 2, z: hp.z / 2 }, { az: viewAz, size: NOTE_SCREEN });
  // Is a point (half blocks) behind a house or a roof from the angle of the view?
  const covered = (p) => {
    if (!terrain?.objects || !terrain.boxOf) return false;
    const pt = { x: p.x / 2, y: (p.y ?? 0) / 2, z: p.z / 2 };
    return workCovers(workBoxes(terrain, [pt]).filter((b) => b.building), [pt], viewAz, VIEW.elevation).length > 0;
  };
  // The ground of the small events (#230).
  const eventGround = createEventGround({
    walkable: (x, y) => tileMap.walkable(x, y), type: (x, y) => tileMap.type(x, y), height: (x, y) => env.groundY(x, y), az: () => viewAz,
    covers: (p) => {
      if (!terrain?.objects || !terrain.boxOf) return false;
      const pt = { x: p.x / 2, y: p.y / 2, z: p.z / 2 };
      return workCovers(workBoxes(terrain, [pt]), [pt], viewAz, VIEW.elevation).length > 0;
    },
  });
  const creatureKinds = () => new Set((data.notebook?.entries ?? []).filter((e) => e.met.startsWith('creature:')).map((e) => e.met.slice(9)));
  // About each second: the animals near the hero, the enemies of a raid, and the place of the map.
  function checkNotebook() {
    if (state.tick % 30 !== 15 || !data.notebook) return;
    const kinds = creatureKinds();
    const hp = hero()?.position;
    if (!hp) return;
    for (const e of state.entities) {
      if (!e.kind || !kinds.has(e.kind) || !e.position) continue;
      // Only when the child sees it (#145: "Tranh mới: Con chó." came while a roof hid the dog): on the
      // screen, with no talk panel over it, and with no house or roof between it and the camera.
      if (!e.hidden && !screen && Math.hypot(e.position.x - hp.x, e.position.z - hp.z) <= NOTE_NEAR && onScreen(e.position, hp) && !covered(e.position)) noteKey(`creature:${e.kind}`);
    }
    // An enemy of a raid.
    for (const en of raidEnt()?.raid.enemies ?? []) if (kinds.has(en.kind)) noteKey(`creature:${en.kind}`);
    // A place: the hero is in the rect of its map on the plane, and the point of the place (the
    // đình of Phù Đổng, the top of the hills of Trâu Sơn) is on the screen (#191: "Tranh mới: Chân
    // núi Trâu Sơn." came in the rice fields, with no mountain on the screen).
    const c = heroCell();
    for (const p of map.source?.places ?? []) {
      const [x0, y0] = data.world.at(p.id, 0, 0);
      if (!(c.x >= x0 && c.y >= y0 && c.x < x0 + p.width && c.y < y0 + p.height)) continue;
      const frame = (map.source?.def?.frames ?? []).find((f) => f.id === p.id);
      const at = frame ? data.world.at(p.id, frame.cell[0], frame.cell[1]) : null;
      const point = at ? { x: at[0] * 2 + 1, y: env.groundY?.(at[0] + 0.5, at[1] + 0.5) ?? 0, z: at[1] * 2 + 1 } : null;
      if (point && !onScreen(point, hp)) continue;
      noteKey(`map:${p.id}`);
    }
  }

  // The first sight of grown Gióng on his horse (#191: "Is the man on the horse a bad soldier? He is
  // right next to me!"): when he is on the screen, Nghé names him, and he glows. No line says that
  // Gióng comes before the child sees him.
  function checkGiongSight() {
    if (profile.flags['giong.seen.horse'] || screen || busy || state.tick % 15 !== 7) return;
    // Gióng in the village (with his horse), or the rider of the iron steed in a raid.
    const steed = getEntity(state, 'steed:raid');
    const g = getEntity(state, 'mount:giong-hero') ? getEntity(state, 'npc:giong-hero') : steed?.look === 'iron-steed' ? getEntity(state, 'companion:raid') : null;
    const hp = hero()?.position;
    if (!g?.position || g.hidden || !hp) return;
    if (Math.hypot(g.position.x - hp.x, g.position.z - hp.z) > SIGHT || !onScreen(g.position, hp) || covered(g.position)) return;
    profile.flags['giong.seen.horse'] = true;
    const nghe = getEntity(state, 'friend:nghe');
    emit({ type: 'open', screen: 'callout', id: nghe && !nghe.hidden ? nghe.id : 'hero', textKey: 'giong.seen.horse', params: {} });
    emit({ type: 'glowSeq', ids: [g.id] });
  }

  // The done steps of the quests, about each second.
  function checkSteps() {
    if (state.tick % 30 !== 0 || !data.quests) return;
    const r = questSteps(profile, doneSteps(data.quests.quests, cond()));
    if (r) emit({ type: 'growth', kind: 'quest', ...r });
  }

  // The guess at the bridge (#51): when the plank outlines of the guess lie on the bank, a line says
  // what they are, one time in a visit: the fisher says it, or Nghé when the fisher is not there
  // (at home at night).
  let guessTold = false;
  const GUESS_NEAR = 20; // half blocks: the hero stands this near the outlines for the line
  // The bridge is a task of the fisher, and a person gives one task at a time (#71: the talk of the
  // bridge opened at the first visit, and then the trial of the fisher started too). The bridge
  // opens when the trial of the fisher is done, or while the fisher is not at work and his trial is
  // not open (at night Nghé helps at the bridge). While it is closed, its outlines do not show and
  // its planks do not move.
  // On each day: also after the story, when the fisher has new stakes (#210: his talk of the bridge cut the last
  // stake of two children).
  function bridgeOpen() {
    const tz = trialZone('fisher');
    if (tz && !tz.zone.done) return false;
    if (profile.flags['trial.fisher.done']) return true;
    const fisher = getEntity(state, 'npc:fisher');
    return !(fisher && !fisher.hidden && atWork(fisher, state.clock.minutes));
  }
  // The person of a task stays at the task while the child works there (#74: the healer walked to
  // the well in the middle of the task, and the basket was given far from her). The step of the
  // plan of the day waits until the child leaves the place of the task (schedule.hold).
  function stepHold() {
    if (state.tick % 15 !== 0) return;
    // At the staffs, the woodcutter works at the clump (#161: he stayed at his place, far from the
    // clump, and no person showed the cut): he walks to the head of the row and stays there while
    // the staffs are open.
    const staffs = trialZone('staffs');
    const wc = getEntity(state, 'npc:woodcutter');
    if (staffs && !staffs.zone.done && staffs.zone.clump && wc?.schedule && !wc.hidden) {
      const c = staffs.zone.clump;
      const spot = [{ x: c.x + 3, z: c.z + CUTTER_OUT }, { x: c.x - 3, z: c.z + CUTTER_OUT }, { x: c.x + 3, z: c.z + 3 }, { x: c.x - 3, z: c.z + 3 }]
        .find((q) => tileMap.walkable(Math.floor(q.x / 2), Math.floor(q.z / 2)));
      if (spot) wc.schedule.scene = { ...spot, until: state.tick + 60 };
    }
    const h = getEntity(state, 'hero')?.position;
    for (const p of query(state, 'person', 'schedule')) {
      if (p.raidCoach || p.potsWell || p.gathered || comeTalk?.npc === p.id) continue;
      const task = mentoring.taskOfPerson(p.id) ?? (TASK_PEOPLE[taskWork()]?.includes(p.id) ? taskWork() : null);
      const tz = task?.startsWith('trial-') ? trialZone(task.slice(6)) : null;
      const hold = Boolean(tz && !tz.zone.done && h && inTaskArea(task, h));
      if (hold) p.schedule.hold = true;
      else {
        delete p.schedule.hold;
        delete p.schedule.aside;
      }
    }
  }
  // The hero never stands between the camera and the iron of the anvil (#127: at the smith the hero
  // covered the iron while it changed color, also during the demonstration, and after the view
  // turned by itself): a hero who stands still on the side of the camera steps to the side of the
  // anvil away from it (anvilStand), with the angle of the view of now.
  const ANVIL_NEAR = 7; // half blocks from the anvil: the hero is at the work of the anvil
  const ANVIL_CALM = 3; // seconds with no tap and no press of the child before the hero steps aside
  const ANVIL_ON = 1.6; // half blocks from the anvil: the hero stands on it
  let anvilStill = 0;
  const ironOf = (tz) => getEntity(state, tz?.zone.iron ?? 'iron:smith') ?? null;
  function stepAnvilSide() {
    const h = hero();
    const tz = ['smith', 'horse'].map((id) => trialZone(id)).find((z) => z && !z.zone.done && z.zone.anvil);
    // A hero who rides in on Nghé to the bar of the iron horse gets down there (#188: "my buffalo
    // was standing in front of the đe"): Nghé goes behind the anvil, and the hero stands beside it.
    if (tz?.id === 'zone:trial-horse' && h?.riding && !walking() && !screen && !busy && horsePart() === 'quench' && distHb(h.position, tz.zone.anvil) <= ANVIL_NEAR + 3) {
      worldCommand(state, { type: 'ride', id: 'hero' });
      anvilStill = 0;
      return;
    }
    // On the anvil itself (#197: his feet on the red iron), the hero steps to its side at once, also
    // with a thing in the hands. In the other places, not while the child acts: a tap or a press of the
    // last seconds keeps the hero where it is.
    const on = Boolean(tz && h && Math.hypot(h.position.x - tz.zone.anvil.x, h.position.z - tz.zone.anvil.z) <= ANVIL_ON);
    if (!tz || !h || h.riding || walking() || screen || busy || (!on && (holding() || (state.tick - lastChild) * STEP < ANVIL_CALM))) {
      anvilStill = 0;
      return;
    }
    const a = tz.zone.anvil;
    const dx = h.position.x - a.x;
    const dz = h.position.z - a.z;
    // The part of the way from the anvil to the hero that goes toward the camera.
    const toward = dx * Math.sin(viewAz) + dz * Math.cos(viewAz);
    // Also a hero on the anvil itself steps to its side (#188).
    // Right behind it, his feet show on the iron through the pale anvil (#197).
    const across = dx * Math.cos(viewAz) - dz * Math.sin(viewAz);
    const behind = toward < 0 && toward > -ANVIL_SIDE - 0.5 && Math.abs(across) < ANVIL_SIDE / 2;
    // The iron lies in the fire behind the anvil (#209): a hero between it and the camera steps aside too.
    const iron = ironOf(tz);
    const hides = Boolean(iron && !clearOf(h.position, FIGURES.person, [iron.position], viewAz, VIEW.elevation));
    if (Math.hypot(dx, dz) > ANVIL_NEAR || (toward <= 0.5 && !on && !behind && !hides)) {
      anvilStill = 0;
      return;
    }
    anvilStill += STEP;
    // Beside a thing that the child touched, the calm begins at the end of the walk (#211: he came to the bucket and
    // walked away from it at once).
    const at = chosen && chosen.id !== iron?.id ? getEntity(state, chosen.id) : null;
    const beside = at?.position && distHb(h.position, at.zone ? nearestPoint(at, h.position) : at.position) <= REACH + 1;
    if (anvilStill < (on ? 0.2 : beside ? ANVIL_CALM : 0.4)) return;
    anvilStill = 0;
    const p = anvilStand(a);
    walkTo([{ x: p.x / 2, y: p.z / 2 }], null);
  }
  // The hero never stands in the body of a person (#76: after a talk the hero stood in the fisher,
  // and the teacher walked into the hero at his mat): a hero who stands still there steps out to a
  // free side of the person, the side of the hero first.
  const PERSON_BODY = 1.5; // half blocks from the middle of a person (the two bodies touch)
  const PERSON_OUT = 2.6; // half blocks from the middle of a person: where the hero steps to
  let stepOutAt = -Infinity;
  function stepOutOfPerson() {
    if (state.tick % 10 !== 0) return;
    const h = getEntity(state, 'hero');
    if (!h || walking() || h.riding || h.fall || screen || busy || (state.tick - stepOutAt) * STEP < 1) return;
    for (const q of query(state, 'person', 'position')) {
      if (q.hidden) continue;
      const dx = h.position.x - q.position.x;
      const dz = h.position.z - q.position.z;
      const d = Math.hypot(dx, dz);
      if (d >= PERSON_BODY) continue;
      const [ux, uz] = d > 1e-3 ? [dx / d, dz / d] : [-Math.sin(viewAz), -Math.cos(viewAz)];
      for (const [sx, sz] of [[ux, uz], [-uz, ux], [uz, -ux], [-ux, -uz]]) {
        const to = { x: q.position.x + sx * PERSON_OUT, z: q.position.z + sz * PERSON_OUT };
        if (!tileMap.walkable(Math.floor(to.x / 2), Math.floor(to.z / 2))) continue;
        stepOutAt = state.tick;
        worldCommand(state, { type: 'walk', id: 'hero', points: [to], token: null, near: null });
        return;
      }
    }
  }
  // The pile of the fisher is empty (#88): the first time, after the line of the fisher, the hint
  // of a stake that a tap and a press take back (tight); the second time, the demonstration of his
  // gap on a short row next to the child, and then the work system brings the stakes.
  // The woodcutter (#91): for a child of grade 1 or below, after two cuts that are not equal, he
  // shows the halving on a short stem next to the child when the new stem comes, before a third try.
  let woodFails = 0;
  let woodDemo = false;
  function woodCut(ev) {
    if (ev.type === 'snap' && ev.id === 'zone:trial-woodcutter' && Array.isArray(ev.pieces)) {
      woodFails += 1;
      if (woodFails === 2 && Number(profile.grade) <= 1) woodDemo = true;
    }
    if (ev.type === 'stem' && ev.id === 'stem:woodcutter' && woodDemo) {
      woodDemo = false;
      mentoring.move('trial-woodcutter', 'demo');
    }
  }
  let tightAt = null;
  function emptyPile(ev) {
    const key = 'trial-fisher';
    if (ev.n === 1) tightAt = state.tick + Math.round(3.5 / STEP);
    if (ev.n === 2) {
      tightAt = null;
      mentoring.move(key, 'demo');
      log('stakes', { task: key, help: 'demo', stakes: 0 });
    }
  }
  function stepTight() {
    if (tightAt === null || state.tick < tightAt || busy || screen) return;
    tightAt = null;
    mentoring.move('trial-fisher', 'mark');
  }
  // At a task, the hero does not stand behind the person, as the camera sees it (#87: the healer
  // stood in front of the hero, and the hero did not show): the person of the task steps to the
  // side, away from the hero, and stays there while the child works (schedule.aside). The hero
  // stays at the work.
  const BEHIND = { near: 0.2, far: 2.5, side: 1.4, step: 3.2 }; // half blocks
  let still = 0;
  function stepFromBehind() {
    const h = getEntity(state, 'hero');
    const key = String(mentoring.activeKey() ?? '');
    if (!h || walking() || h.riding || h.fall || screen || busy || !key.startsWith('trial-')) {
      still = 0;
      return;
    }
    still += STEP;
    if (still < 0.6) return;
    const q = getEntity(state, mentoring.personOf(key));
    if (!q?.position || q.hidden || !q.schedule?.hold || q.route) return;
    const cx = Math.sin(viewAz);
    const cz = Math.cos(viewAz);
    const dx = q.position.x - h.position.x;
    const dz = q.position.z - h.position.z;
    const along = dx * cx + dz * cz;
    const side = dx * cz - dz * cx;
    if (along < BEHIND.near || along > BEHIND.far || Math.abs(side) > BEHIND.side) return;
    // To the side where the person already is, then the other side.
    const k = side >= 0 ? 1 : -1;
    // Never onto a place of a task (#138: "thầy is standing on some, I can't see them all!").
    const onWork = (p) => query(state, 'zone').some((z) => z.zone.rect && p.x > z.zone.rect.x0 - 1.5 && p.x < z.zone.rect.x1 + 1.5 && p.z > z.zone.rect.z0 - 1.5 && p.z < z.zone.rect.z1 + 1.5);
    for (const s of [k, -k]) {
      const to = { x: q.position.x + s * cz * BEHIND.step, z: q.position.z - s * cx * BEHIND.step };
      if (!tileMap.walkable(Math.floor(to.x / 2), Math.floor(to.z / 2)) || onWork(to) || !inGive(q.id, to)) continue;
      q.schedule.aside = to;
      Object.assign(q.position, { x: to.x, z: to.z });
      return;
    }
  }
  // The hero never stands between the camera and a place of the work (#94: the hero stood in front
  // of the mat with the rods, and the rods on the mat were under the hero): a hero who stops there
  // steps to a side of the place, as the camera sees it (besideWork). One time at each stop.
  const FRONT_NEAR = 6; // half blocks from the near edge of the place, toward the camera
  let frontStill = 0;
  let frontDone = null;
  function stepFromFront() {
    const h = getEntity(state, 'hero');
    const key = String(mentoring.activeKey() ?? '');
    if (!h || walking() || h.riding || h.fall || screen || busy || !key.startsWith('trial-')) {
      frontStill = 0;
      return;
    }
    frontStill += STEP;
    if (frontStill < 0.6) return;
    const here = `${h.position.x.toFixed(1)},${h.position.z.toFixed(1)},${viewAz.toFixed(2)}`;
    if (frontDone === here) return;
    frontDone = here;
    const cx = Math.sin(viewAz);
    const cz = Math.cos(viewAz);
    // The person that the child tapped stays in reach (#203: at K, with ten rods on the mat, the hero came to
    // the teacher and stepped to the far side of the mat, and the button was never the tie).
    // So does a thing that the child tapped (#211: beside the bucket the hero stepped to the anvil, and the button
    // was no longer the bucket).
    const touched = getEntity(state, chosen?.id);
    const nearPerson = (p) => !touched?.position || (touched.person ? distHb(p, touched.position) <= REACH + 2 : distHb(p, touched.zone ? nearestPoint(touched, p) : touched.position) <= REACH);
    for (const z of query(state, 'zone')) {
      const r = z.zone.rect;
      // The desks of the share stand close together near the heap: a step to a side of one desk
      // goes in front of the next one (#116: the hero walked to a desk and then away from it).
      const table = z.zone.id === 'table';
      if (!r || z.zone.task !== key || z.zone.rule === 'line' || z.zone.rule === 'span' || (z.zone.rule === 'desk' && !table) || !(z.zone.stand || table)) continue;
      const st = z.zone.stand ?? z.position;
      if (st.x > r.x0 && st.x < r.x1 && st.z > r.z0 && st.z < r.z1) continue;
      // The distance from the edge of the place nearest to the camera, toward the camera.
      const mid = { x: (r.x0 + r.x1) / 2, z: (r.z0 + r.z1) / 2 };
      const front = (Math.abs(cx) * (r.x1 - r.x0) + Math.abs(cz) * (r.z1 - r.z0)) / 2;
      const along = (h.position.x - mid.x) * cx + (h.position.z - mid.z) * cz - front;
      if (along > FRONT_NEAR) continue;
      const to = table ? besideTable(h.position, r, z.zone.task) : besideWork(h.position, r, z.zone.task, nearPerson);
      if (to === h.position || !nearPerson(to)) continue;
      worldCommand(state, { type: 'walk', id: 'hero', points: [to], token: null, near: null });
      frontDone = `${to.x.toFixed(1)},${to.z.toFixed(1)},${viewAz.toFixed(2)}`;
      return;
    }
  }
  // A walk to a heap of another kind chooses that heap, as a tap on it does (#74: the child walked
  // to the bed of ngải cứu and pressed, and the press walked her to the bed of tía tô, the kind of
  // the last pick). One time at each stop next to the heap.
  let nearHeap = null;
  function stepNearHeap() {
    const h = getEntity(state, 'hero');
    if (!h || walking() || holding() || h.riding) {
      nearHeap = null;
      return;
    }
    const want = wantKind();
    const heaps = query(state, 'zone').filter((z) => z.zone.rule === 'heap' && z.position && z.zone.items.length && openTask(z.zone.task));
    const here = heaps.map((z) => ({ z, d: distHb(h.position, z.position) })).filter((x) => x.d <= REACH).sort((a, b) => a.d - b.d)[0]?.z ?? null;
    if (!here || here.id === nearHeap) return;
    nearHeap = here.id;
    // Not while bà lang waits for the bunches that are too many (#209: the bed next to the basket was chosen,
    // and the button put a bunch in again).
    if (takeNow()) return;
    const kind = getEntity(state, here.zone.items[0])?.item.kind;
    if (want && kind && kind !== want && !chosen) chosen = { id: here.id, along: null, near: true };
  }
  // The way of a work after tries that did not fit (#210, src/core/guide.js): the red circle marks the next thing,
  // and it is the thing of the next press too, as after a tap of the child. A tap on another thing comes first.
  // The trial zone > { fails, presses, most }: most is the largest count of things on the places of the task. A press
  // that brings one more thing is work, and the count of the presses with no try starts again.
  const guideOf = new Map();
  const onPlaces = (task) => query(state, 'zone').filter((z) => z.zone.task === task && !['heap', 'pile'].includes(z.zone.rule)).reduce((n, z) => n + (z.zone.items?.length ?? 0) + (z.zone.marks?.length ?? 0), 0);
  // The help is on (#215): the circle and the button show the way. A try with the help is no first try of the child.
  function guideOn(task) {
    const g = task ? guideOf.get(task) : null;
    return Boolean((g && (g.fails >= GUIDE_FAILS || g.presses >= GUIDE_PRESSES)) || (getEntity(state, `zone:${task}`)?.zone.fails ?? 0) >= GUIDE_FAILS || getEntity(state, `zone:${task}`)?.zone.helped);
  }
  // The name of a gap of the bridge from the id of its zone, or null: its planks have it as their task.
  const spanOf = (id) => (getEntity(state, id)?.zone?.rule === 'span' ? id.replace(/^zone:/, '') : null);
  function guideNote(task, what) {
    if (!task) return;
    const g = { ...(guideOf.get(task) ?? { fails: 0, presses: 0, most: 0 }) };
    const n = onPlaces(task);
    if (n > g.most && g.presses < GUIDE_PRESSES) g.presses = 0;
    g.most = Math.max(g.most, n);
    if (what === 'done') {
      guideOf.delete(task);
      readyFinish.delete(task);
      saidEnough.delete(task);
    } else guideOf.set(task, { ...g, [what]: g[what] + 1 });
  }
  // A choose round of the planting: the red circle is on the middle stake of each plot that the child did not
  // try yet (#210: the planter said to look for the plot, and nothing showed what to touch).
  function stepPlots() {
    if (state.tick % 15 !== 0 || screen || busy) return;
    const r = getEntity(state, 'zone:trial-plant')?.zone.round;
    const p = r && !r.anim ? plotsOf(state)[0] : null;
    const mine = getEntity(state, chosen?.id ?? null)?.plotPart ? [chosen.id] : null;
    if (p?.plot.form !== 'choose' || mine) {
      // The child chose a plot, or the planter plants: the circles of the others go.
      if (glowing.some((id) => String(id).startsWith('pstake:')) && glowing.join() !== (mine ?? []).join()) glowing = mine ?? [];
      return;
    }
    const ids = ['plot', 'decoy'].filter((w) => !(p.tried ?? []).includes(w)).map((which) => {
      const list = query(state, 'plotPart', 'position').filter((e) => e.plotPart.plot === p.pid && e.plotPart.which === which && /:c\d+$/.test(e.id));
      return list[Math.floor(list.length / 2)]?.id;
    }).filter(Boolean);
    if (ids.length && glowing.join() !== ids.join()) glowing = ids;
  }
  function stepGuide() {
    if (state.tick % 6 !== 0 || screen || busy) return;
    const key = mentoring.activeKey();
    const task = key ? zoneTask(key) : null;
    const on = guideOn(task);
    const person = on ? mentoring.personOf(key) : null;
    const next = on && !mentoring.showing(key) && !(key === 'trial-healer' && getEntity(state, `script:${key}`)?.script.move === 'count') ? guideWay(state, task, person, getEntity(state, holding())) : null;
    if (!next) {
      if (chosen?.guide) {
        chosen = null;
        glowing = [];
      }
      return;
    }
    // The work is right: the finish comes first (as after "Đủ rồi!").
    if (next.id === person) {
      readyFinish.add(task);
      saidEnough.add(task);
    }
    // The extra bunches of the basket come out (takeNow).
    const tz = getEntity(state, `zone:${task}`).zone;
    if (next.out && tz.plan?.need) {
      tz.extraTold = true;
      delete tz.putSince;
    }
    // A touch on the thing of the way is a step of the way; a touch on another thing comes first.
    if (chosen?.id === next.id) chosen.guide = true;
    if (chosen?.id && !chosen.guide && !chosen.near) return;
    if (chosen?.id === next.id && chosen.along === (next.along ?? null) && glowing.join() === next.id) return;
    chosen = { id: next.id, along: next.along ?? null, guide: true };
    glowing = [next.id];
  }
  function stepBridgeOpen() {
    if (state.tick % 15 !== 0) return;
    const open = bridgeOpen();
    for (const g of query(state, 'guess', 'position')) {
      if (open) delete g.hidden;
      else g.hidden = true;
    }
    // A closed bridge has no light of its own at night (src/world/light.js).
    for (const z of query(state, 'zone')) if (z.zone.rule === 'span') z.zone.shut = !open;
  }
  // The row of the guess at a point: the row that the child tapped when its foot is in reach, or
  // else the row whose foot is nearest and in reach, or null.
  function rowAt(p) {
    const rows = query(state, 'guess', 'position').filter((g) => g.guess.left === undefined && !g.hidden && g.guess.foot);
    const near = rows.map((g) => ({ g, d: distHb(p, g.guess.foot) })).filter((x) => x.d <= REACH).sort((a, b) => a.d - b.d);
    return near.find((x) => x.g.id === chosen?.id)?.g ?? near[0]?.g ?? null;
  }
  // A row of the guess glows when the hero stands at its foot, and the person says it in words
  // before the check: "Hàng này dài ba tấm." (#90: a child pressed the check at a row that the
  // child did not choose, and heard "Cháu đoán sáu tấm.").
  let rowSaid = null;
  function stepGuessRow() {
    if (state.tick % 6 !== 0 || busy || screen || !bridgeOpen()) return;
    const hero = getEntity(state, 'hero');
    if (hero.route) return;
    const g = rowAt(hero.position);
    if (!g || g.id === rowSaid) return;
    rowSaid = g.id;
    glowing = [g.id];
    const { who, near } = bridgeSpeaker(`zone:${g.guess.zone}`);
    if (who) emit({ type: 'open', screen: 'callout', id: who.id, textKey: `mentor.${near ? '' : 'nghe.'}bridge.row`, params: { n: { key: `num.${g.guess.n}` } } });
  }
  function stepGuessLine() {
    if (guessTold || busy || screen || !bridgeOpen() || puzzles.here() || !quietHands('bridge')) return;
    const outlines = query(state, 'guess', 'position').filter((g) => g.guess.left === undefined);
    if (!outlines.length) return;
    const at = outlines[0].guess.foot ?? outlines[0].position;
    // A walk that the child chose goes on: the line waits until the hero stops near the outlines
    // (#66: the talk of the bridge stopped a walk from the stakes to the smith).
    const hero = getEntity(state, 'hero');
    if (hero.route || Math.hypot(hero.position.x - at.x, hero.position.z - at.z) > GUESS_NEAR) return;
    guessTold = true;
    const fisher = getEntity(state, 'npc:fisher');
    const nghe = getEntity(state, 'friend:nghe');
    const here = atWork(fisher, state.clock.minutes) && Math.hypot(fisher.position.x - at.x, fisher.position.z - at.z) <= 40;
    // The fisher starts the bridge with a short talk: one new word in each line, and its thing
    // glows (#66: the bridge started by itself with one long line, and no child knew what to do).
    // The view shows the gap and all the rows while the person says the line of the guess (#90: the
    // close camera could not show all the rows).
    const gapE = getEntity(state, 'zone:bridge-gap');
    const rowPts = outlines.flatMap((g) => [{ ...g.position }, { ...g.position, z: g.position.z + (g.guess.len ?? 4) }, ...(g.guess.foot ? [{ x: g.guess.foot.x, y: g.position.y, z: g.guess.foot.z }] : [])]);
    const ends = gapE ? [gapE.zone.from, gapE.zone.from + gapE.zone.gap].map((z) => ({ x: gapE.zone.lane, y: gapE.position.y, z })) : [];
    emit({ type: 'workView', key: 'bridge', rows: true, points: [...rowPts, ...ends], sight: [...rowPts, ...ends] });
    if (here) talk('bridge.start');
    else if (nghe && !nghe.hidden) {
      emit({ type: 'open', screen: 'callout', id: nghe.id, textKey: 'mentor.nghe.bridge.guess', params: {} });
      // Nghé points at the two ends of the gap, and the rows glow one after another (#85).
      const gap = getEntity(state, 'zone:bridge-gap');
      if (gap) pointAtEnds(nghe, endsOf(gap));
      emit({ type: 'glowSeq', ids: outlines.map((g) => g.id) });
    }
  }
  // The answer to the guess comes at once: "Cháu đoán bốn tấm nhé." (#210), and then the line of what comes next.
  let nextAt = null;
  function bridgeGuessed(ev) {
    const { who, near } = bridgeSpeaker(ev.id);
    if (who) emit({ type: 'open', screen: 'callout', id: who.id, textKey: `mentor.${near ? '' : 'nghe.'}bridge.guessed`, params: { n: { key: `num.${ev.n}` } } });
    nextAt = holding() ? null : state.tick + GUESS_SAID / STEP;
  }
  const GUESS_SAID = 2.4; // seconds: the answer to the guess, before the next line
  // The count of a right row in gold, and then the guess against it (#210).
  let checkAt = null; // { tick, id }
  function stepBridgeLines() {
    if (nextAt !== null && state.tick >= nextAt && !screen && !busy) {
      nextAt = null;
      bridgeNext();
    }
    if (checkAt && state.tick >= checkAt.tick && !screen && !busy) {
      guessCheck(checkAt.id);
      checkAt = null;
    }
  }
  // After the guess, a line says what comes next, and the pile of planks glows (#66: the outlines
  // went away with no word).
  function bridgeNext() {
    if (holding()) return;
    const fisher = getEntity(state, 'npc:fisher');
    const pile = getEntity(state, 'zone:bridge-pile');
    const near = fisher && pile && atWork(fisher, state.clock.minutes) && Math.hypot(fisher.position.x - pile.position.x, fisher.position.z - pile.position.z) <= 40;
    const nghe = getEntity(state, 'friend:nghe');
    const who = near ? fisher : nghe && !nghe.hidden ? nghe : null;
    if (who) emit({ type: 'open', screen: 'callout', id: who.id, textKey: 'mentor.bridge.next', params: {} });
    if (pile) setCue([pile.id]);
    showBridge();
  }
  // The line names the pile and the gap: the view leads to the pile and to both ends of the gap
  // (#71: at night the pile stayed out of the screen after the turn to the planks for the guess).
  function showBridge(turn = true) {
    const pile = getEntity(state, 'zone:bridge-pile');
    const gap = getEntity(state, 'zone:bridge-gap');
    const ends = gap ? [gap.zone.from, gap.zone.from + gap.zone.gap].map((z) => ({ x: gap.zone.lane, y: gap.position.y, z })) : [];
    const pts = [...(pile?.position ? [{ ...pile.position }] : []), ...ends];
    if (pts.length) emit({ type: 'workView', key: 'bridge', points: pts, sight: pts, ...(turn ? {} : { turn: false }) });
  }
  // A child who lays a plank with no guess: the pale rows go, and the view goes back to the planks and the gap
  // (#215: it stayed on the place of the rows, the planks were small, and the pile was not on the screen).
  function stepBridgeView() {
    if (lastWork?.key === 'bridge' && lastWork.rows && !query(state, 'guess', 'position').length && bridgeOpen()) showBridge(false);
  }

  // When the gap is solid, the person says the guess against the planks that the child put, in
  // words (#85: the child never heard if the guess was right). One time for each gap.
  const guessChecked = new Set();
  function guessCheck(zoneId) {
    const z = getEntity(state, zoneId)?.zone;
    if (!z || typeof z.guess !== 'number' || guessChecked.has(`${zoneId}:${z.round ?? 0}`)) return;
    guessChecked.add(`${zoneId}:${z.round ?? 0}`);
    const used = z.items.length;
    const { who, near } = bridgeSpeaker(zoneId);
    if (!who) return;
    // The line says the count that the gap needed first, then the guess and its answer (#122: "I
    // guessed two but I put three. So was I wrong? It did not say.").
    const off = Math.abs(z.guess - used);
    const key = `mentor.${near ? '' : 'nghe.'}bridge.guess${off === 0 ? 'Right' : off === 1 ? 'Off' : 'Far'}`;
    emit({ type: 'open', screen: 'callout', id: who.id, textKey: key, params: { n: { key: `num.${Math.min(30, z.guess)}` }, m: { key: `num.${Math.min(30, used)}` } } });
    // The row of the guess shows again next to the gap and glows with the planks of the deck, so
    // that the child sees the two counts side by side.
    const row = `guessback:${zoneId}`;
    if (!getEntity(state, row)) {
      // At the place where the row of the guess lay, beside the bridge (the rows of the guess,
      // src/core/world/systems/place.js).
      const n = Math.min(30, z.guess);
      addEntity(state, { id: row, mentorMark: { ttl: GUESS_BACK }, position: { x: z.lane - ROW_SIDE - (n - 1) * ROW_STEP, y: z.deckY - 0.5, z: z.from, facing: 0 }, look: `plank-row-${n}` });
    }
    glowing = [row, ...z.items];
  }
  const GUESS_BACK = 8; // seconds: the row of the guess shows again after the gap is solid
  // Who speaks at the bridge: the fisher when he is at work near the gap, or else Nghé.
  function bridgeSpeaker(zoneId) {
    const fisher = getEntity(state, 'npc:fisher');
    const at = getEntity(state, zoneId)?.position;
    const near = Boolean(fisher && !fisher.hidden && at && atWork(fisher, state.clock.minutes) && Math.hypot(fisher.position.x - at.x, fisher.position.z - at.z) <= 40);
    const nghe = getEntity(state, 'friend:nghe');
    return { who: near ? fisher : nghe && !nghe.hidden ? nghe : null, near };
  }
  // A put leaves a rest of the gap that no plank of the pile fits (#90): the person says so at once,
  // and the last plank glows; the big button takes it back (no tap needed while it glows).
  // The whole line one time at each gap; after it a short line (#191: at a gap of 12 with planks of
  // 3, 4, and 5, a child who presses heard the long line six times).
  const stuckSaid = new Set();
  function bridgeStuck(ev, { whole = false } = {}) {
    const { who, near } = bridgeSpeaker(ev.id);
    // At the first rest that nothing fits, the person says only how long the empty part is, and the child
    // chooses the plank that goes back (#215, answer 150).
    if (!guideOn(spanOf(ev.id))) {
      const z = getEntity(state, ev.id).zone;
      const n = z.gap - z.items.reduce((a, id) => a + getEntity(state, id).item.size, 0);
      if (who) emit({ type: 'open', screen: 'callout', id: who.id, textKey: `mentor.${near ? '' : 'nghe.'}bridge.rest`, params: { n: { key: `num.${n}` } } });
      return;
    }
    const again = !whole && stuckSaid.has(ev.id);
    stuckSaid.add(ev.id);
    if (who) emit({ type: 'open', screen: 'callout', id: who.id, textKey: `mentor.${near ? '' : 'nghe.'}bridge.stuck${again ? '.again' : ''}`, params: {} });
    glowing = [ev.item];
  }
  // A plank that did not go is back on the pile (#210): nextPlank (src/core/world/zones.js) says what comes next,
  // and the red circle, the voice, and the big button all follow it. After a plank that was too long, each
  // plank that fits has a circle; after a plank that the child took back, one plank of another length has it.
  function bridgeOffer(zoneEnt, { long = false } = {}) {
    const next = guideOn(spanOf(zoneEnt.id)) ? nextPlank(state, zoneEnt.zone) : null;
    if (!next) return;
    if (next.lift) {
      zoneEnt.zone.stuck = next.lift;
      bridgeStuck({ id: zoneEnt.id, item: next.lift }, { whole: long });
      return;
    }
    if (!long) {
      glowing = next.planks.slice(0, 1);
      return;
    }
    const { who, near } = bridgeSpeaker(zoneEnt.id);
    if (who) emit({ type: 'open', screen: 'callout', id: who.id, textKey: `mentor.${near ? '' : 'nghe.'}bridge.shorter`, params: {} });
    glowing = next.planks;
  }

  // People and encounters, in map cells. They block their cells for the paths of taps.
  // A raid, or the share after it, goes on.
  const calmRoad = () => {
    const share = getEntity(state, 'zone:trial-share')?.zone;
    return Boolean(raidOn() || (share && !share.done));
  };
  let roadWas = false;
  function stepRoad() {
    if (calmRoad() === roadWas || screen || busy) return;
    roadWas = !roadWas;
    refreshPeople();
  }
  const persons = () => query(state, 'person').map((e) => ({ ...e.person, x: e.position.x / 2, y: e.position.z / 2, entity: e.id }));
  // A person who comes to the child from far away, for so many seconds (#233: bà at the landing). Return the person.
  const comers = new Map();
  function come(id, sec) {
    comers.set(id, state.tick + Math.round(sec / STEP));
    refreshPeople();
    return getEntity(state, `npc:${id}`);
  }
  function refreshPeople() {
    const npcs = data.npcs.npcs;
    // An enemy of a lost raid comes again at the next dawn (the flag raid.<id>.back holds the
    // minute of that dawn).
    const back = (item) => profile.flags[`raid.${item.raid}.back`];
    for (const e of map.encounters) if (back(e) !== undefined && back(e) <= state.clock.minutes) delete profile.flags[`raid.${e.raid}.back`];
    // Only the people of the live chunks are in the world.
    // Gióng rides with the hero after "Có!" (#142: on the long road he was gone): he is there
    // wherever the hero is.
    // The helpers of the row by the teacher come from the whole village (#198).
    const rides = (kind, item) => kind === 'npc' && ((item.id === 'giong-hero' && withChild()) || (callingOpen() && Boolean(callingOf(item.id))) || (comers.get(item.id) ?? -1) > state.tick);
    // The next group of the enemy waits out of the view while a raid or its share goes on (#197: "a
    // soldier stays on the road" after the raid of the soldiers).
    const later = (kind, item) => kind === 'encounter' && calmRoad() && item.raid !== getEntity(state, 'raid')?.raid?.id;
    const present = (kind, item) => !later(kind, item) && (inLive(item.x, item.y) || rides(kind, item)) && (kind === 'npc' ? Boolean(npcs[item.id]) && (isPresent(npcs[item.id], profile) || practice?.person === item.id) : isPresent(item, profile) && !(back(item) > state.clock.minutes));
    // A game that starts on the hill of the goodbye: Gióng is at his place.
    if (skyNear() && !personOf('giong-hero')) profile.flags['giong.sky'] = true;
    const before = new Set(state.entities.map((e) => e.id));
    syncPeople(state, map, env, present, data.life.people, data.people);
    wayPeople();
    // A person of a chunk that woke after the start is where the day puts the person now.
    const hour = (state.clock.minutes % 1440) / 60;
    for (const e of query(state, 'person')) {
      if (!before.has(e.id) && e.schedule && woken.has(chunkOf(Math.floor(e.schedule.spot.x / 2), Math.floor(e.schedule.spot.z / 2)))) placeBySchedule(e, hour, env);
    }
    woken = new Set();
    tileMap.clearOccupied();
    for (const p of persons()) tileMap.occupy(Math.floor(p.x), Math.floor(p.y), { kind: p.kind, id: p.ref });
    placeGiong();
    updateStays();
    // The friend walks behind the hero.
    const friendId = profile.party[0];
    for (const f of query(state, 'follow')) if (f.id !== `friend:${friendId}`) removeEntity(state, f.id);
    if (friendId && data.figures.figures[friendId] && !getEntity(state, `friend:${friendId}`)) addFriend(state, env, friendId);
    emit({ type: 'hud' });
  }

  function placeHero(x, y) {
    worldCommand(state, { type: 'place', id: 'hero', x: x * 2, z: y * 2 });
    // At once, so that a walk of the same moment starts from here (#236: a child who touched the traps when the raid began ran
    // out on the road and back).
    const p = hero()?.position;
    if (p) Object.assign(p, { x: x * 2, z: y * 2, y: env.groundY(x, y) });
    heroTile = { x: Math.floor(x), y: Math.floor(y) };
    arrivals.clear();
  }

  // The child stands at another place of this land, and the picture comes out of the dark there (#237). facing: radians.
  function stand(x, y, facing = 0) {
    placeHero(x, y);
    hero().position.facing = facing;
    emit({ type: 'dark' });
  }

  // Screens --------------------------------------------------------------------

  // Do this now, or when the open screen closes.
  function queue(fn) {
    pending.push(fn);
    runPending();
  }
  function runPending() {
    if (legend) return;
    while (!screen && pending.length) pending.shift()();
    if (!screen && busy) {
      busy = false;
      worldCommand(state, { type: 'pause', on: false });
      refreshPeople();
      emit({ type: 'busy', on: false });
    }
  }
  // Open a screen: the world waits until the view closes it.
  function openScreen(s, ev) {
    if (!busy) {
      busy = true;
      arrivals.clear();
      worldCommand(state, { type: 'stop', id: 'hero' });
      worldCommand(state, { type: 'pause', on: true });
      emit({ type: 'busy', on: true });
    }
    screen = s;
    if (s.screen === 'dialogue' && ev.speaker) {
      // The figure of the speaker (the speaker "giong" is the boy or the hero).
      const id = [`npc:${ev.speaker}`, `npc:${ev.speaker}-boy`, `npc:${ev.speaker}-hero`].find((x) => getEntity(state, x) && !getEntity(state, x).hidden);
      // Only a scene of the legend (a talk of a task keeps the places of the work: Nghé stood in
      // front of the stream of the traps after the first talk of a practice).
      const gather = data.dialogues.get(s.id)?.scene?.gather;
      if (id && ev.mark === 'legend' && gather) comeToTalk(id, gather.at);
      else if (id && ev.mark === 'legend' && !inLine(id, s)) lineUp(id);
    }
    // A line of the narrator in a talk with a person is about that person (#216: baby Gióng lay behind the crowd).
    const about = ev.speaker && ev.speaker !== 'narrator' ? ev.speaker : s.who;
    if (about) twoFaces(about, s.touch);
    if (s.screen === 'dialogue') makeRoom();
    emit({ type: 'open', screen: s.screen, ...ev });
  }
  // Two faces in each talk (#213): "In each talk the child sees two faces." When the hero hides the person, or
  // the person hides the hero, the hero takes a short step to a side; then both look at each other, a little to
  // the camera (src/core/faces.js).
  let faces = null; // the step to the side: { from, to, t, time, who }
  let rooms = []; // the steps of the others: { id, from, to, t, time }
  function speakerNear(name) {
    const h = hero().position;
    const ids = [`npc:${name}`, `npc:${name}-boy`, `npc:${name}-hero`];
    return query(state, 'person', 'position').filter((e) => !e.hidden && (ids.includes(e.id) || e.person.ref === name || (e.person.kind === 'event' && eventDef(e.person.ref)?.person === name)) && distHb(e.position, h) <= FACES.near)
      .sort((a, b) => distHb(a.position, h) - distHb(b.position, h))[0] ?? null;
  }
  // The size of a figure in a talk: a rider is taller, and a person who lies is low and long.
  const riderOf = (e) => (e.id === 'hero' && e.riding ? { r: 1, h: 3.4 } : e.lie ? { r: 1.6, h: 0.7 } : sizeOf(e));
  const LYING = 1.9; // half blocks: half the length of a person who lies
  // The middle of the body: of a person who lies, the middle of the mat.
  const bodyAt = (e) => (e.lie && getEntity(state, `mat:lie:${e.person?.ref}`)?.position) || e.position;
  // The places of the open works, and the place of the pot of rice, which comes only after the talk (#236: the child stood
  // in the pot).
  function matsHere() {
    const pot = env.places[trialDef('rice')?.places?.pot];
    return [...workRects(state), ...(pot ? [{ x0: pot.x - 2, x1: pot.x + 2, z0: pot.z - 2, z1: pot.z + 2 }] : [])];
  }
  function twoFaces(name, named = []) {
    const h = hero();
    if (!h || raidOn() || legend || growing || h.jump || h.fall || h.sits) return;
    const q = speakerNear(name);
    const size = q && riderOf(q);
    if (!size || q.riding) return;
    endFaces();
    const [a, b] = [{ ...h.position, size: riderOf(h) }, { ...bodyAt(q), size }];
    let to = null;
    const others = named.map((id) => getEntity(state, id)).filter((e) => e?.person && e.position && !e.hidden && e !== q && sizeOf(e)).map((e) => ({ ...e.position, size: sizeOf(e) }));
    if (hidden(a, b, viewAz) > FACES.most || hidesOne(a, others, viewAz)) {
      const rects = matsHere();
      const free = (p) => tileMap.walkable(Math.floor(p.x / 2), Math.floor(p.z / 2)) && !inStairs(p) && !rects.some((r) => p.x > r.x0 - 1 && p.x < r.x1 + 1 && p.z > r.z0 - 1 && p.z < r.z1 + 1)
        && query(state, 'person', 'position').every((e) => e === q || e.hidden || distHb(e.position, p) >= PERSON_BODY) && !solidAt(p);
      const ground = (p) => env.groundY(p.x / 2, p.z / 2);
      to = faceSpot(a, b, viewAz, { free, ground, others }) ?? (hidden(a, b, viewAz) > FACES.most ? faceSpot(a, b, viewAz, { free, ground }) : null);
    }
    const at = to ?? h.position;
    if (!q.lie) q.position.facing = faceTo(q.position, at, viewAz);
    const facing = faceTo(at, q.position, viewAz);
    const time = to ? Math.min(FACES.time, distHb(to, h.position) / FACES.speed) : STEP;
    // The rest of the speed of a walk turned the hero away from the person (#234).
    if (h.motion) Object.assign(h.motion, { vx: 0, vz: 0 });
    faces = { from: { ...h.position }, to: { ...(to ?? h.position), facing }, t: 0, time, who: q.id };
  }
  // No figure of a talk is inside another one, and no figure hides another one (#216: at the start the hero stood
  // in Nghé, and baby Gióng lay in a crowd of four). The hero and the speaker have their places; Nghé and the
  // people near them take a short step to free ground.
  function makeRoom() {
    const h = hero();
    if (!h?.position || legend || growing || h.jump || h.fall || h.sits) return;
    const at = faces?.to ?? h.position;
    const speaker = faces ? getEntity(state, faces.who) : null;
    const figure = (e, p = bodyAt(e)) => ({ id: e.id, x: p.x, y: p.y, z: p.z, facing: p.facing, size: riderOf(e), long: Boolean(e.follow), ...(e.lie ? { body: LYING } : {}) });
    const near = state.entities.filter((e) => e !== h && e !== speaker && (e.person || e.follow) && e.position && !e.hidden && !e.riding && e.id !== h.riding && riderOf(e) && (!raidOn() || e.follow) && !String(e.id).startsWith('mount:')
      && Math.min(distHb(e.position, at), speaker ? distHb(e.position, speaker.position) : Infinity) <= FACES.near);
    // A person who lies, the middle of a gathering, or a person who has a place of a work or of the row of the
    // helpers, stays.
    const stays = (e) => Boolean(e.lie || e.sits || e.id === gatherAt || (e.schedule?.hold && !(e.gathered && !rowOf)));
    const fixed = [figure(h, at), ...(speaker ? [figure(speaker)] : []), ...near.filter(stays).map((e) => figure(e))];
    const moving = near.filter((e) => !stays(e)).sort((a, b) => Boolean(a.follow) - Boolean(b.follow) || distHb(a.position, at) - distHb(b.position, at));
    const rects = workRects(state);
    // A person of a gathering goes only to a good place of the gathering (#209).
    const center = gatherAt ? getEntity(state, gatherAt)?.position : null;
    const good = (p, f) => !center || !getEntity(state, f.id)?.gathered || goodSpot(p, center, f.id, true);
    const loose = (p, f) => tileMap.walkable(Math.floor(p.x / 2), Math.floor(p.z / 2)) && Math.abs(env.groundY(p.x / 2, p.z / 2) - at.y) <= 1 && !inStairs(p)
      && !rects.some((q) => p.x > q.x0 - 1 && p.x < q.x1 + 1 && p.z > q.z0 - 1 && p.z < q.z1 + 1) && !solidAt(p) && !(f.long && bodyIn(state, env, p, p.facing));
    const free = (p, f) => good(p, f) && loose(p, f);
    endRooms();
    rooms = spaceFor(fixed, moving.map((e) => figure(e)), viewAz, { free, loose, ground: (p) => env.groundY(p.x / 2, p.z / 2) }).map((to) => {
      const e = getEntity(state, to.id);
      if (e.gathered) borrow(e, 'gather', { x: to.x, z: to.z });
      else if (e.schedule) e.schedule.scene = { x: to.x, z: to.z, until: state.tick + Math.round(LINE_KEEP / STEP) };
      return { id: to.id, from: { ...e.position }, to, t: 0, time: starting ? STEP : Math.min(FACES.time * 2, distHb(to, e.position) / FACES.speed) };
    });
    if (starting) stepRooms();
    // The view of a person who gets up for the talk (sceneOf) shows the places after these steps.
    if (risen) riseView((e) => (e === h ? at : rooms.find((r) => r.id === e.id)?.to ?? e.position));
  }
  function stepRooms() {
    for (const r of rooms) {
      // Nghé keeps her place to the end of the box: her own step aside, not a step after the hero.
      const pal = getEntity(state, r.id);
      if (pal?.follow && !starting) {
        pal.follow.aside = { x: r.to.x, z: r.to.z, facing: r.from.facing, key: placeKey(hero()) };
        continue;
      }
      if (r.t >= r.time) continue;
      r.t += STEP;
      const k = Math.min(1, r.t / r.time);
      const e = getEntity(state, r.id);
      if (!e?.position) continue;
      const x = r.from.x + (r.to.x - r.from.x) * k;
      const z = r.from.z + (r.to.z - r.from.z) * k;
      Object.assign(e.position, { x, z, y: env.groundY(x / 2, z / 2) });
      if (e.motion) e.motion.speed = k < 1 ? FACES.speed : 0;
    }
  }
  function endRooms() {
    for (const r of rooms) if (r.t < r.time) r.t = r.time - STEP / 2;
    stepRooms();
    rooms = [];
  }
  // Does a thing with a body stand here (a post, a cart, a sack)?
  const solidAt = (p) => query(state, 'solid', 'position').some((e) => !e.hidden && e.id !== 'hero' && !e.follow && !e.person && Math.hypot(e.position.x - p.x, e.position.z - p.z) < (e.solid.r ?? 1) + 1);
  function putHero(p) {
    const h = hero();
    Object.assign(h.position, p);
    const nghe = h.riding ? query(state, 'follow', 'position').find((f) => f.follow.target === 'hero') : null;
    if (nghe) Object.assign(nghe.position, p);
  }
  function stepFaces() {
    if (!faces) return;
    // The person looks at the hero to the end of the box, also when a neighbor pushes a little.
    const q = getEntity(state, faces.who);
    if (q?.position && !q.lie) q.position.facing = faceTo(q.position, faces.to, viewAz);
    if (faces.t >= faces.time) return;
    faces.t += STEP;
    const k = Math.min(1, faces.t / faces.time);
    const { from, to } = faces;
    const x = from.x + (to.x - from.x) * k;
    const z = from.z + (to.z - from.z) * k;
    putHero({ x, z, y: env.groundY(x / 2, z / 2), facing: k < 1 ? Math.atan2(to.x - from.x, to.z - from.z) : to.facing });
    if (hero().motion) hero().motion.speed = k < 1 ? FACES.speed : 0;
  }
  // The box closes before the end of the step: the hero is at the place at once.
  function endFaces() {
    if (faces && faces.t < faces.time) {
      faces.t = faces.time - STEP / 2;
      stepFaces();
    }
    faces = null;
  }
  // The places of a talk stay when another person of it speaks (#209: a new row for each speaker sent the
  // messenger behind the village hall while he talked): a person near the hero has a place already. The
  // people of a gathering have their own places (goodSpot).
  let lined = null; // the talk with a row
  function inLine(id, talk) {
    const had = lined === talk.runner;
    lined = talk.runner;
    return had && distHb(getEntity(state, id).position, hero().position) <= LINE_NEAR;
  }
  // A person who speaks to a gathering from far away comes to it: the mother of Gióng called the child to
  // her house, and she was not on the screen (#209).
  function comeToTalk(id, center) {
    const at = center && getEntity(state, `npc:${center}`)?.position;
    const e = getEntity(state, id);
    if (!at || !hero() || e.gathered || distHb(e.position, hero().position) <= LINE_NEAR) return;
    const q = gatherSpot(at, id);
    if (!q) return;
    const h = hero().position;
    Object.assign(e.position, { x: q.x, y: env.groundY(q.x / 2, q.z / 2), z: q.z, facing: Math.atan2(h.x - q.x, h.z - q.z) });
    dropWay(e);
    came = { id, x: q.x, z: q.z };
  }
  // This person stays there to the end of the talk (#216: in a slow box the mother walked home through the messenger).
  let came = null;
  function stepCame() {
    if (screen?.screen !== 'dialogue') risen = null;
    if (!came) return;
    const e = getEntity(state, came.id);
    if (screen?.screen !== 'dialogue' || !e?.schedule) came = null;
    else if (!((e.schedule.scene?.until ?? 0) > state.tick + 1)) e.schedule.scene = { x: came.x, z: came.z, until: state.tick + 2 };
  }
  // A talk has places (#158: three see-through people stood in one pile while baby Gióng spoke):
  // the speaker stays in the middle, and the hero and the people and animals near the speaker stand
  // side by side for the camera, the hero next to the speaker, each on a free spot.
  const LINE_NEAR = 14; // half blocks from the speaker
  const LINE_GAP = 0.8; // half blocks between two figures, as the camera sees them
  const LINE_KEEP = 30; // seconds that a person keeps the place of the talk
  function lineUp(speakerId) {
    const sp = getEntity(state, speakerId);
    const h = hero();
    if (!sp?.position || sp.hidden || !h || raidOn() || mentoring.activeKey()) return;
    if (distHb(sp.position, h.position) > LINE_NEAR) return;
    const right = { x: Math.cos(viewAz), z: -Math.sin(viewAz) };
    // The width of a figure on the screen: its body seen at the angle of the camera (a box seen
    // across its corner is about 1.45 times as wide).
    const width = (e) => (sizeOf(e)?.r ?? 0.55) * 4 * 1.45;
    const offOf = (e) => (e.position.x - sp.position.x) * right.x + (e.position.z - sp.position.z) * right.z;
    // The hero stays where the hero is (a talk can walk the hero to its work); the others stand on
    // the other side of the speaker, or beyond the hero.
    const heroSide = offOf(h) >= 0 ? 1 : -1;
    const reach = { [heroSide]: Math.max(width(sp) / 2, Math.abs(offOf(h)) + width(h) / 2), [-heroSide]: width(sp) / 2 };
    // A free spot, never on a place of a task (a tap there chooses the place, not Nghé).
    const rects = workRects(state);
    const free = (q) => tileMap.walkable(Math.floor(q.x / 2), Math.floor(q.z / 2)) && !rects.some((r) => q.x > r.x0 - 1 && q.x < r.x1 + 1 && q.z > r.z0 - 1 && q.z < r.z1 + 1);
    // Nghé stands right beside the hero, on the side away from the speaker (she follows the hero).
    const nghe = query(state, 'follow').find((f) => f.follow.target === 'hero' && f.position && !f.hidden);
    if (nghe) {
      const off = width(h) / 2 + LINE_GAP + width(nghe) / 2;
      for (const s of [heroSide, -heroSide]) {
        const q = { x: h.position.x + right.x * off * s, z: h.position.z + right.z * off * s };
        if (!free(q)) continue;
        Object.assign(nghe.position, { x: q.x, z: q.z });
        if (s === heroSide) reach[heroSide] = Math.max(reach[heroSide], Math.abs(offOf(nghe)) + width(nghe) / 2);
        break;
      }
    }
    const near = state.entities.filter((e) => e !== sp && e !== h && e.person && e.position && !e.hidden && sizeOf(e) && !e.riding && e.id !== 'mount:giong-hero' && distHb(e.position, sp.position) <= LINE_NEAR)
      .sort((a, b) => distHb(a.position, sp.position) - distHb(b.position, sp.position));
    let side = -heroSide;
    for (const e of near) {
      let placed = false;
      // Nghé stands next to the hero (she follows the hero, #146).
      const sides = e.follow ? [heroSide, -heroSide] : [side, -side];
      for (const s of sides) {
        const toCam = { x: Math.sin(viewAz), z: Math.cos(viewAz) };
        for (let k = 0; k < 15 && !placed; k += 1) {
          const more = Math.floor(k / 3);
          const depth = [0, -1.5, 1.5][k % 3];
          const off = reach[s] + LINE_GAP + more + width(e) / 2;
          const q = { x: sp.position.x + right.x * off * s + toCam.x * depth, z: sp.position.z + right.z * off * s + toCam.z * depth };
          if (!free(q)) continue;
          reach[s] = off + width(e) / 2;
          if (e.schedule) e.schedule.scene = { x: q.x, z: q.z, until: state.tick + Math.round(LINE_KEEP / STEP) };
          Object.assign(e.position, { x: q.x, z: q.z });
          placed = true;
        }
        if (placed) break;
      }
      if (!e.follow) side = -side;
    }
  }

  function closeScreen() {
    if (!screen) return;
    const s = screen;
    screen = null;
    endFaces();
    endRooms();
    emit({ type: 'close', screen: s.screen });
    if (s.runner) shown202.lineEnd();
    if (s.named) showNames(s, null, []);
    runPending();
  }

  // A talk: one open event for each line. The effects of a line run when the line shows.
  // The talks that the child heard in this visit (#49): a talk of a goal opens by itself one
  // time; after that, it opens only after a tap on the person (see the candidates of the button).
  const heard = new Set();
  // The words of the greeting of a person: of its kind, else of its age (#174: Gióng has no
  // greeting, and a talk with him in a practice said nothing).
  const greetWords = (npc) => GREETS[data.npcs.npcs[npc]?.greet] ?? (data.npcs.npcs[npc]?.child ? GREETS.child : GREETS.grown);
  // npc: the person of the talk. A talk with no line left for now (all its lines are said, and
  // their conditions are past) gives the greeting of the person, so that a talk on the button
  // always says a line (#150, #174: the robot pressed the talk of Gióng and nothing came).
  // After the title, each person of the village says one line about the yellow band of the child, at the
  // first talk (#209: bà said her old line in the morning, and a girl said "She didn't see my ribbon!").
  function bandLine(npc) {
    const key = `band.${npc}`;
    if (!BAND_PEOPLE.includes(npc) || !profile.hero.band || !daysOpen(profile.flags) || practice || profile.flags[key]) return;
    profile.flags[key] = true;
    say(key, {}, null, npc);
  }
  function talk(id, npc = null) {
    if (!id) return;
    bandLine(npc);
    // A talk that opens before the walk to its place ends (a press on the person) does not open again.
    if (comeTalk?.id === id) dropCome();
    heard.add(id);
    noteKey(`talk:${id}`);
    queue(() => {
      const def = data.dialogues.get(id);
      if (!def) return;
      if (def.scene) sceneOf(def.scene);
      laterLines = def.during ? { id, who: view0(def), left: def.during.map((x) => ({ ...x, seen: 0 })) } : null;
      const d = { screen: 'dialogue', id, who: npc, runner: createDialogue(def, cond()), opens: [] };
      const view = d.runner.view();
      showLine(d, view);
      const words = !view && npc ? greetWords(npc) : null;
      if (words) emit({ type: 'open', screen: 'callout', id: `npc:${npc}`, textKey: words[state.tick % words.length], params: { name: profile.hero.name } });
    });
  }
  // The lines of a talk that come during the work, each one at the moment when it helps (#216: five or six boxes
  // came before the first act, "So much talk"). during: [{ on, n, zone, grade, textKey, names }] in the talk. on:
  // 'put' (the n-th thing on a zone), 'kind' (each kind of leaf is in the basket, and the healer said the count),
  // 'skill' (the n-th try), 'hold' (the first thing in the hands), or 'still' (no act for STILL_WAIT seconds after the
  // box: the child who knows what to do never hears it, #241).
  // grade: { min, max }.
  let laterLines = null;
  const view0 = (def) => Object.values(def.nodes).find((n) => n.speaker && n.speaker !== 'narrator')?.speaker ?? null;
  function laterLine(kind, ev = null) {
    if (!laterLines || raidOn()) return;
    const g = Number(profile.grade ?? 1);
    for (const x of laterLines.left) {
      if (x.on !== kind || (x.zone && ev?.zone !== x.zone)) continue;
      x.seen += 1;
      if (x.seen < (x.n ?? 1)) continue;
      laterLines.left = laterLines.left.filter((y) => y !== x);
      if (g < (x.grade?.min ?? -1) || g > (x.grade?.max ?? 12)) continue;
      const who = speakerNear(laterLines.who) ?? getEntity(state, `npc:${laterLines.who}`);
      if (!who || who.hidden) continue;
      const line = levelLine(laterLines.who, x.textKey);
      emit({ type: 'open', screen: 'callout', id: who.id, textKey: line.key, params: { ...trialWords(laterLines.who) } });
      // A line of a level with no things of its own keeps the things of the talk, and a bed is a place with no rect (#241: the
      // three beds had no light).
      const names = (line.names?.length ? line.names : x.names ?? []).map((n) => n.id ?? n).filter((id) => getEntity(state, id));
      // The things of the line bob or glow; they have no red circle, because the line only names them (#210).
      cue = names;
      emit({ type: 'cue', ids: [], spots: names.map((id) => getEntity(state, id)).filter((e) => e.zone).map((e) => spotOf(e.zone)), rings: [], bobs: names.filter((id) => !getEntity(state, id).zone) });
      return;
    }
  }
  // First the count, then the next step (#236: "Xong thì cháu chạm vào bà" came after two bunches of three). It
  // comes when each kind has a bunch (#237: after two of three kinds the child gave the basket, and the leaves came out),
  // and it does not say if a number is right.
  const KIND_WAIT = 2; // seconds after the count
  const STILL_WAIT = 5; // seconds
  let stillAt = { deeds: 0, tick: 0 }; // the last act
  const ONE_KIND = 5; // bunches of one kind and another part is empty: she says which one, and never "done"
  let kindAt = 0;
  function stepLater() {
    if (screen || busy || stillAt.deeds !== deeds || walking()) stillAt = { deeds, tick: state.tick };
    if (!laterLines?.left.length || screen || busy) return;
    if ((state.tick - stillAt.tick) * STEP >= STILL_WAIT) laterLine('still');
    if (holding()) laterLine('hold');
    if (kindAt && state.tick >= kindAt) {
      kindAt = 0;
      const empty = emptyPart();
      if (empty) sayEmpty(empty);
      else laterLine('kind', { zone: 'basket' });
    }
  }
  // The scene of a talk (scene: { up, beside }, #113: "Gióng talks!! … But Gióng is not here with
  // us, only his picture in the box."): the person who speaks gets up and stands beside the other
  // person, facing the hero, and the view shows them both with the hero.
  // A person who takes a place at once has no way any more (#209: each person of the gathering went back
  // along the old way, one step in each line).
  const dropWay = (e) => {
    delete e.route;
    delete e.schedule?.way;
    delete e.schedule?.wayTo;
    delete e.schedule?.scene;
  };
  function sceneOf(scene) {
    // A gathering (scene: { gather: { at, people } }, #113: "Dân làng kéo đến nghe." and the people
    // stood far away in a play): the people stand around the person at once, and after the talk
    // they walk back to their day.
    if (scene.gather) {
      gatherFor(scene.gather, { now: true });
      const center = getEntity(state, `npc:${scene.gather.at}`);
      const near = scene.gather.people.map((id) => getEntity(state, `npc:${id}`)).filter((e) => e?.gathered);
      if (center && hero()) emit({ type: 'workView', key: `scene-${scene.gather.at}`, points: [center, ...near, hero()].map((e) => ({ ...e.position })), sight: [{ ...center.position }] });
    }
    if (!scene.up) return;
    const up = getEntity(state, `npc:${scene.up}`);
    const by = getEntity(state, `npc:${scene.beside}`);
    const h = hero();
    if (!up || !by || !h) return;
    const dx = h.position.x - by.position.x;
    const dz = h.position.z - by.position.z;
    const n = Math.hypot(dx, dz) || 1;
    // A step to the side of the other person, across the way to the hero: on open ground, else on the other side, or
    // a little before or behind it (#236: Gióng stood up in the wall).
    const sides = [1, -1, 0.7, -0.7, 0.4, -0.4].map((k) => ({ x: by.position.x - (dz / n) * 2 * k - (dx / n) * 2 * Math.sqrt(1 - k * k), z: by.position.z + (dx / n) * 2 * k - (dz / n) * 2 * Math.sqrt(1 - k * k) }));
    const { x, z } = sides.find((q) => tileMap.walkable(Math.floor(q.x / 2), Math.floor(q.z / 2))) ?? sides[0];
    Object.assign(up.position, { x, y: env.groundY(x / 2, z / 2), z, facing: Math.atan2(h.position.x - x, h.position.z - z) });
    dropWay(up);
    delete up.lie;
    delete up.hidden;
    if (up.schedule) up.schedule.spot = { x, z };
    risen = scene;
    riseView();
  }
  function riseView(at = (e) => e.position) {
    const [up, by] = [risen.up, risen.beside].map((id) => getEntity(state, `npc:${id}`));
    if (up && by) emit({ type: 'workView', key: `scene-${risen.up}`, points: [up, by, hero()].map((e) => ({ ...at(e) })), sight: [{ ...at(up) }] });
  }
  // The people who lie on a mat until a flag (lie: { unless }, #113: "Bé Gióng nằm im" came, and he
  // stood): at the spot of the day, on a mat under them. A person who gets up for a talk (sceneOf) stands to its end.
  let risen = null;
  const LIE_TURN = 0.7; // radians: the face of a person who lies, from the camera
  const LIE_LONG = 2.8; // half blocks: a child who lies
  function stepLie() {
    for (const p of persons()) {
      if (p.kind !== 'npc') continue;
      const def = data.npcs.npcs[p.ref]?.lie;
      if (!def) continue;
      const e = getEntity(state, p.entity);
      const mat = `mat:lie:${p.ref}`;
      const still = Math.hypot(e?.motion?.vx ?? 0, e?.motion?.vz ?? 0) < 0.05 && !e?.route;
      const lie = Boolean(e && !e.hidden && still && !profile.flags?.[def.unless] && !e.schedule?.hold && risen?.up !== p.ref);
      if (lie) {
        e.lie = true;
        // The person turns the eyes to the hero, but never away from the child who looks at the screen (#216:
        // "đôi mắt to tròn", and the face was on the other side). The mat lies under the body (the body lies to
        // the left of the facing, LIE_LONG half blocks long).
        const h = hero().position;
        const d = Math.atan2(h.x - e.position.x, h.z - e.position.z) - viewAz;
        const f = viewAz + Math.max(-LIE_TURN, Math.min(LIE_TURN, Math.atan2(Math.sin(d), Math.cos(d))));
        e.position.facing = f;
        const at = { x: e.position.x - (LIE_LONG / 2) * Math.cos(f), y: e.position.y, z: e.position.z + (LIE_LONG / 2) * Math.sin(f), facing: f };
        const m = getEntity(state, mat);
        if (m) m.position = at;
        else addEntity(state, { id: mat, keep: true, position: at, look: 'sleep-mat' });
      } else {
        if (e?.lie) delete e.lie;
        if (getEntity(state, mat)) removeEntity(state, mat);
      }
    }
  }
  function takeEffects(d) {
    const { commands, changes } = applyEffects(profile, d.runner.takeEffects(), { maxParty: data.game.party.max });
    for (const c of commands) {
      if (c.sound) emit({ type: 'sound', sound: c.sound });
      if (c.open) d.opens.push(c);
    }
    if (changes.flags.length || Object.keys(changes.items).length || changes.friends.length) save('dialogue');
  }
  function showLine(d, view) {
    takeEffects(d);
    // A task that its line starts at once: the next lines name its things (#62).
    const atOnce = d.opens.filter((c) => c.now && c.open === 'trial');
    if (atOnce.length) {
      d.opens = d.opens.filter((c) => !atOnce.includes(c));
      for (const c of atOnce) openCommand(c);
    }
    // A screen that the child fills in (the name of Nghé), or a screen with "now" (the test of the
    // messenger in the middle of his talk, #134), opens at once, and the talk goes on only when the
    // child closes it (#37). The other screens of a talk open at its end.
    const atOnceScreen = (c) => INPUT_SCREENS.has(c.open) || (c.now && c.open !== 'trial');
    const now = view ? d.opens.filter(atOnceScreen) : [];
    if (now.length) {
      d.opens = d.opens.filter((c) => !atOnceScreen(c));
      pending.unshift(...now.map((c) => () => openCommand(c)), () => showLine(d, view));
      if (screen === d) closeScreen();
      else runPending();
      return;
    }
    if (!view) {
      // The end of the talk: then the screens that it asked for, one after the other.
      pending.unshift(...d.opens.map((c) => () => openCommand(c)));
      if (screen === d) closeScreen();
      else runPending();
      return;
    }
    const line = levelLine(view.speaker, view.textKey);
    openScreen(d, { id: d.id, mark: view.mark, speaker: view.speaker, mood: view.mood ?? 'calm', textKey: line.key, params: { ...trialWords(view.speaker), ...view.params }, choices: view.choices.map((c) => c.textKey), choiceIcons: view.choices.map((c) => c.icon ?? null), calling: view.calling, word: line.word ?? view.word, faces: view.faces, ...(view.marks ? { marks: true } : {}) });
    const names = line.names ?? view.names ?? [];
    // What a finger can touch now: the things of this line and of the lines before it (#208).
    d.touch = [...new Set([...(d.touch ?? []), ...names.map((n) => n.id ?? n)])];
    d.marks = view.marks;
    shown202.line(view.speaker, names.map((n) => n.id ?? n));
    showNames(d, view.speaker, line.names ?? view.names);
  }
  const STEED_ENDS = [[-3, 0], [-3, 4], [5, 0], [6.5, 6]]; // half blocks: [along the horse, up]
  // The two ends of a place: the ends of a gap of the bridge, or the middles of the short sides of
  // a rect.
  function endsOf(e) {
    const z = e.zone;
    if (z?.rule === 'span') return [z.from, z.from + z.gap].map((v) => ({ x: z.lane, y: e.position.y, z: v }));
    const r = z?.rect;
    if (!r) return [{ ...e.position }];
    const y = z.y ?? e.position.y;
    if (r.x1 - r.x0 >= r.z1 - r.z0) return [{ x: r.x0, y, z: (r.z0 + r.z1) / 2 }, { x: r.x1, y, z: (r.z0 + r.z1) / 2 }];
    return [{ x: (r.x0 + r.x1) / 2, y, z: r.z0 }, { x: (r.x0 + r.x1) / 2, y, z: r.z1 }];
  }
  // A person points at the near end first, and then at the far end.
  function pointAtEnds(who, ends) {
    const p = who.position;
    const [a, b] = [...ends].sort((u, v) => Math.hypot(u.x - p.x, u.z - p.z) - Math.hypot(v.x - p.x, v.z - p.z));
    who.gesture = { act: 'point', x: a.x, z: a.z, t: 1.8, ...(b ? { then: { act: 'point', x: b.x, z: b.z, t: 2.2 } } : {}) };
  }
  // The things that a line names (#62): the person points at the first one, the view makes them
  // glow (a place glows as a rim on the ground) and shows them with the person above the talk box.
  // A line with no names after a line with names ends the glow, and so does the end of the talk.
  const TALKER_NEAR = 12; // half blocks from the hero
  const NAME_PAD = 2.5; // half blocks around a thing that a line names, in the frame
  function showNames(d, speaker, list = []) {
    // The water of the last line goes back down.
    if (d.risen) {
      const water = getEntity(state, d.risen);
      if (water?.look === 'tide-1') water.look = 'tide-0';
      d.risen = null;
    }
    const named = list.map((n) => ({ ...n, e: getEntity(state, n.id) })).filter((n) => n.e?.position);
    const things = named.map((n) => n.e);
    if (!things.length && !d.named) return;
    d.named = things.length > 0;
    d.namedIds = things.map((e) => e.id);
    if (d.named) setCue([]);
    const rise = named.find((n) => n.act === 'rise' && n.e.look === 'tide-0');
    if (rise) {
      rise.e.look = 'tide-1';
      d.risen = rise.e.id;
    }
    const person = speaker ? getEntity(state, `npc:${speaker}`) : null;
    // A place with the act "ends": the person points at one end of it, and then at the other end
    // (#85: the two ends of the gap of the bridge).
    const ends = named.find((n) => n.act === 'ends');
    if (person && ends) pointAtEnds(person, endsOf(ends.e));
    else if (person && things.length) person.gesture = { act: 'point', x: things[0].position.x, z: things[0].position.z, t: 3 };
    // A place: the corners of its rect, so that all of it is in view.
    const pointsOf = (e) => {
      const r = e.zone?.rect;
      // A row of the guess: from end to end, and its foot on the bank (#90).
      if (e.guess?.len) return [{ ...e.position }, { ...e.position, z: e.position.z + e.guess.len }, ...(e.guess.foot ? [{ ...e.position, ...e.guess.foot }] : [])];
      // A thing: a margin of NAME_PAD around it, so that a tall thing (the float) is not cut at the
      // edge of the frame (#97). A long thing (a stem, a piece of a stem) lies from its point along
      // its facing: both of its ends are in the frame (#98: the stem went out of the frame).
      if (!r) {
        const len = Number(/^(?:piece|stem)-(\d+)$/.exec(e.look ?? '')?.[1] ?? 0);
        const f = e.position.facing ?? 0;
        // The iron horse: from the tail to the head, and up to the ears (#202: the head was under the top bar).
        if (e.look === 'iron-steed') return STEED_ENDS.map(([d, up]) => ({ ...e.position, x: e.position.x + Math.sin(f) * d, y: (e.position.y ?? 0) + up, z: e.position.z + Math.cos(f) * d }));
        const ends = [{ ...e.position }, ...(len ? [{ ...e.position, x: e.position.x + Math.sin(f) * len, z: e.position.z + Math.cos(f) * len }] : [])];
        return ends.flatMap((p) => [[0, 0], [NAME_PAD, 0], [-NAME_PAD, 0], [0, NAME_PAD], [0, -NAME_PAD]].map(([dx, dz]) => ({ ...p, x: p.x + dx, z: p.z + dz })));
      }
      return [[r.x0, r.z0], [r.x1, r.z0], [r.x0, r.z1], [r.x1, r.z1]].map(([x, z]) => ({ x, y: e.zone.y, z }));
    };
    const places = things.filter((e) => e.zone);
    // The sign of a named place glows too (#108: "She says 'đây là', but I don't see WHICH plant").
    const signs = places.flatMap((z) => query(state, 'position').filter((x) => x.id.startsWith('sign:') && x.id.endsWith(`:${z.zone.id}`)).map((x) => x.id));
    if (things.length) clearNamed(things);
    emit({
      type: 'names',
      things: d.namedIds,
      ids: [...named.filter((n) => !n.e.zone && n.act !== 'seq').map((n) => n.e.id), ...signs],
      spots: places.map((e) => spotOf(e.zone)),
      bobs: named.filter((n) => n.act === 'bob').map((n) => n.e.id),
      // The things with the act "seq" glow one after another (#85: the rows of the guess).
      seq: named.filter((n) => n.act === 'seq').map((n) => n.e.id),
      // The person is in the frame only near the hero: a person far on the other side pushed the named pile out of
      // the view of a phone.
      points: things.length ? [...things.flatMap(pointsOf), ...(person?.position && distHb(person.position, hero().position) <= TALKER_NEAR ? [{ ...person.position }] : [])] : [],
    });
  }
  // One line of text (a sign, a ferry, a thing that the hero found, a note with a seal, a line of
  // a person in a raid).
  // names: the ids of the things that the line names: they glow, and the view shows them (#202).
  // touch: more things that the line asks the child to touch (a place of a raid: raid:gate, raid:spot).
  function say(textKey, params = {}, mark = null, speaker = 'narrator', names = [], touch = []) {
    queue(() => {
      const s = { screen: 'say', touch: [...names, ...touch] };
      openScreen(s, { speaker, textKey, params, ...(mark ? { mark } : {}) });
      if (names.length) showNames(s, null, names.map((id) => ({ id })));
    });
  }
  // Does the target of a tap touch a thing that the open box names (#208: "He said touch, I touch, touch,
  // touch, and nothing! Why?")? A place counts with all that lies in it. A line about the stars and the
  // ground (marks) takes each tap.
  function touches(target) {
    if (!target || !(screen?.screen === 'dialogue' || screen?.screen === 'say') || screen.runner?.view()?.choices?.length) return false;
    if (tappedRow(target)) return true;
    if (screen.marks) return true;
    const list = screen.touch ?? [];
    if (!list.length) return false;
    const id = target.thing ?? target.pet ?? target.person ?? target.animal ?? null;
    const e = id ? getEntity(state, id) : null;
    const g = target.guess;
    const mine = [id, e?.item?.zone && `zone:${e.item.zone}`, g && `guess:${g.zone}:${g.n}`, target.raid && `raid:${target.raid.what}`];
    if (list.some((x) => mine.includes(x))) return true;
    const p = target.ground ? { x: target.ground.x * 2, z: target.ground.y * 2 } : e?.item ? e.position : null;
    return Boolean(p) && list.some((x) => {
      const z = getEntity(state, x);
      const r = z?.zone?.rect;
      if (r) return p.x >= r.x0 && p.x <= r.x1 && p.z >= r.z0 && p.z <= r.z1;
      return Boolean(z?.zone && z.position) && distHb(p, z.position) <= TOUCH_NEAR;
    });
  }
  // The row of the guess under a tap, while the talk of the bridge is open (#210): each of its lines takes it.
  const tappedRow = (target) => (screen?.id === 'bridge.start' && target?.guess ? getEntity(state, `guess:${target.guess.zone}:${target.guess.n}`) : null);
  const TOUCH_NEAR = 2.5; // half blocks from the middle of a named heap
  // A tap on a named thing closes the line. After the last line the act of the tap comes at once; before
  // it, the next line shows, and the act comes at the end of the talk.
  function touchLine(cmd) {
    const s = screen;
    // A row of the guess ends the talk of the bridge: the child did what the talk is for.
    if (tappedRow(cmd.target)) {
      closeScreen();
      return true;
    }
    if (s.runner) showLine(s, s.runner.next(null));
    else closeScreen();
    if (!busy) return true;
    if (screen === s && !cmd.target?.person) s.after = cmd;
    return false;
  }
  // A screen of a story effect ({ open: 'worldmap' }, Văn Miếu, a trial).
  function openCommand(c) {
    // A choice of a story (#224): the farewell of Gióng, or the boat to another land.
    if (stories.open(c)) return;
    // The smith shows what the fire does to iron (#200), and then he says the work.
    if (c.open === 'forge-show') {
      queue(() => startForgeShow(() => talk(c.id, 'smith')));
      return;
    }
    // A raid again from the elder (#93): the raid starts at its wall.
    if (c.open === 'raid') {
      startRaid(c.id);
      return;
    }
    // A trial is work in the village: its things lie in the world, and no screen opens.
    if (c.open === 'trial') {
      if (dayJob !== c.id) startTrial(c.id);
      dayJob = null;
      return;
    }
    // The planting of Xóm Ruộng: a set of plots (docs/PLANTING.md).
    if (c.open === 'planting') {
      if (enoughToday('planting')) return;
      planting.start();
      return;
    }
    // The ducks, the fish traps, or the drum dance (docs/HAMLET.md).
    if (c.open === 'ducks' || c.open === 'traps' || c.open === 'drum') {
      if (enoughToday(c.open)) return;
      hamlet.start(c.open);
      return;
    }
    // Tết in the yard (#223): the child goes to bà, or on to the next part, or the choice is for the open work.
    if (c.open === 'tet-visit') {
      visitTo('tet');
      return;
    }
    if (c.open === 'tet-go' || c.open === 'tet-later' || c.open === 'tet-again') {
      works.event({ type: 'choice', open: c.open });
      return;
    }
    // The choice at the end of a set of a practice: stay and play on, or go back.
    if (c.open === 'practice-stay' || c.open === 'practice-back') {
      practiceChoice(c.open === 'practice-stay');
      return;
    }
    // The touch on Nghé of a new child (#241): she hops and calls, and then she gets her name.
    if (c.open === 'nameFriend') {
      const friend = getEntity(state, `friend:${c.id}`);
      if (friend) friend.cheer = { t: 0, hops: 1, wave: false, hop: CHEER.hop };
      if (c.id === 'nghe') {
        emit({ type: 'sound', sound: 'moo' });
        // The child touched her: after the talk the button is her ride.
        if (friend) chosen = { id: friend.id, along: null };
      }
    }
    syncSave();
    openScreen({ screen: c.open, cmd: c }, { cmd: c });
  }

  // The Five Trials (data/trials.json and src/core/world/systems/work.js) --------------------

  const trialDef = (id) => data.trials?.trials.find((t) => t.id === id) ?? null;
  // The level of a task for this child: the grade, one step up or down with P(L) of its skill (#101).
  const entryOf = (skill) => {
    try {
      return skill ? learner()?.entry?.(skill) ?? null : null;
    } catch {
      return null;
    }
  };
  const trialLevelOf = (def, base = levelFor(data.trials, profile.grade)) => trialLevel(def, base, entryOf, data.trials);
  const trialZone = (id) => getEntity(state, `zone:trial-${id}`);
  // The numbers of the trials at the level of the child, as words for the talks (num.<n>): the
  // rods of a bundle, the ore of the forge, the herbs of each kind, and the sticks of the stem.
  function trialWords(speaker = null) {
    const out = {};
    if (!data.trials) return out;
    const num = (n) => ({ key: `num.${n}` });
    for (const def of data.trials.trials) {
      const at = trialZone(def.id)?.zone;
      const t = taskOf(def, at?.level ?? (practice?.trial === def.id ? practice.level : trialLevelOf(def)), at?.vary);
      if (def.task === 'bundle') {
        out.bundle = num(t.bundle);
        // The numbers of the rods of the level (#101).
        const plan = def.npc === speaker ? trialZone(def.id)?.zone.plan : null;
        if (plan?.g) Object.assign(out, { n: num(plan.n), g: num(plan.g) });
        if (plan?.form === 'share') Object.assign(out, { n: num(plan.n), k: num(plan.k) });
        if (plan?.form === 'decimal') out.x = decimalWords(plan.x);
      }
      if (def.task === 'forge') {
        out.ore = num(t.ore);
        // The pieces of the level (#102).
        if (t.pieces) out.pieces = num(t.pieces);
      }
      if (def.task === 'basket') {
        out.each = num(t.each ?? 0);
        // The numbers of the basket of the level (#101): the recipe, the doses, and the bunches.
        const plan = def.npc === speaker ? trialZone(def.id)?.zone.plan : null;
        if (plan?.recipe) Object.assign(out, { a: num(plan.recipe[def.kinds[0]]), b: num(plan.recipe[def.kinds[1]]), c: num(plan.recipe[def.kinds[2]]), k: num(plan.doses) });
        if (plan?.n) out.n = num(plan.n);
      }
      if (def.task === 'stakes') {
        // The numbers of the row of the level (#102): k poles, or x poles and a half.
        const plan = def.npc === speaker ? trialZone(def.id)?.zone.plan : null;
        if (plan?.k) out.k = num(plan.k);
        if (plan?.halves) out.x = { key: `fisher.poles.${plan.halves}` };
      }
      if (def.task === 'cut') {
        out.parts = num(t.parts);
        // The part of the stem of the level (#102).
        const plan = def.npc === speaker ? trialZone(def.id)?.zone.plan : null;
        if (plan?.b) out.part = fracWord(plan.a, plan.b);
      }
      if (def.task === 'slash') out.staffs = num(t.parts);
      if (def.task === 'horse') out.lumps = num(t.ore);
    }
    return out;
  }
  // The line of a talk of a task at the level of the child (#101): a level can have its own line
  // for a line of the talk (talk in data/trials.json), and its own things to name ({ key, names },
  // #102). Return { key, names } (names: null keeps the names of the talk).
  function levelLine(speaker, key) {
    const def = data.trials?.trials.find((t) => t.npc === speaker && t.kind !== 'task');
    if (!def) return { key, names: null };
    const z = trialZone(def.id)?.zone;
    const level = z?.level ?? (practice?.trial === def.id ? practice.level : trialLevelOf(def));
    const line = taskOf(def, level).talk?.[key] ?? key;
    // A line of a level can have the card of a word (#178: "thang" with the first line that uses it).
    return typeof line === 'string' ? { key: line, names: null } : { key: line.key, names: (line.names ?? []).map((n) => (typeof n === 'string' ? { id: n } : n)), word: line.word ?? null };
  }
  // The stand point beside a rect of work (half blocks), or the stand itself when it is not in front
  // of the work. The camera is toward (sin, cos) of viewAz; the side of the view is (cos, -sin).
  const SIDE_OUT = 0.8; // half blocks out of the side of the rect, as the camera sees it
  // Does a walk from a point (half blocks) reach each place of a task: its places with a rect, and
  // its heaps and piles (#95: the step aside at the mat went to a cell next to the teacher from
  // which no tap could walk)? A cell with no open cell next to it is no point.
  function wayBack(p, task) {
    const paths = pathMap();
    const from = { x: Math.floor(p.x / 2), y: Math.floor(p.z / 2) };
    if (!tileMap.walkable(from.x, from.y)) return false;
    if (![[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => paths.open(from.x + dx, from.y + dy))) return false;
    const places = query(state, 'zone').filter((z) => z.zone.task === task && z.position && (z.zone.rect || z.zone.rule === 'heap' || z.zone.rule === 'pile'));
    return places.every((z) => {
      const t = z.zone.rect ? nearestPoint(z, p) : z.position;
      if (Math.hypot(t.x - p.x, t.z - p.z) <= REACH) return true;
      return Boolean(pathToward(paths, from, { x: Math.floor(t.x / 2), y: Math.floor(t.z / 2) }));
    });
  }
  // fits: may the hero stand at this point? Else he goes to the other side, or he stays.
  const STAND_OFF = 0.95; // half blocks: the body of the hero beside a solid thing
  function besideWork(stand, r, task = null, fits = () => true) {
    const cx = Math.sin(viewAz);
    const cz = Math.cos(viewAz);
    const mid = { x: (r.x0 + r.x1) / 2, z: (r.z0 + r.z1) / 2 };
    const half = (Math.abs(cz) * (r.x1 - r.x0) + Math.abs(cx) * (r.z1 - r.z0)) / 2;
    const sideOf = (p) => (p.x - mid.x) * cz - (p.z - mid.z) * cx;
    const along = (stand.x - mid.x) * cx + (stand.z - mid.z) * cz;
    if (along <= 0 || Math.abs(sideOf(stand)) >= half) return stand;
    // The large mat (#241): at the side of its heap, so that the arm comes to each stick from there, in each view.
    const heap = zoneOf('rods');
    const h = heap?.zone.over && r === zoneOf('mat')?.zone.rect ? nearestPoint(heap, mid) : hero()?.position;
    const k = Math.sign((h ? sideOf(h) : 0) || sideOf(stand)) || 1;
    // Never in a solid thing of the work (#241: after a turn of the view this place was in the heap of the rods, the hero
    // went to and fro before the heap without end, and no press came to the mat): then a little farther from the camera.
    const solids = query(state, 'solid').map((q) => q.solid.rect).filter(Boolean);
    const open = (p) => solids.every((b) => p.x < b.x0 - STAND_OFF || p.x > b.x1 + STAND_OFF || p.z < b.z0 - STAND_OFF || p.z > b.z1 + STAND_OFF);
    for (const s of [k, -k]) {
      for (let back = 0; back <= half; back += 1) {
        const p = { x: mid.x + s * cz * (half + SIDE_OUT) - back * cx, z: mid.z - s * cx * (half + SIDE_OUT) - back * cz };
        if (open(p) && tileMap.walkable(Math.floor(p.x / 2), Math.floor(p.z / 2)) && (!task || wayBack(p, task)) && fits(p)) return p;
      }
    }
    return stand;
  }
  // The table of the teacher (grade 5): the hero stands around it, near the heap, and never between it
  // and the camera or on it. In front, he covered half of the bundles and the rods that the child
  // counts there (#9). From there he reaches the heap and the table with no walk.
  function besideTable(stand, r, task) {
    const cx = Math.sin(viewAz);
    const cz = Math.cos(viewAz);
    const mid = { x: (r.x0 + r.x1) / 2, z: (r.z0 + r.z1) / 2 };
    const half = (Math.abs(cz) * (r.x1 - r.x0) + Math.abs(cx) * (r.z1 - r.z0)) / 2;
    const free = (p) => {
      if (p.x > r.x0 && p.x < r.x1 && p.z > r.z0 && p.z < r.z1) return false;
      const side = (p.x - mid.x) * cz - (p.z - mid.z) * cx;
      return (p.x - mid.x) * cx + (p.z - mid.z) * cz <= 0 || Math.abs(side) >= half + SIDE_OUT / 2;
    };
    if (free(stand)) return stand;
    const heap = query(state, 'zone').find((z) => z.zone.task === task && z.zone.rule === 'heap');
    const things = (heap?.zone.items ?? []).map((id) => getEntity(state, id)?.position).filter(Boolean);
    const xs = [r.x0 - SIDE_OUT, mid.x, r.x1 + SIDE_OUT];
    const zs = [r.z0 - SIDE_OUT, mid.z, r.z1 + SIDE_OUT];
    const spots = xs.flatMap((x) => zs.map((z) => ({ x, z })))
      .filter((p) => free(p) && tileMap.walkable(Math.floor(p.x / 2), Math.floor(p.z / 2)) && things.every((q) => distHb(p, q) > 1) && wayBack(p, task));
    if (!spots.length) return besideWork(stand, r, task);
    const to = heap?.position ?? stand;
    return spots.reduce((a, b) => (distHb(b, to) < distHb(a, to) ? b : a));
  }
  // The stand point at the anvil (half blocks): beside it on the screen, as the view is now, and a
  // little away from the camera. In front, his body covered the iron (#70, #76); behind, his feet
  // showed on the red iron through the pale anvil (#197).
  const ANVIL_SIDE = 3; // half blocks from the anvil to the side
  const ANVIL_AWAY = 0.8; // half blocks away from the camera
  const ANVIL_FREE = 0.9; // half blocks between the hero and a thing there
  const ANVIL_THING = 0.8; // half blocks: half the size of a thing that lies there (the gấc, a blade)
  function anvilStand(a) {
    const solids = [...query(state, 'solid', 'position').filter((e) => e.solid.rect && !e.hidden).map((e) => e.solid.rect), ...query(state, 'zone').filter((z) => z.zone.anvil === undefined && z.zone.rect && z.zone.rule !== 'trial').map((z) => z.zone.rect)];
    // The things that lie by the anvil are not solid, but he does not stand on them (the gấc of grade 3).
    const lying = query(state, 'look', 'position').filter((e) => !e.solid && !e.hidden && !e.person && /^(gac|blade|iron):/.test(e.id))
      .map(({ position: q }) => ({ x0: q.x - ANVIL_THING, x1: q.x + ANVIL_THING, z0: q.z - ANVIL_THING, z1: q.z + ANVIL_THING }));
    // Never between the camera and the iron in the fire (#209).
    const iron = ironOf(trialZone('smith'));
    const free = (p) => tileMap.walkable(Math.floor(p.x / 2), Math.floor(p.z / 2))
      && (!iron || clearOf({ ...p, y: env.groundY(p.x / 2, p.z / 2) }, FIGURES.person, [iron.position], viewAz, VIEW.elevation))
      && [...solids, ...lying].every((r) => p.x < r.x0 - ANVIL_FREE || p.x > r.x1 + ANVIL_FREE || p.z < r.z0 - ANVIL_FREE || p.z > r.z1 + ANVIL_FREE);
    for (let d = ANVIL_SIDE; d <= ANVIL_SIDE + 1.5; d += 0.5) {
      for (const side of [1, -1]) {
        const p = { x: a.x + Math.cos(viewAz) * side * d - Math.sin(viewAz) * ANVIL_AWAY, z: a.z - Math.sin(viewAz) * side * d - Math.cos(viewAz) * ANVIL_AWAY };
        if (free(p)) return p;
      }
    }
    return { x: a.x - Math.sin(viewAz) * ANVIL_SIDE, z: a.z - Math.cos(viewAz) * ANVIL_SIDE };
  }
  // Start a trial: its things lie at their places on this map, at the level of the grade. The
  // trial of a practice starts again and again (at the level of the practice), with new things.
  function startTrial(id) {
    const def = trialDef(id);
    const practicing = practice?.trial === id;
    const again = dayTrial(id);
    if (!def || (!practicing && !again && profile.flags[def.flag])) return;
    const places = Object.values(def.places).flat();
    if (!places.every((p) => env.places[p])) return;
    // The things of a done round (of a practice) go first.
    if (practicing || trialZone(id)?.zone.done) clearTrial(state, id);
    if (getEntity(state, holding())?.item?.task !== `trial-${id}`) stow();
    // The things that the child brought go into the task (the iron for the horse).
    if (def.take && !trialZone(id)) applyEffects(profile, [{ take: def.take }, ...(def.startSet ? [{ set: def.startSet }] : [])]);
    // In a later round of a practice, the smith does not show his quench again.
    setupTrial(state, def, practicing ? practice.level : trialLevelOf(def), env, { demo: !again && !(practicing && practice.round > 0), practice: practicing, ...(again ? { again: profile.days.count[id] ?? 0 } : {}) });
    emit({ type: 'workStart', key: `trial-${id}` });
    mentoring.start(`trial-${id}`);
    if (def.kind === 'task') clearWay();
    if (id === 'woodcutter') {
      woodFails = 0;
      woodDemo = false;
    }
    emit({ type: 'hud' });
    // The teacher says how many bundles he needs, while the pips of the goal bar light up one at a
    // time (#61: before, only the pips showed it).
    // After the talk that starts the task (#67: the talk starts the task at its first line, so that
    // its things glow, and its box opens after this; the line of the need comes when the talk is
    // over). later: at the end of this step, when the box is open.
    later.push(() => queue(() => {
      // The smith (#70): the hero goes to the side of the anvil away from the view, so that no figure
      // stands in front of the iron.
      const anvil = def.task === 'forge' ? env.places[def.places.anvil] : null;
      if (anvil && !hero().riding) {
        const p = anvilStand(anvil);
        walkTo([{ x: p.x / 2, y: p.z / 2 }], null);
      }
      // The line of the need is the line of the teacher and his bundles only (#130: at the smith
      // the child heard "Thầy cần hai bó."); the talk of the smith says his bars.
      const count = workCount();
      const need = count?.need ?? 0;
      if (need >= 1 && need <= 4) {
        emit({ type: 'goalShow', n: need });
        if (count.pip === 'bundle') emit({ type: 'open', screen: 'callout', id: `npc:${def.npc}`, textKey: `teacher.need.${need}`, params: {} });
      }
    }));
  }
  // The line of a bigger task for the next time, at the end of the task where the mentor chose it
  // (#98): it comes before the end talk.
  function raiseLine(key) {
    const r = mentoring.endRaise(key);
    if (r) say(r.textKey, {}, null, String(r.person ?? 'narrator').replace(/^npc:/, ''));
  }
  // A trial is done: the flag, the reward that flies to the counters, and the done line.
  function trialDone(id) {
    raiseLine(`trial-${id}`);
    const def = trialDef(id);
    if (def?.task === 'share') {
      shareDone();
      return;
    }
    if (practice?.trial === id) {
      practiceRound(def);
      return;
    }
    if (def && dayTrial(id)) {
      dayTrialDone(def);
      return;
    }
    if (!def || profile.flags[def.flag]) return;
    applyEffects(profile, [{ set: def.flag }, { give: def.reward }]);
    grow('task');
    save('trial');
    const from = `npc:${def.npc}`;
    if (Object.keys(def.reward ?? {}).length) emit({ type: 'gift', from: getEntity(state, from) ? from : 'hero', give: def.reward, delay: 0.3 });
    // The iron of the smith flies to the counter after the last bar, with its line (#120), so that
    // a child does not take it for the count of the bars.
    // The gift is what the counter counts, said plainly (#163: "we dipped thép (steel) but he gave
    // me sắt (iron)?"): after the steel of the fair test, the line says that the steel is iron.
    const steel = id === 'smith' && Boolean(profile.flags['word.thep']);
    if (id === 'smith' && def.reward?.iron) emit({ type: 'open', screen: 'callout', id: from, textKey: steel ? 'smith.gift.steel' : 'smith.gift', params: { n: { key: `num.${def.reward.iron}` } } });
    emit({ type: 'hud' });
    // The iron horse comes out of the forge at full size (#137).
    if (id === 'horse') steedOut();
    // A row of the fisher with more stakes than it needs passes; the line says it as information
    // (#138, rule 16: "But my squished poles were OK? Nobody said they were wrong.").
    let after = null; // the remark that comes after the good words of the person (#217)
    if (id === 'fisher') {
      const z = zoneOf('line')?.zone;
      const n = z ? query(state, 'item').filter((e) => e.item.zone === z.id && e.item.slot != null).length : 0;
      const k = z ? Math.ceil(z.length / z.space) + 1 : 0;
      if (z && n > k) after = () => say('fisher.extra', { n: { key: `num.${n}` }, k: { key: `num.${k}` } }, null, 'fisher');
    }
    // A task of the story may end with its own talk (rice for Gióng: Gióng grows up), after its scene
    // in the world (#137: Gióng grows in front of the child, and then the box of the legend comes).
    const done = () => {
      talk(def.doneTalk ?? `${def.npc}.trial.done`);
      after?.();
    };
    if (def.doneScene === 'grow') startGrow(done);
    else done();
  }
  // A round of the practice is done. The level of the next round comes from the commits of this
  // one. After the rounds of a set, the person thanks the child (the reward flies to the counters),
  // and the child chooses to stay or to go back. The flag of the trial of the story stays as it is.
  function practiceRound(def) {
    const z = trialZone(def.id).zone;
    practice.round += 1;
    grow('round');
    // The next round: one step up or down by the commits of this round, and by P(L) of the skill of
    // the level (#101: a child whose P(L) goes over 0.8 gets the next level).
    const byMastery = trialLevel(def, practice.level, entryOf, data.trials);
    practice.level = byMastery !== practice.level ? byMastery : nextLevel(practice.level, z, def.levels.length - 1);
    const rec = (profile.practice ??= {})[practice.id] ??= { level: practice.level, sets: 0 };
    rec.level = practice.level;
    if (practice.round < practice.set) {
      save('practice');
      say('practiceLink.again', {}, null, def.npc);
      queue(() => startTrial(def.id));
      return;
    }
    practice.round = 0;
    rec.sets += 1;
    applyEffects(profile, [{ give: def.reward }]);
    save('practice');
    const from = `npc:${def.npc}`;
    if (Object.keys(def.reward ?? {}).length) emit({ type: 'gift', from: getEntity(state, from) ? from : 'hero', give: def.reward, delay: 0.3 });
    emit({ type: 'hud' });
    emit({ type: 'practice', id: practice.id, sets: rec.sets, level: practice.level });
    log('set', { activity: practice.id, end: 'done' });
    talk(`${def.npc}.practice.end`);
  }
  // Stay: the position of the profile is here from now on, and a new set starts. Go back: the hero
  // goes to the place before the visit (the view shows a short change), or to the start of the game
  // when the profile had no place.
  function practiceChoice(stay) {
    log('set', { activity: practice.id, end: stay ? 'stay' : 'back' });
    if (stay) {
      practice.stayed = true;
      save('practice');
      if (practice.task === 'planting') planting.start();
      else if (FOLK.has(practice.task)) folk.join(practice.task);
      else if (works.stay(practice.task)) return;
      else if (works.has(practice.task)) {
        works.end(practice.task);
        works.open(practice.task, { grade: profile.grade ?? 1 });
      }
      else if (practice.task) hamlet.start(practice.task);
      else startTrial(practice.trial);
      return;
    }
    syncSave();
    save('practice');
    emit({ type: 'goBack', id: practice.id, to: practice.back });
  }
  // The zone of a task under a point on the ground (half blocks). A place of a task answers a tap
  // on its whole box with a pad around it (ZONE_PAD), so that a finger near the edge hits it.
  // A place that has the point comes before a place that only has it in its pad (#47).
  // The place in the red circle comes first, also a heap (#210: a touch on the empty heap was the table beside it).
  const workZoneAt = (x, z, pad = ZONE_PAD) => {
    const lit = glowing.map((id) => getEntity(state, id)).find((e) => e?.zone?.rule === 'heap' && e.position && distHb({ x, z }, e.position) <= HEAP_TOUCH);
    if (lit) return lit;
    const off = (e) => {
      const r = e.zone.rect;
      return Math.max(r.x0 - x, x - r.x1, r.z0 - z, z - r.z1, 0);
    };
    const near = query(state, 'zone').filter((e) => e.zone.rect && off(e) <= pad && e.zone.task?.startsWith('trial-') && !trialZone(e.zone.task.slice(6))?.zone.done);
    return near.reduce((a, b) => (!a || off(b) < off(a) ? b : a), null);
  };
  const HEAP_TOUCH = 2.5; // half blocks from the middle of a heap in the red circle
  // A chalk mark and a slash are tries of the child in the task, as a put is (#54).
  const work = (trial, act, extra = {}) => {
    if (act === 'mark' || act === 'slash') childPut.add(`trial-${trial}`);
    return worldCommand(state, { type: 'work', id: 'hero', trial, act, ...extra });
  };
  // A tap only walks: on a thing, a place, or a person, the hero walks there and turns to it, and
  // it becomes the target of the action button (docs/TASKS.md). A tap never does a step of a task.
  let chosen = null; // the last tap: { id (an entity), along (a place along a stem or a line) }
  // p: the point of the target (half blocks); stand: where the hero walks to (p when not given).
  // A press while the hero walks to the target of a tap waits for the end of the walk (#47, #68:
  // pendingPress).
  // exact: the walk ends at the stand point itself (a free point beside a stem), not near it.
  function goTo(p, id, along = null, stand = p, { exact = false } = {}) {
    if (stories.goes(p)) return; // a boat of the story takes the child there
    chosen = { id, along };
    // A tap on a thing or a place of a task is an act of the child for its mentor (#105).
    if (id) mentoring.touched(id);
    pendingPress = null;
    const face = () => worldCommand(state, { type: 'face', id: 'hero', x: p.x, z: p.z });
    // Near enough to act there: only a turn to it. When the act of the target still needs a walk
    // (#117: a tap on the glowing iron turned the hero, and the button showed a walk), the hero
    // walks, and to the stand point itself: a walk to a thing ends as soon as the hero is near it (#209: from
    // one side of the view, no press took the extra bunch out of the basket of bà lang).
    if (distHb(hero().position, stand) <= (exact ? 1 : THING_NEAR * 2)) {
      // Only when the act is of this thing: with a stake left over, a tap on the row of the fisher is not a walk to the pile.
      const act = action();
      const mine = act && (act.target === id || act.keys?.includes(id));
      if (!act?.go || !mine) {
        // The child stands there already: the big button glows, so that the touch has an answer (#241: 16 of 91 touches had none).
        if (mine) emit({ type: 'actGlow' });
        return face();
      }
      exact = true;
    }
    if (exact && walkTo([{ x: stand.x / 2, y: stand.z / 2 }], face)) return;
    walkToThing({ x: stand.x / 2, y: stand.z / 2 }, face);
  }
  // A tap on a place of a task: the hero walks to it, and it is the target. On the line of stakes,
  // the place of the tap along the line is the target place.
  // The point of a place is the middle of its rect; the hero stands at its stand point to work
  // there (src/core/world/systems/work.js).
  // A stand point on the side of the camera, in front of the work, goes to a side of the work as
  // the camera sees it (#94: the hero stood between the camera and the mat, and the rods were under
  // the hero): on the side of the hero, else the other side. A row (line) and a gap (span) keep
  // their stand, and so does a stand in the rect (the hero works inside it).
  const standOf = (wz) => {
    // The heap of the large mat (#241): the child works from beside the mat.
    if (wz.zone.over && wz.zone.id === 'rods' && zoneOf('mat')) return standOf(zoneOf('mat'));
    const st = wz.zone.stand ?? wz.position;
    const r = wz.zone.rect;
    if (!r || wz.zone.rule === 'line' || wz.zone.rule === 'span') return st;
    if (st.x > r.x0 && st.x < r.x1 && st.z > r.z0 && st.z < r.z1) return st;
    if (wz.zone.id === 'table') return besideTable(st, r, wz.zone.task);
    return besideWork(st, r, wz.zone.task);
  };
  // The point of a place nearest to p (half blocks): in its rect, or its point.
  const nearIn = nearestPoint;
  function tapTaskPlace(hit) {
    const wz = workZoneAt(hit.x * 2, hit.y * 2);
    if (!wz) return false;
    const z = wz.zone;
    matFull(wz);
    // A tap on the place of a mat of the share says its count, as a tap on the mat does (#138).
    if (/^zone:share-/.test(wz.id) && !holding() && fetchForMat(wz.id)) return true;
    if (/^zone:share-/.test(wz.id) && !holding()) shareCount(wz.id);
    // With a sack in the hands, a tap on a mat chooses it: it glows, and the hero walks to it (#177).
    else if (/^zone:share-/.test(wz.id)) return chooseMat(wz.id);
    // A tap on the ground of a bed of bà lang chooses its herb, as a tap on a bunch of it (#189).
    if (z.rule === 'heap' && /^zone:bed-/.test(wz.id) && !holding()) {
      const first = z.items.map((id) => getEntity(state, id)).find((e) => e && !e.item.held);
      if (first) {
        tap({ thing: first.id });
        return true;
      }
    }
    if (z.rule === 'line') {
      // The hero walks along the bank to the point of the tap (#115: a tap on the ring turned the
      // hero only, and the next stake went where the hero stood).
      const along = Math.max(1, Math.min(z.length, Math.round(hit.x * 2 - z.x)));
      goTo({ x: z.x + along, z: z.z }, wz.id, along, { x: z.x + along, z: standOf(wz).z }, { exact: true });
    } else if (z.rule === 'spots') {
      // A spot in the stream: the free spot nearest to the tap is the target place.
      const k = freeSlot(state, z, { x: hit.x * 2, z: hit.y * 2 });
      if (k >= 0) goTo(z.slots[k], wz.id, k);
      else goTo(wz.position, wz.id, null, standOf(wz));
    } else if (z.rule === 'desk' && /^desk-/.test(z.id) && holding()) {
      // A desk of the share with a thing in the hands: the hero walks next to the desk, one half
      // block out of it, on the open side nearest to the hero, so that the put is at that desk
      // (#116: a put from three cells away with no walk).
      const r = z.rect;
      const hp = hero().position;
      const sides = [[r.x0 - 1, z.z], [r.x1 + 1, z.z], [z.x, r.z0 - 1], [z.x, r.z1 + 1], [r.x0 - 1, r.z0 - 1], [r.x1 + 1, r.z0 - 1], [r.x0 - 1, r.z1 + 1], [r.x1 + 1, r.z1 + 1]]
        .map(([x, zz]) => ({ x, z: zz }))
        .filter((p) => tileMap.walkable(Math.floor(p.x / 2), Math.floor(p.z / 2)) && !query(state, 'zone').some((o) => o.id !== wz.id && o.zone.rect && p.x > o.zone.rect.x0 && p.x < o.zone.rect.x1 && p.z > o.zone.rect.z0 && p.z < o.zone.rect.z1));
      const stand = sides.length ? sides.reduce((a, b) => (distHb(hp, b) < distHb(hp, a) ? b : a)) : nearIn(wz, hp);
      goTo({ x: z.x, z: z.z }, wz.id, null, stand, { exact: true });
    } else goTo(wz.position, wz.id, null, standOf(wz));
    // With a thing in the hands the tap is the place of a put, not a check.
    if (!holding()) deskSay(wz);
    // A tap anywhere on a leaf of the model, or on the model basket: the healer counts the model
    // (#125: a bunch alone is small on the screen; the whole leaf is the target).
    if (!holding() && (z.rule === 'leaf' || z.model)) modelSay();
    return true;
  }
  // A tap on the model basket of the healer, or on a leaf of it (#108): she counts the whole model,
  // wherever its bunches lie, and then one dose, while the bunches of one leaf glow (#125: "Giỏ
  // mẫu: ba bó rau má và một bó tía tô." counted only the bunches in the basket, not those on the
  // leaves). It is the model, not the need.
  function modelSay() {
    const model = zoneOf('model');
    const healer = getEntity(state, 'npc:healer');
    if (!model || !healer || !openTask(model.zone.task)) return;
    const counts = {};
    for (const e of query(state, 'item')) {
      if (!e.item.model || e.item.task !== model.zone.task) continue;
      const k = e.item.kind?.replace(/^herb-/, '');
      if (k) counts[k] = (counts[k] ?? 0) + 1;
    }
    const doses = MODEL_DOSES;
    const list = Object.entries(counts).map(([k, n]) => (n / doses === 1 ? { key: `healer.model.kind.${k}.one` } : { key: `healer.model.kind.${k}`, params: { n: { key: `num.${Math.round(n / doses)}` } } }));
    if (!list.length) return;
    // One pack of the model, as the child sees it (#178): "Gói này: hai bó ngải cứu, một bó tía tô,
    // ba bó rau má."
    emit({ type: 'open', screen: 'callout', id: healer.id, textKey: 'healer.model.pack', params: { list } });
    const leaf = zoneOf('leaf-0');
    if (leaf?.zone.items.length) setCue([...leaf.zone.items]);
  }
  // A tap on a desk or on the box of the share (#107: "Tapping a desk doesn't tell me how many
  // sticks."): the teacher says what is on it, in the count of grade 4 ("Bàn này: hai bó, hai
  // que."). A check of the child, never a commit.
  // A free rod on the mat of the share of grade 4 (#116): after the untie of a bundle, the mat is a
  // heap of the work, and a press with empty hands takes a rod from it.
  function shareMat(e) {
    if (!e?.item || e.item.zone !== 'mat' || e.item.held || e.item.set || e.hidden) return false;
    const tz = trialZone('scholar');
    return Boolean(tz && !tz.zone.done && tz.zone.plan?.form === 'share');
  }
  // The box of the share of grade 4 (#211: "I'm AT the box and the big button is still empty!"): the whole box is
  // the target, as each desk is. boxMore: it has one more rod for each desk, and no other rod is free, so the
  // next act is there. boxOut: the rod that a press takes out; none when the share is right, except after a
  // touch on the box.
  const sharing = (task) => { const tz = task === 'trial-scholar' ? trialZone('scholar') : null; return Boolean(tz && !tz.zone.done && tz.zone.plan?.form === 'share'); };
  let boxTaken = null; // the thing in the hands that a press took out of the box
  const boxChosen = (z) => chosen?.id === z.id || z.zone.items.includes(chosen?.id);
  const freeRods = () => ['rods', 'mat'].reduce((n, id) => n + (zoneOf(id)?.zone.items.length ?? 0), 0);
  const worthOf = (zone) => zone.items.reduce((n, id) => n + (getEntity(state, id)?.item.value ?? 1), 0);
  const boxMore = (z) => worthOf(z.zone) >= trialZone('scholar').zone.plan.k && !freeRods();
  function boxOut(z, things) {
    const rod = things.find((x) => x.id === chosen?.id) ?? things.find((x) => x.item.kind === 'rod') ?? things[0];
    const desks = query(state, 'zone').filter((d) => /^desk-/.test(d.zone.id)).map((d) => worthOf(d.zone));
    const right = desks.every((n) => n === desks[0]) && !freeRods() && !boxMore(z);
    return !right || boxChosen(z) ? rod ?? null : null;
  }
  // A pick of a rod of the teacher: at the share of grade 4, a handful of one loose rod for each
  // desk (#116, gatherHand in src/core/world/systems/work.js).
  function takeHand(e) {
    worldCommand(state, { type: 'pick', id: 'hero', item: e.id, ...(e.item.task === 'trial-scholar' && e.item.kind === 'rod' ? { hand: true } : {}) });
  }
  // named: the line names the desk by its color ("Bàn vàng: một bó, năm que.", #116).
  function deskSay(z, named = false) {
    if (z?.zone.rule !== 'desk' || z.zone.id === 'table' || !openTask(z.zone.task)) return;
    const things = z.zone.items.map((id) => getEntity(state, id)).filter(Boolean);
    const part = (n, one, many) => (n === 1 ? { key: one } : { key: many, params: { n: { key: `num.${Math.min(150, n)}` } } });
    const tens = things.filter((e) => e.item.kind === 'rodbundle').length;
    const rods = things.filter((e) => e.item.kind === 'rod').length;
    const parts = [...(tens ? [part(tens, 'scholar.what.ten', 'scholar.what.tens')] : []), ...(rods ? [part(rods, 'scholar.what.rod', 'scholar.what.rods')] : [])];
    const what = parts.length === 2 ? { key: 'scholar.what.two', params: { a: parts[0], b: parts[1] } } : parts[0] ?? { key: 'scholar.what.none' };
    const teacher = mentoring.personOf('trial-scholar');
    const k = /^desk-(\d+)$/.exec(z.zone.id);
    const color = k ? DESK_COLORS[Number(k[1]) % DESK_COLORS.length] : null;
    if (!teacher) return;
    if (named && color) emit({ type: 'open', screen: 'callout', id: teacher, textKey: 'scholar.on.named', params: { desk: { key: `scholar.desk.${color}` }, what } });
    else emit({ type: 'open', screen: 'callout', id: teacher, textKey: z.zone.id === 'box' ? 'scholar.on.box' : 'scholar.on.desk', params: { what } });
  }
  // A put on a desk of the share (#116: a girl of grade 4 found the tap on a desk after about 110
  // touches): the teacher says the count of that desk for the first three puts, and then one time
  // that a tap on a desk says it. A deal says the count of each desk itself.
  function deskPut(ev) {
    const z = zoneOf(ev.zone);
    const tz = trialZone('scholar');
    if (ev.deal || z?.zone.rule !== 'desk' || !/^desk-/.test(z.zone.id) || tz?.zone.plan?.form !== 'share' || tz.zone.done) return;
    tz.zone.deskPuts = (tz.zone.deskPuts ?? 0) + 1;
    if (tz.zone.deskPuts <= DESK_SAYS) return deskSay(z, true);
    if (tz.zone.deskTapSaid) return;
    tz.zone.deskTapSaid = true;
    const teacher = mentoring.personOf('trial-scholar');
    if (teacher) emit({ type: 'open', screen: 'callout', id: teacher, textKey: 'scholar.desk.tap', params: {} });
  }
  // The hold of the action button (the jar of feed, the slash at a culm): the act goes on while the
  // button is down, and its end comes when the button goes up.
  let holdAct = null;
  // held: the seconds of the hold by the times of the touch (#81), or null.
  function hold(on, id = null, held = null) {
    if (!on) {
      const a = holdAct;
      holdAct = null;
      a?.release?.(held);
      return;
    }
    const a = pressed(id);
    // A hold while the person shows the first step: the person says to watch first (#184).
    if (!busy && !a?.hold && waitShow(id ?? btn?.id ?? null)) return;
    // A hold at the staffs is for the knife (#176: a hold walked to another person, "Chào Na!"):
    // with no culm in reach, the hold walks to the nearest culm of the clump, never to a person.
    const staffs = trialZone('staffs');
    if (!busy && a?.act !== 'slash' && staffs && !staffs.zone.done && !staffs.zone.cut && inTaskArea('trial-staffs', hero().position)) {
      const hp = hero().position;
      const culm = query(state, 'item', 'position').filter((e) => e.item.kind === 'culm' && !e.hidden).sort((p, q) => distHb(hp, p.position) - distHb(hp, q.position))[0];
      if (culm) {
        goTo({ x: culm.position.x, z: culm.position.z }, culm.id);
        emit({ type: 'press', id: id ?? btn?.id ?? null, act: 'slash', target: culm.id, wait: true, done: false });
        return;
      }
    }
    // The picture is a hold at the work (a slash), and the press walks there first.
    if (a?.go && !busy) {
      runAct(a, id ?? btn?.id ?? null);
      return;
    }
    if (!a?.hold || busy) {
      // A hold with no act of a hold: never silent (#184). While the person shows the first step,
      // the person says to watch first; else "not now" (why: for the robot child, #183).
      const hid = id ?? btn?.id ?? null;
      if (!busy && waitShow(hid)) return;
      if (!busy && (a || button().a)) nope(hid, a ? 'nohold' : 'gone', { hold: true });
      else emit({ type: 'press', id: hid, act: null, done: false, hold: true, why: busy ? 'busy' : 'none' });
      return;
    }
    deed();
    holdAct = a;
    // Only the count of the child plays while the knife is down (#176: the count of the show of the
    // woodcutter and the count of the rings of the child came at the same time).
    if (a.act === 'slash') mentoring.hush('trial-staffs');
    a.run();
    acted();
    emit({ type: 'pulse', id: a.target });
    emit({ type: 'press', id: id ?? btn?.id ?? null, act: a.act, target: a.target, done: true, hold: true });
  }
  // The end of a set of a practice: the reward, and the choice to stay or go back.
  function practiceEnd(person, { talk: end = `${person}.practice.end` } = {}) {
    const rec = (profile.practice ??= {})[practice.id] ??= { level: practice.level ?? 0, sets: 0 };
    rec.sets += 1;
    applyEffects(profile, [{ give: { rice: 3 } }]);
    save('practice');
    emit({ type: 'gift', from: `npc:${person}`, give: { rice: 3 }, delay: 0.3 });
    emit({ type: 'practice', id: practice.id, sets: rec.sets, level: rec.level });
    log('set', { activity: practice.id, end: 'done' });
    talk(end);
  }

  // The small events of each day (data/world/events.json, src/core/world/days.js) -------------

  const MAP_START = 'phu-dong'; // the village of the jobs of the days
  // The spot of an event that is a job of the day, in the village, also when its land is far away.
  function eventSpot(id, day) {
    const list = map.spotsByPlace?.[MAP_START]?.[eventDef(id).where] ?? [];
    return list.length ? list[day % list.length] : null;
  }
  const eventDef = (id) => data.events?.events.find((d) => d.id === id) ?? null;
  const today = () => dayOf(state.clock.minutes);
  // All the things of an event (its zones, its things, its marks, its person, and its cart).
  function clearEvent(id) {
    const owner = `trial-event-${id}`;
    for (const e of [...state.entities]) {
      const mine = e.id === `zone:${owner}` || e.item?.task === owner || e.zone?.task === owner || e.id === `mark:event-${id}` || e.id === `wares:event-${id}` || e.dayEvent?.id === id;
      if (mine && e.id !== holding()) removeEntity(state, e.id);
    }
  }
  // The events of today on this map: the person (and the cart) at the spot of each one. The events
  // of another day go, with their things; an event that the child did today does not come again.
  function placeEvents(force = null) {
    if (!data.events) return;
    const day = today();
    for (const e of query(state, 'dayEvent')) if (e.dayEvent.day !== day) clearEvent(e.dayEvent.id);
    for (const z of query(state, 'zone')) if (z.zone.event && z.zone.day !== day) clearEvent(z.zone.event);
    // The land is wet after a rain today (when it is over) and on the next day.
    const rain = rainOf(state.seed, day, data.day ?? undefined);
    const hour = (state.clock.minutes % 1440) / 60;
    const wet = Boolean(rainOf(state.seed, day - 1, data.day ?? undefined)) || Boolean(rain && hour >= rain.end);
    // The events of each area near the hero (each place, and each tile of the land of the live
    // chunks), at the spots of the live chunks; of two events of one kind, the nearer one comes.
    const areas = eventAreas();
    const c = heroCell();
    const found = [];
    for (const a of areas) for (const ev of eventsOfDay(data.events, { seed: state.seed, day, map: a.key, spots: a.spots, wet })) found.push({ ...ev, area: a.key, d: Math.hypot(ev.at[0] - c.x, ev.at[1] - c.y) });
    found.sort((p, q) => p.d - q.d);
    const list = found.filter((ev, i) => found.findIndex((x) => x.id === ev.id) === i);
    // A story or the debug panel can bring an event today, at its first spot (of the nearest area).
    const where = eventDef(force)?.where;
    const byPlace = [...areas.filter((a) => map.spotsByPlace?.[a.key]), ...areas.filter((a) => !map.spotsByPlace?.[a.key])];
    const area = where ? byPlace.find((a) => a.spots[where]?.length) : null;
    if (force && !list.some((x) => x.id === force) && area) list.push({ id: force, at: area.spots[where][0], area: area.key });
    // An event that is a job of today comes in the village (#205), at another spot each day.
    const jobs = dayJobs().filter((id) => dayDefs.jobs[id].kind === 'event');
    for (const id of jobs) {
      const at = eventSpot(id, day);
      const had = list.findIndex((x) => x.id === id);
      if (had >= 0) list.splice(had, 1);
      if (at && inLive(at[0], at[1])) list.push({ id, at, area: MAP_START });
    }
    // An event (but the market of a hamlet, and an event that a story brings) does not come at the
    // spot of yesterday.
    const kept = notAgain(list, found, day, (id) => visit.things[`event.${id}.spot`], (id) => Boolean(eventDef(id)?.every) || id === force || jobs.includes(id));
    for (const ev of kept) {
      const def = eventDef(ev.id);
      if (!def || visit.things[`event.${ev.id}`] === day || getEntity(state, `event:${ev.id}`)) continue;
      // No market in a practice: it would send the child away from the work (#45).
      if (practice && def.barter && ev.id !== force) continue;
      visit.things[`event.${ev.id}.spot`] = `${day}:${ev.at[0]},${ev.at[1]}`;
      const rng = createRng(hashSeed(`${state.seed}:event-place:${ev.id}:${day}`));
      // The person stands on open ground near the spot (not in a narrow lane), on a cell of her own:
      // never where another person stands (#42).
      const others = peopleCells(null);
      // A seller of a market day sits at her stall from the start, on open ground that the child can
      // walk to (#42): the mat, her seat, and her tray each have open cells all around.
      const open = (q) => [-1, 0, 1].every((dy) => [-1, 0, 1].every((dx) => tileMap.walkable(Math.floor(q.x) + dx, Math.floor(q.y) + dy))) && !others.some((o) => Math.hypot(o.x - q.x, o.y - q.y) < 1.5);
      const stall = def.barter ? marketStall(ev.at, open) : null;
      // The person, the work, and the heap of an event lie on flat ground of one height, in the view (#230). A spot with
      // no such ground gives its event to the next spot of the area; an area with no such ground has no event today.
      const ground = def.barter || def.lost ? null : groundOf(ev, areas.find((a) => a.key === ev.area)?.spots[def.where] ?? [], rng, others);
      if (!ground && !def.barter && !def.lost) continue;
      const at = ground?.at ?? ev.at;
      const stand = stall?.seat ?? ground?.stand ?? nearFree(ev.at, 2, 5, rng, others, 1) ?? nearFree(ev.at, 1, 6, rng, others) ?? { x: ev.at[0] + 0.5, y: ev.at[1] + 0.5 };
      addEntity(state, {
        id: `event:${ev.id}`,
        chunk: chunkOf(at[0], at[1]),
        dayEvent: { id: ev.id, day, at, area: ev.area, ...(stall ? { stall } : {}), ...(ground ? { pile: ground.pile } : {}) },
        person: { kind: 'event', ref: ev.id },
        position: { x: stand.x * 2, y: env.groundY(stand.x, stand.y), z: stand.y * 2, facing: 0 },
        motion: { vx: 0, vz: 0, speed: 0 },
        solid: { r: 1.8 },
        look: def.person,
      });
      works.arrive(ev.id, { at, day });
    }
    clearWay();
  }
  // The ground of an event at its spot, or at the next spot of the area: { at (the cell of the work), stand, pile }.
  function groundOf(ev, spots, rng, others) {
    for (const at of [ev.at, ...spots.filter((q) => q[0] !== ev.at[0] || q[1] !== ev.at[1])]) {
      const g = eventGround.places(at, rng, others);
      if (g) return { at: [Math.floor(g.work.x), Math.floor(g.work.y)], stand: g.stand, pile: g.pile };
    }
    return null;
  }
  // One goal at a place (#129). The open task of the story (the rice for Gióng) near a point (in
  // half blocks), or null.
  const STORY_NEAR = 40; // half blocks: a person of an event this near to a task of the story waits
  function storyTaskAt(p) {
    for (const def of data.trials?.trials ?? []) {
      if (def.kind !== 'task' || !p) continue;
      const tz = trialZone(def.id);
      if (!tz || tz.zone.done) continue;
      const spots = Object.values(def.places).flat().map((k) => env.places[k]).filter(Boolean);
      if (spots.some((q) => Math.hypot(q.x - p.x, q.z - p.z) <= STORY_NEAR)) return { def, tz, spots };
    }
    return null;
  }
  // The people of the events stand away from the way between the places of an open task of the
  // story (#129: "The farmer lady is standing right in my way!" between the trays and the pot).
  const WAY_CLEAR = 8; // half blocks from the way
  // The two ends of the way of an open task: its two places, or the row of the stems and the woodcutter
  // beside it (#203: the farmer of the ducks stood between him and the stems, and took their taps).
  const CUTTER_OUT = 7; // half blocks from the clump to the woodcutter (stepHold)
  function workWay({ tz, spots }) {
    const c = tz.zone.clump;
    if (!c) return spots;
    const far = query(state, 'item').filter((e) => e.item.kind === 'culm' && e.position && distHb(e.position, c) < STORY_NEAR)
      .reduce((m, e) => (e.position.z < m.z ? e.position : m), c);
    return [far, { x: c.x, z: c.z + CUTTER_OUT }];
  }
  function clearWay() {
    for (const e of query(state, 'person')) {
      if (e.person.kind !== 'event' || !e.position) continue;
      const story = storyTaskAt(e.position);
      const [a, b] = story ? workWay(story) : [];
      if (!b) continue;
      const off = (q) => {
        const dx = b.x - a.x;
        const dz = b.z - a.z;
        const t = Math.max(0, Math.min(1, ((q.x - a.x) * dx + (q.z - a.z) * dz) / (dx * dx + dz * dz || 1)));
        return Math.hypot(q.x - a.x - t * dx, q.z - a.z - t * dz);
      };
      if (off(e.position) >= WAY_CLEAR) continue;
      const others = peopleCells(e.id);
      const c = { x: e.position.x / 2, y: e.position.z / 2 };
      let best = null;
      for (let dy = -8; dy <= 8; dy++) for (let dx = -8; dx <= 8; dx++) {
        const q = { x: Math.floor(c.x) + dx + 0.5, y: Math.floor(c.y) + dy + 0.5 };
        const d = Math.hypot(dx, dy);
        if (best && d >= best.d) continue;
        if (!tileMap.walkable(Math.floor(q.x), Math.floor(q.y)) || tileMap.type(Math.floor(q.x), Math.floor(q.y)) === 'shallow') continue;
        if (off({ x: q.x * 2, z: q.y * 2 }) < WAY_CLEAR || others.some((o) => Math.hypot(o.x - q.x, o.y - q.y) < 2.5)) continue;
        best = { q, d };
      }
      if (best) e.position = { ...e.position, x: best.q.x * 2, y: env.groundY(best.q.x, best.q.y), z: best.q.y * 2 };
    }
  }
  // The people of the way of a find (#56): while the find is open, they stand on its road (in the
  // live chunks) and greet the hero, with the clues of the way. They go when the find is found.
  // Half blocks: a person of the way greets the hero this far away (#142: a clue came from a person
  // that the child did not see; this near, the person is on the screen of a phone).
  const WAY_CALL = 6;
  function wayPeople() {
    if (!data.clues || !data.world?.at) return;
    const want = new Set();
    for (const f of openFinds(data.clues, profile.flags)) {
      const way = wayOf(f, data.world.at);
      for (const w of way ? f.people ?? [] : []) {
        const p = wayPoint(way, w.at);
        if (!inLive(p.x, p.y)) continue;
        const id = `way:${w.id}`;
        want.add(id);
        const had = getEntity(state, id);
        if (had) {
          // At night the person of the way holds a lantern (#142).
          if ((state.sky?.night ?? 0) > 0.3) had.carry = 'lantern';
          else delete had.carry;
          continue;
        }
        // A free cell of the road near the point.
        let spot = null;
        for (let r = 0; r <= 4 && !spot; r++) {
          for (let dy = -r; dy <= r && !spot; dy++) for (let dx = -r; dx <= r && !spot; dx++) if (tileMap.walkable(Math.floor(p.x) + dx, Math.floor(p.y) + dy)) spot = { x: Math.floor(p.x) + dx + 0.5, y: Math.floor(p.y) + dy + 0.5 };
        }
        if (!spot) continue;
        addEntity(state, {
          id,
          chunk: chunkOf(Math.floor(spot.x), Math.floor(spot.y)),
          person: { kind: 'way', ref: w.id },
          position: { x: spot.x * 2, y: env.groundY(spot.x, spot.y), z: spot.y * 2, facing: Math.PI / 2 },
          motion: { vx: 0, vz: 0, speed: 0 },
          solid: { r: 1.8 },
          // A person of the way calls out to a child who walks past on the road: a wider greeting.
          ...(data.life.people?.react ? { react: { ...structuredClone(data.life.people.react), radius: WAY_CALL } } : {}),
          look: w.look,
        });
        // A walk to the star of this person that started before the person came with the land
        // ends next to the person, not on her place (#142: the hero walked around her for minutes).
        const last = hero()?.route?.points?.at(-1);
        if (last && Math.hypot(last.x / 2 - spot.x, last.z / 2 - spot.y) < STAR_PERSON) {
          const who = persons().find((q) => q.entity === id);
          if (who) meetPerson(who, PERSON_FOLLOW, true);
        }
      }
    }
    for (const e of query(state, 'person')) if (e.person.kind === 'way' && !want.has(e.id)) removeEntity(state, e.id);
  }
  // Find a place by real clues (#27; src/core/clues.js): a person who greets the hero on the way
  // says the next clue, when the quest leads to the place (a target of the step of the quest is in
  // its area); a person at a wrong place says why it is not the place. Return the text key, or null.
  // Does the quest lead to the place of a find now (a target of the step of the quest is in its area)?
  function leadsTo(find) {
    const goal = goalOfNow(data, cond());
    const targets = goal?.step?.targets ?? [];
    const a = areaOf(find, data.world.at);
    return targets.some((tg) => map.encounters.some((e) => e.id === tg.encounter && inArea(a, e.x, e.y)));
  }
  // On the way to a place to find that the quest leads to: the point of the star now (the next
  // person of the way, or the end of the road; map cells), or null.
  function leadPoint() {
    if (!data.clues || !data.world?.at) return null;
    const c = heroCell();
    const find = openFinds(data.clues, profile.flags).find((f) => leadsTo(f) && onWay(f, data.world.at, c.x, c.y));
    if (!find) return null;
    const a = areaOf(find, data.world.at);
    const mark = { x: (a.x0 + a.x1) / 2, y: (a.y0 + a.y1) / 2, h: 0 };
    const spotOf = (id) => {
      const e = getEntity(state, `way:${id}`);
      return e ? { x: e.position.x / 2, y: e.position.z / 2 } : null;
    };
    return questMark(data.clues, data.world.at, profile.flags, mark, { x: c.x + 0.5, y: c.y + 0.5 }, spotOf);
  }
  function clueLine(who) {
    if (!data.clues || !data.world?.at) return null;
    const line = clueOf(data.clues, data.world.at, profile.flags, who, heroCell(), leadsTo);
    if (!line) return null;
    Object.assign(profile.flags, line.set ?? {});
    // While the clue comes, the person points along the road, toward the place (#142).
    const e = getEntity(state, who);
    const find = openFinds(data.clues, profile.flags).find((f) => leadsTo(f));
    const way = find ? wayOf(find, data.world.at) : null;
    if (e?.person?.kind === 'way' && way) e.gesture = { act: 'point', x: way.b.x * 2, z: way.b.y * 2, t: 3 };
    // At night the clue of the sunrise says the road too (#142: "But it's night, where's the sun?").
    const night = (state.sky?.night ?? 0) > 0.3;
    if (night && line.nightKey) {
      emit({ type: 'clue', id: who, textKey: line.nightKey });
      return line.nightKey;
    }
    emit({ type: 'clue', id: who, textKey: line.textKey });
    return line.textKey;
  }
  // The hero stands in the area of a place to find for the first time: the place is found, and the
  // arrow of the quest shows it again.
  function checkFound() {
    if (!data.clues || !data.world?.at) return;
    const c = heroCell();
    const find = hiddenAt(data.clues, data.world.at, profile.flags, c.x, c.y);
    if (!find) return;
    profile.flags[find.flag] = true;
    emit({ type: 'found', id: find.id });
    emit({ type: 'hud' });
  }
  // The market of today near a place: on the market day of a hamlet in the 3 x 3 tiles of the land
  // around the place, the first person of the place who greets the hero says so, once a day, with
  // the way to it (north, south, east, or west). Return the text key, or null.
  function marketLine() {
    const def = eventDef('market');
    if (!def?.every || visit.things['market.told'] === today()) return null;
    // A new child hears nothing of a market before the first work is done (#241).
    if (!Object.keys(profile.flags).some((k) => /^trial\..+\.done$/.test(k) && profile.flags[k])) return null;
    const c = heroCell();
    const frame = (map.source?.def?.frames ?? []).map((f) => ({ f, at: data.world.at(f.id, f.cell[0], f.cell[1]) })).find(({ at }) => Math.hypot(at[0] - c.x, at[1] - c.y) < 60);
    if (!frame || !map.land) return null;
    const [px, py] = frame.at;
    const tx0 = Math.floor(px / TILE);
    const tz0 = Math.floor(py / TILE);
    let best = null;
    for (let tz = tz0 - 1; tz <= tz0 + 1; tz++) {
      for (let tx = tx0 - 1; tx <= tx0 + 1; tx++) {
        if (!map.ready(tx, tz)) continue;
        for (const y of map.land.tile(tx, tz).spots.yard ?? []) {
          if (!isEventDay(def, state.seed, today(), y)) continue;
          const d = Math.hypot(y[0] - px, y[1] - py);
          if (!best || d < best.d) best = { at: y, d };
        }
      }
    }
    if (!best) return null;
    visit.things['market.told'] = today();
    const dx = best.at[0] - px;
    const dy = best.at[1] - py;
    const way = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'east' : 'west') : dy > 0 ? 'south' : 'north';
    return `world.market.${way}`;
  }
  // The areas of the small events near the hero: each place of the map, and each tile of the land
  // of the live chunks, with their spots in the live chunks ({ key, spots: { road, field, wetfield,
  // yard } }), the nearest first. The fields of a place near water (12 cells) can flood.
  function eventAreas() {
    const out = [];
    const keep = (list) => (list ?? []).filter(([x, y]) => inLive(x, y));
    const has = (sp) => Object.values(sp).some((l) => l.length);
    for (const [place, sp] of Object.entries(map.spotsByPlace ?? {})) {
      const spots = Object.fromEntries(Object.entries(sp).map(([k, l]) => [k, keep(l)]));
      spots.wetfield = (spots.field ?? []).filter(([x, y]) => (map.land.cell(x, y).water ?? Infinity) <= 12);
      if (has(spots)) out.push({ key: place, spots });
    }
    const tiles = new Set([...live].map((k) => {
      const [cx, cz] = k.split(',').map(Number);
      return `${Math.floor((cx * CHUNK) / TILE)},${Math.floor((cz * CHUNK) / TILE)}`;
    }));
    for (const k of tiles) {
      const [tx, tz] = k.split(',').map(Number);
      if (!map.ready(tx, tz)) continue;
      const t = map.land.tile(tx, tz);
      const spots = Object.fromEntries(Object.entries(t.spots).map(([s2, l]) => [s2, keep(l)]));
      if (has(spots)) out.push({ key: `${map.id}:${k}`, spots });
    }
    const c = heroCell();
    const near = (a) => Math.min(...Object.values(a.spots).flat().map(([x, y]) => Math.hypot(x - c.x, y - c.y)));
    return out.map((a) => ({ ...a, d: near(a) })).sort((p, q) => p.d - q.d);
  }
  // A free cell from min to max cells from a point, in the order of the seed (map cells, the middle).
  // room: the cells around it that must be free too (1: three by three), for a pile of things.
  // The stall of a seller on a market day (#42): the mat of the rice, her seat behind it (-z), and
  // her tray in front of her beside the mat, at the nearest cell to the spot where all three are
  // open (open(q): the ground is open, and no person is near). Null when no cell fits.
  const STALL = { seat: [-1.5, -2], tray: [-3, 0] };
  function marketStall([x, y], open) {
    const cells = [];
    for (let dy = -8; dy <= 8; dy++) for (let dx = -8; dx <= 8; dx++) cells.push([dx, dy, Math.hypot(dx, dy)]);
    cells.sort((a, b) => a[2] - b[2] || a[1] - b[1] || a[0] - b[0]);
    for (const [dx, dy] of cells) {
      const mat = { x: Math.floor(x) + dx + 0.5, y: Math.floor(y) + dy + 0.5 };
      const seat = { x: mat.x + STALL.seat[0], y: mat.y + STALL.seat[1] };
      const tray = { x: mat.x + STALL.tray[0], y: mat.y + STALL.tray[1] };
      if (open(mat) && open(seat) && open(tray)) return { mat, seat, tray };
    }
    return null;
  }
  // The cells (x, y in cells) of the people of the map (the people of the village, of the events,
  // the hero, and the friends), but one (but: an id).
  function peopleCells(but) {
    return state.entities.filter((e) => e.id !== but && e.position && (e.person || e.id === 'hero' || e.id.startsWith('friend:'))).map((e) => ({ x: e.position.x / 2, y: e.position.z / 2 }));
  }
  function nearFree([x, y], min, max, rng, taken = [], room = 0) {
    const cells = [];
    const free = (cx, cy) => tileMap.walkable(cx, cy) && tileMap.type(cx, cy) !== 'shallow';
    for (let dy = -max; dy <= max; dy++) for (let dx = -max; dx <= max; dx++) {
      const d = Math.hypot(dx, dy);
      if (d < min || d > max) continue;
      const cx = Math.floor(x) + dx;
      const cy = Math.floor(y) + dy;
      let ok = true;
      for (let ry = -room; ry <= room && ok; ry++) for (let rx = -room; rx <= room; rx++) if (!free(cx + rx, cy + ry)) ok = false;
      if (!ok) continue;
      if (taken.some((t) => Math.hypot(t.x - cx - 0.5, t.y - cy - 0.5) < 2.5)) continue;
      cells.push({ x: cx + 0.5, y: cy + 0.5 });
    }
    return cells.length ? rng.pick(cells) : null;
  }
  // A tap on the person of an event: the work starts (with a line that says the number as a
  // word), or the sum on the place is the commit.
  function tapEvent(id) {
    const tz = trialZone(`event-${id}`);
    if (tz?.zone.done) return;
    // During the task, a tap on the person asks for help (docs/TASKS.md); the action button is the
    // commit, and a tap on the place with empty hands is a check.
    if (tz) {
      const key = `event-${id}`;
      const r = mentoring.wave(key);
      if (!r?.waiting && (!r || r.move === 'wait' || r.move === 'tryFirst')) mentoring.move(key, 'show');
      return;
    }
    const def = eventDef(id);
    const ent = getEntity(state, `event:${id}`);
    if (!def || !ent) return;
    // One goal at a place (#129): during a task of the story here, she says a short line and waits.
    // A small event does not open while a task of the story is open in reach (#176: the ducks near
    // the clump of the staffs): with no wait line, the person of the event only greets.
    if (storyTaskAt(ent.position) || storyTaskAt(hero()?.position)) {
      if (def.lines.wait) say(def.lines.wait, {}, null, def.person);
      else emit({ type: 'open', screen: 'callout', id: ent.id, textKey: GREETS.grown[state.tick % GREETS.grown.length], params: { name: profile.hero.name } });
      return;
    }
    const day = ent.dayEvent.day;
    const rng = createRng(hashSeed(`${state.seed}:event-task:${id}:${ent.dayEvent.area ?? map.id}:${day}`));
    // The level: the grade, and P(L) of the skill of the event in the skill model.
    const p = learner()?.entry(def.levelBy)?.p ?? null;
    // A mentor that asked for a bigger task last time (a move raise): one level up, this time.
    const mem = profile.mentors?.[`event-${id}`];
    const lift = mem?.lift ?? 0;
    if (mem) mem.lift = 0;
    const level = Math.max(0, Math.min(def.levels.length - 1, eventLevel(data.events, levelFor(data.trials ?? { grades: {} }, profile.grade), p) + lift));
    if (works.has(id)) return works.open(id, { def, ent, level, day, rng });
    // A market day is barter: the rice of the basket of the hero lies by the mat; it leaves the
    // basket only at the end.
    const task = def.barter ? barterTask(def, level, rng, profile.inventory.rice ?? 0) : eventTask(def, level, rng);
    if (!task) {
      say(def.lines.poor, {}, null, def.person);
      return;
    }
    heapWork({ id, def, ent, task, day, rng });
    const num = (n) => ({ key: `num.${n}` });
    if (task.goods) {
      // The seller says the rate and her goods as words: one for one, one for more, or more for more.
      const [a, b] = task.rate;
      const form = b > 1 ? 'many' : a > 1 ? 'one' : 'same';
      say(`${def.lines.start}.${task.goods}.${form}`, { a: num(a), b: num(b), k: num(task.k) }, null, def.person);
    } else say(def.lines.start, { need: num(task.need) }, null, def.person);
    emit({ type: 'hud' });
  }
  // The things of a work of an event: its pile, and the place where they go (the task exact of
  // src/core/world/systems/work.js).
  function heapWork({ id, def, ent, task, day, rng }) {
    let pile = task.pile;
    // The places: the work at the spot, the pile a few cells away, and each lost duck further. No
    // place of the work lies where another person stands (#42).
    const others = peopleCells(ent.id);
    const target = { x: ent.dayEvent.at[0] + 0.5, y: ent.dayEvent.at[1] + 0.5 };
    const openAt = (q) => tileMap.walkable(Math.floor(q.x), Math.floor(q.y)) && !others.some((o) => Math.hypot(o.x - q.x, o.y - q.y) < 1.5);
    // A market day (#42): the seller sits behind the mat of the rice, and her tray of goods lies in
    // front of her, beside the mat, toward the child, so that the child sees all her goods. The mat
    // goes to the nearest cell where the mat, her seat, and the tray are all free.
    const stall = task.goods ? ent.dayEvent.stall ?? marketStall(ent.dayEvent.at, openAt) : null;
    const placeAt = stall?.mat ?? (openAt(target) ? target : nearFree(ent.dayEvent.at, 1, 4, rng, others) ?? target);
    const trayAt = stall?.tray ?? null;
    if (stall) ent.position = { ...ent.position, x: stall.seat.x * 2, y: env.groundY(stall.seat.x, stall.seat.y), z: stall.seat.y * 2, facing: 0 };
    const taken = [placeAt, { x: ent.position.x / 2, y: ent.position.z / 2 }, ...(trayAt ? [trayAt] : []), ...others];
    // The rice of the basket of a market day lies by the mat (#42), a few steps from it.
    const near = trayAt ? [Math.floor(placeAt.x), Math.floor(placeAt.y)] : ent.dayEvent.at;
    // The heap: on flat ground, as high as the person, in the view, with nothing in front (#230); the angle of the view
    // can be another one than in the morning.
    const from = { x: ent.position.x / 2, y: ent.position.z / 2 };
    const heapAt = task.lost ? null : eventGround.heap(near, from, rng, taken, ...(trayAt ? [3, 5] : [4, 7]));
    const pileAt = heapAt ?? ent.dayEvent.pile ?? nearFree(ent.dayEvent.at, 4, 7, rng, taken, 1) ?? nearFree(ent.dayEvent.at, 2, 10, rng, [], 1) ?? placeAt;
    const lost = [];
    if (task.lost) {
      // Some lost things are near; the others are farther, out of view from the place, so that
      // the child must look for them.
      for (let k = 0; k < pile.length; k++) {
        const q = (k % 2 ? nearFree(ent.dayEvent.at, 13, 19, rng, [...taken, ...lost]) : null) ?? nearFree(ent.dayEvent.at, 7, 12, rng, [...taken, ...lost]);
        if (q) lost.push(q);
      }
      pile = pile.slice(0, lost.length);
    }
    // Things of another owner near their own yard (ducks of another farm), a few cells away.
    const strays = [];
    if (def.strays) {
      const yard = nearFree(ent.dayEvent.at, 8, 12, rng, [...taken, ...lost]);
      const n = rng.int(def.strays[0], def.strays[1]);
      for (let k = 0; yard && k < n; k++) {
        const q = nearFree([Math.floor(yard.x), Math.floor(yard.y)], 0, 4, rng, [...taken, ...lost, ...strays]);
        if (q) strays.push(q);
      }
    }
    const hb = (q) => ({ x: q.x * 2, z: q.y * 2 });
    setupTrial(state, {
      id: `event-${id}`, task: 'exact', thing: def.thing, target: def.target, pile, keep: task.keep, lost: task.lost,
      need: task.need, skill: task.skill, level: task.level, day, event: id, levels: [{}],
      at: { target: hb(placeAt), pile: hb(pileAt), lost: lost.map(hb), strays: strays.map(hb), ...(trayAt ? { wares: hb(trayAt) } : {}) }, strayLook: def.strayLook,
      give: task.goods ? { [task.goods]: task.k } : null,
    }, 0, env);
    // The person of an open work never sleeps with her chunk (#211: the child went to the river and came back, and
    // the farmer of the buckets was gone, so the work had no end). A new day clears her.
    for (const e of query(state, 'dayEvent')) if (e.dayEvent.id === id) e.keep = true;
    emit({ type: 'workStart', key: `event-${id}` });
    mentoring.start(`event-${id}`);
  }
  // An event is done: the reward flies to the counter, the person says thanks, and the event goes.
  function eventDone(id) {
    const def = eventDef(id);
    const tz = trialZone(`event-${id}`);
    if (!def || !tz) return;
    visit.things[`event.${id}`] = tz.zone.day;
    grow('event');
    dayDone(id);
    const from = `event:${id}`;
    // Barter: the rice on the mat leaves the basket, and the goods of the seller go to it.
    const give = tz.zone.give ?? def.reward;
    if (tz.zone.give) {
      const k = Math.min(profile.inventory.rice ?? 0, tz.zone.need);
      profile.inventory.rice = (profile.inventory.rice ?? 0) - k;
      emit({ type: 'lose', to: from, take: { rice: k } });
    }
    applyEffects(profile, [{ give }]);
    emit({ type: 'gift', from: getEntity(state, from) ? from : 'hero', give, delay: 0.3 });
    emit({ type: 'hud' });
    save('event');
    raiseLine(`event-${id}`);
    // The farmer counts the ducks aloud when the child calls her (#181: at the end she said only
    // "Đủ đàn rồi!"). Up to grade 1 by ones, one word for each duck (#191: a child of K counts one
    // word for each thing, Gelman and Gallistel 1978): "một, hai, ba, bốn. Đủ đàn rồi!". From grade
    // 2 by twos, and an odd flock ends with one more: "hai, bốn, và một nữa là năm".
    const n = Math.min(150, tz.zone.need ?? 0);
    if (def.lines.counted && n > 0) {
      const ones = Number(profile.grade ?? 1) <= COUNT_ONES_GRADE;
      const counts = [];
      if (ones) for (let k = 1; k <= n; k++) counts.push(k);
      else for (let k = 2; k <= n; k += 2) counts.push(k);
      // A count aloud: "hai, bốn, sáu" (no "và" before the last word).
      let list = counts.length ? counts.slice(1).reduce((a, k) => ({ key: 'count.next', params: { a, b: { key: `num.${k}` } } }), { key: `num.${counts[0]}` }) : null;
      if (!ones && n % 2) list = list ? { key: 'count.oddLast', params: { a: list, n: { key: `num.${n}` } } } : { key: `num.${n}` };
      // Each duck hops as its word comes: one duck for each word by ones, two by twos (the last
      // one alone in an odd flock).
      const ducks = (zoneOf(`event-${id}-place`)?.zone.items ?? []).slice(0, n);
      const per = ones ? 1 : 2;
      const hops = [];
      for (let k = 0; k < ducks.length; k += per) hops.push(ducks.slice(k, k + per));
      queue(() => openScreen({ screen: 'say' }, { speaker: def.person, textKey: def.lines.counted, params: { list }, ...(hops.length ? { hops } : {}) }));
    } else if (!works.has(id)) say(def.lines.done, {}, null, def.person); // a work says its own last line (#236)
    queue(() => { if (works.has(id)) works.end(id); else clearEvent(id); });
  }
  // The ferries of the map (layers.ferries): a boat that waits at the landing of side a. The boat
  // never sleeps (it is not of a chunk), so that it is where it was left.
  function addFerries() {
    for (const f of [...(map.layers.ferries ?? []), ...(map.land?.ferries ?? [])]) {
      const id = `ferry:${f.id}`;
      if (getEntity(state, id)) continue;
      const half = (q) => ({ x: q.x * 2, z: q.y * 2 });
      const a = half(f.a);
      const position = { x: a.x, y: env.groundY(f.a.x, f.a.y) + 1.2, z: a.z, facing: Math.atan2(f.b.x - f.a.x, f.b.y - f.a.y) };
      addEntity(state, {
        id,
        ferry: { a, b: half(f.b), landA: half(f.landA), landB: half(f.landB), side: 'a', state: 'wait', riders: [], from: [], t: 0, man: `ferryman:${f.id}` },
        position,
        look: 'ferry',
      });
      // The ferryman stands at the stern with his pole (the ferry system keeps him there).
      if (!getEntity(state, `ferryman:${f.id}`)) addEntity(state, { id: `ferryman:${f.id}`, position: { ...position }, look: 'ferryman', aboard: id });
    }
  }
  // The ferries of the roads of the land (map.land.ferries) have no trigger zone: the hero calls the
  // boat at the cell of the bank (step), once each time the hero comes there.
  const atLanding = new Set();
  function checkLandFerries() {
    const list = map.land?.ferries;
    if (!list?.length || busy || turning !== null) return;
    const c = heroCell();
    for (const f of list) {
      for (const side of ['A', 'B']) {
        const q = f[`step${side}`];
        const key = `${f.id}:${side}`;
        const d = Math.hypot(q.x - c.x, q.y - c.y);
        if (d > 3) atLanding.delete(key);
        else if (d < 1.2 && !atLanding.has(key) && !hero().aboard) {
          atLanding.add(key);
          startFerry(f.id, 'map.ferry.river');
        }
      }
    }
  }
  // The hero comes to the landing of a ferry: the boat comes (when it waits at the other side),
  // the hero and Nghé (when it is near) step onto it, and it crosses. The line says it first.
  function startFerry(id, textKey) {
    const e = getEntity(state, `ferry:${id}`);
    if (!e || e.ferry.state !== 'wait') return;
    const f = e.ferry;
    const h = hero().position;
    const side = Math.hypot(h.x - f.landA.x, h.z - f.landA.z) <= Math.hypot(h.x - f.landB.x, h.z - f.landB.z) ? 'a' : 'b';
    const riders = ['hero'];
    const nghe = getEntity(state, 'friend:nghe');
    if (nghe && !nghe.hidden && Math.hypot(nghe.position.x - h.x, nghe.position.z - h.z) < 20) riders.push(nghe.id);
    arrivals.clear();
    worldCommand(state, { type: 'stop', id: 'hero' });
    f.riders = riders;
    f.call = side;
    f.t = 0;
    f.from = riders.map((r) => ({ ...getEntity(state, r).position }));
    f.state = f.side === side ? 'board' : 'call';
    emit({ type: 'halt' });
    if (textKey) say(textKey);
  }

  // Actions of trigger zones, people, and encounters -------------------------------

  // The text of a thing of the map while a task is open there (taskText: { task: key }): #85, the
  // line of the river told the child to wade across while the fisher asked for the bridge.
  // After the task, a third text (doneText: { task: key }): #122, the river said that the bridge was
  // broken while the child stood on the bridge that the child fixed.
  // The bridge is the work of the child when the child began it (a try on the gap) or stands at it
  // (#130: after the fisher, the eye at the river asked for the bridge while the goal was the healer).
  const BRIDGE_NEAR = 24; // half blocks from the gap
  function bridgeWork() {
    const gap = getEntity(state, 'zone:bridge-gap');
    if (!gap || gap.zone.set || !bridgeOpen()) return false;
    const h = hero()?.position;
    const near = h && Math.hypot(h.x - gap.position.x, h.z - gap.position.z) <= BRIDGE_NEAR;
    return Boolean(near || gap.zone.attempt || gap.zone.items.length);
  }
  function textOfAction(a) {
    const open = (task) => (task === 'bridge' ? bridgeWork() : openTask(task));
    const done = (task) => (task === 'bridge' ? Boolean(getEntity(state, 'zone:bridge-gap')?.zone.set) : false);
    // A task that is open but is not the work of the child now: the text that says neither the old
    // way nor the task (openText: { task: key }, #130).
    const waits = (task) => (task === 'bridge' ? bridgeOpen() && !getEntity(state, 'zone:bridge-gap')?.zone.set : false);
    return Object.entries(a.taskText ?? {}).find(([task]) => open(task))?.[1] ?? Object.entries(a.openText ?? {}).find(([task]) => waits(task))?.[1] ?? Object.entries(a.doneText ?? {}).find(([task]) => done(task))?.[1] ?? a.textKey;
  }
  // A look tells its fact one time each day (#197: each press next to the river told the same fact):
  // after that, the button does not offer it until the next day. A look that gives a thing, opens a
  // page, or has a new line stays.
  const looked = new Map(); // the key of a line -> the day when the child heard it
  const toldToday = (a) => Boolean(a?.textKey) && !a.pickup && !a.set && !a.open && !a.talk && !a.ferry && !a.move && looked.get(textOfAction(a)) === today();
  function doAction(zone) {
    const a = zone.action;
    if (zone.once) profile.flags[`zone.${zone.id}`] = true;
    if (a.talk) {
      walkToPerson(a.talk);
      return;
    }
    if (a.ferry) {
      // A ferry: the boat takes the hero and Nghé to the other side of the river.
      startFerry(a.ferry, a.textKey);
      return;
    }
    if (a.move) {
      say(a.textKey);
      queue(() => placeHero(a.move.x, a.move.y));
      return;
    }
    if (a.pickup || a.set) {
      // No number in the text: the things fly from their place to their counter in the HUD: the lump of
      // ore flies off its rock (#202: "I did not see any stone, only the voice said it").
      const { changes } = applyEffects(profile, [{ give: a.pickup, set: a.set }]);
      const rock = getEntity(state, shown202.oreId(zone.id));
      emit({ type: 'sound', sound: 'pickup' });
      save('pickup');
      if (Object.keys(changes.items).length) emit({ type: 'gift', from: rock ? rock.id : 'hero', give: changes.items, delay: 0, ...(rock ? { look: 'ore-lump' } : {}) });
      found = { key: a.textKey, t: 0, names: [shown202.oreId(zone.id)] };
      return;
    }
    // During the riddle of the ferry the eye says a line of the riddle, never to wade (#182: "Hãy lội
    // qua chỗ cạn" during the riddle).
    if (a.textKey && puzzles.here() && WADE_KEYS.test(String(textOfAction(a)))) {
      say('puzzle.ferry.look');
      return;
    }
    if (a.textKey) {
      // A rock that the line names: the hero steps out of the view of it first, as at a find (#237).
      const rock = getEntity(state, shown202.oreId(zone.id));
      if (rock) found = { key: textOfAction(a), t: FIND_WAIT, names: [rock.id] };
      else say(textOfAction(a), {}, null, 'narrator', []);
      looked.set(textOfAction(a), today());
    }
    if (a.open) queue(() => openCommand({ open: a.open }));
  }
  const WADE_KEYS = /river|wade|ford|shallow/i;
  // The hero steps to the side of a thing that the hero covers on the screen (#203: the voice said that the
  // child found iron, and the hero stood in front of the rock).
  let steppingOff = false; // the hero is on the way to the side
  const OFF_SIZE = { ...FIGURES.person, r: 1.1 }; // blocks: the hero and half the width of the rock
  const OFF_RIDER = { r: 1.7, h: 3 }; // blocks: the hero on Nghé
  function stepOff(thing) {
    const h = hero();
    steppingOff = false;
    if (!thing?.position) return;
    const size = h.riding ? OFF_RIDER : OFF_SIZE;
    const points = [thing.position];
    if (clearOf(h.position, size, points, viewAz, VIEW.elevation)) return;
    const free = (q) => tileMap.walkable(Math.floor(q.x / 2), Math.floor(q.z / 2));
    const spots = ringSpots(thing.position, [2.5, 3.5, 4.5, 5.5, 6.5]).map((q) => ({ ...q, y: h.position.y }));
    const done = () => {
      steppingOff = false;
      worldCommand(state, { type: 'face', id: 'hero', x: thing.position.x, z: thing.position.z });
    };
    // A side where a person or Nghé stands in the way: then the other side of the thing.
    const go = (list, again) => {
      const spot = clearSpot(list, size, points, viewAz, VIEW.elevation, free, h.position);
      const path = spot && findWay(heroFrom(), { x: Math.floor(spot.x / 2), y: Math.floor(spot.z / 2) });
      const from = { ...h.position };
      const other = (q) => (q.x - from.x) * (spot.x - from.x) + (q.z - from.z) * (spot.z - from.z) < 0;
      steppingOff = Boolean(path);
      if (path) walkPath(path.slice(0, -1), [{ x: spot.x / 2, y: spot.z / 2 }], done, null, () => (again ? go(list.filter(other), false) : done()));
    };
    go(spots, true);
  }
  // The line of a find comes when its thing is on its way to the counter, and never in the middle of the
  // words of a person (#202: at the ferry the line of the ore came between the lines of the boatman).
  const FIND_WAIT = 0.5; // seconds
  const FIND_WALK = 3; // seconds at most: the hero steps to the side of the thing first
  let found = null; // { key, names, t (seconds), off (the time of the step to the side) }
  function stepFind() {
    if (!found) return;
    found.t += STEP;
    const talks = talker && talker.id !== 'npc:hero' && (state.tick - talker.tick) * STEP < TALK_HOLD;
    if (found.t < FIND_WAIT || talks || screen || busy || legend || raidOn()) return;
    // Just before the line, not at the press: the hero can move while a person still talks.
    if (found.off === undefined) {
      found.off = found.t;
      stepOff(getEntity(state, found.names[0]));
    }
    if (steppingOff && found.t < found.off + FIND_WALK) return;
    const { key, names } = found;
    found = null;
    say(key, {}, null, 'narrator', names);
  }

  // A talk that starts a trial far from the place of its work (#125: the healer talked at the well,
  // and her beds and baskets lay behind a house while she named them): the person says one line and
  // walks to the place, the hero walks after, and the talk opens there, with its things in view.
  const COME_AWAY = 16; // half blocks from the middle of the places of the trial: nearer, the view shows the things with the person (#241)
  const COME_NEAR = 14; // half blocks: the hero and the person are at the place (the walk of the hero ends at twelve, #241)
  const COME_WAIT = 60; // seconds: a child who walks away ends the wait
  let comeTalk = null;
  function trialOfTalk(id) {
    for (const node of Object.values(data.dialogues.get(id)?.nodes ?? {})) {
      const open = (node.effects ?? []).find((ef) => ef.open === 'trial');
      if (open) return open.id;
    }
    return null;
  }
  // The person of a small event of the day who waits for the child now (#197): { id, ref, entity }, or
  // null.
  function waitingEvent() {
    const z = query(state, 'zone').find((x) => String(x.zone.trial).startsWith('event-') && !x.zone.done);
    const id = z ? String(z.zone.trial).slice(6) : null;
    const ent = id ? getEntity(state, `event:${id}`) : null;
    return ent?.position ? { id, ref: eventDef(id)?.person, entity: ent } : null;
  }
  // While that person waits, another trial does not start (#197: a child started the trial of the
  // healer while the farmer waited for her ducks): the person of the trial says who waits.
  function eventFirst(id, npc) {
    const trial = trialOfTalk(id);
    const w = trial && !practice && !trialZone(trial) ? waitingEvent() : null;
    if (!w) return false;
    emit({ type: 'open', screen: 'callout', id: `npc:${npc}`, textKey: `event.${w.id}.others`, params: {} });
    return true;
  }
  function comeFirst(id, npc, then = () => talk(id)) {
    const def = trialDef(trialOfTalk(id));
    const person = getEntity(state, `npc:${npc}`);
    const h = hero();
    // Only a trial of a calling: the talk of a task of the story (the staffs, #66) is where the person
    // stands, and a press walks to the work after it.
    if (!def || def.kind || def.npc !== npc || practice || !person?.schedule || !h || h.riding) return false;
    const spots = Object.values(def.places).flat().map((p) => env.places[p]).filter(Boolean);
    if (!spots.length) return false;
    const mid = { x: spots.reduce((a, p) => a + p.x, 0) / spots.length, z: spots.reduce((a, p) => a + p.z, 0) / spots.length };
    if (Math.hypot(h.position.x - mid.x, h.position.z - mid.z) <= COME_AWAY) return false;
    // A free cell beside the place, on the side of the hero, for the person; the hero walks there too.
    const a0 = Math.atan2(h.position.x - mid.x, h.position.z - mid.z);
    let spot = null;
    for (let k = 0; k < 12 && !spot; k++) {
      const a = a0 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.5;
      const q = { x: mid.x + Math.sin(a) * 6, z: mid.z + Math.cos(a) * 6 };
      if (tileMap.walkable(Math.floor(q.x / 2), Math.floor(q.z / 2))) spot = q;
    }
    if (!spot) return false;
    // A walk to another work that did not end: its person gets the own place back first (#209).
    dropCome();
    comeTalk = { id, then, npc: person.id, mid, t: 0 };
    // The person leads at once (#241: "Con đi theo thầy", and the teacher stood there for the seconds of a talk; a child
    // who touched him again and again never came to the mat).
    delete person.talkStop;
    delete person.schedule.scene;
    borrow(person, 'come', spot);
    emit({ type: 'open', screen: 'callout', id: person.id, textKey: `dlg.${npc}.trial.come`, params: {} });
    walkToThing({ x: spot.x / 2 + Math.sin(a0) * 1.5, y: spot.z / 2 + Math.cos(a0) * 1.5 });
    return true;
  }
  // The walk of the person to the place of the work ends.
  function dropCome() {
    if (comeTalk) giveBack(getEntity(state, comeTalk.npc), 'come');
    comeTalk = null;
  }
  // The talk opens when the hero and the person are both at the place.
  function stepComeTalk() {
    if (!comeTalk || screen) return;
    const c = comeTalk;
    c.t += STEP;
    const person = getEntity(state, c.npc);
    const h = hero();
    const near = (e) => e && Math.hypot(e.position.x - c.mid.x, e.position.z - c.mid.z) <= COME_NEAR;
    const there = near(h) && near(person) && !walking();
    if (!there && c.t < COME_WAIT) return;
    dropCome();
    // At the end of the wait, a hero next to the person still gets the talk; a hero who walked away
    // does not.
    if (!there && !(person && h && Math.hypot(h.position.x - person.position.x, h.position.z - person.position.z) <= COME_NEAR)) return;
    worldCommand(state, { type: 'face', id: 'hero', x: person.position.x, z: person.position.z });
    worldCommand(state, { type: 'face', id: person.id, x: h.position.x, z: h.position.z });
    c.then();
  }
  // A person who walks or rides stops for a talk and turns to the hero (#163: "I pressed the talk
  // button and nobody talked, I just walked a little.").
  const TALK_STOP = 6; // seconds
  function haltFor(id) {
    const e = id ? getEntity(state, id) : null;
    const h = hero();
    if (!e?.position || !h || e.id === 'hero') return;
    // Gióng on the way to his mat at the share goes on (#226: he stood before the sacks, each touch on a sack was a
    // touch on him, and each talk stopped him there again).
    if (e === personOf('giong-hero') && getEntity(state, 'zone:share-giong')) return;
    delete e.route;
    if (e.schedule) e.schedule.scene = { x: e.position.x, z: e.position.z, until: state.tick + Math.round(TALK_STOP / STEP) };
    e.talkStop = state.tick + Math.round(TALK_STOP / STEP);
    e.position.facing = Math.atan2(h.position.x - e.position.x, h.position.z - e.position.z);
  }
  function interact(who, at) {
    log('action', { kind: 'talk' });
    worldCommand(state, { type: 'face', id: 'hero', x: at.x * 2, z: at.y * 2 });
    // The person leads the child to the work now: a touch on the person is the same walk again.
    if (who.kind === 'npc' && comeTalk?.npc === `npc:${who.id}`) {
      const c = comeTalk;
      if (comeFirst(c.id, who.id, c.then)) return;
    }
    if (who.kind === 'npc' || who.kind === 'way') haltFor(at.entity ?? (who.kind === 'way' ? `way:${who.id}` : `npc:${who.id}`));
    if (who.kind === 'npc' && callingOpen() && callingOf(who.id)) {
      callingMeet(who.id);
      return;
    }
    if (who.kind === 'npc') {
      // The child starts a station while the greeting of the place goes on: the greeting ends at
      // once, with its marks, and only the person of the station talks (#38).
      if (who.id !== practice?.greeter) endScript(state, getEntity(state, 'script:greet'), { early: true });
      // During the iron horse, a tap on the smith says the step of now, never the talk again (#126).
      if (who.id === 'smith' && horseOpen()) {
        horseStep(horseNow());
        return;
      }
      // During the task of the person, a tap asks for help: the mentor answers with one move. It
      // never opens the start talk again (docs/TASKS.md).
      const key = mentoring.taskOfPerson(`npc:${who.id}`);
      if (key) {
        // Before a try, or after a right one, the person shows the next step on the real things.
        const r = mentoring.wave(key);
        if (!r?.waiting && (!r || r.move === 'wait' || r.move === 'tryFirst')) mentoring.move(key, 'show');
        return;
      }
      // In a practice, a person who is not of the practice only greets the child: no talk of the
      // story opens there (#51).
      if (practice && !ofPractice(who.id)) {
        // A person who lies still (bé Gióng) gives the line of the narrator that says so (lie: { talk }).
        const lie = data.npcs.npcs[who.id]?.lie;
        if (lie?.talk && !profile.flags?.[lie.unless]) {
          talk(lie.talk, who.id);
          return;
        }
        const words = greetWords(who.id);
        if (words) emit({ type: 'open', screen: 'callout', id: at.entity ?? `npc:${who.id}`, textKey: words[state.tick % words.length], params: { name: profile.hero.name } });
        return;
      }
      // A person who offered a side puzzle says the puzzle again (#150).
      const offer = puzzles.offerOf(at.entity ?? `npc:${who.id}`);
      if (offer) {
        puzzles.talk(offer);
        return;
      }
      if (works.back(at.entity ?? `npc:${who.id}`)) return;
      // The person of a job of today, and bà at the end of the day (#205).
      // A story that waits for this person comes before the work of the day (#243: chú đánh cá calls the child to the river).
      const job = storyWaitsFor(who.id) ? null : dayJobOf(who.id);
      if (job) {
        const id = `${who.id}.trial`;
        if (!eventFirst(id, who.id) && !comeFirst(id, who.id, () => openDayJob(job))) openDayJob(job);
        return;
      }
      if (who.id === 'grandma' && profile.flags['prologue.started'] && !supperNow() && tetOffer()) {
        tetCall();
        return;
      }
      if (who.id === 'grandma' && supperNow()) {
        supper();
        return;
      }
      let id = pickTalk(data.npcs.npcs[who.id], profile);
      // At the place of the soldiers, Gióng says that they are here (#150: the line of "far away"
      // came at the place); "far away" is for the village and the road.
      if (id === 'giong.ready') {
        // The talk is heard as its pick too, so that a press next to Gióng does not say it again
        // (#181: "Bạn đứng ở ngã tư…" again at each press).
        heard.add(id);
        id = giongLine();
        // The line names the crossroads: the view shows it, with its star (#181).
        if (id === 'giong.here') crossroadsView();
      }
      // The people of a scene of the legend stand side by side for the camera, the person of the
      // talk in the middle (#158).
      if (data.dialogues.get(id)?.mark === 'legend') lineUp(at.entity ?? `npc:${who.id}`);
      if (!eventFirst(id, who.id) && !comeFirst(id, who.id)) talk(id, who.id);
    }
    else if (who.kind === 'event') tapEvent(who.id);
    else if (who.kind === 'puzzle') puzzles.talk(who.id);
    // The farmer of the hamlet by the mats asks for the rest of the share (#151).
    else if (who.kind === 'rest') emit({ type: 'open', screen: 'callout', id: at.entity ?? `npc:${who.id}`, textKey: 'share.rest.ask', params: {} });
    // A person of the way says the clue again, and points along the road; after the place is
    // found, a short line of the way (#150: "The talk bubble does not work! Bác does not talk.").
    else if (who.kind === 'way') {
      const id = at.entity ?? `way:${who.id}`;
      emit({ type: 'open', screen: 'callout', id, textKey: clueLine(id) ?? 'way.again', params: {} });
    }
    else if (who.kind === 'encounter') {
      // No raid of the story starts in a practice (#51).
      if (practice) return;
      const enc = map.encounters.find((e) => e.id === who.id);
      const def = data.raids?.raids[enc.raid];
      if (!def) return;
      // A raid never starts in the dark (#155): at dusk and at night the elder asks the child to rest
      // first, and the star goes to the place of rest.
      if (darkNow()) {
        openScreen({ screen: 'say' }, { speaker: 'elder', textKey: 'raid.night', params: {} });
        return;
      }
      // One line, and then the raid starts on this map. The first raid of the slingshot has its
      // own line (firstKey): it has no gate, and so no torch (#67).
      // The line of these enemies is for the first time only: at the second one the child knows them, and begins at once (#242).
      const known = Object.values(data.raids.raids).some((r) => r !== def && r.introKey === def.introKey && [].concat(r.win?.set ?? []).some((f) => profile.flags[f]));
      if (!known) say(def.firstKey && !profile.flags['raid.tool.sling'] ? def.firstKey : def.introKey);
      // No page more before the first throw (#236: "He talks and talks. Where are the monkeys??"). The talk box explains a
      // new word of this line in a small text under it (src/core/words.js).
      queue(() => startRaid(enc.raid, enc.id));
    }
  }

  const WORD_GRADE = 2; // the highest grade that gets the short line of a new word (#122)
  const RAID_PLACE = 10; // half blocks: the button starts a raid this near to the place of its wall
  const SPEAKER_NEAR = 30; // half blocks: a speaker of the rules of a raid stands this near to the wall
  // Are the enemies of an encounter near the hero (the place of the soldiers)?
  const SOLDIERS_NEAR = 60; // half blocks
  // The raids of the soldiers of Ân (#163: the thuồng luồng of the river and the scouts at the gate
  // counted as the soldiers): a raid whose enemies are soldiers or their general.
  const SOLDIER_KINDS = new Set(['soldier', 'general']);
  const soldierRaid = (id) => {
    const def = data.raids?.raids?.[id];
    const waves = [...(def?.waves ?? []), ...(def?.phases ?? []).flatMap((ph) => ph.waves ?? [])];
    return waves.some((w) => SOLDIER_KINDS.has(w.kind));
  };
  // Is the hero at the place of the soldiers (their encounter, or the wall of their raid, also after
  // a loss while they are away)?
  const soldiersNear = () => {
    const h = hero()?.position;
    if (!h) return false;
    return map.encounters.some((e) => {
      if (!soldierRaid(e.raid)) return false;
      const wall = data.raids.raids[e.raid].wall;
      const near = (x, y) => Math.hypot(x * 2 - h.x, y * 2 - h.z) <= SOLDIERS_NEAR;
      return near(e.x, e.y) || (wall && near(wall[0], wall[1]));
    });
  };
  // The soldiers of a lost raid are away until the dawn.
  const soldiersAway = () => map.encounters.some((e) => soldierRaid(e.raid) && profile.flags[`raid.${e.raid}.back`] > state.clock.minutes);
  // The line of Gióng before the raids of the soldiers (#155, #163): true at the place and at the
  // time. After a loss, they left and come back in the morning; in the dark, the trip waits for the
  // morning; at their place, they are here; far from them, the way with things that the child sees.
  function crossroadsView() {
    const h = hero()?.position;
    if (!h) return;
    const walls = map.encounters.filter((e) => soldierRaid(e.raid)).map((e) => data.raids.raids[e.raid].wall).filter(Boolean)
      .map(([x, y]) => ({ x: x * 2, y: env.groundY(x, y), z: y * 2 }))
      .sort((a, b) => Math.hypot(a.x - h.x, a.z - h.z) - Math.hypot(b.x - h.x, b.z - h.z));
    if (walls[0]) emit({ type: 'workView', key: 'crossroads', points: [{ ...h }, walls[0]], sight: [walls[0]] });
  }
  function giongLine() {
    if (soldiersAway()) return 'giong.rest';
    if (darkNow()) return 'giong.night';
    return soldiersNear() ? 'giong.here' : 'giong.ready';
  }
  // The rest until the morning (#155: after a lost raid no star showed, and "I looked everywhere,
  // there is none!"). When every target of the goal waits for the dawn, or at night when the next
  // step is a raid, the star is on a place of rest: the house of the hero in Phù Đổng, or beside
  // Nghé. There a press of the button with the picture of a mat lets the hero sleep until the dawn.
  const REST_REACH = 6; // half blocks from the place of rest
  const SLEEP_RANK = -30; // at night the sleep comes before every other act of the button
  // At night, out of a raid, a task, and a practice, the hero can sleep where the hero is (#164).
  // The rule is the same as the rule of the stars (workHere): the star of rest shows out of the area
  // of an open work, and there the button must sleep (#192: at Xóm Ruộng, 15 steps from the open work
  // of the planter, the star said to sleep, and the button was empty).
  // The work of a small event does not hold a child who stands at the place of rest at night (#203: the
  // star of the mat was there, and the button was empty): the person of the event goes home too. With
  // all the things of the event in, the count of the person comes first.
  // While the child works at it (an act a moment ago, and no tap after it), the button is its work (#207).
  const eventLets = (key) => /^(trial-)?event-/.test(key) && !eventFull(key) && !holding() && atRest() && (tapTick > (lastDone?.tick ?? -Infinity) || (state.tick - lastDone.tick) * STEP > STAR_WAIT);
  const atRest = () => {
    const spot = restSpot();
    const p = hero().position;
    return Math.hypot(spot.x * 2 - p.x, spot.y * 2 - p.z) <= REST_REACH;
  };
  const sleepNow = () => {
    // In the short night of a story there is no second sleep (#236: "Sáng rồi!" came in the middle of it).
    if (!darkNow() || raidOn() || practice || growing || stories.skyGoes()) return false;
    const key = workHere();
    return !key || eventLets(key);
  };
  // A tap on a person (the talk) or on Nghé (the ride) chooses that act, also at night.
  const tappedPerson = () => Boolean(chosen && (persons().some((p) => p.entity === chosen.id) || (getEntity(state, chosen.id)?.follow && !hero()?.riding)));
  const HOME_NEAR = 80; // map cells: in Phù Đổng, the hero rests at home
  const darkNow = () => ['dusk', 'night'].includes(timeOfDay(state.clock).part);
  const encRaid = (id) => map.encounters.find((e) => e.id === id)?.raid ?? null;
  function restNow() {
    if (raidOn() || practice || stories.skyGoes()) return null;
    const goal = goalOfNow(data, cond());
    return goal ? restOf(goal.step, profile.flags, { raidOf: encRaid, raids: data.raids?.raids ?? {}, minutes: state.clock.minutes, night: darkNow(), dayOnly: (tg) => Boolean(tg.trial && trialDef(tg.trial)?.daylight) }) : null;
  }
  // The place of rest in map cells: the door of the house of the hero (the spawn of Phù Đổng), or
  // beside Nghé, or the hero.
  function restSpot() {
    const h = heroCell();
    const home = map.layers.objects.find((o) => o.id === 'home');
    if (home && map.spawn && Math.hypot(map.spawn.x - h.x, map.spawn.y - h.y) <= HOME_NEAR) return { x: map.spawn.x, y: map.spawn.y, home: true };
    const nghe = query(state, 'follow').find((f) => f.follow.target === 'hero');
    if (nghe?.position) return { x: nghe.position.x / 2, y: nghe.position.z / 2, home: false };
    return { ...h, home: false };
  }
  // The line of the star of rest: why the child rests ("Lính quân Ân rút rồi. Sáng mai chúng quay
  // lại."), or the line of the night.
  const restLine = (rest) => (rest?.raid ? `star.rest.${rest.raid}` : 'star.rest.night');
  // The thing in the hands before a sleep (#181): a thing of a work back to its heap, a thing of the
  // way (travels) stays in the hands, any other thing on the ground in front of the hero.
  function putDownToSleep(thing) {
    if (!thing?.item || thing.item.travels) return;
    const h = hero();
    if (thing.item.home) {
      h.hands.holds = null;
      delete h.carry;
      thing.item.held = null;
      thing.hidden = false;
      thing.position = { ...h.position };
      if (backHome(state, thing)) return;
      h.hands.holds = thing.id;
      thing.item.held = 'hero';
    }
    // A plank of the bridge goes to its pile: at the feet of the hero, the button took it again and never slept.
    worldCommand(state, { type: thing.item.task ? 'stow' : 'drop', id: 'hero' });
  }
  // A thing that leaves its work goes back to its pile (#217): far from each place of its work, or at a talk about
  // the work of another person. A thing of a journey and the traps of a raid stay in the hands.
  const LEFT_WORK = 40; // half blocks
  function stow() {
    const thing = getEntity(state, holding());
    if (!thing?.item?.task || thing.item.travels || raidOn()) return;
    worldCommand(state, { type: 'stow', id: 'hero' });
  }
  function stepStow() {
    if (state.tick % 15 !== 0 || !holding() || raidOn() || hero().aboard) return;
    const thing = getEntity(state, holding());
    if (!thing?.item?.task || thing.item.travels) return;
    const places = query(state, 'zone').filter((z) => (z.zone.task === thing.item.task || z.id === `zone:${thing.item.task}`) && z.position);
    if (places.length && places.every((z) => distHb(hero().position, z.position) > LEFT_WORK)) stow();
  }
  // The child wakes at the end of the dawn, when the sky is the sky of the day (#191: "Sáng rồi!"
  // came at 6:00, and the screen stayed dark blue).
  function sleep() {
    // After the story each day starts at the house of bà.
    // The count of the bridge ends with the day (#210: in the morning the voice still counted the planks).
    mentoring.hush('bridge');
    checkAt = null;
    if (inDays() && nearHome()) return supper();
    const from = state.clock.minutes;
    state.clock.minutes = nextDawn(from, (env.day ?? DEFAULT_DAY).dawn[1]);
    emit({ type: 'sleep', from, to: state.clock.minutes });
    // The enemies of a lost raid are back, and their star shows.
    refreshPeople();
    emit({ type: 'open', screen: 'callout', id: 'hero', textKey: 'rest.morning', params: {} });
    log('sleep', { from, to: state.clock.minutes });
  }

  // The lines of the smith in the world that say "thép" (#127); the first one has the word line.
  const THEP_LINES = new Set(['smith.fair.why']);

  // Raids (data/raids.json, src/core/world/raids.js, and src/core/world/systems/raid.js) -----

  // Seconds that an enemy stops at each post: in the first two raids of a tool, and after a loss.
  // A soldier waits at a post at most 4 s (#186: "I am waiting and waiting.").
  const RAID_STOP = Object.freeze({ first: 4, lost: 4, young: 2 }); // young: at every raid up to AIM_HOLD_GRADE (#194)
  const AIM_HOLD_GRADE = 3; // the highest grade where the aimed enemy stands at every raid
  const COUNT_ONES_GRADE = 1; // the highest grade where a person counts aloud by ones (#191)
  const SHORT_RULE_GRADE = 2; // the highest grade where the rule of a tool comes in short lines (#191)
  const TRAP_WAIT_GRADE = 2; // the highest grade where a raid with a trap ask waits for the trap (#185)
  const AIM_HOLD_RAIDS = 4; // from grade 4, the raids of the slingshot where it stands too
  const raidEnt = () => getEntity(state, 'raid');
  const raidOn = () => Boolean(raidEnt());
  // The words of the lines that every raid says (#99): who comes (lính, thuồng luồng), what the
  // slingshot throws (hòn đá, nắm cơm), and where the hero stands (cổng làng, chỗ lội, ngã tư).
  function raidWords(id = raidEnt()?.raid.id) {
    const w = data.raids?.raids[id]?.words ?? {};
    const who = w.who ?? 'raid.who.soldier';
    const ball = w.ball ?? 'raid.ball.stone';
    // A word at the start of a line gets its capital letter from the translation (src/core/i18n.js).
    return { who: { key: who }, ball: { key: ball }, wall: { key: w.wall ?? 'raid.wall.gate' } };
  }
  let raidEnc = null; // the encounter of the raid now (its figure hides while the raid goes on)
  // A raid that a person of a story asks for (#225): its line, and then the raid.
  function startStoryRaid(id) {
    const def = data.raids?.raids[id];
    if (!def || practice) return;
    say(def.introKey, {}, null, def.coach);
    queue(() => startRaid(id));
  }
  // Start a raid on this map: the hero stands at the wall, and the enemies come.
  function startRaid(id, encId = null) {
    const def = data.raids?.raids[id];
    if (!def || def.map !== map.id || raidOn()) return false;
    // The tools of this raid: one new tool at most, which the raid waits for (#50, #135).
    const { tools, teach, unused, slingAfter } = raidTools(data.raids, id, profile.flags, profile.grade);
    // A raid that a child can win (#55): in the first two raids of each tool, and after a loss,
    // each enemy stops at the posts and the enemies come one at a time; after a loss, one enemy
    // less; after two losses, a helper at the wall. One new tool in a raid: no gate in the first
    // raid of the slingshot.
    const lost = Number(profile.flags[`raid.${id}.lost`] ?? 0);
    const used = Math.min(...tools.map((t) => Number(profile.flags[`raid.used.${t}`] ?? 0)));
    const easy = {
      stop: lost ? RAID_STOP.lost : used < 2 ? RAID_STOP.first : Number(profile.grade ?? 1) <= AIM_HOLD_GRADE ? RAID_STOP.young : 0,
      single: Boolean(lost) || used < 2,
      every: Number(profile.grade ?? 1) <= AIM_HOLD_GRADE,
      fewer: lost ? 1 : 0,
      help: lost >= 2,
      helper: def.helper ?? 'smith',
      without: unused,
      // At grades K to 3 the enemy that the child aims at stands until the stone lands (#124); from
      // grade 4 too, in the first raids of the slingshot. After them the enemies walk on.
      aimHold: Number(profile.grade ?? 1) <= AIM_HOLD_GRADE || Number(profile.flags['raid.used.sling'] ?? 0) < AIM_HOLD_RAIDS,
      seed: hashSeed(`${state.seed}:${id}:${profile.flags['raid.used.sling'] ?? 0}`),
      lastPost: Number(profile.flags['raid.lastpost'] ?? 0),
    };
    const raid = createRaid(data.raids, id, raidLevel(data.raids, profile.grade), lossLevel(profile), teach, easy);
    // Up to grade 2 the soldiers wait for the trap at every raid with a trap ask, not only at the
    // first raid of the traps (#185: a girl of grade 1 tapped post 2, and three soldiers were on her
    // before she held a trap).
    if (!raid.hold && raid.trapPost !== null && Number(profile.grade ?? 1) <= TRAP_WAIT_GRADE) raid.hold = { tool: 'traps' };
    raid.slingAfter = slingAfter;
    slingPull = null;
    trapPull = null;
    // A raid that nobody can lose has no other end: it shows the count and helps too, also for a child who knows the
    // slingshot (#236: a child who threw one step each time stood at the monkeys for ever).
    raidTeach = { sling: teach.includes('sling') || raid.allow >= NO_LOSS || Boolean(profile.flags[`raid.${id}.again`]), singles: 0, demo: null, shown: false, misses: 0, time: 0, help: null };
    setupRaid(state, raid, def, env, { helpers: data.raids.helperLooks, companion: data.raids.companions?.[def.companion] });
    placeHero(def.wall[0], def.wall[1]);
    worldCommand(state, { type: 'face', id: 'hero', x: raid.wall.x + raid.dir.x * 10, z: raid.wall.z + raid.dir.z * 10 });
    coachToWall(raid);
    raidEnc = encId ? persons().find((p) => p.kind === 'encounter' && p.ref === encId)?.entity ?? null : null;
    const fig = raidEnc ? getEntity(state, raidEnc) : null;
    if (fig) fig.hidden = true;
    log('action', { kind: 'raid' });
    // The elder or the smith says one line the first time that a tool comes. One tool at a time
    // (#50): the line of the first new tool now, and the line of each next new tool later, when the
    // raid does not wait and the child had some time with the tool before (see the step).
    const lines = [];
    // The drag of the slingshot comes in a later raid, after the child knows the presses (#67).
    // The drag of the slingshot only from grade 3 (#181: three young children did not understand "the
    // finger on you", and a drag only walked the hero).
    const drag = Number(profile.grade ?? 1) >= 3 && raid.tools.includes('sling') && !teach.includes('sling') && !profile.flags['raid.tool.drag'] && data.raids.toolLines?.drag;
    for (const tool of raid.tools) {
      const line = toolLine(data.raids, raid.id, tool);
      // The flag of the tool comes when the child uses it, or with a win (#141: each lost try brought
      // a new tool): a lost try says the same line again at the next try.
      if (!line || (!def.lines?.[tool] && profile.flags[`raid.tool.${tool}`])) continue;
      const speaker = tool === 'sling' && def.coach ? def.coach : line.speaker;
      // Up to grade 2, a rule comes in short lines, one sentence for each line (#191: "I got lost in
      // the middle."); the first line of the traps makes the pile glow.
      if (line.short && Number(profile.grade ?? 1) <= SHORT_RULE_GRADE) {
        line.short.forEach((key, i) => lines.push(i ? { part: tool, with: true, textKey: key, speaker } : { tool, textKey: key, speaker, ...(tool === 'traps' ? { glowPile: true } : {}) }));
        continue;
      }
      lines.push({ tool, textKey: line.textKey, speaker });
    }
    if (drag) {
      profile.flags['raid.tool.drag'] = true;
      lines.push({ tool: 'drag', textKey: drag.textKey, speaker: drag.speaker });
    }
    // The rule of the count, and the side to count from (#135: a boy counted from the side of the
    // enemy; "doesn't say which side to count from"): with the line of a new slingshot, and at the
    // start of a raid of the slingshot after a raid with no hit, or of the first raid of a day.
    const coachKey = def.coach ?? data.raids.toolLines?.sling?.speaker ?? 'elder';
    const k = lines.findIndex((l) => l.tool === 'sling');
    if (k >= 0) lines.splice(k + 1, 0, { textKey: 'raid.rule', speaker: coachKey, with: true, glow: true });
    else if (raid.tools.includes('sling') && (profile.flags['raid.hits.last'] === 0 || profile.flags['raid.rule.day'] !== today())) {
      lines.unshift({ textKey: 'raid.tool.sling', speaker: coachKey }, { textKey: 'raid.rule', speaker: coachKey, glow: true });
    }
    if (raid.tools.includes('sling')) profile.flags['raid.rule.day'] = today();
    // Post one is clear (#157: a boy counted from the soldiers, then from the hero): at the first raid
    // of a child with posts, the coach counts the posts one time from the hero, and each post glows.
    if (raid.posts.length && (raid.tools.includes('sling') || raid.tools.includes('traps')) && !profile.flags['raid.posts.counted']) {
      if (raid.trapPost !== null) profile.flags['raid.posts.counted'] = true;
      const k = lines.findIndex((l) => l.textKey === 'raid.rule');
      const count = { textKey: 'raid.posts.count', speaker: coachKey, glowAll: true, with: true };
      if (k >= 0) lines.splice(k + 1, 0, count);
      else lines.unshift(count);
    }
    raidHits = 0;
    raidAllMisses = 0;
    raidNoTool = false;
    raidTakes = 0;
    // A villager names the post for a trap (an ordinal word, no numeral), after the line of the traps.
    if (raid.trapPost !== null) {
      const n = raid.posts.findIndex((q) => q.d === raid.trapPost) + 1;
      const ask = { textKey: 'raid.trap.ask', params: { post: { key: `num.${n * raid.per}` } }, speaker: def.trapAsk ?? 'elder' };
      const k = lines.findLastIndex((l) => l.tool === 'traps' || l.part === 'traps');
      if (k >= 0) lines.splice(k + 1, 0, { ...ask, with: true });
      else lines.unshift(ask);
    }
    // The trap comes first (#165: at K the coach taught the count of the slingshot, and then the
    // villager asked for a trap at post 2, so two children of K pressed two times for the slingshot
    // rule): in a raid that asks for a trap, the count of the posts comes before the ask, and the
    // lines of the slingshot wait until the first trap is down.
    if (raid.trapPost !== null && raid.tools.includes('traps') && raid.tools.includes('sling')) {
      const slingLine = (l) => l.tool === 'sling' || l.textKey === 'raid.rule' || l.textKey === 'raid.tool.sling';
      const slingLines = lines.filter(slingLine);
      const rest = lines.filter((l) => !slingLine(l));
      const c = rest.findIndex((l) => l.textKey === 'raid.posts.count');
      const a = rest.findIndex((l) => l.textKey === 'raid.trap.ask');
      if (c > a && a >= 0) rest.splice(a, 0, ...rest.splice(c, 1));
      slingLines.forEach((l, i) => Object.assign(l, { with: i > 0, after: 'traps' }));
      lines.splice(0, lines.length, ...rest, ...slingLines);
    }
    // First the throw, then the words (#236): one line opened the raid, and the child throws. The lines of the slingshot come
    // one after another, each after a throw that missed, or when the child does not throw for THROW_WAIT seconds. The
    // line of a tool that the raid waits for comes at the start.
    if (raid.trapPost === null) {
      const isSling = (l) => ['sling', 'drag'].includes(l.tool) || ['raid.rule', 'raid.tool.sling', 'raid.posts.count'].includes(l.textKey);
      const own = raid.hold && raid.hold.tool !== 'sling' ? lines.filter((l) => (l.tool ?? l.part) === raid.hold.tool) : [];
      const later = lines.filter((l) => !isSling(l) && !own.includes(l));
      const throws = lines.filter(isSling).map((l) => ({ ...l, after: 'throw', with: l.textKey === 'raid.rule' }));
      lines.splice(0, lines.length, ...own, ...throws, ...later);
      if (!own.length && later.length) later[0].after ??= 'start';
    }
    // Now: the lines up to the first new tool, that line, and the lines that go with it; never a
    // line that waits for a tool.
    const first = lines.findIndex((l) => l.tool && !l.after);
    let now = lines.findIndex((l, i) => i > first && l.tool && !l.with);
    if (first < 0 || now < 0) now = lines.length;
    const wait = lines.findIndex((l) => l.after);
    if (wait >= 0) now = Math.min(now, wait);
    for (const l of lines) l.params = { ...raidWords(id), ...(l.params ?? {}) };
    // The person who says a rule stands where the child sees him (#157: "Then the old man talked, but
    // where is he? I don't see him."): a speaker who is not at the wall gives the line to the coach
    // at the wall, or to Nghé.
    const seen = (ref) => {
      const e = ref ? getEntity(state, `npc:${ref}`) : null;
      return Boolean(e && !e.hidden && distHb(e.position, raid.wall) <= SPEAKER_NEAR);
    };
    const atWall = getEntity(state, coachId());
    const stand = atWall && !atWall.hidden && atWall.raidCoach ? atWall.person?.ref ?? null : null;
    for (const l of lines) if (l.speaker && l.speaker !== 'nghe' && !seen(l.speaker)) l.speaker = stand ?? 'nghe';
    // Gióng says where he goes first, and rides away at once (#142, #146: "The elder said 'cột này
    // là một.' while post 1 was behind the horse."): his ride goes on while the lines of the elder
    // are open, and he is gone in about three seconds.
    if (def.leaveKey && getEntity(state, 'companion:raid')) emit({ type: 'open', screen: 'callout', id: 'companion:raid', textKey: def.leaveKey, params: {} });
    for (const l of lines.slice(0, now)) {
      // The pile of the traps glows with its line ("Bẫy ở đống này."), not after it.
      if (l.glowPile) queue(() => emit({ type: 'glowSeq', ids: [...(zoneOf('raid-traps')?.zone.items ?? [])] }));
      say(l.textKey, l.params, null, l.speaker, [], RAID_TOUCH[l.tool ?? l.part] ?? []);
      // The first post glows with the line of the side; with the count of the posts, each post.
      if (l.glow) queue(() => emit({ type: 'glowSeq', ids: ['post:1'] }));
      if (l.glowAll) queue(() => emit({ type: 'glowSeq', ids: raid.posts.map((_, i) => `post:${i + 1}`) }));
    }
    lastSaid = false;
    gateTapped = false;
    if (lines.slice(0, now).some((l) => l.tool === 'gate')) gateHint();
    toolLines = { list: lines.slice(now), t: lines[now]?.after === 'throw' ? 0 : TOOL_GAP };
    emit({ type: 'raid', on: true, id });
    emit({ type: 'hud' });
    return true;
  }
  // A tool of the raid that the child used (#141): the flag raid.tool.<tool> (the tool is known)
  // and the count raid.used.<tool> (one for each raid where the child used it).
  function toolUsed(tool) {
    const raid = raidEnt()?.raid;
    if (!raid || !raid.tools.includes(tool) || raid.usedTools?.includes(tool)) return;
    raid.usedTools = [...(raid.usedTools ?? []), tool];
    profile.flags[`raid.tool.${tool}`] = true;
    profile.flags[`raid.used.${tool}`] = Number(profile.flags[`raid.used.${tool}`] ?? 0) + 1;
  }
  const order = (o) => worldCommand(state, { type: 'raid', id: 'raid', ...o });
  // What the lines of a tool ask the child to touch (#208).
  const RAID_TOUCH = { gate: ['raid:gate'], helpers: ['raid:spot'], nghe: ['friend:nghe'] };
  // The elder stands near the wall in a raid with the slingshot (#86): he says where each stone
  // fell, and after two misses in a row he points at the enemy and then at the posts. He stands
  // off the road, across it from the posts, and goes back to his day after the raid.
  const COACH = 'npc:elder';
  // The person at the wall of the raid now: the elder, or the coach of the raid (#99: the fisher at
  // the ford of the river, where the elder does not come).
  const coachId = () => {
    const c = data.raids?.raids[raidEnt()?.raid.id]?.coach;
    return c ? `npc:${c}` : COACH;
  };
  function coachToWall(raid) {
    raidMisses = 0;
    awayTold = false;
    placeCoach(raid);
  }
  // The lines of a small event that wait for the count of its person: { key, params, person, script,
  // place (the zone), items (the things there at the check) }. When the child changed the place during
  // the count, the line is not true any more and does not come (#9: with seven stones in the hole for
  // six, the carter said "Hố cần thêm đá.").
  let verdicts = [];
  const itemsAt = (place) => (zoneOf(place)?.zone.items ?? []).join();
  function stepVerdicts() {
    if (!verdicts.length) return;
    verdicts = verdicts.filter((v) => {
      if (getEntity(state, v.script)) return true;
      if (itemsAt(v.place) === v.items) say(v.key, v.params, null, v.person);
      return false;
    });
  }
  // The elder comes to the wall also when his part of the map wakes after the start of the raid.
  function stepCoach() {
    if (state.tick % 15 !== 0) return;
    const raid = raidEnt()?.raid;
    if (raid && !raid.result) placeCoach(raid);
  }
  function placeCoach(raid) {
    const e = getEntity(state, coachId());
    if (!raid.tools.includes('sling') || !e?.schedule || e.hidden || e.raidCoach) return;
    // The first free cell near the wall, off the part of the road that stays clear in a raid
    // (KEEP_SIDE): across the road from the posts, then on the side of the posts.
    const side = { x: -raid.dir.z, z: raid.dir.x };
    const off = KEEP_SIDE + 0.5;
    const spots = [[-1.5, -off], [-3, -off], [0, -off - 1.5], [-1.5, off], [-3, off], [0, off + 1.5], [-5, -off], [-5, off]]
      .map(([a, b]) => ({ x: raid.wall.x + raid.dir.x * a + side.x * b, z: raid.wall.z + raid.dir.z * a + side.z * b }));
    const free = spots.find((p) => tileMap.walkable(Math.floor(p.x / 2), Math.floor(p.z / 2)));
    if (!free) return;
    const { x, z } = free;
    e.raidCoach = true;
    borrow(e, 'raid', { x, z });
    e.position = { x, y: env.groundY(x / 2, z / 2), z, facing: Math.atan2(raid.dir.x, raid.dir.z) };
    delete e.route;
  }
  function coachBack() {
    for (const e of state.entities.filter((x) => x.raidCoach)) {
      giveBack(e, 'raid');
      delete e.raidCoach;
    }
  }
  // The person who speaks in a raid: the coach at the wall, or Nghé.
  function raidSpeaker() {
    const coach = getEntity(state, coachId());
    const nghe = getEntity(state, 'friend:nghe');
    return coach?.raidCoach && !coach.hidden ? coach : nghe && !nghe.hidden ? nghe : null;
  }
  // The hits of the child in this raid, and the enemies that came to the gate (#135).
  let raidHits = 0;
  // The causes of a loss (#185: "I put the bẫy right, and I shot." and the line named the count):
  // the misses of the raid, and a take while the trap of the ask was not in the hands or on the
  // road.
  let raidAllMisses = 0;
  let raidNoTool = false;
  let raidTakes = 0;
  // The enemies that are left (#121): the coach says the last one, one time in a raid.
  let lastSaid = false;
  function raidRetreat() {
    const raid = raidEnt()?.raid;
    if (!raid || raid.result || lastSaid) return;
    const t = raidTally(raid);
    if (t.total < 2 || t.total - t.done !== 1) return;
    lastSaid = true;
    const who = raidSpeaker();
    const rice = data.raids?.raids[raid.id]?.words?.ball === 'raid.ball.rice';
    if (who) emit({ type: 'open', screen: 'callout', id: who.id, textKey: rice ? 'raid.last.rice' : 'raid.last', params: raidWords() });
  }
  // The gate glows, and the coach points at it, at the line of the gate and at each torch, until
  // the child taps the gate one time (#121: "I don't know where the gate is.").
  let gateTapped = false;
  function gateHint() {
    const bar = getEntity(state, 'bar:raid');
    if (!bar || gateTapped) return;
    glowing = [bar.id];
    const who = raidSpeaker();
    if (who) who.gesture = { act: 'point', x: bar.position.x, z: bar.position.z, t: 2.5 };
  }
  // The hero went far from the wall: the raid waits, and the elder calls one time in a raid.
  let awayTold = false;
  function raidAway() {
    if (awayTold) return;
    awayTold = true;
    const coach = getEntity(state, coachId());
    const nghe = getEntity(state, 'friend:nghe');
    const who = coach?.raidCoach && !coach.hidden ? coach : nghe && !nghe.hidden ? nghe : null;
    if (who) emit({ type: 'open', screen: 'callout', id: who.id, textKey: 'raid.away', params: raidWords() });
  }
  // A stone that missed: the elder (or Nghé) says if it fell short of the first enemy or flew
  // past it. No count, and no numeral.
  let raidMisses = 0;
  function raidLand(ev) {
    const raid = raidEnt()?.raid;
    if (!raid || raid.result || ev.demo) return;
    const teach = raidTeach;
    if (ev.hit) {
      raidMisses = 0;
      teach.singles = 0;
      // A hit says it (#121: "I heard 'hit'! … But no one said 'trúng rồi'."), in the words of the
      // raid: a stone at the gate, a rice ball at the river.
      const hitter = raidSpeaker();
      const rice = data.raids?.raids[raid.id]?.words?.ball === 'raid.ball.rice';
      // An enemy that takes more hits: the line says how many more (#166: "Nó ăn rồi!", and no
      // circle filled, because the circle of an enemy fills only when it goes back).
      const more = ev.left > 0 && raid.enemies.some((e) => e.id === ev.target && e.state !== 'retreat' && e.state !== 'gone');
      // A soldier who holds rice says so in the same line (#181: "Thêm một hòn đá nữa, lính sẽ lui."
      // and at once "lính này cần trúng hai lần").
      const foe = raid.enemies.find((e) => e.id === ev.target);
      if (foe) foe.hitTick = state.tick;
      const key = more && foe?.tookRice && !rice ? 'raid.hit.took' : `${rice ? 'raid.hit.rice' : 'raid.hit'}${more ? '.more' : ''}`;
      if (hitter) emit({ type: 'open', screen: 'callout', id: hitter.id, textKey: key, params: { ...raidWords(), n: { key: `num.${Math.min(10, ev.left)}` } } });
      return;
    }
    // A miss of this raid: the line of a loss names the count only after a miss (#185).
    raidAllMisses += 1;
    // Two stones in a row that were short and came from one press each: the elder shows the
    // quick presses (#93). After that, four more misses bring the help of Nghé.
    if (teach.shown) {
      teach.misses += 1;
      if (teach.misses >= RAID_HELP_MISSES) raidHelp();
    }
    const front = raid.enemies.filter((e) => e.state !== 'retreat' && e.state !== 'gone' && e.state !== 'stunned')
      .sort((a, b) => along(raid, a) - along(raid, b))[0];
    if (!front) return;
    const coach = getEntity(state, coachId());
    const near = coach?.raidCoach && !coach.hidden;
    const nghe = getEntity(state, 'friend:nghe');
    const who = near ? coach : nghe && !nghe.hidden ? nghe : null;
    // The post of the enemy at the count, never the post where he went after it (#194).
    const his = ev.post ?? postOf(raid, front);
    const short = ev.count < (ev.unit > 1 && his ? his : along(raid, front));
    teach.singles = short && ev.count <= POST_STEP ? teach.singles + 1 : 0;
    if (teach.sling && !teach.shown && !teach.demo && teach.singles >= 2 && near) {
      // Never in the middle of a count of the child (#166: four presses of a girl of grade 4 went
      // into the example of the fisher): the example waits until the child stops pressing.
      if (slingPull) teach.demoDue = true;
      else raidDemo(raid, coach);
      return;
    }
    // A count of presses says the count and the post where the stone fell, and that post glows
    // (#166: "Hòn đá rơi trước lính rồi." did not say what to do next; feedback helps when it says
    // where to go next, Hattie and Timperley 2007). A drag that is not at a post: the side only.
    // Where a post stands for more, the count is the number of the post (#237: one press is one post).
    const n = ev.unit > 1 ? Math.round(ev.count / POST_STEP) : 0;
    const fell = n > 0 ? raid.posts.findIndex((q) => Math.abs(q.d - ev.count) <= AT_POST) + 1 : 0;
    const side = short ? 'raid.miss.short' : 'raid.miss.long';
    if (who) emit({ type: 'open', screen: 'callout', id: who.id, textKey: fell === n && n > 0 ? `${side}.at` : side, params: { ...raidWords(), n: { key: `num.${n * raid.per}` }, m: { key: `num.${(raid.posts.findIndex((q) => q.d === his) + 1) * raid.per}` } } });
    if (fell > 0) emit({ type: 'glowSeq', ids: [`post:${fell}`] });
    raidMisses += 1;
    if (raidMisses < 2 || !near) return;
    raidMisses = 0;
    // The point: at the enemy, and then at the post nearest to it; the enemy and the posts up to
    // it glow one after another.
    const d = along(raid, front);
    const upTo = raid.posts.filter((q) => q.d <= d + 2.5);
    const post = upTo.at(-1) ?? raid.posts[0];
    const at = getEntity(state, front.id)?.position ?? { x: front.x, z: front.z };
    coach.gesture = { act: 'point', x: at.x, z: at.z, t: 1.8, ...(post ? { then: { act: 'point', x: post.x, z: post.z, t: 2.2 } } : {}) };
    emit({ type: 'glowSeq', ids: [front.id, ...upTo.map((q) => `post:${raid.posts.indexOf(q) + 1}`)] });
  }
  // The first raid of the slingshot (#93): { sling (the raid teaches it), singles (short stones of
  // one press in a row), demo (the shot of the elder now), shown, misses (after the demonstration),
  // time (seconds in the raid), help (the tick when Nghé and the child drive the enemy away) }.
  let raidTeach = { sling: false, singles: 0, demo: null, shown: false, misses: 0, time: 0, help: null };
  const DEMO_PRESS = 0.6; // seconds between two presses of the elder
  const DEMO_LOOK = 1.2; // seconds of "Xem ông này." before the elder looks for an enemy at a post
  const RAID_HELP_MISSES = 4;
  const RAID_HELP_TIME = 180; // seconds in the raid
  const NO_LOSS = 99; // a raid that forgives so many losses (data/raids.json: allow) is never lost
  // The elder takes the slingshot for one shot at a post with no enemy, and presses fast while he
  // says the count: the ring goes to the third post, and the stone flies there. No numeral shows.
  // The throw of the elder is a whole example on the real enemy (#151: "So the soldier is at post 3."
  // A boy pressed three times at a scout on post 4, because the elder counted to three at an empty
  // post; children copy what an adult shows, Lyons, Young, and Keil 2007): he waits until an enemy
  // stands at a post, says that post, counts the posts up to it while they glow, and the stone hits
  // that enemy. The enemies stand, and no scout lifts a torch, while he throws. Then the next enemy
  // is for the child.
  // While he shows, the raid holds (#156: a boy of grade 3 lost the raid of the river during the
  // throw of the fisher): from his first line, an enemy that comes to a post stands there, and no
  // new enemy and no torch comes; from his count to the end of the throw, every enemy stands where
  // it is (raid.still). An enemy that is past the last post when the child asks first gets one stone
  // of the coach, so that the example never costs the raid (Wood, Bruner, and Ross 1976).
  function raidDemo(raid, coach) {
    slingPull = null;
    raidTeach.demo = { t: 0, k: null, posts: 0, coach: coach.id, target: null };
    raid.demo = true;
    raid.aim = { all: true };
    const first = Math.min(...raid.posts.map((q) => q.d));
    const near = raid.enemies.filter((e) => e.state !== 'retreat' && e.state !== 'gone' && along(raid, e) < first - 0.5).sort((a, b) => along(raid, a) - along(raid, b))[0];
    if (near) {
      raidTeach.demo.pre = near.id;
      order({ act: 'shoot', count: Math.max(1, Math.round(along(raid, near))), unit: 1, demo: true });
    }
    // The coach says it as the person that it is (#99: the fisher said "Xem ông này.").
    emit({ type: 'open', screen: 'callout', id: coach.id, textKey: data.raids?.raids[raid.id]?.lookKey ?? 'raid.demo.look', params: {} });
  }
  // The enemy that stands at a post now for the throw of the coach, with the number of its post: the
  // farthest from the wall (#156: the enemy at post 1 is the next one at the gate, so the coach
  // shows on an enemy that has time).
  function standing(raid) {
    const live = raid.enemies.filter((e) => e.state !== 'retreat' && e.state !== 'gone' && e.state !== 'stunned' && !e.aside);
    const at = live.map((e) => ({ e, q: postAt(raid, along(raid, e)) })).filter((x) => x.q && x.q.d <= raid.sling.max).sort((a, b) => b.q.d - a.q.d)[0];
    return at ? { e: at.e, k: raid.posts.indexOf(at.q) + 1 } : null;
  }
  function stepRaidDemo() {
    const teach = raidTeach;
    const raid = raidEnt()?.raid;
    if (!raid || raid.result) return;
    teach.time += STEP;
    if (teach.sling && !teach.help && teach.time >= RAID_HELP_TIME) raidHelp();
    if (teach.help !== null && state.tick >= teach.help) {
      teach.help = Infinity;
      order({ act: 'drive' });
    }
    if (teach.demoDue && !slingPull && !teach.demo && !raid.result) {
      teach.demoDue = false;
      const coach = getEntity(state, coachId());
      if (coach?.raidCoach && !coach.hidden && !teach.shown) raidDemo(raid, coach);
    }
    const d = teach.demo;
    if (!d) return;
    d.t += STEP;
    // He waits until an enemy stands at a post; he never counts while the enemy stands elsewhere.
    if (d.k === null) {
      const at = d.t >= DEMO_LOOK ? standing(raid) : null;
      if (!at) return;
      d.k = at.k;
      d.target = at.e.id;
      d.t = 0;
      raid.aim = { id: at.e.id, all: true };
      raid.still = true;
      emit({ type: 'open', screen: 'callout', id: d.coach, textKey: 'raid.demo.at', params: { ...raidWords(), post: { key: `num.${d.k * raid.per}` } } });
      return;
    }
    const pace = DEMO_PRESS;
    const all = d.k;
    const due = Math.min(all, Math.floor((d.t - 1.2) / pace) + 1);
    while (d.posts < due) {
      d.posts += 1;
      emit({ type: 'open', screen: 'callout', id: d.coach, textKey: `num.${d.posts * raid.per}`, params: {} });
      emit({ type: 'pulse', id: 'ring:pull' });
      const at = `post:${d.posts}`;
      emit({ type: 'pulse', id: at });
      emit({ type: 'glowSeq', ids: [at] });
    }
    const fire = 1.2 + (all - 1) * pace + 1;
    if (!d.fired && d.t >= fire) {
      d.fired = true;
      order({ act: 'shoot', count: d.k * POST_STEP, unit: POST_STEP, demo: true });
    }
    if (d.t >= fire + 2.5) {
      emit({ type: 'open', screen: 'callout', id: d.coach, textKey: addressed(d.coach, 'mentor.first.you'), params: {} });
      teach.demo = null;
      teach.shown = true;
      teach.singles = 0;
      raid.demo = false;
      raid.still = false;
      raid.aim = null;
    }
  }
  // A wave in a raid (#99): the next step of the raid. With the slingshot, the elder shows one throw
  // the first time (#93), and then he points at the first enemy and the posts up to it and says the
  // line of the presses; with no elder at the wall, Nghé says the line.
  function raidWave() {
    const raid = raidEnt()?.raid;
    if (!raid || raid.result || raidTeach.demo) return;
    const coach = getEntity(state, coachId());
    const near = coach?.raidCoach && !coach.hidden;
    const nghe = getEntity(state, 'friend:nghe');
    const who = near ? coach : nghe && !nghe.hidden ? nghe : null;
    if (!who) return;
    // The hand says the tool of the moment (#157: the hand gave the line of the slingshot while the
    // smith asked for a trap): with a trap in the hands, or while the villager waits for the first
    // trap, the line of the trap, and the posts up to it glow.
    const trapNow = getEntity(state, holding())?.item.kind === 'trap' || (raid.trapPost !== null && !raid.trapDone && !raid.usedTools?.includes('traps'));
    if (trapNow && raid.tools.includes('traps')) {
      trapWhere();
      return;
    }
    if (!raid.tools.includes('sling')) {
      emit({ type: 'open', screen: 'callout', id: who.id, textKey: raid.introKey ?? data.raids.raids[raid.id]?.introKey, params: {} });
      return;
    }
    if (near && !raidTeach.shown) {
      raidDemo(raid, coach);
      return;
    }
    emit({ type: 'open', screen: 'callout', id: who.id, textKey: 'raid.tool.sling', params: raidWords() });
    const front = raid.enemies.filter((e) => e.state !== 'retreat' && e.state !== 'gone' && e.state !== 'stunned').sort((a, b) => along(raid, a) - along(raid, b))[0];
    if (!front) return;
    const d = along(raid, front);
    const upTo = raid.posts.filter((q) => q.d <= d + 2.5);
    const post = upTo.at(-1) ?? raid.posts[0];
    const at = getEntity(state, front.id)?.position ?? { x: front.x, z: front.z };
    if (near) coach.gesture = { act: 'point', x: at.x, z: at.z, t: 1.8, ...(post ? { then: { act: 'point', x: post.x, z: post.z, t: 2.2 } } : {}) };
    emit({ type: 'glowSeq', ids: [front.id, ...upTo.map((q) => `post:${raid.posts.indexOf(q) + 1}`)] });
  }
  // Nghé runs to the wall, and the child and Nghé drive the enemy away together: the raid ends as
  // won with help (#93: the story never stops at a raid).
  function raidHelp() {
    const teach = raidTeach;
    const raid = raidEnt()?.raid;
    if (!raid || raid.result || teach.help !== null) return;
    teach.help = state.tick + Math.round(1.6 / STEP);
    const nghe = getEntity(state, 'friend:nghe');
    if (nghe && !nghe.hidden) {
      const at = { x: raid.wall.x + raid.dir.x * 2, z: raid.wall.z + raid.dir.z * 2 };
      if (nghe.follow) nghe.follow.goal = { x: at.x, z: at.z, face: Math.atan2(raid.dir.x, raid.dir.z) };
      emit({ type: 'open', screen: 'callout', id: nghe.id, textKey: 'raid.help.nghe', params: {} });
    }
  }
  // The end of a raid: a win gives its flags, its gifts, and its talks; a loss keeps the raid for
  // another time (the enemies took some rice, and nothing else).
  function raidEnd(ev) {
    // The end of a raid that the child won says it (#121: "Nobody says I won."), before the coach
    // goes back.
    const ended = raidEnt()?.raid;
    if (ev.won && ended) {
      const who = raidSpeaker();
      const rice = data.raids?.raids[ended.id]?.words?.ball === 'raid.ball.rice';
      if (who) emit({ type: 'open', screen: 'callout', id: who.id, textKey: data.raids?.raids[ended.id]?.wonKey ?? (rice ? 'raid.won.rice' : 'raid.won'), params: raidWords(ended.id) });
    }
    coachBack();
    const r = raidEnt();
    const def = data.raids.raids[r?.raid.id];
    if (!def) return;
    profile.stats ??= {};
    log('raid', { raid: r.raid.id, won: Boolean(ev.won), help: Boolean(ev.helped) });
    profile.flags['raid.hits.last'] = raidHits;
    // A raid won with help can come again from the elder; a raid won alone ends that.
    if (ev.helped) profile.flags[`raid.${r.raid.id}.again`] = true;
    else if (ev.won) delete profile.flags[`raid.${r.raid.id}.again`];
    // The first enemy of the next raid comes to another post than the last one of this raid (#241).
    if (r.raid.lastFirst) profile.flags['raid.lastpost'] = r.raid.lastFirst;
    const replay = Boolean(ev.won && [].concat(def.win?.set ?? []).length && [].concat(def.win.set).every((f) => profile.flags[f]));
    if (ev.won && replay) {
      // A raid played again from the elder: no second gift, note, or talk.
      profile.stats.battlesWon = (profile.stats.battlesWon ?? 0) + 1;
      save('raid');
    } else if (ev.won) {
      profile.stats.battlesWon = (profile.stats.battlesWon ?? 0) + 1;
      grow('raid');
      const win = def.win ?? {};
      applyEffects(profile, [...[].concat(win.set ?? []).map((f) => ({ set: f })), ...(win.give ? [{ give: win.give }] : [])]);
      save('raid');
      if (win.give) emit({ type: 'gift', from: 'hero', give: win.give, delay: 0.6 });
      // A short, fair note with its seal (Legend or History), and a fact of history. The lines wait
      // until the last enemy ran off the road (#197).
      const lines = () => {
        if (def.noteKey) say(def.noteKey, {}, def.mark ?? null);
        // Up to grade 2 a fact of history is one short sentence in words that a child knows (#173: "I
        // don't know these grown-up words."; Beck, McKeown, and Kucan 2013); the long line comes from
        // grade 3.
        if (def.historyKey) say(Number(profile.grade ?? 1) <= WORD_GRADE && def.historyShortKey ? def.historyShortKey : def.historyKey, {}, 'history');
        // A raid with loot: the share comes when the things of the raid are gone, and the talks
        // after it.
        if (def.loot) pendingShare = { loot: def.loot, wall: r.raid.wall, dir: r.raid.dir, after: win.after ?? [], key: def.shareKey ?? 'share.start' };
        else for (const id of win.after ?? []) talk(id);
      };
      raidLines = { raid: r.raid, lines };
    } else {
      profile.stats.battlesLost = (profile.stats.battlesLost ?? 0) + 1;
      // The enemies come again at the next dawn, so that the child sleeps on it.
      profile.flags[`raid.${r.raid.id}.back`] = nextDawn(state.clock.minutes);
      // The next raid of this kind is easier (#55).
      profile.flags[`raid.${r.raid.id}.lost`] = Number(profile.flags[`raid.${r.raid.id}.lost`] ?? 0) + 1;
      save('raid');
      const lines = () => {
        // A lost raid says why (#135: "But I hit him! Why did he take the rice?"): how many enemies
        // came to the gate, or how many torches fell inside it. Then the line of the raid says who
        // left and when they come back (#50).
        const words = raidWords(r.raid.id);
        const burnt = r.raid.losses - raidTakes;
        if (raidTakes) say('raid.lost.why', { ...words, n: { key: `num.${raidTakes}` } });
        if (burnt > 0) say('raid.lost.torch', { ...words, n: { key: `num.${burnt}` } });
        // A loss says what to try (#156, #157): what was missing of the trap, and the count of the
        // slingshot, before the line of the dawn.
        // The line names only a true cause (#185): soldiers who came while the child had no trap, a
        // trap at another post, or a count that missed. A right count gets no line of the count.
        if (r.raid.trapPost !== null && !r.raid.trapDone) {
          const n = r.raid.posts.findIndex((q) => q.d === r.raid.trapPost) + 1;
          if (raidNoTool) say('raid.lost.notool', words);
          else if (!r.raid.usedTools?.includes('traps')) say('raid.lost.notrap', words);
          else say('raid.lost.trappost', { ...words, post: { key: `num.${n}` } });
        }
        else if (r.raid.tools.includes('sling') && raidAllMisses > 0) say('raid.lost.count', words);
        say(def.lostKey ?? 'raid.lost');
      };
      raidLines = { raid: r.raid, lines, until: state.tick + LOSS_WAIT / STEP };
    }
    emit({ type: 'hud' });
  }
  const HIT_TAKE = 2; // seconds: a take this soon after a hit on the same soldier goes into the line of the hit
  // An enemy at the gate took some goods: they leave the basket (never below nothing).
  function raidTake(ev) {
    // A take has its line (#124: a take was a sound only, and a boy asked if he won), also at a
    // level with no loss.
    const r = raidEnt()?.raid;
    const coach = getEntity(state, coachId());
    const nghe = getEntity(state, 'friend:nghe');
    const who = coach && !coach.hidden ? coach : nghe && !nghe.hidden ? nghe : null;
    const key = data.raids?.raids[r?.id]?.takeKey ?? 'raid.take';
    raidTakes += 1;
    const trapNow = getEntity(state, holding())?.item?.kind === 'trap';
    if (r && r.trapPost !== null && !r.trapDone && !trapNow) raidNoTool = true;
    // An enemy that the child hit and that still took: it needed one more hit (#135).
    const foe = r?.enemies.find((e) => e.id === ev.id);
    const more = foe && foe.hits > 0 && foe.hits < foe.max;
    if (foe) foe.tookRice = true;
    // Right after a hit on this soldier, one line says both (#181): "Trúng rồi! Lính này cầm gạo:
    // còn hai hòn đá nữa." It takes the place of the line of the hit.
    const hitter = raidSpeaker();
    const rice = data.raids?.raids[r?.id]?.words?.ball === 'raid.ball.rice';
    if (more && !rice && hitter && foe.hitTick !== undefined && (state.tick - foe.hitTick) * STEP < HIT_TAKE) {
      emit({ type: 'open', screen: 'callout', id: hitter.id, textKey: 'raid.hit.took', params: { ...raidWords(), n: { key: `num.${Math.min(10, foe.max - foe.hits)}` } } });
    } else if (who) emit({ type: 'open', screen: 'callout', id: who.id, textKey: more ? `${key}.more` : key, params: { ...raidWords(), ...(more ? { n: { key: `num.${foe.max}` } } : {}) } });
    const took = {};
    for (const [item, n] of Object.entries(ev.take ?? {})) {
      const have = profile.inventory[item] ?? 0;
      const k = Math.min(have, n);
      if (k <= 0) continue;
      profile.inventory[item] = have - k;
      took[item] = k;
    }
    if (Object.keys(took).length) {
      emit({ type: 'lose', to: ev.id, take: took });
      emit({ type: 'hud' });
    }
  }
  // The share of the loot behind the wall (a task of the world: src/core/world/systems/work.js).
  let pendingShare = null;
  // { raid, lines, until }: the lines after a raid, which wait for the last enemy. After a loss they
  // wait only a moment: the child wants to know why.
  let raidLines = null;
  const LOSS_WAIT = 1.5; // s
  function stepRaidLines() {
    if (!raidLines || legend) return;
    if (!(state.tick >= raidLines.until) && raidEnt()?.raid === raidLines.raid && raidLines.raid.enemies.some((e) => e.state !== 'gone')) return;
    const { lines } = raidLines;
    raidLines = null;
    lines();
  }
  function startShare() {
    const p = pendingShare;
    const def = trialDef('share');
    if (!p || !def) return;
    pendingShare = null;
    shareAfter = p.after;
    setupTrial(state, { ...def, at: p.wall, dir: p.dir, loot: p.loot, az: viewAz }, levelFor(data.trials, profile.grade), env);
    // The hero walks to the side of the pile that looks to the mats, and then the lines come: so the pile and
    // all the mats are in the view (#207: "Which one? I don't see any mat.").
    const pile = zoneOf('loot').position;
    const places = def.who.map((w) => getEntity(state, `mat:share-${w}`)?.position).filter(Boolean);
    const mid = { x: places.reduce((a, q) => a + q.x, 0) / places.length, z: places.reduce((a, q) => a + q.z, 0) / places.length };
    const n = Math.hypot(mid.x - pile.x, mid.z - pile.z) || 1;
    const side = { x: pile.x + ((mid.x - pile.x) / n) * SHARE_SIDE, z: pile.z + ((mid.z - pile.z) / n) * SHARE_SIDE };
    shareLines = { p, def, at: side, until: state.tick + SHARE_WALK / STEP };
    worldCommand(state, { type: 'walk', id: 'hero', points: [side], token: null, near: null });
    emit({ type: 'hud' });
  }
  const SHARE_SIDE = 4; // half blocks from the middle of the pile
  const SHARE_WALK = 4; // seconds: the longest wait for the walk to the pile
  let shareLines = null; // the first lines of the share, which wait for the walk of the hero
  function stepShareLines() {
    if (!shareLines || busy) return;
    if (distHb(hero().position, shareLines.at) > 2 && state.tick < shareLines.until) return;
    const { p, def } = shareLines;
    shareLines = null;
    say(p.key ?? 'share.start', { n: { key: `num.${p.loot}` } }, null, 'narrator', ['zone:loot']);
    // Whose each mat is (#138: "Nobody says how many or whose tray."): the mats glow one after the
    // other with the line, and the view shows the mats and the friends.
    queue(() => {
      const mats = def.who.map((w) => getEntity(state, `mat:share-${w}`)).filter(Boolean);
// The seats of the friends, and not where they walk now: the view stays for the whole share.
      const by = def.who.map((w) => getEntity(state, `zone:share-${w}`)?.zone.by).filter(Boolean);
      // The view first, then the line (#207).
      // The sacks of the pile are in the view too (#196): on a phone, the half of them was cut at the edge.
      const pile = query(state, 'item').filter((e) => e.id.startsWith('sack:share:') && !e.hidden);
      if (mats.length) emit({ type: 'workView', key: 'share', points: [...[...mats, ...pile].map((e) => ({ ...e.position })), ...by.map((p) => ({ x: p.x, y: p.y, z: p.z }))], sight: mats.map((m) => ({ ...m.position })), turn: false });
      emit({ type: 'open', screen: 'callout', id: shareVoice(), textKey: 'share.mats', params: {} });
      // A loot with a rest: the first line says where the rest goes (#167: "nobody tells me what to
      // do with the extra one").
      if (p.loot % def.who.length) emit({ type: 'open', screen: 'callout', id: shareVoice(), textKey: 'share.rest.rule', params: {}, happened: true });
      emit({ type: 'glowSeq', ids: mats.map((m) => m.id) });
    });
  }
  // The voice of the share: Nghé, by the mats (else the narrator in a callout of the hero).
  const shareVoice = () => (getEntity(state, 'friend:nghe') ? 'friend:nghe' : 'hero');
  // "Your mat", and never "the mat of you" (#241). part: mat at the start of a sentence, of in it.
  const matName = (who, part = 'mat') => ({ key: `share.${part}.${who}` });
  const SHARE_WHO = { hero: 'share.who.hero', nghe: 'share.who.nghe', giong: 'share.who.giong' };
  // A tap on a mat of the share says its count (#138: "I cannot see who has how many bags.").
  function shareCount(id) {
    const who = String(id).replace(/^(mat|zone):share-/, '');
    const z = getEntity(state, `zone:share-${who}`)?.zone;
    if (!z || !SHARE_WHO[who]) return;
    const n = z.items.length;
    emit({ type: 'open', screen: 'callout', id: shareVoice(), textKey: n ? 'share.count' : 'share.count.none', params: { who: { key: SHARE_WHO[who] }, n: { key: `num.${n}` } } });
    emit({ type: 'glowSeq', ids: [`mat:share-${who}`] });
  }
  // With a sack in the hands, a tap on a mat chooses it (#177): the mat glows, and the hero walks to
  // the side of the mat; the press then puts the sack on it.
  function chooseMat(zoneId) {
    const wz = zoneId ? getEntity(state, zoneId) : null;
    if (!wz?.zone || wz.zone.rule !== 'share') return false;
    emit({ type: 'glowSeq', ids: [zoneId.replace(/^zone:/, 'mat:')] });
    const hp = hero().position;
    const p = nearIn(wz, hp);
    if (distHb(hp, p) > REACH) goTo({ x: wz.zone.x, z: wz.zone.z }, zoneId, null, standOf(wz));
    else chosen = { id: zoneId, along: null };
    return true;
  }
  // Fewer touches for each sack up to grade 1 (#185: ten sacks were about 30 touches at K, "so much
  // walking"): with empty hands, a tap on a mat walks to the pile, takes a sack, and walks to that
  // mat; then a press puts it. Two touches for each sack, still one sack at a time.
  const SACK_GRADE = 1;
  let matAfterPick = null; // { zone, t } the mat of a tap, until the sack is in the hands
  function fetchForMat(zoneId) {
    if (Number(profile.grade ?? 1) > SACK_GRADE || holding() || !zoneId) return false;
    const share = trialZone('share');
    if (!share || share.zone.done) return false;
    const sack = (zoneOf('loot')?.zone.items ?? []).map((id) => getEntity(state, id)).find((e) => e && !e.item.held);
    if (!sack) return false;
    emit({ type: 'glowSeq', ids: [zoneId.replace(/^zone:/, 'mat:')] });
    const p = middleOf(sack);
    matAfterPick = { zone: zoneId, t: state.tick };
    walkToThing({ x: p.x / 2, y: p.z / 2 }, () => worldCommand(state, { type: 'pick', id: 'hero', item: sack.id }));
    return true;
  }
  function stepMatAfterPick() {
    if (!matAfterPick) return;
    if (holding()) {
      const z = matAfterPick.zone;
      matAfterPick = null;
      chooseMat(z);
    } else if ((state.tick - matAfterPick.t) * STEP > 12) matAfterPick = null;
  }
  // A put on a mat of the share: the owner of the mat says its count (#177: "No word after a put.").
  // "Chiếu của Gióng: hai bao."
  function sharePut(ev) {
    if (ev.id !== 'hero' || !/^share-/.test(ev.zone)) return;
    const who = ev.zone.slice(6);
    const z = zoneOf(ev.zone)?.zone;
    if (!z || !SHARE_WHO[who]) return;
    const owner = who === 'nghe' ? getEntity(state, 'friend:nghe') : who === 'giong' ? (personOf('giong-hero') ?? getEntity(state, 'by:share-giong')) : null;
    const id = owner && !owner.hidden ? owner.id : shareVoice();
    emit({ type: 'open', screen: 'callout', id, textKey: z.items.length === 1 ? 'share.put.one' : 'share.put', params: { mat: matName(who), n: { key: `num.${Math.min(150, z.items.length)}` } } });
  }
  // A share that is not equal: which mat has more (#138), and what to do next (#167: a boy of
  // grade 2 heard "Chiếu của Nghé nhiều hơn." again and again, and carried sacks for about 100
  // commands; feedback helps when it says where to go next, Hattie and Timperley 2007): a mat with
  // two more than another gives one sack to that mat; a mat with one more gives one back to the
  // pile. The mat, and then the place where the sack goes, glow.
  function shareMore(counts) {
    const def = trialDef('share');
    if (!def || !counts?.length) return;
    const most = Math.max(...counts);
    const least = Math.min(...counts);
    const who = def.who[counts.indexOf(most)];
    const to = def.who[counts.indexOf(least)];
    const move = most - least >= 2;
    emit({ type: 'open', screen: 'callout', id: shareVoice(), textKey: move ? 'share.more.move' : 'share.more.back', params: { mat: matName(who), from: matName(who, 'of'), to: matName(to, 'of') } });
    emit({ type: 'glowSeq', ids: [`mat:share-${who}`, move ? `mat:share-${to}` : 'zone:loot'] });
  }
  let shareAfter = [];
  // The share is fair: the sacks of the hero go to the basket as bowls of rice, the rest stays
  // for the village, and the things of the share go away.
  function shareDone() {
    const sacks = getEntity(state, 'zone:share-hero')?.zone.items.length ?? 0;
    const rest = zoneOf('loot')?.zone.items.length ?? 0;
    // The line of the result (#138: "I shared the rice bags but nobody told me if I did it right.").
    say(rest ? 'share.result' : 'share.result.none', { n: { key: `num.${sacks}` }, rest: { key: `num.${rest}` } });
    if (sacks) {
      applyEffects(profile, [{ give: { rice: sacks } }]);
      emit({ type: 'gift', from: 'hero', give: { rice: sacks }, delay: 0.3 });
    }
    save('share');
    // Nobody goes away while the voice counts (#241: Gióng and the mats were gone, and the voice said "Three sacks on each
    // mat."): the things and the people stay until the child closed the line.
    queue(shareAway);
  }
  function shareAway() {
    const rest = zoneOf('loot')?.zone.items.length ?? 0;
    const matsAt = ['hero', 'nghe', 'giong'].map((w) => getEntity(state, `mat:share-${w}`)?.position).filter(Boolean).map((p) => ({ ...p }));
    for (const e of [...state.entities]) {
      if (e.item?.task === 'trial-share' || e.zone?.task === 'trial-share' || e.id === 'zone:trial-share' || String(e.id).startsWith('mat:share-') || String(e.id).startsWith('by:share-')) removeEntity(state, e.id);
    }
    const friend = query(state, 'follow').find((f) => f.follow.target === 'hero');
    if (friend) delete friend.follow.goal;
    // The person of the rest waits by the mats (#151: "This walk is the longest part, I'm getting
    // bored."): one tap and one press, and the next raid does not wait for a far walk.
    if (rest) {
      restNear(matsAt);
      giveRest(rest);
    }
    emit({ type: 'hud' });
    for (const id of shareAfter) talk(id);
    shareAfter = [];
  }
  // The rest of the loot: a red cloth with the sacks goes into the hands of the hero. The child
  // carries it to one of the people of the rest in the village (giveGift).
  // The rest of the share goes to a person by the mats (#151: "This walk is the longest part, I'm
  // getting bored."): a farmer of the hamlet by the hills comes to the mats, REST_NEAR half blocks
  // from their middle on the side away from the camera, and takes the rest for the hamlet with one
  // tap and one press; then the farmer goes home.
  const REST_NEAR = 8;
  const REST_REF = 'hamlet';
  function restNear(mats) {
    if (!mats.length || !trialDef('share')?.rest?.[REST_REF]) return;
    const mid = { x: mats.reduce((a, p) => a + p.x, 0) / mats.length, z: mats.reduce((a, p) => a + p.z, 0) / mats.length };
    const cx = Math.sin(viewAz);
    const cz = Math.cos(viewAz);
    let at = null;
    for (const r of [REST_NEAR, REST_NEAR - 3, REST_NEAR + 4, REST_NEAR + 8]) {
      for (const k of [0, 1, -1, 2, -2, 3, -3, 4, -4, 5, -5, 6]) {
        const a = Math.atan2(-cx, -cz) + k * 0.5;
        const q = { x: mid.x + Math.sin(a) * r, z: mid.z + Math.cos(a) * r };
        if (tileMap.walkable(Math.floor(q.x / 2), Math.floor(q.z / 2))) {
          at = q;
          break;
        }
      }
      if (at) break;
    }
    if (!at) return;
    removeEntity(state, `npc:${REST_REF}`);
    const hc = heroCell();
    addEntity(state, {
      id: `npc:${REST_REF}`,
      chunk: chunkOf(Math.floor(hc.x), Math.floor(hc.y)),
      person: { kind: 'rest', ref: REST_REF },
      position: pointAt(at, Math.atan2(mid.x - at.x, mid.z - at.z)),
      motion: { vx: 0, vz: 0, speed: 0 },
      solid: { r: 1.8 },
      look: data.raids?.restLook ?? 'mother',
    });
  }
  function giveRest(n) {
    const h = hero();
    const id = `gift:${state.tick}`;
    const look = `gift-${Math.min(2, n)}`;
    addEntity(state, { id, keep: true, item: { kind: 'gift', size: 1, task: 'gift', zone: null, held: 'hero', set: false, travels: true }, hidden: true, position: { ...h.position }, look });
    h.hands.holds = id;
    h.carry = look;
    // One number and one person (#141: "Before it said ONE extra bag, now it says some bags?").
    say(getEntity(state, `npc:${REST_REF}`) ? 'share.rest.hamlet' : 'share.rest', { n: { key: `num.${n}` } });
  }
  function raidOver() {
    coachBack();
    const fig = raidEnc ? getEntity(state, raidEnc) : null;
    if (fig) fig.hidden = false;
    raidEnc = null;
    refreshPeople();
    emit({ type: 'raid', on: false });
  }
  // The slingshot is at the wall: the hero walks back there first when the hero is away.
  // unit: half blocks of one step of the pull (a post for the big button, #55).
  function shootFromWall(count, unit = 1) {
    const wall = raidEnt()?.raid.wall;
    if (!wall) return;
    if (distHb(hero().position, wall) <= 2) order({ act: 'shoot', count, unit });
    else walkTo([{ x: wall.x / 2, y: wall.z / 2 }], () => order({ act: 'shoot', count, unit }));
  }
  // A tap on the road with a trap in the hands: the hero walks there, and the place on the road is
  // the target of the button.
  function tapRaidRoad(hit) {
    const held = getEntity(state, holding());
    if (held?.item.kind !== 'trap') return false;
    const at = roadPoint(state, { x: hit.x * 2, z: hit.y * 2 });
    if (!at) return false;
    // The tap is the newest choice of the child: it ends a count of presses (#9: after one press too
    // early, each tap on the third post and its press only added one to the count).
    trapPull = null;
    trapGoal = null;
    // The hero stays at the wall when the place is in reach from there.
    if (distHb(hero().position, at) <= REACH + 2) {
      chosen = { id: 'zone:raid-road', along: { x: at.x, z: at.z } };
      worldCommand(state, { type: 'face', id: 'hero', x: at.x, z: at.z });
    } else goTo(at, 'zone:raid-road', { x: at.x, z: at.z });
    return true;
  }
  // A tap on post n (from 1) with a trap in the hands: a tap on the road at that post. True when the
  // tap was for the trap.
  // The point of the road at the post nearest to a point (half blocks), or null.
  function nearPost(raid, p) {
    if (!raid.posts.length) return null;
    const d = along(raid, p);
    const q = raid.posts.reduce((a, b) => (Math.abs(b.d - d) < Math.abs(a.d - d) ? b : a));
    return { x: raid.wall.x + raid.dir.x * q.d, z: raid.wall.z + raid.dir.z * q.d, d: q.d };
  }
  // The point of the road at post k (from 1).
  function postPoint(raid, k) {
    const q = raid.posts[Math.max(0, Math.min(raid.posts.length, k) - 1)];
    return { x: raid.wall.x + raid.dir.x * q.d, z: raid.wall.z + raid.dir.z * q.d, d: q.d };
  }
  // The count of the presses with a trap in the hands (#165): { posts, t (seconds since the last
  // press) }, or null. At TRAP_WAIT seconds the hero walks to that post and puts the trap there.
  let trapPull = null;
  function stepTrap() {
    if (!trapPull) return;
    const r = raidEnt()?.raid;
    const held = getEntity(state, holding());
    if (!r || r.result || held?.item.kind !== 'trap') {
      trapPull = null;
      return;
    }
    // The count waits while a screen is up (#175): it goes on after the screen.
    if (screen || busy) return;
    trapPull.t += STEP;
    if (trapPull.t < trapWait(r)) return;
    const q = postPoint(r, trapPull.posts);
    trapPull = null;
    chosen = { id: 'zone:raid-road', along: q };
    putTrapAt(q);
  }
  // The hero puts the trap in the hands on the road at a point (half blocks); from away, he walks there
  // first. trapGoal: that point during the walk; a press on the way keeps it, and a tap on another
  // place of the road or a tap away ends it.
  let trapGoal = null;
  function putTrapAt(q) {
    const put = () => {
      const goal = trapGoal;
      trapGoal = null;
      if (goal !== q || trapPull || getEntity(state, holding())?.item.kind !== 'trap') return;
      worldCommand(state, { type: 'put', id: 'hero', zone: 'raid-road', at: { x: q.x, z: q.z } });
    };
    trapGoal = q;
    if (distHb(hero().position, q) <= REACH + 1) {
      worldCommand(state, { type: 'face', id: 'hero', x: q.x, z: q.z });
      put();
    } else walkToThing({ x: q.x / 2, y: q.z / 2 }, put);
  }
  // A tap with a trap in the hands on a person, an enemy, or Nghé who stands at a post is a tap on
  // that post (#157: the soldier, the villager of the flag, and Nghé stood at post 2, and the tap
  // went to the people). Return the number of the post, or 0.
  const POST_TAP = 2; // half blocks from a post
  function postOfTap(id) {
    const raid = raidEnt()?.raid;
    const held = getEntity(state, holding());
    if (!raid || held?.item.kind !== 'trap') return 0;
    const e = getEntity(state, id);
    let p = e?.position;
    // An enemy of the raid is not an entity of the world: its place is in the raid.
    const foe = raid.enemies.find((x) => x.id === id || `raider:${x.id}` === id || id === `enemy:${x.id}`);
    if (!p && foe) p = { x: foe.x, z: foe.z };
    if (!p) return 0;
    const k = raid.posts.findIndex((q) => Math.hypot(raid.wall.x + raid.dir.x * q.d - p.x, raid.wall.z + raid.dir.z * q.d - p.z) <= POST_TAP);
    return k + 1;
  }
  function tapPost(n) {
    const post = getEntity(state, `post:${n}`);
    return Boolean(post) && tapRaidRoad({ x: post.position.x / 2, y: post.position.z / 2 });
  }
  // The place of the trap that the villager asks for (#135): the line, and the posts up to it glow.
  function trapWhere() {
    const raid = raidEnt()?.raid;
    if (!raid || raid.trapPost === null || raid.trapDone) return;
    const n = raid.posts.findIndex((q) => q.d === raid.trapPost) + 1;
    const who = raidSpeaker();
    if (who) emit({ type: 'open', screen: 'callout', id: who.id, textKey: n === 1 ? 'raid.trap.where.one' : 'raid.trap.where', params: { post: { key: `num.${n * raid.per}` } } });
    emit({ type: 'glowSeq', ids: raid.posts.slice(0, n).map((_, i) => `post:${i + 1}`) });
  }
  // A word after the gate (#151: "Did I do it right or wrong? Nobody told me."): the bar stopped a
  // torch, the first WORD_TIMES times in a raid; a torch went over the open gate: what happened and
  // what to do, and the gate glows. A snap of a trap: the trap holds the enemy, and the child
  // counts and shoots, the first WORD_TIMES times.
  const WORD_TIMES = 2;
  function gateWord(type) {
    const raid = raidEnt()?.raid;
    const who = raidSpeaker();
    if (!raid || !who) return;
    raid.words ??= {};
    if (type === 'stop') {
      raid.words.stop = (raid.words.stop ?? 0) + 1;
      if (raid.words.stop <= WORD_TIMES) emit({ type: 'open', screen: 'callout', id: who.id, textKey: 'raid.gate.stopped', params: {} });
      return;
    }
    emit({ type: 'open', screen: 'callout', id: who.id, textKey: 'raid.gate.burn', params: raidWords() });
    const bar = getEntity(state, 'bar:raid');
    if (bar) {
      glowing = [bar.id];
      who.gesture = { act: 'point', x: bar.position.x, z: bar.position.z, t: 2.5 };
    }
  }
  function snapWord() {
    const raid = raidEnt()?.raid;
    const who = raidSpeaker();
    if (!raid || !who) return;
    raid.words ??= {};
    raid.words.snap = (raid.words.snap ?? 0) + 1;
    if (raid.words.snap <= WORD_TIMES) emit({ type: 'open', screen: 'callout', id: who.id, textKey: 'raid.trap.snap', params: raidWords() });
  }
  // A trap on the road: at the post of the villager it is right; at another post, the villager says
  // the place again.
  function trapPlaced(ev) {
    const raid = raidEnt()?.raid;
    if (!raid) return;
    if (ev.right) {
      const who = raidSpeaker();
      if (who) emit({ type: 'open', screen: 'callout', id: who.id, textKey: 'raid.trap.right', params: {} });
      // The hero walks back to the wall by himself, and the next enemy waits for it (#194): the count
      // of the posts starts at the wall.
      startReturn(raid);
      chosen = null;
      goTo({ x: raid.wall.x, z: raid.wall.z }, null, null, { x: raid.wall.x, z: raid.wall.z }, { exact: true });
      return;
    }
    // A trap at another post: where it is, and where it goes (#151: "The voice said again Bẫy đặt ở
    // cột ba nhé - did I do it wrong? I dont know."). Away from every post: the place only.
    const at = Number.isFinite(ev.d) ? postAt(raid, ev.d) : null;
    const who = raidSpeaker();
    if (at && who && raid.trapPost !== null && !raid.trapDone) {
      const n = raid.posts.findIndex((q) => q.d === raid.trapPost) + 1;
      const k = raid.posts.indexOf(at) + 1;
      emit({ type: 'open', screen: 'callout', id: who.id, textKey: 'raid.trap.wrong', params: { at: { key: `num.${k * raid.per}` }, post: { key: `num.${n * raid.per}` } } });
      emit({ type: 'glowSeq', ids: raid.posts.slice(0, n).map((_, i) => `post:${i + 1}`) });
      return;
    }
    trapWhere();
  }
  // The button in a raid: pick up a trap at the heap of traps; put the trap in the hands on the road
  // (at the place of the tap, or at the post of the count of the presses), where a ghost shows it.
  function raidAction() {
    const hp = hero().position;
    if (bambooNow()) return { act: 'pick', icon: 'hand-pick', target: 'bamboo:raid', run: pullBamboo };
    const held = getEntity(state, holding());
    if (held?.item.kind === 'trap') {
      const r = raidEnt()?.raid;
      // A tap on the road chose the place: the press puts the trap there (a tap goes there, the
      // button does it).
      const tapped = chosen?.id === 'zone:raid-road' && chosen.along ? chosen.along : walking() ? trapGoal : null;
      // Also while the hero still walks there (#9: a press on the way was "một", and the trap went to
      // the first post, though the child tapped the third one).
      if (tapped && !trapPull) {
        const point = { x: tapped.x, z: tapped.z };
        return { act: 'put', icon: 'hand-put', target: 'zone:raid-road', ghost: { look: held.look, x: point.x, y: hp.y, z: point.z, facing: 0 }, run: () => putTrapAt(point) };
      }
      // Else one press is one post, as for the slingshot (#165: four children of K to grade 2
      // pressed two times for "cột hai", and the trap went to the nearest post; a young child counts
      // one word for each thing, and the last word is the number, Gelman and Gallistel 1978). Each
      // press moves the ghost of the trap one post from the wall and says the count; TRAP_WAIT
      // seconds after the last press the hero puts the trap at that post (also from away from the
      // road, #157).
      if (!r?.posts.length) return null;
      const k = Math.max(1, trapPull?.posts ?? 1);
      const q = postPoint(r, k);
      return { act: 'put', icon: 'hand-put', target: 'zone:raid-road', keys: ['zone:raid-road'], ghost: { look: held.look, x: q.x, y: hp.y, z: q.z, facing: 0 }, run: () => {
        const n = Math.min(r.posts.length, (trapPull?.posts ?? 0) + 1);
        // A slow count of the trap: the slingshot waits as long (#9).
        if (trapPull?.t > FIRE_WAIT) slowCount = true;
        trapPull = { posts: n, t: 0 };
        emit({ type: 'open', screen: 'callout', id: 'hero', textKey: `num.${n}`, params: {}, hand: true });
        later.push(() => {
          emit({ type: 'pulse', id: `post:${n}` });
          emit({ type: 'glowSeq', ids: [`post:${n}`] });
        });
      } };
    }
    if (held) return null;
    const traps = query(state, 'item', 'position').filter((e) => e.item.kind === 'trap' && !e.item.set && !e.item.held && !e.hidden && e.item.zone !== 'raid-road' && distHb(hp, e.position) <= REACH);
    const trap = traps.sort((a, b) => distHb(hp, a.position) - distHb(hp, b.position))[0];
    // A trap in the hands: the first raid of the traps goes on (#50). A tap on any free trap
    // chooses this pick: the walk to a far trap stops at the nearest one (#60).
    const free = query(state, 'item').filter((e) => e.item.kind === 'trap' && !e.item.set && e.item.zone !== 'raid-road').map((e) => e.id);
    if (trap) return { act: 'pick', icon: 'hand-pick', target: trap.id, keys: free, run: () => { worldCommand(state, { type: 'pick', id: 'hero', item: trap.id }); order({ act: 'release', tool: 'traps' }); trapWhere(); } };
    // While a villager waits for the first trap, the button is the pick with a walk to the pile,
    // not the slingshot (#151: a press threw a stone at an empty road).
    const rr = raidEnt()?.raid;
    const pile = free.map((id) => getEntity(state, id)).filter((e) => e?.position && !e.item.held && !e.hidden).sort((a, b) => distHb(hp, a.position) - distHb(hp, b.position))[0];
    if (rr && !rr.result && rr.trapPost !== null && !rr.trapDone && !rr.usedTools?.includes('traps') && pile) {
      return { act: 'pick', icon: 'hand-pick', target: pile.id, keys: free, go: true, run: () => goTo({ x: pile.position.x, z: pile.position.z }, pile.id) };
    }
    // Nothing else in reach: the big button is the slingshot (#50, #55). Each press adds one post
    // to the pull (a red band on the band); the stone flies one second after the last press, or at
    // once after a tap on the hero. A child counts the presses, not the time.
    const r = raidEnt()?.raid;
    if (!r || r.result || !r.tools.includes('sling')) return null;
    // The slingshot is in the hands of the elder (#93).
    if (raidTeach.demo) return null;
    // Up to grade 1, a raid of the traps has the slingshot only after the first trap is down (#157).
    if (r.slingAfter && !r.usedTools?.includes(r.slingAfter)) return null;
    return { act: 'sling', icon: 'sling', target: 'hero', run: () => {
      const most = Math.floor(r.sling.max / POST_STEP);
      if (!slingPull && r.aimHold && (state.tick - firedTick) * STEP < STILL_COUNTS) slowCount = true;
      // At the longest pull the next press adds nothing, and the wait goes on (#9: with a press each
      // second the stone never flew).
      const full = slingPull?.posts === most;
      slingPull = { posts: Math.min(most, (slingPull?.posts ?? 0) + 1), t: full ? slingPull.t : 0 };
      // Each press says its count (#166): the last word is the number of the post. A press that adds nothing says
      // nothing (#236: "sáu" came two times).
      if (!full) emit({ type: 'open', screen: 'callout', id: 'hero', textKey: `num.${slingPull.posts * r.per}`, params: {}, hand: true });
      // The ring and the post of the pull pulse at each press (#93).
      later.push(() => {
        emit({ type: 'pulse', id: 'ring:pull' });
        emit({ type: 'pulse', id: `post:${slingPull?.posts ?? 1}` });
      });
    } };
  }
  // The enemy that the child aims at (#124): while the child pulls, the enemy nearest to the count
  // (or nearest to the wall, before the count reaches it); while the stone flies, the same one. At
  // grades K to 3, and in the first raids of the slingshot from grade 4, it stands, and the other
  // enemies in reach stand while the child counts (raid.aim in src/core/world/raids.js). In a later
  // raid from grade 4 the enemies walk on, and the coach says it once, at the first pull.
  function aimAt(r) {
    const flying = r.stones.some((st) => !st.done && !st.demo);
    const pulling = Boolean(slingPull) || dragPull > 0;
    if (r.result || (!pulling && !flying)) {
      if (r.aim) freeAnchors(r);
      r.aim = null;
      return;
    }
    if (!r.aimHold) {
      if (pulling && r.stop === 0 && !raidTeach.walkSaid && r.enemies.some((e) => e.state === 'walk')) {
        raidTeach.walkSaid = true;
        const coach = getEntity(state, coachId());
        if (coach && !coach.hidden) emit({ type: 'open', screen: 'callout', id: coach.id, textKey: 'raid.walking', params: raidWords() });
      }
      return;
    }
    // While the stone flies, only the enemy of the pull stands; a shot with no pull (a drag that
    // ended at once) holds no one.
    if (!pulling) {
      if (r.aim) r.aim.all = false;
      return;
    }
    // At the first press each enemy gets its nearest post and stands there (#194, anchorAll).
    if (!r.aim?.all) anchorAll(r);
    const live = r.enemies.filter((e) => e.anchor != null && e.state !== 'retreat' && e.state !== 'gone' && e.state !== 'stunned');
    if (!live.length) {
      r.aim = null;
      return;
    }
    const to = r.pull > 0 ? r.pull : 0;
    const near = live.reduce((a, e) => (Math.abs(e.anchor - to) < Math.abs(a.anchor - to) ? e : a));
    // While the child counts, all the enemies stand: the child may count any of them.
    r.aim = { id: near.id, all: true };
  }
  // The stone of the pull of the button flies now.
  function fireSling() {
    const count = pullCount();
    slingPull = null;
    firedTick = state.tick;
    if (count >= 1) shootFromWall(count, POST_STEP);
  }
  // One step of the pull of the button: the stone flies FIRE_WAIT seconds after the last press.
  function stepSling() {
    const r = raidEnt()?.raid;
    // The posts up to the pull light up, and a ring lies on the road at the count.
    if (r) r.pull = raidTeach.demo ? raidTeach.demo.posts * POST_STEP : slingPull ? pullCount() : dragPull;
    if (r) aimAt(r);
    if (!slingPull || screen || busy) return;
    slingPull.t += STEP;
    if (slingPull.t >= (slowCount ? SLOW_WAIT : FIRE_WAIT)) fireSling();
  }
  // The lines of the new tools that wait (the first raid of more than one tool), and the seconds
  // before the next one.
  let toolLines = { list: [], t: 0 };
  const TOOL_GAP = 6;
  // A raid that waits for a new tool (raid.hold) never waits for ever (#9: the second raid of the
  // soldiers waited for a tap on the straw flag; its line came one time, and a child who missed it
  // stood at an empty road). The big button throws the slingshot and takes a trap, so these two tools
  // come with a press; another tool needs a tap on its thing: after HOLD_AGAIN seconds the line comes
  // again and the thing glows, and after HOLD_MOST seconds the raid goes on without the tool.
  const HOLD_AGAIN = 12;
  const HOLD_MOST = 30;
  let toolHold = { tool: null, t: 0, told: false };
  function stepToolHold() {
    const r = raidEnt()?.raid;
    const tool = r && !r.result ? r.hold?.tool ?? null : null;
    if (!tool || tool === 'sling' || tool === 'traps') {
      toolHold = { tool: null, t: 0, told: false };
      return;
    }
    if (toolHold.tool !== tool) toolHold = { tool, t: 0, told: false };
    // The trap of the villager comes first, and the time of a line on the screen does not count.
    if (busy || screen || r.demo || r.away || (r.trapPost !== null && !r.trapDone)) return;
    toolHold.t += STEP;
    if (!toolHold.told && toolHold.t >= HOLD_AGAIN) {
      toolHold.told = true;
      const line = toolLine(data.raids, r.id, tool);
      const who = raidSpeaker();
      if (line && who) emit({ type: 'open', screen: 'callout', id: who.id, textKey: line.textKey, params: raidWords() });
      const what = { helpers: ['spot'], water: ['water'], fire: ['fire', 'forge'], lightning: ['lightning'], bamboo: ['bamboo'], gate: ['gate'] }[tool] ?? [];
      const ids = tool === 'nghe' ? ['friend:nghe'] : [...query(state, 'raidTap').filter((e) => what.includes(e.raidTap.what)).map((e) => e.id), ...query(state, 'source').filter((e) => what.includes(e.source.kind ?? e.source.id)).map((e) => e.id)];
      if (ids.length) emit({ type: 'glowSeq', ids });
    }
    if (toolHold.t >= HOLD_MOST) order({ act: 'release', tool });
  }
  // The strike that ends the raid of the general waits for the bamboo (#9: the call came one time in
  // a talk, and the button still showed the slingshot): the clump glows, the big button takes the
  // bamboo as a tap does, and Gióng calls again each BAMBOO_AGAIN seconds.
  const BAMBOO_AGAIN = 10;
  let bambooWait = 0;
  const bambooNow = () => {
    const r = raidEnt()?.raid;
    return Boolean(r && !r.result && r.bamboo && !r.bamboo.pulled && getEntity(state, 'bamboo:raid'));
  };
  function stepBamboo() {
    if (!bambooNow() || busy || screen || legend) return;
    if (bambooWait <= 0) {
      const first = bambooWait === 0;
      bambooWait = BAMBOO_AGAIN;
      emit({ type: 'glowSeq', ids: ['bamboo:raid'] });
      const giong = getEntity(state, 'companion:raid');
      if (!first && giong && !giong.hidden) emit({ type: 'open', screen: 'callout', id: giong.id, textKey: 'raid.bamboo.again', params: {} });
    }
    bambooWait -= STEP;
    if (bambooWait <= 0) bambooWait = -1;
  }
  const THROW_WAIT = 10; // seconds with no throw: then the line of the slingshot comes
  function stepToolLines() {
    const r = raidEnt()?.raid;
    if (!r || r.result || !toolLines.list.length) return;
    if (busy || screen || r.demo) return;
    // No line of the rules during a count, or while the stone flies (#186: "một", and at once
    // "Đếm cột từ chỗ cháu đứng: cột này là một.").
    if (slingPull || trapPull || r.stones.some((st) => !st.done)) {
      toolLines.idle = 0;
      return;
    }
    toolLines.idle = (toolLines.idle ?? 0) + STEP;
    // The first line whose time came: a line of the throw after each miss (#236), a line that waits for a tool after it
    // (the slingshot after the first trap, #165), and the others when the raid does not wait.
    const ready = (l) => {
      if (l.with) return false;
      if (l.after === 'throw') return raidAllMisses > (toolLines.told ?? 0) || (!raidAllMisses && !raidHits && toolLines.idle >= THROW_WAIT);
      return !r.hold && (!l.after || l.after === 'start' || r.usedTools?.includes(l.after));
    };
    const k = toolLines.list.findIndex(ready);
    if (k < 0) return;
    toolLines.t -= STEP;
    const next = toolLines.list[k];
    // A tool that the raid needs now comes at once: the gate when a scout lights a torch.
    const now = next.tool === 'gate' && state.events.some((ev) => ev.type === 'light');
    if (toolLines.t > 0 && !now) return;
    if (next.after === 'throw') toolLines.told = Math.max(raidAllMisses, 1);
    // In the raid the line is a bubble of the person: it does not stop the play.
    const bubble = (l) => {
      emit({ type: 'open', screen: 'callout', id: `npc:${l.speaker}`, textKey: l.textKey, params: l.params ?? {} });
      if (l.tool === 'gate') gateHint();
      if (l.textKey === 'raid.posts.count') profile.flags['raid.posts.counted'] = true;
      if (l.glow) emit({ type: 'glowSeq', ids: ['post:1'] });
      if (l.glowAll) emit({ type: 'glowSeq', ids: r.posts.map((_, i) => `post:${i + 1}`) });
    };
    bubble(toolLines.list.splice(k, 1)[0]);
    // The lines that go with it (the post of a trap) come at once.
    while (toolLines.list[k]?.with) bubble(toolLines.list.splice(k, 1)[0]);
    toolLines.t = TOOL_GAP;
  }
  // The pull of the slingshot with the big button: { posts (the count of presses), t (seconds
  // since the last press) }, or null. One press is one post: POST_STEP half blocks, as far as the
  // first post is from the wall.
  let slingPull = null;
  let dragPull = 0; // half blocks: the pull of a drag on the hero now
  // Two counting paces (COUNT_PACE in src/core/mentoring.js): a child who says each number aloud
  // while pressing is slower than the mentors (#67). For grades K to 2 the wait is longer (#93): a
  // child of six who says "một, hai, ba" aloud and presses at each word can take more than 1.8
  // seconds between two presses, and then each press flew alone.
  // A slow child waits about 3 s between two presses (#183): the wait up to grade 2 is 3.5 s, so
  // that the count still adds up (children of eight answer one and a half to two times as slowly as
  // adults, Kail 1991).
  const FIRE_WAIT = Number(profile.grade) <= 2 ? 3.5 : 1.8;
  // From grade 3, the wait of a slow count too (#9: at the raid of the general, a child of grade 3
  // with 3 s between two presses put the trap at post one, and each press threw its own stone):
  // - the trap that a villager asks for waits as long at every grade;
  // - after a slow count of the trap, or a press less than STILL_COUNTS seconds after the stone flew
  //   (the next number of a count that goes on; only while the enemies stand for the count, aimHold),
  //   the slingshot waits as long, to the end of the visit.
  const SLOW_WAIT = 3.5; // seconds
  const STILL_COUNTS = 2;
  const trapWait = (r) => (r.trapPost !== null && !r.trapDone ? SLOW_WAIT : FIRE_WAIT);
  let slowCount = false;
  let firedTick = -Infinity;
  function pullCount() {
    const r = raidEnt()?.raid;
    if (!slingPull || !r) return 0;
    return Math.min(r.sling.max, slingPull.posts * POST_STEP);
  }

  // Walks -------------------------------------------------------------------------

  // A walk on a path of cells around houses and water. The world sends the event "arrived" at
  // the end of the walk.
  // onStuck: what a walk does when a person stops it on the way (a leg of a far walk plans again).
  const stucks = new Map(); // the token of a walk -> what it does when it is stuck
  let walkTick = -Infinity; // the tick of the last walk command
  // The cells where a walk of the hero stopped (the event stuck): the next plans go around them
  // for some seconds (#72: a walk to a star stopped behind a house, and each new plan took the
  // same way and stopped there again). Key: the cell; value: the tick when it stops to count.
  const stuckCells = new Map();
  const STUCK_KEEP = 20; // seconds
  function noteStuck(at) {
    const until = state.tick + STUCK_KEEP / STEP;
    const h = heroFrom();
    for (const c of at ?? []) {
      const x = Math.floor(c.x / 2);
      const y = Math.floor(c.z / 2);
      if (x !== h.x || y !== h.y) stuckCells.set(`${x},${y}`, until);
    }
  }
  // The last walk of a plan: its first cell and its cells, for a step back (#95).
  let lastWalk = null;
  // A walk that ends (or stops with stuck) in a cell with no open cell next to it takes one step
  // back along its way (#95: a walk to the star of the teacher stopped in such a cell, and no tap
  // moved the hero).
  function stepBackIfShut() {
    if (!lastWalk || hero().route || screen || after) return;
    if (!pathMap().shut) return;
    const h = heroFrom();
    const cells = [lastWalk.start, ...lastWalk.cells];
    const i = cells.findIndex((c) => c.x === h.x && c.y === h.y);
    const back = (i > 0 ? cells.slice(0, i) : cells).reverse().find((c) => c.x !== h.x || c.y !== h.y);
    lastWalk = null;
    if (back) worldCommand(state, { type: 'walk', id: 'hero', points: [{ x: (back.x + 0.5) * 2, z: (back.y + 0.5) * 2 }], token: null, near: null });
  }
  // left: the way that is left after this path (half blocks), in a far walk of more than one leg.
  function walkPath(path, end, onArrive, near = null, onStuck = null, left = 0) {
    if (!path) return;
    lastWalk = { start: heroFrom(), cells: path.map((c) => ({ x: c.x, y: c.y })) };
    const points = path.map((p) => ({ x: (p.x + 0.5) * 2, z: (p.y + 0.5) * 2 }));
    for (const e of end ? [].concat(end) : []) points.push({ x: e.x * 2, z: e.y * 2 });
    const token = nextToken++;
    arrivals.clear();
    stucks.clear();
    if (onArrive) arrivals.set(token, onArrive);
    if (onStuck) stucks.set(token, onStuck);
    walkTick = state.tick;
    worldCommand(state, { type: 'walk', id: 'hero', points, token, near: near ? { x: near.x * 2, z: near.y * 2, d: near.d * 2 } : null, left });
  }
  // Walk along a path of points (cells): straight from turn to turn, for the ground between them is free.
  function walkAlong(points) {
    const from = heroCell();
    const cells = [];
    points.reduce((a, b) => {
      const n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y)));
      for (let i = 1; i <= n; i++) cells.push({ x: a.x + ((b.x - a.x) * i) / n - 0.5, y: a.y + ((b.y - a.y) * i) / n - 0.5 });
      return b;
    }, from);
    walkPath(cells, null, null);
  }
  const heroFrom = () => {
    const c = heroCell();
    return { x: Math.floor(c.x), y: Math.floor(c.y) };
  };
  // The tile map for the walks of the hero: the cells under a solid box of a thing of a task (a
  // trough, a heap) are blocked too, so that a walk goes around them.
  // people: false: only the walls and the solid things with a box (the mat, a heap), with no round
  // bodies of people and no narrow gaps next to them (findWay).
  const ESCAPE = 2; // cells around a hero with no way out where a plan does not count the people
  // moved: { id, position }: the same with one person at another place, or with no such person (position null).
  function pathMap({ people = true, moved = null } = {}) {
    const solids = query(state, 'solid', 'position').map((e) => (e.id === moved?.id ? { ...e, position: moved.position } : e)).filter((e) => e.position && !e.hidden && e.id !== 'hero');
    const boxes = solids.filter((e) => e.solid.rect).map((e) => e.solid.rect);
    // A person or a solid thing near the hero (a person at work, a pot, a cart): its cells, so
    // that a walk goes around and never pushes into it (#44; a pot in a narrow way stopped a walk,
    // #53). People far away (they move) and Nghé (she steps aside) do not count.
    const hp = hero().position;
    const rounds = solids.filter((e) => people && !e.solid.rect && e.solid.r && !e.follow && Math.hypot(e.position.x - hp.x, e.position.z - hp.z) < 16)
      .map((e) => ({ x: e.position.x, z: e.position.z, r: e.solid.r, person: Boolean(e.person) }));
    // A narrow gap between a person and a wall is no way: a cell beside a wall where the body of
    // the hero touches the person (the walk cannot step around the person there). #56: the mother
    // of Gióng at the market stood one step from a wall, and each walk from the porch of the đình
    // stopped. A pot in the way still breaks (the walk goes into it).
    const body = MOVE.radius * 2; // half blocks
    const wall = (x, y) => tileMap.isBlocked(x, y) || tileMap.isBlocked(x + 1, y) || tileMap.isBlocked(x - 1, y) || tileMap.isBlocked(x, y + 1) || tileMap.isBlocked(x, y - 1);
    const gap = (x, y) => rounds.some((c) => c.person && Math.hypot((x + 0.5) * 2 - c.x, (y + 0.5) * 2 - c.z) < c.r + body) && wall(x, y);
    // The cell of the hero is never in a box: a hero who stands at the edge of a solid thing (a
    // culm, the mat) can always walk away from it (#44).
    const h = heroFrom();
    for (const [k, until] of stuckCells) if (until <= state.tick) stuckCells.delete(k);
    const inBoxPad = (x, y, pad) => boxes.some((b) => (x + 0.5) * 2 > b.x0 - pad && (x + 0.5) * 2 < b.x1 + pad && (y + 0.5) * 2 > b.z0 - pad && (y + 0.5) * 2 < b.z1 + pad);
    const inThing = (x, y) => stuckCells.has(`${x},${y}`) || inBoxPad(x, y, 0.5);
    const inPeople = (x, y) => rounds.some((c) => Math.hypot((x + 0.5) * 2 - c.x, (y + 0.5) * 2 - c.z) < c.r) || gap(x, y);
    // A tap always walks (#95: next to the teacher, a wall, a closed cell, and a narrow gap left the
    // cell of the hero with no way out, and no tap moved the hero): when no cell next to the hero is
    // open, the first steps (ESCAPE cells around the hero) go without the people and the narrow
    // gaps. The hero goes out the way that it came in.
    const open = (x, y) => tileMap.walkable(x, y) && !inThing(x, y) && !inPeople(x, y);
    // #117: next to the teacher, two open cells between a wall and the body of the teacher had no
    // way out, and the cell of the hero had one open cell next to it, so no escape came. The open
    // cells that the hero reaches with the people: a small pocket with no way out is shut too.
    const shut = people && pocket(h, open);
    const nearHero = (x, y) => Math.abs(x - h.x) <= ESCAPE && Math.abs(y - h.y) <= ESCAPE;
    // In a pocket, the cells near the hero count a solid box with no pad (#117: the hero stood in a
    // cell between a wall and the edge of the mat of the teacher, and the pad of the mat closed the
    // cells next to it).
    const escape = (x, y) => shut && nearHero(x, y);
    const inBox = (x, y) => !(x === h.x && y === h.y) && ((escape(x, y) ? stuckCells.has(`${x},${y}`) || inBoxPad(x, y, -0.2) : inThing(x, y)) || (!escape(x, y) && inPeople(x, y)));
    return Object.assign(Object.create(tileMap), {
      // The hero can always start from its own cell (in the water after a jump, at a thing).
      walkable: (x, y) => (x === h.x && y === h.y) || (tileMap.walkable(x, y) && !inBox(x, y)),
      isBlocked: (x, y) => tileMap.isBlocked(x, y) || inBox(x, y),
      // The cell of the hero has no open cell next to it (with the people and the narrow gaps).
      shut,
      // Is a cell open, with the people and the narrow gaps (not the cell of the hero)?
      open,
    });
  }
  // Is the cell of the hero in a pocket: open cells (open(x, y)) that the hero reaches, fewer than
  // POCKET, with no way out? A cell with no open cell next to it is a pocket of one (#95).
  const POCKET = 12;
  function pocket(h, open) {
    const seen = new Set([`${h.x},${h.y}`]);
    const todo = [h];
    while (todo.length) {
      const c = todo.pop();
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const x = c.x + dx;
        const y = c.y + dy;
        const k = `${x},${y}`;
        if (seen.has(k) || !open(x, y)) continue;
        seen.add(k);
        if (seen.size > POCKET) return false;
        todo.push({ x, y });
      }
    }
    return true;
  }
  // The hero stands where no route starts (in the boat after a crossing, in deep water): the nearest cell of
  // the land (#211: seven touches of a child in the boat did nothing). A touch or a press first takes the
  // hero there with one hop, also on Nghé, and then does what the child asked for (then).
  const OUT_MOST = 12; // cells
  let outThen = null;
  function strandedTo() {
    const h = hero();
    if (!h || h.aboard || h.fall || h.jump || screen || raidOn() || playing()) return null;
    const c = heroFrom();
    const open = (x, y) => tileMap.inside(x, y) && tileMap.walkable(x, y);
    if (spanAt(c.x, c.y) || !pocket(c, open)) return null;
    let best = null;
    for (let y = c.y - OUT_MOST; y <= c.y + OUT_MOST; y++) {
      for (let x = c.x - OUT_MOST; x <= c.x + OUT_MOST; x++) {
        const d = Math.hypot((x + 0.5) * 2 - h.position.x, (y + 0.5) * 2 - h.position.z);
        if ((best && d >= best.d) || d > OUT_MOST * 2 || !open(x, y) || spanAt(x, y) || pocket({ x, y }, open)) continue;
        best = { x: (x + 0.5) * 2, z: (y + 0.5) * 2, d };
      }
    }
    return best;
  }
  function stepOut(then) {
    const to = strandedTo();
    if (!to) return false;
    outThen = then;
    worldCommand(state, { type: 'jump', id: 'hero', out: true, kind: 'out', to: { x: to.x, z: to.z }, top: 1.5, time: Math.max(0.5, to.d / 12) });
    return true;
  }
  // A path (map cells): around the people near the hero, or, when they close every way (#81: next
  // to the teacher, a buffalo, and the posts of a house, no tap moved the hero), with only the walls
  // (the route steps around the people on the way). With nearest, a path that does not leave the
  // cell of the hero counts as none.
  function findWay(from, to, opts = {}) {
    const way = findPath(pathMap(), from, to, opts);
    if (way && (!opts.nearest || way.length || (from.x === to.x && from.y === to.y))) return way;
    return findPath(pathMap({ people: false }), from, to, opts) ?? way;
  }
  // Cells: a walk to a thing ends this near to it. A press from here to the thing walks to the stand point itself
  // (#215: at the desks a press of the walk ended at once, and the bundle never came to its desk).
  const THING_NEAR = 2.2;
  // A person who stands in the only way out of a small place shuts the hero in (at grade 5 the teacher stood between
  // the wall and a post, a pot stood on the other side, and each touch made the same plan): the person steps aside,
  // to the nearest place that leaves the way open, and then the walk goes on.
  const ASIDE = Object.freeze({ near: 12, most: 9 }); // half blocks
  let after = null; // { tick, chosen, run }: the walk that goes on when the person is aside
  function letOut(run) {
    // The cells ahead are free: the person was in the way.
    stuckCells.clear();
    if (screen || faces || !pathMap().shut) return;
    const h = hero();
    const people = query(state, 'person', 'solid', 'position').filter((e) => !e.hidden && !e.lie && !e.sits && !e.follow && distHb(e.position, h.position) < ASIDE.near)
      .sort((a, b) => distHb(a.position, h.position) - distHb(b.position, h.position));
    for (const e of people) {
      if (pathMap({ moved: { id: e.id, position: null } }).shut) continue;
      const to = asideOf(e);
      if (!to) continue;
      const until = state.tick + Math.round(LINE_KEEP / STEP);
      if (e.gathered) borrow(e, 'gather', { x: to.x, z: to.z });
      else if (e.schedule) e.schedule.scene = { x: to.x, z: to.z, until };
      const time = distHb(to, e.position) / FACES.speed;
      endRooms();
      rooms = [{ id: e.id, from: { ...e.position }, to, t: 0, time }];
      after = { tick: state.tick + Math.ceil(time / STEP) + 1, chosen, run };
      return;
    }
  }
  function asideOf(e) {
    const p = e.position;
    const rects = workRects(state);
    const h = hero().position;
    // The person goes away from the hero, and does not come into the small place.
    const free = (q) => (q.x - p.x) * (h.x - p.x) + (q.z - p.z) * (h.z - p.z) <= 0 && tileMap.walkable(Math.floor(q.x / 2), Math.floor(q.z / 2)) && Math.abs(env.groundY(q.x / 2, q.z / 2) - p.y) <= 1 && !inStairs(q)
      && !rects.some((r) => q.x > r.x0 - 1 && q.x < r.x1 + 1 && q.z > r.z0 - 1 && q.z < r.z1 + 1) && !solidAt(q)
      && !query(state, 'person', 'position').some((o) => o !== e && !o.hidden && distHb(o.position, q) < 2.5);
    for (let r = 2; r <= ASIDE.most; r += 0.75) for (let i = 0; i < 16; i++) {
      const at = (k) => ({ x: p.x + Math.sin((i * Math.PI) / 8) * k, z: p.z + Math.cos((i * Math.PI) / 8) * k });
      const q = at(r);
      // The person goes there in a line, and not through a wall.
      let open = true;
      for (let k = 1; open && k < r; k += 1) open = tileMap.walkable(Math.floor(at(k).x / 2), Math.floor(at(k).z / 2));
      if (!open || !free(q) || pathMap({ moved: { id: e.id, position: { ...p, ...q } } }).shut) continue;
      return { ...q, y: env.groundY(q.x / 2, q.z / 2) };
    }
    return null;
  }
  function stepAfter() {
    if (!after || state.tick < after.tick) return;
    const { run, chosen: c } = after;
    after = null;
    if (chosen === c && !screen && !hero().route) run();
  }
  function walkToThing(target, onArrive) {
    const tile = { x: Math.floor(target.x), y: Math.floor(target.y) };
    // A large solid thing (the mat, a clump): the free cell nearest to it on the way (#44). With no
    // way around the people, a way through them; with no way at all, the hero walks straight
    // toward the point as far as it can go (#117: a tap never ends with no move).
    const from = heroFrom();
    const paths = pathMap();
    const way = pathToward(paths, from, tile) ?? pathToward(pathMap({ people: false }), from, tile);
    // A person who shuts the hero in steps aside, and the walk starts again.
    if (way) return walkPath(way, null, onArrive, { x: target.x, y: target.y, d: THING_NEAR }, () => letOut(() => walkToThing(target, onArrive)));
    // The cell of the hero is already the open cell nearest to the point on the line to it.
    if (nearestOnLine(paths, from, tile)) return;
    const stop = edgeStop(from, tile);
    if (stop && (stop.x !== from.x || stop.y !== from.y)) return walkPath([stop], null, onArrive, { x: target.x, y: target.y, d: THING_NEAR });
    worldCommand(state, { type: 'face', id: 'hero', x: target.x * 2, z: target.y * 2 });
  }
  // A walk to a person goes on to where the person is now, up to PERSON_FOLLOW times, when the
  // person is more than PERSON_NEAR cells away at its end.
  const PERSON_FOLLOW = 4;
  const PERSON_NEAR = 3;
  const personNow = (p) => persons().find((x) => x.entity === p.entity) ?? p;
  // A walk to a person (a tap on the person, or the end of a walk to the star of the person): a
  // person who walks (to the station, home) is followed to where the person is now (#66: the walk
  // to the healer ended where she stood at the tap). At the end the hero turns to the person. At
  // the end of a walk to a star (star), the view shows the person and the hero near its middle (#72:
  // the teacher was half off the screen at the end of the walk to his star). After a tap on the
  // person the view stays: the child saw the person, and at the mat the view is close (#69).
  // A press during the walk waits also when the person moved on and the walk goes on (#9: Gióng rides
  // with the hero, and the press on the way to him was lost with no line).
  // done: what the hero does there (the talk of a small event at the place of rest).
  function meetPerson(person, tries = PERSON_FOLLOW, star = false, done = null) {
    // The second touch on a person beside the hero is the talk (#237: a child of K touched bà again and again beside a
    // pile of bricks; the button had the bricks, and nothing answered). The first one walks there and shows the button.
    // In the row of the helpers a touch is the question to that person already (callingSay).
    // While the person shows the work, the first touch asks already: the help comes right after the show (#64).
    const shows = Boolean(getEntity(state, `script:${mentoring.taskOfPerson(person.entity)}`));
    if (tries === PERSON_FOLLOW && !done && !callingOpen() && (chosen?.id === person.entity || shows) && !walking()) {
      chosen = { id: person.entity, along: null };
      const q = personNow(person);
      const talk = Math.hypot(q.x - heroCell().x, q.y - heroCell().y) <= PERSON_NEAR && candidates().find((c) => c.act === 'talk' && c.target === person.entity);
      if (talk) return talk.run();
    }
    chosen = { id: person.entity, along: null };
    if (tries === PERSON_FOLLOW) pendingPress = null;
    const p = personNow(person);
    // The hero is beside the person already: the next step is a press, so the big button glows (#209: a child
    // tapped the planter six times, and nothing answered).
    if (tries === PERSON_FOLLOW && Math.hypot(p.x - heroCell().x, p.y - heroCell().y) <= PERSON_NEAR && action()?.target === person.entity) emit({ type: 'actGlow' });
    const way = pathBeside(pathMap(), heroFrom(), p);
    // A walk that hits something on the way plans again from there (#201: the hero stood still at the
    // corner of a house until the next tap).
    const again = tries > 0 ? () => meetPerson(person, tries - 1, star, done) : null;
    const go = (cb) => (way ? walkPath(way, null, cb, null, again) : walkToThing(p, cb));
    go(() => {
      const now = personNow(person);
      if (tries > 0 && Math.hypot(now.x - heroCell().x, now.y - heroCell().y) > PERSON_NEAR) return meetPerson(person, tries - 1, star, done);
      if (done) return done();
      worldCommand(state, { type: 'face', id: 'hero', x: now.x * 2, z: now.y * 2 });
      const e = getEntity(state, person.entity);
      // In the open work of the person, the view stays the view of the work (#203: after a tap on the star of
      // bà lang, the first bed was off the screen of the phone while she named it).
      const own = `trial-${person.entity.replace(/^npc:/, '')}`;
      const open = getEntity(state, `zone:${own}`)?.zone;
      const work = open && !open.done ? taskViews.get(own) : null;
      if (e && star && work) emit({ ...work });
      else if (e && star) emit({ type: 'workView', key: `meet-${person.entity}`, points: [{ ...e.position }, { ...hero().position }], sight: [{ ...e.position }] });
    });
  }
  function walkToPerson(id) {
    const p = persons().find((x) => x.kind === 'npc' && x.ref === id);
    // A person who sleeps in the house is not there to talk to.
    if (!p || screen || getEntity(state, p.entity)?.hidden) return;
    walkToThing(p, () => interact({ kind: 'npc', id }, p));
  }
  // Walk to a point (map cells) and then along more points, and then do something.
  function walkTo(points, onArrive) {
    const [first] = points;
    const path = findWay(heroFrom(), { x: Math.floor(first.x), y: Math.floor(first.y) });
    if (!path) return false;
    walkPath(path.slice(0, -1), points, onArrive);
    return true;
  }

  // Placement: the planks that the hero can carry, the pile, and the broken bridge (a span).
  // The state is in half blocks; the taps and the paths are in map cells.
  const holding = () => hero().hands?.holds ?? null;
  const zoneOf = (id) => (id ? getEntity(state, `zone:${id}`) : null);
  const spans = () => query(state, 'zone').filter((z) => z.zone.rule === 'span');
  const PLOT_FAR = 26; // half blocks: from here the view does not show the plot
  const AT_PLOT = 2.5; // half blocks: the hero stands at a stake of the plot
  // Half blocks: a finger on a stake of a plot is on the water behind it, because the stake stands up.
  const PLOT_PAD = 2;
  const distHb = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  // A jump of the hero (src/core/world/jump.js), as far as a child of the age of the player. A jump
  // does not interrupt a talk or a task in progress (a thing in the hands, a walk to a thing).
  function jump() {
    const h = hero();
    const cfg = data.hero?.jump;
    if (!cfg || !h || busy || screen || h.fall || h.jump) return null;
    // On Nghé she hops with the child on her back, and with a thing in the hands or in a raid the hero hops on
    // the spot (#208: the button of the jump did nothing on Nghé).
    // A press during the hop does not start it again: with quick presses the hop never went up (#216).
    if (h.riding || holding() || raidOn() || arrivals.size) {
      if (h.hop) return null;
      for (const e of [h, h.riding ? getEntity(state, h.riding) : null]) if (e) e.hop = { t: 0 };
      emit({ type: 'hopped', id: h.riding || 'hero', sound: h.riding ? 'moo' : 'step-grass' });
      return null;
    }
    const run = (h.motion?.speed ?? 0) > MOVE.walk * 2 * 1.1;
    const len = jumpLength(cfg, profile.grade, { run });
    const f = h.position.facing ?? 0;
    const plan = planJump(jumpCtx(), { x: h.position.x, z: h.position.z }, { x: Math.sin(f), z: Math.cos(f) }, len, cfg);
    const cmd = { type: 'jump', id: 'hero', kind: plan.kind, to: plan.to ?? plan.at, top: plan.top ?? len * cfg.arc, time: plan.time ?? Math.max(cfg.time[1], cfg.time[0] * len), splash: Boolean(plan.splash) };
    if (plan.kind === 'fall') {
      // Over the gap of the bridge the jump ends in the water: the same fall as a short plank, and
      // the hero climbs out at the near end.
      const z = plan.gap.zone;
      const def = data.zones?.[z.task] ?? null;
      cmd.fall = { zone: plan.gap.id, out: { x: z.lane, z: z.from - 1.5 }, time: def?.outcomes?.short?.fall ?? 1.2, water: 2 };
    }
    worldCommand(state, cmd);
    return plan;
  }
  // What the jump needs to know of the map around the hero.
  function jumpCtx() {
    const open = spans().filter((s) => !s.zone.set);
    const tasks = query(state, 'zone').filter((z) => z.zone.rect && String(z.zone.task ?? '').startsWith('trial-') && !trialZone(String(z.zone.task).slice(6))?.zone.done);
    return {
      groundY: (cx, cy) => env.groundY(cx + 0.5, cy + 0.5),
      level: (cx, cy) => tileMap.heightAt?.(cx, cy) ?? 0,
      type: (cx, cy) => (tileMap.inside(cx, cy) ? tileMap.type(cx, cy) : null),
      walkable: (cx, cy) => tileMap.inside(cx, cy) && !tileMap.isBlocked(cx, cy),
      objectAt: (cx, cy) => map.objectsNear(cx, cy, cx + 1, cy + 1).find((o) => !terrain?.isFelled?.(o) && footprint(o).some(([dx, dy]) => o.x + dx === cx && o.y + dy === cy)) ?? null,
      gapAt: (x, z) => {
        for (const s of open) {
          const g = s.zone;
          const covered = itemsSum(g);
          if (x >= g.x0 * 2 && x < (g.x1 + 1) * 2 && z >= g.from + covered && z < g.from + g.gap) return s;
        }
        return null;
      },
      taskAt: (x, z) => tasks.some((t) => { const r = t.zone.rect; return x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1; }),
    };
  }
  const itemsSum = (zone) => zone.items.reduce((a, id) => a + (getEntity(state, id)?.item?.size ?? 0), 0);
  // The span that has this cell, if it is not solid yet.
  const spanAt = (x, y) => spans().find(({ zone: z }) => !z.set && x >= z.x0 && x <= z.x1 && y >= z.start / 2 && y < z.end / 2);
  const reachCell = (z) => ({ x: z.position.x / 2, y: z.position.z / 2 });
  // Walk out on the planks of a span, to the point `to` (half blocks, along the gap).
  function goOnSpan(z, to) {
    // A press on the way goes on from here (#210: each press took the hero back to the bank first).
    const h = hero().position;
    const onWay = Math.abs(h.x - z.zone.lane) <= 2 && h.z > z.zone.from - 2 && h.z < to;
    const out = to > z.zone.from ? [{ x: z.zone.lane / 2, y: to / 2 }] : [];
    // Over the planks no way of the map goes: the walk there is a line from the hero.
    if (onWay && out.length) walkPath([], out, null);
    else walkTo([reachCell(z), ...out], null);
  }
  function tapSpan(z) {
    const covered = spanSum(z);
    chosen = { id: z.id, along: null };
    if (holding()) walkTo([reachCell(z)], () => worldCommand(state, { type: 'face', id: 'hero', x: z.zone.lane, z: z.zone.end }));
    // A tap on a full gap is the try of the bridge (#215): the hero walks to the far end.
    else goOnSpan(z, z.zone.from + covered - (spanFull(z) ? 0 : 0.5));
  }
  // The child puts a hand to one of two works side by side, or taps a thing of it: the person of the
  // other work stops the help (the woodcutter said "Em giữ nút lớn" while the child took herbs for bà
  // lang). The help that waits goes too, and the idle time of the other work starts again (#9: the line
  // came during the walk to the herbs).
  function onlyHelpOf(of) {
    for (const z of query(state, 'zone')) {
      const key = z.id.slice(5);
      if (z.zone.rule === 'trial' && !z.zone.done && key !== of && !mentoring.showing(key)) mentoring.hush(key);
    }
  }
  // A bundle in the hands and a tap on the mat of the teacher while rods still lie on it: the mat takes
  // no bundle, and the teacher says what to do first (#199: the tap did nothing, and the press put the
  // bundle back in the box).
  function matFull(z) {
    const held = holding() ? getEntity(state, holding()) : null;
    const teacher = mentoring.personOf('trial-scholar');
    if (z?.zone.id !== 'mat' || held?.item.kind !== 'rodbundle' || !teacher || !openTask(z.zone.task)) return;
    if (canPut(z.zone, held) && !hasRoom(z.zone, held)) emit({ type: 'open', screen: 'callout', id: teacher, textKey: 'scholar.mat.full', params: {} });
  }
  // A tap on a thing: the hero walks to it, and it is the target of the button.
  function tapThing(thing, along = null) {
    log('action', { kind: 'place' });
    const m = middleOf(thing);
    emit({ type: 'tapfx', x: m.x / 2, y: m.z / 2, h: thing.position.y / 2 + 0.4 });
    if (thing.item.kind === 'stump') return;
    const zone = zoneOf(thing.item.zone);
    if (zone?.zone.rule === 'span') {
      // A plank on a full gap: the child tries the bridge. With a rest of the gap open, the child chooses the plank
      // that comes back, any one of them (#215, answer 150). A tap on the gap itself walks out on the planks.
      if (holding() || spanFull(zone)) tapSpan(zone);
      else goTo(zone.position, thing.id);
      return;
    }
    // With a thing in the hands, a tap on a thing on a place of a task (a trap in the stream, a rod
    // on the mat) is a tap on the place: the thing in the hands goes there (#47).
    if (holding() && zone?.zone.rect && zone.zone.rule !== 'heap' && zone.zone.rule !== 'pile' && tapTaskPlace({ x: m.x / 2, y: m.z / 2 })) return;
    // The child chose this plank now (the time to choose is a sign for the model).
    worldCommand(state, { type: 'aim', id: 'hero', item: thing.id });
    if (thing.item.kind === 'stem') {
      // A tap on a mark takes it off at once (#80: no child found that a tap and a press take a mark
      // off).
      const wood = trialZone('woodcutter');
      if (along !== null && wood?.zone.marks.includes(Math.round(along)) && !wood.zone.cut) {
        markOff = { at: Math.round(along), x: hero().position.x };
        return work('woodcutter', 'mark', { at: Math.round(along) });
      }
      markOff = null;
      const p = { x: thing.position.x + (along ?? thing.item.size / 2), z: thing.position.z };
      return goTo(p, thing.id, along === null ? null : Math.round(along), besideStem(thing, p), { exact: true });
    }
    // A standing culm: the hero stands at its side of the road (the clump is dense).
    if (thing.item.kind === 'culm') return goTo(thing.position, thing.id, null, { x: thing.position.x + 2, z: thing.position.z });
    const tz = thing.item.kind === 'iron' ? trialZone(thing.item.task.slice(6)) : null;
    if (tz?.zone.anvil) return goTo(tz.zone.anvil, thing.id, null, anvilStand(tz.zone.anvil));
    // A stick of the large mat (#241): the hero stands beside the mat, and a hero who is near enough stays there.
    const heapZ = zoneOf(thing.item.zone);
    // With a stick in the hands, the touch is on the heap: the stick goes back there.
    if (heapZ?.zone.over) return goTo(m, holding() ? heapZ.id : thing.id, null, distHb(hero().position, m) <= REACH + heapZ.zone.over ? hero().position : standOf(heapZ));
    goTo(m, thing.id);
  }

  // The stand point at a point of a stem (half blocks): beside the stem, off its line, on the side
  // of the hero, so that the walk ends at the point of the tap and not at an end of the stem (#64).
  // The hero stays on its side of the stem (#80: a tap on the middle of the stem walked the hero
  // around an end to the far side); the ghost of the chalk shows over its body. A hero who comes to the stem, or
  // stands on its line, goes to the side away from the camera (#75, #217: the hero hid the bamboo).
  const STEM_SIDE = 3.4; // half blocks: a hero this near to the line of the stem, between its ends, is beside it
  function besideStem(stem, p) {
    const cz = Math.cos(viewAz);
    const h = hero().position;
    const off = h.z - stem.position.z;
    const beside = Math.abs(off) <= STEM_SIDE && h.x >= stem.position.x - 1.5 && h.x <= stem.position.x + stem.item.size + 1.5;
    const side = (beside && Math.sign(off)) || (Math.abs(cz) > 0.3 ? -Math.sign(cz) : 1);
    return { x: p.x, z: stem.position.z + side * 2 };
  }

  // Walk to a person of a task, turn to the person, and do the work (fn).
  function atPerson(ref, fn) {
    const q = persons().find((p) => p.kind === 'npc' && p.ref === ref);
    if (!q) return fn();
    walkToThing(q, () => {
      worldCommand(state, { type: 'face', id: 'hero', x: q.x * 2, z: q.y * 2 });
      fn();
    });
  }

  // The person who takes the rest of the loot (#141: the elder), while the hero holds it, or null:
  // the view shows the star of that person in place of the stars of the story.
  function giftTo() {
    const held = getEntity(state, holding());
    if (held?.item.kind !== 'gift') return null;
    const rest = Object.keys(trialDef('share')?.rest ?? {});
    // The person here comes first (the farmer of the hamlet by the mats), then the elder.
    return rest.find((ref) => getEntity(state, `npc:${ref}`) && !getEntity(state, `npc:${ref}`).hidden) ?? rest.find((ref) => ref !== REST_REF) ?? null;
  }
  // The rest of the loot (a small red cloth in the hands) goes to a person who takes it.
  function giveGift(q) {
    const held = getEntity(state, holding());
    const key = held?.item.kind === 'gift' ? trialDef('share')?.rest?.[q.ref] : null;
    if (!key) return;
    const h = hero();
    h.hands.holds = null;
    delete h.carry;
    removeEntity(state, held.id);
    emit({ type: 'sound', sound: 'pickup' });
    emit({ type: 'gave', id: q.entity, to: q.ref });
    emit({ type: 'open', screen: 'callout', id: q.entity, textKey: key, params: { name: profile.hero.name } });
    // The farmer of the hamlet goes home after the thanks.
    if (q.ref === REST_REF) later.push(() => queue(() => removeEntity(state, q.entity)));
    save('gift');
  }

  // The look of the boat of the fisher with its load, for the picture of the button (#119).
  const boatLoad = () => `boat-load-${zoneOf('boat')?.zone.items.length ?? 0}`;
  // The finish of the task of a person when there is work to check (the person checks it):
  // { act, icon, run }, or null. The work system checks the rest.
  function finishOf(key, tapped = false) {
    const open = (id) => {
      const tz = trialZone(id);
      return tz && !tz.zone.done ? tz : null;
    };
    // While the person shows a thing that the child must watch (src/core/mentoring.js), the work waits
    // for the end of the show.
    // A quiet show waits while the child presses (src/core/world/systems/mentor.js), so it holds nothing back
    // (#215: a child who pressed each second and a half never gave the basket).
    const show = getEntity(state, `script:${key}`)?.script;
    if (show?.watch && !show.quiet) return null;
    // No tie while the extra rods of a snap wait for the end of the count (#87: each press tied
    // again, the band snapped again, and the count started again).
    // Grades 4 and 5 (#101): the press at the teacher checks the desks, or the table.
    const form = getEntity(state, 'zone:trial-scholar')?.zone.plan?.form;
    const checks = (form === 'share' && query(state, 'zone').some((z) => z.zone.rule === 'desk' && z.zone.items.length)) || (form === 'decimal' && zoneOf('table')?.zone.items.length);
    if (key === 'trial-scholar' && open('scholar') && (zoneOf('mat')?.zone.items.length || checks) && !getEntity(state, 'zone:trial-scholar')?.zone.spring) return { act: 'tie', icon: 'rope', run: () => work('scholar', 'tie') };
    // The basket is given at the basket, or to the healer at her beds (#74: a walk to the face of
    // the healer ended at the well, and the basket was given there; #79: the button and the world
    // had two rules, and a press did nothing). One rule: giveReady.
    // After a count with extra bunches, the press takes one extra bunch out (#160), not the give.
    // Until the extra is out (or the child puts a bunch again), no give (#160).
    if (key === 'trial-healer' && open('healer') && extraLeft() && !open('healer').zone.putSince) return takeNow() ? takeAct() : null;
    if (key === 'trial-healer' && open('healer') && giveReady(state, hero().position)) return { act: 'give', icon: 'basket', run: () => work('healer', 'give') };
    // The knife when the marks are enough for the pieces of the level (#118: after one mark the
    // button was the knife, and a girl of grade 5 cut with one mark two times); a tap on the
    // woodcutter cuts at any time (tapped), so that a child can still try a cut with fewer marks.
    const wood = key === 'trial-woodcutter' ? open('woodcutter') : null;
    if (wood?.zone.marks?.length && !wood.zone.cut && (tapped || wood.zone.marks.length >= marksFor(wood, taskOf(trialDef('woodcutter'), wood.zone.level ?? 0, wood.zone.vary)))) return { act: 'cut', icon: 'knife', run: () => work('woodcutter', 'cut') };
    // From grade 3 the fisher sends the boat with the stakes that the child put in it (#102).
    // The picture of the button is the boat with one small stake for each stake on it (#119).
    if (key === 'trial-fisher' && boatReady()) return { act: 'send', icon: 'boat', thing: boatLoad(), run: () => work('fisher', 'send') };
    if (key === 'trial-plant' && planting.ready() === 'commit' && plotsOf(state)[0]?.plot.form !== 'choose') return { act: 'plant', icon: 'seedling', run: () => work('plant', 'plant') };
    if (key === 'trial-traps') {
      const r = hamlet.round('traps');
      const fresh = (zoneOf('traps-stream')?.zone.items ?? []).some((i) => !getEntity(state, i)?.item.set);
      if (r && !r.done && !r.fill && fresh) return { act: 'open', icon: 'weir', run: () => work('traps', 'open') };
    }
    if (works.has(key?.slice(6)) && open(key)) return works.commit(key.slice(6));
    if (key?.startsWith('event-') && open(key)) {
      const place = zoneOf(`${key}-place`);
      if (place?.zone.items.some((i) => !getEntity(state, i)?.item.fixed)) return { act: 'check', icon: 'check', run: () => work(key, 'exact') };
    }
    return null;
  }

  // The boat of the fisher lies at the bank with stakes in it, and the tide is low (#102).
  function boatReady() {
    const tz = trialZone('fisher');
    return Boolean(tz && !tz.zone.done && tz.zone.plan && tz.zone.plan.form !== 'gaps' && !tz.zone.trip && tz.zone.tide?.phase === 'low' && zoneOf('boat')?.zone.items.length);
  }
  // A tap on the boat that cannot go (#199: "I want the boat to GO."): the fisher says what comes
  // first, and the hero walks to the pile. On its trip the boat takes no tap.
  function boatWaits() {
    const z = trialZone('fisher')?.zone;
    if (!z || z.trip) return;
    const say = (textKey) => emit({ type: 'open', screen: 'callout', id: 'npc:fisher', textKey, params: {} });
    if (z.tide?.phase !== 'low') return say('fisher.tide.wait');
    say('fisher.boat.empty');
    const pile = zoneOf('stakes');
    if (!pile || holding()) return;
    emit({ type: 'glowThings', ids: pile.zone.items.slice(0, 1) });
    goTo(pile.position, pile.id, null, standOf(pile));
  }
  // The place of a one-press move (#61): the mat of the teacher or the basket of the healer that
  // takes the thing, when the hero stands in reach of it. Null: the press only picks.
  // The hearth of the iron horse too (#188: twelve presses for six lumps, a pick and a put each).
  const ONE_MOVE = new Set(['bundle', 'basket', 'leaf', 'bandrow', 'boat', 'hearth']);
  // far (the teacher): the place is out of reach, and the press carries the thing there with a short walk (#209: beside the
  // heap of rods, a press only took a rod, and the tap on the next rod put it back, 38 rods long).
  function oneMovePlace(thing, far = false) {
    const h = hero().position;
    // The mats of the teacher at grades 4 and 5 take a thing only by a put at the mat (#101): a
    // bundle can go to a desk or to the table too.
    return query(state, 'zone').find((z) => ONE_MOVE.has(z.zone.rule) && z.zone.oneMove !== false && !(z.zone.rule === 'hearth' && (trialZone('horse')?.zone.heat ?? null) !== null) && z.zone.task === thing.item.task && canPut(z.zone, thing) && hasRoom(z.zone, thing) && !matWaits(z.zone) && (far || distHb(h, nearestPoint(z, h)) <= putReach(z.zone))) ?? null;
  }
  // The same carry again (#206): { task, kind, size, zone (the id of the place) } of the last thing that the child
  // carried by hand from its heap to a place of SAME_PLACE. A tap on another place ends it, and a thing of
  // another size is a new choice of the child (#209: a bunch of one after bundles of ten).
  const SAME_PLACE = /^zone:(table|box|mat|traps-stream|event-market-place|plant-edge-.+)$/;
  let lastCarry = null;
  // The kind of the last thing that went back on its heap after a tap there, until a put at another place. The
  // next tap on a thing of the heap is then not a way back again (#209: a child who tapped the next stake and
  // pressed took a stake and put it back, without end).
  let lastBack = null;
  const carryOn = (held) => held.id === oneMove || lastBack === held.item.kind;
  // The teacher said to take a band first (grade 3, #209): the button is a band until the child takes one. A tap
  // on a rod or on the teacher still chooses that.
  let bandFirst = false;
  // The mat with ten places (the frame at K, the ten bundles of grade 5) is full.
  let tieOffered = false; // the button tied it, and not the child
  const matTen = () => {
    const [mat, plan] = [zoneOf('mat')?.zone, trialZone('scholar')?.zone.plan];
    return Boolean(mat && plan && (getEntity(state, 'mat:scholar')?.look === 'mat-frame' || plan.form === 'decimal') && mat.items.length === mat.bundle);
  };
  let carryNext = null; // { item, zone, t }: the second half of the carry, when the thing is in the hands
  function samePlace(e) {
    if (!lastCarry || lastCarry.task !== e.item.task || lastCarry.kind !== e.item.kind || lastCarry.size !== e.item.size) return null;
    const z = getEntity(state, lastCarry.zone);
    const other = chosen && chosen.id !== z?.id ? getEntity(state, chosen.id)?.zone : null;
    if (!z || (other && other.rule !== 'heap') || !canPut(z.zone, e) || !hasRoom(z.zone, e)) return null;
    // New plots, or a plot that the planter just planted: the child chooses the plot by hand again.
    if (z.zone.plot && !z.zone.items.length) return null;
    return z;
  }
  function stepCarry() {
    if (!carryNext || (state.tick - carryNext.t) * STEP < STEP * 2) return;
    const { item, zone } = carryNext;
    carryNext = null;
    const z = getEntity(state, zone);
    if (!z || holding() !== item) return;
    // In the stream, the trap goes to the nearest free stake (#209).
    const slot = z.zone.rule === 'spots' ? z.zone.slots[freeSlot(state, z.zone, hero().position)] : null;
    const at = slot ? { x: slot.x, z: slot.z } : nearestPoint(z, hero().position);
    if (distHb(hero().position, at) <= putReach(z.zone)) worldCommand(state, { type: 'put', id: 'hero', zone: z.zone.id, ...(slot ? { at } : {}) });
    else goWork({ act: 'put', target: z.id, at });
  }
  // The tasks where the child put a thing, and the last thing that the child took from a heap
  // ({ task, kind }).
  const childPut = new Set();
  // The angle of the view (radians; the camera looks from (sin, cos) of it): Math.PI / 4 until the
  // view says another one.
  let viewAz = Math.PI / 4;
  // The tasks whose work is right after its extra things went back (#74): the person said the count
  // of the work now, and the next press finishes the task (the tie, the give), until the child
  // puts or takes a thing.
  const readyFinish = new Set();
  // The tasks where a line said that the count is enough ("Giỏ đủ rồi."): the big button is the next step
  // (#200), until the child puts or takes a thing again.
  const saidEnough = new Set();
  let lastPick = null;
  // The thing of the last one-move press: its pick says nothing, and its put says the put (#64:
  // "Bó ngải cứu đây." at each press, and the child did not know if a bunch went in or out).
  let oneMove = null;
  // A task (its owner, trial-<id>) that is open now.
  const doneTask = (task) => Boolean(task?.startsWith('trial-') && trialZone(task.slice(6))?.zone.done);
  const openTask = (task) => {
    if (!task?.startsWith('trial-')) return false;
    const tz = trialZone(task.slice(6));
    return Boolean(tz && !tz.zone.done);
  };
  // The kind of thing that a press takes from a heap now: the kind of the last pick (the child does
  // the same again), or null (any kind). A press never reads a number that the child must find
  // (#63): at the healer, the press takes the same kind again with no limit, and only a tap on
  // another bed changes the kind. The child counts the bunches.
  function wantKind() {
    if (!lastPick || !openTask(lastPick.task)) return null;
    return lastPick.kind;
  }
  // An open gap of the bridge (its zone id is the task of its planks).
  const workOpen = (task) => openTask(task) || openSpan(task) || openSpan(zoneOf(task)?.zone.task);
  const openSpan = (task) => {
    const z = task ? getEntity(state, `zone:${task}`)?.zone : null;
    return Boolean(z && z.rule === 'span' && !z.set);
  };
  // The length of plank that a press takes from the pile: the length of the last plank that the
  // child took or put, or null (any). The length of the plank is the math of the bridge (#71: a press
  // took a plank of 3 and then one of 5, and the child never chose): only a tap on a plank of the
  // pile chooses another length.
  function wantSize() {
    if (!lastPick || !openSpan(lastPick.task)) return null;
    return lastPick.size ?? null;
  }
  // The plank that the child took back from the gap and holds now: the next press puts it on the pile, not
  // back on the same gap (#191).
  let backPlank = null;
  // The planks of the pile with a red circle: a press takes the first of them, never another one (#210).
  const markedPlanks = () => glowing.filter((id) => zoneOf(getEntity(state, id)?.item?.zone)?.zone.rule === 'pile');
  // The tasks whose kind of thing only a tap changes: when the bed of that kind is empty, a press
  // takes nothing (#63). At the other tasks, a press takes another kind when the heap has no more.
  const SAME_KIND = new Set(['trial-healer']);
  // The tasks whose finish needs a tap on the person: the give of the basket is a try (#47, #63).
  const TAP_FINISH = new Set(['trial-healer']);
  // Half blocks from the edge of a desk of the share: a put on a desk walks the hero to it (#116).
  // The desks stand close together near the heap, with no open cell between two of them, so the
  // walk ends as near as it can.
  const DESK_REACH = 4;
  // The desk of the share beside the hero when the press took a rod or a bundle (#217: the heap is nearer to another
  // desk, and two bundles went there): the next put goes to this desk. A walk or a touch of the child ends it.
  const DESK_BESIDE = 2.4; // half blocks
  let deskBy = null;
  function noteDesk() {
    if (holding()) return;
    const hp = hero().position;
    const near = sharing('trial-scholar') ? query(state, 'zone').filter((z) => z.zone.rule === 'desk' && /^desk-/.test(z.zone.id)).map((z) => ({ id: z.id, d: distHb(hp, nearestPoint(z, hp)) })).sort((a, b) => a.d - b.d)[0] : null;
    deskBy = near && near.d <= DESK_BESIDE ? near.id : null;
  }
  // The puts on a desk that the teacher counts aloud (#116).
  const DESK_SAYS = 3;
  // The healer says the name of a herb in a bubble (#61): 'bed' after a tap on a bed, 'herb' when
  // the child takes a bunch. A child who cannot read hears it (#60).
  // The same line comes at most HERB_RUN times in a row before a try (#63: a press takes the same
  // kind again with no limit, and the healer said "Bó rau má đây." at each of many presses).
  const HERB_RUN = 3;
  // "Đây là luống ngải cứu." comes when the bed is near the hero (#203: from the place of bà lang, the first
  // bed was off the screen of the phone while she named it): at once, or on the walk to it.
  const BED_NEAR = 9; // half blocks
  // The whole bed is on the screen of the phone (on the way from the bamboo the hero was near, and the bed was not).
  function seesBed(thing) {
    const hp = hero().position;
    const bed = (getEntity(state, `zone:${thing.item.zone}`)?.zone.items ?? []).map((id) => getEntity(state, id)).filter((e) => e?.position && !e.item.held);
    return distHb(hp, thing.position) <= BED_NEAR && bed.every((e) => onScreen(e.position, hp));
  }
  let bedSoon = null; // the bunch of the bed that the hero walks to
  function nameBed(thing) {
    bedSoon = null;
    if (seesBed(thing)) sayHerb('bed', thing.item.kind);
    else bedSoon = { id: thing.id, kind: thing.item.kind, zone: thing.item.zone, wait: 0 };
  }
  function stepBed() {
    if (!bedSoon) return;
    const e = getEntity(state, bedSoon.id);
    bedSoon.wait = walking() ? 0 : bedSoon.wait + STEP;
    if (!e?.position || e.item?.zone !== bedSoon.zone || bedSoon.wait > 0.5) bedSoon = null;
    else if (seesBed(e)) {
      sayHerb('bed', bedSoon.kind);
      bedSoon = null;
    }
  }
  let herbSaid = { key: null, n: 0 };
  let herbCounts = 0; // the counts of a kind that she said in a row
  const HERB_COUNTS = 3;
  // The iron horse, one step at a time (#126: one line of the talk had four steps and two new
  // words). The talk says the goal and the first step; the line of the bellows comes after the first
  // lump in the hearth, and the line of the anvil with the fire. Each step points at its thing, and
  // a tap on the smith says the step of now. A new word has its short line the first time, at the
  // grades of WORD_GRADE (#122).
  const horseOpen = () => {
    const tz = trialZone('horse');
    return Boolean(tz && !tz.zone.done);
  };
  function horseNow() {
    const tz = trialZone('horse');
    if (tz?.zone.heat !== null && tz?.zone.heat !== undefined) return 'anvil';
    // The bellows only when the hearth has the lumps of the level (a play of #126: with one lump of
    // six, a tap on the smith said the step of the bellows).
    const def = trialDef('horse');
    const need = def ? taskOf(def, trialLevelOf(def))?.ore ?? 1 : 1;
    return (zoneOf('hearth')?.zone.items.length ?? 0) >= need ? 'bellows' : 'lumps';
  }
  // The part of the forge of the iron horse now (#140): 'lumps' (the lumps go into the hearth),
  // 'blow' (the hearth has all of them), 'quench' (the iron glows on the anvil); null with no open
  // forge.
  function horsePart() {
    const tz = trialZone('horse');
    if (!tz || tz.zone.done) return null;
    if (tz.zone.heat !== null && tz.zone.heat !== undefined) return 'quench';
    const need = taskOf(trialDef('horse'), tz.zone.level)?.ore ?? Infinity;
    return (zoneOf('hearth')?.zone.items.length ?? 0) >= need ? 'blow' : 'lumps';
  }
  // The goal of the part of the forge now (#140: the goal follows the work), or null.
  function workGoal() {
    // The share after a raid comes first (#151: "Too many things at once again!"): until it ends,
    // the goal bar says the share; the next goal of the story comes after it.
    const share = trialZone('share');
    if (share && !share.zone.done) return 'quest.share';
    // The raid at Trâu Sơn, and the bamboo after the whip breaks (#203).
    if (bambooNow()) return 'quest.defend.bamboo';
    if (raidEnt()?.raid?.id === 'boss' && !raidEnt().raid.result) return 'quest.defend.fight';
    return trialDef('horse')?.goals?.[horsePart()] ?? null;
  }
  // While the bar is on the anvil, Nghé stands behind the anvil, on the side away from the camera
  // (#179: she stood between the anvil and the camera).
  const ANVIL_BACK = 4.5; // half blocks behind the anvil
  function friendAtAnvil() {
    const friend = query(state, 'follow').find((f) => f.follow.target === 'hero');
    if (!friend) return;
    const tz = trialZone('horse');
    const on = horsePart() === 'quench' && tz?.zone.anvil;
    if (on) {
      const a = tz.zone.anvil;
      const x = a.x - Math.sin(viewAz) * ANVIL_BACK;
      const z = a.z - Math.cos(viewAz) * ANVIL_BACK;
      if (!friend.follow.goal || friend.follow.goal.anvil || friend.follow.goal.clear) friend.follow.goal = { x, z, face: Math.atan2(a.x - x, a.z - z), anvil: true };
    } else if (friend.follow.goal?.anvil) delete friend.follow.goal;
  }
  // Two smiths of the village stand behind the anvil with their hammers while the iron horse is in work, and hit the
  // red bar in turn (#214, answer 147).
  const MATES = [[-2.9, -1.6], [2.9, -1.6]]; // half blocks from the anvil: to the right on the screen, to the camera
  // The first mate waits behind the other one until the hero comes to the anvil, so that he does not stand in front of
  // the hearth and the bellows.
  const MATE_WAIT = [4.4, -4.4];
  function matesAtAnvil() {
    const tz = trialZone('horse');
    const a = tz && !tz.zone.done && !raidOn() ? tz.zone.anvil : null;
    const near = a && (tz.zone.hammer || distHb(hero().position, a) < 5);
    MATES.forEach((place, i) => {
      const [r, f] = i || near ? place : MATE_WAIT;
      const id = `mate:horse:${i + 1}`;
      const e = getEntity(state, id);
      if (!a || legend) {
        if (e) removeEntity(state, id);
        return;
      }
      const to = { x: a.x + Math.cos(viewAz) * r + Math.sin(viewAz) * f, z: a.z - Math.sin(viewAz) * r + Math.cos(viewAz) * f };
      const way = e ? Math.hypot(to.x - e.position.x, to.z - e.position.z) : 0;
      const step = way > 0.16 ? 0.16 / way : 1; // about ten half blocks in one second
      const at = e ? { x: e.position.x + (to.x - e.position.x) * step, z: e.position.z + (to.z - e.position.z) * step } : to;
      const mate = e ?? addEntity(state, { id, keep: false, look: `forge-mate-${i + 1}`, position: { ...at, y: env.groundY(at.x / 2, at.z / 2), facing: 0 } });
      Object.assign(mate.position, at, { facing: Math.atan2(a.x - at.x, a.z - at.z) });
      // The blow of now: the first and the third of one mate, the second of the other.
      const t = tz.zone.hammer ? HAMMER - tz.zone.hammer : null;
      const hit = t === null ? undefined : HAMMER_HITS.find((x, k) => k % 2 === i && t > x - 1.05 && t < x + 0.25);
      mate.carry = 'sledge';
      if (hit === undefined) mate.arm = { right: -0.9, both: false, tool: 0 };
      else mate.arm = { right: Math.min(-0.9, blow(t, hit).arm), both: false, tool: 0 };
    });
  }
  // A line of the smith at the forge of the iron horse.
  function horseSay(key, params = {}) {
    const smith = getEntity(state, 'npc:smith');
    if (smith && !smith.hidden) emit({ type: 'open', screen: 'callout', id: smith.id, textKey: key, params });
  }
  // The child finds the end of the count alone (#215): the smith says the number at each lump, and "enough" is the
  // choice of the child. When the child then stops, he asks, and the bellows light up; after he takes the extra
  // lumps out, the button is the bellows. With the help on, he says "Đủ rồi!" at the last lump, and the big button is
  // the bellows and never one more lump (#200).
  const ENOUGH_ASK = 6; // seconds: a stop this long after the count is full
  const EXTRA_LINE = 4; // seconds: the line of the count comes before the line of the bellows
  let ironStop = { n: 0, t: 0 };
  let ironLine = null; // { t, key }: the line of the smith that comes next
  const saysEnough = () => guideOn('trial-horse');
  const blowNext = () => horsePart() === 'blow' && Boolean(trialZone('horse').zone.toBlow);
  function ironEnough() {
    trialZone('horse').zone.toBlow = true;
    chosen = null;
    glowing = ['bellows:horse'];
    const smith = getEntity(state, 'npc:smith');
    const at = getEntity(state, 'bellows:horse')?.position;
    if (smith && at) smith.gesture = { act: 'point', x: at.x, z: at.z, t: 2.5 };
    emit({ type: 'actGlow' });
  }
  function stepIron() {
    if (!horseOpen() || screen || busy) return;
    if (ironLine && (ironLine.t -= STEP) <= 0) {
      const { key } = ironLine;
      ironLine = null;
      if (horsePart() === 'blow') {
        horseSay(key);
        ironEnough();
      }
    }
    const n = zoneOf('hearth')?.zone.items.length ?? 0;
    if (n !== ironStop.n) ironStop = { n, t: 0 };
    else if (horsePart() !== 'blow' || blowNext() || saysEnough() || holding() || hero().route || idleT === 0) ironStop.t = 0;
    else if ((ironStop.t += STEP) >= ENOUGH_ASK) {
      horseSay('horse.enough.ask');
      ironEnough();
    }
  }
  function horseStep(step) {
    const smith = getEntity(state, 'npc:smith');
    const tz = trialZone('horse');
    if (!smith || smith.hidden || !tz) return;
    const things = {
      lumps: [zoneOf('horse-ore'), getEntity(state, 'hearth:horse')],
      bellows: [getEntity(state, 'bellows:horse')],
      // The water glows only when the bar is red (#188: the drop glowed from the start, and the
      // first press was early).
      anvil: [getEntity(state, tz.zone.iron)],
      there: [getEntity(state, tz.zone.iron)],
      wait: [getEntity(state, tz.zone.iron)],
    }[step].filter(Boolean);
    // The first time, the line of the new word comes after the step, in the same bubble.
    const word = { bellows: 'ongbe', anvil: 'de' }[step];
    const fresh = word && Number(profile.grade ?? 1) <= WORD_GRADE && !profile.flags[`word.${word}`];
    if (fresh) profile.flags[`word.${word}`] = true;
    emit({ type: 'open', screen: 'callout', id: smith.id, textKey: `horse.step.${step}${fresh ? '.word' : ''}`, params: {} });
    const [a, b] = things.map((e) => e.position);
    if (a) smith.gesture = { act: 'point', x: a.x, z: a.z, t: 1.8, ...(b ? { then: { act: 'point', x: b.x, z: b.z, t: 1.8 } } : {}) };
    setCue(things.map((e) => e.id));
  }
  // The rice for Gióng (#129): the person who says the lines of the pot, the mother at the pot, else
  // Nghé (null: the narrator).
  const RICE_NEAR = 30; // half blocks: a wave this near to the pot or the trays is about the rice
  function riceVoice() {
    const def = trialDef('rice');
    const pot = getEntity(state, 'pot:rice');
    const near = (e) => e && !e.hidden && pot && Math.hypot(e.position.x - pot.position.x, e.position.z - pot.position.z) <= RICE_NEAR;
    const mother = getEntity(state, `npc:${def?.npc ?? 'mother'}`);
    if (near(mother)) return mother;
    const nghe = getEntity(state, 'friend:nghe');
    return near(nghe) ? nghe : null;
  }
  const GROW_CLOSE = 0.6; // the frame of the growth of Gióng: this part of the near view (#170)
  // After the growth, the view goes back to the pot and all the trays (#9: at grade 4 the trays of 5
  // stayed off the edge of the phone, and the child could not choose one).
  const GROW_TIME = 3; // seconds: the slow stretch and its pause
  let riceBack = null; // the tick at which the view goes back, or null
  function stepRiceView() {
    if (riceBack === null || state.tick < riceBack) return;
    riceBack = null;
    const pot = getEntity(state, 'pot:rice');
    const trays = zoneOf('trays');
    if (!trialZone('rice') || trialZone('rice').zone.done || !pot || !trays) return;
    const points = [pot, ...trays.zone.items.map((id) => getEntity(state, id))].filter((e) => e?.position).map((e) => ({ ...e.position }));
    emit({ type: 'workView', key: 'rice', points, sight: points, turn: false });
  }
  // A line of the rice with the count of the pot as a word: n (the key), n.one, and n.zero.
  // avoid: the figures that the line names; its bubble does not cover them (#180).
  function riceLine(key, n, glow, at, avoid = []) {
    const who = riceVoice();
    const k = n === 0 && /^rice\.help/.test(key) ? `${key}.zero` : n === 1 ? `${key}.one` : key;
    const params = { n: { key: `num.${n}` } };
    if (who) {
      emit({ type: 'open', screen: 'callout', id: who.id, textKey: k, params, happened: true, ...(avoid.length ? { avoid } : {}) });
      if (at) who.gesture = { act: 'point', x: at.x, z: at.z, t: 2 };
    } else say(k, params);
    setCue(glow);
  }
  // After each tray, the pot says its count while it glows (#129: "Only a tap sound. No count").
  function potCount(ev) {
    const tz = trialZone('rice');
    const pot = getEntity(state, 'pot:rice');
    if (!tz || !pot) return;
    glowing = [];
    const n = ev.ones ?? tz.zone.ones;
    if (ev.type === 'grow') {
      // Gióng grows in sight (#147: "But WHERE is Gióng? I didn't see him get bigger!"): he is the
      // point of the line, he glows, and he stretches up one head (the renderer shows the stretch
      // slowly, with a small pause); a figure in front of him fades. The bubble of the line does not
      // cover him (#180).
      const boy = personOf('giong-boy');
      riceLine(n ? 'rice.grow.rest' : 'rice.grow', n, [pot.id], pot.position, boy ? [boy.id] : []);
      if (boy?.position && !boy.hidden) {
        boy.stretch = Number(ev.heads ?? tz.zone.heads ?? 0);
        setCue([pot.id, boy.id]);
        // The view comes close, so that the growth shows (#170: "Gióng cao thêm một đầu" in a far
        // view).
        emit({ type: 'workView', key: 'grow-boy', points: [{ ...boy.position }, { ...pot.position }], sight: [{ ...boy.position }], close: GROW_CLOSE });
        riceBack = state.tick + Math.round(GROW_TIME / STEP);
        emit({ type: 'success', id: boy.id, x: boy.position.x, z: boy.position.z, sound: 'whoosh' });
      }
    } else riceLine('rice.pot', n, [pot.id], pot.position);
  }
  // A wave near the open rice: the count of the pot and the next step, with the place of the step
  // glowing (a tray in the hands: the pot; else the trays).
  // Is the hero near the open rice (the pot or the trays)? Then the wave button shows (#129).
  function riceNear() {
    const tz = trialZone('rice');
    const pot = getEntity(state, 'pot:rice');
    const trays = zoneOf('trays');
    if (!tz || tz.zone.done || !pot || !trays) return false;
    const hp = hero().position;
    return Math.min(Math.hypot(hp.x - pot.position.x, hp.z - pot.position.z), Math.hypot(hp.x - trays.zone.x, hp.z - trays.zone.z)) <= RICE_NEAR;
  }
  function riceWave() {
    if (!riceNear()) return false;
    const tz = trialZone('rice');
    const pot = getEntity(state, 'pot:rice');
    const trays = zoneOf('trays');
    const held = getEntity(state, holding() ?? '');
    if (held?.item?.kind === 'bowls') {
      riceLine('rice.help.pot', tz.zone.ones, [pot.id], pot.position);
      glowing = [pot.id];
    } else {
      riceLine('rice.help.tray', tz.zone.ones, [trays.id], trays.zone);
      glowing = [trays.id];
    }
    log('ask', { task: 'trial-rice', when: tz.zone.heads || tz.zone.group.length ? 'after' : 'before', move: 'show' });
    return true;
  }
  // The first bunch that the child takes: the basket of the healer glows and she points at it,
  // one time in a task (#125: "I only found out late that the wooden box with signs was the basket").
  function basketOnce() {
    const tz = trialZone('healer');
    const basket = getEntity(state, 'basket:healer');
    const healer = getEntity(state, 'npc:healer');
    if (!tz || tz.zone.done || tz.zone.basketNamed || !basket) return;
    tz.zone.basketNamed = true;
    setCue([basket.id]);
    if (healer && !healer.hidden) healer.gesture = { act: 'point', x: basket.position.x, z: basket.position.z, t: 2.2 };
  }
  function sayHerb(what, kind) {
    const healer = getEntity(state, 'npc:healer');
    if (!healer || !/^herb-(ngai|tiato|rauma)$/.test(kind)) return;
    const key = `healer.${what}.${kind.slice(5)}`;
    // Only the line of a pick has the limit: the line of a put says what happened, and it always
    // comes (#70: at four of each kind, the fourth put was silent, and the child did not know that
    // the bunch went in).
    const run = herbSaid.key === key ? herbSaid.n + 1 : 1;
    herbSaid = { key, n: run };
    if (what !== 'put' && run > HERB_RUN) return;
    if (what !== 'put') herbCounts = 0;
    // A put says the count of that kind in the basket now (#160: the voice dropped lines when the
    // presses came fast, and a girl counted the lines: "Bảy bó ngải cứu." — a line that the voice
    // drops costs nothing, the next line has the right number).
    if (what === 'put') {
      const n = basketCount(kind.slice(5));
      emit({ type: 'open', screen: 'callout', id: healer.id, textKey: oneKey('healer.count.kind', n), params: { n: { key: `num.${Math.min(150, n)}` }, herb: { key: `herb.name.${kind.slice(5)}` } } });
      if ((!emptyPart() || n === ONE_KIND) && laterLines?.left.some((x) => x.on === 'kind')) kindAt ||= state.tick + Math.round(KIND_WAIT / STEP);
      // After three counts in a row, she also says the whole basket when it holds more than one kind
      // (#9: now each press puts a bunch, and the child hears only counts; the whole basket is what the
      // child compares with the recipe).
      herbCounts += 1;
      if (herbCounts >= HERB_COUNTS && basketKinds() > 1) {
        herbCounts = 0;
        basketSay(true);
      }
      return;
    }
    emit({ type: 'open', screen: 'callout', id: healer.id, textKey: key, params: {} });
  }
  // The key of a line for one thing (".one": "1 bunches" never shows in English, #42), when the
  // number is a word of a key and not a number.
  const oneKey = (key, n) => (n === 1 ? `${key}.one` : key);
  // The bunches of a kind in the basket of the healer now.
  const basketCount = (k) => (zoneOf('basket')?.zone.items ?? []).filter((id) => getEntity(state, id)?.item.kind === `herb-${k}`).length;
  const basketKinds = () => (zoneOf('basket')?.zone.kinds ?? []).filter((k) => basketCount(k) > 0).length;
  // The first kind with no bunch in the basket, or null.
  const emptyPart = () => (zoneOf('basket')?.zone.kinds ?? []).find((k) => basketCount(k) === 0) ?? null;
  function sayEmpty(k) {
    const healer = getEntity(state, 'npc:healer');
    if (!healer || healer.hidden) return;
    emit({ type: 'open', screen: 'callout', id: healer.id, textKey: 'healer.empty', params: { herb: { key: `herb.name.${k}` } } });
    const sign = getEntity(state, `sign:healer:basket-${k}`);
    if (sign) healer.gesture = { act: 'point', x: sign.position.x, z: sign.position.z, t: 2.4 };
    setCue([sign?.id, `sign:healer:bed-${k}`].filter((id) => id && getEntity(state, id)));
  }
  // A tap on the basket says the count of each kind (#160). inIt: only the kinds that are in the basket.
  function basketSay(inIt = false) {
    const z = zoneOf('basket')?.zone;
    const healer = getEntity(state, 'npc:healer');
    if (!z || !healer || healer.hidden) return;
    const list = z.kinds.filter((k) => !inIt || basketCount(k)).map((k) => ({ key: oneKey('healer.count.one', basketCount(k)), params: { n: { key: `num.${Math.min(150, basketCount(k))}` }, herb: { key: `herb.name.${k}` } } }));
    emit({ type: 'open', screen: 'callout', id: healer.id, textKey: 'healer.count.all', params: { list } });
  }
  // The child takes the extra out (#160: "Maybe I have to take the extra leaves out. How?"): with
  // empty hands at the basket, after a count with extra bunches, a press takes one bunch of an extra
  // kind out and puts it back on its bed.
  // Extra bunches that bà lang told the child to take out (no give until they are out).
  function extraLeft() {
    const tz = trialZone('healer');
    const z = zoneOf('basket')?.zone;
    return Boolean(tz && !tz.zone.done && tz.zone.extraTold && z?.need && z.kinds.some((k) => basketCount(k) > (z.need[k] ?? 0)));
  }
  function extraKind() {
    const tz = trialZone('healer');
    const z = zoneOf('basket')?.zone;
    if (!extraLeft() || tz.zone.lay) return null;
    // Not while she counts (#152).
    if (getEntity(state, 'script:trial-healer')?.script.move === 'count') return null;
    return z.kinds.find((k) => basketCount(k) > (z.need[k] ?? 0)) ?? null;
  }
  // The ground of the count of bà lang (#108, #160): the rows of the kinds in front of the basket
  // (basketRowAt) and the leaves of the doses (doseSteps in src/core/mentoring.js).
  function countGround() {
    const b = zoneOf('basket');
    const r = b?.zone.rect;
    if (!r) return null;
    const doses = trialZone('healer')?.zone.plan?.doses ?? 0;
    const most = Math.max(0, ...b.zone.kinds.map((k) => basketCount(k)));
    const x1 = Math.max(r.x0 + 1 + most * 0.7, doses ? r.x0 + 1.2 + (doses - 1) * 2.6 + 1.2 : 0) + 0.4;
    return { x0: r.x0 - 0.6, x1, z0: r.z1 - 0.2, z1: r.z1 + 2.9 };
  }
  const COUNT_SIDE = 1.4; // half blocks past the end of the ground of the count
  function countSide() {
    const g = countGround();
    if (!g) return;
    const inside = (p) => p && p.x >= g.x0 && p.x <= g.x1 && p.z >= g.z0 && p.z <= g.z1;
    const free = (q) => tileMap.walkable(Math.floor(q.x / 2), Math.floor(q.z / 2));
    const mid = (g.z0 + g.z1) / 2;
    // The end of the rows away from the basket first, then the start of the rows.
    const spots = [g.x1 + COUNT_SIDE, g.x0 - COUNT_SIDE].flatMap((x) => [{ x, z: mid - 0.8 }, { x, z: mid + 1 }]).filter(free);
    if (spots.length < 2) return;
    const healer = getEntity(state, 'npc:healer');
    if (healer && !healer.hidden && inside(healer.position)) {
      if (healer.schedule) healer.schedule.aside = { ...spots[0] };
      Object.assign(healer.position, spots[0]);
    }
    const h = hero();
    if (inside(h.position) && !h.riding) {
      const to = spots[1];
      walkTo([{ x: to.x / 2, y: to.z / 2 }], () => worldCommand(state, { type: 'face', id: 'hero', x: (g.x0 + g.x1) / 2, z: mid }));
    }
  }
  // The count of the farmer after a duck goes into the pen of the small event of the ducks.
  // The stones of the cart and the buckets of the flood: each put says the count, from the person of
  // the event, and the last says that it is enough (#191: "I think it fell on the road next to the
  // hole, not IN the hole… Nobody said good job."); a put over the count says that it is too many (#9).
  // A bucket pours with a splash, and the water
  // rises in the ditch.
  // (The cart says its own: src/works/cart.)
  const EVENT_COUNTS = { 'event-flood-place': 'event.flood.put' };
  const SUMS = new Set(['event-cart-place', 'event-flood-place']);
  const eventSum = (zone) => zone.items.reduce((a, x) => a + (getEntity(state, x)?.item.size ?? 0), 0);
  const ownDucks = (zone) => zone.items.filter((id) => !getEntity(state, id)?.item.stray).length;
  // The work of an event has all its things: the next step is the person, who counts them.
  const eventFull = (task) => {
    const z = zoneOf(`${task.replace(/^trial-/, '')}-place`)?.zone;
    const n = !z ? 0 : z.id === 'event-duck-place' ? ownDucks(z) : SUMS.has(z.id) ? eventSum(z) : 0;
    return n > 0 && n >= (getEntity(state, `zone:${z.task}`)?.zone.need ?? Infinity);
  };
  function eventCount(ev) {
    const key = EVENT_COUNTS[ev.zone];
    const z = key ? zoneOf(ev.zone) : null;
    const need = z ? getEntity(state, `zone:${z.zone.task}`)?.zone.need : null;
    if (!need) return;
    const n = eventSum(z.zone);
    const id = ev.zone.replace(/^event-/, '').replace(/-place$/, '');
    if (id === 'flood') {
      const ditch = getEntity(state, 'mark:event-flood');
      if (ditch) ditch.look = `ditch-${Math.min(4, Math.round((4 * n) / need))}`;
    }
    const who = getEntity(state, `event:${id}`);
    if (!who || who.hidden) return;
    emit({ type: 'open', screen: 'callout', id: who.id, textKey: !guideOn(z.zone.task) ? key : n === need ? `${key}.enough` : n > need ? `${key}.over` : key, params: { n: { key: `num.${Math.min(150, n)}` } } });
  }
  // With the help on, the person says that it is enough, and then comes and looks: the work is done (#230: after "Mười
  // chín hòn. Đủ rồi!" the carter still showed his example, and then he counted the stones again).
  const ENOUGH_WAIT = 1.2; // s from the last thing to the look of the person
  let enough = null; // { key, at }
  // The task that ended by itself at the right sum: a child who only presses comes there too, so it is no find (#236).
  let endsItself = null;
  function eventEnough(ev) {
    const z = SUMS.has(ev.zone) ? zoneOf(ev.zone)?.zone : null;
    if (!z || !(guideOn(z.task) || works.full(z.task.replace(/^trial-event-/, ''))) || eventSum(z) !== getEntity(state, `zone:${z.task}`)?.zone.need) return;
    const key = z.task.replace(/^trial-/, '');
    mentoring.hush(key);
    enough = { key, at: state.tick + Math.round(ENOUGH_WAIT / STEP) };
  }
  function stepEnough() {
    if (!enough || screen || pending.length || verdicts.length || state.tick < enough.at) return;
    const { key } = enough;
    enough = null;
    const z = zoneOf(`${key}-place`)?.zone;
    if (!z || eventSum(z) !== getEntity(state, `zone:${z.task}`)?.zone.need || getEntity(state, `zone:${z.task}`).zone.done) return;
    endsItself = z.task;
    work(key, 'exact');
  }
  const DUCK_AGAIN = 12; // s
  function duckCount(ev) {
    const z = zoneOf(ev.zone);
    const it = getEntity(state, ev.item)?.item;
    if (!z || z.zone.rule !== 'exact' || it?.kind !== 'duck' || it.stray) return;
    const tz = getEntity(state, `zone:${z.zone.task}`)?.zone;
    const need = tz?.need ?? null;
    const n = ownDucks(z.zone);
    // The person of the small event (event:duck), or the farmer of the village.
    const ev2 = getEntity(state, `event:${z.zone.id.replace(/^event-/, '').replace(/-place$/, '')}`);
    const farmer = ev2 && !ev2.hidden ? ev2 : query(state, 'person').find((p) => p.person.ref === 'farmer' && !p.hidden);
    if (!farmer || !need) return;
    const left = Math.max(0, need - n);
    // The view holds the pen and the hero, near, so that the pen is not a few pixels (#163).
    const r = z.zone.rect;
    const y = z.zone.y ?? hero().position.y;
    if (r) emit({ type: 'workView', key: 'duck-pen', points: [{ x: r.x0, y, z: r.z0 }, { x: r.x1, y, z: r.z1 }, { ...hero().position }], sight: [{ x: (r.x0 + r.x1) / 2, y, z: (r.z0 + r.z1) / 2 }] });
    // A duck at the edge steps out and in again: the count that she just said is not said again.
    const said = z.zone.duckSaid;
    z.zone.duckSaid = { n, tick: state.tick };
    if (said?.n === n && state.tick - said.tick < DUCK_AGAIN / STEP) return;
    emit({ type: 'open', screen: 'callout', id: farmer.id, textKey: !guideOn(z.zone.task) ? oneKey('event.duck.put', n) : left ? oneKey('event.duck.count', n) : 'event.duck.all', params: { n: { key: `num.${Math.min(150, n)}` }, m: { key: `num.${Math.min(150, left)}` } } });
  }
  // The take is the act of the button: an extra bunch to take out, empty hands at the basket, and
  // no tap on a bed since (a tap on a bed takes from the bed).
  // After a put of the child since her count, the child tries again: the take waits for the next
  // count.
  const takeNow = () => Boolean(!holding() && extraKind() && !trialZone('healer')?.zone.putSince && !(chosen && /^(herb-|zone:bed-)/.test(chosen.id ?? '') && getEntity(state, chosen.id)?.item?.zone !== 'basket'));
  function basketBeside() {
    const b = getEntity(state, 'basket:healer');
    return Boolean(b && distHb(hero().position, b.position) <= REACH + 4);
  }
  // The hero is at the basket, or next to bà lang at her beds (the rule of the give, giveReady).
  const basketNear = () => basketBeside() || giveReady(state, hero().position);
  // Next to bà lang, the press goes to the basket first: the child sees the bunch that comes out (#203: on
  // the phone the basket was off the screen, or behind bà lang, and the line said "one bunch out").
  const takeAct = () => ({ act: 'take', icon: 'hand-pick', target: 'basket:healer', ...(basketBeside() ? { run: takeExtra } : { go: true, run: () => goWork({ act: 'take', target: 'zone:basket', at: zoneOf('basket').position }) }) });
  function takeExtra() {
    const k = extraKind();
    const z = zoneOf('basket')?.zone;
    if (!k || !z) return;
    const id = [...z.items].reverse().find((x) => getEntity(state, x)?.item.kind === `herb-${k}`);
    if (!id || !backHome(state, getEntity(state, id))) return;
    const healer = getEntity(state, 'npc:healer');
    if (healer && !healer.hidden) emit({ type: 'open', screen: 'callout', id: healer.id, textKey: oneKey('healer.take.out', basketCount(k)), params: { herb: { key: `herb.name.${k}` }, n: { key: `num.${Math.min(150, basketCount(k))}` } } });
    // The last extra bunch is out, and the basket is right: the next step in words, and the big
    // button glows with the give (#89).
    if (healer && !healer.hidden && z.kinds.every((x) => basketCount(x) === (z.need[x] ?? 0))) {
      emit({ type: 'open', screen: 'callout', id: healer.id, textKey: 'mentor.healer.next', params: {} });
      readyFinish.add('trial-healer');
      saidEnough.add('trial-healer');
      emit({ type: 'actGlow' });
    }
    emit({ type: 'hud' });
  }
  // A task or a folk game goes on now, where the hero is. A task that the child left open far away
  // (the plots of Xóm Ruộng) takes nothing from the button here (#9: next to the woodcutter the
  // button was empty, and at home at night there was no sleep, because the planting was open).
  const taskOn = () => Boolean(mentoring.activeKey() || playing() || query(state, 'zone').some((z) => z.zone.rule === 'trial' && !z.zone.done && openNear(z)));
  // The rule of a talk that starts by itself (#210): a side work never opens its talk while a work is open, or
  // while a thing is in the hands. here: a work whose own talk it is (the bridge).
  const quietHands = (here = null) => {
    const key = mentoring.activeKey();
    return !holding() && !playing() && !raidOn() && !(key && key !== here) && !query(state, 'zone').some((z) => z.zone.rule === 'trial' && !z.zone.done && openNear(z));
  };
  function openNear(z) {
    const p = hero()?.position;
    if (!p) return false;
    const task = z.id.slice(5);
    if (inTaskArea(task, p)) return true;
    return query(state, 'zone').some((q) => (q === z || q.zone.task === task) && q.position && distHb(p, q.position) <= FAR_WORK);
  }
  // The acts of the button that are not work: in a task, they never keep a press from the work.
  const WORKLESS = new Set(['talk', 'look', 'ride', 'sleep']);
  // Half blocks: a press walks the hero to the work of the task this far away at most (#54).
  const FAR_WORK = 80;
  const BY_PILE = 20; // half blocks: the hero is beside the heap or the pile of the thing in the hands
  const CLUMP_NEAR = 16; // half blocks: the knife of the staffs is on the button this near to the clump (#187)
  // The press walks the hero to a work of the task out of reach, and does its act at the end of
  // the walk (as after a tap on the place).
  function goWork(c) {
    // A carry starts at the thing, not at its place (#209: at the mat, a press for a band far away did nothing).
    const e = getEntity(state, c.from ?? c.target);
    if (e?.zone?.rule === 'line') goTo(c.at, e.id, Math.round(c.at.x - e.zone.x), { x: c.at.x, z: standOf(e).z });
    // The stakes in the stream are a long row: the hero goes to the free stake, not to the middle (#209).
    else if (e?.zone?.rule === 'spots') goTo(c.at, e.id);
    else if (e?.zone) goTo(c.at, e.id, null, standOf(e));
    // A standing culm: the hero stands at its side of the road (the clump is dense).
    else if (e?.item?.kind === 'culm') goTo(c.at, e.id, null, { x: c.at.x + 2, z: c.at.z });
    else if (e?.item?.kind === 'stem') goTo(c.at, e.id, Math.round(c.at.x - e.position.x), besideStem(e, c.at), { exact: true });
    else if (zoneOf(e?.item?.zone)?.zone.over) goTo(c.at, e.id, null, standOf(zoneOf(e.item.zone)));
    else goTo(c.at, e?.id ?? c.target);
    // A press chose it, not a touch: the next step of the way may take its place (stepGuide).
    if (chosen) chosen.near = true;
    // The work of the same task at the end of the walk (#66: a press walked to the heap of rods,
    // and at the mat the act of the button puts a rod of the heap on the mat).
    if (walking()) pendingPress = { key: null, task: taskOfCandidate(c), t: null, n: 1, id: btn?.id ?? null, from: { x: hero().position.x, z: hero().position.z } };
  }
  // The task of a candidate of the button: of its thing, its place, or its person (a finish).
  function taskOfCandidate(c) {
    const e = getEntity(state, c.target);
    return c.task ?? e?.item?.task ?? e?.zone?.task ?? (e?.person ? zoneTask(mentoring.taskOfPerson(e.id)) : null) ?? null;
  }
  // The name of a task in the zones and the things of the world. The mentors name the work of a small
  // event without the first part (event-duck), and the world with it (trial-event-duck; #203: a press
  // far from the farmer did not walk to the farmer, because the two names were not the same).
  function zoneTask(key) {
    return key?.startsWith('event-') ? `trial-${key}` : key;
  }
  // Is a point (half blocks) in the area of the work of a task (#66)? The area is the pool of light
  // of the task (src/world/light.js) with a margin; a task with no trial zone (the bridge) has the
  // places of the task with the same margin.
  const AREA_PAD = 6; // half blocks
  // The distance from a point to a segment (half blocks).
  function toSegment(p, a, b) {
    const dx = b.x - a.x;
    const dz = b.z - a.z;
    const k = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz || 1)));
    return Math.hypot(p.x - (a.x + dx * k), p.z - (a.z + dz * k));
  }
  function inTaskArea(task, p) {
    if (!task || !p) return false;
    // Next to the person who gives the task, also when the work is far from that person (#66: after
    // the talk of the woodcutter, a press walks to the clump of the staffs).
    const npc = trialDef(String(task).replace(/^trial-/, ''))?.npc;
    const giver = npc ? getEntity(state, `npc:${npc}`) : null;
    if (giver?.position && !giver.hidden && Math.hypot(p.x - giver.position.x, p.z - giver.position.z) <= AREA_PAD * 3) return true;
    const places = query(state, 'zone').filter((z) => (z.zone.task === task || z.zone.id === task) && z.position);
    // A task with lost things (the ducks): the area holds each place where a lost thing lies, and
    // the way from there to the place of the task, with a margin (#113: a lost duck far from the pen
    // went back at once from the hands).
    const target = places.find((z) => z.zone.rule !== 'heap' && z.zone.rule !== 'trial');
    for (const z of places) {
      if (!z.zone.lost) continue;
      const a = { x: z.zone.x, z: z.zone.z };
      const b = target ? { x: target.zone.x, z: target.zone.z } : a;
      if (toSegment(p, a, b) <= AREA_PAD * 3) return true;
    }
    const pool = taskPools(state.entities, p, { ...POOL, near: Infinity }).find((x) => x.task === task);
    if (pool && Math.hypot(p.x - pool.x, p.z - pool.z) <= pool.r + AREA_PAD) return true;
    // The place of a task is in its area, also one outside the light (#215: at a far plot, the bundle went back to
    // the seedbed as soon as the child came there).
    return places.some((z) => {
      const r = z.zone.rect;
      if (pool && (!r || z.zone.rule === 'heap')) return false;
      if (r) return p.x >= r.x0 - AREA_PAD * 2 && p.x <= r.x1 + AREA_PAD * 2 && p.z >= r.z0 - AREA_PAD * 2 && p.z <= r.z1 + AREA_PAD * 2;
      return Math.hypot(p.x - z.position.x, p.z - z.position.z) <= AREA_PAD * 3;
    });
  }
  // The open task whose place the hero is at (its key, trial-<id>), or null (#76: while the child
  // works at a task, the faces of other people do not show, and the evening waits).
  function taskHere() {
    const h = hero()?.position;
    const open = h ? query(state, 'zone').filter((x) => x.zone.rule === 'trial' && !x.zone.done && inTaskArea(x.id.slice(5), h)) : [];
    // Between two works, the work of the thing in the hands is the one (a bunch of the healer, near the
    // clump of the woodcutter).
    const held = getEntity(state, holding())?.item?.task;
    let z = open.find((x) => held && x.id === `zone:${held}`) ?? open[0];
    // With empty hands, the work whose place or thing is the nearest.
    if (!held && open.length > 1) {
      const far = (x) => {
        const c = x.zone.clump;
        const places = query(state, 'zone').filter((q) => q.zone.task === x.id.slice(5) && q.position);
        return Math.min(c ? Math.hypot(c.x - h.x, c.z - h.z) : Infinity, ...places.map((q) => {
          const r = q.zone.rect;
          return r ? Math.hypot(Math.max(r.x0 - h.x, 0, h.x - r.x1), Math.max(r.z0 - h.z, 0, h.z - r.z1)) : Math.hypot(q.position.x - h.x, q.position.z - h.z);
        }));
      };
      z = open.reduce((a, b) => (far(b) < far(a) ? b : a));
    }
    return z ? z.id.slice(5) : null;
  }
  // The open work of the view that the hero is at, or null: a task of the trials, a folk game, a
  // puzzle, the bridge, or another task of a person (#122: the face of the next goal stood on the
  // pile of planks of the bridge, and the stars showed during the hopscotch). The faces and the
  // stars of the story do not show there.
  function workHere() {
    const task = taskHere();
    if (task) return task;
    if (playing()) return 'folk';
    if (puzzles.here()) return 'puzzle';
    const h = hero()?.position;
    if (h && bridgeOpen() && getEntity(state, 'zone:bridge-gap') && !getEntity(state, 'zone:bridge-gap').zone.set && (inTaskArea('bridge', h) || inTaskArea('bridge-gap', h))) return 'bridge';
    const key = mentoring.activeKey();
    return key && inTaskArea(key, h) ? key : null;
  }
  // The open work of the thing that the child tapped, while the hero walks to it: the big button shows that work
  // already (#209: at the staffs, after a tap on a bed of bà lang).
  function walkWork() {
    const e = hero()?.route ? getEntity(state, chosen?.id) : null;
    const task = e?.item?.task ?? e?.zone?.task ?? null;
    const tz = String(task).startsWith('trial-') ? getEntity(state, `zone:${task}`)?.zone : null;
    return tz && !tz.done ? task : null;
  }
  // The work whose place shows no star of the story, or null. A side work (a puzzle, the bridge, a folk
  // game, a small event) hides the stars only while the child works at it: with no tap and no act for
  // STAR_WAIT seconds, the way of the story shows again (#203: at the pots of bà lang no star showed).
  function starsOff() {
    const here = walkWork() ?? workHere();
    if (here === 'bridge' && lost()) return null;
    if (here === 'puzzle') return puzzles.working() ? here : null;
    if (here !== 'bridge' && here !== 'folk' && !String(here).startsWith('event')) return here;
    return (state.tick - Math.max(tapTick, lastDone?.tick ?? -Infinity, sideAt(here))) * STEP < STAR_WAIT ? here : null;
  }
  // The hand shows the way when nobody can come and help (#241: "Cháu thử trước đã, để xem nào", and nobody was there): at no
  // work, or at a work whose person is out of sight while the child did nothing at it yet.
  const HELPER_SEEN = 30; // half blocks
  function asksWay() {
    if (practice || raidOn() || works.sits() || playing() || holding() || !goalOfNow(data, cond())) return false;
    const key = mentoring.activeKey();
    if (!key) return lost() && !starsOff();
    if (mentoring.acted(key)) return false;
    const e = getEntity(state, mentoring.personOf(key));
    return !e?.position || e.hidden || distHb(e.position, hero().position) > HELPER_SEEN;
  }
  function showWay() {
    if (!asksWay()) return false;
    wayLost.touches = LOST_TOUCHES;
    log('ask', { task: 'way', when: 'before', move: 'show' });
    emit({ type: 'way' });
    return true;
  }
  // The tick when the hero came to a side work.
  let side = { key: null, at: 0 };
  function sideAt(key) {
    if (side.key !== key) side = { key, at: state.tick };
    return side.at;
  }
  // The task of a person of the trials here (data/trials.json), or null.
  function personTaskHere() {
    const task = taskHere();
    return task && (data.trials?.trials ?? []).some((t) => `trial-${t.id}` === task) ? task : null;
  }
  // The work of the thing in the hands (a thing of a heap, or a gift on its way), or null.
  function heldWork() {
    const it = getEntity(state, holding())?.item;
    return it && (it.travels || it.kind === 'gift' || String(it.task ?? '').startsWith('trial-')) ? it.task ?? it.kind : null;
  }
  // A thing of a task in the hands flies back to its heap when the hero leaves the area of the task
  // (#66: a child with a bunch of the healer at the forge pressed to drop it, and the press walked
  // back to the healer). Then the hands and the button are free.
  function stepLeaveTask() {
    const thing = getEntity(state, holding());
    const task = thing?.item?.task;
    if (!task?.startsWith('trial-') || !thing.item.home || inTaskArea(task, hero().position)) return;
    const h = hero();
    h.hands.holds = null;
    delete h.carry;
    toHeap(state, thing);
    emit({ type: 'back', id: thing.id, item: thing.id, sound: 'plank-down' });
  }
  // Has a place of the task of a thing room for it (not its heap)? The row of the fisher up to the
  // float, a free spot, a basket that wants that kind; the other places take any number.
  // While the teacher counts the sticks and takes the extra ones back, the mat takes no stick (#197:
  // each press put a new stick on the mat, and the teacher counted to eleven again). A mat with too
  // few sticks stays open.
  function matWaits(zone) {
    const tz = trialZone('scholar');
    if (zone.rule !== 'bundle' || !tz || tz.zone.done || getEntity(state, 'script:trial-scholar')?.script.move !== 'count') return false;
    return zone.items.length >= (tz.zone.plan?.g ?? 10);
  }
  function roomFor(e) {
    return query(state, 'zone').some((z) => {
      const zone = z.zone;
      if (zone.task !== e.item.task || ['heap', 'pile'].includes(zone.rule) || !canPut(zone, e) || !hasRoom(zone, e) || matWaits(zone)) return false;
      // The line has room while it has a free point (#76: after a wrong row with a stake at the
      // float, a press at the pile never took the stake that closes the space).
      if (zone.rule === 'line') {
        const used = new Set(query(state, 'item').filter((x) => x.item.zone === zone.id && x.item.slot != null).map((x) => x.item.slot));
        for (let i = 1; i <= zone.length; i++) if (!used.has(i)) return true;
        return false;
      }
      if (zone.rule === 'spots') return freeSlot(state, zone) >= 0;
      // With the help on, the hole of the cart and the ditch of the flood are full at their count (#191). Before
      // it, a press brings one more (#215).
      if (EVENT_COUNTS[zone.id] && guideOn(zone.task) && eventSum(zone) >= (getEntity(state, `zone:${zone.task}`)?.zone.need ?? Infinity)) return false;
      return true;
    });
  }
  // The places that the hands take a thing back from (the opposite of a put).
  // Each place of a task that takes a thing gives it back with a tap and a press (#107: a rod in the
  // box of the teacher never came back, and the desks could never be equal).
  const TAKE_BACK = new Set(['bundle', 'basket', 'line', 'exact', 'share', 'spots', 'hearth', 'boat', 'desk', 'leaf', 'bandrow']);
  // The point in front of the hero (half blocks), for the places on a line.
  const frontOf = (hp, d = 2) => ({ x: hp.x + Math.sin(hp.facing ?? 0) * d, z: hp.z + Math.cos(hp.facing ?? 0) * d });
  // The zone of a mat of the share that an id names (the mat, its zone, or a sack on it), or null.
  const shareMatOf = (id) => {
    if (!id) return null;
    const m = /^(?:mat|zone):share-(\w+)$/.exec(id);
    if (m) return `zone:share-${m[1]}`;
    const z = getEntity(state, id)?.item?.zone;
    return z && /^share-/.test(z) ? `zone:${z}` : null;
  };
  function equalWithout(held) {
    const share = openTask('trial-share') ? trialZone('share') : null;
    if (!share) return false;
    const mats = share.zone.who.map((w) => zoneOf(`share-${w}`)?.zone.items.filter((id) => id !== held.id).length ?? 0);
    return mats.every((n) => n === mats[0]) && (zoneOf('loot')?.zone.items.filter((id) => id !== held.id).length ?? 0) + 1 < mats.length;
  }
  // The mat for the sack in the hands with no tap (#206): the first mat with the fewest sacks. A tap on
  // another mat still chooses that mat.
  function nextMat() {
    const mats = (trialZone('share')?.zone.who ?? []).map((w) => zoneOf(`share-${w}`)).filter(Boolean);
    return mats.reduce((a, b) => (!a || b.zone.items.length < a.zone.items.length ? b : a), null)?.id ?? null;
  }

  // All that the action button can act on now around the hero, with the distance of each: the
  // finish of a task at its person, the acts of things, the hands (pick up, put, take back), a
  // talk, and Nghé. Each: { act, icon, target (the entity that the outline marks), keys (the ids
  // that a tap makes the target), at (half blocks), d, rank, run, hold, release, ghost }.
  // The work of a task that is out of reach (work: true) is in out.far: with no work in reach, a
  // press walks the hero there, and the act comes at the end of the walk (#54).
  // One work at a time on the button (#185: after a put on a mat of the share, the button became
  // the slingshot of the raid, and a girl of grade 2 started the raid again over the open share).
  // While a work is open where the hero is, the button never offers the start of a raid, an event,
  // or the work of another task.
  const workName = (task) => String(task ?? '').replace(/^trial-/, '').replace(/^event:/, 'event-').replace(/-(gap|pile)$/, '');
  // On the way to a person, the button takes no thing of the work of another person (#217: a plank of the bridge came
  // to the teacher in the hands of the child, and it lay on his mat until the end).
  const onTheWay = () => (walking() && chosen && getEntity(state, chosen.id)?.person ? chosen.id : null);
  function candidates() {
    // At the mat of a work the button is only of this work.
    if (works.sits()) {
      const mine = [];
      works.act((c) => mine.push({ rank: 1, keys: [c.target], d: 0, ...c }), REACH);
      mine.far = [];
      return mine;
    }
    // The story shows something for a moment (the sun goes down): no talk and no bed starts in it (#225).
    if (stories.waits()) return Object.assign([], { far: [] });
    const out = allCandidates();
    const to = onTheWay();
    if (to) {
      const mine = zoneTask(mentoring.taskOfPerson(to));
      const other = (c) => c.act === 'pick' && taskOfCandidate(c) && taskOfCandidate(c) !== mine;
      const kept = out.filter((c) => !other(c));
      kept.far = (out.far ?? []).filter((c) => !other(c));
      return candidatesHere(kept);
    }
    return candidatesHere(out);
  }
  const KIDS_NEAR = 9; // half blocks: the group of the children of a folk game
  function candidatesHere(out) {
    const here = workHere();
    if (!here || here === 'folk') return out;
    // During a riddle the button stays at the riddle (#190: a press walked the hero far from the
    // boat to a bamboo): no walk to the work of a task, and no work of a task.
    if (here === 'puzzle') {
      const riddle = (c) => !c.go && !(c.act === 'raid') && (WORKLESS.has(c.act) || !taskOfCandidate(c));
      const kept = out.filter(riddle);
      kept.far = [];
      return kept;
    }
    const other = (c) => {
      if (c.act === 'raid') return true;
      // A talk with the person of an event stays: during another work it says to wait (#129).
      if (String(c.target).startsWith('event:') && !WORKLESS.has(c.act) && workName(c.target) !== workName(here)) return true;
      const task = WORKLESS.has(c.act) ? null : taskOfCandidate(c);
      return Boolean(task) && workName(task) !== workName(here);
    };
    const kept = out.filter((c) => !other(c));
    kept.far = (out.far ?? []).filter((c) => !other(c));
    return kept;
  }
  const GROUP_WORK = ['scholar', 'healer', 'share'];
  // After the first plank on a gap, the person says how the child ends the work (#215). The line comes at the first
  // plank and not at the right one, so it says nothing about the number.
  let enoughTold = null;
  let fullWait = null; // { at, tick, told }: the gap that is full, and since when the child waits there
  const gapId = (z) => `${z.id}:${z.zone.round ?? 0}`;
  function enoughLine(z) {
    if (enoughTold === gapId(z) || z.zone.items.length !== 1) return;
    enoughTold = gapId(z);
    sayEnough(z);
  }
  // One more time when the gap is full and the child waits (#230: a child of five forgot the line of the first plank).
  const FULL_WAIT = 5; // seconds
  function stepFull() {
    if (state.tick % 15) return;
    const z = spans().find((s) => !s.zone.set && spanFull(s));
    if (!z) { fullWait = null; return; }
    if (fullWait?.at !== gapId(z)) fullWait = { at: gapId(z), tick: state.tick, told: false };
    if (fullWait.told) return;
    if (screen || busy || holding() || walking() || state.tick - tapTick < 15) { fullWait.tick = state.tick; return; }
    if (state.tick - fullWait.tick < FULL_WAIT / STEP) return;
    fullWait.told = true;
    sayEnough(z);
  }
  function sayEnough(z) {
    const { who, near } = bridgeSpeaker(z.id);
    if (who) emit({ type: 'open', screen: 'callout', id: who.id, textKey: `mentor.${near ? '' : 'nghe.'}bridge.enough`, params: {} });
  }
  // The planks fill the gap to the far bank.
  const spanSum = (z) => z.zone.items.reduce((a, id) => a + (getEntity(state, id)?.item.size ?? 0), 0);
  const spanFull = (z) => z.zone.items.length > 0 && spanSum(z) === z.zone.gap;
  let lastGroup = null;
  function allCandidates() {
    const h = hero();
    const hp = h.position;
    const out = [];
    const far = [];
    out.far = far;
    const laterFin = [];
    const add = (c, reach) => {
      const d = distHb(hp, c.at) - (c.size ?? 0);
      if (d <= reach) out.push({ rank: 1, keys: [c.target], ...c, d });
      else if (c.work && d <= FAR_WORK) far.push({ rank: 1, keys: [c.target], ...c, d });
    };
    const open = (id) => {
      const tz = trialZone(id);
      return tz && !tz.zone.done ? tz : null;
    };
    const held = getEntity(state, holding());
    // A heap or a pile of a task in reach (of this task; null: of any open task): a press with
    // empty hands takes from it, and a thing comes back from a place only after a tap on the thing
    // itself (#47). The things of the heap are in reach, not only its point.
    const heapNear = (task) => query(state, 'zone').some((h) => (h.zone.rule === 'heap' || h.zone.rule === 'pile') && (task === null ? h.zone.task?.startsWith('trial-') && !trialZone(h.zone.task.slice(6))?.zone.done : h.zone.task === task)
      && h.zone.items.some((id) => { const t = getEntity(state, id); return t?.position && !t.item.held && distHb(hp, middleOf(t)) <= REACH + 2 + (h.zone.over ?? 0); }));
    // The person of the next step of the story (the goal), near the hero: the talk is with that
    // person, and the talks of the others, which send the child to find that person, wait for a
    // tap (#113: with the envoy next to the hero, the button talked to the elder again).
    const goalNow = goalOfNow(data, cond());
    const goalPeople = new Set((goalNow?.step.targets ?? (goalNow?.step.target ? [{ npc: goalNow.step.target }] : [])).map((tg) => tg.npc).filter(Boolean));
    const goalNear = persons().some((q) => q.kind === 'npc' && goalPeople.has(q.ref) && !getEntity(state, q.entity)?.hidden && distHb(hp, getEntity(state, q.entity).position) <= REACH + 3);
    // The thing of a work that the child has begun comes before each person of something else (#233: at the pile of posts
    // the button spoke with the boatman).
    const begun = Boolean(mentoring.activeKey() || taskHere());
    // People: the finish of the task of the person, or a talk (during the task: a call for help).
    for (const q of persons()) {
      const e = getEntity(state, q.entity);
      if (!e || e.hidden || (q.kind === 'encounter' && (raidOn() || practice))) continue;
      const base = { target: q.entity, at: e.position };
      // The start of a raid is a place, not a talk with an enemy (#150: "Is he a bad soldier? The
      // big button says talk."): at the place where the child stands (the wall of the raid, the
      // crossroads) and at the enemies, the button shows the slingshot of the raid.
      if (q.kind === 'encounter') {
        if (held) continue;
        const enc = map.encounters.find((x) => x.id === q.ref);
        const wall = data.raids?.raids[enc?.raid]?.wall;
        const start = { ...base, act: 'raid', icon: 'sling', rank: -1, run: () => interact({ kind: q.kind, id: q.ref }, q) };
        add(start, REACH + 3);
        if (wall) add({ ...start, at: { x: wall[0] * 2, y: hp.y, z: wall[1] * 2 } }, RAID_PLACE);
        continue;
      }
      if (held) {
        if (held.item.kind === 'gift' && (q.kind === 'npc' || q.kind === 'rest') && trialDef('share')?.rest?.[q.ref]) add({ ...base, act: 'give', icon: 'hand-give', rank: 0, run: () => giveGift(q) }, REACH + 3);
        continue;
      }
      const fin = finishOf(mentoring.taskOfPerson(q.entity), chosen?.id === q.entity);
      // The finish is a try (a commit): it comes after a tap on the person, or when no heap of the
      // work is in reach. A child who presses again after a put never ties by accident (#47).
      const tapped = chosen?.id === q.entity;
      // With no tap, the finish comes only after a put of the child in the task: the first step
      // that the mentor shows is not a try of the child (#54).
      const task = mentoring.taskOfPerson(q.entity);
      // The work is right now (#74): the finish comes first, before the one move of the heap. The
      // basket of bà lang goes only after a tap on her (#169): in a work of many presses the big
      // button stays the work, because a child who presses fast does not see a change of the
      // picture (a mode error, Norman 1981); a boy of grade 4 gave her basket two times by mistake.
      // At the cart, the flood, and the ducks, "enough" is the choice of the child (#215): the child taps the
      // person, and the press asks the person to check. With no tap, the button brings one more thing while
      // there is one, and then it asks the person (#191, #203: the button is never empty). With the help on, the
      // press at the right count asks the person at once.
      // A full mat of the teacher takes no rod more: the press is the tie, and the teacher counts (#206: with
      // fourteen rods the button showed the put, and each of 25 presses only shook it).
      if (fin && !tapped && !bandFirst && task === 'trial-scholar' && fin.act === 'tie' && zoneOf('mat') && !hasRoom(zoneOf('mat').zone)) {
        add({ ...base, ...fin, rank: -2, work: true }, REACH + 3);
        continue;
      }
      // Ten things lie on the mat of ten places (#217: Hoa found the ribbon only by a touch on the teacher): the press
      // ties them at the mat. The child did not say "enough", so this tie is no first try.
      if (fin && !tapped && (!chosen || chosen.near || chosen.id === 'zone:mat') && !bandFirst && task === 'trial-scholar' && fin.act === 'tie' && matTen()) {
        const byChild = chosen?.id === 'zone:mat' && !chosen.near;
        const at = nearestPoint(zoneOf('mat'), hp);
        const tie = { act: 'tie', icon: 'rope', target: 'zone:mat', at, d: distHb(hp, at), keys: ['zone:mat', q.entity], rank: -20, work: true };
        out.push({ ...tie, ...([zoneOf('mat'), e].some((x) => distHb(hp, x.position) <= REACH + 3) ? { run: () => { tieOffered = !byChild; return fin.run(); } } : { go: true, run: () => goWork(tie) }) });
        continue;
      }
      if (fin && !tapped && task && guideOn(task) && eventFull(task)) {
        add({ ...base, ...fin, rank: -2, work: true }, REACH + 3);
        continue;
      }
      if (fin && readyFinish.has(zoneTask(task)) && (task !== 'trial-healer' || tapped || saidEnough.has(task))) {
        add({ ...base, ...fin, rank: -20, work: true }, REACH + 3);
        continue;
      }
      // The check of the share of grade 4 needs a tap on the teacher while rods lie on the mat
      // (#116: the press near the teacher became the check when the child wanted a rod).
      const matLeft = task === 'trial-scholar' && (zoneOf('mat')?.zone.items ?? []).some((id) => shareMat(getEntity(state, id)));
      // The basket of bà lang goes after a tap on her (#169), never because the hero stands next to
      // her: the button there stays the put and the pick of the work.
      if (fin && (tapped || (!TAP_FINISH.has(task) && !heapNear(null) && !matLeft && childPut.has(task)))) add({ ...base, ...fin, rank: tapped && task === 'trial-healer' ? -5 : 0, work: true }, REACH + 3);
      // With a heap in reach, the finish waits: it comes only when the press has no other work
      // (#54: the basket of the healer has enough of each kind, and the healer stands at it).
      else if (fin && !tapped) {
        // The work of a small event too (#203: all the rice was on the mat of the seller, and the button was
        // empty): the person is asked only when no thing is left to bring.
        if (childPut.has(zoneTask(task)) && !TAP_FINISH.has(task) && !matLeft) laterFin.push({ ...base, ...fin, rank: 0, work: true });
        continue;
      }
      // While the task of the person is open, a talk is a call for help: it needs a tap on the
      // person. A press with no tap does the work (#54).
      else if (task && !tapped) continue;
      // Next to bà lang while her trial is open, the button gives the basket, never the talk (#144:
      // a press of the talk put back the doses that she laid out); the wave is the help. Only a tap of
      // the child on her with an empty basket, while she lays out nothing, still asks her.
      else if (task === 'trial-healer' && open('healer') && (chosen?.help || open('healer').zone.lay || zoneOf('basket')?.zone.items.length)) continue;
      // A talk that the child heard comes again only after a tap on the person: a child who
      // presses the button near the forge for other things does not open the same talk (#49).
      // In a practice, a person who is not of the practice greets only after a tap (#51).
      else if (practice && q.kind === 'npc' && !ofPractice(q.ref) && !tapped) continue;
      else if (goalNear && q.kind === 'npc' && !goalPeople.has(q.ref) && !tapped) continue;
      // The person of a riddle that is told: the riddle again only after a tap on the person (#182:
      // the presses at the landing said the riddle again and again).
      else if (q.kind === 'puzzle' && puzzles.here() && !tapped) continue;
      // A person of a story that waits asks again: a child who said "later" finds the way back with the button (#233).
      else if (tapped || q.kind !== 'npc' || dayTalk(q.ref) || (goalNow?.quest.beside && goalPeople.has(q.ref)) || !heard.has(pickTalk(data.npcs.npcs[q.ref] ?? {}, profile))) add({ ...base, act: 'talk', icon: 'talk', rank: goalPeople.has(q.ref) && !begun ? -1 : 3, run: () => interact({ kind: q.kind, id: q.ref }, q) }, REACH + 3);
    }
    if (!held) {
      // The fast hands (#206): after the child did one group right, one press does the next whole group (a
      // bundle, a round of the share, a dose). A tap on a thing that is not of the group chooses that thing.
      for (const id of GROUP_WORK) {
        const tz = open(id);
        if (!tz || (id === 'scholar' && (bandFirst || matWaits(zoneOf('mat').zone)))) continue;
        // While the things of a group are on their way, the picture stays, and a press is the next group.
        const g = tz.zone.group ? lastGroup : groupOf(state, id);
        if (!g) continue;
        // A tap on a bunch in its bed takes that bunch, and not a whole dose.
        const item = chosen && getEntity(state, chosen.id)?.item;
        if (g.kind === 'dose' && !tz.zone.group && item?.zone?.startsWith('bed-')) continue;
        lastGroup = g;
        const places = g.to.map((to) => zoneOf(to)).filter(Boolean);
        const from = zoneOf(getEntity(state, g.ids[0])?.item?.zone);
        const near = groupNear(state, g, hp);
        // A bunch of a bed is a choice of the child also after the first dose (one dose has too few).
        const heap = from && g.kind !== 'dose' ? [from.id, ...from.zone.items] : [];
        const keys = g.kind === 'round' && id === 'scholar' ? heap : [...heap, ...places.flatMap((z) => [z.id, `mat:share-${z.zone.who}`, ...z.zone.items])];
        // (A band when no band is left: the press said again that the bands are gone, and the band stayed.)
        const other = item?.task === `trial-${id}` && !keys.includes(chosen.id);
        add({ act: 'group', icon: 'hand-move', thing: g.look, target: places[0].id, keys, at: near ? { ...hp } : nearIn(places[0], hp), rank: other ? 6 : -14, work: true, run: () => work(id, 'group') }, REACH);
      }
      // The folk games of the children: join them, and the throw of the shard (a hold).
      folk.candidates(add, REACH);
      // The works in their own folders (src/works, #218).
      works.act(add, REACH);
      // The act of a story on a thing of the map (the seed on the field): a touch on this thing, or on the star over it,
      // is a touch for the act, and not for the look of the thing (#226: the button showed only the eye).
      stories.act((c, reach) => add({ ...c, keys: [c.target, ...lookOver(c.at)] }, reach), REACH);
      // The puzzles of the day: the boat of the ferry, the pots at the well (#104).
      puzzles.candidates(add, REACH);
      // The acts of things: the glowing iron (quench), the bellows on the lumps (blow), a bronze
      // drum (a beat), the jar of feed (a scoop for each press).
      for (const id of ['smith', 'horse']) {
        const tz = open(id);
        // While the smith shows the quench on his own piece, the iron is his.
        // No dip of a bent bar, and none while it goes back into the fire (#188: each press bent the
        // cold bar again, three times in a row).
        const iron = hotIron(tz);
        if (iron) add({ act: 'quench', icon: 'water', target: iron.id, at: tz.zone.anvil, rank: 0, work: true, run: () => work(id, 'quench') }, REACH + 3);
        // The fair test of grade 5 (#102): a press puts a piece into the water, and a tap on the
        // rack puts a piece in the air.
        const test = tz?.zone.test;
        const piece = testIron(tz);
        if (piece) {
          add({ act: 'quench', icon: 'water', target: piece, at: tz.zone.anvil, rank: 0, work: true, run: () => work(id, 'quench') }, REACH + 3);
          if (chosen?.id === 'rack:smith') add({ act: 'rack', icon: 'rack', target: 'rack:smith', at: tz.zone.rack, rank: -1, work: true, run: () => work(id, 'rack') }, REACH + 3);
        }
        // The guess of the fair test (#127): after a tap on a bar, a press puts a pebble by it.
        // A tap on the trough, on its water, or on the bar in it chooses the bar in the water; a tap
        // on the rack, or on the bar on it, chooses the bar in the air (#138: a girl tapped the bar in
        // the trough six times, and only a tap on another part of the trough chose it).
        const near = (q) => q.id === chosen?.id || (q.how === 'water' && /^(trough|zone:trough|water)/.test(chosen?.id ?? '')) || (q.how !== 'water' && /^rack/.test(chosen?.id ?? ''));
        const guessed = test?.guessWait ? test.tries.find(near) : null;
        if (guessed) add({ act: 'pebble', icon: 'hand-put', target: guessed.id, at: getEntity(state, guessed.id).position, rank: -1, work: true, run: () => work(id, 'pebble', { item: guessed.id }) }, REACH + 4);
      }
      // The take of an extra bunch at the basket of bà lang (#160).
      const basket = open('healer') && takeNow() ? getEntity(state, 'basket:healer') : null;
      // At the basket, or next to bà lang at her beds, as the give.
      if (basket && basketNear()) add({ ...takeAct(), keys: [basket.id, 'zone:basket'], at: hero().position, rank: -6, work: true }, REACH);
      const hearth = zoneOf('hearth');
      const bellows = query(state, 'item', 'position').find((e) => e.item.kind === 'bellows' && !e.hidden);
      // The blow comes after a tap on the bellows or the hearth (#172: after one lump the button was
      // the bellows, and a girl of grade 5 blew with one lump): each carry has its next carry on the
      // button, and the try is a tap and a press.
      const oreTapped = Boolean(chosen && (chosen.id === 'zone:horse-ore' || getEntity(state, chosen.id)?.item?.kind === 'ore'));
      const blowTapped = Boolean(chosen && [bellows?.id, hearth?.id, 'hearth:horse'].includes(chosen.id));
      if (open('horse')?.zone.heat === null && hearth?.zone.items.length && (blowTapped || (!oreTapped && (blowNext() || (!held && !zoneOf('horse-ore')?.zone.items.length))))) add({ act: 'blow', icon: 'fire', target: bellows?.id ?? hearth.id, keys: [bellows?.id, hearth.id], at: bellows?.position ?? hearth.position, rank: 0, work: true, run: () => work('horse', 'blow') }, REACH + 3);
      const drum = hamlet.round('drum');
      if (drum && !drum.done) {
        for (const e of query(state, 'hamletTap', 'position')) if (e.hamletTap.act === 'drum') add({ act: 'drum', icon: 'drum', target: e.id, at: e.position, rank: 0, run: () => work('drum', 'tap', { which: e.hamletTap.which ?? 0 }) }, REACH + 1);
      }
      const ducks = hamlet.round('ducks');
      const jar = getEntity(state, 'hamlet:jar');
      if (ducks && !ducks.done && !ducks.eat && jar) {
        // One press for the share of one duck has the picture of the duck (#206).
        const duck = scoopsOf(ducks) > 1 ? getEntity(state, `hamlet:duck:${duckAt(ducks).k}`)?.look : null;
        add({ act: 'pour', icon: 'jar', thing: duck, target: jar.id, at: jar.position, rank: 0, run: () => work('ducks', 'pour') }, REACH + 1);
      }
      // A stake of a plot of a choose round of the planting: the choice of that plot.
      const round = getEntity(state, 'zone:trial-plant')?.zone.round;
      if (round && !round.anim && plotsOf(state)[0]?.plot.form === 'choose') {
        // The plot at which the child stands, or the plot of the last tap. From the place of the planter
        // the button offered the wrong plot before the child looked at it (#209).
        const mine = getEntity(state, chosen?.id ?? null)?.plotPart;
        for (const e of query(state, 'plotPart', 'position')) {
          if (e.plotPart.which !== 'plot' && e.plotPart.which !== 'decoy') continue;
          if (mine && (mine.plot !== e.plotPart.plot || mine.which !== e.plotPart.which)) continue;
          // After a plot that did not fit, the button goes to the other one.
          const tried = plotsOf(state)[0].tried ?? [];
          if (!mine && tried.includes(e.plotPart.which)) continue;
          add({ act: 'choose', icon: 'check', target: e.id, at: e.position, work: tried.length > 0, rank: 0, run: () => work('plant', 'choose', { plot: e.plotPart.plot, which: e.plotPart.which }) }, mine ? REACH + 1 : AT_PLOT);
        }
      }
      // The boat of the fisher (#102): a tap on the boat sends it with its load, and a tap on the row or
      // the pole and a press lay the pole of the fisher one length further.
      const fz = open('fisher');
      const boatZ = zoneOf('boat');
      if (fz?.zone.plan && boatZ && !fz.zone.trip && fz.zone.tide?.phase === 'low') {
        const boatE = getEntity(state, 'boat:fisher');
        // A tap on a stake that stands on the boat is a tap on the boat (#119: the stakes stand
        // upright over the boat, and a finger on the boat took a stake back; the stakes over the
        // float go back to the pile after the boat goes).
        const onBoat = chosen && boatZ?.zone.items.includes(chosen.id);
        if (boatReady() && boatE && (chosen?.id === boatE.id || chosen?.id === boatZ.id || onBoat)) add({ act: 'send', icon: 'boat', thing: boatLoad(), target: boatE.id, keys: [boatE.id, boatZ.id, ...(onBoat ? [chosen.id] : [])], at: boatZ.position, rank: -1, work: true, run: () => work('fisher', 'send') }, REACH + 3);
        const lineZ = zoneOf('line');
        const pole = getEntity(state, 'pole:fisher');
        const tappedRow = chosen?.id === lineZ?.id || chosen?.id === pole?.id;
        // Only after a tap on the row or the pole: a press at the pile always loads the boat.
        if (lineZ && pole && tappedRow) add({ act: 'measure', icon: 'pole', target: lineZ.id, keys: [lineZ.id, pole.id], at: nearestPoint(lineZ, hp), rank: -1, work: true, run: () => work('fisher', 'measure') }, REACH + 2);
      }
      // The standing culms of the staffs: while the button is down, the mark of the slash goes up
      // the culm; when it goes up, the slash is at the mark.
      // While the woodcutter shows the first cut, the knife waits (#176: one voice at a time): a
      // press from afar still walks to the clump, to see the show.
      const staffs = open('staffs');
      // The knife is on the button only at the clump (#187: the knife was on the button at the house
      // of the woodcutter, and then it went away): the child follows the woodcutter by his star.
      const atClump = staffs?.zone.clump && distHb(hp, staffs.zone.clump) <= CLUMP_NEAR;
      if (staffs && !staffs.zone.cut && atClump) {
        const showing = mentoring.showing('trial-staffs');
        for (const e of query(state, 'item', 'position')) {
          if (e.item.kind !== 'culm' || e.hidden) continue;
          const culm = e.item.slot;
          if (showing && distHb(hp, e.position) <= REACH + 2) continue;
          add({ act: 'slash', icon: 'knife', target: e.id, at: e.position, rank: 0, work: true, hold: true, run: () => work('staffs', 'aim', { culm }), release: (held) => work('staffs', 'slash', { culm, held }) }, showing ? -1 : REACH + 2);
        }
      }
      // The stem of the woodcutter: a chalk mark at the place in front of the hero (or at the place
      // of the tap); with a mark there, the mark comes away.
      const wood = open('woodcutter');
      const stem = getEntity(state, 'stem:woodcutter');
      // Three seconds after a wrong cut the button is the chalk again (#241): a press ends the count, and the new stem comes.
      if (wood && canRestem(wood.zone)) {
        const s = wood.zone.stem;
        add({ act: 'restem', icon: 'chalk', task: 'trial-woodcutter', target: wood.id, keys: [wood.id, 'stem:woodcutter', 'npc:woodcutter'], at: { x: s.x + s.length / 2, z: s.z }, size: s.length / 2, rank: 0, work: true, run: () => {
          mentoring.hush('trial-woodcutter');
          work('woodcutter', 'restem');
        } }, FAR_WORK);
      }
      if (wood && stem && !stem.hidden && !wood.zone.cut) {
        const s = wood.zone.stem;
        const tapped = chosen?.id === stem.id && chosen.along !== null ? chosen.along : null;
        // The ring of the tap, or else the ring at the feet of the hero (#80: the chalk went one ring
        // in front of the hero, to one side or the other as the hero faced).
        const at = Math.max(1, Math.min(s.length - 1, tapped ?? Math.round(hp.x - s.x)));
        const point = { x: s.x + at, z: s.z };
        const marked = wood.zone.marks.includes(at);
        // A mark goes away only after a tap on it: a second press never takes away the mark that
        // the child just made (#47). The ghost of the chalk is as bright as a mark, and the view
        // shows it over the bodies (bright).
        // A mark at the ring of a tap also walks the hero to that ring, so that the next press is
        // the knife, not a second mark at the feet (#91: a child of five pressed two times fast
        // after a tap, and got two marks).
        const feet = Math.round(hp.x - s.x);
        if (markOff && Math.abs(hp.x - markOff.x) > 1) markOff = null;
        const rubbed = tapped === null && markOff?.at === at;
        const run = () => {
          // The child chooses another ring: the woodcutter says how.
          if (rubbed) return emit({ type: 'open', screen: 'callout', id: 'npc:woodcutter', textKey: 'woodcutter.tap', params: {} });
          work('woodcutter', 'mark', { at });
          markTick = state.tick;
          if (!marked && tapped !== null && tapped !== feet) goTo(point, null, null, { x: point.x, z: hp.z }, { exact: true });
        };
        // Before the first mark, the ghost is a see-through band of chalk on the stem (#109: the
        // chalk went to the end of the stem, and the child did not know that the place was a choice).
        const ghost = marked || rubbed ? null : wood.zone.marks.length ? { look: 'chalk', x: point.x, y: s.y + 0.6, z: point.z, bright: true } : { look: 'chalk-band', x: point.x, y: s.y, z: point.z, bright: true, see: true };
        if (!(marked && tapped === null)) add({ act: marked ? 'unmark' : 'mark', icon: marked ? 'clear' : 'chalk', target: stem.id, at: point, rank: 0, work: !marked, ghost, run }, REACH + 2);
      }
      // The hands: pick up a thing (on a span, only its last plank); take one back from a place.
      const want = wantKind();
      const wantLeft = want && query(state, 'item', 'position').some((e) => e.item.kind === want && !e.item.held && !e.hidden && ['heap', 'pile'].includes(zoneOf(e.item.zone)?.zone.rule));
      // A tap on a plank of the pile chooses its length (the walk can end at a near plank of the
      // same length).
      const tappedPlank = chosen ? getEntity(state, chosen.id) : null;
      const tappedSize = tappedPlank?.item && zoneOf(tappedPlank.item.zone)?.zone.rule === 'pile' ? tappedPlank.item.size : null;
      const plankSize = tappedSize ?? wantSize();
      const marked = tappedSize === null ? markedPlanks() : [];
      const plankTask = tappedSize !== null ? tappedPlank.item.task : lastPick?.task;
      const sizeLeft = plankSize !== null && query(state, 'item', 'position').some((e) => e.item.task === plankTask && e.item.size === plankSize && !e.item.held && !e.hidden && zoneOf(e.item.zone)?.zone.rule === 'pile');
      // The heap of the last tap (a thing on it, or the heap itself): a press takes only from it, never
      // from another heap of the task near the hero (#108: after a tap on another bed, the press took
      // rau má from the bed next to the hero again).
      const tappedOn = chosen ? getEntity(state, chosen.id) : null;
      const tappedHeap = tappedOn?.item ? zoneOf(tappedOn.item.zone) : tappedOn?.zone ? tappedOn : null;
      const fromHeap = tappedHeap?.zone.rule === 'heap' && openTask(tappedHeap.zone.task) ? tappedHeap.zone : null;
      // A row of the fisher that holds the fish is ready: the water comes, and no stake comes out of the
      // row, also after a tap (#203: a child who tapped the row took the last stake out and put it back
      // again and again, and each time the water waited).
      const lineZ = trialZone('fisher') && !zoneOf('boat') ? zoneOf('line') : null;
      const rowReady = lineZ && stakeResult(query(state, 'item').filter((x) => x.item.zone === 'line' && !x.item.held && x.item.slot != null).map((x) => x.item.slot), lineZ.zone.length, lineZ.zone.space).solved ? lineZ.zone.id : null;
      for (const e of query(state, 'item', 'position')) {
        if (e.hidden || e.item.held || e.item.set || e.item.fixed) continue;
        if (rowReady && e.item.zone === rowReady) continue;
        // A bunch of the model of the healer is not a thing of the child (#125): a tap counts it.
        if (e.item.model) continue;
        const zone = zoneOf(e.item.zone);
        const rule = zone?.zone.rule;
        if (rule === 'span') {
          if (!canTake(zone.zone, e.id)) continue;
          // A plank comes back only after a tap on it: a press never undoes a put (#47, #54); or, with the
          // help on, when no plank of the pile fits the rest of the gap and the last plank glows (#90).
          const stuck = zone.zone.stuck === e.id && guideOn(zone.zone.id);
          if ((chosen?.id !== e.id && !stuck) || spanFull(zone)) continue;
          add({ act: 'pick', icon: 'hand-pick', target: e.id, keys: [e.id, zone.id], at: zone.position, rank: stuck ? 0.5 : 1, ...(stuck ? { work: true } : {}), run: () => {
            if (stuck) backPlank = e.id;
            worldCommand(state, { type: 'pick', id: 'hero', item: e.id });
          } }, REACH);
          continue;
        }
        if (zone && rule !== 'heap' && rule !== 'pile') continue;
        // The planks of a closed bridge do not move (#71).
        if (rule === 'pile' && !bridgeOpen()) continue;
        // A press never takes a thing from the heap of a done task (#81: after the task of the
        // teacher, a press took a rod, and then the button stayed grey).
        if (doneTask(e.item.task)) continue;
        // While the iron glows on the anvil, a press gives nothing from the pile of the forge (#140: a
        // boy took a grey lump in place of the red iron): the press near the pile is the quench. Only a
        // tap on a lump or on the pile takes one, and then the press puts it back.
        if (e.item.kind === 'ore' && (horsePart() === 'quench' || blowNext()) && chosen?.id !== e.id && chosen?.id !== zone?.id) continue;
        // The fisher said that the row has enough stakes ("Hàng đủ cọc rồi"): a press takes no more, and the
        // water comes (#200: a press took a stake, and the next press put it back, again and again).
        if (e.item.kind === 'stake' && trialZone('fisher')?.zone.full !== undefined && chosen?.id !== e.id && chosen?.id !== zone?.id) continue;
        // A press takes the nearest duck, also a brown one of another farm (#215): the child looks which one it is.
        const asked = bandFirst && e.item.kind === 'band';
        if (bandFirst && e.item.kind === 'rod' && chosen?.id !== e.id && chosen?.id !== zone?.id) continue;
        if (!asked && fromHeap && e.item.task === fromHeap.task && rule === 'heap' && zone?.zone.id !== fromHeap.id) continue;
        // Of the things of a task, the kind of the last pick first, while a heap has that kind. A
        // tap on a thing chooses it.
        if (!asked && want !== null && chosen?.id !== e.id && chosen?.id !== zone?.id && e.item.task === lastPick?.task && e.item.kind !== want && (wantLeft || SAME_KIND.has(lastPick.task))) continue;
        // Of the planks of the bridge, the length of the last pick, while the pile has one.
        if (sizeLeft && !marked.length && rule === 'pile' && e.item.task === plankTask && e.item.size !== plankSize) continue;
        // With the help on, a full gap takes no plank more: the press tries the bridge (#215).
        if (rule === 'pile' && tappedSize === null && guideOn(e.item.task) && zoneOf(e.item.task) && spanSum(zoneOf(e.item.task)) >= zoneOf(e.item.task).zone.gap) continue;
        // The plank with the red circle, and no other one. While the last plank on the gap has the circle, a
        // press takes that one back first (#210). A press takes a small plank only after the child took one.
        if (rule === 'pile' && tappedSize === null) {
          if (marked.length ? e.id !== marked[0] : openSpan(e.item.task) && ((zoneOf(e.item.task)?.zone.stuck && guideOn(e.item.task)) || (!zone.zone.sizes.includes(e.item.size) && e.item.size !== plankSize))) continue;
        }
        // A press picks a thing of a task only when a place of the task has room for it: no stake
        // after the row is at the float (#54: the stake stayed in the hands with no act).
        if (chosen?.id !== e.id && openTask(e.item.task) && !roomFor(e)) continue;
        // While the teacher says how many tens there are, no stick goes to the mat, so the button offers none (#241).
        if (e.item.task === 'trial-scholar' && trialZone('scholar')?.zone.ending) continue;
        // A tap on a thing of a heap or a pile chooses the pick of each thing of the same kind and
        // size there: the walk to a thing at the far side of a pile stops at the near side, and the
        // act there is the pick of a near thing like it, which is the act of the tap (not a new
        // picture that waits, #60).
        const like = (id) => { const x = getEntity(state, id)?.item; return x && x.kind === e.item.kind && x.size === e.item.size; };
        const keys = [e.id, ...(zone ? [zone.id, ...zone.zone.items.filter(like)] : [])];
        // One press, one thing (#61): with the mat of the teacher or the basket of the healer in
        // reach too, the press takes one thing from the heap and puts it on the place, in one move,
        // so that a child who counts the presses counts the things. Only with the thing in reach:
        // out of reach, the press walks to the heap (a walk to the place never comes nearer to it).
        const size = (e.item.size ?? 0) / 2;
        // The sticks of the large mat of K and grade 1 (#241): the arm is longer there (zone.over).
        const arm = REACH + (zone?.zone.over ?? 0);
        // The stick that the child touched goes first, and not the nearest one like it.
        if (zone?.zone.over && chosen && chosen.id !== e.id && zone.zone.items.includes(chosen.id) && !getEntity(state, chosen.id)?.item.held && distHb(hp, middleOf(getEntity(state, chosen.id))) - size <= arm) continue;
        const into = openTask(e.item.task) && distHb(hp, middleOf(e)) - size <= arm ? oneMovePlace(e) : null;
        if (into) {
          const ghost = { look: e.look, x: into.position.x, y: into.position.y, z: into.position.z, facing: 0 };
          // The one move has its own picture: a thing that goes from the heap to the place (#64: the
          // picture of a put with empty hands looked like a stick in the hands).
          add({ act: 'put', icon: 'hand-move', target: into.id, keys: [into.id, ...keys], at: middleOf(e), size, rank: 1, work: true, ghost, run: () => {
            oneMove = e.id;
            worldCommand(state, { type: 'pick', id: 'hero', item: e.id });
            worldCommand(state, { type: 'put', id: 'hero', zone: into.zone.id });
          } }, arm);
          continue;
        }
        // The child carried a thing like it to a place before (the table of the teacher):
        // one press does the same again (#206), with the walk between.
        const same = rule === 'heap' && openTask(e.item.task) ? samePlace(e) ?? (e.item.task === 'trial-scholar' ? oneMovePlace(e, true) : null) : null;
        if (same) {
          const ghost = { look: e.look, x: same.position.x, y: same.position.y, z: same.position.z, facing: 0 };
          add({ act: 'put', icon: 'hand-move', target: same.id, from: e.id, keys: [same.id, ...keys], at: middleOf(e), size, rank: 1, work: true, ghost, run: () => {
            oneMove = e.id;
            carryNext = { item: e.id, zone: same.id, t: state.tick };
            worldCommand(state, { type: 'pick', id: 'hero', item: e.id });
          } }, arm);
          continue;
        }
        add({ act: 'pick', icon: 'hand-pick', target: e.id, keys, at: middleOf(e), size, rank: 1, work: openTask(e.item.task) || (openSpan(e.item.task) && (zoneOf(e.item.task).zone.items.length > 0 || mentoring.activeKey() === 'bridge')), run: () => takeHand(e) }, arm + (rule === 'pile' ? PILE_REACH : 0));
      }
      // Take back: the thing that the child tapped on a place (the opposite of a put), from where
      // the hero stands to put. Only after a tap on the thing itself, with the heap in reach or
      // not: a press never undoes what the child just put (#47, #54).
      for (const z of query(state, 'zone')) {
        if (!TAKE_BACK.has(z.zone.rule)) continue;
        // The extra bunches of the basket go out with the take (#160), not into the hands.
        if (z.zone.rule === 'basket' && extraLeft()) continue;
        const things = z.zone.items.map((id) => getEntity(state, id)).filter((e) => e && !e.hidden && !e.item.held && !e.item.set && !e.item.fixed && !e.item.model && canTakeWork(state, e));
        // The mat of the share of grade 4 is a heap of the work (#116): a press takes the loose rod
        // nearest to the hero, also with no tap (a girl of grade 4 could not take the last rod).
        const fromMat = things.filter(shareMat);
        const nearest = fromMat.length ? fromMat.reduce((a, b) => ((a.item.kind === 'rod') !== (b.item.kind === 'rod') ? (a.item.kind === 'rod' ? a : b) : distHb(hp, b.position) < distHb(hp, a.position) ? b : a)) : null;
        if (z.id === 'zone:box' && sharing(z.zone.task)) {
          const rod = boxOut(z, things);
          if (rod) add({ act: 'pick', icon: 'hand-pick', target: rod.id, keys: [z.id, ...z.zone.items], at: nearIn(z, hp), rank: boxChosen(z) || boxMore(z) ? 1 : 4, work: true, run: () => takeHand(rod) }, boxMore(z) ? FAR_WORK : REACH + 2);
          continue;
        }
        const e = things.find((x) => x.id === chosen?.id) ?? nearest;
        if (!e) continue;
        if (shareMat(e)) {
          add({ act: 'pick', icon: 'hand-pick', target: e.id, keys: [e.id, z.id], at: e.position, rank: 1, work: true, run: () => takeHand(e) }, REACH + 2);
          continue;
        }
        const spread = z.zone.rule === 'line' || z.zone.rule === 'spots';
        add({ act: 'pick', icon: 'hand-pick', target: e.id, keys: [e.id], at: spread ? e.position : nearIn(z, hp), rank: 1.5, run: () => worldCommand(state, { type: 'pick', id: 'hero', item: e.id }) }, REACH + 2);
      }
      // The guess at the bridge: the plank outline in front of the hero (or the outline of the last
      // tap). A press chooses it: the bridge takes that many planks.
      const outlines = query(state, 'guess', 'position').filter((g) => g.guess.left === undefined && !g.hidden);
      if (outlines.length) {
        const g = outlines.find((x) => x.id === chosen?.id) ?? rowAt(hp);
        if (g) add({ act: 'guess', icon: 'check', target: g.id, at: g.guess.foot ?? g.position, rank: 0.5, run: () => worldCommand(state, { type: 'guess', id: 'hero', zone: g.guess.zone, n: g.guess.n }) }, REACH);
      }
      // A gap of the bridge that the planks fill to the far bank: "enough" is the choice of the child (#215). A
      // tap on the planks or on the gap, and a press walks out on them: the step on the last plank tries the
      // bridge. With the help on, or with no plank left, the press goes there with no tap (#85).
      if (!held && bridgeOpen()) {
        for (const z of spans()) {
          const covered = z.zone.gap;
          if (z.zone.set || !spanFull(z)) continue;
          const touched = chosen?.id === z.id || z.zone.items.includes(chosen?.id);
          if (!touched && !guideOn(z.zone.id) && query(state, 'item').some((e) => e.item.task === z.zone.id && !e.item.held && zoneOf(e.item.zone)?.zone.rule === 'pile')) continue;
          add({ act: 'cross', icon: 'check', target: z.id, keys: [z.id, ...z.zone.items], at: z.position, work: true, rank: -20, run: () => goOnSpan(z, z.zone.from + covered) }, FAR_WORK);
        }
      }
      // A thing of the map with a text or a find (the well, the banyan, a sign, a field, the ore of
      // the forge): the button looks at it when the hero is next to it (#44: a tap only walks).
      const ht = heroFrom();
      for (const z of triggers.list) {
        if (z.on !== 'tap' || (z.once && profile.flags[`zone.${z.id}`]) || !check(z.when, cond())) continue;
        const nx = Math.max(z.x, Math.min(z.x + z.w - 1, ht.x));
        const ny = Math.max(z.y, Math.min(z.y + z.h - 1, ht.y));
        if (Math.max(Math.abs(nx - ht.x), Math.abs(ny - ht.y)) > 2) continue;
        if (toldToday(z.action)) continue;
        add({ act: 'look', icon: 'look', target: `look:${z.id}`, at: { x: (nx + 0.5) * 2, z: (ny + 0.5) * 2 }, rank: z.action?.pickup ? 1 : 5, run: () => doAction(z) }, REACH + 3);
      }
      // The rest until the morning at the place of rest (#155): at night, or while the enemies of a
      // lost raid wait for the dawn.
      // At night the sleep is the first act of the button, where the hero is (#164: near Gióng the
      // mat and the talk changed places at each of his steps); a tap on a person still talks.
      if (sleepNow() && !tappedPerson()) add({ act: 'sleep', icon: 'mat', target: 'hero', at: { ...hp }, rank: SLEEP_RANK, run: () => sleep() }, REACH);
      else if (!raidOn() && !workHere() && !practice && restNow()) {
        const spot = restSpot();
        add({ act: 'sleep', icon: 'mat', target: 'hero', at: { x: spot.x * 2, y: hp.y, z: spot.y * 2 }, rank: 4, run: () => sleep() }, REST_REACH);
      }
      // Nghé: get on its back (only when nothing else is in reach), never in a task or a folk game
      // (a press in the middle of the rope must not put the hero on Nghé, #44).
      const nghe = query(state, 'follow', 'position').find((e) => e.follow?.target === 'hero' && !e.hidden);
      // The iron horse at the forge: the child sits on it for a moment (#202).
      if (!raidOn() && !taskOn() && shown202.mayOn()) add({ act: 'sit', icon: 'ride-horse', target: 'steed:giong', at: getEntity(state, 'steed:giong').position, rank: 5.5, run: () => shown202.sit() }, REACH + 4);
      // Beside the children of a folk game the talk wins (#217: a press on the talk put a child on Nghé): only a tap
      // on her is a ride there.
      const kids = query(state, 'folkChild', 'position').some((e) => !e.hidden && !works.holds(e.id) && distHb(e.position, hp) <= KIDS_NEAR);
      if (nghe && !hero().riding && !stories.afoot() && !raidOn() && !taskOn() && (!kids || chosen?.id === nghe.id)) add({ act: 'ride', icon: 'ride', target: nghe.id, at: nghe.position, rank: 6, run: () => worldCommand(state, { type: 'ride', id: 'hero', mount: nghe.id }) }, REACH + 2);
      if (!out.some((c) => !WORKLESS.has(c.act)) && !far.length) for (const c of laterFin) add(c, REACH + 3);
      return out;
    }
    // At night with a thing in the hands, out of a work: the hero puts the thing down first, and then the
    // button is the sleep (#181: with a plank of the bridge in the hands, the star of rest led to the place
    // of rest, and the button was empty there; #207: the button is never the bed while the child holds a
    // thing: at the share, a press on the mat of rest took the sack back). A thing of a work goes back to
    // its heap. The rest of a share stays in the hands: the evening waits for it.
    if (!tappedPerson() && sleepNow()) {
      // (An old save can still have the rest of a share in the night: then the hero sleeps with it.)
      if (held.item.travels) add({ act: 'sleep', icon: 'mat', target: 'hero', at: { ...hp }, rank: SLEEP_RANK, run: () => sleep() }, REACH);
      else add({ act: 'drop', icon: 'hand-put', target: 'hero', at: { ...hp }, rank: SLEEP_RANK, run: () => putDownToSleep(held) }, REACH);
    }
    // A thing in the hands: the places that take it (a ghost shows where it goes on a line).
    const front = frontOf(hp);
    // The places of a task that take the thing now (#68: a full mat takes no rod). When none of them
    // does, the button shows the way back to the heap of the thing, also with no tap on the heap.
    // A row of the fisher with no free point that the rule of narrow places allows takes no stake
    // (#115): the press goes back to the pile.
    const lineRoom = (zone) => {
      const row = query(state, 'item').filter((e) => e.item.zone === zone.id && !e.item.held && e.item.slot != null).map((e) => e.item.slot);
      // A row that holds the fish takes no more stake: the press puts it back, as the fisher says (#209). But a
      // tap on the free float closes the row there (#115).
      const atFloat = chosen?.id === `zone:${zone.id}` && chosen.along === zone.length && !row.includes(zone.length);
      if (!atFloat && stakeResult(row, zone.length, zone.space).solved) return false;
      return allowedSlots(row, zone.length, zone.space).length > 0;
    };
    const takes = (z) => canPut(z.zone, held) && hasRoom(z.zone, held) && !matWaits(z.zone) && !['heap', 'pile', 'road'].includes(z.zone.rule) && !doneTask(z.zone.task) && (z.zone.rule !== 'line' || lineRoom(z.zone));
    // A thing of a done task (taken before #81) goes back to its heap with a press too.
    // A lump in the hands while the iron glows on the anvil (#140: "The big button is gray everywhere
    // I go."): no place takes it, and the press puts it back on the pile, at each place of the forge.
    // A lump in the hands after "Đủ rồi!" goes back too, if the child does not tap the hearth (#200).
    const oreBack = held.item.kind === 'ore' && (horsePart() === 'quench' || (blowNext() && !['hearth:horse', 'zone:hearth'].includes(chosen?.id)));
    // A sack that came from a mat, when all the mats are equal without it and the pile has too few for
    // one more each: the press puts it back on the pile, as the voice says ("để lại trên đống nhé"). The
    // pile can be empty, with nothing to tap (#199: a child of K could not end the share).
    const sackBack = held.item.kind === 'sack' && equalWithout(held);
    const noPlace = oreBack || sackBack || (Boolean(held.item.home) && (openTask(held.item.task) || doneTask(held.item.task)) && !query(state, 'zone').some(takes));
    // The child tapped the rows of the paddy (or a stake in them) with a stake in the hands.
    const onRows = [chosen?.id, `zone:${getEntity(state, chosen?.id)?.item?.zone}`].some((id) => /^zone:plant-rows-/.test(id ?? ''));
    for (const z of query(state, 'zone')) {
      const zone = z.zone;
      if (oreBack && zone.rule !== 'heap') continue;
      if (rowOut === held.id && zone.rule === 'exact' && !onRows) continue;
      if (holeOut === held.id && awayFromHole(z)) continue;
      if (!canPut(zone, held) || !hasRoom(zone, held) || matWaits(zone)) continue;
      // A place of a done task is never a target (#54: the forge of the smith and the hearth of the
      // iron horse are at the same place), but a thing of the task goes back to its own heap.
      if (zone.rule !== 'heap' && doneTask(zone.task)) continue;
      const work = openTask(zone.task);
      const put = (at, opts = {}) => worldCommand(state, { type: 'put', id: 'hero', zone: zone.id, ...(at ? { at } : {}), ...opts });
      if (zone.rule === 'span') {
        const before = zone.items.reduce((a, id) => a + (getEntity(state, id)?.item.size ?? 0), 0);
        const slot = spanSlot(zone, before, held.item.size);
        // The plank that did not fit goes on the pile with the next press, not back on the same gap
        // (#191); a tap on the gap still puts it there.
        if (backPlank === held.id && chosen?.id !== z.id) continue;
        // An open gap of the bridge is the work of its plank: a press far from it walks there (#85).
        add({ act: 'put', icon: 'hand-put', target: z.id, at: z.position, work: work || (bridgeOpen() && openSpan(zone.id)), rank: 0, ghost: { look: held.look, x: slot.x, y: slot.y, z: slot.z, facing: 0 }, run: () => put(null) }, REACH);
      } else if (zone.rule === 'line') {
        if (trialZone('fisher')?.zone.tide?.phase !== 'low') {
          // The tide is in: the line takes no stake now. The fisher says a short line, and the stake
          // stays in the hands; a press never drops it on the bank (#47).
          const fisher = query(state, 'person').find((e) => e.person.ref === 'fisher') ?? null;
          add({ act: 'wait', icon: 'water', target: z.id, at: nearIn(z, hp), rank: 0, run: () => emit({ type: 'open', screen: 'callout', id: fisher?.id ?? 'npc:fisher', textKey: 'fisher.tide.wait', params: {} }) }, REACH + 3);
          continue;
        }
        if (!lineRoom(zone)) continue;
        const tapped = chosen?.id === z.id && chosen.along !== null ? chosen.along : null;
        // With no tap, the point of the row nearest to the hero; when it has a stake, the free point
        // next to it that the rule of narrow places allows, after it first (one half block), else
        // the free point next to it. The press never reads the space of the row (#63): the child
        // chooses each space with a tap, and presses alone make a row that is too close. At the end
        // of the row, the free point before it (#76: after a stake at the float, a stake in the
        // hands had no place). A tap on a point with a stake chooses the free point nearest to the
        // tap in the same way (#78: a tap at the float gave no act). The search goes at most one
        // gap of the fisher from that point (#115: past the end of the row, the see-through stake
        // jumped back into the middle of the row, far from the hero).
        const row = query(state, 'item').filter((e) => e.item.zone === zone.id && !e.item.held && e.item.slot != null).map((e) => e.item.slot);
        // After seven refused presses at the ring of the fisher, the press goes to the ring (#215: each press said the
        // line of the ring again, and the child who only presses stood there for ever).
        const ring = (trialZone('fisher')?.zone.tights ?? 0) >= TIGHT_GO ? getEntity(state, 'why:fisher:next') : null;
        let slot = Math.max(1, Math.min(zone.length, tapped ?? Math.round((ring?.position.x ?? hp.x) - zone.x)));
        if (row.includes(slot)) {
          const near = slot;
          const free = (k) => k >= 1 && k <= zone.length && !row.includes(k);
          const pick = (ok) => {
            for (let d = 1; d <= zone.space; d++) {
              if (free(near + d) && ok(near + d)) return near + d;
              if (free(near - d) && ok(near - d)) return near - d;
            }
            return null;
          };
          slot = pick((k) => !tightSlot(row, k, zone.space, zone.length)) ?? pick(() => true);
        }
        if (slot === null || slot > zone.length || row.includes(slot)) continue;
        slot = nearSlot(row, slot, zone.space, zone.length);
        const at = { x: zone.x + slot, z: zone.z };
        add({ act: 'put', icon: 'hand-put', target: z.id, at, work, rank: 0, ghost: { look: held.look, x: at.x, y: zone.y, z: at.z, facing: 0 }, run: () => put(at) }, REACH + 2);
      } else if (zone.rule === 'spots') {
        const tapped = chosen?.id === z.id && chosen.along !== null && freeSlot(state, zone, zone.slots[chosen.along]) === chosen.along ? chosen.along : null;
        const k = tapped ?? freeSlot(state, zone, front);
        if (k < 0) continue;
        const at = { x: zone.slots[k].x, z: zone.slots[k].z };
        add({ act: 'put', icon: 'hand-put', target: z.id, at, work, rank: 0, ghost: { look: held.look, x: at.x, y: zone.y, z: at.z, facing: 0 }, run: () => put(at) }, REACH + 2);
      } else if (zone.rule === 'pile') {
        // Back on the pile only after a tap on the pile or on one of its planks, or when no place
        // takes the plank: a press with a plank in the hands goes to the gap (#85: the press put
        // the plank back on the pile, and the child did not see where it went).
        const back = backPlank === held.id;
        if (!noPlace && !back && (!chosen || ![z.id, ...zone.items].includes(chosen.id))) continue;
        // A pile is long: near the pile or near one of its planks.
        // A tap on a plank of the pile makes the pile the target too.
        const near = [z.position, ...zone.items.map((id) => getEntity(state, id)).filter(Boolean).map(middleOf)];
        const at = near.reduce((a, b) => (distHb(hp, b) < distHb(hp, a) ? b : a));
        add({ act: 'put', icon: 'hand-put', target: z.id, keys: [z.id, ...zone.items], at, work: work || back, rank: 0.5, run: () => put(null) }, REACH + 3);
      } else if (zone.rule === 'heap') {
        // A stake that stood in the rows of a paddy at the start has no heap of its own (#209: the child took
        // one row out and tapped the spare stakes, and each press put it back in the rows, for ever).
        const loose = held.item.kind === 'rowstake' && zone.task === held.item.task;
        if (held.item.home !== zone.id && !loose) continue;
        // A stake out of the rows goes to the spare stakes with the next press too: one row less.
        const lessRow = (loose && rowOut === held.id && !onRows) || (holeOut === held.id && query(state, 'zone').some((q) => q.zone.task === zone.task && awayFromHole(q)));
        // Back on its own heap: only after a tap on the heap, or when no place takes the thing. A
        // press after a pick never puts the thing back (#44, #54: pick, put back, pick, put back).
        // A tap on the next thing of the heap, while the hero still carries this one to its place, is not a way
        // back: the carry goes on (#209).
        if (!noPlace && !lessRow && ((carryOn(held) && chosen?.id !== z.id) || !chosen || ![z.id, ...zone.items].includes(chosen.id))) continue;
        // The heap of the large mat is wide (#241): a touch on its near end was out of reach by a hand.
        const ends = zone.over ? zone.items.map((id) => getEntity(state, id)).filter(Boolean).map(middleOf) : [];
        const at = [z.position, ...ends].reduce((a, b) => (distHb(hp, b) < distHb(hp, a) ? b : a));
        add({ act: 'put', icon: 'hand-put', target: z.id, keys: [z.id, ...zone.items], at, rank: 4, work: noPlace || lessRow, run: () => {
          put(null);
          if (oreBack) horseSay('horse.back');
        } }, REACH + 2 + (zone.over ?? 0));
      } else if (zone.rule === 'road') {
        continue;
      } else {
        if (zone.rule === 'hearth' && trialZone('horse')?.zone.heat !== null) continue;
        // After a tap on a desk, the put goes to that desk only: out of reach, the press walks to it
        // (#116: the desks stand close, and the put went to the desk next to the tapped one).
        if (zone.rule === 'desk' && zoneOf(chosen?.id?.replace(/^zone:/, ''))?.zone.rule === 'desk' && chosen.id !== z.id) continue;
        if (deskBy && !chosen && sharing(zone.task) && z.id !== deskBy) continue;
        // A loose rod of the share goes to a desk, never to the mat by itself: the mat only opens a bundle (#211).
        if (zone.id === 'mat' && held.item.kind === 'rod' && sharing(zone.task) && chosen?.id !== z.id) continue;
        // With no touch on the box, only the rest goes into it: loose rods that are not enough for a round, when no
        // other rod is free. A bundle, a round for the desks, and a rod from the box go to the desks (#211: a child
        // who only pressed put a bundle into the box, took it out, and put it back, many times).
        if (zone.id === 'box' && sharing(zone.task) && !boxChosen(z) && (held.item.kind !== 'rod' || held.id === boxTaken || freeRods() || 1 + (held.item.with?.length ?? 0) >= trialZone('scholar').zone.plan.k)) continue;
        // The share (#177: "I put them on Gióng's mat and they jumped to Nghé's mat."): after a tap
        // on a mat, the put goes to that mat (it glows, and the ghost of the sack is on it); with no
        // tap, to the next mat that has less (#206: a tap on a mat for each of twelve sacks).
        if (zone.rule === 'share') {
          const mat = shareMatOf(chosen?.id);
          if (sackBack && !mat) continue;
          if (mat ? mat !== z.id : nextMat() !== z.id) continue;
          add({ act: 'put', icon: 'hand-put', target: z.id, keys: [z.id, `mat:share-${zone.who}`, ...zone.items], at: nearIn(z, hp), work, rank: 0, ghost: { look: held.look, x: zone.x, y: zone.y, z: zone.z, facing: 0 }, run: () => put(null) }, REACH + 2);
          continue;
        }
        // A tap on a thing on the place (the sticks on the wood pile) makes the place the target too.
        // A put on a desk of the share walks the hero to the desk (#116: a put from three cells away
        // with no walk, and the child did not know where the rod went).
        const tapAtDesk = zone.rule === 'desk' && chosen?.id === z.id ? { x: zone.x, z: zone.z } : null;
        add({ act: 'put', icon: 'hand-put', target: z.id, keys: [z.id, ...zone.items], at: nearIn(z, hp), work, rank: 0, run: () => put(tapAtDesk) }, zone.rule === 'desk' && /^desk-/.test(zone.id) ? DESK_REACH : REACH + 2);
      }
    }
    // Anywhere else: put it down on the ground in front of the hero. A thing of a task never goes
    // on the ground by the button (#54): it goes to its place, or the button does nothing.
    if (held.item.task?.startsWith('trial-')) return out;
    out.push({ act: 'put', icon: 'hand-put', target: held.id, keys: [], at: hp, d: 0, rank: 10, run: () => worldCommand(state, { type: 'drop', id: 'hero' }) });
    return out;
  }

  // The target of the action button now (docs/TASKS.md): the thing in reach in front of the hero
  // that the button can act on, the target of the last tap first. On Nghé, the only target is
  // the way down. null: the button is dim.
  // A tray that the child took out of the hole of an event and carried away (#230: the put far from the hole walked
  // back and put it in again): the put far from the hole takes it back to its heap. A tap on the hole still puts it in.
  let holeOut = null; // the thing in the hands
  const awayFromHole = (z) => z.zone.rule === 'exact' && Boolean(z.zone.rect) && ![z.id, ...z.zone.items].includes(chosen?.id) && distHb(nearIn(z, hero().position), hero().position) > REACH + 2;
  let rowOut = null; // the stake in the hands that the child took out of the rows of a paddy
  let wayTalk = null; // the person of the way with whom the child talks from the back of Nghé
  const getOff = () => worldCommand(state, { type: 'ride', id: 'hero' });
  function action() {
    // While the person shows the work, one talk asks for help, and the next ones ask for nothing new (#237: after two wrong
    // cuts, each press during the show of the woodcutter asked for help). Then the button waits, and never offers another
    // thing than the circle marks. The help comes after the show.
    const shows = chosen && getEntity(state, chosen.id)?.person && mentoring.taskOfPerson(chosen.id);
    if (shows && (chosen.guide || mentoring.asked(shows)) && getEntity(state, `script:${shows}`)) return null;
    const h = hero();
    if (screen || busy || h.fall || growing || legend) return null;
    if (raidOn()) return raidAction();
    const chooses = callingAct();
    if (chooses) return chooses;
    if (h.riding) {
      // At night the sleep comes first, also on Nghé (#164: the button was the get off): the hero
      // gets down and sleeps beside Nghé.
      if (sleepNow() && !tappedPerson()) return { act: 'sleep', icon: 'mat', target: 'hero', run: () => { getOff(); delete hero().riding; sleep(); } };
      // On Nghé, next to a person who can talk, or the enemies of an encounter (#66): the button
      // shows the talk, and one press gets the hero down and opens the talk (#60).
      // A person of the way says the clue by herself: on a long way only a tap on her makes the button her
      // talk, until the child goes on.
      if (walking() || pushing()) wayTalk = null;
      // A person that the child touched, of each kind (#211: on Nghé, a touch on the face of the man at the ferry
      // ended with "get off").
      const people = new Set(persons().filter((p) => p.kind === 'npc' || p.kind === 'encounter' || chosen?.id === p.entity || (p.kind === 'way' && (chosen?.id === p.entity || wayTalk === p.entity || !longStory()))).map((p) => p.entity));
      // The children of a folk game too: the button joins the game (#114).
      // Gióng who rides with the hero is no talk of the button (#180: on Nghé beside Gióng, the button
      // was almost always his talk, and a press got the hero down): a tap on him talks.
      const giong = profile.flags['giong.place'] === 'follow' ? personOf('giong-hero')?.id : null;
      if (giong) people.delete(giong);
      if (giong && chosen?.id === giong) people.add(giong);
      // A side puzzle that a person offered never stops the ride (#203: after each talk with bà lang the hero
      // was on Nghé again, and the next press said the puzzle again): a tap on her talks.
      for (const id of people) if (puzzles.offerOf(id) && chosen?.id !== id) people.delete(id);
      // On the run of a long way, a press never stops her for a person at the side of the road (#201).
      const talks = onTheRun() ? [] : candidates().filter((c) => ((c.act === 'talk' || c.act === 'raid' || (c.act === 'open' && c.target === chosen?.id)) && people.has(c.target)) || (c.act === 'play' && getEntity(state, c.target)?.folkChild));
      // A tapped thing of a work (#211: at the end of the ride to a plank with a red circle, the button was only
      // "get off"): the button is the act on foot, and one press gets the child off and does it.
      const at = chosen ? getEntity(state, chosen.id) : placeTap ? getEntity(state, placeTap) : null;
      const ofWork = at && (puzzles.potThing(at.id) || ((at.item || at.zone || at.guess) && workOpen(at.item?.task ?? at.zone?.task ?? at.guess?.zone)));
      if (at && !at.follow && !talks.some((c) => c.target === chosen?.id)) {
        const mount = h.riding;
        delete h.riding;
        const job = action();
        h.riding = mount;
        if (job && !WORKLESS.has(job.act) && (ofWork || job.work || job.target === at.id)) return { ...job, run: (...x) => { getOff(); delete hero().riding; return job.run(...x); } };
      }
      // The person that the child touched comes first (#211: beside his mother, a touch on Gióng talked with her).
      const talk = talks.find((c) => c.target === chosen?.id) ?? talks[0] ?? null;
      // The hero gets down at once: the world waits while the talk is open, and a command of the
      // world comes only after it (#66: the hero stayed on the calf at the scouts).
      if (talk) return { ...talk, run: () => {
        // She talks with a person of the way from the back of Nghé.
        if (String(talk.target).startsWith('way:')) wayTalk = talk.target;
        else {
          rideBack = { t: 0, talked: true };
          delete hero().riding;
        }
        talk.run();
      } };
      // On a long way the button never gets the child off (#201: a child who presses again and again was
      // on foot eight times): Nghé moos and runs faster. A tap on her changes the button to "get off".
      if (longStory() && !(offAsked && state.tick < offAsked)) return { act: 'gallop', icon: 'ride', target: h.riding, run: rush };
      return { act: 'ride-off', icon: 'ride-off', target: h.riding, run: getOff };
    }
    // On the run of a long way the button is the ride (#196, #201), not the talk of each person at the side
    // of the road; Nghé comes up to the child for it.
    if (onTheRun() && (starWalk() || pushing()) && ngheNear()) return { act: 'ride', icon: 'ride', target: 'friend:nghe', run: climb };
    let list = candidates();
    // While bà lang lays out or counts the basket, the button shows no put and no take of her work
    // (#152: a press put a bunch into the basket between "hai" and "ba", and she counted again): it
    // shows nothing, and the wave stays. A tap walks, and takes nothing until she ends.
    if (getEntity(state, 'script:trial-healer')?.script.move === 'count' || trialZone('healer')?.zone.lay) {
      const free = (c) => taskOfCandidate(c) !== 'trial-healer' || !['put', 'pick', 'take', 'move', 'group'].includes(c.act);
      const far = list.far.filter(free);
      list = list.filter(free);
      list.far = far;
    }
    // At night at the place of rest, the open work of a small event does not come before the sleep (#203).
    const sleeps = list.find((c) => c.act === 'sleep' && c.rank === SLEEP_RANK);
    if (sleeps && taskOn()) return sleeps;
    // In a task, with no work in reach, the press walks the hero to the nearest work of the task:
    // the heap, the place for the thing in the hands, the anvil, the culms (#54). A talk, a look,
    // or a ride never comes in place of the work.
    const tapped = (c) => Boolean(chosen && c.keys.includes(chosen.id));
    const tappedNear = list.some(tapped);
    // The help of the give made the person the place of the next press (#131): out of reach of
    // the give, the press walks to the person, and gives at the end of the walk.
    // After "Giỏ đủ rồi" the next step is the give, also from the far side of the basket (#209: bà lang had
    // stepped out of the view of the herbs, and the button was one more bunch).
    const toGive = !holding() && mentoring.activeKey() === 'trial-healer' && readyFinish.has('trial-healer') && saidEnough.has('trial-healer') && !list.some((c) => c.act === 'give') ? 'npc:healer' : null;
    const askHer = chosen?.help ? chosen.id : toGive;
    if (askHer && !tappedNear && getEntity(state, askHer)?.person) {
      const e = getEntity(state, askHer);
      const c = { act: 'give', icon: 'basket', target: e.id, at: e.position, keys: [e.id], rank: 0, d: 0, work: true };
      return { ...c, go: true, hold: false, release: null, run: () => goWork(c) };
    }
    // Only to the work of the task whose area the hero is in: never to another task, or back
    // across the village (#66: a press walked the child from the fisher to the bridge, and from the
    // smith back to the healer).
    // The next thing of the way (stepGuide) is out of reach: the press walks to it.
    if (chosen?.guide && !getEntity(state, chosen.id)) chosen = null; // the thing is gone (a cut culm)
    if (chosen?.guide && !tappedNear) {
      const e = getEntity(state, chosen.id);
      const c = list.far.find(tapped) ?? { act: holding() ? 'put' : 'pick', icon: holding() ? 'hand-put' : 'hand-pick', target: e.id, at: e.zone ? nearestPoint(e, h.position) : e.position, keys: [e.id], rank: 0, d: 0, work: true };
      return { ...c, go: true, hold: false, release: null, run: () => goWork(c) };
    }
    if (chosen?.guide) return list.filter(tapped).reduce((a, b) => ((b.target === chosen.id) - (a.target === chosen.id) || a.rank - b.rank) > 0 ? b : a);
    // Beside its pile, a thing in the hands goes to its place, also before the talk of the work (#210: at the far side
    // of the planks the press put the plank on the ground and took it again, for ever).
    const inHand = getEntity(state, holding());
    const byPile = Boolean(inHand?.item) && query(state, 'zone').some((z) => ['heap', 'pile'].includes(z.zone.rule) && z.position && canPut(z.zone, inHand) && distHb(h.position, z.position) <= BY_PILE);
    const carry = (c) => byPile && c.act === 'put';
    const far = list.far.filter((c) => carry(c) || (taskOn() && inTaskArea(taskOfCandidate(c), h.position)));
    // A drop on the ground is no work of the task (#85: with a plank in the hands at the pile, the
    // press walks to the gap).
    const drop = (c) => c.act === 'put' && c.rank >= 10;
    if (!tappedNear && !list.some((c) => (c.work || !WORKLESS.has(c.act)) && !drop(c)) && far.length) {
      const c = far.reduce((a, b) => (b.d + b.rank * 0.5 < a.d + a.rank * 0.5 ? b : a));
      return { ...c, go: true, hold: false, release: null, run: () => goWork(c) };
    }
    // In a task, a press never looks or talks in place of the work, also while no work is left for
    // a moment (the fisher shows a stake; the tide comes in): the button waits. A tap chooses them:
    // a look or a talk stays only when the child tapped that one (#60: a tap on a stake of the row
    // of the fisher never made the look at the river the act).
    if (taskOn()) list = list.filter((c) => c.work || !WORKLESS.has(c.act) || tapped(c));
    // At the place of a task, the look at a sign or a place is never the act, also after a tap
    // (#85: at the bridge the eye read the river, and the child left the planks).
    if (mentoring.activeKey()) list = list.filter((c) => c.act !== 'look');
    // At a riddle the look is never the act either (#182: the eye at the river came between the
    // crossings of the ferry).
    if (puzzles.here()) list = list.filter((c) => (c.act !== 'look' && c.act !== 'ride') || tapped(c));
    // While the riddle of the ferry goes on, the button is its next move, or nothing during a
    // crossing (#193: a press walked the hero away from the boat).
    if (puzzles.riddle()) list = list.filter((c) => String(c.target).includes('pz') || tapped(c));
    // The next act at the pots of bà lang, out of reach: the press walks there. At night the sleep stays first.
    const touched = puzzles.potThing(chosen?.id);
    const pot = touched || (puzzles.here() && !list.some((c) => c.act === 'sleep')) ? puzzles.next() : null;
    if (pot && !list.some((c) => c.target === pot.target)) {
      const c = { keys: [pot.target], rank: 0, d: 0, ...pot };
      return { ...c, go: true, hold: false, release: null, run: () => goWork(c) };
    }
    // In a practice the ride comes only after a tap on Nghé (#210: between two rounds, and while a person shows
    // the work, the button was the ride). In the free play in the yard of bà the child rides at once (#229).
    if (practice && !works.state(practice.task)?.free) list = list.filter((c) => c.act !== 'ride' || tapped(c));
    if (!list.length) return null;
    // With a thing in the hands: a place in reach that takes it always comes before the ground,
    // and the hero turns to it (#44). The ground is a target only when no place is in reach.
    const holdsThing = Boolean(holding());
    const places = list.filter((c) => !(c.act === 'put' && c.rank >= 10));
    if (holdsThing && places.length) list = places;
    // With an enemy of an encounter in reach, a look at a field or a sign is never the act (#55).
    if (list.some((c) => (c.act === 'talk' || c.act === 'raid') && String(c.target).startsWith('encounter:'))) list = list.filter((c) => c.act !== 'look');
    // The ride on Nghé comes only when nothing else is in reach, or after a tap on Nghé (#60).
    const others = list.filter((c) => c.act !== 'ride' || tapped(c));
    if (others.length) list = others;
    const f = h.position.facing ?? 0;
    const score = (c) => {
      const dx = c.at.x - h.position.x;
      const dz = c.at.z - h.position.z;
      const len = Math.hypot(dx, dz);
      // In front of the hero comes first; behind the hero comes last (a place for the thing in the
      // hands: the hero turns to it).
      const front = len < 0.5 ? 1 : (dx * Math.sin(f) + dz * Math.cos(f)) / len;
      const turn = holdsThing && c.act === 'put' ? 0 : front < -0.2 ? 6 : front < 0.4 ? 2 : 0;
      // The thing that the child tapped comes first, then a thing like it in the same pile.
      const tapped = chosen && c.keys.includes(chosen.id) ? (c.target === chosen.id ? 12 : 8) : 0;
      return Math.max(0, c.d) + c.rank * 0.5 + turn - tapped;
    };
    return list.reduce((a, b) => (score(b) < score(a) ? b : a));
  }
  // The act of the big button (#68): one choice for the picture and the press. The session keeps
  // the act of the button with an id (button()). The view draws that act and sends its id with
  // the press, and the press does that act, or nothing (the button pulses). No other path chooses
  // an act at the press (#68: the picture was the talk, and the press put the child on the calf).
  // - During the walk to a tapped thing, the act of the button is the act on that thing at the end
  //   of the walk (actAtEnd). A press waits for the end of the walk and then does that act if it is
  //   there. After a walk that ends stuck, the press does nothing.
  // - A change of the picture that the child did not make (a person or Nghé comes into reach or
  //   goes, the hero stops at the end of a walk, the hero turns) settles for SETTLE seconds (#60):
  //   a child presses about half a second after the child sees a picture. A press on a picture that
  //   is younger does nothing. A change that comes from a press or a tap of the child is the act at
  //   once (after a pick, the next press puts).
  // - A press that names an older act of the button (the picture changed after the child saw it)
  //   does that act when it is still in reach, or nothing.
  const SETTLE = 0.6;
  const CHILD_CHANGE = 0.4; // seconds after a command of the child: the change is of the child
  const STILL = 0.3; // seconds: the hero stood still this long before a change of the button
  let moveTick = -1; // the last step in which the hero moved or turned
  let movePose = null;
  function stepPose() {
    const p = hero().position;
    if (!movePose || Math.abs(p.x - movePose.x) > 0.01 || Math.abs(p.z - movePose.z) > 0.01 || Math.abs((p.facing ?? 0) - movePose.f) > 0.02) moveTick = state.tick;
    movePose = { x: p.x, z: p.z, f: p.facing ?? 0 };
  }
  const KEEP_ACTS = 2; // seconds: a press can name an act that was on the button this long ago
  const PRESS_WAIT = 0.6; // seconds after the end of a walk: the act of a waiting press can still come
  let btnSeq = 0;
  let btn = null; // the act of the button now: { id, key, a (the act), deferred, t, child, prev }
  let btnAll = []; // the acts of the button of the last KEEP_ACTS seconds
  let lastChild = -Infinity;
  // A press during a walk: { key (the act of the picture), task (the work of a press that walks to
  // the work), t (the tick when the walk ended) }.
  let pendingPress = null;
  // The step of the last act of a press: the world takes the act in its next step. A press in the
  // same step waits for that step, so that its act is on the world after the first act (#68: two
  // presses in one step put the same bunch in the basket two times, and only one bunch was there).
  let actTick = -1;
  const actKey = (a) => (a ? `${a.act}|${a.target}` : null);
  // The act of the last press that was done: { key, tick }. A second press on its picture a moment
  // after (the picture had no time to change on the screen) is a part of that press (#78: a child
  // presses again while the first press waits for the walk, and the act comes just before).
  let lastDone = null;
  const AGAIN = 1; // seconds
  // A second press in the first MARK_AGAIN seconds after a chalk mark, with no new tap, does
  // nothing (#91: the second of two fast presses made a second mark, or cut at once).
  const MARK_AGAIN = 1; // seconds
  let markTick = -Infinity;
  // The mark that a tap took off, until a tap on another ring or a step of the hero (#203: the next press made
  // the same mark again at the feet of the hero, again and again).
  let markOff = null;
  let tapTick = -Infinity;
  // The place of an open work that the last tap touched (#211: on Nghé, a touch on the pen of the ducks ended at the
  // talk of a neighbor).
  let placeTap = null;
  const PLACE_PAD = 1; // half blocks around the place
  function workPlaceAt(p) {
    const at = query(state, 'zone', 'position').find((z) => {
      if (!workOpen(z.zone.task ?? z.zone.id)) return false;
      const r = z.zone.rect;
      return r ? p.x >= r.x0 - PLACE_PAD && p.x <= r.x1 + PLACE_PAD && p.z >= r.z0 - PLACE_PAD && p.z <= r.z1 + PLACE_PAD : distHb(z.position, p) <= PLACE_PAD * 2;
    });
    return at?.id ?? null;
  }
  // The hero walks (a route; or a walk command that the world takes in its next step), or a far
  // walk waits for the land or for a person on the way.
  const walking = () => Boolean(hero().route || farWait || state.tick - walkTick <= 1);
  const ofTap = (a) => Boolean(a && chosen && (a.keys ?? [a.target]).includes(chosen.id));
  // An act matches the key of a picture when it is that act, or the same act on a thing like the
  // one of the picture (the same kind and size, in the same place). #68: on the way to a plank of
  // five, the picture went from one plank of five to the next, and a press on the first one did
  // nothing at the end of the walk.
  const alike = (x, y) => {
    const a = getEntity(state, x)?.item;
    const b = getEntity(state, y)?.item;
    return Boolean(a && b && a.kind === b.kind && a.size === b.size && a.zone === b.zone);
  };
  const matches = (a, key) => {
    if (!a || !key) return false;
    if (actKey(a) === key) return true;
    const [act, target] = key.split('|');
    return a.act === act && alike(a.target, target);
  };
  // The act on the tapped thing at the end of the walk to it: the act of the button where the walk
  // ends (the end of the route, or a point next to the thing when the walk goes in legs), with the
  // hero turned to the thing. Null when the act there is not about the tapped thing.
  function actAtEnd() {
    const h = hero();
    const thing = getEntity(state, chosen.id);
    // A row of the guess: the hero stands at its foot on the bank (#90).
    const tp = thing?.zone ? standOf(thing) : thing?.guess?.foot ?? thing?.position ?? null;
    let at = h.route?.points?.at(-1) ?? null;
    if (tp && (!at || distHb(at, tp) > REACH + 2)) {
      const n = Math.hypot(h.position.x - tp.x, h.position.z - tp.z) || 1;
      at = { x: tp.x + ((h.position.x - tp.x) / n) * 2, z: tp.z + ((h.position.z - tp.z) / n) * 2 };
    }
    if (!at) return null;
    const keep = { x: h.position.x, z: h.position.z, facing: h.position.facing };
    const route = h.route;
    Object.assign(h.position, { x: at.x, z: at.z, facing: tp ? Math.atan2(tp.x - at.x, tp.z - at.z) : keep.facing });
    delete h.route;
    try {
      const a = action();
      return ofTap(a) ? a : null;
    } finally {
      Object.assign(h.position, keep);
      if (route) h.route = route;
    }
  }
  function actAtStar() {
    const h = hero();
    if (!starEnd) return null;
    const { x, z } = h.position;
    Object.assign(h.position, starEnd);
    try {
      const a = action();
      return a && !['ride', 'look'].includes(a.act) && !a.go ? a : null;
    } finally {
      Object.assign(h.position, { x, z });
    }
  }
  // The act at the end of the walk of a press that walks to the work (go): the act of the button
  // with the hero at the work (#68: the picture was the pick of a rod, and at the heap the press
  // put a rod on the mat in one move). Null when no act of that task is there.
  function actAfterGo(go) {
    const h = hero();
    const e = getEntity(state, go.target);
    const tp = e?.zone ? standOf(e) : go.at;
    if (!tp) return null;
    const n = Math.hypot(h.position.x - tp.x, h.position.z - tp.z) || 1;
    const at = e?.zone ? tp : { x: tp.x + ((h.position.x - tp.x) / n) * 1.5, z: tp.z + ((h.position.z - tp.z) / n) * 1.5 };
    const keep = { x: h.position.x, z: h.position.z, facing: h.position.facing };
    Object.assign(h.position, { x: at.x, z: at.z, facing: Math.atan2(go.at.x - at.x, go.at.z - at.z) });
    try {
      const a = action();
      return a && !a.go && taskOfCandidate(a) === taskOfCandidate(go) ? a : null;
    } finally {
      Object.assign(h.position, keep);
    }
  }
  // The act of the button now, with its id. The id stays while the act (its kind and its target)
  // stays, also when a walk to the target ends.
  function button() {
    let a = action();
    let deferred = false;
    // During the walk to a tapped thing: the act on it at the end of the walk (also when it is in
    // reach on the way: the act comes when the hero stands).
    // On the run of a long way, the ride stays on the button (#201).
    const call = walking() && stories.afoot() ? candidates().find((c) => c.act === 'call') : null;
    if (call) a = call; // in step with the walk, and the walk goes on (#236)
    else if (chosen && walking() && a?.act !== 'gallop' && !(a?.act === 'ride' && onTheRun())) {
      if (!ofTap(a)) a = actAtEnd();
      deferred = Boolean(a);
    } else if (walking() && starWalk() && !hero().riding && a?.act === 'ride' && !onTheRun()) {
      // A walk to a place: the act there, and never the ride (#211).
      a = actAtStar();
      deferred = Boolean(a);
    }
    // A press that walks to the work: the picture is the act there (show), and the press does that
    // act at the end of the walk.
    const show = a?.go ? actAfterGo(a) ?? a : a;
    const key = actKey(show);
    // During the walk to a tapped thing, a picture of the same act on a like thing is the same
    // picture: it keeps its id.
    if (btn && (key === btn.key || (deferred && btn.deferred && matches(show, btn.key)))) {
      btn.key = key;
      btn.a = a;
      btn.show = show;
      btn.deferred = deferred;
      // A tap of the child on its thing makes the picture the choice of the child.
      if (ofTap(a)) btn.child = true;
      return btn;
    }
    const child = (state.tick - lastChild) * STEP < CHILD_CHANGE || ofTap(a);
    // A picture that goes stays nameable for KEEP_ACTS seconds after it went (end), also after a
    // long walk with it on the button.
    if (btn) btn.end = state.tick;
    btn = { id: ++btnSeq, key, a, show, deferred, t: state.tick, child, prev: btn?.key ?? null, first: !btn, still: (state.tick - moveTick) * STEP > STILL };
    btnAll = [...btnAll.filter((b) => (state.tick - (b.end ?? state.tick)) * STEP < KEEP_ACTS), btn];
    return btn;
  }
  // The act of a press that names the act id of the button (no id: the act of the button now), or
  // null (the button pulses). A press during a walk waits: { wait: true }.
  const TALK_FAR = 16; // half blocks: a talk of the button reaches a person this far who moved away
  const TALK_BACK = 40; // half blocks: for a press in passing, the child walks back so far at the end of the walk
  function talkFar(a) {
    const q = persons().find((p) => p.entity === a.target);
    const e = q ? getEntity(state, q.entity) : null;
    if (!q || !e?.position || e.hidden || distHb(hero().position, e.position) > TALK_FAR) return null;
    return { ...a, run: () => interact({ kind: q.kind, id: q.ref }, q) };
  }
  // Did a person of the work change the button (#197: the teacher counted eleven sticks and took one
  // back, and a press put a new one on the mat)? In a task of a person, the hero stood still, and
  // the child did nothing. Then the old act does not come back: it would undo the work of the person.
  const byPerson = (b) => Boolean(b.still && personTaskHere());
  const PLAY_ACTS = new Set(['sling', 'throw', 'start', 'hop', 'leap']);
  function pressed(id) {
    const now = button();
    const b = id === null || id === undefined ? now : btnAll.find((x) => x.id === id) ?? null;
    if (!b || !b.a) return null;
    if (b !== now) {
      // The picture changed after the child saw it: that act, while it is still in reach. A picture
      // of the walk to a tapped thing: the act on that thing, at the end of the walk (the walk
      // ended just before the press, or goes on).
      if (byPerson(now) && !now.child && (state.tick - now.t) * STEP < SETTLE) return null;
      if (b.deferred) return walking() && chosen ? { wait: true, key: b.key } : candidates().find((c) => matches(c, b.key)) ?? null;
      const same = candidates().find((c) => c.act === b.a.act && c.target === b.a.target) ?? null;
      // A talk with a person who walked or rode a little out of reach still talks (#163): the
      // person stops and turns to the hero.
      if (!same && b.a.act === 'talk') return talkFar(b.a);
      return same;
    }
    // The button does not change under the finger (#184: "I pressed the buffalo button but I didn't
    // ride!"): for SETTLE seconds after a change that the child did not make, a press does the act
    // that the button showed before the change, while it is in reach; else nothing.
    // On the back of Nghé the old "ride" is no act any more (#201: she came by herself, and the press got
    // the child off again).
    if (!b.child && !b.first && b.a.act !== 'gallop' && (state.tick - b.t) * STEP < SETTLE) {
      if (byPerson(b)) return null;
      const old = btnAll[btnAll.indexOf(b) - 1];
      // The first press of a count of the slingshot always counts (#194: after the trap, the first of
      // three presses did nothing, and a right count was one short). So does a throw or a hop of a folk game.
      // So does the first press of a work after the talk that gave it, or after an empty button (#214: the man of
      // the cart asked for stones, the stones came on the button, and the first press did nothing).
      const fresh = !WORKLESS.has(b.a.act) && (works.sits() || !old?.a || old.a.act === 'talk');
      return (old?.a ? candidates().find((c) => matches(c, old.key)) : null) ?? (PLAY_ACTS.has(b.a.act) || fresh ? b.a : null);
    }
    if (b.deferred) return { wait: true, key: b.key };
    return b.a;
  }
  // A press that cannot do its act now: a short sound and a small shake of the button say "not
  // now" (#184: a press with no answer looks like a broken button). why: the reason (for the robot
  // child, #183).
  function nope(id, why, extra = {}) {
    emit({ type: 'nope' });
    emit({ type: 'press', id, act: null, done: false, why, nope: true, ...extra });
  }
  // The acts that end a part of a work (a commit, #184): a press from away walks to the place and
  // stops there, so that the child sees the thing first; the next press does the act.
  const COMMITS = new Set(['quench', 'give', 'cross']);
  const FAR_COMMIT = 2.5; // half blocks: a walk longer than this is a walk from away
  // A press with no act while the person of the work shows the first step (#184: "Em giữ nút
  // lớn…" came before the knife, and a hold of 3 s did nothing): the person says to watch first.
  function waitShow(id) {
    const key = workHere();
    if (!key || !mentoring.showing(key)) return false;
    const who = data.mentors?.mentors?.[key]?.person;
    // A child who asked already during the show gets the help as the answer, and not this line before it.
    if (who && getEntity(state, who) && !getEntity(state, who).hidden && !mentoring.asked(key)) emit({ type: 'open', screen: 'callout', id: who, textKey: addressed(who, 'mentor.wait.show'), params: {} });
    nope(id, 'show');
    return true;
  }
  // The action button (or E): do the act of the picture, and the target pulses once. An act that
  // goes on while the button is down starts with the hold of the button.
  function press(id) {
    if (!chosen) noteDesk();
    // The id of the act of the press (a press with no id names the act of the button now).
    const pid = id ?? button().id;
    // A press during the first step that a person shows (#131: presses during the demonstration of
    // the boat loaded stakes before "Giờ đến lượt cháu.", and the child took the stakes of the fisher
    // for her own): the demonstration ends at once, its things go back, the person says "Giờ đến
    // lượt cháu.", and the press is the first act of the child. The deal of the model of the healer
    // goes on: its bunches stay on the leaves.
    const demoKey = mentoring.activeKey();
    const demo = getEntity(state, `script:${demoKey}`);
    if (demo?.script?.move === 'first' && button().a?.work && !demo.script.steps.some((st) => String(st.put?.zone ?? '').startsWith('zone:leaf-'))) {
      // The line only when the demonstration did not say it yet (a play of #131 heard it two times).
      const said = demo.script.steps.slice(0, demo.script.i).some((st) => /first\.you$/.test(st.say?.key ?? ''));
      endScript(state, demo, { early: true });
      const who = data.mentors?.mentors?.[demoKey]?.person;
      if (!said && who && getEntity(state, who) && !getEntity(state, who).hidden) emit({ type: 'open', screen: 'callout', id: who, textKey: addressed(who, 'mentor.first.you'), params: {} });
    }
    // The ride is at once, also during a walk (#150: "I pressed the ride button two times but I'm
    // still walking, not riding."): with Nghé in reach, the hero gets on Nghé in this step, and the
    // walk goes on, on the back of Nghé.
    const shown = id === null || id === undefined ? button() : btnAll.find((x) => x.id === id);
    const mount = shown?.a?.act === 'ride' && walking() ? getEntity(state, shown.a.target) : null;
    // When the ride shows, a press always gets on (#211): she comes up to the hero.
    if (mount && !hero().riding) {
      runAct({ ...shown.a, run: climb }, pid);
      return;
    }
    if (shown?.a?.act === 'call') {
      shown.a.run();
      emit({ type: 'press', id: pid, act: 'call', done: true });
      return;
    }
    const a = pressed(id);
    // A press that needs a walk, from a place with no way out: first the hop to the land (#211).
    if (a?.go && stepOut(() => press(null))) return;
    // Each press during the walk counts: a child who counts the presses (one bunch for each) gets
    // that many acts at the end of the walk.
    if (a?.wait) {
      const from = { x: hero().position.x, z: hero().position.z };
      pendingPress = pendingPress?.key === a.key ? { ...pendingPress, n: pendingPress.n + 1 } : { key: a.key, task: null, t: null, n: 1, id: pid, from, tapped: true };
      emit({ type: 'press', id: pid, act: null, wait: true, done: false });
      return;
    }
    if (!a) {
      const b = id === null || id === undefined ? null : btnAll.find((x) => x.id === id);
      if (b && lastDone?.key === b.key && (state.tick - lastDone.tick) * STEP < AGAIN) {
        emit({ type: 'press', id: pid, act: null, done: false, again: true });
        return;
      }
      // A dim button does nothing; a press on an act that is gone says "not now". why: the reason
      // (for the robot child, #183): settle (the picture is younger than SETTLE, and the act of
      // the picture before is not in reach), gone (the act of the picture is not in reach now), or
      // none (no act).
      const now = button();
      const why = b && b !== now ? 'gone' : now.a ? 'settle' : 'none';
      if (!waitShow(pid)) {
        if (now.a || id !== null) nope(pid, why);
        else emit({ type: 'press', id: pid, act: null, done: false, why });
      }
      mentoring.touched();
      return;
    }
    if ((state.tick - markTick) * STEP < MARK_AGAIN && tapTick < markTick) {
      nope(pid, 'mark');
      return;
    }
    if (actTick === state.tick && !a.hold && !a.go) {
      const key = actKey(a);
      pendingPress = pendingPress?.key === key ? { ...pendingPress, n: pendingPress.n + 1 } : { key, task: null, t: null, n: 1, id: pid };
      emit({ type: 'press', id: pid, act: null, wait: true, done: false });
      return;
    }
    runAct(a, pid);
  }
  // walked: the act comes at the end of a walk. An act that goes on while the button is down (a
  // slash) does not start then: the button is up (#54).
  function runAct(a, id, walked = false) {
    if (a.hold) {
      if (!walked) hold(true, id);
      return;
    }
    // A commit is never the end of a walk from away (#184: a press from the bellows walked to the
    // anvil and dipped the bar at once, and the child never saw the bar): the hero stands there,
    // and the next press does the act. A step to the thing (FAR_COMMIT or less) is no walk, and a
    // walk after a tap on the thing is the choice of the child.
    if (walked === 'far' && COMMITS.has(a.act)) {
      pendingPress = null;
      emit({ type: 'press', id, act: null, done: false, arrive: a.act });
      return;
    }
    // A press that walks to the work: the act of its picture comes at the end of the walk.
    if (a.go) {
      a.run();
      if (pendingPress) {
        pendingPress.key = btn?.a?.go && btn.a.target === a.target ? btn.key : actKey(a);
        emit({ type: 'press', id, act: null, wait: true, done: false });
        return;
      }
    }
    // The hero turns to the target of the act (a place behind the hero, #44).
    if (a.at && !['ride', 'ride-off', 'gallop'].includes(a.act)) worldCommand(state, { type: 'face', id: 'hero', x: a.at.x, z: a.at.z });
    if (!a.go) {
      if (!WORKLESS.has(a.act)) deed();
      a.run();
      actTick = state.tick;
    }
    // The act on the target of the last tap is done: the next press chooses again (#47: the next
    // press never takes back what was just put there).
    const of = WORKLESS.has(a.act) ? null : taskOfCandidate(a);
    if (of) onlyHelpOf(of);
    if (of) guideNote(of, 'presses');
    if (!a.go && ofTap(a)) chosen = null;
    lastDone = { key: actKey(a), tick: state.tick };
    emit({ type: 'pulse', id: a.target });
    emit({ type: 'press', id, act: a.act, target: a.target, done: true });
  }
  // A press that waits for the end of a walk: the act of its picture as soon as it is in reach (or
  // the work of its task, after a press that walks to the work); else, PRESS_WAIT seconds after
  // the end of the walk, nothing (the button pulses). A walk that ends stuck does not come near.
  // The walk of a press: 'far' when the hero walked more than FAR_COMMIT half blocks from the place
  // of the press, and the walk is not the walk to a tapped thing (a tap chooses the thing in view: a
  // tap on bà lang and a press give the basket, #169), else true.
  const farFrom = (p) => (p.from && distHb(p.from, hero().position) > FAR_COMMIT && !p.tapped ? 'far' : true);
  // The act of a press that waited. When it is one more walk, the other presses wait for the end of that walk too
  // (#241: three presses from far away put one stick).
  function actOfWait(a, p) {
    runAct(a, p.id, farFrom(p));
    if (a.go && pendingPress && pendingPress !== p) pendingPress.n += p.n;
  }
  function stepPending() {
    if (!pendingPress || walking()) return;
    pendingPress.t ??= state.tick;
    const a = busy || screen ? null : action();
    const p = pendingPress;
    // A press during the walk to a tapped thing does the act of its picture, and no other act (#68:
    // the picture was the pick of a bunch, and at the end of the walk the press put it in the
    // basket). A press that walked to the work does the work of its task there.
    if (a && (p.key ? matches(a, p.key) : p.task && !WORKLESS.has(a.act) && taskOfCandidate(a) === p.task)) {
      // One act in each step; the next press of the walk in a next step (after a pick, a put).
      p.n -= 1;
      p.t = state.tick;
      if (p.n <= 0) pendingPress = null;
      // The act is of the child (a press of the child): the next picture is a change of the child
      // and is the act at once (#68: after a pick at the end of a walk, the next press did nothing).
      lastChild = state.tick;
      actOfWait(a, p);
      if (p.then && !pendingPress) queue(p.then);
      return;
    }
    // The act of the picture is not here (#184: seven presses during the walk to a bed of the
    // healer, and nothing): the act of the picture among all the acts in reach, else the act of
    // the button when it is a work of the same task. A press is never lost.
    const keyTask = (key) => {
      const target = String(key ?? '').split('|')[1];
      const e = getEntity(state, target);
      return e ? taskOfCandidate({ target }) : null;
    };
    if (a && p.key) {
      const same = candidates().find((c) => matches(c, p.key));
      const task = keyTask(p.key);
      const work = !same && !p.only && task && !WORKLESS.has(a.act) && !a.go && taskOfCandidate(a) === task ? a : null;
      const next = same ?? work;
      if (next) {
        p.n -= 1;
        p.t = state.tick;
        if (p.n <= 0) pendingPress = null;
        lastChild = state.tick;
        actOfWait(next, p);
        if (p.then && !pendingPress) queue(p.then);
        return;
      }
    }
    if ((state.tick - p.t) * STEP >= PRESS_WAIT) {
      pendingPress = null;
      // The person of the talk walked or rode a little on (#9): the talk comes still, as after a
      // press on a talk that just went out of reach (#163).
      const [act, target] = String(p.key ?? '').split('|');
      const talk = act === 'talk' && !busy && !screen ? talkFar({ act, icon: 'talk', target, at: getEntity(state, target)?.position }) : null;
      if (talk) {
        lastChild = state.tick;
        runAct(talk, p.id);
        return;
      }
      // The child pressed the picture of a person in passing, and the walk went far on: the child goes back to them
      // (#236: the press on bà lang on the way to a star was lost).
      const far = act === 'talk' && !busy && !screen ? persons().find((x) => x.entity === target && x.kind === 'npc') : null;
      if (far && distHb(hero().position, { x: far.x * 2, z: far.y * 2 }) <= TALK_BACK) {
        lastChild = state.tick;
        walkToPerson(far.ref);
        return;
      }
      nope(p.id, 'walk');
      mentoring.touched();
    }
  }

  // The cue: when the child does nothing for CUE_IDLE seconds in a task, the thing to touch next
  // glows softly (the first rung of help; docs/TASKS.md). It shows how to go on, never how many:
  // the place of the thing in the hands; the glowing iron; the heap of a place that is still
  // empty. It stops when the child acts.
  let idleT = 0;
  let cue = [];
  // ids: the things that glow; a place (a zone) glows as a thin rim on the ground (spots, in half
  // blocks: { x, z, r }).
  // A place on the ground (half blocks: { x, y, z, r }) for the glow of a zone.
  function spotOf(z) {
    const r = z.rect;
    return r ? { x: (r.x0 + r.x1) / 2, y: z.y, z: (r.z0 + r.z1) / 2, r: Math.max(r.x1 - r.x0, r.z1 - r.z0) / 2 } : { x: z.x, y: z.y, z: z.z, r: 2 };
  }
  // rings: the things with a ring of their own. The things of a heap have none; one rim goes
  // around the heap, so that the rings never cover the things (#44).
  // glows: things that glow with no circle (#232: the only thing that there is to do at a mat).
  let cueGlows = [];
  function setCue(ids, glows = []) {
    if (ids.join() === cue.join() && glows.join() === cueGlows.join()) return;
    cue = ids;
    cueGlows = glows;
    const heapOf = (e) => zoneOf(e?.item?.zone);
    const zones = new Set();
    const rings = [];
    const long = [];
    // A stake of the row of the fisher bobs too (#92: the children did not see which stake).
    const bobs = [];
    for (const id of ids) {
      const e = getEntity(state, id);
      const heap = heapOf(e);
      if (heap?.zone?.rule === 'line') bobs.push(id);
      // The place of a help with no thing of its own (src/works/table.js).
      if (e?.mark) long.push({ ...e.position, r: e.mark.r });
      else if (e?.zone) zones.add(e.id);
      else if (heap?.zone?.rule === 'heap') zones.add(heap.id);
      // A plank of a pile or of a gap: a ring around all of its length (#85: the ring under a plank
      // did not show, and the shorter planks did not look different; #90: the last plank to take
      // back).
      else if ((heap?.zone?.rule === 'pile' || heap?.zone?.rule === 'span') && e.position) long.push({ ...middleOf(e), y: e.position.y, r: e.item.size / 2 + 0.6 });
      else rings.push(id);
    }
    // The rim goes around the things of a place too, also when they lie out of its rect.
    const spots = [...zones].map((id) => {
      const z = getEntity(state, id).zone;
      const spot = spotOf(z);
      const far = Math.max(0, ...z.items.map((t) => getEntity(state, t)?.position).filter(Boolean).map((p) => Math.hypot(p.x - spot.x, p.z - spot.z) + 1));
      return { ...spot, r: Math.max(spot.r, far) };
    });
    emit({ type: 'cue', ids, spots: [...spots, ...long], rings, bobs, glows });
  }
  // The things of the map with a text that lie under a point (half blocks), as a touch chooses them.
  const lookOver = (p) => triggers.list.filter((z) => z.on === 'tap' && p.x / 2 >= z.x && p.x / 2 < z.x + z.w && p.z / 2 >= z.y && p.z / 2 < z.y + z.h).map((z) => `look:${z.id}`);
  function acted() {
    idleT = 0;
    setCue([]);
  }
  // The things that a help made glow (#85): they glow until the child takes one, also during a walk.
  let glowing = [];
  // A person with a star waits (#237: "Bà walks away! I press talk and she says nothing."): while the child is near, this
  // person stands still and turns to the child (src/core/world/systems/schedule.js). Each star of a person, also one of the day.
  const STAND_NEAR = 16; // half blocks: eight cells
  function starPeopleWait() {
    if (state.tick % 8 || raidOn() || practice || restNow()) return;
    const step = goalOfNow(data, cond())?.step;
    for (const tg of step ? [{ npc: step.target }, ...(step.targets ?? [])] : []) {
      const e = !tg.unless || !profile.flags[tg.unless] ? getEntity(state, tg.npc ? `npc:${tg.npc}` : tg.entity ?? '') : null;
      if (e?.schedule && !e.hidden && e.position && distHb(e.position, hero().position) < STAND_NEAR) e.schedule.waits = state.tick;
    }
  }
  function updateCue() {
    // The glow of a riddle ends with the riddle, or when the hero goes away from it.
    if (glowing.some((id) => String(id).startsWith('pz:')) && !puzzles.here()) glowing = [];
    // The glow of the guess and of the planks of the deck ends with the row of the guess (#226: the circle stayed at the
    // finished bridge, and a child who follows the circle went back to it again and again).
    if (String(glowing[0]).startsWith('guessback:') && !getEntity(state, glowing[0])) glowing = [];
    // The help of a work at a mat (src/works) shows its place in the red circle.
    if (works.sits() && !screen && !busy) {
      setCue(works.marks(), works.glows());
      return;
    }
    if (glowing.length && !screen && !busy) {
      setCue(glowing.filter((id) => getEntity(state, id) && !getEntity(state, id).item?.held));
      return;
    }
    if (screen || busy) wayLost.touches = 0;
    if (screen || busy || raidOn() || hero().fall || (hero().motion?.speed ?? 0) > 0.5) {
      wayLost.tick = state.tick;
      acted();
      return;
    }
    idleT = wayLost.touches >= LOST_TOUCHES ? CUE_IDLE : idleT + STEP;
    if (idleT >= CUE_IDLE) setCue(cueIds());
  }
  function cueIds() {
    const key = mentoring.activeKey();
    // A practice of a whole place, with no task now: the person of the nearest station glows.
    if (!key && stations().length) {
      const hp = hero().position;
      const near = stations().map((id) => getEntity(state, `npc:${id}`)).filter((e) => e && !e.hidden)
        .reduce((a, b) => (!a || distHb(hp, b.position) < distHb(hp, a.position) ? b : a), null);
      return near ? [near.id] : [];
    }
    if (!key || key === 'bridge') return [];
    const owner = zoneTask(key);
    const zones = query(state, 'zone').filter((z) => z.zone.task === owner);
    const fits = (z, kind) => [].concat(z.zone.accepts ?? []).includes(kind);
    const held = getEntity(state, holding());
    if (held) {
      const z = zones.find((x) => x.zone.rule !== 'heap' && fits(x, held.item.kind));
      return z ? [z.id] : [];
    }
    // The iron while it glows (the smith and the iron horse).
    for (const id of ['smith', 'horse']) {
      const tz = trialZone(id);
      const iron = tz && !tz.zone.done && tz.zone.heat !== null && !tz.zone.bent && !tz.zone.demo ? getEntity(state, tz.zone.iron ?? 'iron:smith') : null;
      if (iron && `trial-${id}` === owner && (iron.glow ?? 0) >= (trialDef(id)?.glow?.hot ?? 1)) return [iron.id];
    }
    // The woodcutter: the stem, before the first chalk mark.
    const wood = owner === 'trial-woodcutter' ? trialZone('woodcutter') : null;
    if (wood && !wood.zone.done && !wood.zone.marks?.length && !wood.zone.cut) return ['stem:woodcutter'];
    // A place that is still empty: its heap.
    const needs = (z) => z.zone.rule !== 'forge' && z.zone.rule !== 'trough' && !z.zone.items.length && !z.zone.set;
    for (const z of zones) {
      if (z.zone.rule === 'heap' || z.zone.rule === 'trial' || !needs(z)) continue;
      const heap = zones.find((h) => h.zone.rule === 'heap' && !h.id.includes('-stray-') && h.zone.items.length && [].concat(h.zone.accepts).some((k) => fits(z, k)));
      if (heap) return [...heap.zone.items];
    }
    // The activities of Xóm Ruộng with no heap: the jar of feed, the bronze drum.
    const act = owner.startsWith('trial-') ? owner.slice(6) : null;
    const r = act && ['ducks', 'drum'].includes(act) ? hamlet.round(act) : null;
    if (r && !r.done && !r.pouring && !r.eat && !r.dance) return query(state, 'hamletTap').filter((e) => e.hamletTap.act === act).map((e) => e.id);
    return [];
  }

  // A tap: the hero, a plank outline, a plank, a person, a thing with a trigger zone, or a place
  // on the ground.
  const STEED_TAP = 3.5; // half blocks from the middle of the iron horse
  function steedTap(p) {
    const steed = query(state, 'position').find((e) => /^steed:/.test(e.id) && !e.hidden && Math.hypot(e.position.x - p.x, e.position.z - p.z) <= STEED_TAP);
    if (!steed) return false;
    const h = hero();
    worldCommand(state, { type: 'face', id: 'hero', x: steed.position.x, z: steed.position.z });
    const near = (e) => e && !e.hidden && e.position && Math.hypot(e.position.x - h.position.x, e.position.z - h.position.z) <= NOTE_SAY;
    const giong = personOf('giong-hero');
    const smith = getEntity(state, 'npc:smith');
    const who = near(giong) ? giong.id : near(smith) ? smith.id : 'hero';
    // The iron rings, the horse moves its head, and the hero walks to its side (#202).
    if (steed.id === 'steed:giong') {
      if (h.sits) return true;
      shown202.nod();
      const q = shown202.beside();
      if (q && distHb(h.position, q) > 1.5 && !taskOn()) goTo(q, null, null, q, { exact: true });
    }
    emit({ type: 'open', screen: 'callout', id: who, textKey: who === 'npc:smith' ? 'steed.smith' : 'steed.name', params: {} });
    emit({ type: 'pulse', id: steed.id });
    return true;
  }
  // An animal answers a tap, always: its sound, a hop, and its eyes on the hero; the dog wags its tail.
  // After two taps it shows a heart (#208: "No gâu gâu, no heart.").
  let animalTaps = null; // { id, n, tick }
  const HEART_TAPS = 2;
  const HEART_TIME = 6; // seconds between two taps on the same animal
  function animalAnswers(a) {
    const kind = animalOf(a);
    if (!kind || !a.position || a.act === 'sleep') return;
    a.hop = { t: 0 };
    a.gesture = { act: 'happy', t: 2 };
    a.position.facing = Math.atan2(hero().position.x - a.position.x, hero().position.z - a.position.z);
    const again = animalTaps?.id === a.id && (state.tick - animalTaps.tick) * STEP <= HEART_TIME;
    animalTaps = { id: a.id, n: again ? animalTaps.n + 1 : 1, tick: state.tick };
    emit({ type: 'answer', id: a.id, kind, sound: ANIMAL_SOUNDS[kind] });
    if (animalTaps.n >= HEART_TAPS) emit({ type: 'petted', id: a.id });
  }
  // In a choose round of the planting: the plot of a finger at this point (half blocks), as its stake on
  // the dike that is nearest to the point; or null.
  function plotUnder(q) {
    const r = getEntity(state, 'zone:trial-plant')?.zone.round;
    if (!r || r.anim || plotsOf(state)[0]?.plot.form !== 'choose') return null;
    const all = query(state, 'plotPart', 'position').filter((e) => e.plotPart.which === 'plot' || e.plotPart.which === 'decoy');
    // How far the point is from the plot (0: between its stakes), and its nearest stake on the dike.
    const at = (which) => {
      const list = all.filter((e) => e.plotPart.which === which);
      const off = ['x', 'z'].map((k) => Math.max(0, Math.min(...list.map((e) => e.position[k])) - q[k], q[k] - Math.max(...list.map((e) => e.position[k]))));
      const near = list.filter((e) => /:c\d+$/.test(e.id)).reduce((a, b) => (Math.abs(b.position.x - q.x) < Math.abs(a.position.x - q.x) ? b : a));
      return { d: Math.hypot(...off), part: { id: near.id, plot: near.plotPart.plot, which } };
    };
    const best = ['plot', 'decoy'].map(at).reduce((a, b) => (b.d < a.d ? b : a));
    return best.d <= PLOT_PAD ? best.part : null;
  }

  // A small event at the place of rest (#214, answer 145): the button is the sleep there, so a touch on the event (its
  // person, its cart, or the ground beside them) goes there and opens it.
  const EVENT_TOUCH = 3; // half blocks from the person or the thing of the event
  function eventAtRest(target, tapped) {
    if (!sleepNow() || holding()) return false;
    const p = target.ground ? { x: target.ground.x * 2, z: target.ground.y * 2 } : null;
    const near = query(state, 'dayEvent', 'position').filter((e) => !e.hidden && (e.id === tapped || (p && distHb(e.position, p) <= EVENT_TOUCH)))
      .sort((a, b) => (p ? distHb(a.position, p) - distHb(b.position, p) : 0))[0];
    const who = near ? persons().find((q) => q.entity === `event:${near.dayEvent.id}`) : null;
    if (!who || getEntity(state, `zone:trial-event-${near.dayEvent.id}`)) return false;
    emit({ type: 'tapfx', x: who.x, y: who.y, h: groundY(who.x, who.y) });
    meetPerson(who, PERSON_FOLLOW, false, () => tapEvent(near.dayEvent.id));
    return true;
  }
  // A small sign at the place of a touch that has no act.
  function touchSign(target) {
    const at = target.ground ?? (() => { const p = getEntity(state, target.person ?? target.thing ?? target.pet ?? target.sleeper ?? target.animal ?? '')?.position; return p ? { x: p.x / 2, y: p.z / 2 } : null; })();
    if (at) emit({ type: 'tapfx', x: at.x, y: at.y, h: groundY(at.x, at.y) });
  }
  // The iron that can go into the water now: the glowing bar, or the next bar of the fair test of grade 5 (#102).
  const hotIron = (tz) => (tz?.zone.heat !== null && tz?.zone.heat !== undefined && !tz.zone.bent && !tz.zone.demo && !tz.zone.reheat ? getEntity(state, tz.zone.iron ?? 'iron:smith') : null);
  const testIron = (tz) => (tz?.zone.test && tz.zone.test.check == null ? ['iron:smith', 'iron:smith-b'].find((x) => !tz.zone.test.tries.some((q) => q.id === x)) ?? null : null);
  // A pull that is an act (#241) does what a touch on the thing and a press do: the child walks there, and the act comes.
  // then: what comes after this act (a pot that the child takes goes to the well).
  function touchAndPress(target, key, then = null) {
    tap(target);
    // only: no other act of this work comes in its place (a pull of the chalk never cuts).
    pendingPress = { key, only: true, then, task: null, t: null, n: 1, id: btn?.id ?? null, from: { x: hero().position.x, z: hero().position.z } };
  }
  const PULL_IS_TOUCH = new Set(['culm', 'bellows', 'stem']);
  const PULL_NEAR = 2.5; // half blocks: a finger lets go this near the place of an act
  const nearRect = (r, p, pad = PULL_NEAR) => p.x >= r.x0 - pad && p.x <= r.x1 + pad && p.z >= r.z0 - pad && p.z <= r.z1 + pad;
  const inMiddle = (r) => ({ x: (r.x0 + r.x1) / 2, z: (r.z0 + r.z1) / 2 });
  function pullAct(id) {
    const e = getEntity(state, id);
    if (!e || works.sits()) return null;
    if (e.item?.kind === 'trap') {
      const raid = raidOn() && e.item.zone === 'raid-traps' ? raidEnt()?.raid : null;
      if (!raid || raid.result || !zoneOf('raid-traps')?.zone.items.includes(id)) return null;
      return { near: (p) => Boolean(roadPoint(state, p)), at: null, run(p) {
        acted();
        deed();
        worldCommand(state, { type: 'pick', id: 'hero', item: id, pull: true });
        tapRaidRoad({ x: p.x / 2, y: p.z / 2 });
        putTrapAt(roadPoint(state, p));
      } };
    }
    if (raidOn()) return null;
    if (e.item?.kind === 'iron') {
      const who = ['smith', 'horse'].find((w) => { const tz = openTask(`trial-${w}`) ? trialZone(w) : null; return tz && (hotIron(tz)?.id === id || testIron(tz) === id); });
      const trough = who ? getEntity(state, 'trough:smith') ?? getEntity(state, 'trough:horse') : null;
      const r = trough?.solid?.rect;
      return r ? { near: (p) => nearRect(r, p), at: inMiddle(r), run: () => touchAndPress({ thing: id }, `quench|${id}`) } : null;
    }
    const places = String(id).startsWith('pz:') ? puzzles.pullPlaces(id) : [];
    if (places.length) {
      const near = (p) => places.map((q) => ({ q, d: distHb(q.at, p) })).filter((x) => x.d <= PULL_NEAR + 1).sort((a, b) => a.d - b.d)[0]?.q ?? null;
      return { near: (p) => Boolean(near(p)), at: places[0].at, run(p) {
        const q = near(p);
        touchAndPress({ thing: id }, `take|${id}`, q.act ? () => touchAndPress({ thing: q.id }, `${q.act}|${q.id}`) : null);
      } };
    }
    if (e.item?.kind === 'boat' && boatReady()) {
      const from = { ...e.position };
      return { near: (p) => distHb(from, p) >= PULL_NEAR, at: null, run: () => touchAndPress({ thing: id }, `send|${id}`) };
    }
    if (id === CHALK && openTask('trial-woodcutter')) {
      const stem = getEntity(state, 'stem:woodcutter');
      const wood = trialZone('woodcutter')?.zone;
      if (!stem || stem.hidden || !wood || wood.cut || wood.demo) return null;
      const r = { x0: stem.position.x, x1: stem.position.x + stem.item.size, z0: stem.position.z, z1: stem.position.z };
      return { near: (p) => nearRect(r, p), at: inMiddle(r), run(p) {
        const along = Math.max(1, Math.min(stem.item.size - 1, Math.round(p.x - stem.position.x)));
        // A pull to a mark that is there takes it off, as a touch does.
        if (wood.marks.includes(along)) tap({ thing: stem.id, along });
        else touchAndPress({ thing: stem.id, along }, `mark|${stem.id}`);
      } };
    }
    if (id === ROPE && openTask('trial-scholar')) {
      const mat = zoneOf('mat')?.zone;
      if (!mat?.items.length || !mat.rect || trialZone('scholar')?.zone.spring || trialZone('scholar')?.zone.plan?.form === 'groups') return null;
      return { near: (p) => nearRect(mat.rect, p, 1), at: inMiddle(mat.rect), run: () => touchAndPress({ person: 'npc:teacher' }, 'tie|npc:teacher') };
    }
    return null;
  }
  const CHALK = 'tool:woodcutter:chalk';
  const ROPE = 'band:scholar';
  // A finger pulls a thing of the open world to its place (#241, src/core/handpull.js).
  const handPull = createHandPull({
    state: () => state, hero, sign: touchSign, act: pullAct,
    open: (task) => !raidOn() && !works.sits() && Boolean(task) && workOpen(task),
    put(item, z, at) {
      acted();
      deed();
      oneMove = item;
      worldCommand(state, { type: 'pick', id: 'hero', item, pull: true });
      worldCommand(state, { type: 'put', id: 'hero', zone: z.zone.id, at, pull: true });
      // The hero comes to the place where the finger works.
      const near = nearestPoint(z, hero().position);
      if (distHb(hero().position, near) > putReach(z.zone)) goTo(z.zone.rule === 'line' ? at : near, z.id, null, standOf(z));
    },
  });
  // The star of a work of a story starts this work (#237: on Nghé, a touch on the star of the seed bed did nothing). The child
  // comes near, gets off, and the work begins; another touch or the stick ends this wish.
  let starWork = null; // the star (cells)
  function beginStarWork() {
    if (!starWork || screen || busy || works.sits()) return false;
    const h = hero();
    let job = null;
    stories.act((c, reach = REACH) => { if (!job && distHb(c.at, { x: starWork.x * 2, z: starWork.y * 2 }) <= 2) job = { ...c, reach }; }, REACH);
    if (!job) { starWork = null; return false; }
    if (distHb(job.at, h.position) > job.reach) return false;
    starWork = null;
    if (h.riding) { getOff(); delete h.riding; }
    worldCommand(state, { type: 'stop', id: 'hero' });
    deed();
    job.run();
    return true;
  }
  function tap(target) {
    tapTick = state.tick;
    wayLost.touches += 1;
    starWork = null;
    if (target.thing) noteDesk();
    placeTap = target.ground ? workPlaceAt({ x: target.ground.x * 2, z: target.ground.y * 2 }) : null;
    emit({ type: 'sound', sound: 'tap' });
    if (hero().fall) return;
    // At a mat only the round stick stands the child up (#232: children tapped at the place where the arrow of the box
    // was, and walked off the mat, also in the yard of the king). Another touch makes a small sign.
    if (works.sits() && !target.work) {
      if (target.person && target.person === works.person()) works.help('hand');
      else touchSign(target);
      return;
    }
    // The presses during the hop wait for the end of the walk of the tap (#241).
    if (stepOut(() => { const p = pendingPress; tap(target); if (p && walking()) pendingPress = p; })) return;
    standUp();
    if (inDays() && giftTap(target)) return;
    // The thing of an open riddle, anywhere: the tap finds it (#103). The tap still does what a tap
    // does: a tap on another thing is only a tap on that thing.
    const tapped = target.thing ?? target.pet ?? target.sleeper ?? target.person ?? target.animal;
    // A tap on the iron horse says what it is (#180: a child took it for a table, and the hero walked
    // behind it): "Ngựa sắt của Gióng."
    if (target.ground && steedTap({ x: target.ground.x * 2, z: target.ground.y * 2 })) return;
    // A tap on the figure of the iron horse says its name first, and the hero does not walk into it
    // (#188: "I'm standing INSIDE the ghost horse.").
    const tappedSteed = tapped && /^steed:/.test(tapped) ? getEntity(state, tapped) : null;
    if (tappedSteed?.position && steedTap(tappedSteed.position)) return;
    riddles.tap(target.ground ? { x: target.ground.x * 2, z: target.ground.y * 2 } : tapped ? getEntity(state, tapped)?.position : null, target.ground?.object ?? null);
    // An animal of the land answers a tap (#150: "The doggy didn't do anything when I tapped, my
    // buffalo said moo instead."): the dog barks and wags its tail, a chicken clucks, a duck quacks;
    // it hops, and turns to the hero.
    if (target.animal === 'friend:song') return shown202.tapSong();
    // The ducks of a work and the dog of the ferry answer too, and the tap is still a tap on the work (#208).
    animalAnswers(getEntity(state, tapped ?? target.hamlet?.id ?? null));
    if (target.animal) return;
    // With a sack in the hands at the share, a tap on Gióng or on Nghé is a tap on their mat (#203).
    const matOf = holding() ? { 'npc:giong-hero': 'zone:share-giong', 'friend:nghe': 'zone:share-nghe' }[tapped] : null;
    if (matOf && chooseMat(matOf)) return;
    if (/^(mat|zone):share-/.test(String(tapped ?? target.zone ?? ''))) {
      if (!holding() && fetchForMat(shareMatOf(tapped ?? target.zone))) return;
      if (!holding()) shareCount(tapped ?? target.zone);
      else if (chooseMat(shareMatOf(tapped ?? target.zone))) return;
    }
    // A row of the guess at the bridge: the touch is the guess (#210: a child touched a row, and thirty touches
    // later the fisher named a guess: "When did I guess?"), also with a thing in the hands.
    if (target.guess) {
      const g = getEntity(state, `guess:${target.guess.zone}:${target.guess.n}`);
      if (g) worldCommand(state, { type: 'guess', id: 'hero', zone: g.guess.zone, n: g.guess.n });
      return;
    }
    if (target.raid) {
      const w = target.raid;
      if (w.what === 'gate') {
        gateTapped = true;
        order({ act: 'bar' });
      }
      else if (w.what === 'spot') order({ act: 'call', spot: w.id });
      else if (w.what === 'bamboo') pullBamboo();
      else if (w.what === 'post' && !tapPost(raidEnt()?.raid.posts.findIndex((q) => q.d === w.id) + 1)) order({ act: 'predict', post: w.id });
      return;
    }
    // A post of the road with a trap in the hands: the trap goes on the road at that post (#135: a
    // child tapped the third post with the trap, and nothing happened).
    if (raidOn() && /^post:\d+$/.test(String(target.thing ?? '')) && tapPost(Number(target.thing.slice(5)))) return;
    const atPost = raidOn() ? postOfTap(target.person ?? target.pet ?? target.animal ?? target.thing ?? target.enemy ?? null) : 0;
    if (atPost && tapPost(atPost)) return;
    if (eventAtRest(target, tapped)) return;
    if (target.thing) {
      const work = getEntity(state, target.thing)?.item?.task;
      if (work && trialZone(work.replace(/^trial-/, '')) && !trialZone(work.replace(/^trial-/, '')).zone.done) onlyHelpOf(work);
      // The guess of the fair test (#138): a tap on the trough or its water is a tap on the bar in
      // the water, and a tap on the rack is a tap on the bar in the air.
      const test = trialZone('smith')?.zone.test;
      if (test?.guessWait) {
        const water = /^(trough|zone:trough|water)/.test(target.thing);
        const rack = /^rack/.test(target.thing);
        const q = water ? test.tries.find((x) => x.how === 'water') : rack ? test.tries.find((x) => x.how !== 'water') : null;
        if (q && q.id !== target.thing) return tap({ ...target, thing: q.id });
      }
      // A stake that stands on the boat, while the boat can go: the tap is a tap on the boat (#119:
      // the stakes stand upright over the boat, and a finger on the boat took a stake back; the
      // stakes over the float go back to the pile after the boat goes).
      const onBoat = getEntity(state, target.thing)?.item?.zone === 'boat' && boatReady() && getEntity(state, 'boat:fisher');
      if (onBoat) return tap({ ...target, thing: 'boat:fisher' });
      if (target.thing === 'boat:fisher' && !boatReady() && openTask('trial-fisher')) return boatWaits();
      // A tap on a bed of bà lang (the place, not a bunch on it) is a tap on a bunch of that bed: it
      // chooses the herb of that bed, and the button shows that herb (#189: the button showed tía tô
      // at the bed of rau má).
      const bed = getEntity(state, target.thing);
      if (bed?.zone?.rule === 'heap' && /^zone:bed-/.test(bed.id)) {
        const first = bed.zone.items.map((id) => getEntity(state, id)).find((e) => e && !e.item.held);
        if (first) return tap({ ...target, thing: first.id });
      }
      const thing = getEntity(state, target.thing);
      // A tap on the basket of bà lang says the count of each kind in it (#160: "How many are in
      // the box now? I can't count them, it's too small."), and the hero walks to it.
      // With extra bunches to take out, a tap on a bunch in the basket is a tap on the basket: the
      // press takes an extra bunch out (the take), never the tapped bunch into the hands.
      const inBasket = getEntity(state, target.thing)?.item?.zone === 'basket' && extraLeft();
      if ((target.thing === 'basket:healer' || target.thing === 'zone:basket' || inBasket) && trialZone('healer') && !trialZone('healer').zone.done) {
        basketSay();
        const b = getEntity(state, 'basket:healer');
        const z = zoneOf('basket');
        if (b && z && !holding()) goTo(b.position, b.id, null, standOf(z));
        return;
      }
      // With empty hands, a tap on a thing that lies on the place of a task is a check (#64).
      if (!holding()) mentoring.checkThing(target.thing);
      // A thing on a desk or in the box: the teacher says what is there (#107).
      if (thing?.item?.zone) deskSay(zoneOf(thing.item.zone));
      // A bunch of the model basket: the healer counts the model by kinds (#108).
      if (thing?.item?.model && !holding()) modelSay();
      // A bunch of another kind in the hands, and a tap on a bed (#108: the next press put the bunch
      // in the hands into the basket, and the child heard the name of another herb): the hero puts
      // the bunch back on its own bed on the way, and the healer says it.
      const held = holding() ? getEntity(state, hero().hands.holds) : null;
      const home = held?.item?.home ? zoneOf(held.item.home) : null;
      if (thing?.item && held && home?.zone.rule === 'heap' && /^herb-/.test(held.item.kind) && held.item.kind !== thing.item.kind && zoneOf(thing.item.zone)?.zone.rule === 'heap') {
        walkToThing({ x: home.zone.x / 2, y: home.zone.z / 2 }, () => {
          worldCommand(state, { type: 'put', id: 'hero', zone: home.zone.id });
          sayHerb('home', held.item.kind);
          tapThing(thing, target.along ?? null);
        });
        return;
      }
      // A tap on a bed of the healer: she says the name of its herb (#61).
      if (thing?.item?.kind?.startsWith('herb-') && zoneOf(thing.item.zone)?.zone.rule === 'heap') nameBed(thing);
      // The next thing of the heap, while the hero carries one like it to its place (#209): the walk goes on, or
      // the button shows the put.
      if (thing?.item && held?.item && carryOn(held) && thing.item.kind === held.item.kind && thing.item.zone === held.item.home) {
        if (walking() && (pendingPress || getEntity(state, chosen?.id)?.zone)) return;
        chosen = null;
        emit({ type: 'actGlow' });
        return;
      }
      if (thing?.item) {
        // A press that waits for the end of a walk stays when the child touches a thing of the same work (#241: the press
        // during the example of the teacher was lost at the next touch on a stick).
        const p = pendingPress;
        const work = walking() && p?.key ? getEntity(state, String(p.key).split('|')[1])?.zone?.task : null;
        tapThing(thing, target.along ?? null);
        if (work && work === thing.item.task && walking()) pendingPress = p;
      }
      return;
    }
    // The mat of a work (src/works): a touch chooses its things.
    if (target.work && !holding()) {
      // The play diary hears that the touch chose a thing (the string goes to it): it is no dead touch.
      deed();
      if (works.touch(target.work, { at: target.at ?? null, drop: target.drop ?? null })) emit({ type: 'chose', id: target.work });
      return;
    }
    // While the story shows something, a person whom the child touches hops, and does not speak (#242: the touch had no answer).
    if (target.person && stories.waits()) {
      const e = getEntity(state, target.person);
      if (e?.position) e.cheer = { t: 0, hops: 1, wave: true, hop: 0.2 };
      emit({ type: 'sound', sound: 'tap' });
      return;
    }
    // A sleeping animal flicks an ear, and sleeps on. Nothing more.
    if (target.sleeper) {
      const e = getEntity(state, target.sleeper);
      if (e?.position) emit({ type: 'tapfx', x: e.position.x / 2, y: e.position.z / 2, h: groundY(e.position.x / 2, e.position.z / 2) });
      worldCommand(state, { type: 'poke', id: target.sleeper });
      return;
    }
    // A stake of a plot, the jar of feed, a bronze drum, or the weir: the hero walks there.
    // A finger in a plot, or on a stake of it, chooses the whole plot (#209).
    const plot = target.plotStake ?? (target.ground && !target.ground.goal ? plotUnder({ x: target.ground.x * 2, z: target.ground.y * 2 }) : null);
    const part = plot ?? target.hamlet;
    if (part) {
      const e = getEntity(state, part.id);
      // A finger on a bronze drum in reach beats it (#209: with two drums, the button beat the drum of the
      // last tap, and each jump of the other drum was wrong).
      const drums = part.act === 'drum' ? hamlet.round('drum') : null;
      if (e && drums && !drums.done && distHb(e.position, hero().position) <= REACH + 1 && !hero().riding) {
        chosen = { id: e.id, along: null };
        work('drum', 'tap', { which: part.which ?? 0 });
      } else if (e) goTo(e.position, e.id);
      return;
    }
    // A child of a folk game, out of the game: a trick question sometimes (#103), and the hero walks
    // to the child.
    const kid = target.person ? getEntity(state, target.person) : null;
    if (kid?.folkChild && !folk.active()) {
      emit({ type: 'tapfx', x: kid.position.x / 2, y: kid.position.z / 2, h: groundY(kid.position.x / 2, kid.position.z / 2) });
      // On Nghé, the hero gets off, and the child answers, as for a tap on a person (#114: a tap
      // on a child from Nghé did nothing).
      // From far away, the hero rides there first (#201).
      if (hero().riding && distHb(kid.position, hero().position) <= FOLK_OFF) worldCommand(state, { type: 'ride', id: 'hero' });
      if (riddles.trick()?.child === kid.id) riddles.child(null, kid.id);
      else {
        riddles.child(kid.id.replace(/^npc:/, ''), kid.id);
        folk.answer(kid.id);
      }
      goTo(kid.position, null);
      return;
    }
    if (target.person) {
      const person = persons().find((p) => p.entity === target.person);
      if (!person || (person.kind === 'encounter' && raidOn())) return;
      // In a raid a face does not lead away from the wall (#86).
      const wall = raidEnt()?.raid.wall;
      if (wall && Math.hypot(person.x * 2 - wall.x, person.y * 2 - wall.z) > RAID_NEAR) return;
      emit({ type: 'tapfx', x: person.x, y: person.y, h: groundY(person.x, person.y) });
      // A child of the village sometimes asks a trick question (#103).
      if (person.ref) riddles.child(person.ref, person.entity);
      // In the row of the helpers a tap on a person is the question to that person (#198); before the
      // first one, the hero goes there and the teacher says what the row is.
      if (person.kind === 'npc' && callingOpen() && callingOf(person.ref)) {
        if (!call?.asked) return atPerson(person.ref, () => callingMeet(person.ref));
        callingSay(person.ref);
      }
      // A press while the hero walks to the person (or to the enemies of an encounter) comes at the
      // end of the walk, as at a place of a task (#50: a child presses at once).
      meetPerson(person);
      return;
    }
    const hit = target.ground;
    if (!hit) return;
    starWalkAt = -Infinity;
    // A tap next to the stem of the woodcutter is a tap on its nearest ring (#75: the stem is thin,
    // and taps beside it did not move the hero along it): the hero walks beside that ring, and the
    // chalk shows there.
    const stem = getEntity(state, 'stem:woodcutter');
    if (stem && !stem.hidden && openTask(stem.item.task)) {
      const hx = hit.x * 2;
      const hz = hit.y * 2;
      const n = stem.item.size;
      if (Math.abs(hz - stem.position.z) <= 2.6 && hx > stem.position.x && hx < stem.position.x + n) {
        tapThing(stem, Math.max(1, Math.min(n - 1, Math.round(hx - stem.position.x))));
        return;
      }
    }
    // A tap on the oven of the forge during the iron horse is a tap on the hearth (#126: the children
    // took the big oven for the place, and the hero walked behind its posts).
    const hearthZ = zoneOf('hearth');
    if (hit.object === 'forge' && hearthZ && openTask(hearthZ.zone.task)) {
      emit({ type: 'tapfx', x: hit.x, y: hit.y, h: hit.h });
      goTo(hearthZ.position, hearthZ.id, null, standOf(hearthZ));
      return;
    }
    // A tap on the ring of the tie beside the teacher, with rods on the mat, is a tap on the teacher:
    // the hero walks next to him, and the big button ties (#138).
    const teacher = getEntity(state, 'npc:teacher');
    const mat = zoneOf('mat');
    if (teacher && mat?.zone.items.length && openTask('trial-scholar')) {
      const ring = tieRingAt(teacher.position, zoneOf('rods')?.zone ?? null, mat.zone);
      if (Math.hypot(hit.x * 2 - ring.x, hit.y * 2 - ring.z) <= 1.6) return tap({ person: teacher.id });
    }
    if (tapTaskPlace(hit) || (raidOn() && tapRaidRoad(hit))) {
      emit({ type: 'tapfx', x: hit.x, y: hit.y, h: hit.h });
      return;
    }
    const from = heroFrom();
    // A house at night, with its family in: a knock. The lantern flickers and a soft sound comes
    // from inside; the house does not open (the village sleeps).
    if (hit.object && getEntity(state, `lantern:${hit.object}`)?.look === 'lantern-lit') {
      emit({ type: 'tapfx', x: hit.x, y: hit.y, h: hit.h });
      worldCommand(state, { type: 'knock', home: hit.object });
      return;
    }
    // The ground (or the foot of a thing). A tap always walks (#44): a tap never opens a talk or a
    // text; the big button does that near the thing.
    const tile = { x: Math.floor(hit.x), y: Math.floor(hit.y) };
    // A star can stand on land that is not made yet (far away): its walk goes there all the same.
    if (!hit.goal && !tileMap.inside(tile.x, tile.y)) return;
    emit({ type: 'tapfx', x: hit.x, y: hit.y, h: hit.thing ? groundY(hit.x, hit.y) : hit.h });
    if (stories.goes({ x: hit.x * 2, z: hit.y * 2 })) return; // the child steers a boat
    // The broken bridge: put the plank there, or walk out on the planks.
    const span = spanAt(tile.x, tile.y);
    if (span) {
      tapSpan(span);
      return;
    }
    log('action', { kind: 'walk' });
    // A tap on the boat of the riddle chooses the boat (#193): the hero steps to the landing, and the
    // press crosses, also with nothing. (The boat lies on the water, so the tap was a tap on the river.)
    const quay = hit.goal ? null : puzzles.boatAt(hit.x, hit.y);
    if (quay) {
      chosen = { id: 'ferry:pz', along: null };
      if (distHb(hero().position, quay) > REACH) walkPath(findWay(from, { x: Math.floor(quay.x / 2), y: Math.floor(quay.z / 2) })?.slice(0, -1), { x: quay.x / 2, y: quay.z / 2 }, null);
      return;
    }
    // A tap on a thing of the map with a text (a field, the river, a sign) chooses it: in a task,
    // its look is a target only after this tap (#60).
    const look = triggers.list.find((z) => z.on === 'tap' && tile.x >= z.x && tile.x < z.x + z.w && tile.y >= z.y && tile.y < z.y + z.h);
    chosen = look ? { id: `look:${look.id}`, along: null } : null;
    // A tap on a star (or on its arrow at the edge of the screen): a walk all the way to the goal
    // along the roads, or to the ferry on the way (#53). A new tap, a talk, or a ferry stops it.
    if (hit.goal) {
      // In a raid a star does not lead away from the wall (#86).
      if (raidOn()) return;
      starWalkAt = state.tick;
      // The star at the next turn of a path of a story: one touch goes along the whole path (#237).
      const turn = stories.ahead();
      if (turn && Math.hypot(turn.x - hit.x, turn.y - hit.y) < STAR_PERSON) return walkAlong(turn.rest);
      starWork = { x: hit.x, y: hit.y };
      if (beginStarWork()) return;
      // A tap on a face during a folk game ends the game, and the hero walks to that person (#81:
      // in the middle of the hopscotch, a tap on the face of the smith did nothing).
      // The star of rest (#199: 15 taps on it did nothing, because the hero stood there already): a tap
      // when the hero stands at it starts the sleep. From afar, the hero walks there.
      const bed = !practice && (!workHere() || sleepNow()) && restNow() ? restSpot() : null;
      const atBed = bed && Math.hypot(bed.x - hit.x, bed.y - hit.y) < 1;
      if (atBed && atRest()) {
        const held = getEntity(state, holding());
        if (held && !held.item.travels) {
          putDownToSleep(held);
          return;
        }
        if (hero().riding) {
          getOff();
          delete hero().riding;
        }
        sleep();
        return;
      }
      const game = folk.active();
      if (game) {
        folk.stop();
        emit({ type: 'open', screen: 'callout', id: game === 'loco' ? 'npc:loco-child' : 'npc:rope-child', textKey: `${game === 'loco' ? 'loco' : 'rope'}.leave`, params: {} });
      }
      // The star of a person: the walk follows the person and ends next to the person (#72: the
      // walk to the star of the teacher ended at the pile of planks, where he stood before).
      // A person of the way is a person of a star too (#142: the walk to the star ends next to her).
      // The nearest person, the person of the goal first (#9: bà lang stood beside the mother of
      // Gióng, and each tap on the star of the mother took the hero to bà lang).
      const step = goalOfNow(data, cond())?.step;
      const wanted = new Set([step?.target, ...(step?.targets ?? []).flatMap((tg) => [tg.npc, tg.entity])].filter(Boolean));
      const starFar = (q) => Math.hypot(q.x - hit.x, q.y - hit.y);
      const raidHere = atBed ? null : starOfRaid(hit);
      // The star of a raid: the big button is the raid, not the talk with a person beside it (#203).
      if (raidHere) chosen = { id: raidHere, along: null };
      const who = atBed || raidHere ? null : persons().filter((q) => (q.kind === 'npc' || q.kind === 'way' || wanted.has(q.entity)) && starFar(q) < STAR_PERSON)
        .sort((a, b) => Number(wanted.has(b.ref) || wanted.has(b.entity)) - Number(wanted.has(a.ref) || wanted.has(a.entity)) || starFar(a) - starFar(b))[0] ?? null;
      // A star at the hero (#172: a tap on the star of the ore beside the hero did nothing): the big
      // button glows, because the next step is a press.
      if (!who && Math.hypot(hero().position.x - hit.x * 2, hero().position.z - hit.y * 2) <= STAR_HERE) {
        emit({ type: 'actGlow' });
        return;
      }
      // One more tap on the same star while the walk waits for the land: the wait goes on (#201: a child who
      // tapped each half second stood still, because each tap started the wait again).
      if (farWait && farGoal && Math.hypot(farGoal.x - hit.x, farGoal.y - hit.y) < STAR_PERSON) return;
      // During the walk the big button shows what comes at its end (#211: it showed the ride, and three presses
      // got nobody on Nghé).
      starEnd = { x: hit.x * 2, z: hit.y * 2 };
      if (who) chosen = { id: who.entity, along: null };
      if (walkFar(who ? { ...hit, person: who } : hit)) {
        // The star of a way stands first on the next person of the way: the way is as long as its end is far.
        const end = storyGoal().goal;
        startLongWay(end && farTo(end) > farTo(hit) ? end : { x: hit.x, y: hit.y });
        return;
      }
    }
    // A tap past an edge of the world (the deep sea, the mist): the walk stops at the edge.
    if (edgeAt(tile.x, tile.y)) {
      const stop = edgeStop(from, hit);
      if (stop) walkPath(findPath(tileMap, from, stop)?.slice(0, -1), { x: stop.x + 0.5, y: stop.y + 0.5 }, null);
      return;
    }
    const paths = pathMap();
    if (paths.walkable(tile.x, tile.y)) walkPath(findWay(from, tile)?.slice(0, -1), { x: hit.x, y: hit.y }, null);
    else if (hit.under) {
      // A tap on a roof, a wall, or a tree: the hero walks around it to the free cell nearest to
      // the ground under the finger, the side that the child sees past it (#53).
      const path = pathNearest(paths, from, hit.under);
      if (path) walkPath(path, null, null);
      else walkPath(pathToward(paths, from, tile), null, null);
    } else walkPath(pathToward(paths, from, tile), null, null);
  }

  // The count of the work for the goal bar, as things (#48): the bundles of the teacher (the ones
  // tied, of all that the rods make). Null for the other work.
  function workCount() {
    // The bars of the smith (#120; at grade 1 too, #127): the pips of the bars that are done, apart from the
    // iron of the gift on the counter ("The iron counter showed 2 … That was confusing.").
    if (mentoring.activeKey() === 'trial-smith') {
      const tz = trialZone('smith');
      const task = tz ? taskOf(trialDef('smith'), tz.zone.level ?? 0, tz.zone.vary) : null;
      if (!tz || tz.zone.done || (task?.pieces ?? 1) < 2) return null;
      return { pip: 'bar', have: tz.zone.hard ?? 0, need: task.pieces };
    }
    if (mentoring.activeKey() !== 'trial-scholar') return null;
    const mat = zoneOf('mat');
    if (!mat) return null;
    const rods = query(state, 'item').filter((e) => e.item.kind === 'rod' && e.item.task === 'trial-scholar').length;
    const have = mat.zone.tied ?? 0;
    return { pip: 'bundle', have, need: have + Math.floor(rods / (mat.zone.bundle ?? 10)) };
  }

  // A far walk to a goal (map cells), in legs: each leg is a short search that goes to the cell
  // nearest to the goal that it finds, and the next leg starts at its end. When a leg comes no
  // nearer (a river), the walk goes to the landing of the ferry that leads nearer to the goal; the
  // ferry starts there. A new tap, a talk, or the ferry ends the walk (they end the arrival of the
  // leg). True when the hero walks or stands at the goal.
  const LEG = 2500; // the most cells of the search of one leg
  const STAR_PERSON = 2.5; // cells: a star this near a person is the star of the person
  // The enemy (an entity id) when a star (cells) is the star of the raid of the goal, or null. It is never the star of a person beside it (#203:
  // Gióng came with the hero and stood at the star of the soldiers, and each tap on it was a talk with him).
  function starOfRaid(p) {
    if (holding()) return null; // the star is on the person who takes the gift
    const near = (x, y) => Math.hypot(x - p.x, y - p.y) < STAR_PERSON;
    for (const tg of goalOfNow(data, cond())?.step?.targets ?? []) {
      const e = tg.encounter && !profile.flags[tg.unless] ? map.encounters.find((q) => q.id === tg.encounter) : null;
      const wall = data.raids?.raids?.[e?.raid]?.wall;
      const at = wall ?? [e?.x, e?.y];
      if (e && getEntity(state, `encounter:${e.id}`) && near(...at)) return `encounter:${e.id}`;
    }
    return null;
  }
  const STAR_HERE = 6; // half blocks: a star this near the hero is the star of the place of the hero (#172)
  const STAR_MEET = 10; // cells: this near the person of a star, the walk to the person takes over
  const RAID_NEAR = 24; // half blocks: in a raid, a tap on a person farther from the wall does nothing
  // The tick of the last tap on a star: the children of a folk game do not ask during the walk to it.
  // The walk ends when the hero stops, or at another tap.
  let starWalkAt = -Infinity;
  let starEnd = null; // the point of the tapped star (half blocks)
  function starWalk() {
    if (starWalkAt > -Infinity && !walking() && (state.tick - starWalkAt) * STEP > 1.5) starWalkAt = -Infinity;
    return starWalkAt > -Infinity;
  }
  // A long way of the story (#196: "I walked and walked and walked, and my buffalo did not come."):
  // more than LONG_WAY cells (40 s on foot). Nghé comes to the hero, the hero calls her, and the big
  // button is the ride. A child who does not press is on her back after RIDE_SELF seconds all the
  // same. On the way she gallops, and the lines come at least each WAY_LINE seconds.
  const LONG_WAY = 180; // cells
  const RIDE_SELF = 5; // seconds
  const RIDE_FROM = 12; // half blocks: farther than this, Nghé comes up from behind the hero
  const WAY_LINE = 16; // seconds
  const WAY_AFTER = 5; // seconds: the last line is over
  // Cells from the goal: the hero gets off Nghé there when a person waits, and the button is the talk.
  // At a stop of the way (a crossroads) no one waits, and the hero stays on her back for the next part.
  const WAY_END = 12;
  const LAST_LEG = 5; // cells
  const WAY_STOP = 6; // seconds: a longer stop ends the way
  const WAY_NEAR = 220; // cells from the goal: the line names the place in front
  const PUSH_START = 3; // seconds: a push of the stick this long toward a far goal starts the help too (#201)
  const OFF_ASK = 6; // seconds: after a tap on Nghé, the button is "get off" for so long
  const RUSH_FOR = 2; // seconds: she runs faster after a press
  const RIDE_BACK = 0.8; // seconds after a talk
  const FOLK_OFF = 16; // half blocks: the last steps to a child of a folk game are on foot
  let rideBack = null; // the child was on Nghé before a talk: { t, talked }
  let offAsked = null; // the tick until which the button is "get off"
  let pushT = 0; // seconds of the push toward the goal
  let farMark = { tick: -Infinity, star: null, goal: null };
  // The star of the story, and the end of the way behind it (the star of a way stands first on the next
  // person of the way). Map cells; null at the time of rest.
  function storyGoal() {
    if ((state.tick - farMark.tick) * STEP < 1) return farMark;
    const of = (d) => {
      const list = storyStars({ data: d, profile, state, session: api, mapData: map, groundY: () => 0, top: (id) => (getEntity(state, id) ? 3 : null) });
      const m = list.find((q) => q.main) ?? list[0] ?? null;
      return m && !m.rest ? { x: m.x, y: m.y } : null;
    };
    farMark = { tick: state.tick, star: of(data), goal: of({ ...data, clues: null }) };
    return farMark;
  }
  const longStory = () => Boolean(longWay) || (!practice && !raidOn() && !taskOn() && farTo(storyGoal().goal ?? heroCell()) > LONG_WAY);
  // She runs now, away from the end of the way.
  const onTheRun = () => Boolean(longWay && (walking() || pushing()) && farTo(longWay.goal) > WAY_END);
  // The push of the stick or of the keys (a tap walks with a route).
  const pushing = () => {
    const h = hero();
    return Boolean(h?.intent && !h.route && (h.intent.strength ?? 1) > 0.3 && (h.intent.dx || h.intent.dz));
  };
  // Does the push go toward a goal (within 60 degrees)?
  function toward(g) {
    const i = hero().intent;
    const c = heroCell();
    const n = Math.hypot(i.dx, i.dz) * Math.hypot(g.x - c.x, g.y - c.y);
    return n > 0 && (i.dx * (g.x - c.x) + i.dz * (g.y - c.y)) / n > 0.5;
  }
  function rush() {
    const h = hero();
    h.rush = RUSH_FOR;
    worldCommand(state, { type: 'pet', id: h.riding });
  }
  // The stick gets the help of the long way too, after a push of PUSH_START seconds toward the goal.
  function stepPush() {
    const h = hero();
    if (!h) return;
    const go = !screen && !busy && pushing();
    if (!go) {
      delete h.gallop;
      pushT = 0;
      return;
    }
    const { star, goal } = storyGoal();
    const far = [star, goal].find((g) => g && farTo(g) >= LONG_WAY);
    if (star && (detour || toward(star))) pushT += STEP;
    else pushT = Math.max(0, pushT - 2 * STEP);
    if (pushT >= PUSH_START && far && !longWay && !practice && !taskOn()) startLongWay(far);
    // The pace of the gallop, until a little before the star; a push to the side turns her, no more.
    if (longWay && h.riding && star && !detour && farTo(star) > WAY_END * 2) h.gallop = true;
    else delete h.gallop;
  }
  // The stick on a long way, against a house, a rampart, or a pond (#201: no stop of more than a second):
  // Nghé knows the way around it, as long as the child pushes on toward the star.
  const DETOUR = { after: 0.4, reach: 26, nodes: 6000, still: 0.05 }; // seconds, cells, cells of the search, cells in a step
  let detour = null; // { points } (map cells)
  let shut = { t: 0, x: 0, y: 0 };
  function stepDetour() {
    const { star } = storyGoal();
    if (!longWay || !pushing() || !star || (!detour && !toward(star))) {
      detour = null;
      shut.t = 0;
      return;
    }
    const c = { x: hero().position.x / 2, y: hero().position.z / 2 };
    shut.t = Math.hypot(c.x - shut.x, c.y - shut.y) < DETOUR.still ? shut.t + STEP : 0;
    shut.x = c.x;
    shut.y = c.y;
    if (shut.t > DETOUR.after) {
      shut.t = 0;
      const n = Math.hypot(star.x - c.x, star.y - c.y) || 1;
      const k = Math.min(1, DETOUR.reach / n);
      const way = findWay(heroFrom(), { x: Math.floor(c.x + (star.x - c.x) * k), y: Math.floor(c.y + (star.y - c.y) * k) }, { maxNodes: DETOUR.nodes, nearest: true });
      detour = way?.length ? { points: way.map((q) => ({ x: q.x + 0.5, y: q.y + 0.5 })) } : null;
    }
    while (detour?.points.length && Math.hypot(detour.points[0].x - c.x, detour.points[0].y - c.y) < 0.6) detour.points.shift();
    if (!detour?.points.length) detour = null;
  }
  // The push of the child, turned to the way around.
  function steered(cmd) {
    const { star } = storyGoal();
    const c = hero().position;
    if (!detour || !star || !cmd.strength) return cmd;
    const n = Math.hypot(cmd.dx, cmd.dz) * Math.hypot(star.x * 2 - c.x, star.y * 2 - c.z);
    if (!(n > 0) || (cmd.dx * (star.x * 2 - c.x) + cmd.dz * (star.y * 2 - c.z)) / n < 0.5) {
      detour = null;
      return cmd;
    }
    const q = detour.points[0];
    const d = Math.hypot(q.x * 2 - c.x, q.y * 2 - c.z) || 1;
    return { ...cmd, dx: (q.x * 2 - c.x) / d, dz: (q.y * 2 - c.z) / d, run: false };
  }
  // The ride, said by Nghé on the first long way on foot (#241: it was a line of bà before anybody walked).
  const RIDE_IDEA = 4; // seconds of one walk
  let footT = 0;
  function stepRideIdea() {
    if (profile.flags['ride.idea'] || practice || !profile.flags['intro.seen']) return;
    if (hero()?.riding) { profile.flags['ride.idea'] = true; return; }
    const nghe = getEntity(state, 'friend:nghe');
    if (!walking() || screen || busy || raidOn() || taskOn() || stories.afoot() || !nghe?.follow || nghe.hidden || distHb(nghe.position, hero().position) > RIDE_FROM) {
      footT = 0;
      return;
    }
    footT += STEP;
    if (footT < RIDE_IDEA) return;
    profile.flags['ride.idea'] = true;
    emit({ type: 'open', screen: 'callout', id: nghe.id, textKey: 'mentor.nghe.ride', params: {} });
  }
  const ngheNear = () => {
    const nghe = getEntity(state, 'friend:nghe');
    return Boolean(nghe?.follow && !nghe.hidden && !stories.afoot() && farTo(longWay.goal) > LONG_WAY / 3 && distHb(nghe.position, hero().position) <= RIDE_FROM * 2);
  };
  // Behind a child who runs, she comes up to the child, and the child never jumps back.
  function climb() {
    const h = hero();
    const nghe = getEntity(state, 'friend:nghe');
    if (distHb(nghe.position, h.position) > REACH + 4) Object.assign(nghe.position, { x: h.position.x, z: h.position.z });
    worldCommand(state, { type: 'ride', id: 'hero', mount: nghe.id });
  }
  // A child who was on Nghé before a talk is on Nghé after it, when no work starts there (#201: "I fell
  // off Spike! I did not want to get off.").
  function stepRideBack() {
    if (!rideBack) return;
    const h = hero();
    if (screen || busy || legend) {
      rideBack.talked = true;
      rideBack.t = 0;
      return;
    }
    rideBack.t += STEP;
    if (h.riding || holding() || raidOn() || taskOn() || (!rideBack.talked && rideBack.t > 3)) {
      rideBack = null;
      return;
    }
    if (!rideBack.talked || rideBack.t < RIDE_BACK) return;
    rideBack = null;
    const nghe = getEntity(state, 'friend:nghe');
    if (nghe?.follow && !nghe.hidden && !stories.afoot() && !h.fall && !h.jump && distHb(nghe.position, h.position) <= RIDE_FROM) worldCommand(state, { type: 'ride', id: 'hero', mount: nghe.id });
  }
  const WAY_PLACES = { 'trau-son': 'way.ride.trauson', 'soc-son': 'way.ride.socson', 'phu-dong': 'way.ride.phudong' };
  let longWay = null; // { goal, t (seconds with Nghé near and no press), line (seconds after the last line), near }
  const farTo = (g) => {
    const c = heroCell();
    return Math.hypot(g.x - c.x, g.y - c.y);
  };
  function startLongWay(goal) {
    const h = hero();
    const nghe = getEntity(state, 'friend:nghe');
    // A new tap on the same star goes on with the way (the person of the star walks a little).
    if (longWay && Math.hypot(longWay.goal.x - goal.x, longWay.goal.y - goal.y) < 20) return;
    longWay = null;
    if (!nghe?.follow || holding() || raidOn() || practice || stories.afoot() || farTo(goal) < LONG_WAY) return;
    longWay = { goal, t: 0, line: 0, near: false };
    if (h.riding) return;
    if (nghe.hidden || distHb(nghe.position, h.position) > RIDE_FROM) {
      const f = h.position.facing ?? 0;
      const at = { x: h.position.x - Math.sin(f) * 8, z: h.position.z - Math.cos(f) * 8 };
      const c = { x: Math.floor(at.x / 2), y: Math.floor(at.z / 2) };
      const spot = pathMap().walkable(c.x, c.y) ? at : { x: h.position.x, z: h.position.z };
      delete nghe.hidden;
      Object.assign(nghe.position, { x: spot.x, z: spot.z, y: env.groundY(spot.x / 2, spot.z / 2) });
      nghe.follow.trail = [];
    }
    emit({ type: 'sound', sound: 'moo' });
    emit({ type: 'open', screen: 'callout', id: 'hero', textKey: 'way.ride.come', params: {} });
  }
  // The place of a cell of the plane (the id of its map), for the line of the place in front.
  function placeOfCell(c) {
    for (const p of map.source?.places ?? []) {
      const [x0, y0] = data.world.at(p.id, 0, 0);
      if (c.x >= x0 && c.y >= y0 && c.x < x0 + p.width && c.y < y0 + p.height) return p.id;
    }
    return null;
  }
  function stepLongWay() {
    if (!longWay) return;
    const h = hero();
    // The way goes on over a short stop (the walk waits for the land, or the child taps the star again).
    const moves = walking() || pushing();
    longWay.stop = moves ? 0 : (longWay.stop ?? 0) + STEP;
    longWay.push = pushing();
    if (raidOn() || holding() || longWay.stop > WAY_STOP) {
      longWay = null;
      return;
    }
    if (screen || busy) return;
    if (!walking() && farTo(longWay.goal) < WAY_END) {
      const waits = !longWay.push && persons().some((p) => /^(npc|encounter):/.test(p.entity) && p.entity !== 'npc:giong-hero' && Math.hypot(p.x - longWay.goal.x, p.y - longWay.goal.y) < WAY_END);
      if (h.riding && waits) {
        worldCommand(state, { type: 'ride', id: 'hero' });
        rideBack = { t: 0, talked: false };
      }
      longWay = null;
      return;
    }
    const nghe = getEntity(state, 'friend:nghe');
    if (!h.riding) {
      longWay.t += STEP;
      if (longWay.t >= RIDE_SELF && moves && ngheNear()) climb();
    } else longWay.t = -RIDE_SELF; // a child who gets off walks a little before she comes again
    longWay.line += STEP;
    // The line of the place in front comes when the place is near, and waits only for the end of the last line.
    const place = !longWay.near && farTo(longWay.goal) < WAY_NEAR ? WAY_PLACES[placeOfCell(longWay.goal)] ?? null : null;
    if (longWay.line < (place ? WAY_AFTER : WAY_LINE)) return;
    longWay.line = 0;
    if (place) longWay.near = true;
    if (place) emit({ type: 'open', screen: 'callout', id: 'hero', textKey: place, params: {} });
    else alongWay();
  }
  // What answers on the way (#201), one after the other: an egret goes up and flies with the hero, Gióng
  // says a line when he rides near, and the hero is glad of the ride.
  const EGRET_FOR = 7; // seconds
  const GIONG_NEAR = 40; // half blocks
  let alongTurn = 0;
  function alongWay() {
    const h = hero();
    const giong = profile.flags['giong.place'] === 'follow' ? personOf('giong-hero') : null;
    const say = (id, textKey) => emit({ type: 'open', screen: 'callout', id, textKey, params: {} });
    const turn = alongTurn++ % 3;
    if (turn === 0 && (state.sky?.night ?? 0) < 0.3) {
      if (getEntity(state, 'along:egret')) removeEntity(state, 'along:egret');
      addEntity(state, { id: 'along:egret', look: 'egret', position: { ...h.position, facing: h.position.facing ?? 0 }, motion: { vx: 0, vz: 0, speed: 0 }, along: { t: 0 } });
      stepEgret();
      emit({ type: 'open', screen: 'callout', id: 'hero', textKey: 'way.ride.egret', params: {}, avoid: ['along:egret'] });
    } else if (turn === 1 && giong && !giong.hidden && distHb(giong.position, h.position) <= GIONG_NEAR) say(giong.id, alongTurn % 2 ? 'way.ride.giong1' : 'way.ride.giong2');
    else if (h.riding) say('hero', 'way.ride.go');
    else say('hero', 'way.walk.go');
  }
  // The egret flies beside the hero on the screen, at the height of the hero, where no bubble and no arrow
  // lies over it, and then goes up and away.
  function stepEgret() {
    const e = getEntity(state, 'along:egret');
    if (!e) return;
    const h = hero();
    const a = e.along;
    a.t += STEP;
    if (a.t > EGRET_FOR || raidOn() || screen === 'dialogue') {
      removeEntity(state, e.id);
      return;
    }
    const f = h.position.facing ?? 0;
    const up = Math.min(1, a.t / 1.2);
    const off = Math.max(0, a.t - (EGRET_FOR - 1.5)) * 10;
    // The side of the screen that the hero rides away from: the way in front stays open.
    a.side ??= Math.sin(f) * Math.cos(viewAz) - Math.cos(f) * Math.sin(viewAz) > 0 ? -1 : 1;
    const side = a.side * (3.6 + Math.sin(a.t * 1.5) * 0.4 + off);
    const to = { x: h.position.x + Math.cos(viewAz) * side, y: h.position.y + 1 + up * 1.5 + off * 0.7, z: h.position.z - Math.sin(viewAz) * side };
    const k = a.t <= STEP ? 1 : Math.min(1, STEP * 6);
    // It keeps the pace of the hero, and takes a turn softly.
    const last = a.hero ?? h.position;
    e.position.x += h.position.x - last.x;
    e.position.z += h.position.z - last.z;
    a.hero = { x: h.position.x, z: h.position.z };
    for (const axis of ['x', 'y', 'z']) e.position[axis] += (to[axis] - e.position[axis]) * k;
    e.position.facing = f;
    e.motion.speed = 8;
  }
  // The ferry that a far walk goes to: { final (the goal), at (the landing) }. A new tap on the same
  // goal keeps the way to that landing (#56: before, each new tap on the way along the bank turned
  // the walk back to the end of the sandbar, nearer to the star in a line). The ferry, or a tap on
  // another goal, ends it.
  let farPlan = null;
  let farGoal = null; // the goal of the last far walk
  // The long walk comes near the person, and the walk to the person takes over. A press during the long walk that asks for this
  // person waits on (#237: a press is never lost; the walk to the woodcutter ended with no word).
  function meetFar(person) {
    const press = pendingPress?.key === `talk|${person.entity}` ? pendingPress : null;
    meetPerson(person, PERSON_FOLLOW, true);
    if (press) pendingPress = press;
  }
  function walkFar(goal, final = goal, waits = 0) {
    farGoal = { x: final.x, y: final.y };
    const from = heroFrom();
    const here = { x: from.x + 0.5, y: from.y + 0.5 };
    // A star on a person who was not there at the tap (the person of the way comes with the land,
    // #142): the star is of that person now.
    if (!final.person && !starOfRaid(final)) {
      const who = persons().find((q) => (q.kind === 'npc' || q.kind === 'way') && Math.hypot(q.x - final.x, q.y - final.y) < STAR_PERSON);
      if (who) {
        final = { ...final, person: who };
        if (goal.x === final.x && goal.y === final.y) goal = final;
      }
    }
    // A walk to the star of a person: the goal is where the person is now, and near the person the
    // walk to the person takes over (it ends next to the person, turned to the person).
    if (final.person) {
      const p = persons().find((q) => q.entity === final.person.entity);
      if (p && Math.hypot(p.x - final.x, p.y - final.y) > 1) {
        const moved = { ...final, x: p.x, y: p.y };
        if (goal === final) goal = moved;
        final = moved;
      }
      if (p && Math.hypot(p.x - here.x, p.y - here.y) <= STAR_MEET) {
        meetFar(p);
        return true;
      }
    }
    if (goal === final && farPlan && Math.hypot(farPlan.final.x - final.x, farPlan.final.y - final.y) < 2) {
      const landing = landingToward(here, from, final);
      if (landing && !landing.part && Math.hypot(landing.at.x - farPlan.at.x, landing.at.y - farPlan.at.y) < 4) {
        walkPath(landing.way, null, () => walkFar(landing.at, final), null, () => { if (waits < FAR_WAITS) waitFar(() => walkFar(goal, final, waits + 1)); });
        return true;
      }
    }
    if (goal === final && farPlan && Math.hypot(farPlan.final.x - final.x, farPlan.final.y - final.y) >= 2) farPlan = null;
    const left = Math.hypot(goal.x - here.x, goal.y - here.y);
    if (left < 1.5) {
      // The last step: onto the cell of the goal when the hero can stand there, so that the hero
      // comes into the zone of a place (the gate of Văn Miếu, #51).
      const tile = { x: Math.floor(goal.x), y: Math.floor(goal.y) };
      if ((from.x !== tile.x || from.y !== tile.y) && pathMap().walkable(tile.x, tile.y)) walkPath(findWay(from, tile), { x: goal.x, y: goal.y }, null);
      return true;
    }
    const way = findWay(from, { x: Math.floor(goal.x), y: Math.floor(goal.y) }, { maxNodes: LEG, nearest: true });
    const end = way?.length ? way[way.length - 1] : null;
    if (!end || Math.hypot(goal.x - end.x - 0.5, goal.y - end.y - 0.5) > left - 1) {
      // No nearer because the land ahead is not made yet (the chunks come a little later in the
      // browser): the walk waits for it and goes on (#56; before, each tap on a far star walked
      // 40 to 70 blocks and stopped). A new tap, the stick, or a talk ends the wait.
      if (landAhead(end ?? from, goal) && waits < FAR_WAITS) {
        waitFar(() => walkFar(goal, final, waits + 1));
        return true;
      }
      // No nearer (a river, or the end of a sandbar): the whole way to the landing of a ferry, once.
      const landing = goal === final ? landingToward(here, from, final) : null;
      if (!landing) return false;
      // Part of the way (to the end of the made land): then the walk looks again from there, or
      // waits for the land when it is at that end already.
      if (landing.part) {
        if (landing.way.length) walkPath(landing.way, null, () => walkFar(goal, final));
        else if (waits < FAR_WAITS) waitFar(() => walkFar(goal, final, waits + 1));
        else return false;
        return true;
      }
      farPlan = { final: { x: final.x, y: final.y }, at: landing.at };
      walkPath(landing.way, null, () => walkFar(landing.at, final), null, () => { if (waits < FAR_WAITS) waitFar(() => walkFar(goal, final, waits + 1)); });
      return true;
    }
    // The last leg to a person: the walk to the person takes over, and ends next to the person.
    if (final.person && farTo(final) < LAST_LEG && Math.hypot(final.x - end.x - 0.5, final.y - end.y - 0.5) < 1.5) {
      const p = persons().find((q) => q.entity === final.person.entity);
      if (p) {
        meetFar(p);
        return true;
      }
    }
    // A person who stands in a narrow way (a villager in a yard in the day) can stop a leg: the
    // walk waits a moment and plans again, now around the person (pathMap counts the people near
    // the hero). Before, the far walk to the ferry ended there in the day (#65).
    walkPath(way, null, () => walkFar(goal, final), null, () => { if (waits < FAR_WAITS) waitFar(() => walkFar(goal, final, waits + 1)); }, 2 * Math.hypot(goal.x - end.x - 0.5, goal.y - end.y - 0.5));
    return true;
  }
  // Is a cell on the line from a cell toward the goal (a few cells ahead) not made yet?
  function landAhead(c, goal) {
    const dx = goal.x - c.x - 0.5;
    const dy = goal.y - c.y - 0.5;
    const n = Math.hypot(dx, dy) || 1;
    for (let k = 1; k <= 8; k++) {
      if (!tileMap.inside(Math.floor(c.x + 0.5 + (dx / n) * k), Math.floor(c.y + 0.5 + (dy / n) * k))) return true;
    }
    return false;
  }
  // Do fn after a short wait, unless a new walk, the stick, or a screen ends it (they clear the
  // arrivals). The world step calls stepFarWait.
  const FAR_WAIT = 0.5; // seconds
  const FAR_WAITS = 40; // the most waits of one far walk (20 seconds)
  let farWait = null;
  function waitFar(fn) {
    const token = nextToken++;
    arrivals.clear();
    worldCommand(state, { type: 'stop', id: 'hero' });
    arrivals.set(token, fn);
    farWait = { token, t: FAR_WAIT };
  }
  function stepFarWait() {
    if (!farWait) return;
    if (!arrivals.has(farWait.token)) {
      farWait = null;
      return;
    }
    farWait.t -= STEP;
    if (farWait.t > 0) return;
    const fn = arrivals.get(farWait.token);
    arrivals.delete(farWait.token);
    farWait = null;
    fn();
  }
  // The landing of a ferry (map cells) whose other side is nearer to the goal, and the whole way to
  // it from the cell of the hero: { at, way }, or null. A landing is the zone of a ferry of the map,
  // or the step of a ferry of the roads of the land. The nearest landing can be on the other bank
  // (#56): a landing with no way to it does not count.
  const LANDING_FAR = 400; // cells: the farthest landing
  const LANDING_SEARCH = 60000; // the most cells of the search of the way to a landing
  function landingToward(here, from, goal) {
    const sides = [];
    const zones = (map.layers.triggers ?? []).filter((z) => z.action?.ferry);
    for (const z of zones) {
      const other = zones.find((o) => o !== z && o.action.ferry === z.action.ferry);
      if (other) sides.push({ at: { x: z.x + z.w / 2, y: z.y + z.h / 2 }, far: { x: other.x + other.w / 2, y: other.y + other.h / 2 } });
    }
    for (const f of map.land?.ferries ?? []) sides.push({ at: f.stepA, far: f.stepB }, { at: f.stepB, far: f.stepA });
    const d = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
    const near = sides.filter((s) => d(here, s.at) < LANDING_FAR && d(s.far, goal) < d(here, goal) - 4);
    near.sort((a, b) => d(here, a.at) + d(a.far, goal) - (d(here, b.at) + d(b.far, goal)));
    const paths = pathMap();
    for (const s of near.slice(0, 3)) {
      const way = findPath(paths, from, { x: Math.floor(s.at.x), y: Math.floor(s.at.y) }, { maxNodes: LANDING_SEARCH });
      if (way?.length) return { at: s.at, way };
    }
    // No way in the land that is made: a way that goes through the land that is not made yet (the
    // chunks come a little later in the browser). The walk goes to the last cell of the made land
    // on it, and then looks again (#56: at the end of the sandbar of the Red River, three taps did
    // nothing until the land to the east came).
    const open = Object.assign(Object.create(paths), { inside: () => true, walkable: (x, y) => !tileMap.inside(x, y) || paths.walkable(x, y), canStep: (ax, ay, bx, by) => !tileMap.inside(ax, ay) || !tileMap.inside(bx, by) || tileMap.canStep(ax, ay, bx, by) });
    for (const s of near.slice(0, 3)) {
      const way = findPath(open, from, { x: Math.floor(s.at.x), y: Math.floor(s.at.y) }, { maxNodes: LANDING_SEARCH });
      const cut = way ? way.findIndex((c) => !tileMap.inside(c.x, c.y)) : -1;
      if (cut > 0) return { at: s.at, way: way.slice(0, cut), part: true };
      if (cut === 0) return { at: s.at, way: [], part: true };
    }
    return null;
  }

  // A held finger: the move toward a point (map cells) along a path around houses, walls, and
  // steps, as a tap walks (#53). The path comes again when the hero or the finger goes to another
  // cell. Return { dx, dz, strength, run } for a move command, or null at the point.
  let held = null;
  function holdToward(x, y) {
    const from = heroFrom();
    const c = heroCell();
    const key = `${Math.floor(x)},${Math.floor(y)},${from.x},${from.y}`;
    if (held?.key !== key) {
      const paths = pathMap();
      const tile = { x: Math.floor(x), y: Math.floor(y) };
      held = { key, path: paths.walkable(tile.x, tile.y) ? findPath(paths, from, tile, { maxNodes: 8000 }) : pathNearest(paths, from, { x, y }) };
    }
    const path = held.path;
    // The next cell of the path, or the finger itself on the last cell (or with no path).
    const next = path?.length > 1 ? { x: path[0].x + 0.5, y: path[0].y + 0.5 } : { x, y };
    const i = inputToward(c, next, { run: Math.hypot(x - c.x, y - c.y) > 6, stop: path?.length > 1 ? 0.05 : 0.3 });
    return i.strength ? { dx: i.dx, dz: i.dy, strength: i.strength, run: i.run } : null;
  }

  // A path to the free cell nearest to a point (map cells), within some cells of it. Null when
  // no free cell near it has a path; an empty path when the hero stands on that cell.
  function pathNearest(paths, from, point, reach = 8, maxNodes = 8000) {
    const cells = [];
    const cx = Math.floor(point.x);
    const cy = Math.floor(point.y);
    for (let y = cy - reach; y <= cy + reach; y++) {
      for (let x = cx - reach; x <= cx + reach; x++) {
        if (paths.walkable(x, y)) cells.push({ x, y, d: Math.hypot(x + 0.5 - point.x, y + 0.5 - point.y) });
      }
    }
    cells.sort((a, b) => a.d - b.d);
    for (const c of cells.slice(0, 24)) {
      if (c.x === from.x && c.y === from.y) return [];
      const path = findPath(paths, from, c, { maxNodes });
      if (path) return path;
    }
    return null;
  }

  // The shortest path to a free cell beside a person (map cells), or null: the hero never walks
  // around a mat or a wall to the far side of the person when a near side is free (#72: a tap on
  // the teacher walked the hero away from him), and never to a place where one body covers the other one in
  // the picture when a place beside the person is near (#234, src/world/stand.js). An empty path when the hero stands
  // there.
  const BESIDE = 2;
  const ROUND = 14; // half blocks: the bodies that can cover the hero there
  function pathBeside(paths, from, p) {
    const cx = Math.floor(p.x);
    const cy = Math.floor(p.y);
    const person = { x: p.x * 2, z: p.y * 2 };
    const others = query(state, 'solid', 'position').filter((e) => e.id !== 'hero' && e.id !== p.entity && !e.hidden && !e.solid.rect && distHb(e.position, person) < ROUND).map((e) => e.position);
    const mats = matsHere();
    const cost = (x, y, steps) => costOf({ x: (x + 0.5) * 2, z: (y + 0.5) * 2 }, { person, others, mats, drop: Math.abs(env.groundY(x + 0.5, y + 0.5) - env.groundY(p.x, p.y)), steps, az: viewAz });
    let best = null;
    let least = Infinity;
    for (let y = cy - BESIDE; y <= cy + BESIDE; y++) {
      for (let x = cx - BESIDE; x <= cx + BESIDE; x++) {
        if ((x === cx && y === cy) || !paths.walkable(x, y) || Math.hypot(x + 0.5 - p.x, y + 0.5 - p.y) > BESIDE + 0.5) continue;
        const path = x === from.x && y === from.y ? [] : findPath(paths, from, { x, y }, { maxNodes: 4000 });
        const c = path ? cost(x, y, path.length) : Infinity;
        if (c < least) { best = path; least = c; }
      }
    }
    return best;
  }

  // A path to a blocked cell (a house, water, a paddy, a person): to a free cell next to it, or
  // else to the free cell nearest to it on the line from the hero to it (#44). Never nothing when
  // a free cell is on the way.
  function pathToward(paths, from, tile) {
    const next = pathNextTo(paths, from, tile);
    if (next) return next;
    const n = Math.ceil(Math.hypot(tile.x - from.x, tile.y - from.y) * 2);
    for (let i = 1; i < n; i++) {
      const x = Math.floor(tile.x + 0.5 + ((from.x - tile.x) * i) / n);
      const y = Math.floor(tile.y + 0.5 + ((from.y - tile.y) * i) / n);
      if (!paths.walkable(x, y)) continue;
      // The line goes only over water, along the bank (#211: from the bank of the bridge, a touch on the boat of the
      // fisher did nothing): the open cell nearest to the point, when it is nearer than the hero.
      if (x === from.x && y === from.y) {
        const path = pathNearest(paths, from, { x: tile.x + 0.5, y: tile.y + 0.5 });
        const end = path?.at(-1);
        return end && Math.hypot(end.x - tile.x, end.y - tile.y) + 1 < Math.hypot(from.x - tile.x, from.y - tile.y) ? path : null;
      }
      const path = findPath(paths, from, { x, y });
      if (path) return path;
    }
    return null;
  }

  // Is the cell of the hero (from) the first open cell on the line from a tile toward the hero?
  function nearestOnLine(paths, from, tile) {
    const n = Math.ceil(Math.hypot(tile.x - from.x, tile.y - from.y) * 2);
    for (let i = 1; i <= n; i++) {
      const x = Math.floor(tile.x + 0.5 + ((from.x - tile.x) * i) / n);
      const y = Math.floor(tile.y + 0.5 + ((from.y - tile.y) * i) / n);
      if (x === from.x && y === from.y) return true;
      if (paths.walkable(x, y)) return false;
    }
    return true;
  }
  // The last free cell before an edge on the line from the hero to a point (map cells), or null.
  function edgeStop(from, to) {
    const n = Math.ceil(Math.hypot(to.x - from.x - 0.5, to.y - from.y - 0.5) * 2);
    let last = null;
    for (let i = 0; i <= n; i++) {
      const x = Math.floor(from.x + 0.5 + ((to.x - from.x - 0.5) * i) / Math.max(1, n));
      const y = Math.floor(from.y + 0.5 + ((to.y - from.y - 0.5) * i) / Math.max(1, n));
      if (edgeAt(x, y)) break;
      if (tileMap.walkable(x, y)) last = { x, y };
    }
    return last;
  }

  // The target of a tap at a map cell (x, y may have a fraction): what the scene finds under a
  // finger there. For the stories, and for tests.
  function targetAt(x, y) {
    const p = { x: x * 2, z: y * 2 };
    let best = null;
    const consider = (target, d, limit) => {
      if (d <= limit && (!best || d < best.d)) best = { target, d };
    };
    for (const g of query(state, 'guess', 'position')) {
      if (g.guess.left !== undefined || g.hidden) continue;
      // A tap on a row (any point of it) or on its foot on the bank.
      const along = Math.max(g.position.z, Math.min(g.position.z + (g.guess.len ?? 4), p.z));
      const d = Math.min(distHb(p, { x: g.position.x, z: along }), g.guess.foot ? distHb(p, g.guess.foot) : Infinity);
      consider({ guess: { zone: g.guess.zone, n: g.guess.n } }, d, 1.2);
    }
    if (best) return best.target;
    // The things of a raid that a tap is for: the gate, a spot, the bamboo.
    for (const e of query(state, 'raidTap', 'position')) consider({ raid: e.raidTap }, distHb(p, e.position), 2.2);
    if (best) return best.target;
    // The jar of feed of the ducks, and the bronze drums of the dance.
    for (const e of query(state, 'hamletTap', 'position')) consider({ hamlet: { ...e.hamletTap, id: e.id } }, distHb(p, e.position), 1.6);
    if (best) return best.target;
    for (const e of query(state, 'item', 'position')) {
      // A standing culm needs the height of the finger: only the view (or a story) taps it.
      if (e.hidden || (e.item.set && !e.item.fixed) || e.item.kind === 'culm' || e.item.kind === 'stump') continue;
      const { d, along } = segment(p, e);
      consider(e.item.fixed ? { thing: e.id, along } : { thing: e.id }, d, 1.2);
    }
    // A stake of a plot of a choose round of the planting.
    const plantRound = getEntity(state, 'zone:trial-plant')?.zone.round;
    if (plantRound && !plantRound.anim && plotsOf(state)[0]?.plot.form === 'choose') {
      for (const e of query(state, 'plotPart', 'position')) {
        if (e.plotPart.which === 'plot' || e.plotPart.which === 'decoy') consider({ plotStake: { id: e.id, plot: e.plotPart.plot, which: e.plotPart.which } }, distHb(p, e.position), 1.2);
      }
    }
    if (best) return best.target;
    // During a task, a place of the task comes before a person who stands next to it.
    if (workZoneAt(p.x, p.z)) return { ground: { x, y, h: groundY(x, y), thing: false, object: null } };
    for (const q of persons()) if (!getEntity(state, q.entity)?.hidden) consider({ person: q.entity }, Math.hypot(q.x - x, q.y - y) * 2, 1.6);
    if (best) return best.target;
    // A sleeping animal (the buffalo in the shade at noon).
    for (const e of query(state, 'act', 'position')) if (e.act === 'sleep' && !e.hidden) consider({ sleeper: e.id }, distHb(p, e.position), 3);
    if (best) return best.target;
    const tx = Math.floor(x);
    const ty = Math.floor(y);
    const o = map.layers.objects.find((b) => tx >= b.x && ty >= b.y && tx < b.x + b.w && ty < b.y + b.h);
    return { ground: { x, y, h: groundY(x, y), thing: Boolean(o), object: o?.id ?? null } };
  }

  // Events of a step ------------------------------------------------------------------

  // The people who greeted the child: id -> the time of play of the greeting (seconds).
  const greeted = new Map();

  // What the world did in a step, for the story: callouts, gifts, and the skill events.
  // The people at work (#38): the person of a script (an example, a first step, a move of a mentor,
  // the greeting of a place), or of a task that goes on. A person at work says only the lines of
  // the work; the small talk of the day waits until the work ends.
  function workers() {
    const ids = new Set();
    for (const s of query(state, 'script')) for (const st of s.script.steps) for (const id of [st.say?.id, st.point?.id]) if (id) ids.add(id);
    for (const [key, def] of Object.entries(data.mentors?.mentors ?? {})) {
      const tz = getEntity(state, `zone:${zoneTask(key)}`);
      if (tz?.zone && !tz.zone.done && def.person) ids.add(def.person);
    }
    return ids;
  }
  // While a person near the hero is at work, the small talk of every person near the hero waits:
  // a line of small talk never takes away a line of the work (src/core/lines.js).
  function quietForWork(id) {
    const at = workers();
    if (at.has(id)) return true;
    const hp = hero().position;
    return [...at].some((w) => talksNear(getEntity(state, w)?.position, hp));
  }

  // A commit at a placement or a turn of a game: a skill event for the learner (see
  // learnerRecord). The commit goes into the learning log too, with P(L) before and after.
  function skillEvent(ev) {
    const l = learner();
    const pBefore = l?.entry(ev.skill).p ?? null;
    const met = (profile.learning?.skills?.[ev.skill]?.n ?? 0) > 0;
    const rec = learnerRecord(ev);
    if (rec) l?.record({ skill: ev.skill, level: rec.level }, rec.correct, { world: true });
    // The first skill event of a skill of the era: a new print in the notebook (#8). At the staffs,
    // the print waits for the first right staffs (#161: "Tranh mới: Gậy tre." came at a break, and
    // the child thought that she had done it).
    profile.notebook ??= { seen: {} };
    const owed = (profile.notebook.owed ??= {});
    const waits = ev.task === 'trial-staffs' && !ev.solved;
    if (!met && waits) owed[ev.skill] = true;
    const due = (!met && !waits) || (owed[ev.skill] && ev.solved);
    if (due) delete owed[ev.skill];
    if (due && (profile.learning?.skills?.[ev.skill]?.n ?? 0) > 0 && data.notebook) {
      const skill = data.skills?.skills?.find((s) => s.id === ev.skill);
      if (skill && (skill.era ?? 1) <= (data.notebook.skillEra ?? 1)) {
        // The print of the task where the child earned the skill (#81).
        const from = ev.task ?? null;
        profile.notebook ??= { seen: {} };
        profile.notebook.from ??= {};
        profile.notebook.from[skill.id] ??= from;
        newPrint(`skill:${skill.id}`);
      }
    }
    const pAfter = l?.entry(ev.skill).p ?? null;
    log('attempt', {
      task: ev.task, skill: ev.skill, phase: 'commit', success: ev.solved, efficient: ev.efficient, first: ev.first, mashing: ev.mashing,
      parts: ev.parts ?? [], resets: ev.resets ?? 0, latencies: ev.latencies ?? [], hint: ev.hint ?? 0, hintSeen: ev.hintSeen ?? null, pBefore, pAfter, retry: false, harder: false, map: map.id,
      off: ev.solved ? 0 : offOf(ev.parts, ev.target),
    });
  }
  // A greeting of a person near the hero (#49). It has words and a sound one time when the child
  // comes near, then not again for some minutes; never during the work of the people near the
  // hero, in a talk, or in a practice (#45); and never from an enemy. A clue of the way comes
  // with the next greeting. A greeting with no words has no sound.
  function greeting(ev) {
    // No greeting in a raid (#86: the elder at the wall greeted the child in the middle of it).
    if (raidOn()) return;
    const who = getEntity(state, ev.id)?.person;
    // A person of the map has a greet in data/npcs.json; the villagers of the land and the people of
    // a small event greet as grown people; an enemy (an encounter) does not greet.
    const group = who?.kind === 'npc' ? (data.npcs?.npcs?.[who.ref]?.greet ?? 'grown') : who?.kind === 'encounter' ? null : 'grown';
    const words = GREETS[group];
    const t = state.tick * STEP;
    const last = greeted.get(ev.id);
    // A person of the row of the helpers says only the line of the choice (#198).
    const inRow = callingOpen() && callingOf(getEntity(state, ev.id)?.person?.ref);
    // No greeting over the dinner, and none before the line of bà in the morning (#213).
    const dawn = legend || (inDays() && profile.days.day !== today());
    // At a mat the person of the work asks, and a greeting took the place of the question (#235).
    if (!words || busy || dawn || practice || inRow || works.sits() || quietForWork(ev.id)) {
      ev.sound = null;
      return;
    }
    const clue = clueLine(ev.id);
    if (!clue && last !== undefined && t - last < GREET_AGAIN) {
      ev.sound = null;
      return;
    }
    greeted.set(ev.id, t);
    const n = [...String(ev.id)].reduce((a, c) => a + c.charCodeAt(0), 0) + Math.floor(state.clock.minutes / 60);
    const market = group === 'elder' || group === 'grown' ? marketLine() : null;
    emit({ type: 'open', screen: 'callout', id: ev.id, textKey: clue ?? market ?? words[n % words.length], params: { name: profile.hero.name } });
  }
  // A line that all the mentors use, in the address of its person (#145: the woodcutter says "em",
  // and "Giờ đến lượt cháu." came from him): the line <key>.<address> when the person has an
  // address (data/npcs.json) and the line is one of its lines (addressLines of data/world/mentors.json).
  function addressed(id, key) {
    const ref = getEntity(state, id)?.person?.ref;
    const address = ref ? data.npcs?.npcs?.[ref]?.address : null;
    return address && data.mentors?.addressLines?.[address]?.includes(key) ? `${key}.${address}` : key;
  }
  // A word after each cut of the staffs, at once (#187: "Nobody said good job… Did I do it right?"),
  // and a line when a culm grows again.
  function staffWord(ev) {
    const who = getEntity(state, 'npc:woodcutter');
    const sample = getEntity(state, 'sample:staffs');
    if (!who || who.hidden) return;
    if (ev.type === 'stem') {
      emit({ type: 'open', screen: 'callout', id: who.id, textKey: 'staffs.regrow', params: {} });
      return;
    }
    if (!sample || !Number.isFinite(ev.at)) return;
    const n = ev.at;
    const k = sample.item.size;
    const key = n === k ? 'staffs.cut.right' : n > k ? 'staffs.cut.long' : 'staffs.cut.short';
    emit({ type: 'open', screen: 'callout', id: who.id, textKey: key, params: { n: { key: `num.${Math.min(150, n)}` }, k: { key: `num.${k}` } }, happened: true });
  }
  const yourTurn = new Set(); // the tasks where "Giờ đến lượt cháu." came
  function worldEvent(ev) {
    // A try after the help showed the way is no first try, and it has the level of the help (#215).
    if (ev.type === 'skill' && !ev.predict && ev.task && !raidOn() && (guideOn(ev.task) || (spanOf(ev.id) && guideOn(spanOf(ev.id))))) Object.assign(ev, { first: false, efficient: false, hint: Math.max(ev.hint ?? 0, GUIDE_HINT) });
    if (ev.type === 'skill' && !ev.predict && ev.task && ev.task === endsItself) {
      endsItself = null;
      Object.assign(ev, { first: false, efficient: false, hint: Math.max(ev.hint ?? 0, 1) });
    }
    if (ev.type === 'skill' && !ev.predict && ev.task === 'trial-scholar' && tieOffered) {
      tieOffered = false;
      Object.assign(ev, { first: false, efficient: false, hint: Math.max(ev.hint ?? 0, 1) });
    }
    // The horse of iron has two parts: the help of the lumps ends with the fire, and the iron in the water is a
    // new thing to find.
    if (ev.type === 'skill' && !ev.predict && ev.task === 'trial-horse' && ev.solved && horsePart() === 'quench') trialZone('horse').zone.fails = 0;
    // Over the river: the far walk has no ferry to keep any more.
    if (ev.type === 'ferried' && (ev.riders ?? []).includes('hero')) farPlan = null;
    puzzles.worldEvent(ev);
    // A person calls out: the fisher when a plank is too long, and the lines of the mentors.
    // happened: a line that says what happened (#73: never cut or replaced by a later line).
    if (ev.type === 'call' && ev.ready) {
      readyFinish.add(zoneTask(ev.ready));
      // The big button glows with the finish (#89).
      emit({ type: 'actGlow' });
    }
    // The first line that says "thép" has the line of the word with it, while the bars glow (#127).
    if (ev.type === 'call' && !busy && THEP_LINES.has(ev.key) && !profile.flags['word.thep']) {
      profile.flags['word.thep'] = true;
      ev = { ...ev, key: `${ev.key}.word` };
      setCue(['iron:smith', 'iron:smith-b'].filter((id) => getEntity(state, id)));
    }
    // While the knife is down at the staffs, no line of a person: the count of the rings is the only
    // voice (#176).
    if (ev.type === 'call' && holdAct?.act === 'slash') return;
    // "Giờ đến lượt cháu." comes one time in a task, and only before the first put of the child
    // (#178: it came after the third put, and again at the next tap).
    if (ev.type === 'call' && ev.key === 'mentor.first.you') {
      const task = mentoring.taskOfPerson(ev.id);
      if (task && (childPut.has(task) || yourTurn.has(task))) return;
      if (task) yourTurn.add(task);
    }
    if (ev.type === 'call' && !busy) emit({ type: 'open', screen: 'callout', id: ev.id, textKey: addressed(ev.id, ev.key), params: ev.params ?? {}, ...(ev.happened ? { happened: true } : {}), ...(ev.asked ? { asked: true } : {}), ...(ev.hand ? { hand: true } : {}) });
    // The mentors read the commits (before the learner takes them), the plank too long, and the
    // actions of the hands.
    if (ev.type === 'skill') mentoring.skill(ev);
    if (ev.type === 'skill') {
      herbSaid = { key: null, n: 0 };
      herbCounts = 0;
    }
    if (ev.type === 'skill' && ev.task && !raidOn()) {
      guideNote(ev.task, ev.solved ? 'done' : 'fails');
      if (ev.solved && spanOf(ev.id)) guideNote(spanOf(ev.id), 'done');
    }
    // A try uses up the puts before it: a press finishes again only after a new put of the child
    // (#64: after a wrong tie, each press tied the same rods again, away from the heap).
    if (ev.type === 'skill' && ev.task) childPut.delete(ev.task);
    if (ev.type === 'long') mentoring.long(ev);
    // The things that a help makes glow until the child takes one (the shorter planks, #85).
    if (ev.type === 'glowThings') glowing = [...ev.ids];
    // The glow ends with the work (#203: the red circle stayed around the rods after the thanks).
    if ((ev.type === 'trial' && ev.done) || (ev.type === 'end' && ev.id === 'raid')) glowing = [];
    if (ev.type === 'stuck') bridgeStuck(ev);
    if (ev.type === 'long') glowing = (guideOn(spanOf(ev.id)) && nextPlank(state, getEntity(state, ev.id).zone)?.planks) || [];
    if (ev.type === 'float' && ev.long && !holding()) bridgeOffer(getEntity(state, ev.id), { long: true });
    if (ev.type === 'snap' || ev.type === 'stem') woodCut(ev);
    if (ev.id === 'zone:trial-staffs' && (ev.type === 'slash' || ev.type === 'stem')) staffWord(ev);
    if (ev.type === 'empty') emptyPile(ev);
    if (ev.type === 'more' && ev.task) log('stakes', { task: ev.task.replace(/^zone:/, ''), help: 'stakes', stakes: ev.n });
    if (ev.type === 'solid' || ev.type === 'fire') glowing = [];
    // New bars lie in the fire: a touch on an old bar is over.
    if (ev.type === 'fire' && /^iron:/.test(chosen?.id ?? '')) chosen = null;
    if (ev.type === 'solid') checkAt = { id: ev.id, tick: state.tick + mentoring.countRow(getEntity(state, ev.id)) / STEP };
    mentoring.worldEvent(ev);
    if ((ev.type === 'solid' || ev.type === 'break') && ev.give) {
      // The gift flies from the thing to its counter in the HUD; no number is written in the world.
      applyEffects(profile, [{ give: ev.give }]);
      save(ev.type === 'solid' ? 'bridge' : 'pot');
      emit({ type: 'gift', from: ev.type === 'solid' ? ev.at : ev.id, give: ev.give, delay: ev.type === 'solid' ? 0.5 : 0 });
    }
    if (ev.type === 'skill') skillEvent(ev);
    // The count of the bundles on the goal bar (#48).
    if ((ev.type === 'tie' || ev.type === 'snap') && ev.id === 'zone:mat') emit({ type: 'hud' });
    if (ev.type === 'planted') {
      if (getEntity(state, chosen?.id ?? null)?.plotPart || !ev.full) chosen = null; // the plot of the last try
      planting.planted(ev);
    }
    if (ev.type === 'success') cheer(ev);
    hamlet.worldEvent(ev);
    if (ev.type === 'trial' && ev.done && String(ev.trial).startsWith('event-')) eventDone(ev.trial.slice(6));
    else if (ev.type === 'trial' && ev.done) trialDone(ev.trial);
    // A small event of the day: too few on the place, or too many (the last things go back).
    // The line waits for the count of the person (#100, rule 12: the count of the work of the child
    // comes first, and then what it shows).
    if ((ev.type === 'short' || ev.type === 'roll') && String(ev.id).startsWith('zone:event-')) {
      const id = String(ev.id).slice(11, -6);
      const def = eventDef(id);
      const key = def?.lines[ev.type === 'short' ? 'short' : 'over'];
      // The person gave the extra things back, and the place holds the right number: the next press asks
      // the person again (#203: at the market the press put the extra rice on the mat again, for ever).
      const place = ev.type === 'roll' ? zoneOf(`event-${id}-place`)?.zone : null;
      if (place && eventSum(place) === getEntity(state, `zone:${place.task}`)?.zone.need) {
        readyFinish.add(place.task);
        eventEnough({ zone: place.id });
      }
      if (key) verdicts.push({ key, params: ev.n ? { n: { key: `num.${Math.min(150, ev.n)}` } } : {}, person: def.person, script: `script:event-${id}`, place: `event-${id}-place`, items: itemsAt(`event-${id}-place`) });
    }
    // The raid: the talks of the phases of the boss, the rice at the gate, and the end.
    if (ev.type === 'phase' && ev.scene) raidScene(ev.scene, () => talk(ev.dialogue));
    else if (ev.type === 'phase' && ev.dialogue) talk(ev.dialogue);
    if (ev.type === 'take') raidTake(ev);
    const tool = { shoot: ev.demo ? null : 'sling', bar: 'gate', trapput: 'traps', summon: 'helpers', charge: 'nghe', water: 'water', flame: 'fire', shock: 'lightning', spark: 'lightning' }[ev.type];
    if (tool) toolUsed(tool);
    if (ev.type === 'end' && ev.id === 'raid' && ev.won) for (const t of raidEnt()?.raid.tools ?? []) toolUsed(t);
    if (ev.type === 'end' && ev.id === 'raid') raidEnd(ev);
    if (ev.type === 'retreat') raidRetreat();
    if (ev.type === 'light') gateHint();
    if (ev.type === 'trapput') trapPlaced(ev);
    if ((ev.type === 'stop' || ev.type === 'burn') && String(ev.id).startsWith('torch:')) gateWord(ev.type);
    if (ev.type === 'snap' && raidOn() && ev.trap) snapWord();
    if (ev.type === 'sulk') shareMore(ev.counts);
    if (ev.type === 'hit' && (ev.by === 'stone' || ev.by === 'riceball')) raidHits += 1;
    if (ev.type === 'raidover') {
      clearScene();
      raidOver();
      startShare();
    }
    // A load that the child chose and carried (a tray of rice): its size and the time of the walk.
    if ((ev.type === 'bowls' || ev.type === 'grow') && ev.id === trialZone('rice')?.id) potCount(ev);
    if (ev.type === 'carry') log('carry', { task: ev.task, size: ev.size, seconds: Math.round(ev.ticks * STEP * 10) / 10 });
    // The prediction before the first commit on a gap, and the result.
    if (ev.type === 'land' && String(ev.id).startsWith('stone:')) raidLand(ev);
    // An enemy stands at a post: that post glows (#166: the soldier covered post 2).
    if (ev.type === 'pause' && Number.isFinite(ev.post) && raidOn()) {
      const k = raidEnt().raid.posts.findIndex((q) => q.d === ev.post) + 1;
      if (k > 0) emit({ type: 'glowSeq', ids: [`post:${k}`], stand: true });
    }
    if (ev.type === 'away' && ev.id === 'raid') raidAway();
    if (ev.type === 'prediction') {
      log('prediction', { task: ev.task, gap: ev.gap, guess: ev.guess, used: ev.used, solved: ev.solved });
      save('prediction');
    }
  }

  // The edges of the world: the deep sea, and the mist of the land of a later era. The hero stops,
  // turns, and takes two steps back, with a line once for each edge in a day. Nghé stops at the
  // edge too (the follow system).
  let turning = null; // the token of the walk back from an edge
  const mistWalk = () => map.mist?.walk ?? 4;
  // The edge at a cell: 'sea' (deep water), 'mist' (too deep in the mist), or null.
  function edgeAt(x, y) {
    if (tileMap.type(x, y) === 'sea') return 'sea';
    if ((tileMap.mistAt?.(x, y) ?? 0) > mistWalk()) return 'mist';
    return null;
  }
  // The line of an edge: the sea, the mist of the land of a later era (to the south), or the mist
  // of another land (when the land of another country is ahead of the hero).
  function edgeLine(kind, x, y, f) {
    if (kind === 'sea') return 'edge.sea';
    for (let d = 2; d <= 24; d += 2) if (map.land?.foreignAt?.(x + Math.sin(f) * d, y + Math.cos(f) * d)) return 'edge.mist.far';
    return 'edge.mist';
  }
  function checkEdge() {
    if (busy || turning !== null || hero().fall || raidOn()) return;
    const h = hero();
    const c = heroCell();
    const f = h.position.facing ?? 0;
    const ahead = { x: c.x + Math.sin(f) * 0.9, y: c.y + Math.cos(f) * 0.9 };
    // A walk of a tap stops at the edge by itself (edgeStop); the stick and the keys push on.
    const moving = !h.route && (h.intent?.strength ?? 0) > 0;
    const deep = (tileMap.mistAt?.(Math.floor(c.x), Math.floor(c.y)) ?? 0) >= mistWalk();
    const kind = deep ? 'mist' : moving ? edgeAt(Math.floor(ahead.x), Math.floor(ahead.y)) : null;
    if (kind) turnBack(kind, c, f);
  }
  function turnBack(kind, c, f) {
    arrivals.clear();
    worldCommand(state, { type: 'stop', id: 'hero' });
    const line = edgeLine(kind, c.x, c.y, f);
    emit({ type: 'edge', kind, textKey: line });
    emit({ type: 'halt' });
    // Two steps back, the way the hero came (or the nearest free cell there).
    const back = { x: c.x - Math.sin(f) * BACK, y: c.y - Math.cos(f) * BACK };
    const to = freeSpot(tileMap, back) ?? c;
    const token = nextToken++;
    turning = token;
    const said = visit.things[`edge.${line}`] === today();
    arrivals.set(token, () => {
      if (said) return;
      visit.things[`edge.${line}`] = today();
      say(line);
    });
    worldCommand(state, { type: 'walk', id: 'hero', points: [{ x: to.x * 2, z: to.y * 2 }], token, near: null });
  }

  // Who stays out (at the spot, not in the house): a person of the quest stays out at night, with a
  // lantern; the person of a practice and the person of the task that the hero works on stay at the
  // task until it ends (#57: the healer went out at dawn in the middle of her trial).
  let stayKey = null;
  // The last press or hold of the big button (a tick): the child works at a task only within
  // WORK_HOLD seconds after it. A child who waits next to a plot or a bridge does not work (#57).
  const WORK_HOLD = 30;
  // The late afternoon (a minute of the day): the clock does not go past it while the hero is at
  // the place of an open task of a person (#76).
  const EVENING = 16.5 * 60;
  let eveningTask = null;
  let eveningFrom = -Infinity; // the tick when a late task started, or -Infinity for a task of the day
  let lastPress = -Infinity;
  const WORD_WAIT = 4; // seconds after a press in a work
  // The task of a person that the child works on now (its mentor key), or null. In a visit of a
  // practice, the set is open while the hero is at its place (#45).
  const workKey = () => (practice || (state.tick - lastPress) * STEP < WORK_HOLD ? mentoring.activeKey() : null);
  function updateStays() {
    const goal = goalOfNow(data, cond());
    const wanted = new Set((goal?.step.targets ?? (goal?.step.target ? [{ npc: goal.step.target }] : [])).map((tg) => tg.npc).filter(Boolean));
    if (practice) wanted.add(practice.person);
    // The fisher of the bridge goes home at night as before: Nghé helps there (#24).
    const mentor = stayKey && stayKey !== 'bridge' ? mentoring.personOf(stayKey) : null;
    for (const p of persons()) if (p.kind === 'npc') worldCommand(state, { type: 'stay', id: p.entity, on: wanted.has(p.ref) || p.entity === mentor });
    gatherFor(gatherNow());
  }
  // The people of a gathering of the story (#113: "Dân làng kéo đến nghe.", and nobody came): while
  // the step of the goal has `gather`, its people walk to spots around its person and stay there,
  // in view while the person speaks; after the step they go back to their days.
  const GATHER_R = 6; // half blocks from the person of the gathering
  // now: the people stand at their spots at once (the scene of a talk).
  // row: they stand side by side for the camera on open ground near that person, and they are there at
  // once (#198: the five helpers in the morning after the title).
  const ROW_GAP = 3.6; // half blocks between two people of a row
  const ROW_SEEN = 28; // half blocks: nearer than this, the child sees the row, and nobody jumps to it
  const ROW_MOVE = 8; // half blocks: a row that turns with the view goes at most this far to free ground
  let rowOf = null; // { key, az, mid, spots }
  // The row stands across the picture. After a turn of the view it lines up again beside the child (#203: a child of K
  // turned the view, the five helpers stood one behind the other, and a tap on the teacher chose the
  // woodcutter).
  function rowSpots(gather, center) {
    const key = `${gather.at}:${gather.people.join()}`;
    const old = rowOf?.key === key ? rowOf : null;
    if (old && Math.cos(viewAz - old.az) > 0.7) return old.spots;
    const right = { x: Math.cos(viewAz), z: -Math.sin(viewAz) };
    const down = { x: Math.sin(viewAz), z: Math.cos(viewAz) };
    const n = gather.people.length;
    const shape = (mid) => Array.from({ length: n }, (_, i) => ({ x: mid.x + right.x * (i - (n - 1) / 2) * ROW_GAP, z: mid.z + right.z * (i - (n - 1) / 2) * ROW_GAP }));
    const front = (mid) => [2.5, 5, 8].map((d) => ({ x: mid.x + down.x * d, z: mid.z + down.z * d }));
    const free = (q) => shape(q).every((p) => tileMap.walkable(Math.floor(p.x / 2), Math.floor(p.z / 2)) && distHb(p, hero().position) > ROW_GAP / 2);
    let mid = old ? null : openPlace(center, (q) => [...shape(q), ...front(q)]);
    for (let dx = -ROW_MOVE; old && dx <= ROW_MOVE; dx += 1) for (let dz = -ROW_MOVE; dz <= ROW_MOVE; dz += 1) {
      const q = { x: old.mid.x + dx, z: old.mid.z + dz };
      if ((!mid || Math.hypot(dx, dz) < distHb(mid, old.mid)) && free(q)) mid = q;
    }
    rowOf = mid ? { key, az: viewAz, mid, spots: shape(mid) } : { ...old, az: viewAz };
    return rowOf.spots;
  }
  let gatherAt = null; // the person of the gathering of now
  // A place in a gathering (#209: the elder stood in the stairs of the village hall, and the messenger was
  // not on the screen when he spoke): on free ground as high as the ground of the person, not in the stairs,
  // with room to the others (else also on lower ground: any), and never between the camera and the person or the hero,
  // from each of the four sides of the view (the view turns when a roof hides the talk).
  const GATHER_ROOM = 2.6; // half blocks between two figures of a gathering
  const STAIRS = { half: 1.1, out: 2.3 }; // map cells: half the width of the stairs of the hall, and their length
  const inStairs = (q) => map.objectsNear(q.x / 2 - 4, q.z / 2 - 6, q.x / 2 + 4, q.z / 2 + 6).some((o) => o.prop === 'dinh' && Math.abs(q.x / 2 - (o.x + o.w / 2)) < STAIRS.half && q.z / 2 > o.y + o.h - 0.5 && q.z / 2 < o.y + o.h + STAIRS.out);
  function goodSpot(q, center, own = null, any = false) {
    const free = (x, z) => tileMap.walkable(Math.floor(x / 2), Math.floor(z / 2));
    if (![-0.8, 0.8].every((d) => free(q.x + d, q.z) && free(q.x, q.z + d)) || inStairs(q)) return false;
    const level = env.groundY(center.x / 2, center.z / 2);
    if (!any && Math.abs(env.groundY(q.x / 2, q.z / 2) - level) > 0.5) return false;
    const others = state.entities.filter((x) => x.gathered && x.id !== own).map((x) => x.schedule.spot);
    const figures = [center, hero()?.position, getEntity(state, 'friend:nghe')?.position, ...others].filter(Boolean);
    if (figures.some((f) => distHb(f, q) < GATHER_ROOM)) return false;
    const seen = [center, hero()?.position].filter(Boolean).map((f) => ({ ...f, heights: HERO_HEIGHTS }));
    return [0, 1, 2, 3].every((k) => clearOf({ ...q, y: env.groundY(q.x / 2, q.z / 2) }, FIGURES.person, seen, viewAz + (k * Math.PI) / 2, VIEW.elevation));
  }
  function gatherSpot(center, own = null) {
    const spots = ringSpots(center, [3.4, 5, GATHER_R, 7.5, 9, 9.8, 10.5], 24);
    return spots.find((q) => goodSpot(q, center, own)) ?? spots.find((q) => goodSpot(q, center, own, true)) ?? null;
  }
  function gatherFor(gather, { now = false } = {}) {
    const center = gather ? getEntity(state, `npc:${gather.at}`)?.position : null;
    const people = gather?.people ?? [];
    gatherAt = center ? `npc:${gather.at}` : null;
    const row = gather?.row && center ? rowSpots(gather, center) : null;
    if (row) now = true;
    else rowOf = null;
    for (const p of persons()) {
      if (p.kind !== 'npc') continue;
      const e = getEntity(state, p.entity);
      if (!e?.schedule) continue;
      const i = people.indexOf(p.ref);
      if (center && i >= 0 && !e.gathered) {
        const spot = row?.[i] ?? gatherSpot(center);
        if (!spot) continue;
        e.gathered = { turn: false };
        borrow(e, 'gather', spot);
      }
      if (row && i >= 0) {
        delete e.hidden;
        delete e.schedule.aside;
        if (e.gathered) e.gathered.row = true;
        if (e.gathered && e.schedule.spot !== row[i]) {
          borrow(e, 'gather', row[i]);
          e.gathered.turn = true;
        }
        // At the end of the walk to the new place, the person looks at the child again.
        if (e.gathered?.turn && distHb(e.position, row[i]) < 1) {
          e.position.facing = viewAz;
          delete e.gathered.turn;
        }
      }
      // The talk starts: a place that is not good now (the hero or Nghé came to it) is not kept.
      if (now && !row && center && i >= 0 && e.gathered && !goodSpot(e.schedule.spot, center, p.entity)) borrow(e, 'gather', gatherSpot(center, p.entity) ?? e.schedule.spot);
      if (now && center && i >= 0 && e.gathered && !e.hidden && !(row && (distHb(e.position, row[i]) < 2 || distHb(hero().position, row[i]) < ROW_SEEN))) {
        const q = e.schedule.spot;
        Object.assign(e.position, { x: q.x, y: env.groundY(q.x / 2, q.z / 2), z: q.z, facing: row ? viewAz : Math.atan2(center.x - q.x, center.z - q.z) });
        dropWay(e);
      }
      if ((!center || i < 0) && e.gathered) {
        giveBack(e, 'gather');
        delete e.gathered;
      }
    }
  }

  // One step of the world, then the events of the step, the exits, and the trigger zones.
  let lastGoal = null;
  function step() {
    // The time of play in the village counts here, one step at a time (the app counts it in the
    // other scenes).
    if (profile.time) addPlayTime(profile.time, now(), STEP * 1000);
    // The light holds for the work (#45, #57): while the hero works at the task of a person (a press
    // within WORK_HOLD seconds), plays a folk game, or holds a raid, the clock waits, in a practice
    // and in the story, and the person of the task does not go home while the child works. Between
    // the tasks, and while the child only waits, the days go on (the rice grows, the feast comes at
    // dusk).
    // The goal bar follows the part of the forge (#140).
    const goalNow = workGoal();
    if (goalNow !== lastGoal) {
      lastGoal = goalNow;
      emit({ type: 'hud' });
    }
    const key = workKey();
    // The evening waits for the end of a task (#76: night came in the middle of a task three times,
    // and the children could not see their work): at the late afternoon, the clock waits while the
    // hero is at the place of an open task of a person, until the task is done or the child leaves
    // its place, and also while the child holds a thing of a work or a gift. A task that starts later
    // holds the light as it is then (#207: the share started at 16:50, and the night came between the
    // child and the mat). The tasks of the hamlet (the plots, the ducks, the traps, the drum) do not
    // hold it: the feast comes at dusk.
    const day = state.clock.minutes % 1440;
    const evening = day >= EVENING - 5 && day < (env.day ?? DEFAULT_DAY).dusk[1] * 60;
    if (state.tick % 15 === 0) {
      const was = eveningTask;
      eveningTask = evening ? personTaskHere() ?? heldWork() : null;
      if (eveningTask !== was) eveningFrom = day < EVENING + 1 ? -Infinity : state.tick;
    }
    // A child who only waits next to a late task does not hold the light (#57).
    const atEvening = eveningTask && evening && day >= EVENING - 0.5 && (lastPress > eveningFrom || eveningFrom === -Infinity || heldWork());
    state.clock.hold = Boolean(key || playing() || raidOn() || atEvening);
    if (key !== stayKey) {
      stayKey = key;
      updateStays();
    }
    // A step of the story with a gathering starts or ends, and the people who lie (about each second).
    if (state.tick % 30 === 0) {
      gatherFor(gatherNow());
      stepLie();
    }
    if (state.tick % 15 === 0) friendAtAnvil();
    matesAtAnvil();
    // At Tết no rain falls (#228: a child saw rain in the first minute of the evening).
    if (state.tick % 10 === 0 || works.sits()) state.dry = Boolean(works.sits() || works.festive());
    worldStep(state, STEP, env);
    // The picture of the button, as the child sees it (about each 0.1 seconds).
    if (state.tick % 3 === 0 && !screen) button();
    stepSling();
    stepTrap();
    stepCards();
    stepRaidDemo();
    stepScene();
    stepGrow();
    stepSteed();
    shown202.step(triggers.list);
    stepFind();
    stepRider();
    stepSky();
    stepMounts();
    stepCheer();
    checkSteps();
    checkNotebook();
    stepRiceView();
    stepBack();
    stepDay();
    stepTet();
    stepGifts();
    checkGiongSight();
    stepBridgeOpen();
    stepHold();
    stepComeTalk();
    stepRideIdea();
    stepAnvilSide();
    stepNearHeap();
    stepFaces();
    alone?.();
    stepRooms();
    stepAfter();
    stepCame();
    stepLater();
    stepStow();
    stepOutOfPerson();
    stepFromBehind();
    stepFromFront();
    stepTight();
    stepGuessLine();
    stepGuessRow();
    stepBridgeLines();
    stepBridgeView();
    stepLeaveTask();
    stepPending();
    stepMatAfterPick();
    stepCarry();
    stepToolHold();
    stepBamboo();
    stepToolLines();
    stepSeeThrough();
    stepClearWork();
    stepCoach();
    stepVerdicts();
    stepFarWait();
    stepPush();
    stepDetour();
    stepLongWay();
    stepEgret();
    stepRideBack();
    stepBed();
    stepRoad();
    stepDrum();
    stepDusk();
    stepTitle();
    stepRaidLines();
    stepShareLines();
    stepGuide();
    stepPlots();
    stepPose();
    for (const fn of later.splice(0)) fn();
    const events = state.events;
    for (const ev of events) {
      if (ev.type === 'greet') greeting(ev);
      if (ev.type === 'guess' && ev.n !== null && ev.n !== undefined && String(ev.id).includes('bridge')) bridgeGuessed(ev);
      emit(ev);
      // The kind of the last thing of a task that the child took or put: a press does the same
      // again (#54). The mentor sets it only before the child's first act in the task (the first
      // step); a later move of the mentor never changes the kind of a press (#63).
      if (ev.type === 'put' && ev.id === 'hero') handTick = state.tick;
      if ((ev.type === 'pick' || ev.type === 'put') && ev.item) {
        // The circle ends when the child takes a thing (#85). Until #210 only a thing taken by another person ended
        // it, and the circle came back on the plank that did not fit.
        const circled = glowing;
        if (ev.type === 'pick' && ev.id === 'hero') glowing = [];
        const it = getEntity(state, ev.item)?.item;
        if ((it?.task?.startsWith('trial-') || openSpan(it?.task)) && (ev.id === 'hero' || lastPick?.task !== it.task || !lastPick.child)) lastPick = { task: it.task, kind: it.kind, size: it.size, child: ev.id === 'hero' };
        // The plank that did not go is on the pile again: the circle goes to the next one (#210).
        if (ev.type === 'put' && ev.id === 'hero' && openSpan(it?.task) && zoneOf(ev.zone)?.zone.rule === 'pile') {
          backPlank = null;
          bridgeOffer(getEntity(state, `zone:${it.task}`));
        }
        if (ev.type === 'put' && ev.id === 'hero' && zoneOf(ev.zone)?.zone.rule === 'span') {
          backPlank = null;
          enoughLine(zoneOf(ev.zone));
        }
        // The words of the row of the fisher when they are used (#130: seven lines of the start talk):
        // "khe" at the first stake of the child, "đăng" at the second, at the grades of WORD_GRADE.
        if (ev.type === 'put' && ev.id === 'hero' && ev.zone === 'line') {
          const word = !profile.flags['word.khe'] ? 'khe' : !profile.flags['word.dang'] ? 'dang' : null;
          const fisher = getEntity(state, 'npc:fisher');
          if (word && Number(profile.grade ?? 1) <= WORD_GRADE && fisher && !fisher.hidden) {
            profile.flags[`word.${word}`] = true;
            emit({ type: 'open', screen: 'callout', id: fisher.id, textKey: `word.${word}`, params: {} });
            // The stakes of the word bob, with no red circle: they are nothing to touch now (#210).
            const of = word === 'khe' ? ['stake:fisher:a', 'stake:fisher:b'] : query(state, 'item').filter((x) => x.item.zone === 'line').map((x) => x.id);
            cue = of;
            emit({ type: 'cue', ids: [], spots: [], rings: [], bobs: of });
          }
        }
        if (ev.type === 'put' && ev.id === 'hero' && ev.zone === 'hearth' && horseOpen() && !saysEnough() && !trialZone('horse').zone.toldBellows) {
          trialZone('horse').zone.toldBellows = true;
          horseStep('bellows');
        }
        // A lump in the hands: the hearth glows (#126: no glow showed the place).
        if (ev.type === 'pick' && ev.id === 'hero' && it?.kind === 'ore' && horseOpen() && trialZone('horse').zone.heat === null) setCue(['hearth:horse']);
        if (ev.type === 'pick' && ev.id === 'hero' && it?.kind === 'bowls' && circled.includes('zone:trays')) glowing = ['pot:rice'];
        if (ev.type === 'pick' && ev.id === 'hero' && it?.task === 'trial-healer') {
          if (ev.item !== oneMove) sayHerb('herb', it.kind);
          basketOnce();
        }
        if (ev.type === 'put' && ev.id === 'hero' && ev.item === oneMove) {
          oneMove = null;
          if (it?.task === 'trial-healer') sayHerb('put', it.kind);
        }
      }
      // A bar that is done lights its pip at once (#127: the pips lit only at the next update).
      if (ev.type === 'hiss') emit({ type: 'hud' });
      // Each lump in the hearth of the iron horse says its count (#188: "I don't see a number, how
      // many did I put?"): "Một miếng." … "Sáu miếng. Đủ rồi!"
      if (ev.type === 'put' && ev.id === 'hero' && ev.zone === 'hearth' && horseOpen()) {
        const n = zoneOf('hearth')?.zone.items.length ?? 0;
        const need = taskOf(trialDef('horse'), trialZone('horse').zone.level)?.ore ?? 0;
        const enough = n === need && saysEnough();
        // The first time, the word of the bellows comes in the same bubble.
        const fresh = enough && !profile.flags['word.ongbe'];
        if (fresh) profile.flags['word.ongbe'] = true;
        if (n > 0) horseSay(enough ? `horse.lump.enough${fresh ? '.word' : ''}` : 'horse.lump', { n: { key: `num.${Math.min(150, n)}` } });
        if (enough) ironEnough();
        // The basket of the ore is empty: the button is the bellows, and the red circle too (#210).
        else if (!query(state, 'zone').some((z) => z.zone.task === 'trial-horse' && z.zone.rule === 'heap' && z.zone.accepts === 'ore' && z.zone.items.length)) glowing = ['bellows:horse'];
      }
      // The smith took the extra lumps out: the next step is the bellows.
      if (ev.type === 'roll' && ev.id === 'zone:hearth' && horseOpen()) {
        trialZone('horse').zone.toBlow = true;
        ironLine = { t: EXTRA_LINE, key: 'horse.blow' };
      }
      // The bar waits for the hero at the anvil: the smith calls, and the anvil glows (#188: the
      // child waited about 9 s at the bellows).
      if (ev.type === 'fire' && ev.id === 'zone:trial-horse' && trialZone('horse')?.zone.waitHero) {
        const tz = trialZone('horse');
        const a = tz.zone.anvil;
        if (a && distHb(hero().position, a) > REACH + 3) {
          horseSay('horse.come');
          const iron = getEntity(state, tz.zone.iron);
          if (iron) emit({ type: 'glowSeq', ids: [iron.id] });
        }
      }
      // The fire of the iron horse: the step of the anvil (#126).
      if (ev.type === 'fire' && ev.id === 'zone:trial-horse') horseStep(ev.again ? 'wait' : 'anvil');
      // The red bar lies on the anvil, and the smiths hit it (#214, answer 147).
      if (ev.type === 'anvil' && horseOpen()) horseSay('horse.step.hammer');
      // The bar turns red: the smith says it at the moment, and the bar and the water glow (#179:
      // "Đỏ rực thì nhúng ngay" came while the bar was grey).
      if (ev.type === 'glow' && ev.id === trialZone('horse')?.zone.iron && horseOpen()) {
        horseSay('horse.red');
        setCue([ev.id, zoneOf('trough')?.id].filter(Boolean));
        emit({ type: 'actGlow' });
      }
      // A wrong bundle: a hero who stands on the mat steps off to the place of the mat, so that the
      // rods show while the teacher counts them (#61: the walk to the teacher crossed the mat).
      if (ev.type === 'snap' && ev.id === 'zone:mat') {
        const mat = getEntity(state, ev.id);
        const r = mat?.zone.rect;
        const hp = hero().position;
        if (r && hp.x > r.x0 + 0.8 && hp.x < r.x1 - 0.8 && hp.z > r.z0 + 0.8 && hp.z < r.z1 - 0.8) {
          const stand = standOf(mat);
          walkTo([{ x: stand.x / 2, y: stand.z / 2 }], () => worldCommand(state, { type: 'face', id: 'hero', x: mat.zone.x + 2, z: mat.zone.z + 1 }));
        }
      }
      // A wrong basket: bà lang and the hero stand beside the rows and the leaves of her count, not
      // on them (#160: they stood on the leaves, and the child did not see the doses).
      if (ev.type === 'nope' && trialZone('healer')?.zone.lay) countSide();
      // The mark passes a ring while the button is down: the woodcutter counts it (#168: the voice
      // counts the rings, so that the child lets go at the count of the sample).
      if (ev.type === 'ring' && ev.id === 'zone:trial-staffs' && holdAct) {
        const wc = getEntity(state, 'npc:woodcutter');
        emit({ type: 'open', screen: 'callout', id: wc && !wc.hidden ? wc.id : 'hero', textKey: `num.${Math.min(30, ev.at)}`, params: {}, hand: true });
      }
      // A quick tap at a culm (#161): the woodcutter (or Nghé, when he is not there) says to hold.
      if (ev.type === 'quick' && ev.id === 'zone:trial-staffs') {
        const wc = getEntity(state, 'npc:woodcutter');
        const nghe = getEntity(state, 'friend:nghe');
        const who = wc && !wc.hidden ? wc : nghe && !nghe.hidden ? nghe : null;
        if (who) emit({ type: 'open', screen: 'callout', id: who.id, textKey: 'woodcutter.staffs.hold', params: {} });
      }
      if (ev.id === 'sky') {
        // At dawn the enemies of a lost raid come again, and the game saves the start of the day
        // (a restore point for the parent).
        if (ev.type === 'dawn') {
          refreshPeople();
          placeEvents();
          planting.grow();
          hamlet.dawn();
          save('dawn');
        }
        // After a rain, the land is wet: a flood can come.
        if (ev.type === 'dry') placeEvents();
        continue;
      }
      // A new try ends the right work of the last one (#74).
      if (['tie', 'snap', 'nope'].includes(ev.type)) { readyFinish.clear(); saidEnough.clear(); }
      if (ev.type === 'tie') lastCarry = null;
      if (ev.type === 'tie' || (ev.type === 'pick' && getEntity(state, ev.item)?.item?.kind === 'band')) bandFirst = false;
      if (ev.type === 'call' && ev.key === 'scholar.band.none') {
        bandFirst = true;
        chosen = null;
      }
      if (ev.type === 'put' && ev.id === 'hero') laterLine('put', ev);
      // The share: fewer bundles than desks are left, and nobody said how to open one (#217). One time for each round.
      if (ev.type === 'put' && ev.id === 'hero' && sharing('trial-scholar') && /^desk-/.test(ev.zone ?? '') && !trialZone('scholar').zone.saidOpen && bundleToOpen(state)) {
        trialZone('scholar').zone.saidOpen = true;
        emit({ type: 'open', screen: 'callout', id: mentoring.personOf('trial-scholar'), textKey: 'scholar.open', params: {} });
        glowing = [bundleToOpen(state)];
      }
      // K and grade 1 (#241: "I count well, but I did not count"): the teacher counts each stick that lies down.
      if (ev.type === 'put' && ev.id === 'hero' && ev.zone === 'mat' && zoneOf('mat')?.zone.big > 1) {
        emit({ type: 'open', screen: 'callout', id: mentoring.personOf('trial-scholar') ?? 'hero', textKey: `num.${Math.min(30, zoneOf('mat').zone.items.length)}`, params: {}, hand: true });
      }
      // The mat of ten places is full (#217: ten rods lay there, and nobody spoke).
      if (ev.type === 'put' && ev.id === 'hero' && ev.zone === 'mat' && matTen()) emit({ type: 'open', screen: 'callout', id: mentoring.personOf('trial-scholar'), textKey: trialZone('scholar').zone.plan.form === 'decimal' ? 'scholar.ten.bundles' : 'scholar.ten', params: {} });
      if (ev.type === 'skill' && !ev.predict) laterLine('skill', ev);
      if (ev.id !== 'hero') {
        worldEvent(ev);
        continue;
      }
      mentoring.worldEvent(ev);
      if (ev.type === 'mount') mountHop(ev);
      // The hop to the land is done: now what the child asked for (#211).
      if (ev.type === 'land' && outThen) {
        const then = outThen;
        outThen = null;
        then();
      }
      if (['put', 'pick', 'take', 'drop'].includes(ev.type)) { readyFinish.clear(); saidEnough.clear(); }
      if (ev.type === 'pick') boxTaken = ev.from === 'box' ? ev.item : null;
      if (ev.type === 'pick') holeOut = /^event-.*-place$/.test(ev.from ?? '') ? ev.item : null;
      if (ev.type === 'pick') rowOut = /^plant-rows-/.test(ev.from ?? '') ? ev.item : null; // a stake out of the rows (#209)
      // The tasks where the child put a thing (#54).
      if (ev.type === 'put' && ev.zone) {
        const task = zoneOf(ev.zone)?.zone.task;
        if (task) childPut.add(task);
        const thing = getEntity(state, ev.item)?.item;
        lastCarry = thing?.home && SAME_PLACE.test(`zone:${ev.zone}`) ? { task, kind: thing.kind, size: thing.size, zone: `zone:${ev.zone}` } : null;
        // A duck of the small event in the pen: the farmer says the count (#163: "Is it in the pen
        // now? It doesn't say 1 duck or anything.").
        lastBack = thing?.home === ev.zone && zoneOf(ev.zone)?.zone.rule === 'heap' ? thing.kind : null;
        duckCount(ev);
        eventCount(ev);
        eventEnough(ev);
        works.event(ev);
        // A put after her count of the extra: the child tries again, and the give is free (#160).
        if (ev.zone === 'basket' && trialZone('healer')?.zone.extraTold) trialZone('healer').zone.putSince = true;
        deskPut(ev);
        sharePut(ev);
      }
      if (ev.type === 'arrived' || ev.type === 'stuck') {
        const fn = arrivals.get(ev.token);
        arrivals.delete(ev.token);
        // A leg of a far walk (a walk to a star) plans again around the place where it stopped.
        if (ev.type === 'stuck' && stucks.has(ev.token)) noteStuck(ev.ahead);
        const again = ev.type === 'stuck' && fn ? stucks.get(ev.token) : null;
        stucks.delete(ev.token);
        if (again) again();
        const back = ev.token === turning;
        if (back) turning = null;
        if (ev.type === 'arrived' || back) fn?.();
        stepBackIfShut();
      }
    }
    beginStarWork();
    starPeopleWait();
    mentoring.tick();
    stepEnough();
    stepFull();
    updateCue();
    stepIron();
    planting.tick(STEP);
    hamlet.tick(STEP);
    folk.tick(STEP);
    works.tick(STEP);
    stories.tick(STEP);
    riddles.tick(STEP);
    puzzles.tick(STEP);
    checkFound();
    checkRest();
    checkEdge();
    checkLandFerries();
    // The live chunks follow the hero: the people of the chunks that woke come.
    if (updateLive()) {
      refreshPeople();
      placeEvents();
    }
    if (turning !== null && !arrivals.has(turning)) turning = null;
    const c = heroCell();
    const tx = Math.floor(c.x);
    const ty = Math.floor(c.y);
    if (tx === heroTile.x && ty === heroTile.y) return;
    heroTile = { x: tx, y: ty };
    if (busy) return;
    const zone = triggers.fire('enter', tx, ty, cond());
    if (zone) {
      arrivals.clear();
      worldCommand(state, { type: 'stop', id: 'hero' });
      emit({ type: 'halt' });
      doAction(zone);
    }
  }

  // The time limit: the hero goes home to rest at a calm point: no screen is open, the hands are
  // empty, the hero is not on or next to a bridge that is not solid, and no task of a person goes
  // on, for at most taskGraceMin minutes after the end of the time (#57: the rest came in the
  // middle of the trial of the healer). A raid waits for its end (docs/RAIDS.md). The end of the story
  // is such a work too: from the farewell to its last card (ending of the story), the rest waits for at most storyGraceMin
  // minutes (#198, #203, #209: it came three questions before the title).
  function calm() {
    if (screen || busy || holding() || hero().fall || raidOn()) return false;
    const over = -remainingMs(profile.time, profile.settings?.timeLimit, now()) / 60000;
    if (stories.ending() && over < data.game.time.storyGraceMin) return false;
    if (workKey() && over < data.game.time.taskGraceMin) return false;
    const c = heroCell();
    return !spans().some(({ zone: z }) => !z.set && c.x >= z.x0 - CALM_CELLS && c.x <= z.x1 + CALM_CELLS && c.y >= z.start / 2 - CALM_CELLS && c.y < z.end / 2 + CALM_CELLS);
  }
  function timeOver() {
    const limit = profile.settings?.timeLimit;
    return Boolean(limit) && timeStatus(profile.time, limit, data.game.time.warnBeforeMin, now()) === 'over';
  }
  function checkRest() {
    if (resting || !timeOver() || !calm()) return;
    resting = true;
    save('time');
    openScreen({ screen: 'rest' }, {});
  }

  // Commands ---------------------------------------------------------------------------

  function command(cmd) {
    const type = cmd.type;
    // The angle of the view on the screen (from the view, at each turn): the hero stands at the work
    // on the side away from the camera (#75, #76).
    if (type === 'view') {
      if (Number.isFinite(cmd.az)) viewAz = cmd.az;
      return;
    }
    if (CHILD_ACTS.has(type)) {
      acted();
      lastChild = state.tick;
    }
    // A tap on a thing that the open line names (#66: "Chạm vào Bông, rồi bấm nút lớn để cưỡi.", #208).
    if ((type === 'tap' || type === 'pet') && touches(type === 'pet' ? { pet: cmd.id } : cmd.target) && !touchLine(cmd)) return;
    // A scene of the legend (#195): a tap ends it or goes to its next moment, after a moment (the taps
    // of the press before it do nothing), and no other command goes to the world.
    if (legend) {
      if (['tap', 'skip', 'next', 'hands', 'jump'].includes(type)) skipScene();
      return;
    }
    if (type === 'next' || type === 'choose') {
      const s = screen;
      if (s?.screen === 'dialogue') showLine(s, s.runner.next(type === 'choose' ? cmd.n : null));
      else if (s?.screen === 'say') closeScreen();
      if (s?.after && !busy) command(s.after);
      return;
    }
    if (type === 'closed') {
      if (!screen || screen.screen === 'dialogue' || screen.screen === 'say') return;
      // Back from Văn Miếu: the hero stands next to its gate.
      const door = screen.screen === 'vanmieu' ? doorOf(data, 'vanmieu') : null;
      if (door?.map === map.id) placeHero(door.at.x, door.at.y);
      closeScreen();
      return;
    }
    if (type === 'refresh') {
      refreshPeople();
      return;
    }
    if (type === 'talk') {
      talk(cmd.dialogue);
      return;
    }
    // The tools of a later era, for the stories and the debug panel: fell an object of the map, or
    // dig the top block of a column. The view builds the chunks of the change again.
    // A story or the debug panel brings a small event today (at its first spot on this map).
    if (type === 'event') {
      placeEvents(cmd.id);
      return;
    }
    // A story or the debug panel brings a puzzle today (#104).
    if (type === 'puzzle') {
      puzzles.force(cmd.id);
      return;
    }
    // A story or the debug panel makes a move of the mentor of a task now (key, move).
    if (type === 'mentor') {
      mentoring.move(cmd.key, cmd.move);
      return;
    }
    if (type === 'fell' || type === 'dig') {
      const r = editLand(cmd);
      if (!r) return;
      // The save keeps the change (the changed cells of its chunk): the land of the map comes from
      // the seed and these changes.
      emit({ type: type === 'fell' ? 'felled' : 'dug', id: cmd.id ?? null, at: r.at ?? null, kind: r.kind ?? null, drops: r.drops, chunks: r.chunks });
      return;
    }
    // The end of a hold of the button: letting go always counts, even while a line shows.
    if (type === 'hold' && !cmd.on) {
      hold(false, null, cmd.held ?? null);
      return;
    }
    if (busy) return;
    if (type === 'hold' || type === 'hands') {
      lastPress = state.tick;
      // The glow of a piece that a line named goes at the next press (#145).
      for (const e of query(state, 'untilPress')) removeEntity(state, e.id);
      // The scripts of the help wait while the child presses (#144: a help line took the place of
      // the line of a put).
      state.pressAt = state.tick;
    }
    if (type === 'hold') {
      hold(true, cmd.id ?? null);
      return;
    }
    // In a raid, a tap on Nghé is the charge only when Nghé is a tool of this raid.
    const charges = type === 'pet' && raidEnt()?.raid.tools.includes('nghe');
    // The pull of a drag on the hero, for the posts and the ring on the road (no shot), and a tap
    // on the hero that lets the stone of the pull of the button fly at once (#55).
    if (raidOn() && type === 'pullTo') {
      dragPull = Math.max(0, Math.min(raidEnt().raid.sling.max, Number(cmd.count) || 0));
      return;
    }
    if (raidOn() && type === 'fire') {
      fireSling();
      return;
    }
    if (raidOn() && (type === 'shoot' || type === 'pour' || charges)) {
      deed();
      if (type === 'shoot') {
        slingPull = null;
        dragPull = 0;
        shootFromWall(cmd.count);
      }
      else if (type === 'pour') order({ act: 'pour', source: cmd.source, x: cmd.x * 2, z: cmd.y * 2 });
      else order({ act: 'charge' });
      return;
    }
    if (type === 'tap') tap(cmd.target ?? {});
    // The finger let go of a thing that it pulled, or it pulled what is not for the hands (#241).
    else if (type === 'pull') {
      tapTick = state.tick;
      // A thing of an open work that stays at its place (the bellows, the standing bamboo): the pull is a touch on it.
      const fixed = getEntity(state, cmd.target?.thing)?.item;
      if (cmd.thing) handPull.drop(cmd.thing, cmd.at ?? null);
      else if (fixed && PULL_IS_TOUCH.has(fixed.kind) && !works.sits() && openTask(fixed.task)) tap(cmd.target);
      else touchSign(cmd.target ?? {});
    }
    else if (type === 'hands') press(cmd.id ?? null);
    // A wave: the child calls the person of the task (docs/MENTOR.md).
    else if (type === 'wave') {
      // In a raid and in a folk game the wave is there too (#99, rule 41).
      if (raidOn() && !raidEnt().raid.result) raidWave();
      else if (folk.wave()) return;
      else if (!mentoring.activeKey() && works.help('hand')) return;
      // Near Bà with an open riddle and no task: the clue, or on a later day the answer (#103).
      else if (!mentoring.activeKey() && riddles.wave()) return;
      // Near the person of a puzzle: the next hint (#104).
      else if (!mentoring.activeKey() && puzzles.wave()) return;
      // Near the open rice for Gióng: the help of the rice, also with an event of the day near (#129).
      else if (riceWave()) return;
      else if (showWay()) return;
      else mentoring.wave();
    }
    else if (type === 'jump') { if (folk.jump()) deed(); else jump(); }
    // The end of a press of the jump: a hop on the court of nhảy lò cò (a long press hops two squares).
    else if (type === 'jumpUp') folk.jumpUp(Number(cmd.held) || 0);
    else if (type === 'talkTo') walkToPerson(cmd.id);
    // In a raid the map only pauses: it says where the enemies are, and it has no travel.
    else if (type === 'travel') queue(() => openCommand(raidOn() ? { open: 'worldmap', pauseKey: data.raids.raids[raidEnt().raid.id].pauseKey ?? null } : { open: 'worldmap' }));
    else if (WORLD.has(type)) {
      // A tap on Nghé (a pet, with a heart) chooses her: next to the hero, the button shows the
      // ride, also with other things in reach (#60; not in a task, a raid, or a folk game).
      if (type === 'pet' && cmd.id && works.sits()) { touchSign({ pet: cmd.id }); return; }
      if (type === 'pet' && cmd.id) {
        if (hero()?.riding === cmd.id) offAsked = state.tick + Math.round(OFF_ASK / STEP);
        chosen = { id: cmd.id, along: null };
        riddles.tap(getEntity(state, cmd.id)?.position ?? null);
      }
      // A walk with the stick or the keys ends a walk of a tap.
      if (type === 'move' && cmd.strength) {
        arrivals.clear();
        starWork = null;
        chosen = null;
        pendingPress = null;
        deskBy = null; // the child goes to another desk
      }
      worldCommand(state, { id: 'hero', ...(type === 'move' ? steered(cmd) : cmd) });
    }
  }

  // The state as plain data: the map, the clock, the open screen, the kept entities (as in the
  // save), and the story state of the profile.
  function snapshot() {
    return structuredClone({
      map: map.id,
      minutes: state.clock.minutes,
      screen: screen?.screen ?? null,
      world: saveWorld(state),
      flags: profile.flags,
      inventory: profile.inventory,
      party: profile.party,
    });
  }

  // A target of a work with the drawn body of its entity, in blocks (bodyUnder in src/world/hit.js).
  function withBody(s) {
    const e = s.body ? getEntity(state, s.body) : null;
    if (!e?.look || !e.position || e.hidden) return { ...s, body: null };
    const { x, y = 0, z, facing = 0 } = e.position;
    return { ...s, body: { id: e.id, key: e.look, look: api.lookOf(e.look), x: x / 2, y: (y + (e.sits?.seat ?? 0)) / 2, z: z / 2, facing } };
  }

  const api = {
    start,
    startPlace,
    command,
    step,
    // The places of the open work at a mat that a finger can touch: [{ id, at (half blocks), r }], and the state of a
    // work for the tests and the plays.
    // The finger pulls from a thing of a work to a point of the ground (half blocks); null: the finger is up.
    workPull: (from, to) => works.drag(from, to),
    // The same in the open world: can the hand pull this thing, and where is the finger now (null: it goes back)?
    // The numbers on the mat of the teacher: one at each stick that lies there.
    matNumbers: () => matNumbers(state),
    canPull: (id) => !screen && !busy && handPull.can(id),
    pullTo: (id, p) => (p ? handPull.move(id, p) : handPull.back()),
    // The tools that are no things of a heap, but that the hand can pull now (the chalk, the straw rope); and where the act of a pull is.
    pullTools: () => (screen || busy ? [] : [CHALK, ROPE].filter((id) => handPull.can(id)).map((id) => getEntity(state, id))),
    pullPlace: (id) => handPull.place(id),
    pullTakers: (id) => handPull.takers(id).map((z) => ({ id: z.id, at: { ...nearestPoint(z, hero().position) }, rect: z.zone.rect ?? null, x: z.position.x, y: z.position.y, z: z.position.z })),
    workTargets: () => (screen || holding() ? [] : works.targets().map(withBody)),
    // What can take the thing that the finger pulls, and the place of a work at a point (for the tests).
    workTakers: (id) => (screen ? [] : works.takers(id).map(withBody)),
    workPlace: (id, p) => works.place(id, p),
    // What a child who knows the right place does now at the mat (the robots of #227).
    workHand: () => (screen ? null : works.hand()),
    workState: (id) => works.state(id),
    voiceIs: (on) => { voiceNow = Boolean(on); },
    sunset: () => stories.sunset(),
    workLights: () => [...works.lights(), ...stories.lights()],
    workSky: () => works.sky(),
    // What sounds at the open work (#222), and is this a great moment with no music: a scene of the legend, the growth
    // of Gióng, and his first words.
    workSounds: () => works.sounds(),
    // The dream that is the picture now (#225, #234), or null.
    workDream: () => works.dream(),
    festive: () => works.festive(),
    hush: () => Boolean(legend || growing || (screen?.screen === 'dialogue' && NO_MUSIC.has(screen.id))),
    raiding: () => raidOn(),
    // The folk game that goes on: { kind, phase, rounds, skill, call, count, court, hops }, or null.
    folk: () => folk.stateOf(),
    // The events since the last call.
    events: () => out.splice(0),
    // The events of the last start (the intro, the talks after a map change), also when the view
    // took them already.
    opening: () => [...opening],
    // Also send each event to fn (for example the runner of a story). Return a function that stops it.
    listen(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    snapshot,
    targetAt,
    holdToward,
    startTrial,
    startRaid,
    raidOn,
    syncSave,
    leave,
    calm,
    persons,
    heroCell,
    holding,
    middleOf,
    // Is a place of a task at a map point (cells)? With its pad (half blocks; ZONE_PAD when not
    // given): a tap there comes before a person. With no pad: a tap there comes before a thing that
    // only touches the finger with its pad (src/world/hit.js, #47).
    taskPlaceAt: (x, y, pad = ZONE_PAD) => Boolean(workZoneAt(x * 2, y * 2, pad)),
    // Does the target of a tap touch a thing that the open box names (#208)?
    touches: (target) => touches(target),
    taskPlaceIdAt: (x, y) => workZoneAt(x * 2, y * 2, 0)?.zone.id ?? null,
    // The turn of the view (radians), from the last command of the view.
    viewAz: () => viewAz,
    // The row of the open task of the fisher: { x, y, z, length, space } (half blocks), or null.
    line: () => {
      const z = trialZone('fisher') && !trialZone('fisher').zone.done ? zoneOf('line')?.zone : null;
      return z ? { x: z.x, y: z.y, z: z.z, length: z.length, space: z.space } : null;
    },
    // A task or a folk game goes on now: a tap on Nghé is a tap on what is under or behind Nghé.
    // Any open task counts (a trial, a station, or a work task such as the rice for Gióng).
    // The open task whose place the hero is at (#76), or 'puzzle' while a puzzle goes on near the
    // hero (#110).
    taskHere: () => starsOff(),
    // The open work that the hero is at, or null (the card of a new picture waits for its end, #207).
    workHere: () => workHere(),
    // The person of a small event who waits for the child (#197).
    waitingEvent,
    // The work leads the child to its place: after the talk of the staffs, the star of the clump
    // shows until the hero is at the clump (#187: "He said he would show me chop, but no chop.").
    // Does the child sit at the mat of a work now (src/works)?
    hears,
    // Is this a time when no word gets its explanation: a ceremony, or the time between a press and its answer (#236)?
    quietWords: () => Boolean(legend || stories.ending() || ((state.tick - lastPress) * STEP < WORD_WAIT && (works.sits() || taskHere() || raidOn()))),
    // Can the game ask for the language now (#236)? Never at a mat, in an evening with bà, or in a ceremony.
    calmAsk() {
      const ba = getEntity(state, 'npc:grandma');
      const evening = darkNow() && ba?.position && !ba.hidden && distHb(ba.position, hero().position) < BY_BA;
      return !(legend || stories.ending() || works.active() || raidOn() || profile.days?.eve || evening);
    },
    workSits: () => works.sits(),
    viewAngle: () => viewAz, // the turn of the view around the hero, as the view said last
    workOpen: () => works.active(), // the id of the work at a mat, also when the child stands beside it
    // The points that the camera shows of the mat where the child sits (half blocks), and the things on it (#228).
    matView: () => (works.frames() ? works.view() : stories.view()),
    matHas: (id) => works.owns(id),
    // The ground of a small event, for the test of all spots (#230).
    eventGround: () => eventGround,
    // The place at the mat of a work of Tết that the child left (map cells), or null (src/works).
    seatLeft: () => { const p = works.sits() ? null : works.seatLeft(); return p ? { x: p.x / 2, y: p.z / 2 } : null; },
    // The place of the plots of the planter now (map cells), when the child is so far away that the view
    // does not show them; or null. The second band of plots is behind the first one (#209: the child
    // heard "Cháu tìm ô ruộng", and saw no plot).
    farPlot: () => {
      const plots = getEntity(state, 'zone:trial-plant')?.zone.round?.anim ? [] : plotsOf(state);
      if (!plots.length || !hero()) return null;
      const at = plots.map((p) => getEntity(state, `zone:plant-edge-${p.pid}`)?.zone.rect).filter(Boolean).map((r) => ({ x: (r.x0 + r.x1) / 2, z: r.z0 + 1 }));
      const h = hero().position;
      const [best] = at.sort((a, b) => distHb(a, h) - distHb(b, h));
      return best && distHb(best, h) > PLOT_FAR ? { x: best.x / 2, y: best.z / 2 } : null;
    },
    workLead: () => {
      const tz = trialZone('staffs');
      const h = hero()?.position;
      return Boolean(tz && !tz.zone.done && tz.zone.clump && h && distHb(h, tz.zone.clump) > CLUMP_NEAR);
    },
    inTask: () => Boolean(mentoring.activeKey() || playing() || query(state, 'zone').some((z) => z.zone.rule === 'trial' && !z.zone.done)),
    // Is a map point (cells) on the gap of an open bridge (a tap there is work, not a pet of Nghé)?
    openSpanAt: (x, y) => bridgeOpen() && Boolean(spanAt(Math.floor(x), Math.floor(y))),
    // Is a thing on a place that is a heap of the work now (the mat of the share of grade 4, #116)?
    // A tap next to it chooses it while the hands are empty.
    nearTake: (id) => shareMat(getEntity(state, id)),
    // Is a thing a thing of a task that is open now (a tap on it is work, not a pet of Nghé, #87)?
    openThing(id) {
      const item = getEntity(state, id)?.item;
      // A thing of a puzzle is work too (#104: a tap on a pot at the well was a pet of Nghé).
      if (String(item?.kind).startsWith('pz')) return true;
      const task = item?.task;
      if (!task) return false;
      if (task.startsWith('trial-')) return openTask(task);
      if (task === 'bridge') return bridgeOpen() && !getEntity(state, 'zone:bridge-gap')?.zone.set;
      if (task === 'raid') return raidOn();
      return true;
    },
    // The work in view now (the last event workView while its task goes on), or null.
    work: () => signsView(healerView(workNow())) ?? callingView(),
    // The figures that draw pale and see-through: they stand in front of the work (#147).
    seeThrough: () => seeIds,
    // The figures that show through what covers them as an outline: a post behind a soldier (#186).
    showThrough: () => throughIds,
    // A riddle goes on near the hero (for the robot child, tools/robot).
    // The scene of the legend now (#195), or null: { id, t, line (the key of the line), view (points) }.
    // The helper that the child asks in the row of the calling (#198), or null.
    calling: () => (callingOpen() ? call : null),
    legend: () => (legend ? { id: legend.scene.id, t: legend.t, line: legend.line, view: legend.view, light: legend.light ?? null, stars: legend.stars ?? null, close: legend.scene.close ?? null } : null),
    trapCount: () => trapPull?.posts ?? 0, // the presses of the count of the trap now (for the robot child)
    puzzleHere: () => puzzles.here(),
    // The last tap: the id of its target (an entity), or null (#47).
    chosen: () => chosen?.id ?? null,
    // The person of the open work (an entity id), or null: a tap on this person asks for help (#9).
    helper: () => mentoring.personOf(mentoring.activeKey()),
    // The look of a key of the world, as the view draws it (the bodies of a tap, src/world/hit.js).
    lookOf: (key) => lookOfKey(key, data.figures.figures, map.looks),
    // The place of a task that a tap at a map point (cells) chooses: its id, or null.
    taskPlace: (x, y) => workZoneAt(x * 2, y * 2)?.id ?? null,
    // All that the action button can act on now, with the distance of each (for tests and the
    // debug panel): [{ act, icon, target, d, rank }].
    targets: () => (screen || busy ? [] : candidates().map((c) => ({ act: c.act, icon: c.icon, target: c.target, at: c.at ?? null, d: Math.round(c.d * 10) / 10, rank: c.rank }))),
    // The act of the action button now (#68): { id, act, icon, target, hold, ghost, spot, walk } or
    // null. The view draws it and sends its id with a press. walk: the act comes at the end of the
    // walk to the tapped thing.
    action() {
      const b = button();
      const a = b.show ?? b.a;
      if (!a) return null;
      const zone = getEntity(state, a.target)?.zone;
      // task: the work of the act (for the robot child, tools/robot: the button offers only the
      // work that is open, #183).
      return { id: b.id, act: a.act, icon: a.icon, target: a.target, keys: a.keys ?? [a.target], hold: Boolean(a.hold), ghost: a.ghost ?? null, spot: zone && zone.rule !== 'span' ? spotOf(zone) : null, walk: b.deferred || Boolean(b.a?.go), task: taskOfCandidate(a) };
    },
    // The place of a task under a map point (cells), or null: a tap there chooses the place. work:<id> is the mat where
    // the hero sits: a tap beside its things chooses nothing, and the hero stays.
    placeAt: (x, y) => workZoneAt(x * 2, y * 2)?.id ?? (works.sits() && works.covers({ x: x * 2, z: y * 2 }) ? `work:${works.active()}` : null),
    // The look of the thing in the hands of the hero (a small picture of it on the action button,
    // #43), or null when the hands are empty.
    carried() {
      return hero()?.carry ?? null;
    },
    // The picture of a thing on the action button: the thing in the hands, the thing that a press
    // takes and puts in one move (#108: the child did not know which herb the press moved), or the
    // thing of an act (the thing in the boat of the ferry, #110).
    buttonThing() {
      const a = hero()?.carry ? null : button()?.show ?? null;
      return hero()?.carry ?? a?.thing ?? (a?.icon === 'hand-move' ? a.ghost?.look : a?.icon === 'hand-pick' ? getEntity(state, a.target)?.look : null) ?? null;
    },
    get state() { return state; },
    get map() { return map; },
    get tileMap() { return tileMap; },
    get triggers() { return triggers; },
    get env() { return env; },
    get terrain() { return terrain; },
    // The live chunks around the hero (keys).
    get live() { return [...live]; },
    get screen() { return screen?.screen ?? null; },
    get busy() { return busy; },
    get profile() { return profile; },
    // The task with a mentor that the hero works on now (the view shows the wave), or null.
    get mentorTask() { return mentoring.activeKey(); },
    // A wave has an answer now: a task, a raid, or a folk game (#99).
    get canWave() { return Boolean(mentoring.activeKey() || asksWay() || (raidOn() && !raidEnt().raid.result) || playing() || riddles.canWave() || puzzles.canWave() || riceNear()); },
    // The puzzles of the day (#104).
    puzzles,
    // The activities of Xóm Ruộng, and the place of a person of a job of the day (#205).
    hamlet,
    jobSpot: (entity) => jobSpot(entity),
    // The riddles and the trick questions (#103).
    riddles,
    // The persons of the stations of a practice of a whole place (#37): the view puts a star over each.
    stations: () => [...stations()],
    workCount,
    // The person who takes the sacks that the hero holds (the rest of a share), or null (#141).
    giftTo: () => giftTo(),
    // The goal of the part of a work now (the forge of the iron horse, #140), or null: the goal bar
    // shows it in place of the goal of the step.
    workGoal: () => workGoal(),
    // The rest until the morning (#155): { rest, raid, night } when the star is on a place of rest,
    // else null; the place of rest (map cells), and the line of its star.
    restNow: () => restNow(),
    restSpot: () => restSpot(),
    restLine: () => restLine(restNow()),
    ahead: () => stories.ahead(),
    // The pull of the slingshot with the big button now (steps), or 0 (#50).
    raidPull: () => pullCount(),
    // The mentor of a task (for the tests and the debug panel).
    mentorOf: (key) => mentoring.stateOf(key),
    // The practice of the visit (a copy), or null.
    get practice() { return practice ? { ...practice } : null; },
    // The data of the game (for the stories: the looks of the portraits).
    get data() { return data; },
  };
  return api;
}

// The minute of the next dawn after a minute of the game clock (the middle of the dawn of the day
// data, 06:00).
export function nextDawn(minutes, dawnHour = 6) {
  const day = Math.floor(minutes / 1440) * 1440 + dawnHour * 60;
  return day > minutes ? day : day + 1440;
}

// The place next to the door of a trigger zone (the gate of Văn Miếu): where the hero stands
// after the screen of the door. { map, at } or null.
export function doorOf(data, id) {
  for (const r of data.world.regions) {
    const door = r.maps.length ? data.world.map(r.id)?.layers.triggers.find((z) => z.id === id) : null;
    if (door) return { map: r.id, at: { x: door.x + door.w + 1.5, y: door.y + door.h / 2 } };
  }
  return null;
}

// The middle of a thing that lies along its facing from its position (half blocks).
export function middleOf(e) {
  if (e.item.kind === 'culm' || e.item.kind === 'stump') return { x: e.position.x, z: e.position.z };
  return {
    x: e.position.x + Math.sin(e.position.facing ?? 0) * e.item.size / 2,
    z: e.position.z + Math.cos(e.position.facing ?? 0) * e.item.size / 2,
  };
}

// The distance from a point to the line of a thing, and how far along the thing the nearest
// point is (half blocks, whole numbers).
function segment(p, e) {
  const q = e.position;
  const end = { x: q.x + Math.sin(q.facing ?? 0) * e.item.size, z: q.z + Math.cos(q.facing ?? 0) * e.item.size };
  const dx = end.x - q.x;
  const dz = end.z - q.z;
  const k = Math.max(0, Math.min(1, ((p.x - q.x) * dx + (p.z - q.z) * dz) / (dx * dx + dz * dz || 1)));
  return { d: Math.hypot(p.x - (q.x + dx * k), p.z - (q.z + dz * k)), along: Math.round(k * e.item.size) };
}

// The nearest free cell to a point (the point itself when it is free), or null.
export function freeSpot(tileMap, p) {
  if (!p || !Number.isFinite(p.x) || !Number.isFinite(p.y)) return null;
  const tx = Math.floor(p.x);
  const ty = Math.floor(p.y);
  if (tileMap.inside(tx, ty) && !tileMap.isBlocked(tx, ty)) return { x: p.x, y: p.y };
  for (let r = 1; r < 8; r++) {
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
        const x = tx + dx;
        const y = ty + dy;
        if (tileMap.inside(x, y) && !tileMap.isBlocked(x, y)) return { x: x + 0.5, y: y + 0.5 };
      }
    }
  }
  return null;
}

// The place of a hero after a load: the place itself when the hero can walk away from it, or the
// middle of the nearest cell with a way out (OPEN_CELLS cells that a walk reaches). Null when there
// is none within OPEN_FAR cells.
const OPEN_CELLS = 40;
const OPEN_FAR = 24;
export function openSpot(tileMap, p) {
  if (!p || !Number.isFinite(p.x) || !Number.isFinite(p.y)) return null;
  const small = new Set(); // cells of a place with no way out
  const wayOut = (x0, y0) => {
    if (!tileMap.inside(x0, y0) || !tileMap.walkable(x0, y0) || small.has(`${x0},${y0}`)) return false;
    const seen = new Set([`${x0},${y0}`]);
    const todo = [[x0, y0]];
    while (todo.length) {
      const [cx, cy] = todo.shift();
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const x = cx + dx;
        const y = cy + dy;
        if (seen.has(`${x},${y}`) || !tileMap.inside(x, y) || !tileMap.walkable(x, y)) continue;
        seen.add(`${x},${y}`);
        if (seen.size >= OPEN_CELLS) return true;
        todo.push([x, y]);
      }
    }
    for (const k of seen) small.add(k);
    return false;
  };
  const tx = Math.floor(p.x);
  const ty = Math.floor(p.y);
  if (wayOut(tx, ty)) return { x: p.x, y: p.y };
  for (let r = 1; r <= OPEN_FAR; r++) {
    const ring = [];
    for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (Math.max(Math.abs(dx), Math.abs(dy)) === r) ring.push([dx, dy]);
    ring.sort((a, b) => Math.hypot(...a) - Math.hypot(...b));
    for (const [dx, dy] of ring) if (wayOut(tx + dx, ty + dy)) return { x: tx + dx + 0.5, y: ty + dy + 0.5 };
  }
  return null;
}
