// The village scene: a thin view over the session of the village (src/core/session.js). The
// session owns the world state and the story logic; this file draws the state, turns the input
// into commands, and reacts to the events: the dialogue box, the screens, the sounds, the HUD,
// and the marks over the world.
import { goalOfNow } from '../core/daywork.js';
import { storyStars, sideSigns } from '../core/stars.js';
import { starLine } from '../core/quests.js';
import { conditionState } from '../core/game.js';
import { edgeMarker } from '../core/hit.js';
import { portraitCanvas, heroLookOf, speakerLookOf, prerender, portraitStats } from './portraits.js';
import { keysToScreenDir, stickToScreenDir, screenToMap } from '../core/world/move.js';
import { getEntity, query } from '../core/world/state.js';
import { basketOf, counterLine, counterShows } from '../core/items.js';
import { levelOf } from '../core/growth.js';
import { MINI, VILLAGE, toMini, miniKind, onMini, villageMapItems } from '../world/minimap.js';
import { C } from '../render/palette.js';
import { STEP } from '../core/world/step.js';
import { nearGround, underVoice } from '../core/soundplaces.js';
import { gustsAt, windyOn, dayIndex, mealAt, isTet, rareOn, starOn, puddlesAt } from '../core/world/ambient.js';
import { rainOf } from '../core/world/systems/sky.js';
import { framePoints } from '../core/world/raids.js';
import { createSession, middleOf } from '../core/session.js';
import { createHearing } from '../core/hearing.js';
import { LINE_LIFE, lineLife, linesAfter, nearHero as talksNear } from '../core/lines.js';
import { placeStar, ownerSpot, arrowBox, spreadArrow, placeBubble, placeClear, starBox, edgeFew, STAR, AWAY_LIFE } from '../world/marks.js';
import { practiceStart, activityOf } from '../core/practice.js';
import { createTerrain, columnTop, CHUNK } from '../world/terrain.js';
import { WATER_KINDS } from '../world/chunks.js';
import { workBoxes, workTurn, stillTurn, BUILDINGS, heroCovered, coveredPart, heroWindow, WINDOW_WAIT } from '../world/fade.js';
import { createTurns, createStill, stickAngle } from '../world/turns.js';
import { taskPools, duskRgb, eveningWash } from '../world/light.js';
import { VIEW, SAFE, TALK_SAFE, viewSize, inView, frameWork, matFrame, leadHolds, mmOf } from '../world/view.js';
import { createTapCount } from '../core/taps.js';
import { extentOf, heightOf } from '../world/tetthings.js';
import { veil } from '../world/dreamsky.js';
import { heroLook, lookOfKey as lookFor, printFraming } from '../world/figures.js';
import { tapTarget, matFinger, matPoint, fingerWay, dropOver, plotStakes, onBody, thingUnder, toolUnder, askingChild, bodiesOf, raidUnder, animalOf } from '../world/hit.js';
import { h, img, button, putText, shownText } from './dom.js';
import { t, tn, setSpeech, lang, otherLang, setFractionTask } from './i18n.js';
import { speechTable, speechWay } from '../core/speech.js';
import { wayOf, hearTouch } from '../core/playdiary.js';
import { askToStay } from './keep.js';
import { createPace, PICTURES } from '../core/pace.js';
import { getMeta, setMeta } from './storage.js';
import { speak, speakText, speaking, reading, stop as stopVoice } from './speak.js';
import { bubbleLine, createVoiceQueue, ofCard, yieldsToTalk, placeLine, doneBy, wayLine } from '../core/bubblevoice.js';
import { cardStep, cardSpot } from '../core/printcard.js';
import { voiceOf } from '../core/voices.js';
import { namesOf } from '../core/naming.js';
import { createDialogueBox, KEEP_BOX, glossLine, wordGloss, otherOnce, otherLineOn, FACE_FIRST, FACE_PACE } from './dialogue.js';
import { printOf } from './notebook.js';
import { modals } from './registry.js';
import { createRaidView } from './raid.js';
import { createStream } from './stream.js';
import { landStore } from './landstore.js';
import { formatTimes } from '../core/loading.js';
import { keyAct } from '../core/keys.js';

const STICK_R = 56; // the radius of the virtual stick, in screen pixels
// The color of the dusk wash at full night: the hue of indigo (#2f4668) in the palette.
const DUSK = Object.freeze({ hue: 215, saturation: 45, lightness: 42 });
const WARM_MS = 40; // the time to build near chunks in each frame of the loading screen
const WARM_WAIT_MS = 6000; // after this time, the near land that did not come is made at once
const HOLD_MS = 220; // a press this long is a hold (walk toward the finger), not a tap

// three.js and the drawing code load only when the village opens, so that the other screens
// work without them. The terrain of a map takes some time to make: keep it for the next visit.
let drawing = null;
const terrains = new Map();
const worlds = new Map();
const streams = new Map(); // the streams of the land (src/ui/stream.js), by the key of the map

async function loadDrawing() {
  drawing ??= Promise.all([import('../render/voxel.js'), import('../render/figure3d.js'), import('../render/ambient3d.js'), import('../render/folk3d.js')])
    .then(([voxel, figure, ambient, folk]) => ({ ...voxel, ...figure, ...ambient, ...folk }))
    .catch((e) => {
      drawing = null;
      throw e;
    });
  return drawing;
}

// A shooting star crosses the sky in this many game minutes (about two seconds of play).
const STAR_MINUTES = 6;

// The terrain of a map, made once for a map and its seed (its pages are pure; a new session loads
// the changes of its save into it).
export function terrainOf(map, tileTypes, tileMap, blocks = null) {
  const key = map.key ?? map.id;
  if (!terrains.has(key)) {
    for (const k of terrains.keys()) if (k.startsWith(`${map.id}:`)) terrains.delete(k);
    terrains.set(key, createTerrain(map, tileTypes, tileMap, blocks));
  }
  return terrains.get(key);
}

// A clear message when the device cannot draw the world.
function noWorld(ctx) {
  ctx.endLoading();
  const box = h('div', { class: 'screen no-webgl' }, [
    h('div', { class: 'panel' }, [
      h('p', { text: t('ui.webgl.missing') }),
      button(t('ui.menu'), () => ctx.openMenu(), { cls: 'btn big' }),
    ]),
  ]);
  ctx.ui.append(box);
  return { unmount() { box.remove(); }, api: null };
}

// A new session of the village for the profile of the game.
export function villageSession(ctx) {
  return createSession({
    data: ctx.data,
    profile: ctx.profile,
    learner: () => ctx.learner,
    log: (kind, fields) => ctx.log(kind, fields),
    save: (reason) => ctx.save(reason),
    terrainOf: (map, tileMap) => terrainOf(map, ctx.data.tiles.types, tileMap, ctx.data.blocks),
    switches: ctx.experiments?.switches ?? null,
  });
}

// Load the height tiles of the land tiles around a cell of a map on the plane (5 x 5 land tiles,
// as the stream asks for them: src/ui/stream.js).
async function loadHeightsNear(data, map, x, y) {
  if (!map.land?.needs || !data.moreHeights) return;
  const tx = Math.floor(x / 64);
  const tz = Math.floor(y / 64);
  const names = new Set();
  for (let dz = -2; dz <= 2; dz++) for (let dx = -2; dx <= 2; dx++) for (const n of map.land.needs(tx + dx, tz + dz)) if (!data.heights.has(n)) names.add(n);
  if (names.size) await data.moreHeights([...names]);
}

// The stream of the land of a map (one map at a time).
function streamOf(map, data) {
  if (!streams.has(map.key)) {
    for (const [k, st] of streams) {
      st.dispose();
      streams.delete(k);
    }
    streams.set(map.key, createStream(map, data, { store: landStore() }));
  }
  return streams.get(map.key);
}

// params: map, at, facing, after (talks after the start), arrive (the map name shows; name: false for a child who was in the village), session (a
// session that already started, after an exit to this map), and practice (the activity of a
// practice link: the visit starts at its place, src/core/practice.js).
export async function mountVillage(ctx, params = {}) {
  const { data, profile } = ctx;
  const canvas = ctx.voxel;
  // The loading screen (src/ui/loading.js) shows the steps of the load; each step lets one frame
  // draw the screen before it goes on.
  const loading = ctx.loading ?? null;
  const nextFrame = () => new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0)));
  const next = async (step) => {
    if (!loading) return;
    loading.report(step);
    await nextFrame();
  };

  // The drawing code loads from the start, at the same time as the data and the land (#36).
  const drawingCode = loadDrawing();
  drawingCode.catch(() => {});
  const session = params.session ?? villageSession(ctx);
  let begin = null; // the start of the session, after the land around the hero is made
  if (!params.session) {
    // A visit from a practice link: the place, the clock, and the practice of the activity.
    const visit = params.practice ? practiceStart(data, profile, params.practice) : null;
    if (visit) ctx.practiceId = params.practice.id;
    const mapId = visit?.map ?? params.map ?? null;
    const at = visit?.at ?? params.at;
    // The height tiles of the land around the start come first (the land of a tile waits for them).
    const where = session.startPlace(mapId, { at });
    // The land of the first view: the tiles that the device keeps come at once; the workers make
    // the others (each one loads its height tiles first) while the drawing code loads.
    streamOf(where.map, data).update(where.x, where.y);
    await next('heights');
    await loadHeightsNear(data, where.map, where.x, where.y);
    begin = { mapId, where, opts: { at, facing: params.facing, after: params.after, ...(visit ? { clock: visit.clock, practice: visit.practice } : {}) } };
  }

  let D;
  try {
    await next('code');
    D = await drawingCode;
  } catch (e) {
    console.error('The drawing code did not load', e);
    return noWorld(ctx);
  }
  if (!D.hasWebGL()) return noWorld(ctx);

  if (begin) {
    // The land tiles of the first view around the hero, from the store of the device or from the
    // workers (the rest of the ring comes after the first frame); land that does not come in time
    // (no worker, no height tiles offline) is made at once by the start of the session.
    if (loading) {
      const stream = streamOf(begin.where.map, data);
      const t0 = performance.now();
      for (;;) {
        stream.update(begin.where.x, begin.where.y);
        const n = stream.firstView(begin.where.x, begin.where.y);
        loading.report('land', n.ready / n.total);
        if (n.ready === n.total || performance.now() - t0 > WARM_WAIT_MS) break;
        await nextFrame();
      }
    }
    await next('world');
    session.start(begin.mapId, begin.opts);
  }
  canvas.hidden = false;
  const mapData = session.map;
  const tileMap = session.tileMap;
  const terrain = session.terrain;
  // The people of the region speak the words of its way (data/world/speech.json, #39).
  setSpeech(speechTable(data.speech, speechWay(data.regions, session.map.region)));
  const state = session.state;
  const hearing = createHearing();
  // The sounds of the world that played, for the phone play (tools/phone-play.mjs).
  const soundsHeard = [];
  // One view for each map, made once for its terrain. The far land and the mist fade into the
  // paper (mistAt: 0 in the land of the era, 1 deep in the mist).
  const fadeCells = mapData.mist?.fade ?? 12;
  // The land around the hero is made in the workers before the hero and the view need it.
  const stream = streamOf(mapData, data);
  if (worlds.get(mapData.id)?.terrain !== terrain) {
    worlds.get(mapData.id)?.view.dispose();
    worlds.set(mapData.id, { terrain, view: D.createVoxelWorld(canvas, terrain, {
      ready: (cx, cz) => stream.ready(cx * CHUNK - 10, cz * CHUNK - 10, cx * CHUNK + CHUNK + 10, cz * CHUNK + CHUNK + 10),
      mistAt: (x, z) => Math.min(1, (session.tileMap.mistAt?.(Math.floor(x), Math.floor(z)) ?? 0) / fadeCells),
      waterAt: (x, z) => WATER_KINDS[session.tileMap.type(Math.floor(x), Math.floor(z))] ?? null,
    }) });
  }
  const view = worlds.get(mapData.id).view;
  const looks = data.figures.figures;
  // The portraits of the hero, Nghé, and the people of this map, before any dialogue opens (after
  // the loading screen, so that they do not take the frames of the load).
  // The happy faces of the people of the trials and the cards of their callings come with the done
  // talk, at the same time (#67: the face of the fisher was empty in his last talk on a phone), and
  // the small faces of the five people come with the talk of the elder: draw them before too.
  const trialPeople = (data.trials?.trials ?? []).filter((x) => x.npc).map((x) => x.npc);
  const prerenderAll = () => prerender(ctx, [
    { look: heroLookOf(ctx), size: 44 },
    ...['hero', 'nghe', ...mapData.npcs.map((n) => n.id)].map((id) => ({ look: speakerLookOf(ctx, id), size: 96 })),
    ...trialPeople.flatMap((id) => [{ look: speakerLookOf(ctx, id), mood: 'happy', size: 96 }, { look: speakerLookOf(ctx, id), size: 44 }]),
    ...(data.callings?.callings ?? []).map((c) => ({ look: data.figures.figures[c.look], framing: 'full', size: 64 })),
  ]);
  if (!loading) prerenderAll();
  // The world at rest: the smoke of the kitchens, the steam of the rice pot, the incense of the đình,
  // butterflies, a dragonfly, and a fish at the ford (src/render/ambient3d.js).
  const places = session.env.places;
  // The things near the hero (the pages change as the hero walks: the lists come again then).
  const nearHero = (list, x = (o) => o.x, z = (o) => o.z) => {
    const h = getEntity(state, 'hero')?.position;
    return h ? list.filter((o) => Math.abs(x(o) - h.x / 2) < CHUNK * 3 && Math.abs(z(o) - h.z / 2) < CHUNK * 3) : list;
  };
  let near = null;
  let nearVersion = -1;
  const nearby = () => {
    const h = getEntity(state, 'hero')?.position;
    const at = `${terrain.version}:${Math.floor((h?.x ?? 0) / 2 / CHUNK)},${Math.floor((h?.z ?? 0) / 2 / CHUNK)}`;
    if (at !== nearVersion) {
      nearVersion = at;
      const objWorld = (kinds) => terrain.objects.filter((o) => kinds.includes(o.kind) && !o.gone).map((o) => terrain.boxOf(o));
      near = {
        // The smoke comes out at the ridge of the roof, a little off its middle (fine units in the roof).
        kitchens: nearHero(terrain.roofs
          .filter((r) => terrain.objects.some((o) => o.who === r.who && ['house', 'giong-house', 'hut'].includes(o.kind)))
          .map((r) => ({ x: (r.x0 + r.x1) / 4 + 0.8, y: (r.y + r.ridgeH) / 2 + 0.2, z: (r.z0 + r.z1) / 4, who: r.who }))),
        incense: objWorld(['dinh']).map((b) => ({ x: (b.x0 + b.x1) / 2, y: b.y0 + 4.3, z: b.z1 - 3 })),
        flowers: nearHero(terrain.flowers),
        paddies: nearHero(terrain.paddies),
        fords: nearHero(terrain.water.filter((w) => w.ford)),
        buds: nearHero(terrain.smooth.filter((c) => c.kind === 'banana').map((c) => ({ x: c.x + 0.4, y: c.y - 1, z: c.z + 0.4 }))),
        crowns: nearHero(terrain.smooth.filter((c) => c.kind === 'crown').map((c) => ({ x: c.x, y: c.y, z: c.z, r: c.r, who: c.who }))),
      };
    }
    return near;
  };
  // The lines of the court of nhảy lò cò and the rope of nhảy dây (src/render/folk3d.js).
  const folkLayer = D.createFolkLayer(view.scene);
  const motes = D.createAmbient(view.scene, {
    // While the view is on a mat, no smoke of a roof stands before the things of the mat.
    get kitchens() { return session.matView() ? [] : nearby().kitchens; },
    pots: places['giong-pot'] ? [{ x: places['giong-pot'].x / 2 + 0.5, y: places['giong-pot'].y / 2 + 1.1, z: places['giong-pot'].z / 2 + 0.6 }] : [],
    get incense() { return nearby().incense; },
    get flowers() { return nearby().flowers; },
    get paddies() { return nearby().paddies; },
    get fords() { return nearby().fords; },
    // The small joys of the view: the pot of bánh chưng at Tết, the doors of the houses (couplets),
    // and the crowns of the trees (peach blossoms).
    tetPots: state.entities.filter((e) => e.kind === 'banh-chung').map((e) => ({ x: e.position.x / 2, y: e.position.y / 2 + 2.2, z: e.position.z / 2 })),
    get doors() { return nearHero(Object.values(session.env.homes).map((w) => ({ x: w.door.x / 2, y: w.door.y / 2, z: w.door.z / 2 }))); },
    get crowns() { return nearby().crowns; },
    get buds() { return nearby().buds; },
  });
  // A villager of a generated hamlet has a look from parts in the map (by its id).
  // A thing in the hands has the look of the thing itself (src/world/carry.js).
  const lookOfKey = (key) => lookFor(key, looks, mapData.looks);
  const figures = D.createFigureLayer(view.scene, (key, carry) => ({ ...(key === 'hero' ? heroLook(profile.hero, data.figures.hero) : lookOfKey(key)), ...(carry ? { item: carry, carried: lookOfKey(carry), carryRules: data.figures.carry } : {}) }), { camera: view.camera, zoom: () => view.state.level, mistAt: (x, z) => Math.min(1, (session.tileMap.mistAt?.(Math.floor(x), Math.floor(z)) ?? 0) / fadeCells) });

  // The height of the ground under a map point (world units).
  const groundY = (x, y) => columnTop(tileMap.heightAt(Math.floor(x), Math.floor(y)));
  const hero = () => getEntity(state, 'hero');
  const heroCell = () => session.heroCell();
  const persons = () => session.persons();
  const send = (cmd) => {
    session.command(cmd);
    flush();
  };
  // A touch of the world for the play diary (#204, src/core/playdiary.js), with what it changed at once.
  // What comes later (the walk, the act of the hands) goes to the diary from handle and from frameBody.
  function touched(kind, fields, id, act) {
    const { diary } = ctx;
    const r = diary?.touch(kind, fields, id, hero()?.route ?? null) ?? null;
    session.command(act);
    const events = session.events();
    if (r) hearTouch(diary, r, events);
    for (const ev of events) handle(ev);
    return r;
  }

  let tapFx = null;
  let busy = session.busy; // true while a dialogue or a panel is open
  // A line of a talk that names the round marks with a face (#77: "hình tròn có mặt người"): while
  // it shows, the marks show over the talk and pulse, so that the child sees what the words name.
  let marksLine = false;
  let facePulse = null; // { list (the people of the line), t0 }
  let boxLine = null; // the line that the talk box shows now (#82: a change of the language shows it again)
  let brightGhost = null; // the ghost of the act of the button that shows over the bodies (#80)
  let alive = true;
  ctx.syncWorld = session.syncSave;

  // HUD
  const hud = h('div', { class: 'hud' });
  const goalBtn = h('button', { class: 'goal', type: 'button' });
  const counts = h('div', { class: 'counts' });
  // The counter of rice shows the basket of the household; the other goods of the basket fly to it.
  const BASKET = data.items.basket?.[0] ?? null;
  const slotOf = (item) => (data.items.basket?.includes(item) ? BASKET : item);
  // The bamboo of the hero (#8): one section for each hero level, and a shoot on top that grows
  // with the experience of the level (src/core/growth.js).
  const bamboo = h('span', { class: 'hud-bamboo', 'aria-hidden': 'true' });
  const heroFace = h('button', { class: 'hud-hero', type: 'button', 'aria-label': t('ui.notebook') }, [
    h('span', { class: 'mini-portrait' }, [portraitCanvas(ctx, heroLookOf(ctx), { size: 44 })]),
    bamboo,
    h('span', { class: 'hud-name', text: profile.hero.name }),
  ]);
  function drawBamboo(grew = false, added = false) {
    const g = levelOf(profile.growth?.xp ?? 0);
    const key = `${g.level}:${Math.round((g.into / g.need) * 8)}`;
    if (bamboo.dataset.key === key && !grew && !added) return;
    bamboo.dataset.key = key;
    const size = Math.max(5, Math.min(14, Math.floor(42 / (g.level + 1))));
    bamboo.style.setProperty('--section', `${size}px`);
    const sections = Array.from({ length: g.level }, (_, i) => h('i', { class: grew && i === g.level - 1 ? 'grew' : '' }));
    // New experience: the shoot shines for a moment, so that the child sees that it grew.
    const shoot = h('i', { class: added && !grew ? 'shoot sprout' : 'shoot' });
    shoot.style.height = `${Math.max(4, Math.round(size * (g.into / g.need)))}px`;
    bamboo.replaceChildren(...sections, shoot);
  }
  drawBamboo();
  // The portrait opens the notebook (#180: a tap on the face walked the hero to grandma behind it,
  // and a card came); a touch on it never goes through to the world.
  heroFace.addEventListener('click', (e) => {
    e.stopPropagation();
    if (busy) return;
    ctx.log('action', { kind: 'notebook' });
    modals.notebook?.(ctx);
  });
  for (const type of ['pointerdown', 'pointerup', 'touchstart']) heroFace.addEventListener(type, (e) => e.stopPropagation());
  const menuBtn = button(null, () => { ctx.log('action', { kind: 'menu' }); ctx.openMenu(); }, { cls: 'icon-btn', icon: 'ui/menu', aria: t('ui.menu') });
  // The country map. The world waits while it is open.
  const mapBtn = button(null, () => {
    ctx.log('action', { kind: 'travel' });
    if (!busy) send({ type: 'travel' });
  }, { cls: 'icon-btn map-btn', icon: 'ui/map', aria: t('ui.worldmap') });
  hud.append(heroFace, goalBtn, counts, mapBtn, menuBtn);
  // Buttons that turn the view in steps of 90°.
  const turnLeft = h('button', { class: 'turn-btn', type: 'button', 'aria-label': t('ui.turn.left'), title: t('ui.turn.left'), text: '⟲' });
  const turnRight = h('button', { class: 'turn-btn', type: 'button', 'aria-label': t('ui.turn.right'), title: t('ui.turn.right'), text: '⟳' });
  // A turn of the child: the view that the child chose stays (#75, src/world/turns.js).
  const handTurnTo = (n) => {
    if (session.matView()) return; // the view of a mat does not turn (#230)
    viewTurns.hand(gameMs());
    view.turn(n);
    ctx.diary?.did('turn');
  };
  turnLeft.addEventListener('click', () => handTurnTo(-1));
  turnRight.addEventListener('click', () => handTurnTo(1));
  // The wave: the child calls the person of the task near the hero (docs/MENTOR.md). It shows only
  // at a task with a mentor.
  const waveBtn = h('button', { class: 'turn-btn wave-btn', type: 'button', hidden: true, 'aria-label': t('ui.wave'), title: t('ui.wave') }, [img('ui/wave', 'btn-icon')]);
  // The hand is never a touch of the world (#217): it goes away when nobody can come, and a finger on its way to it
  // chose the pale planks under it as a guess. Its place keeps the finger for a moment.
  const HAND_KEEP = 1500; // milliseconds
  let handSeen = null; // { t, r }: the last time that the hand showed, and its place
  const onHand = (p) => Boolean(handSeen && performance.now() - handSeen.t < HAND_KEEP && p.x >= handSeen.r.left && p.x <= handSeen.r.right && p.y >= handSeen.r.top && p.y <= handSeen.r.bottom);
  waveBtn.addEventListener('click', () => {
    send({ type: 'wave' });
    ctx.diary?.did('wave');
  });
  // The jump (src/core/world/jump.js): a round button at the bottom right, and Space (or J).
  const jumpBtn = h('button', { class: 'turn-btn jump-btn', type: 'button', 'aria-label': t('ui.jump'), title: t('ui.jump') }, [img('ui/jump', 'btn-icon')]);
  // A press jumps at once; its end tells the length of the press (on the court of nhảy lò cò a long
  // press hops two squares, over the shard). The length is the time between the two events of the
  // touch (event.timeStamp), not the time of the handlers (#81: in a slow frame a short tap read as
  // a long press).
  let jumpDown = null;
  jumpBtn.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    jumpDown = e.timeStamp;
    send({ type: 'jump' });
    ctx.diary?.did('jump');
  });
  const jumpEnd = (e) => {
    if (jumpDown === null) return;
    send({ type: 'jumpUp', held: Math.max(0, (e?.timeStamp ?? performance.now()) - jumpDown) / 1000 });
    jumpDown = null;
  };
  for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) jumpBtn.addEventListener(ev, jumpEnd);
  // The action button (docs/TASKS.md): the hands, and the finish of a task in reach, as E. It
  // shows a picture of what it will do now, and it is dim when there is nothing to do. While the
  // jar of feed is in reach, the button pours as long as the finger stays on it.
  const actIcon = img('ui/hand-pick', 'btn-icon');
  // The thing in the hands: a small picture of it in the corner of the button (#43), so that the
  // child sees what the hero carries also when the hero is small on a phone.
  const actThing = h('span', { class: 'act-thing', hidden: true });
  const actBtn = h('button', { class: 'turn-btn act-btn dim', type: 'button', 'aria-label': t('ui.action'), title: t('ui.action') }, [actIcon, actThing]);
  let actCarry = null;
  let actNow = null;
  let actHold = false;
  // After a talk box closes, the big button takes no press for a moment: the arrow of the box is
  // over the button, and one more tap on the arrow pressed the button (#68: a rod went on the mat
  // before the child started to count).
  const QUIET_AFTER_TALK = KEEP_BOX; // ms
  let quietUntil = 0;
  let holdDown = 0; // the time of the touch of a hold (event.timeStamp, #81)
  let holdTouch = null; // its line in the play diary
  // The kind of a thing of the world for the play diary: a person by the id, another thing by its kind.
  const kindOf = (id) => {
    const e = id ? getEntity(state, id) : null;
    return e?.person?.ref ?? e?.item?.kind ?? e?.kind ?? String(id ?? '').split(/[:.]/)[0];
  };
  actBtn.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    if (busy || performance.now() < quietUntil) {
      ctx.diary?.touch('press', { act: actNow?.act, on: kindOf(actNow?.target), did: 'none' });
      return;
    }
    // The press names the act of the picture on the button (#68): the game does that act, or
    // nothing. A press on a dim button goes to the game too: during a walk the act comes at the end.
    if (actNow?.hold) {
      actHold = true;
      holdDown = e.timeStamp;
      holdTouch = touched('hold', { act: actNow.act, on: kindOf(actNow.target) }, actNow.id, { type: 'hold', on: true, id: actNow.id });
    } else touched('press', { act: actNow?.act, on: kindOf(actNow?.target) }, actNow?.id ?? null, { type: 'hands', id: actNow?.id ?? null });
  });
  const actUp = (e) => {
    if (!actHold) return;
    actHold = false;
    const held = Math.max(0, (e?.timeStamp ?? performance.now()) - holdDown) / 1000;
    send({ type: 'hold', on: false, held });
    ctx.diary?.lasted(holdTouch, held);
  };
  for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) actBtn.addEventListener(ev, actUp);
  // The picture of the button follows the hands and the task in reach.
  let actWait = 0;
  const thingPics = new Map(); // the look of a thing in the hands -> its picture
  function updateAction(dt) {
    actWait -= dt;
    if (actWait > 0) return;
    actWait = 0.15;
    const a = busy ? null : session.action();
    // In a raid of the slingshot a button with no act keeps the picture of the slingshot, dim
    // (#151: after the throw of the elder the button showed another picture).
    const sling = getEntity(state, 'raid')?.raid?.tools?.includes('sling');
    const icon = a?.icon ?? (sling ? 'sling' : 'hand-pick');
    if (icon !== actNow?.icon) actIcon.src = actIcon.src.replace(/ui\/[a-z-]+\.svg/, `ui/${icon}.svg`);
    actBtn.classList.toggle('dim', !a);
    // The act of the picture, for the play of a phone that checks each press (#68).
    actBtn.dataset.act = a ? `${a.act}|${a.target}` : '';
    actBtn.dataset.actId = a ? String(a.id) : '';
    actNow = a;
    // The thing is the big picture, and the act of the hands is the small one (#206: a rod and a band had the
    // same button, and a boy took three bands for three rods). A talk with a thing in the hands stays a talk.
    const carry = busy ? actCarry : session.buttonThing();
    actBtn.classList.toggle('has-thing', Boolean(carry) && icon.startsWith('hand-'));
    if (carry !== actCarry) {
      actCarry = carry;
      actThing.hidden = !carry;
      // The picture of a kind of thing is made one time and kept, so that it does not blink (#60).
      const key = carry ? lookOfKey(carry) : null;
      if (key && !thingPics.has(key)) thingPics.set(key, portraitCanvas(ctx, key, { framing: 'thing', size: 76, cls: 'act-thing-pic' }));
      actThing.replaceChildren(...(key ? [thingPics.get(key)] : []));
    }
    // The target has a thicker outline and a soft light; a thing on a line shows as a ghost.
    figures.mark(a?.target ?? null, a?.spot ?? null, a?.ghost ?? null);
    brightGhost = a?.ghost?.bright ? a.ghost : null;
  }
  // The buttons are a block of two columns at the bottom right, away from the stick at the bottom
  // left (#44): the wave over the jump, the two turns over the big button.
  const turnPair = h('div', { class: 'turn-pair' }, [turnLeft, turnRight]);
  const turns = h('div', { class: 'turns' }, [waveBtn, turnPair, jumpBtn, actBtn]);
  // The paper of the print over the world: grain and a soft vignette.
  const paper = h('div', { class: 'world-paper' });
  // The dusk over the world: an indigo wash with warm pools around the lanterns, and the rain.
  const duskLayer = h('canvas', { class: 'world-dusk' });
  // The hue of the dusk: a layer in the indigo of the palette with the blend mode "color", so that
  // the yellow paper turns blue as the light goes (a multiply alone makes it gray on the way).
  const duskTint = h('div', { class: 'world-dusk-tint' });
  // The dream of a story (#225, #234): light paper comes over the world, and the dream comes out of it.
  const veilLayer = h('div', { class: 'world-veil', hidden: true });
  const dreamNow = () => { const d = session.workDream(); return d && veil(d.k).dream ? d : null; };
  const blocks = (p) => p && { x: p.x / 2, y: p.y / 2, z: p.z / 2 };
  // The warm light of the lanterns on top (blend mode "screen": it adds light to the indigo).
  const glowLayer = h('canvas', { class: 'world-glow' });
  const glow = glowLayer.getContext('2d');
  const dusk = duskLayer.getContext('2d');
  const drops = Array.from({ length: 140 }, (_, i) => ({ x: (i * 97) % 1000 / 1000, y: (i * 61) % 1000 / 1000, s: 0.7 + ((i * 13) % 10) / 20 }));
  // The marks of a raid: the dotted arc of the slingshot, the flow of an element, the dots over
  // the enemies (src/ui/raid.js).
  const raidLayer = h('canvas', { class: 'world-raid', hidden: true });
  const raidView = createRaidView({ view, figures, session, layer: raidLayer, send });
  // The layer of the marks on the world: the quest stars, the arrows at the edge, the tap ring.
  const marks = h('div', { class: 'world-marks' });
  const ring = h('div', { class: 'tap-ring', hidden: true });
  const stickEl = h('div', { class: 'stick', hidden: true }, [h('div', { class: 'stick-knob' })]);
  marks.append(ring, stickEl);
  // A dark layer for the change of map, and the name of the new map.
  const DARK_MS = 500;
  const fade = h('div', { class: params.arrive ? 'map-fade on' : 'map-fade' });
  const banner = params.arrive && params.name !== false ? h('div', { class: 'map-name', text: t(mapData.nameKey) }) : null;
  // The minimap in the corner (#8): the near places, the hero, and the stars. A tap opens the map
  // of the village with its people (#139); the map button keeps the map of the country.
  const DPR = Math.min(2, window.devicePixelRatio || 1);
  const miniCanvas = h('canvas', { class: 'minimap-canvas', width: MINI.size * DPR, height: MINI.size * DPR });
  const miniBtn = h('button', { class: 'minimap', type: 'button', 'aria-label': t('ui.villageMap') }, [miniCanvas]);
  miniBtn.addEventListener('click', () => {
    ctx.log('action', { kind: 'villagemap' });
    if (!busy) openVillageMap();
  });
  ctx.ui.append(duskTint, duskLayer, glowLayer, veilLayer, paper, raidLayer, marks, hud, miniBtn, turns, fade, ...(banner ? [banner] : []));
  if (params.arrive) {
    requestAnimationFrame(() => requestAnimationFrame(() => fade.classList.remove('on')));
    setTimeout(() => banner?.remove(), 2600);
  }

  let goalKey = null;
  let goalParams = {};
  const flying = {}; // items on their way to the counters of the HUD
  function updateHud() {
    // In a visit from a practice link, the quest bar shows the activity (until the child stays).
    const pr = session.practice;
    // A child who stays plays on in the practice: the bar still shows the activity (#48).
    const activity = pr ? activityOf(data.practice, pr.id) : null;
    const goal = activity ? null : goalOfNow(data, conditionState(profile));
    if (activity) {
      // What to do there (a practice of a whole place), or the name of the activity.
      goalKey = activity.goalKey ?? activity.titleKey;
      goalParams = {};
    } else if (goal) {
      goalKey = goal.step.goalKey;
      goalParams = goal.progress ?? {};
    } else {
      goalKey = 'quest.free';
      goalParams = {};
    }
    // The goal follows the part of the work (#140: "Mang sắt đến lò rèn." stayed while the iron
    // glowed on the anvil).
    const part = session.workGoal();
    if (part) {
      goalKey = part;
      goalParams = {};
    }
    // The quest bar has short text only. The dialogues give the long explanations.
    // A count shows as things, not numerals (docs/QUESTIONS.md, 76): a small thing for each one that
    // the step needs, filled for each one that the child has.
    // The work of a trial counts as things too (the bundles of the teacher, #48).
    // The goal bar keeps the pips of the quest (the five trials) at a station too, and the pips of
    // the task (two bundles) show in their own row under the text (#64: in place of the five
    // trials, five empty pips looked like a lost bundle).
    const work = session.workCount();
    const quest = goal?.progress && goal.step.pip ? { pip: goal.step.pip, ...goal.progress } : null;
    // The nodes of the HUD are made one time. An update changes only a text, the class of a pip,
    // and the picture of an image that is different, so that no picture blinks while it loads (#60).
    setFractionTask(session.workHere() && `${session.workHere()} ${ctx.profile.days?.day ?? 0}`);
    setText(goalText, tn(goalKey, goalParams));
    // A thing on its way to its pip is not in the count yet: the pip fills when it lands (#61): a
    // tied bundle to the pips of the task, the seal of a done task to the pips of the quest.
    drawPips(goalPips, quest, sealsFlying);
    drawPips(taskPips, work, pipsFlying);
    // A thing on its way to the basket is not in the count yet: the count ticks up when it lands.
    // The counter of rice is the basket of the household (#26): a tap opens it.
    for (const item of data.items.hud) {
      const c = countNode(item);
      const { n, others } = counterShows(data.items, item, profile.inventory, { flying });
      setText(c.n, String(n));
      // The other goods in the basket (the eggs of the market, the fish of the river) show as small
      // pictures on the basket, so that the child sees them and opens the basket (#57).
      c.extras.forEach((pic, i) => {
        const { id, n: have } = others[i] ?? {};
        pic.hidden = !id;
        pic.dataset.good = id ?? '';
        pic.classList.toggle('empty', !have);
        if (id) setArt(pic, data.items.items[id].art);
      });
    }
  }
  const setText = (el, text) => { if (shownText(el) !== text) putText(el, text); };
  // A row of pips for a count ({ pip, need, have }, or null: no row).
  function drawPips(row, count, flying) {
    const key = count ? `${count.pip}:${count.need}` : '';
    if (row.dataset.key !== key) {
      row.dataset.key = key;
      row.replaceChildren(...(count ? Array.from({ length: count.need }, () => h('i', { class: `pip pip-${count.pip}` })) : []));
      row.hidden = !count;
    }
    if (count) [...row.children].forEach((pip, i) => pip.classList.toggle('on', i < count.have - flying));
  }
  // The picture of an image, only when it is different (a new src loads, and shows empty a moment).
  const setArt = (el, art) => { if (el.dataset.art !== art) { el.dataset.art = art; el.src = `art/${art}.svg`; } };
  const goalText = h('span', { class: 'goal-text' });
  const goalPips = h('span', { class: 'goal-pips', 'aria-hidden': 'true', hidden: true });
  const taskPips = h('span', { class: 'goal-task-pips', 'aria-hidden': 'true', hidden: true });
  let pipsFlying = 0; // the tied bundles on their way to their pips of the task (#61)
  let sealsFlying = 0; // the seals of done tasks on their way to the pips of the quest (#62)
  goalBtn.replaceChildren(img('ui/quest', 'btn-icon'), h('span', { class: 'goal-body' }, [goalText, taskPips]), goalPips);
  const countNodes = new Map();
  function countNode(item) {
    if (countNodes.has(item)) return countNodes.get(item);
    const basket = item === BASKET;
    const n = h('span');
    const extras = basket ? [0, 1, 2].map(() => h('img', { class: 'count-extra', alt: '', draggable: 'false', hidden: true })) : [];
    // The small pictures stand under the number, so that the top row of the HUD keeps one line on a
    // phone (#67: at 390 px the menu and the map went to a second row).
    const icon = img(basket ? data.items.basketArt : data.items.items[item].art, 'count-icon');
    const el = h('button', { class: `count${basket ? ' basket' : ''}`, dataset: { item }, type: 'button', 'aria-label': t(basket ? 'basket.title' : data.items.items[item].nameKey) }, [
      icon,
      basket ? h('span', { class: 'count-col' }, [n, h('span', { class: 'count-extras' }, extras)]) : n,
    ]);
    // A tap on a counter says its name and its count, as words; the basket opens and says its
    // title (#62).
    el.addEventListener('click', () => {
      const n = (profile.inventory[item] ?? 0) - (flying[item] ?? 0);
      const line = counterLine(data.items, item, n, { basket });
      sayLine({ key: line.key, params: line.params, voice: lineVoice(null) }, { force: true });
      if (basket) openBasket();
    });
    counts.append(el);
    const c = { el, n, extras, icon };
    countNodes.set(item, c);
    return c;
  }
  goalBtn.addEventListener('click', () => speak(goalKey, goalParams, { force: true }));
  // The basket of the household: all the goods of barter, with the count of each (#26).
  function openBasket() {
    ctx.log('action', { kind: 'basket' });
    const layer = h('div', { class: 'modal-layer' });
    const close = () => layer.remove();
    const rows = basketOf(data.items, profile.inventory).map(({ id, n }) => h('li', { class: 'basket-row' }, [
      img(data.items.items[id].art, 'count-icon'),
      h('span', { class: 'basket-name', text: t(data.items.items[id].nameKey) }),
      h('span', { class: 'basket-n', text: String(n) }),
    ]));
    layer.append(h('div', { class: 'panel basket-panel' }, [
      h('div', { class: 'panel-head' }, [h('h2', { text: t('basket.title') }), button(null, close, { cls: 'icon-btn', icon: 'ui/close', aria: t('ui.close') })]),
      h('ul', { class: 'basket-list' }, rows),
    ]));
    layer.addEventListener('click', (e) => { if (e.target === layer) close(); });
    ctx.ui.append(layer);
  }

  // The top of a figure, for its quest star (world units).
  const figureTop = (id) => {
    const f = figures.placeOf(id);
    return f ? f.y + f.height + 0.6 : null;
  };
  const objectOf = (id) => terrain.objects.find((o) => o.id === id);

  // The quest markers: world points { x, y (map), h (height) }. In a practice of a whole place, the
  // star of a task is over the person of each station (#37).
  // The stars: the steps of the story, and the side puzzle of a person (its mark over the person:
  // the healer at the well on a day of the pots) while no task is open (#133: no child found the
  // pots in four play tests).
  function markers() {
    const story = storyMarkers();
    return [...story, ...sideSigns({ data, profile, state, session })];
  }
  function storyMarkers() {
    return storyStars({ data, profile, state, session, mapData, groundY, top: figureTop, objectTop: (id) => { const thing = objectOf(id); return thing ? terrain.boxOf(thing).y1 : null; } });
  }

  // Screens: the session opens them, the view shows them and tells the session when they close.
  let box = null;
  const book = ctx.storybook ?? null; // a story of the storybook (src/ui/storybook.js)
  let bookScreen = null;
  // A talk box waits while the voice still says a count or a line of what happened (#130: the end
  // talk of the fisher cut "sáu, bảy" and the line of the reason): it opens when they are said.
  // The wait has a limit (HELD_MAX ms): the world waits while a box is open, so a voice that does
  // not end (a device with no voice, a queue that does not move) never holds the game (#124: a raid
  // stood still for four minutes with no box on the screen).
  let heldScreen = null;
  let heldAt = 0;
  const HELD_MAX = 6000;
  const countSays = (l) => !l.talk && (l.kind === 'count' || l.kind === 'world');
  const voiceBusy = () => voiceQueue.has(countSays) || Boolean(spoken && countSays(spoken.line));
  function openScreen(ev, force = false) {
    if (!force && (ev.screen === 'dialogue' || ev.screen === 'say') && !box && (heldScreen || voiceBusy())) {
      if (!heldScreen) heldAt = performance.now();
      heldScreen = ev;
      return;
    }
    heldScreen = null;
    if (ev.screen === 'dialogue' || ev.screen === 'say') marksLine = Boolean(ev.marks);
    // A line that names people with their faces: the star of each person (also at the edge of the
    // screen) pulses at its name (#89: the children did not know "bà lang" and "tiều phu").
    if (ev.screen === 'dialogue' || ev.screen === 'say') facePulse = ev.faces?.length ? { list: ev.faces, t0: performance.now() } : null;
    // A count aloud: each thing hops at its word (#191: the ducks of the farmer).
    if (ev.hops) ev.hops.forEach((g, i) => setTimeout(() => g.forEach((id) => figures.hop(id)), (HOP_FIRST + i * HOP_PACE) * 1000));
    if (ev.screen === 'dialogue' || ev.screen === 'say') {
      // A line in the box is a new line of its speaker: the lines of the other people go, and so
      // does the last bubble of the speaker (#62: a hint of the smith stayed over his done talk).
      talkOver(`npc:${ev.speaker}`);
      for (const b of bubbles.filter((x) => x.id === `npc:${ev.speaker}` && !x.icon)) b.el.remove();
      bubbles = bubbles.filter((x) => x.id !== `npc:${ev.speaker}` || x.icon);
      // The hero and the person of the talk in sight (#111).
      if (!box) {
        const at = figures.placeOf('hero');
        if (at) heroInSight(at, `npc:${ev.speaker}`);
      }
      box ??= createDialogueBox(ctx, { next: () => send({ type: 'next' }), choose: (n) => { endTalk(); send({ type: 'choose', n }); }, voice: talkVoice });
      box.show(ev);
      boxLine = ev;
      return;
    }
    // In a scene of the legend only its own lines show and sound (#195).
    if (ev.screen === 'callout' && session.legend()) return;
    if (ev.screen === 'callout') {
      // A person talks only when the person is on the screen (#170: the voice of bà lang came while
      // she was not on the screen): a line of the day of a person out of the screen is not said.
      if (/^(npc|way|event):/.test(String(ev.id ?? '')) && /^world\./.test(String(ev.textKey ?? '')) && !onScreen(ev.id)) return;
      // The person of a bubble is the person of the talk for a moment (#158: "Somebody said 'Chào
      // cháu!' but I can't see who - the roof is covering everything.").
      if (/^(npc|way|event|pz|encounter):/.test(String(ev.id ?? ''))) bubbleTalker = { id: ev.id, t: performance.now() };
      // The first time of a word of a region (#39), or the first line of a person to the child (the
      // gloss of the name of the speaker, #41, #42), the gloss shows in the bubble too.
      const gloss = glossLine(ctx, ev.textKey, { params: ev.params, speaker: String(ev.id ?? '').startsWith('npc:') ? ev.id.slice(4) : null });
      // The line is spoken in the voice of its person, in its turn (#60, src/core/bubblevoice.js).
      const line = bubbleLine(ev, lineVoice);
      if (/^puzzle\.[a-z]+\.start/.test(String(ev.textKey ?? ''))) stopWayLines(); // a side work starts
      // The names of the glossary show as names (#114: "[[nghecalf]] của cháu là trâu con đấy.").
      const text = tn(ev.textKey, ev.params);
      // The answer to a touch at a mat ends the line before, and its bubble (#229).
      if (line?.now) for (const b of bubbles.filter((x) => !x.icon && x.line && !ofCard(x.line))) b.el.remove();
      if (line?.now) bubbles = bubbles.filter((x) => x.icon || !x.line || ofCard(x.line));
      showBubble(ev.id, gloss ? `${text}\n${gloss}` : text, null, line, ev.avoid ?? []);
      if (voiceQueue.offer(line, speaking() || Boolean(spoken), performance.now() / 1000, spoken?.line ?? null) === 'cut') endLine();
      // The gloss is spoken after the line (#106).
      if (gloss && line) voiceQueue.offer({ id: line.id, key: null, text: gloss, params: {}, voice: line.voice, kind: 'world' }, true, performance.now() / 1000);
      return;
    }
    // A story that plays in the storybook stays in the village: the other screens show as a
    // card with their name, until the story closes them.
    if (book?.playing) {
      bookScreen?.remove();
      bookScreen = h('div', { class: 'story-screen', text: ev.screen });
      ctx.ui.append(bookScreen);
      return;
    }
    if (ev.screen === 'rest') {
      // The time is over: the hero goes home to rest. A panel of the parent waits first.
      const goRest = () => {
        if (!alive) return;
        if (ctx.ui.querySelector('.modal-layer')) setTimeout(goRest, 1000);
        else ctx.go('rest');
      };
      goRest();
      return;
    }
    // A screen of a story effect. ctx.open() returns false when the village scene closes (for
    // example for Văn Miếu).
    ctx.open(ev.cmd, { village: api }).then((stay) => {
      if (stay && alive) send({ type: 'closed' });
    });
  }

  // Input ------------------------------------------------------------------

  const keys = new Set();
  const stick = { active: false, id: null, x: 0, y: 0, kx: 0, ky: 0, show: matchMedia('(pointer: coarse)').matches };
  let hold = null; // { id, vx, vy, since, held }
  const pointers = new Map();
  let pinch = null;
  let workPull = null; // { id, from, x, y, far }: a finger pulls from a thing of a work (#221)
  let size = { width: 1, height: 1 };

  // A dialogue, a panel, or a trigger zone stops the hero: drop the input that is held.
  function dropInput() {
    raidView.cancel();
    if (hold?.pulls) session.pullTo(hold.thing, null);
    hold = null;
    stick.active = false;
    keys.clear();
  }

  const local = (e) => {
    const rect = canvas.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };
  const stickHome = () => ({ x: 24 + STICK_R, y: size.height - 24 - STICK_R });
  const PULL = 14; // pixels: a finger that goes so far pulls
  const onMat = (p) => matPoint(p, view, session.workTargets()[0]?.floor);
  // The work gets each place of the way of the finger, from the place where it went down.
  function pullOn(p) {
    const floor = session.workTargets()[0]?.floor;
    const way = workPull.last ? fingerWay(workPull.last, p) : [{ x: workPull.x, y: workPull.y }, ...fingerWay(workPull, p)];
    workPull.last = p;
    for (const q of way) session.workPull(workPull.from, matPoint(q, view, floor));
  }
  const inStickZone = (p) => p.x < Math.min(280, size.width * 0.4) && p.y > size.height * 0.45;

  // A touch while a talk is open: only a still tap on a thing that the line names counts (namedTap).
  let busyDown = null;
  function onDown(e) {
    // A tap in a scene of the legend ends it (#195).
    if (alive && session.legend()) {
      send({ type: 'skip' });
      return;
    }
    if (busy && alive) busyDown = { id: e.pointerId, ...local(e) };
    if (busy || !alive) return;
    const p = local(e);
    pointers.set(e.pointerId, p);
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch {
      // A pointer that the browser does not know (for example from a test) has no capture.
    }
    if (pointers.size === 2) {
      if (hold?.pulls) session.pullTo(hold.thing, null);
      // Two fingers: a pinch changes the zoom. Stop the other controls.
      const [a, c] = [...pointers.values()];
      pinch = { d: Math.hypot(a.x - c.x, a.y - c.y) };
      hold = null;
      stick.active = false;
      return;
    }
    if (e.pointerType !== 'mouse') stick.show = true;
    // In a raid: a finger on the hero pulls the slingshot; a finger on a source drags an element.
    if (raidView.down(p, e.pointerId)) return;
    // At the mat of a work: a finger pulls a thing, and only the round stick makes the child stand up (#227).
    const mat = session.workSits() ? matFinger(p, view, session.workTargets(), e.pointerType === 'mouse' ? null : { ...stickHome(), r: STICK_R * 1.15 }) : null;
    if (mat && mat !== 'stick') {
      workPull = { id: e.pointerId, from: mat.pull ?? null, x: p.x, y: p.y, far: 0 };
      return;
    }
    // A thing of the open world under the finger (#241): it follows the finger, also where the stick can start, but not on the round stick.
    const onStick = e.pointerType !== 'mouse' && Math.hypot(p.x - stickHome().x, p.y - stickHome().y) < STICK_R * 1.15;
    const under = onStick ? null : targetUnder(p);
    const thing = under?.thing && session.canPull(under.thing) ? under.thing : onStick ? null : toolUnder(p, view, session.pullTools());
    if (e.pointerType !== 'mouse' && inStickZone(p) && !thing) {
      Object.assign(stick, { active: true, id: e.pointerId, x: p.x, y: p.y, kx: 0, ky: 0, since: performance.now(), far: 0, az: view.angle, from: { ...hero().position }, way: 'n' });
      return;
    }
    // What a hand cannot move (a person, an animal, a house): a pull there makes the small sign, and nobody walks.
    const still = !session.carried() && (under?.person || under?.animal || under?.pet || (under?.thing && !thing)) ? under : null;
    hold = { id: e.pointerId, vx: p.x, vy: p.y, sx: p.x, sy: p.y, since: performance.now(), held: false, thing, still, pulls: false };
  }

  function onMove(e) {
    if (!pointers.has(e.pointerId)) return;
    const p = local(e);
    pointers.set(e.pointerId, p);
    if (pinch && pointers.size === 2) {
      const [a, c] = [...pointers.values()];
      const d = Math.hypot(a.x - c.x, a.y - c.y);
      if (d / pinch.d < 0.75) { view.setZoom(1); pinch.d = d; }
      if (d / pinch.d > 1.33) { view.setZoom(0); pinch.d = d; }
      return;
    }
    if (raidView.move(p, e.pointerId)) return;
    if (workPull?.id === e.pointerId) {
      workPull.far = Math.max(workPull.far, Math.hypot(p.x - workPull.x, p.y - workPull.y));
      if (workPull.from && workPull.far >= PULL) pullOn(p);
      ctx.diary?.active();
      return;
    }
    if (stick.active && stick.id === e.pointerId) {
      let kx = p.x - stick.x;
      let ky = p.y - stick.y;
      const len = Math.hypot(kx, ky);
      if (len > STICK_R) { kx *= STICK_R / len; ky *= STICK_R / len; }
      stick.kx = kx;
      stick.ky = ky;
      stick.far = Math.max(stick.far, Math.hypot(kx, ky));
      if (Math.hypot(kx, ky) >= 12) stick.way = wayOf(kx, ky);
      ctx.diary?.active();
      if (stick.far >= 12) nearAgain();
      return;
    }
    if (hold && hold.id === e.pointerId) {
      hold.vx = p.x;
      hold.vy = p.y;
      const far = Math.hypot(p.x - hold.sx, p.y - hold.sy) > PULL;
      if (hold.thing || hold.still) {
        hold.pulls ||= far;
        if (hold.pulls && hold.thing) {
          const g = view.pick(p.x, p.y);
          if (g) session.pullTo(hold.thing, { x: g.x * 2, y: g.h * 2, z: g.y * 2 });
          ctx.diary?.active();
        }
        return;
      }
      if (!hold.held && far) startHold();
    }
  }

  function onUp(e) {
    const p = local(e);
    if (busyDown && busyDown.id === e.pointerId) {
      const down = busyDown;
      busyDown = null;
      if (busy && e.type === 'pointerup' && Math.hypot(p.x - down.x, p.y - down.y) < 14 && !namedTap(p)) ctx.diary?.touch('tap', { on: 'miss' });
      if (busy) return;
    }
    pointers.delete(e.pointerId);
    if (pinch) {
      if (pointers.size === 0) pinch = null;
      hold = null;
      return;
    }
    const raidUp = raidView.up(p, e.pointerId);
    // A still touch on the hero in a raid is a tap (#50: never a shot).
    if (raidUp === 'tap') {
      if (e.type === 'pointerup' && !busy) onTap(p);
      return;
    }
    if (raidUp) return;
    if (workPull?.id === e.pointerId) {
      if (workPull.from && workPull.far >= PULL && e.type === 'pointerup') pullOn(p);
      const { from, far, x, y } = workPull;
      workPull = null;
      if (far < PULL || !from || e.type !== 'pointerup' || busy) {
        if (from) session.workPull(from, null);
        if (far < PULL && e.type === 'pointerup' && !busy) onTap(p);
        return;
      }
      ctx.diary?.touch('tap', { on: 'thing', id: from });
      session.command({ type: 'tap', target: { work: from, at: onMat({ x, y }), drop: { ...onMat(p), over: dropOver(p, view, session.workTakers(from)) } } });
      return;
    }
    if (stick.active && stick.id === e.pointerId) {
      stick.active = false;
      stick.kx = 0;
      stick.ky = 0;
      // A touch with no push in the stick area is a tap on the world there, short or long (a child
      // often presses long; #48: a slow tap on the wood pile at the bottom left did nothing).
      if (e.type === 'pointerup' && !busy && stick.far < 12) onTap(p);
      else if (stick.far >= 12) {
        const q = hero().position;
        ctx.diary?.touch('stick', { way: stick.way, s: (performance.now() - stick.since) / 1000, did: Math.hypot(q.x - stick.from.x, q.z - stick.from.z) > 1 ? 'walk' : 'none' });
      }
      return;
    }
    if (hold && hold.id === e.pointerId) {
      // A long press that did not move is a tap too: the walk toward the finger goes on to the
      // place, and the place is the target (a child often presses long, #47).
      const still = Math.hypot(p.x - hold.sx, p.y - hold.sy) < 14;
      const wasHeld = hold.held && !still;
      const { pulls, thing, still: fixed } = hold;
      hold = null;
      if (pulls) {
        const g = e.type === 'pointerup' && !busy ? view.pick(p.x, p.y) : null;
        if (!g) return session.pullTo(thing, null);
        touched('tap', { on: 'thing', who: thing ? kindOf(thing) : null }, null, thing ? { type: 'pull', thing, at: { x: g.x * 2, z: g.y * 2 } } : { type: 'pull', target: fixed });
        return;
      }
      // With a thing in the hands, a finger that pulls lets go at the place of the thing, as a touch there (#236: a
      // stake pulled to the ring went in half a space before it).
      if ((wasHeld && !session.carried()) || e.type !== 'pointerup' || busy) return;
      onTap(p);
    }
  }

  function startHold() {
    hold.held = true;
  }

  function onWheel(e) {
    e.preventDefault();
    view.setZoom(e.deltaY > 0 ? 1 : 0);
  }

  // The keys (src/core/keys.js): Space (or J) jumps, E (or Enter) acts, Z and C turn the view.
  function onKey(e) {
    const what = keyAct(e.code);
    if (!what) return;
    if (e.target instanceof HTMLElement && e.target.closest('input, textarea, select')) return;
    if (e.type === 'keydown') {
      if (busy) return;
      e.preventDefault();
      if (what === 'move') keys.add(e.code);
      else if (e.repeat) return;
      else if (what === 'turnLeft' || what === 'turnRight') handTurnTo(what === 'turnLeft' ? -1 : 1);
      else if (what === 'jump') {
        jumpDown = e.timeStamp;
        send({ type: 'jump' });
      } else send({ type: 'hands', id: actNow?.id ?? null });
    } else {
      if (what === 'jump') jumpEnd(e);
      // The action key up: the pour of the jar stops (as the finger leaves the action button).
      if (what === 'act') send({ type: 'hold', on: false });
      keys.delete(e.code);
    }
  }

  const showTap = (x, y, hh) => {
    tapFx = { x, y, h: hh, age: 0 };
  };

  // What the screen shows now, for the hit test of a tap (src/world/hit.js): the figures where the
  // renderer draws them.
  const figureAt = (id, extra = {}) => {
    const f = figures.placeOf(id);
    return f ? { id, x: f.x, y: f.y, z: f.z, height: f.height, ...extra } : null;
  };
  function screenNow() {
    const placed = (e) => figures.placeOf(e.id);
    const bodies = bodiesOf(session, placed);
    const friend = query(state, 'follow')[0];
    const friends = friend ? [figureAt(friend.id), ...(hero().riding ? [{ ...figureAt('hero'), id: friend.id }] : [])].filter((f) => f?.x !== undefined) : [];
    return {
      cam: view,
      things: query(state, 'item', 'position'),
      persons: [...persons().map((q) => figureAt(q.entity)), ...query(state, 'folkChild', 'position').filter((e) => askingChild(e, session)).map((e) => figureAt(e.id))].filter(Boolean),
      friends,
      animals: state.entities.filter((e) => animalOf(e) && !e.item && e.position && !e.hidden).map((e) => figureAt(e.id, { height: 0.8 })).filter(Boolean),
      joys: motes.joys(),
      guesses: query(state, 'guess', 'position'),
      spots: session.workTargets(),
      stakes: plotStakes(state),
      hamlet: query(state, 'hamletTap', 'position').map((e) => figureAt(e.id, { hamletTap: e.hamletTap })).filter(Boolean),
      pick: (px, py) => {
        const hit = view.pick(px, py, { things: true });
        if (!hit) return null;
        const thing = hit.who ? terrain.objects.find((o) => o.who === hit.who) : null;
        return { ...hit, object: thing?.id ?? null };
      },
      under: (px, py) => view.pick(px, py),
      placeAt: (x, y, pad) => session.taskPlaceAt(x, y, pad),
      placeIdAt: (x, y) => session.taskPlaceIdAt(x, y),
      onBody: (p, e) => onBody(p, view, e, session),
      line: () => session.line(),
      openThing: (e) => session.openThing(e.id),
      helper: session.helper(),
      nearTake: (e) => session.nearTake(e.id),
      openSpanAt: (x, y) => session.openSpanAt(x, y),
      carrying: Boolean(session.carried()),
      raidAt: (p) => (raidView.on ? raidUnder(p, view, session, bodies, placed) : null),
      bodies,
    };
  }
  // What is under a screen point, as the target of a tap for the session (a tap only walks there,
  // docs/TASKS.md), or a pet of Nghé.
  const targetUnder = (p) => tapTarget(p, screenNow());

  // While a talk is open, a tap on a thing that its line names goes to the session: the talk goes
  // on and the tap chooses the thing (#66: "Chạm vào Bông, rồi bấm nút lớn để cưỡi." and two taps
  // on the calf did nothing). Other taps wait for the end of the talk.
  function namedTap(p) {
    if (!session.touches(targetUnder(p))) return false;
    onTap(p);
    return true;
  }
  // The taps of the world and the taps that miss (#84; src/core/taps.js): a tap on the ground near
  // a person, a face, or a thing that the next tap chooses is a miss. The counts go into the
  // learning log every TAP_LOG taps and when the village ends.
  const TAP_LOG = 50;
  const tapCount = createTapCount({ mmPerPoint: mmOf(window.innerWidth, window.innerHeight) });
  function logTaps() {
    const c = tapCount.take();
    if (c.taps) ctx.log('taps', c);
  }
  // A tap chose something: a person, a thing, Nghé, or a place of a task (a ground target in a
  // place, or on the row of the fisher).
  function chooses(target) {
    if (!target) return false;
    if (!target.ground) return true;
    const row = session.line();
    const place = session.placeAt(target.ground.x, target.ground.y);
    return Boolean((place && !place.startsWith('work:')) || (row && target.ground.y === row.z / 2));
  }
  function countTap(p, chose) {
    tapCount.tap(performance.now() / 1000, p.x, p.y, chose);
    if (tapCount.counts.taps >= TAP_LOG) logTaps();
  }
  function onTap(p) {
    if (onHand(p)) return;
    // A long press that did not move walked toward the finger: stop that walk before the tap, so
    // that the stop of the next frame does not end the walk of the tap (#53).
    if (moving) {
      session.command({ type: 'move', dx: 0, dz: 0, strength: 0 });
      moving = false;
    }
    const target = targetUnder(p);
    if (target?.person) {
      sayAgain(target.person);
      seenPerson = { id: target.person, t: performance.now() };
    }
    countTap(p, chooses(target));
    if (target?.joy) {
      // The fish that jumps and the red flower of the banana plant answer a finger (#216).
      const j = motes.touch(target.joy);
      if (j) ctx.bus.emit('sound', j.kind === 'fish' ? 'splash' : 'step-grass');
      if (j?.kind === 'fish') figures.burst(j.x, j.y + 0.4, j.z, 'splash');
      ctx.diary?.touch('tap', { on: 'joy', who: j?.kind ?? null });
    } else if (target?.pet) {
      ctx.bus.emit('sound', 'tap');
      touched('tap', { on: 'pet' }, null, { type: 'pet', id: target.pet });
    } else if (target) {
      const id = target.person ?? target.thing ?? target.animal ?? target.work ?? null;
      const on = target.person ? 'person' : target.thing ? 'thing' : target.animal ? 'animal' : target.raid ? 'raid' : target.work ? 'thing' : target.ground && chooses(target) ? 'place' : 'ground';
      touched('tap', { on, who: id ? kindOf(id) : null }, null, { type: 'tap', target });
    } else {
      ctx.bus.emit('sound', 'tap');
      ctx.diary?.touch('tap', { on: 'miss' });
    }
    // The tap is on the view that the child saw; the walk then goes on in the near view (#83).
    if (target && !target.pet && !target.joy) nearAgain();
  }

  canvas.addEventListener('pointerdown', onDown);
  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerup', onUp);
  canvas.addEventListener('pointercancel', onUp);
  canvas.addEventListener('wheel', onWheel, { passive: false });
  window.addEventListener('keydown', onKey);
  window.addEventListener('keyup', onKey);

  // The input of this frame as a command for the world: a map direction from the stick, the
  // keys, or a held finger. A tap walk goes in as a "walk" command (in the session).
  let moving = false;
  function sendInput() {
    if (busy) return;
    // While the finger is on the stick, the stick keeps the directions of the view at the touch
    // (stickAngle, #149): a turn of the view does not turn the push.
    const toMap = (s) => {
      if (!s.dx && !s.dy) return null;
      const m = screenToMap(s.dx, s.dy, stickAngle(stick, view.angle));
      return { dx: m.x, dz: m.y, strength: s.strength ?? 1, run: Boolean(s.run) };
    };
    let dir = null;
    if (stick.active) dir = toMap(stickToScreenDir(stick.kx, stick.ky, STICK_R));
    else if (keys.size) dir = toMap(keysToScreenDir(keys));
    else {
      if (hold && !hold.held && !hold.pulls && performance.now() - hold.since > HOLD_MS) startHold();
      const m = hold?.held && !hold.pulls ? view.pick(hold.vx, hold.vy) : null;
      // A held finger walks along a path around houses and steps, as a tap does (#53).
      if (m) dir = session.holdToward(m.x, m.y);
    }
    if (dir) {
      if (!moving) ctx.log('action', { kind: 'walk' });
      session.command({ type: 'move', ...dir });
      moving = true;
    } else if (moving) {
      // The stick, the keys, or the finger stopped: the hero stops too.
      session.command({ type: 'move', dx: 0, dz: 0, strength: 0 });
      moving = false;
    }
  }

  // The frame loop -------------------------------------------------------------

  // A slow device gets a simpler picture by itself (src/core/pace.js, #240); the device keeps the level for the next visit.
  const paint = (level) => { view.simple(PICTURES[level]); figures.simple(PICTURES[level]); };
  if (!ctx.pace) {
    ctx.pace = createPace();
    getMeta('picture').then((level) => { if (level) { ctx.pace = createPace(level); if (alive) paint(ctx.pace.level); } }).catch(() => {});
  }
  paint(ctx.pace.level);

  let last = performance.now();
  let time = 0;
  let acc = 0;
  // With ?fps in the address, a small box shows the frames each second and the size of a frame,
  // for tests of the speed on real devices.
  const meter = new URLSearchParams(location.search).has('fps') ? h('div', { class: 'fps-meter' }) : null;
  if (meter) ctx.ui.append(meter);
  let frames = 0;
  let since = last;
  let portraitMs = null; // the time of the last portrait render (ms), for the meter
  // With ?debug=1 in the address, a small panel shows the skill events of the placements.
  const debugPanel = new URLSearchParams(location.search).get('debug') === '1' ? h('div', { class: 'debug-events' }) : null;
  const skillLog = [];
  function logSkill(ev) {
    if (!debugPanel) return;
    const flags = [ev.solved ? 'solved' : 'not solved', ev.efficient ? 'efficient' : null, ev.first ? 'first' : null, ev.mashing ? 'mashing: no evidence' : null].filter(Boolean);
    skillLog.unshift(`${ev.skill} · L${ev.level} · ${flags.join(', ')} · ${ev.parts.join(' ')} / ${ev.target}`);
    skillLog.length = Math.min(skillLog.length, 8);
    debugPanel.replaceChildren(h('b', { text: 'skill events' }), ...skillLog.map((line) => h('div', { text: line })));
  }
  if (debugPanel) {
    ctx.ui.append(debugPanel);
    debugPanel.replaceChildren(h('b', { text: 'skill events' }));
  }
  // Before the first frame: the near chunks around the hero (the land of each from the workers),
  // for at most WARM_MS in each frame, then the shaders of the view. The world waits. Then the
  // first frame draws the world with the hero, and the loading screen goes in the frame after it.
  let warming = loading ? 'chunks' : null;
  let warmStart = performance.now();
  let shaders = null; // 'wait' while the shaders compile, then 'ready'
  function warmUp(now) {
    const hp = hero().position;
    stream.update(hp.x / 2, hp.z / 2);
    // Land that does not come (no worker, no height tiles offline) is made at once after a time.
    const ms = now - warmStart > WARM_WAIT_MS ? Infinity : WARM_MS;
    const w = view.warm(hp.x / 2, hp.z / 2, ms);
    loading.report('chunks', (w.ready + w.built * 2) / (w.total * 3));
    if (w.built < w.total) return false;
    if (!shaders) {
      shaders = 'wait';
      loading.report('figures');
      view.prepare().then(() => { shaders = 'ready'; });
    }
    return shaders === 'ready';
  }

  // One frame. An error of one step or of the drawing never stops the loop: the frame logs it
  // (with ?debug=1, the debug panel shows it), and the next frame goes on. window.tre.errors counts
  // them, so that a play test fails on each one (#192: the browser hid the error of the last tie).
  ctx.errors ??= 0;
  let errors = 0;
  function frame(now) {
    if (!alive) return;
    try {
      frameBody(now);
    } catch (err) {
      errors += 1;
      ctx.errors += 1;
      ctx.lastError = String(err?.stack ?? err);
      if (errors <= 5) ctx.diary?.error(err);
      if (errors <= 5 || errors % 100 === 0) console.error('frame', err);
      if (debugPanel) debugPanel.append(h('div', { class: 'debug-error', text: `error: ${err?.message ?? err}` }));
    }
    if (alive) requestAnimationFrame(frame);
  }
  function frameBody(now) {
    if (warming === 'done') {
      // The first frame of the world is on the screen.
      warming = null;
      ctx.endLoading();
      prerenderAll();
    } else if (warming) {
      if (!warmUp(now)) {
        last = now;
        return;
      }
      warming = 'done';
      // The events of the start (a talk) show with the first frame.
      flush();
    }
    ctx.diary?.frame();
    ctx.diary?.walks(hero()?.route);
    const real = Math.max(0, (now - last) / 1000);
    const dt = Math.min(0.05, real);
    const simpler = ctx.pace.frame(now - last);
    if (simpler !== null) {
      paint(simpler);
      setMeta('picture', simpler).catch(() => {});
    }
    stepSeq(real);
    last = now;
    time += dt;
    sendInput();
    // The picture of the button follows the real time: on a slow phone a frame is longer than the
    // step of the world, and the picture must not lag behind the world (#78).
    updateAction(real);
    // The world moves in fixed steps; the drawing is smooth between two steps. A story of the
    // storybook can play faster (&speed=4).
    acc += dt * (book?.speed ?? 1);
    // The finger of the storybook moves to a tap: the world waits for it.
    if (book?.hold) acc = 0;
    // A page that the child opened (the menu, the notebook) lies over the village: the world waits for it, so that no
    // talk box opens over the page (#236).
    if (!session.screen && paged()) acc = 0;
    while (acc >= STEP && alive) {
      acc -= STEP;
      session.step();
      figures.sync(state, { lamp: Boolean(session.legend()?.light) || session.sunset() > 0.3, cast: dreamNow()?.cast ?? null });
      figures.see(session.seeThrough?.() ?? [], session.showThrough?.() ?? []);
      flush();
    }
    // A step can open another scene (the rest screen, Văn Miếu): the village is gone then.
    if (!alive) return;
    draw(dt, acc / STEP);
    frames += 1;
    if (frames % 15 === 0) {
      if (!waveBtn.hidden) handSeen = { t: performance.now(), r: waveBtn.getBoundingClientRect() };
      // On a boat of a story there is nobody to wave to, and nowhere to jump.
      const aboard = Boolean(hero().aboard);
      waveBtn.hidden = busy || aboard || !session.canWave;
      // At a mat there is nothing to jump over and one good view (#230: a child took the round arrow for "back", and
      // then the stove covered bà).
      turnPair.hidden = Boolean(session.matView());
      jumpBtn.hidden = session.workSits() || aboard;
    }
    // A new near view that waits for the end of a task, a raid, or a talk (#84).
    if (frames % 30 === 0 && ctx.viewPending && !working()) ctx.applyView();
    // The sound of the place changes with the light and the rain.
    if (frames % 30 === 0) {
      const sk = state.sky ?? { night: 0, rain: 0 };
      ctx.bus.emit('ambience', soundScene(sk));
    }
    if (meter && now - since > 1000) {
      const s = view.stats();
      // The time of the last portrait render (src/render/portrait.js), for the check on a phone.
      portraitStats(ctx).then((p) => { portraitMs = p?.renders ? p.lastMs : null; });
      meter.textContent = `${Math.round((frames * 1000) / (now - since))} fps · ${s.calls} calls · ${Math.round(s.triangles / 1000)}k triangles · picture ${ctx.pace.level}${portraitMs === null ? '' : ` · portrait ${portraitMs.toFixed(1)} ms`}`;
      // The times of the steps of the load (src/core/loading.js).
      if (ctx.loadTimes) meter.textContent += `\nload: ${formatTimes(ctx.loadTimes)}`;
      frames = 0;
      since = now;
    }
  }

  // A coin that an enemy took at the gate: it flies from its counter in the HUD to the enemy.
  function flyFromCounter(toId, item, delay) {
    const f = figures.placeOf(toId);
    const counter = counts.querySelector(`[data-item="${slotOf(item)}"] .count-icon`);
    updateHud();
    if (!f || !counter || !data.items.items[item]) return;
    const box = counter.getBoundingClientRect();
    const base = canvas.getBoundingClientRect();
    const start = { x: box.left + box.width / 2 - base.left, y: box.top + box.height / 2 - base.top };
    const el = img(data.items.items[item].art, 'flying-item');
    marks.append(el);
    const t0 = performance.now() + delay * 1000;
    const tick = (now) => {
      const end = view.project(f.x, f.y + f.height, f.z);
      const k = Math.max(0, Math.min(1, (now - t0) / 700));
      const e = k * k * (3 - 2 * k);
      el.style.transform = `translate(${start.x + (end.x - start.x) * e}px, ${start.y + (end.y - start.y) * e - Math.sin(k * Math.PI) * 60}px) translate(-50%, -50%) scale(${1 - k * 0.4})`;
      if (k < 1 && alive) requestAnimationFrame(tick);
      else el.remove();
    };
    requestAnimationFrame(tick);
  }

  // A task or an example starts: the view turns (in its steps) so that no house or roof covers the
  // work and its person (src/world/fade.js, #38). points: half blocks.
  // sight: the points that stay on the screen (the person and the example).
  // The work of a task near the hero (#44): the camera leads from the hero toward the middle of
  // the work, so that the person, the heap, and the places are on the screen of a phone held
  // upright, and zooms out one step when they need it. It ends when the hero walks away.
  let work = null;
  const WORK_AWAY = 16; // cells: the hero this far from the middle of the work ends the lead
  // The points that the child must see (world units): the hero; in a raid also the posts and the
  // enemies, so that a tree or a roof in front of the road fades (#55: a child counts the post
  // where the enemy stands).
  // After a tap on a person, the view does not turn (#77: a turn after each tap changes the
  // directions of the stick and of the screen, and a child loses the way): what stands between the
  // camera and the person fades, as for the hero, while the hero is near the person.
  const SEEN_PERSON = 60000; // milliseconds
  const SEEN_NEAR = 12; // blocks
  let seenPerson = null;
  function personSeen(heroAt) {
    if (!seenPerson || performance.now() - seenPerson.t > SEEN_PERSON) return (seenPerson = null);
    const f = figures.placeOf(seenPerson.id);
    return f && Math.hypot(f.x - heroAt.x, f.z - heroAt.z) < SEEN_NEAR ? f : null;
  }
  // The window in a roof around the hero (heroWindow in src/world/fade.js, #145), and around the
  // person of an open talk (#148: "I can't see him or me, we're hiding behind the house roofs").
  // The same test as the outline of the hero: a third of the body behind a building.
  let heroWin = { t: 0, open: false };
  let talkWin = { t: 0, open: false };
  let winTick = 0;
  const TALK_COVER = 0.12; // the part of the body of the person of a talk that a thing can cover
  function stepHeroWindow(heroAt, dt) {
    winTick += dt;
    if (winTick < 0.2) return;
    const near = terrain.objects.filter((o) => !o.gone && Math.abs(o.x + o.w / 2 - heroAt.x) < STILL_NEAR && Math.abs(o.y + o.h / 2 - heroAt.z) < STILL_NEAR);
    const solid = (o) => ({ b: terrain.boxOf(o), building: true, hits: (x, y, z) => terrain.hits(o.who, x, y, z) });
    heroWin = heroWindow(heroWin, heroCovered(near.filter((o) => BUILDINGS.has(o.kind)).map(solid), heroAt, view.angle, VIEW.elevation), winTick);
    // The person who talks, or whom the button talks to, is never behind a thing: a post and a bamboo
    // count too (#203: a post covered the teacher at the first meeting). In an open talk box, at once.
    const who = talkPerson();
    talkWin = heroWindow(talkWin, Boolean(who) && coveredPart(near.map(solid), who, view.angle, VIEW.elevation) >= TALK_COVER, box ? winTick + WINDOW_WAIT : winTick);
    winTick = 0;
  }
  // The person of the talk in the box now (as it is drawn), or the person of the last bubble for a
  // moment, or the person whom the button talks to, or null. The speaker "giong" is the boy or the hero.
  let bubbleTalker = null;
  const BUBBLE_TALK = 4000; // milliseconds
  function talkPerson() {
    if (box && boxLine?.speaker) {
      for (const id of [`npc:${boxLine.speaker}`, `npc:${boxLine.speaker}-boy`, `npc:${boxLine.speaker}-hero`]) {
        const f = figures.placeOf(id);
        if (f) return f;
      }
    }
    if (bubbleTalker && performance.now() - bubbleTalker.t < BUBBLE_TALK) return figures.placeOf(bubbleTalker.id);
    return actNow?.act === 'talk' ? figures.placeOf(actNow.target) : null;
  }
  // The points of a whole body for the window (#158: the window opened around the hero, and only a
  // sleeve of bà lang showed): the feet, the middle, and the head.
  const bodyPoints = (p, tall = 2) => [0, tall / 2, tall].map((dy) => ({ ...p, y: (p.y ?? 0) + dy, work: true }));
  function seenPoints(heroAt) {
    const scene = session.legend();
    if (scene?.view?.length) return [heroAt, ...scene.view.map((p) => ({ x: p.x / 2, y: p.y / 2, z: p.z / 2, work: true }))];
    const r = getEntity(state, 'raid')?.raid;
    const person = personSeen(heroAt);
    // A hero under a roof for more than a moment is a point of the work: the roof opens a window;
    // the person of a talk too.
    const heroBody = heroWin.open || talkWin.open ? bodyPoints(heroAt).slice(1) : [];
    if (heroWin.open || talkWin.open) heroAt = { ...heroAt, work: true };
    // In each talk nothing stands before the two people (#236: the bamboo beside the house of bà stood over her and the
    // child as dots). A roof still waits for its window.
    const talker = talkPerson();
    const told = [...(talker ? (talkWin.open ? bodyPoints(talker) : [{ ...talker, bush: true }]) : []), ...heroBody];
    if (talker || box || session.work()) heroAt = { ...heroAt, bush: true };
    if (!r || r.result) {
      // At a task, the points of the work and its person: what is in front of them fades fully
      // (#87: the roof of the small house covered the mat of the teacher as dots).
      const live = session.work();
      const near = (p) => Math.hypot(p.x - heroAt.x, p.z - heroAt.z) < WORK_AWAY;
      const pts = live ? live.points.map(wu).filter(near).map((p) => ({ ...p, y: groundY(p.x, p.z), work: true })) : [];
      const who = live?.person ? figures.placeOf(live.person) : null;
      if (who && near(who)) pts.push({ ...who, work: true });
      // The things that a talk names fade nothing in front of them too, also before the task opens
      // (#108: a roof covered the beds and the basket during the first talk of the healer).
      if (work?.talk || work?.fade) pts.push(...work.points.filter(near).map((p) => ({ ...p, y: groundY(p.x, p.z), work: true })));
      const out = [heroAt, ...(person ? [person] : []), ...told, ...pts];
      return out.length > 1 || heroAt.work ? out : heroAt;
    }
    // A thing in front of a post or an enemy fades fully, by day and at night (#141: "the posts hide
    // behind bamboo").
    const at = (p) => ({ x: p.x / 2, y: groundY(p.x / 2, p.z / 2), z: p.z / 2, work: true });
    return [heroAt, ...r.posts.map(at), ...r.enemies.filter((e) => e.state !== 'retreat').map(at)];
  }
  // The frame of the work (#83): at a task, the view shows the whole work (the mat and the heap, the
  // beds and the basket, the whole row with the float, the stem with its pieces, the anvil and the
  // trough) with the hero and the person, as big as it can, in the safe part of the screen. It
  // takes the place of the fixed close views of #69, #74, #75, and #76. In a raid, the posts and the
  // enemies all show. The frame is never closer than FRAME_CLOSE of the near view, and never farther
  // than the far view. A far view that the child chose with a pinch stays until the child walks.
  const FRAME_CLOSE = 0.8;
  const PUZZLE_NEAR = 10; // blocks: the things of a puzzle that the frame holds with the hero
  const wu = (p) => ({ x: p.x / 2, y: (p.y ?? 0) / 2, z: p.z / 2 });
  // A scene of the legend (#195, src/core/legend.js): the line of the moment at the bottom, and
  // nothing else over the world (styles/main.css, legend-on): no bar, card, arrow, or button.
  let legendBox = null;
  const LEGEND_SAFE = Object.freeze({ top: 0.05, bottom: 0.2, side: 0.05 });
  function showLegend(on) {
    ctx.ui.classList.toggle('legend-on', on);
    if (on) {
      dropInput();
      for (const b of bubbles) b.el.remove();
      bubbles = [];
      legendBox ??= h('div', { class: 'legend-layer', hidden: true });
      ctx.ui.append(legendBox);
    } else {
      legendBox?.remove();
      legendBox = null;
    }
  }
  function legendSay(key, speaker = null) {
    if (!legendBox) return;
    legendBox.hidden = false;
    legendBox.replaceChildren(h('div', { class: 'legend-caption' }, [speaker ? h('strong', { text: t(`npc.${speaker}.name`) }) : h('span', { class: 'mark mark-legend', text: t('mark.legend') }), h('p', { class: speaker ? 'line' : 'line narrator', text: tn(key, {}) })]));
    voiceQueue.offer({ id: 'legend', key, params: {}, voice: lineVoice(speaker), kind: 'line' }, speaking() || Boolean(spoken), performance.now() / 1000);
  }
  // The frame of a scene: all its points (the head of each figure too), as big as they can.
  function legendFrame(scene) {
    const nearH = viewSize(size.width, size.height, 0).h;
    const pts = scene.view.map((p) => ({ x: p.x / 2, y: p.y / 2 - (p.top ? 1.5 : 0), z: p.z / 2 }));
    const f = frameWork(pts, { az: view.angle, width: size.width, height: size.height, safe: LEGEND_SAFE, min: nearH * (scene.close ?? FRAME_CLOSE), max: viewSize(size.width, size.height, VIEW.zooms.length - 1).h * 1.3, lift: 1.5 });
    view.setScale(f.h / viewSize(size.width, size.height, view.state.level).h);
    return f.focus;
  }
  function workFrame(heroAt, dt) {
    const scene = session.legend();
    if (scene?.view?.length) return legendFrame(scene);
    if (view.state.level !== 0) return null;
    const mat = session.matView();
    if (mat) {
      const m = matFrame(mat.map(wu), { az: view.angle, width: size.width, height: size.height });
      view.setScale(m.h / viewSize(size.width, size.height, 0).h);
      return { ...heroAt, ...m.focus }; // at the height of the mat: a child in the surf stands lower than the sand
    }
    let pts = null;
    let safe = SAFE;
    let close = FRAME_CLOSE;
    const r = getEntity(state, 'raid')?.raid;
    // A hero away from the wall: the raid waits, and the view follows the hero (#86).
    if (r && !r.result && r.away) return null;
    // On the back of Nghé the view follows the ride; a raid has its frame also then (#203: a child of
    // grade 4 rode to the raid with the traps, and the posts and the pile were not on the screen).
    // A talk about the things of a work holds the ride still, and its things show (#215: the rows of the bridge).
    if (hero().riding && !(r && !r.result) && !session.screen) return null;
    if (r && !r.result) {
      pts = [...framePoints(r).map((p) => ({ x: p.x / 2, y: groundY(p.x / 2, p.z / 2), z: p.z / 2 })), ...raidView.points().map((p) => ({ ...p, y: groundY(p.x, p.z) }))];
      // The pile of traps is in the view while a villager waits for the first trap (#151: "the pile
      // was not on the screen").
      const pile = r.trapPost !== null && !r.trapDone ? getEntity(state, 'zone:raid-traps')?.zone : null;
      if (pile) pts.push({ x: pile.x / 2, y: groundY(pile.x / 2, pile.z / 2), z: pile.z / 2 });
    }
    else {
      // The work of the open task (also after a walk away and back), or the last work of the view
      // (a walk to a face, an example, the bridge); the things that a talk names come first.
      const live = session.work();
      const w = work?.talk ? work : live ? { points: live.points.map(wu), person: live.person, close: live.close, key: live.key } : work;
      if (w?.points.length) {
        const mid = w.points.reduce((a, p) => ({ x: a.x + p.x / w.points.length, z: a.z + p.z / w.points.length }), { x: 0, z: 0 });
        const way = Math.hypot(heroAt.x - mid.x, heroAt.z - mid.z);
        // A frame with no open work ends soon after the talk, or when the hero walks away from its things (#214).
        const holds = w !== work || leadHolds(work, way, dt, Boolean(work.talk || session.screen));
        if (way > WORK_AWAY || !holds) {
          if (w === work) {
            work = null;
            viewTurns.away();
          }
        } else {
          pts = [...w.points];
          // A puzzle frames the things near the hero first, so that the hero stays in the middle half
          // of the screen (#158: "I still can't find ME. I don't see my boy anywhere." at the ferry).
          // Both banks of the ferry stay in the view when they fit in the far view (#190: after a
          // crossing the child saw only the boat and the hero).
          if (w.key === 'puzzle') {
            const far = viewSize(size.width, size.height, VIEW.zooms.length - 1).h;
            const all = frameWork([heroAt, ...pts], { az: view.angle, width: size.width, height: size.height, safe, min: 0, max: Infinity, lift: 1.5 });
            const near = pts.filter((q) => Math.hypot(q.x - heroAt.x, q.z - heroAt.z) <= PUZZLE_NEAR);
            if (all.h > far && near.length) pts = near;
          }
          const p = w.person ? figures.placeOf(w.person) : null;
          if (p && Math.hypot(p.x - mid.x, p.z - mid.z) < WORK_AWAY) pts.push(p);
          if (w.talk) safe = TALK_SAFE;
          // A packet that a line names comes closer (#144).
          if (w.close) close = w.close;
        }
      }
    }
    // A demonstration of a person on another instance shows until it ends (#85).
    const demo = query(state, 'demo', 'position').map((e) => wu(e.position));
    if (demo.length) pts = [...(pts ?? []), ...demo];
    if (!pts?.length) return null;
    const nearH = viewSize(size.width, size.height, 0).h;
    const f = frameWork([heroAt, ...pts], { az: view.angle, width: size.width, height: size.height, safe, min: nearH * close, max: viewSize(size.width, size.height, VIEW.zooms.length - 1).h, lift: 1.5 });
    view.setScale(f.h / nearH);
    return { ...heroAt, x: f.focus.x, z: f.focus.z };
  }
  // A task, a raid, or a talk goes on (#84: the near view of a new grade waits for its end).
  const working = () => Boolean(session.mentorTask || session.screen || (getEntity(state, 'raid')?.raid && !getEntity(state, 'raid').raid.result));
  // The far view of a pinch is for a look around (#83): it goes back to the near view when the
  // child walks (a tap, the stick), taps a face, or starts work.
  function nearAgain() {
    if (view.state.level !== 0) view.setZoom(0);
  }
  // The view that the child chose stays: for HAND_KEEP milliseconds after a turn of the child, no
  // work turns the view by itself (#75: the child turned the view to a good side of the stem, and
  // at the next walk the view turned back). The view still leads to the work. A work turns the view
  // one time, at its start (key), and a line of a talk that names things never turns it (turn:
  // false, #111: the view turned at each line, and a child lost the way; src/world/turns.js).
  const viewTurns = createTurns();
  // The times of the turns are in game time (#158: on the test phones real time ran between the
  // commands, and TURN_GAP passed more often than in a play).
  const gameMs = () => state.tick * STEP * 1000;
  function turnToWork(points, sight = [], person = null, key = null, { turn = true } = {}) {
    const wu = (p) => ({ x: p.x / 2, y: p.y / 2, z: p.z / 2 });
    const pts = (points ?? []).map(wu);
    if (!pts.length) return;
    work = { points: pts, person: person ?? null };
    nearAgain();
    const focus = wu(hero().position);
    const scr = viewSize(size.width, size.height, view.state.level);
    const inSight = (az) => sight.map(wu).every((p) => inView({ x0: p.x - 0.5, x1: p.x + 0.5, y0: p.y, y1: p.y + 1, z0: p.z - 0.5, z1: p.z + 0.5 }, focus, { az, size: scr }));
    // One turn for a task (#133: the view turned at the teacher and again after the first bunch of
    // the healer): the key of the task when one is open, else the key of the work.
    if (!turn || !viewTurns.work(session.mentorTask ?? key, gameMs())) return;
    // The person of the task is a point of the work too (#87): no roof covers the person.
    const who = person ? figures.placeOf(person) : null;
    const all = who ? [...pts, { x: who.x, y: who.y, z: who.z }] : pts;
    const steps = workTurn(workBoxes(terrain, all), all, view.angle, VIEW.elevation, inSight);
    if (steps) {
      view.turn(steps);
      viewTurns.did(gameMs());
    }
  }

  // The hero in sight (#111: at a talk the child saw only the outline of the hero behind a roof):
  // when the hero stands still (STILL_WAIT after a walk), or a talk opens, and a building covers most
  // of the hero, the view turns one time, in its steps, to a side where nothing covers the hero and
  // the person of the talk (stillTurn in src/world/fade.js). While the hero walks, the outline stays.
  const STILL_NEAR = 20; // cells: the buildings that can cover the hero
  // The stop of the hero (createStill in src/world/turns.js, #149): after the end of a walk from a
  // tap, or two seconds with no touch on the stick; never while a finger is on the stick.
  const stillWatch = createStill();
  function heroInSight(heroAt, personId = null) {
    if (!viewTurns.still(gameMs(), Boolean(session.mentorTask))) return;
    const r = getEntity(state, 'raid')?.raid;
    if (r && !r.result) return;
    const objects = terrain.objects
      .filter((o) => !o.gone && BUILDINGS.has(o.kind) && Math.abs(o.x + o.w / 2 - heroAt.x) < STILL_NEAR && Math.abs(o.y + o.h / 2 - heroAt.z) < STILL_NEAR)
      .map((o) => ({ b: terrain.boxOf(o), building: true, hits: (x, y, z) => terrain.hits(o.who, x, y, z) }));
    const person = personId ? figures.placeOf(personId) : null;
    const steps = stillTurn(objects, heroAt, person, view.angle, VIEW.elevation);
    if (steps) {
      view.turn(steps);
      viewTurns.did(gameMs());
    }
  }
  // The state of the sight of the hero, for the plays and the debug panel.
  function sightState() {
    const at = figures.placeOf('hero');
    if (!at) return null;
    const objects = terrain.objects
      .filter((o) => !o.gone && BUILDINGS.has(o.kind) && Math.abs(o.x + o.w / 2 - at.x) < STILL_NEAR && Math.abs(o.y + o.h / 2 - at.z) < STILL_NEAR)
      .map((o) => ({ b: terrain.boxOf(o), building: true, hits: (x, y, z) => terrain.hits(o.who, x, y, z) }));
    return { az: view.angle, hero: at, buildings: objects.length, steps: stillTurn(objects, at, null, view.angle, VIEW.elevation), still: viewTurns.still(gameMs()), stillFor: stillWatch.still, stillDone: stillWatch.done };
  }
  // Still by the place of the hero, not by its motion: a hero who stands gets small pushes (Nghé,
  // a person beside), and the time of a stop went back to zero again and again (#111, a play).
  const STILL_MOVE = 0.15; // blocks a second: slower than this is standing
  let stillAt = null;
  function watchStill(dt, heroAt) {
    const moved = stillAt ? Math.hypot(heroAt.x - stillAt.x, heroAt.z - stillAt.z) : 0;
    stillAt = { x: heroAt.x, z: heroAt.z };
    // A stop on a trip to a star is not a talk: the view does not turn by itself (#158: "The whole
    // picture keeps turning when I walk, so 'down-right' keeps changing."), and a roof over the hero
    // goes see-through instead (the window, src/world/fade.js). The view turns for the hero only at a
    // talk (the open of a talk below) or a task.
    stillWatch.step(dt, { moving: moved > STILL_MOVE * dt, route: Boolean(hero().route), stick: stick.active || keys.size > 0 });
  }


  const PUZZLE_AWAY = 6; // blocks (cells): a bubble of a puzzle goes when the hero is this far from its person
  // Greetings over the heads of the people, and the coins of broken pots.
  let bubbles = [];
  // Take away the lines of the other people when a person near the hero says a new line: one person
  // talks at a time (src/core/lines.js, #38).
  function talkOver(id) {
    const near = talksNear(getEntity(state, id)?.position, hero().position);
    const stay = linesAfter(bubbles, id, near);
    for (const b of bubbles) if (!stay.includes(b)) b.el.remove();
    bubbles = stay;
  }
  // icon: the button picture of an act (the example of a station, #37), in a bubble of its own over
  // the line of the person.
  // The voice of the bubbles (#60): the lines wait for their turn, and a bubble stays while its
  // line waits or is spoken. spoken: the line that the voice says now.
  const voiceQueue = createVoiceQueue();
  const lineVoice = (speaker) => voiceOf(speaker, { npcs: data.npcs.npcs, friends: data.friends.friends, voices: data.game.voices }, profile);
  let spoken = null;
  // The lines that the voice said, the last 40 (for the tests of the whole game on a device).
  const heard = [];
  const textOf = (line) => line.text ?? t(line.key, line.params);
  const sayLine = (line, opts = {}) => {
    heard.push({ key: line.key ?? null, text: textOf(line), voice: line.voice, again: Boolean(opts.force), ...(line.talk ? { talk: true } : {}) });
    if (heard.length > 40) heard.shift();
    if (line.text) speakText(line.text, undefined, { voice: line.voice, queue: true, hold: !line.talk, onEnd: opts.onEnd ?? null });
    // A line of a talk box may have a recorded file: it speaks with no queue of the browser voice.
    else speak(line.key, line.params, { voice: line.voice, hold: !line.talk, ...opts, ...(line.talk ? { queue: false } : {}) });
  };
  // The lines of a talk box go into the queue of the voice, after the lines that wait there (#106:
  // the line of a result came before the last numbers of a count), in order (kind world: never
  // dropped). A new line of a talk takes the place of the lines of an older line of a talk.
  // The end of a talk box: its lines that wait go, and the voice is silent about its choices (#229).
  function endTalk() {
    voiceQueue.forget((l) => l.talk);
    if (spoken?.line.talk) endLine();
  }
  function talkVoice(items, params) {
    endTalk();
    voiceQueue.forget(yieldsToTalk);
    if (spoken && yieldsToTalk(spoken.line)) endLine();
    for (const x of items) voiceQueue.offer({ id: 'talk', talk: true, key: x.key ?? null, text: x.text ?? null, params, voice: x.voice, kind: 'world', choice: x.choice ?? null }, speaking() || Boolean(spoken), performance.now() / 1000);
  }
  // A new screen (the quiz, a card, the map) empties the queue of the old one, and so does its end (#217: the lines
  // of the teacher came over the test, and the result of the test over the words of the mother). The line of a new
  // print stays with its card.
  // page: only the voice ends, and the lines that came while the page was open are said after it.
  function hushVoice({ page = false } = {}) {
    if (!page) voiceQueue.forget((l) => !ofCard(l));
    stopVoice();
    spoken = null;
  }
  // A page lies over the village (the page of the end, the map, the notebook): the voice belongs to it, and the lines of the
  // village wait (#237: "Cháu cứ chơi đi" cut the page of the end at its first word, and the best sentence was never heard).
  const paged = () => Boolean(ctx.ui.querySelector('.modal-layer'));
  // The line that the voice says now ends.
  function endLine() {
    if (!paged()) stopVoice();
    spoken = null;
  }
  // The lines that test(line) is true for stop: in the voice, in its queue, and in the bubbles.
  function stopLines(test) {
    voiceQueue.forget(test);
    if (spoken && test(spoken.line)) endLine();
    for (const b of bubbles.filter((x) => !x.icon && test(x.line))) b.el.remove();
    bubbles = bubbles.filter((x) => x.icon || !test(x.line));
  }
  const stopWayLines = () => stopLines(wayLine);
  // A line of a place, and the child is not there (#230).
  const farLine = (line) => Boolean(line) && !line.talk && placeLine(line.id, line.key) && !session.hears(line.id, line.key);
  function stepVoice() {
    if (bubbles.some((b) => farLine(b.line)) || farLine(spoken?.line) || voiceQueue.has(farLine)) stopLines(farLine);
    session.voiceIs(Boolean(spoken) || speaking() || voiceQueue.size() > 0);
    // A voice that sends no end (no voice on the device): the turn ends after the time that the
    // line takes to say, about 12 letters each second.
    // With no voice the line stays until a touch (#239).
    if (spoken && performance.now() > spoken.end && !reading()) spoken = null;
    // A talk box that waited for the count opens when the voice said it.
    if (heldScreen && (!voiceBusy() || performance.now() - heldAt > HELD_MAX)) openScreen(heldScreen, true);
    if (spoken || paged()) return;
    const line = voiceQueue.next(speaking(), performance.now() / 1000);
    if (!line) return;
    const now = { line, t: performance.now(), end: performance.now() + 600 + textOf(line).length * 85 };
    spoken = now;
    // A choice of the talk lights up while the voice says it (#139).
    if (line.talk) box?.light(line.choice ?? null);
    sayLine(line, {
      queue: true,
      onEnd: () => {
        if (spoken !== now) return;
        spoken = null;
        if (line.choice != null) box?.light(null);
      },
    });
  }
  const voiceHolds = (b) => Boolean(b.line) && (voiceQueue.waiting(b.id, b.line.key) || (spoken?.line.id === b.id && spoken.line.key === b.line.key));
  // A tap on a bubble, or on its person while the bubble shows, says the line again (#60).
  function sayAgain(id) {
    // A word of a count is never said again: a tap on the person in the middle of a count (to tie
    // the bundle) said one number two times (#61).
    const b = bubbles.find((x) => x.id === id && x.line && x.line.kind !== 'count');
    if (b) sayLine(b.line, { force: true });
    return Boolean(b);
  }
  // The bubbles that wait behind a line of what happened of the same person (#73: "Sắt nguội mất
  // rồi, nên cong." went, because the next line of the smith took its bubble in the same step).
  let laterBubbles = [];
  let sentAngle = null;
  let taskHereAt = 0; // the time when the view last asked the session for the task of the place
  let taskHereNow = null;
  const happenedHolds = (id) => bubbles.some((b) => b.id === id && !b.icon && b.line?.kind === 'world' && voiceHolds(b));
  function showLater() {
    if (!laterBubbles.length) return;
    const due = laterBubbles.filter((x) => !happenedHolds(x[0]));
    laterBubbles = laterBubbles.filter((x) => happenedHolds(x[0]));
    for (const args of due) showBubble(...args);
  }
  // avoid: the figures that the line names (#180: the bubble covered the new head of Gióng): the
  // bubble does not cover them.
  function showBubble(id, text, icon = null, line = null, avoid = []) {
    if (!icon && line?.kind !== 'world' && (happenedHolds(id) || laterBubbles.some((x) => x[0] === id))) {
      laterBubbles.push([id, text, icon, line]);
      return;
    }
    // A heart over Nghé is no line of a person.
    if (!icon && !String(id).startsWith('friend:')) talkOver(id);
    // A line of a person comes first: the card of a new print goes (the print stays in the
    // notebook; #90: the card covered the line of the row of the guess).
    if (!icon && printCard) stepPrint({ line: true });
    // A new line of a person takes the place of the last one (a mentor counts aloud, one word at a time).
    for (let i = bubbles.length - 1; i >= 0; i--) {
      if (bubbles[i].id !== id || Boolean(bubbles[i].icon) !== Boolean(icon)) continue;
      bubbles[i].el.remove();
      bubbles.splice(i, 1);
    }
    // A spoken line (not a word of a count) has a small button with the other language (#82).
    const textEl = h('span', { class: 'bubble-text', text });
    const other = !icon && line && line.kind !== 'count' && otherLineOn(ctx) ? h('button', { class: 'other-lang', type: 'button', text: otherLang().toUpperCase(), 'aria-label': t('ui.otherLine') }) : null;
    other?.addEventListener('click', (e) => {
      e.stopPropagation();
      // The longer line has room on the screen too (#230: its end was outside of a phone).
      otherOnce(ctx, textEl, line.key, line.params, line.voice, () => { const b = bubbles.find((q) => q.el === el); if (b) Object.assign(b, { width: el.offsetWidth, height: el.offsetHeight }); });
    });
    const el = icon ? h('div', { class: 'world-bubble icon' }, [img(`ui/${icon}`, 'bubble-icon')]) : h('div', { class: 'world-bubble' }, [textEl, other]);
    if (session.matView()) el.classList.add('at-mat'); // narrow, so that it has room beside the faces (#228)
    if (line) {
      el.classList.add('spoken');
      el.addEventListener('click', (e) => {
        e.stopPropagation();
        sayLine(line, { force: true });
        // A person or a thing under the bubble takes the tap too (#72: the line "Đi tìm bác thợ
        // rèn." stood over the teacher, and a tap on him only said the line again).
        if (busy || !alive) return;
        const p = local(e);
        const target = targetUnder(p);
        if (target && !target.ground) onTap(p);
      });
    }
    marks.append(el);
    // A longer line stays longer (a greeting of one line), and wraps (styles/main.css).
    bubbles.push({ id, el, age: 0, icon, line, avoid, life: lineLife(icon ? '' : text), width: el.offsetWidth, height: el.offsetHeight });
  }
  // The pips of the goal bar light up one at a time, while the person says how many (#61).
  function showPips() {
    [...taskPips.children].forEach((pip, i) => {
      pip.classList.remove('intro');
      pip.style.animationDelay = `${0.2 + i * 0.6}s`;
      void pip.offsetWidth;
      pip.classList.add('intro');
    });
  }
  // A tied bundle flies in an arc from the mat to its pip in the goal bar; the pip fills when it
  // lands (#61).
  function flyToPip(fromId) {
    const q = getEntity(state, fromId)?.position;
    if (!q || !taskPips.children.length) return;
    const start = view.project(q.x / 2, q.y / 2 + 0.6, q.z / 2);
    const el = h('i', { class: 'pip pip-bundle on flying-pip' });
    marks.append(el);
    pipsFlying += 1;
    updateHud();
    const t0 = performance.now();
    const tick = (now) => {
      const index = Math.max(0, (session.workCount()?.have ?? 1) - pipsFlying);
      const box = taskPips.children[index]?.getBoundingClientRect();
      const base = canvas.getBoundingClientRect();
      const end = box ? { x: box.left + box.width / 2 - base.left, y: box.top + box.height / 2 - base.top } : { x: start.x, y: 0 };
      const k = Math.max(0, Math.min(1, (now - t0) / 900));
      const e = k * k * (3 - 2 * k);
      el.style.transform = `translate(${start.x + (end.x - start.x) * e}px, ${start.y + (end.y - start.y) * e - Math.sin(k * Math.PI) * 60}px) translate(-50%, -50%) scale(${2 - k})`;
      if (k < 1 && alive) {
        requestAnimationFrame(tick);
        return;
      }
      el.remove();
      pipsFlying = Math.max(0, pipsFlying - 1);
      if (alive) updateHud();
    };
    requestAnimationFrame(tick);
  }
  // The end of a task (#62): a small seal of the calling flies from the person to the goal bar. It
  // lands on the pip that the task fills (the pip glows), or on the picture of the goal bar.
  function flySeal(fromId) {
    const q = figures.placeOf(fromId);
    if (!q) return;
    const start = view.project(q.x, q.y + (q.height ?? 1.5), q.z);
    const el = h('i', { class: 'flying-seal' });
    marks.append(el);
    sealsFlying += 1;
    updateHud();
    const t0 = performance.now();
    const target = () => {
      const pips = [...goalPips.children];
      const index = pips.filter((p) => p.classList.contains('on')).length;
      return !goalPips.hidden && pips[index] ? pips[index] : goalBtn.querySelector('.btn-icon');
    };
    const tick = (now) => {
      const box = target()?.getBoundingClientRect();
      const base = canvas.getBoundingClientRect();
      const end = box ? { x: box.left + box.width / 2 - base.left, y: box.top + box.height / 2 - base.top } : { x: start.x, y: 0 };
      const k = Math.max(0, Math.min(1, (now - t0) / 1100));
      const e = k * k * (3 - 2 * k);
      el.style.transform = `translate(${start.x + (end.x - start.x) * e}px, ${start.y + (end.y - start.y) * e - Math.sin(k * Math.PI) * 50}px) translate(-50%, -50%) rotate(${(1 - k) * 30}deg) scale(${1.6 - 0.6 * k})`;
      if (k < 1 && alive) {
        requestAnimationFrame(tick);
        return;
      }
      el.remove();
      sealsFlying = Math.max(0, sealsFlying - 1);
      if (!alive) return;
      const spot = target();
      updateHud();
      spot?.classList.remove('landed');
      void spot?.offsetWidth;
      spot?.classList.add('landed');
    };
    requestAnimationFrame(tick);
  }
  // The card of the new prints of a day (#8, #236), under the goal bar for a few seconds, in the evening. It has no voice;
  // at the first card of all bà says what the notebook is. It waits while a talk or a screen is open (the child reads).
  let printCard = null;
  const SLEEP_DARK = 1400; // milliseconds of the dark screen of a sleep (#155)
  const printQueue = [];
  // The cards come one at a time, at least PRINT_GAP apart, and never while a person speaks (#89:
  // the market line, the first card, and two more cards came in one moment).
  const PRINT_GAP = 3000; // milliseconds from the end of a card, or of the last line, to the next card
  let printGone = -Infinity;
  // The voice of a card comes with its card, never between two lines of a person (#94: during the
  // demonstration of the fisher, "Như thế này nhé.", two cards, and "Giờ đến lượt cháu." came
  // together): the cards wait while the voice speaks, PRINT_GAP after its last line, and while a
  // person does a move (a script of a mentor or of an example).
  let voiceAt = -Infinity;
  // The lines of a card of a print in the voice queue.
  let printEv = null; // the event of the card on the screen
  let printAt = 0; // the time when the card came
  let printSaid = 0; // the time when the voice last said a line of the card
  // The card goes, and its lines go with it: the voice never says a picture that is not on the screen (#214).
  // slide: the card goes into the button where the notebook is (#216), so that the child sees where the
  // picture is now. A card that comes again later goes with no slide.
  const dropPrint = ({ slide = true } = {}) => {
    voiceQueue.forget(ofCard);
    if (spoken && ofCard(spoken.line)) {
      stopVoice();
      spoken = null;
    }
    if (printCard && slide) slideCard(printCard);
    else printCard?.remove();
    printCard = null;
    printEv = null;
    printGone = performance.now();
  };
  const SLIDE = 450; // milliseconds: the way of the card to the button
  function slideCard(card) {
    const a = card.getBoundingClientRect();
    const b = menuBtn.getBoundingClientRect();
    card.classList.add('going');
    const way = `translate(${b.x + b.width / 2 - a.x - a.width / 2}px, ${b.y + b.height / 2 - a.y - a.height / 2}px) scale(0.12)`;
    const move = card.animate([{ transform: 'none', opacity: 1 }, { transform: way, opacity: 0.7 }], { duration: SLIDE, easing: 'ease-in', fill: 'forwards' });
    move.onfinish = () => {
      card.remove();
      menuBtn.classList.remove('got-print');
      void menuBtn.offsetWidth;
      menuBtn.classList.add('got-print');
    };
  }
  // The card is never over the hero, over a person who speaks or the line, or
  // over the small map (#216). It moves only when its place is not free.
  // Of the height of the screen: under it are the stick and the big button. A tall screen has more room (#236: the card with
  // four pictures lay over the child).
  const cardLow = (root) => (root.height > root.width ? 0.76 : 0.62);
  let cardAt = null; // { x, y, top }
  function placeCard() {
    if (!printCard) return;
    cardAt ??= { top: printCard.offsetTop };
    const bodies = [];
    for (const id of new Set(['hero', ...bubbles.filter((b) => !b.icon).map((b) => b.id)])) {
      const f = id ? figures.placeOf(id) : null;
      if (f) bodies.push(view.screenBox({ x0: f.x - 0.6, x1: f.x + 0.6, y0: f.y, y1: f.y + (f.height ?? 1), z0: f.z - 0.6, z1: f.z + 0.6 }));
    }
    const root = ctx.ui.getBoundingClientRect();
    for (const el of [miniBtn, ...bubbles.filter((b) => !b.icon).map((b) => b.el)]) {
      const r = el?.getBoundingClientRect();
      if (r?.width) bodies.push({ x0: r.x - root.x, y0: r.y - root.y, x1: r.right - root.x, y1: r.bottom - root.y });
    }
    const frame = { x0: 12, y0: cardAt.top, x1: root.width - 12, y1: root.height * cardLow(root) };
    const at = cardSpot({ w: printCard.offsetWidth, h: printCard.offsetHeight }, frame, bodies, cardAt.x === undefined ? null : cardAt);
    if (at.x === cardAt.x && at.y === cardAt.y) return;
    Object.assign(cardAt, { x: at.x, y: at.y });
    Object.assign(printCard.style, { left: `${at.x}px`, right: 'auto', top: `${at.y}px`, margin: '0' });
  }
  // What the card does now (src/core/printcard.js): it stays, it goes, or it goes and comes again later.
  function stepPrint({ screen = false, line = false } = {}) {
    if (!printCard) return;
    const now = performance.now();
    const saying = Boolean(spoken && ofCard(spoken.line));
    const unsaid = voiceQueue.has(ofCard);
    if (saying || unsaid) printSaid = now;
    const does = cardStep({ shown: now - printAt, quiet: now - printSaid, first: printCard.classList.contains('first'), unsaid, saying, screen, line });
    if (does === 'stay') return;
    if (does === 'back' && printEv) {
      if (printCard.classList.contains('first')) profile.notebook.told = false;
      printQueue.unshift(printEv);
    }
    dropPrint({ slide: does !== 'back' });
  }
  function pumpPrints() {
    const modal = ctx.ui.querySelector('.modal-layer');
    // A screen opens over the card: the card goes (the print stays in the notebook), so that it is
    // not a target next to the buttons of the screen. Its line leaves the voice queue with it, and
    // a card whose line did not play yet comes back after the screen (#162).
    stepPrint({ screen: Boolean(modal || box) });
    placeCard();
    if (speaking() || spoken || voiceQueue.size()) voiceAt = performance.now();
    // A card waits until the work is over and the hands are empty (#207: a card came over the share, with a
    // sack in the hands).
    if (printCard || printWait || !printQueue.length || box || busy || modal || session.legend() || session.workHere() || session.carried()) return;
    if (performance.now() - Math.max(printGone, voiceAt) < PRINT_GAP || query(state, 'script').length) return;
    showPrint(printQueue.shift());
  }
  // Is a figure on the screen now (its head, inside the canvas)?
  function onScreen(id) {
    const f = figures.placeOf(id);
    if (!f) return false;
    const q = view.project(f.x, f.y + (f.height ?? 1), f.z);
    return q.x >= 0 && q.y >= 0 && q.x <= size.width && q.y <= size.height;
  }
  // The card waits for its print, up to PRINT_WAIT ms (#170: on a slow phone some cards showed with
  // no picture).
  const PRINT_WAIT = 3000;
  let printWait = false; // a card waits for its print: no other card starts
  // A touch on the card opens the print big, with its word, and the next touch closes it (#229: four of five children
  // touched the card to see it, and it went away).
  function openPrint(print) {
    dropPrint({ slide: false });
    // The name that the child gave to Nghé (#77: "Mít, bạn của em"), and a word that the child did not hear yet (#154).
    const name = tn(print.titleKey);
    const words = wordGloss(ctx, name, print.titleKey);
    const layer = h('div', { class: 'modal-layer print-big' }, [h('div', { class: 'panel' }, [
      printOf(ctx, print, 260),
      h('span', { class: 'print-name', text: name }),
      ...words.map((w) => h('small', { class: 'print-word', text: w })),
    ])]);
    layer.addEventListener('click', () => { layer.remove(); hushVoice(); });
    ctx.ui.append(layer);
    hushVoice();
    speakText([name, ...words].join('. '), undefined, { voice: lineVoice(null), queue: true });
  }
  const PRINTS = 4; // the pictures on the card; the notebook has them all
  function showPrint(ev, waited = 0) {
    // The first card of all says also what the notebook is. It comes with empty hands and with no work
    // (#191), and it is as small as each other card (#216: it covered the first ride).
    const first = !profile.notebook?.told;
    const some = ev.prints.slice(0, PRINTS);
    const pics = some.map((print) => printOf(ctx, print, 48));
    printWait = false;
    if (pics.some((pic) => pic.classList?.contains('portrait-wait')) && waited < PRINT_WAIT) {
      printWait = true;
      const box = h('div', { style: { position: 'absolute', left: '-9999px' } }, pics);
      ctx.ui.append(box);
      setTimeout(() => {
        box.remove();
        if (alive) showPrint(ev, pics.some((pic) => pic.classList.contains('portrait-wait')) ? waited + 150 : PRINT_WAIT);
      }, 150);
      return;
    }
    // The card shows the picture of the notebook next to the new prints, so that a child who
    // does not know the word "sổ tay" sees what it is (#72). A touch on a print opens it big; the small button with the
    // notebook opens the notebook (#207).
    const book = button(null, (e) => { e?.stopPropagation(); dropPrint(); modals.notebook?.(ctx); }, { cls: 'print-open', icon: 'ui/notebook', aria: t('ui.notebook') });
    const card = h('div', { class: first ? 'print-card first' : 'print-card' }, [
      book,
      h('span', { class: 'print-row' }, some.map((print, i) => h('button', { type: 'button', class: 'note-print', 'aria-label': tn(print.titleKey), onclick: () => openPrint(print) }, [waited ? printOf(ctx, print, 48) : pics[i]]))),
      h('span', { text: t('note.today') }),
    ]);
    ctx.ui.append(card);
    printCard = card;
    printEv = ev;
    cardAt = null;
    placeCard();
    printAt = performance.now();
    printSaid = printAt;
    // The word "sổ tay" is said one time (#81), by bà, and the menu button (where the notebook is) glows.
    if (first) {
      profile.notebook ??= { seen: {} };
      profile.notebook.told = true;
      voiceQueue.offer({ id: 'print-first', key: 'note.first', params: {}, voice: lineVoice('grandma'), kind: 'line' }, speaking() || Boolean(spoken), performance.now() / 1000);
      menuBtn.classList.remove('glow-once');
      void menuBtn.offsetWidth;
      menuBtn.classList.add('glow-once');
    }
  }
  // The lights of the bursts of a success (#62): a warm light for a moment, also at night.
  let cheerLights = [];
  const CHEER_LIGHT = 1.4; // seconds
  // The lamp of the basket of the healer, from the corner of the basket (half blocks; the part
  // 'lamp' of the figure 'basket', src/world/figures.js).
  const BASKET_LAMP = { x: 5.25, y: 2.9 };
  // The lamps of the work (#65, src/world/figures.js): their flame at dusk and at night.
  const WORK_LAMPS = new Set(['work-lamp', 'oil-lamp', 'work-torch']);
  const LAMP_AT = { song: { x: 0, y: 3.6 }, 'work-lamp': { x: 0.7, y: 2.05 }, 'oil-lamp': { x: 0, y: 1.2 }, 'work-torch': { x: 0, y: 3.35 } };

  // A thing (a coin) flies in an arc from an entity to its counter in the HUD. The counter ticks
  // up when it lands.
  const GIFT_HOLD = 450; // ms: the thing shows over the hand of the giver
  const GIFT_FLY = 900; // ms: the way to the basket
  // look: the figure that flies (the lump of ore, #202), or null for the picture of the item.
  function flyToCounter(fromId, item, delay, look = null) {
    // A figure that is new in this step (a plank that became deck) has no drawn place yet: use
    // the place of its entity.
    const q = getEntity(state, fromId)?.position;
    const f = figures.placeOf(fromId) ?? (q ? { x: q.x / 2, y: q.y / 2, z: q.z / 2 } : null);
    const counter = counts.querySelector(`[data-item="${slotOf(item)}"]`);
    if (!f || !counter || !data.items.items[item]) {
      updateHud();
      return;
    }
    flying[item] = (flying[item] ?? 0) + 1;
    updateHud();
    // The thing comes out of the hand of the giver, big for a moment, and then flies to the basket.
    const start = view.project(f.x, f.y + (f.height ? f.height * 0.6 : 1.2), f.z);
    const el = look ? portraitCanvas(ctx, looks[look], { framing: 'print', size: 56, cls: 'flying-item flying-look' }) : img(data.items.items[item].art, 'flying-item');
    marks.append(el);
    const t0 = performance.now() + delay * 1000;
    const tick = (now) => {
      const box = (counts.querySelector(`[data-good="${item}"]`) ?? counts.querySelector(`[data-item="${slotOf(item)}"] .count-icon`))?.getBoundingClientRect();
      const base = canvas.getBoundingClientRect();
      const end = box ? { x: box.left + box.width / 2 - base.left, y: box.top + box.height / 2 - base.top } : { x: start.x, y: 0 };
      const k = Math.max(0, Math.min(1, (now - t0 - GIFT_HOLD) / GIFT_FLY));
      const up = Math.max(0, Math.min(1, (now - t0) / GIFT_HOLD));
      const e = k * k * (3 - 2 * k);
      const x = start.x + (end.x - start.x) * e;
      const y = start.y + (end.y - start.y) * e - up * 24 * (1 - k) - Math.sin(k * Math.PI) * 60;
      el.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%) scale(${(0.4 + 1.2 * up) * (1 - k * 0.5)})`;
      if (k < 1 && alive) {
        requestAnimationFrame(tick);
        return;
      }
      el.remove();
      flying[item] = Math.max(0, (flying[item] ?? 1) - 1);
      if (!alive) return;
      updateHud();
      ctx.bus.emit('sound', 'pickup');
      // The small picture of the good is big for a moment, so that the child sees where it went.
      const small = counts.querySelector(`[data-good="${item}"]`);
      const c = small ?? counts.querySelector(`[data-item="${slotOf(item)}"]`);
      const cls = small ? 'landed' : 'tick';
      c?.classList.add(cls);
      setTimeout(() => c?.classList.remove(cls), small ? 1600 : 300);
    };
    requestAnimationFrame(tick);
  }

  // The events of the session and of the world: the screens, the sounds, the HUD, and the
  // bursts of the world.
  function flush() {
    for (const ev of session.events()) handle(ev);
  }
  function handle(ev) {
    if (ev.type === 'tie') flyToPip(ev.id);
    if (ev.type === 'press') ctx.diary?.answer(ev);
    if (ev.type === 'petted' || ev.type === 'answer') ctx.diary?.did('pet'); // an animal answers a tap
    switch (ev.type) {
      case 'open':
        // "Sáng rồi!" comes with the light, and not in the dark of the sleep (#236).
        if (ev.textKey === 'rest.morning') setTimeout(() => openScreen(ev), SLEEP_DARK + 300);
        else openScreen(ev);
        return;
      case 'close':
        if (ev.screen === 'dialogue' || ev.screen === 'say') {
          marksLine = false;
          facePulse = null;
          heldScreen = null;
          box?.close();
          box = null;
          endTalk();
        } else {
          bookScreen?.remove();
          bookScreen = null;
        }
        return;
      case 'busy':
        busy = ev.on;
        if (busy) dropInput();
        else quietUntil = performance.now() + QUIET_AFTER_TALK;
        return;
      case 'halt': dropInput(); return;
      case 'hud': updateHud(); return;
      case 'sound': ctx.bus.emit('sound', underVoice(ev.sound, speaking() || Boolean(spoken))); return;
      case 'tapfx': showTap(ev.x, ev.y, ev.h); return;
      case 'nope':
        // A press that cannot do its act now: a short sound and a small shake say "not now", never
        // silence (#184).
        actBtn.classList.remove('shake');
        void actBtn.offsetWidth;
        actBtn.classList.add('shake');
        ctx.bus.emit('sound', 'nope');
        return;
      case 'pulse':
        // A press while a new picture settles, with the act of the old picture gone: the button
        // pulses once (#60).
        if (!ev.id) {
          actBtn.classList.remove('nudge');
          void actBtn.offsetWidth;
          actBtn.classList.add('nudge');
          return;
        }
        figures.pulse(ev.id);
        return;
      case 'cue':
        baseGlow = [[...ev.ids, ...(ev.glows ?? [])], ev.spots, ev.rings, [...(ev.bobs ?? []), ...(ev.glows ?? [])]];
        showGlow();
        return;
      case 'glowSeq':
        // The post of an enemy that stands does not cut the glow of a line (#166).
        if (ev.stand && seq) return;
        startSeq(ev.ids);
        return;
      // The head of the hamlet points at a station: its star (or its arrow at the edge) pulses.
      case 'starPulse': starPulse = { id: ev.id, t: STAR_PULSE }; return;
      // The hand shows the way (#241): the voice says it, and the face of the next step pulses, also at the edge.
      case 'way': {
        const m = markers().find((x) => x.main) ?? markers().find((x) => !x.side);
        if (!m) return;
        starPulse = { id: null, way: m.who ?? m.key, t: STAR_PULSE };
        sayStar(m, true);
        return;
      }
      case 'workView':
        // An offer shows its things and does not turn the view (turn: false, #149).
        turnToWork(ev.points, ev.sight, ev.person, ev.key, { turn: ev.turn !== false });
        // The things of a puzzle fade nothing in front of them (#110: a bamboo covered the landing).
        if (work) work.fade = ev.key === 'puzzle';
        return;
      // A new print in the notebook (#8): a small card at the top for a moment.
      case 'notebook': printQueue.push(ev); return;
      // A sleep until the dawn (#155): the screen goes dark for a short time, then the morning.
      case 'sleep': {
        const veil = h('div', { class: 'sleep-veil', 'aria-hidden': 'true' });
        ctx.ui.append(veil);
        setTimeout(() => veil.classList.add('gone'), SLEEP_DARK);
        setTimeout(() => veil.remove(), SLEEP_DARK + 900);
        return;
      }
      // A work or a game starts: the older lines of the way stop, with their bubbles (#212).
      case 'workStart':
        stopWayLines();
        return;
      // Experience (#8): the shoot of the bamboo grows; at a new level a new section grows and shines.
      case 'growth':
        askToStay(); // a work is finished: the save is worth a place that stays (#240)
        drawBamboo(ev.up, true);
        if (ev.up) ctx.bus.emit('sound', 'win');
        return;
      // A success in a task (#62): a burst of leaves from the thing, with its own light; at the end
      // of the task, the seal flies to the goal bar.
      case 'cheer':
        if (ev.at) {
          const at = { x: ev.at.x / 2, y: ev.at.y / 2 + 0.4, z: ev.at.z / 2 };
          figures.burst(at.x, at.y, at.z, 'leaves', ev.end ? 18 : 10);
          cheerLights.push({ ...at, t: performance.now() });
        }
        if (ev.end && ev.by) flySeal(ev.by);
        return;
      // The things that a line of a talk names (#62): they glow, and the view shows them above the
      // talk box. An empty list ends it.
      case 'names':
        baseGlow = [ev.ids, ev.spots, ev.ids, ev.bobs];
        startSeq(ev.seq ?? []);
        namePoints = [...ev.ids.map((id) => ({ id })), ...ev.spots.map((spot) => ({ spot }))];
        if (ev.points.length) {
          turnToWork(ev.points, ev.points, null, null, { turn: false });
          work.talk = true;
        } else if (work) work.talk = false;
        return;
      // The big button glows one time: the next press finishes the task (#89).
      case 'actGlow':
        actBtn.classList.remove('glow-once');
        void actBtn.offsetWidth;
        actBtn.classList.add('glow-once');
        return;
      case 'goalShow':
        updateHud();
        showPips();
        return;
      case 'gift':
        for (const [item, n] of Object.entries(ev.give)) {
          for (let i = 0; i < n; i++) flyToCounter(ev.from, item, ev.delay + i * 0.25, ev.look ?? null);
        }
        return;
      case 'raid':
        raidView.event(ev);
        return;
      case 'lose':
        for (const [item, n] of Object.entries(ev.take)) for (let i = 0; i < n; i++) flyFromCounter(ev.to, item, i * 0.15);
        return;
      case 'wakeHome':
        // The child wakes at home (#196): the scene starts again at the place that the session saved.
        fade.classList.add('on');
        setTimeout(() => { if (alive) ctx.go('village', { arrive: true, name: ev.name }); }, 400);
        return;
      case 'visit':
        // The way to an activity of the practice links from inside the game (#223: bà asks the child to Tết).
        fade.classList.add('on');
        setTimeout(() => { if (alive) ctx.go('village', { practice: activityOf(data.practice, ev.id), arrive: true }); }, 400);
        return;
      case 'goLand':
        // A boat of a story takes the child to another land, or home (#224).
        fade.classList.add('on');
        setTimeout(() => { if (alive) ctx.go('village', { map: ev.to.map, at: { x: ev.to.x, y: ev.to.y }, arrive: true }); }, 400);
        return;
      case 'goBack':
        // "Go back" at the end of a practice: a short change to the place before the visit (or
        // to the start of the game, when the profile had no place).
        fade.classList.add('on');
        setTimeout(() => { if (alive) ctx.go('village', ev.to ? { map: ev.to.map, at: { x: ev.to.x, y: ev.to.y }, arrive: true } : { arrive: true }); }, 400);
        return;
      default: worldEvent(ev);
    }
  }
  // The moment for the ears (#222, src/ui/audio.js): the place of the hero with all that sounds near it, and what goes on.
  function soundScene(sk) {
    const hero = getEntity(state, 'hero').position;
    const hour = (state.clock.minutes % 1440) / 60;
    // The wind in the leaves: a soft hiss, louder while a gust goes over the paddies and the hedges.
    const g = gustsAt(state.seed, state.tick * STEP, data.day?.ambient);
    const pots = [];
    const fires = [];
    const children = [];
    const roosters = [];
    for (const e of state.entities) {
      if (!e.position || e.hidden) continue;
      if (/^life:.*:0$/.test(e.id) && e.look?.startsWith?.('chicken')) roosters.push(e.position);
      else if (/child/.test(e.id)) children.push(e.position);
    }
    const work = session.workSounds();
    if (work?.pot) pots.push(work.pot);
    if (work?.fire) fires.push(work.fire);
    if (mealAt(hour, data.day?.ambient)) for (const k of nearby().kitchens) fires.push({ x: k.x * 2, z: k.z * 2 });
    return {
      raid: session.raiding(), hush: session.hush() || Boolean(work?.hush), tune: work?.tune ?? null, pot: Boolean(work?.pot), tet: Boolean(work?.tet) || session.festive() || isTet(dayIndex(state.clock.minutes), data.day?.ambient), hour,
      place: { hero, near: nearGround((x, z) => tileMap.groundAt(Math.floor(x / 2), Math.floor(z / 2)), hero), fires, pots, children, roosters, hour, night: sk.night, rain: Math.max(sk.rain, session.workSky()?.rain ?? 0), wind: Math.max(g.paddy, g.hedge), az: view.angle },
    };
  }
  // What the world did in a step: sounds, hearts, splashes, and dust.
  function worldEvent(ev) {
    // The child stands at another place now: the picture comes out of the dark (#237).
    if (ev.type === 'dark') {
      fade.classList.add('now', 'on');
      setTimeout(() => fade.classList.remove('now', 'on'), DARK_MS);
      return;
    }
    if (ev.type === 'deed') { voiceQueue.deed(ev.n); return; }
    // A hint goes when the child does what it says (#77): its bubble, and its line if it still waits.
    if (ev.id === 'hero' && ev.type === 'put') {
      voiceQueue.forget((l) => doneBy(l.key, ev.type));
      for (const b of bubbles.filter((x) => !x.icon && doneBy(x.line?.key, ev.type))) b.el.remove();
      bubbles = bubbles.filter((x) => x.icon || !doneBy(x.line?.key, ev.type));
    }
    if (ev.id === 'sky') {
      // The drum of the đình and a cock crow at dawn; the lanterns and a far temple bell at dusk.
      ctx.bus.emit('sound', ev.type === 'dawn' ? 'drum' : 'lantern');
      ctx.bus.emit('sound', ev.type === 'dawn' ? 'crow' : 'bell');
      return;
    }
    // A sound of the world is softer far away, and the same sound does not play again and again
    // (#49, src/core/hearing.js).
    if (ev.sound) {
      const now = performance.now() / 1000;
      const volume = hearing.hear(ev, state, now);
      if (volume > 0) {
        ctx.bus.emit('sound', { name: ev.sound, volume });
        if (soundsHeard.length < 5000) soundsHeard.push({ name: ev.sound, t: now, id: ev.id });
      }
    }
    if (ev.type === 'petted') showBubble(ev.id, '♥');
    // The hoofs of Nghé come down: dust on land, drops in the water (#216).
    if (ev.type === 'hopped' && ev.id !== 'hero') {
      setTimeout(() => {
        const f = alive ? figures.placeOf(ev.id) : null;
        if (f) figures.burst(f.x, f.y + 0.1, f.z, getEntity(state, ev.id)?.motion?.wade ? 'splash' : 'dust', 10);
      }, 500);
    }
    // The example of a station: the button picture of each act over the person.
    if (ev.type === 'shows') showBubble(ev.id, null, ev.icon);
    raidView.event(ev);
    // A raid: dust where a stone lands, a trap snaps, or Gióng strikes; water and lightning splash.
    // An enemy who stops on the line of a post stamps: a small puff at the feet (#151).
    if (ev.type === 'land' || ev.type === 'water' || ev.type === 'shock' || ev.type === 'spark' || ev.type === 'flame' || ev.type === 'stamp') {
      const q = ev.at;
      if (q) figures.burst(q.x / 2, session.env.groundY(q.x / 2, q.z / 2) / 2 + 0.2, q.z / 2, ev.type === 'water' || ev.type === 'shock' ? 'splash' : 'dust', ev.type === 'land' || ev.type === 'stamp' ? 5 : 12);
    }
    // A change of the terrain: its chunks build again, with a puff of dust.
    if (ev.type === 'felled' || ev.type === 'dug') {
      view.edit(ev.chunks);
      const at = ev.at ?? null;
      if (at) figures.burst(at[0] + 0.5, at[1] + 1, at[2] + 0.5, 'dust', 10);
    }
    if (ev.type === 'legend') {
      showLegend(ev.on);
      return;
    }
    if (ev.type === 'legendLine') {
      legendSay(ev.textKey, ev.speaker);
      return;
    }
    // The line of the night goes at the rooster (#213).
    if (ev.type === 'legendQuiet') {
      if (legendBox) legendBox.hidden = true;
      if (ev.pressed) hushVoice(); // a press ended the line, and the scene goes on (#217)
      return;
    }
    // The hero has the yellow band now (#198): the figure and the face of the corner get it.
    if (ev.type === 'heroBand') {
      figures.forget('hero');
      heroFace.querySelector('.mini-portrait')?.replaceChildren(portraitCanvas(ctx, heroLookOf(ctx), { size: 44 }));
      return;
    }
    // The hammer of the smith on the bar (#200).
    if (ev.type === 'forgehit') {
      figures.burst(ev.x / 2, session.env.groundY(ev.x / 2, ev.z / 2) / 2 + 0.8, ev.z / 2, 'spark', 8);
      return;
    }
    // The moments of a scene of the legend (#195): the whip breaks, the clump comes out, the blow.
    if (ev.type === 'whipcrack' || ev.type === 'uproot' || ev.type === 'bamboohit') {
      const y = session.env.groundY(ev.x / 2, ev.z / 2) / 2;
      figures.burst(ev.x / 2, y + (ev.type === 'uproot' ? 0.2 : 2), ev.z / 2, 'dust', ev.type === 'whipcrack' ? 10 : 18);
      return;
    }
    if (ev.type === 'snap' || ev.type === 'strike' || ev.type === 'butt') {
      // A trap that snaps, a piece of the stem that breaks (at), or the band of the teacher.
      const f = ev.at ? { x: ev.at.x / 2, y: session.env.groundY(ev.at.x / 2, ev.at.z / 2) / 2, z: ev.at.z / 2 } : figures.placeOf(ev.type === 'snap' ? ev.trap ?? ev.id : ev.id);
      if (f) figures.burst(f.x, f.y + 0.3, f.z, 'dust', 10);
    }
    // A plank falls into the river: a splash. The bridge takes solid form: dust along the deck.
    if (ev.type === 'float' || ev.type === 'crack') {
      const q = ev.at ?? getEntity(state, ev.id)?.position;
      if (q) figures.burst(q.x / 2, 1.6, q.z / 2, 'splash', 12);
    }
    if (ev.type === 'solid') {
      const z = getEntity(state, ev.id)?.zone;
      if (z) for (let k = z.from; k < z.from + z.gap; k += 2) figures.burst(z.cx / 2, z.deckY / 2, k / 2, 'dust', 4);
    }
    // A commit at a placement: the child never sees the skill event; with ?debug=1 in the
    // address, a small panel shows it.
    if (ev.type === 'skill') logSkill(ev);
    // The small joys: a puddle that the hero walks into, and a frog that dives into the river.
    if ((ev.type === 'splash' && ev.id !== 'hero') || ev.type === 'dive') {
      const q = ev.at;
      if (q) figures.burst(q.x / 2, session.env.groundY(q.x / 2, q.z / 2) / 2 + (ev.type === 'dive' ? 0.6 : 0.1), q.z / 2, 'splash', ev.type === 'dive' ? 8 : 10);
    }
    if (ev.id === 'hero' && ev.type === 'splash') {
      const q = hero().position;
      figures.burst(q.x / 2, q.y / 2 + 0.6, q.z / 2, 'splash', 18);
    }
    if (ev.id === 'hero' && ev.type === 'placed') view.jump(hero().position.x / 2, hero().position.y / 2 + 1.5, hero().position.z / 2);
  }

  // The sign of a side thing (#207): the face of its person or its picture, with no star and no arrow.
  const signPool = [];
  // The marks on the world: quest stars over the targets, arrows at the edge for targets out of
  // view, the ring of a tap, and the stick.
  const starPool = [];
  const arrowPool = [];
  function pooled(pool, make) {
    return (i) => {
      if (!pool[i]) {
        pool[i] = make();
        marks.append(pool[i]);
      }
      pool[i].hidden = false;
      return pool[i];
    };
  }
  // A tap on a star (or on an arrow at the edge) walks the hero toward its goal (#44): children
  // tap the star, because the star is where they must go. The walk goes on along the roads to the
  // goal, or to the ferry on the way (#53).
  const starTap = (e) => {
    e.preventDefault();
    e.stopPropagation();
    const m = e.currentTarget.mark;
    if (!m || !alive) return;
    // During the line about the round marks with a face, a tap on a face is the tap of the line (#81): the talk goes
    // on, and at its end the hero walks (#241: the box closed, and the child stood there and touched again).
    if (busy && !(marksLine && session.touches({ ground: { x: m.x, y: m.y } }))) return;
    ctx.log('action', { kind: 'star' });
    const r = e.currentTarget.getBoundingClientRect();
    const base = canvas.getBoundingClientRect();
    countTap({ x: r.left + r.width / 2 - base.left, y: r.top + r.height / 2 - base.top }, true);
    sayStar(m);
    // The star of a riddle is a tap on its person: the walk ends with the riddle (#181).
    touched('tap', { on: 'star', who: m.who ?? m.by ?? null }, null, { type: 'tap', target: m.side && m.person ? { person: m.person } : { ground: { x: m.x, y: m.y, h: m.h, thing: false, object: null, goal: true } } });
    nearAgain();
  };
  const tappable = (el) => {
    el.addEventListener('pointerdown', starTap);
    return el;
  };
  // A star shows the small face of its person in its disc, also at the edge of the screen (#62).
  const face = () => h('span', { class: 'star-face' });
  const starAt = pooled(starPool, () => tappable(h('div', { class: 'world-star' }, [img('ui/star', 'star-pic'), face()])));
  const arrowAt = pooled(arrowPool, () => tappable(h('div', { class: 'edge-arrow' }, [h('div', { class: 'edge-star' }, [img('ui/star', 'star-pic'), face()])])));
  const signAt = pooled(signPool, () => tappable(h('div', { class: 'world-sign' }, [face()])));
  // The face of the owner of a mat of the share (#167).
  const ownerPool = [];
  // The face of the owner on a mat of the share: at least 40 points wide (#185: the faces were too
  // small to read, and a girl of grade 2 put a sack on the mat of Gióng and thought it was hers).
  const OWNER = 44;
  const SIGN = 30; // CSS pixels: the picture in the sign of a side thing
  const MAT_HALF = 0.85; // blocks from the middle of a mat to its edge
  const ownerAt = pooled(ownerPool, () => h('div', { class: 'mat-owner', 'aria-hidden': 'true' }, [face()]));
  // The face of a person in the disc of a star, or the picture of a thing (#154: the ore, a soldier,
  // the pots of bà lang), so that the child sees what is there.
  function setFace(el, who, thing = null, size = 20) {
    const slot = el.querySelector('.star-face');
    const key = who ?? (thing ? `thing:${thing}` : '');
    if (slot.dataset.who === key) return;
    slot.dataset.who = key;
    const person = who ? speakerLookOf(ctx, who) : null;
    const look = person ?? (thing ? data.figures.figures[thing] ?? null : null);
    slot.replaceChildren(...(look ? [portraitCanvas(ctx, look, { framing: person ? 'bust' : printFraming(look), size })] : []));
    slot.classList.toggle('star-thing', !person && Boolean(look));
    slot.hidden = !look;
  }
  // A tap on a star says where it goes, before the walk (#62): "Đi tìm bà lang." The hero says it,
  // in the voice of the hero, as a line of a bubble (#60).
  // The targets whose star said its line: a star says it one time (#163: "every single tap, it's
  // kind of annoying").
  const starSaid = new Set();
  function sayStar(m, again = false) {
    const once = `${m.key}|${m.target ?? m.who ?? m.by ?? ''}`;
    if (starSaid.has(once) && !again) return;
    starSaid.add(once);
    const by = m.who ?? m.by ?? null;
    // A person with the name of another person (Gióng in the sky, #173: the voice said "Đi tìm
    // npc.giong-sky.name."): its name key.
    const name = by ? namesOf(data, mapData.region)[by] ?? { key: data.npcs?.npcs?.[by]?.nameKey ?? `npc.${by}.name` } : null;
    const who = name ? t(name.key, name.params) : '';
    const star = starLine(m.key, name ? { key: name.key, text: who } : null, { side: Boolean(m.side && m.by), lang: lang() });
    const key = star.key;
    const params = { who: star.who, ...(m.name ? { thing: { key: m.name } } : {}) };
    const line = { id: 'hero', key, params, voice: lineVoice('hero'), kind: 'line' };
    // A word of the line that the child hears the first time: its line right after it (#139: "Đi
    // tìm anh tiều phu." came before "Tiều phu là người đốn củi.").
    const words = wordGloss(ctx, tn(line.key, params), line.key);
    showBubble('hero', [tn(line.key, params), ...words].join('\n'), null, line);
    voiceQueue.offer(line, speaking() || Boolean(spoken), performance.now() / 1000);
    for (const text of words) voiceQueue.offer({ id: 'hero', key: null, text, params: {}, voice: line.voice, kind: 'world' }, true, performance.now() / 1000);
  }
  // The pulse of the star of a station (seconds left), when the head of the hamlet points at it.
  // The pointers over the things that a line of a talk names (#62).
  const pointerPool = [];
  const pointerAt = pooled(pointerPool, () => h('div', { class: 'name-pointer', 'aria-hidden': 'true' }));
  let namePoints = [];
  // The glow of the cue or of a line, and the things that glow one after another on top of it
  // (#85: the rows of the guess at the bridge, two rounds).
  let baseGlow = [[], [], [], []];
  let seq = null;
  const SEQ_STEP = 0.7; // seconds for each thing
  const HOP_FIRST = 0.3; // seconds from the start of a count aloud to its first word
  const HOP_PACE = 0.55; // seconds for each word of a count aloud
  const SEQ_ROUNDS = 2;
  function startSeq(ids) {
    seq = ids.length ? { ids, t: 0 } : null;
    showGlow();
  }
  function stepSeq(dt) {
    if (!seq) return;
    const k = Math.floor(seq.t / SEQ_STEP);
    seq.t += dt;
    if (seq.t >= SEQ_STEP * seq.ids.length * SEQ_ROUNDS) seq = null;
    if (!seq || Math.floor(seq.t / SEQ_STEP) !== k) showGlow();
  }
  function showGlow() {
    const [ids, spots, rings, bobs] = baseGlow;
    const one = seq ? [seq.ids[Math.floor(seq.t / SEQ_STEP) % seq.ids.length]] : [];
    figures.glow([...ids, ...one], spots, [...rings, ...one], bobs);
  }
  const STAR_PULSE = 1.6;
  const MAIN_STAR = 1.3; // the scale of the star of the next step of the story (#62)
  const WAIT_STAR = 1.7; // at the edge: the face of the story that waits (#233), and the faces beside it
  const SMALL_STAR = 0.7;
  const starSize = (m, edge = false) => (m.small ? SMALL_STAR : edge && m.big ? WAIT_STAR : m.main ? MAIN_STAR : 1);
  let starPulse = null;
  const namePulse = (m) => {
    const i = facePulse ? facePulse.list.indexOf(m.who) : -1;
    if (i < 0) return 1;
    const dt = (performance.now() - facePulse.t0) / 1000 - (FACE_FIRST + i * FACE_PACE);
    return dt >= 0 && dt < 1 ? 1 + 0.6 * Math.sin(Math.PI * dt) : 1;
  };
  const pulseOf = (m) => (marksLine ? 1.15 + 0.2 * Math.sin(time * 6) : starPulse && (starPulse.way ? (m.who ?? m.key) === starPulse.way : m.id === starPulse.id) ? 1 + 0.6 * Math.sin((Math.PI * starPulse.t) / STAR_PULSE) : namePulse(m));
  // The boxes of the controls (the stick and the buttons) on the screen, and of the hero: the marks
  // keep off them (src/world/marks.js, #53). The boxes of the buttons come again twice a second.
  let controlBoxes = [];
  let controlsAge = Infinity;
  function controlsNow(canvasRect) {
    if ((controlsAge += 1 / 60) < 0.5) return controlBoxes;
    controlsAge = 0;
    const box = (r) => ({ x0: r.left - canvasRect.left, y0: r.top - canvasRect.top, x1: r.right - canvasRect.left, y1: r.bottom - canvasRect.top });
    controlBoxes = [...turns.querySelectorAll('button')].filter((b) => !b.hidden && b.offsetParent).map((b) => box(b.getBoundingClientRect()));
    if (stick.show) {
      const home = stickHome();
      controlBoxes.push({ x0: home.x - STICK_R, y0: home.y - STICK_R, x1: home.x + STICK_R, y1: home.y + STICK_R });
    }
    return controlBoxes;
  }
  // The box of the small map on the screen, or null.
  function miniBox(canvasRect) {
    if (miniBtn.hidden || !miniBtn.offsetParent) return null;
    const r = miniBtn.getBoundingClientRect();
    return { x0: r.left - canvasRect.left, y0: r.top - canvasRect.top, x1: r.right - canvasRect.left, y1: r.bottom - canvasRect.top };
  }
  function heroBox() {
    const f = figures.placeOf('hero');
    if (!f) return null;
    const feet = view.project(f.x, f.y, f.z);
    const head = view.project(f.x, f.y + (f.height ?? 1.6), f.z);
    const half = Math.max(14, (feet.y - head.y) * 0.3);
    return { x0: feet.x - half, y0: head.y, x1: feet.x + half, y1: feet.y };
  }
  // The minimap: the ground near the hero (again when the hero comes to a new cell or the view
  // turns), and the dots of the hero, the people of the story, and the stars, about five times a
  // second.
  const mini = miniCanvas.getContext('2d');
  let miniKey = '';
  let miniAge = 0;
  function drawMini(stars) {
    if ((miniAge += 1) % 12 !== 0 || !alive) return;
    const hp = hero().position;
    const cx = hp.x / 2;
    const cz = hp.z / 2;
    const az = view.angle;
    const s = MINI.size / (2 * MINI.radius);
    const key = `${Math.floor(cx)}:${Math.floor(cz)}:${az.toFixed(2)}:${stars.length}`;
    if (key === miniKey && miniAge % 60 !== 0) return;
    miniKey = key;
    mini.setTransform(DPR, 0, 0, DPR, 0, 0);
    mini.clearRect(0, 0, MINI.size, MINI.size);
    mini.save();
    mini.beginPath();
    mini.arc(MINI.size / 2, MINI.size / 2, MINI.size / 2, 0, Math.PI * 2);
    mini.clip();
    mini.fillStyle = C.paperDeep;
    mini.fillRect(0, 0, MINI.size, MINI.size);
    // The ground: the cells turned as the view (canvas rotate by the angle of the view).
    mini.translate(MINI.size / 2, MINI.size / 2);
    mini.rotate(az);
    const hx = Math.floor(cx);
    const hz = Math.floor(cz);
    for (let dz = -MINI.radius; dz <= MINI.radius; dz++) {
      for (let dx = -MINI.radius; dx <= MINI.radius; dx++) {
        if (!onMini(dx, dz, MINI.radius + 1)) continue;
        const x = hx + dx;
        const z = hz + dz;
        const type = tileMap.type(x, z);
        if (!type) continue;
        mini.fillStyle = C[miniKind(type, tileMap.solidAt(x, z))] ?? C.paperDeep;
        mini.fillRect((x - cx) * s, (z - cz) * s, s + 0.4, s + 0.4);
      }
    }
    mini.restore();
    const dot = (p, color, r) => {
      if (!onMini(p.x - cx, p.y - cz)) return;
      const q = toMini(p.x - cx, p.y - cz, az);
      mini.beginPath();
      mini.arc(MINI.size / 2 + q.x, MINI.size / 2 + q.y, r, 0, Math.PI * 2);
      mini.fillStyle = color;
      mini.fill();
      mini.lineWidth = 1;
      mini.strokeStyle = C.ink;
      mini.stroke();
    };
    // The people of the village, the stars of the story, and the hero in the middle.
    for (const p of persons()) dot({ x: p.x, y: p.y }, C.paper, 2);
    for (const m of stars) dot({ x: m.x, y: m.y }, C.yellow, 3.5);
    dot({ x: cx, y: cz }, C.vermilion, 4);
    // The rim of the print.
    mini.beginPath();
    mini.arc(MINI.size / 2, MINI.size / 2, MINI.size / 2 - 1, 0, Math.PI * 2);
    mini.lineWidth = 2;
    mini.strokeStyle = C.ink;
    mini.stroke();
  }
  // The map of the village (#139): the ground around the hero with north up, the faces of the
  // people, the stars, and the hero (src/world/minimap.js). A tap on a face or a star walks there.
  function openVillageMap() {
    const hp = hero().position;
    const hc = { x: hp.x / 2, y: hp.z / 2 };
    const R = VILLAGE.radius;
    const px = 3; // canvas pixels for each cell
    const cv = h('canvas', { class: 'village-map-canvas', width: 2 * R * px, height: 2 * R * px });
    const g = cv.getContext('2d');
    g.fillStyle = C.paperDeep;
    g.fillRect(0, 0, cv.width, cv.height);
    const x0 = Math.floor(hc.x) - R;
    const z0 = Math.floor(hc.y) - R;
    for (let z = z0; z < z0 + 2 * R; z++) {
      for (let x = x0; x < x0 + 2 * R; x++) {
        const type = tileMap.type(x, z);
        if (!type) continue;
        g.fillStyle = C[miniKind(type, tileMap.solidAt(x, z))] ?? C.paperDeep;
        g.fillRect((x - x0) * px, (z - z0) * px, px, px);
      }
    }
    const layer = h('div', { class: 'modal-layer' });
    const close = () => layer.remove();
    const pins = h('div', { class: 'village-map-pins' });
    const go = (fn) => () => {
      close();
      fn();
    };
    const center = { x: x0 + R, y: z0 + R };
    // The people out of their houses.
    const out = persons().filter((q) => !getEntity(state, q.entity)?.hidden);
    for (const it of villageMapItems(center, out, markers(), R)) {
      const at = { left: `${(it.u * 100).toFixed(2)}%`, top: `${(it.v * 100).toFixed(2)}%` };
      let el;
      if (it.kind === 'person') {
        const look = speakerLookOf(ctx, it.who);
        el = button(null, go(() => send({ type: 'tap', target: { person: it.id } })), { cls: 'village-map-face', aria: it.who });
        if (look) el.append(portraitCanvas(ctx, look, { framing: 'bust', size: 26 }));
      } else if (it.kind === 'sign') {
        // A side thing: its picture, no star (#207).
        el = button(null, go(() => {
          sayStar(it.mark);
          send({ type: 'tap', target: { person: it.mark.person } });
        }), { cls: 'village-map-face', aria: t(it.mark.key) });
        el.append(face());
        setFace(el, it.mark.face, it.mark.thing, 26);
      } else if (it.kind === 'star') {
        el = button(null, go(() => {
          sayStar(it.mark);
          send({ type: 'tap', target: { ground: { x: it.mark.x, y: it.mark.y, h: it.mark.h, thing: false, object: null, goal: true } } });
        }), { cls: it.edge ? 'village-map-star edge' : 'village-map-star', icon: 'ui/star', aria: t('ui.star') });
        // A star out of the map: on the edge, with an arrow to it (#142).
        if (it.edge) el.style.setProperty('--angle', `${it.angle}rad`);
      } else el = h('span', { class: 'village-map-hero' });
      Object.assign(el.style, at);
      pins.append(el);
    }
    layer.append(h('div', { class: 'panel village-map' }, [
      h('div', { class: 'panel-head' }, [h('h2', { text: t('ui.villageMap') }), button(null, close, { cls: 'icon-btn', icon: 'ui/close', aria: t('ui.close') })]),
      h('div', { class: 'village-map-box' }, [cv, pins]),
    ]));
    layer.addEventListener('click', (e) => { if (e.target === layer) close(); });
    ctx.ui.append(layer);
  }
  function drawMarks(dt) {
    if (starPulse && (starPulse.t -= dt) <= 0) starPulse = null;
    const hudRect = hud.getBoundingClientRect();
    const canvasRect = canvas.getBoundingClientRect();
    const inset = { top: Math.max(0, hudRect.bottom - canvasRect.top) + 8, right: 12, bottom: 12, left: 12 };
    const controls = controlsNow(canvasRect);
    // The arrows at the edge stay off the small map, the buttons, and the stick (#196).
    const smallMap = miniBox(canvasRect);
    const noArrow = smallMap ? [...controls, smallMap] : controls;
    const heroAt = heroBox();
    const screen = { x: 0, y: 0, w: size.width, h: size.height };
    let stars = 0;
    let signs = 0;
    let arrows = 0;
    const edges = [];
    const marks = []; // the boxes of the stars and the arrows: a bubble never covers them (#56)
    const bob = Math.sin(time * 4) * 4;
    // While the child works at a task, the faces of other people do not show on the screen (#76:
    // the faces lay on the heap of rods, and a tap on the heap walked the child away).
    if (performance.now() - taskHereAt > 300) {
      taskHereAt = performance.now();
      taskHereNow = session.taskHere();
    }
    // In a raid the hero stays at the wall (#86), so no star shows: each star leads away from it
    // (#99: "Đi tới chỗ ngôi sao." came, and the hero did not move).
    const raidNow = Boolean(getEntity(state, 'raid')?.raid && !getEntity(state, 'raid').raid.result);
    const onEdge = [];
    // A work that leads the child to its place (the clump of the staffs) keeps the star of that place.
    const lead = taskHereNow && session.workLead?.();
    const list = (busy && !marksLine && !facePulse) || raidNow ? [] : lead ? markers().filter((m) => m.work) : taskHereNow ? [] : markers();
    for (const m of list) {
      const p = view.project(m.x, m.h, m.y);
      const edge = edgeMarker(screen, p, inset);
      if (edge) {
        if (!m.side) onEdge.push({ m, edge });
        continue;
      }
      const el = m.side ? signAt(signs++) : starAt(stars++);
      el.mark = m;
      // Off the stick, the buttons, and the hero (#53).
      const at = placeStar(p, { controls, hero: heroAt, corner: smallMap });
      // The box of the star with its bob, so that a bubble does not jump from side to side.
      const box = starBox(at);
      marks.push({ ...box, y0: box.y0 - 4, y1: box.y1 + 4 });
      setFace(el, m.who ?? m.face ?? null, m.thing, m.side ? SIGN : 20);
      // The star of the next step of the story is bigger than the others (#62).
      el.classList.toggle('main', Boolean(m.main));
      el.style.transform = `translate(${at.x - STAR / 2}px, ${at.y - STAR + bob}px) scale(${pulseOf(m) * starSize(m)})`;
    }
    // At most three markers on the edge, the step of the story first (#139).
    for (const { m, edge } of edgeFew(onEdge, heroCell())) {
      // Targets in about the same direction: each has its own arrow with its face, side by side
      // along the edge (#72).
      const spot = spreadArrow(edge, edges, { left: inset.left, right: screen.w - inset.right, top: inset.top, bottom: screen.h - inset.bottom }, noArrow);
      edges.push(spot);
      const el = arrowAt(arrows++);
      el.mark = m;
      const pulse = Math.sin(time * 5) * 3;
      marks.push(arrowBox(spot));
      setFace(el, m.who, m.thing);
      el.classList.toggle('main', Boolean(m.main));
      el.style.transform = `translate(${spot.x}px, ${spot.y}px) rotate(${edge.angle}rad) translate(${-22 + pulse}px, 0) scale(${pulseOf(m) * starSize(m, true)})`;
      el.firstChild.style.transform = `rotate(${-edge.angle}rad)`;
    }
    for (let i = stars; i < starPool.length; i++) starPool[i].hidden = true;
    for (let i = signs; i < signPool.length; i++) signPool[i].hidden = true;
    // Whose each mat of the share is (#167: "mats with no owner"): the face of the owner under
    // each mat, off the sacks (#203), while the share goes on.
    let owners = 0;
    for (const e of state.entities) {
      const who = /^mat:share-(\w+)$/.exec(String(e.id))?.[1];
      if (!who || e.hidden) continue;
      const f = figures.placeOf(e.id);
      if (!f) continue;
      const corners = [[-1, -1], [-1, 1], [1, -1], [1, 1]].map(([i, j]) => view.project(f.x + i * MAT_HALF, f.y, f.z + j * MAT_HALF));
      const q = ownerSpot(corners, OWNER, heroAt);
      const el = ownerAt(owners++);
      setFace(el, who, null, OWNER);
      el.style.transform = `translate(${q.x - OWNER / 2}px, ${q.y - OWNER / 2}px)`;
    }
    for (let i = owners; i < ownerPool.length; i++) ownerPool[i].hidden = true;
    drawMini(busy ? [] : markers().filter((m) => !m.side));
    pumpPrints();
    // A small red pointer over each thing that a line of a talk names (#62): the glow alone does
    // not show on a thing in the water.
    let pointers = 0;
    // The red pointer also shows over a bright ghost (the chalk of the woodcutter, #80), over the
    // bodies of the hero and of Nghé, so that the child sees where a press puts the mark.
    const ghostPoint = brightGhost ? [{ spot: { x: brightGhost.x, y: brightGhost.y - 0.6, z: brightGhost.z } }] : [];
    for (const n of [...namePoints, ...ghostPoint]) {
      const f = n.id ? figures.placeOf(n.id) : null;
      const at = f ? { x: f.x, y: f.y + (f.height ?? 1) + 0.3, z: f.z } : n.spot ? { x: n.spot.x / 2, y: (n.spot.y ?? 0) / 2 + 1, z: n.spot.z / 2 } : null;
      if (!at) continue;
      const q = view.project(at.x, at.y, at.z);
      const el = pointerAt(pointers++);
      el.style.transform = `translate(${q.x}px, ${q.y - 16 + bob}px)`;
    }
    for (let i = pointers; i < pointerPool.length; i++) pointerPool[i].hidden = true;
    stepVoice();
    showLater();
    // The session knows the angle of the view on the screen (#75, #76: the hero stands at the work
    // on the side away from the camera).
    if (view.angle !== sentAngle) {
      sentAngle = view.angle;
      session.command({ type: 'view', az: view.angle });
    }
    const workAt = bubbles.length ? workMarks() : [];
    const raidKeep = bubbles.length ? raidBoxes() ?? matBoxes() : null; // the road of a raid (#194), or the mat of a work (#228)
    const corner = bubbles.length ? miniBox(canvasRect) : null;
    for (let i = bubbles.length - 1; i >= 0; i--) {
      const b = bubbles[i];
      // The age of a bubble is in seconds (#77: at 1/60 each frame, a phone that draws fewer frames
      // kept each bubble longer than its line).
      b.age += dt;
      const f = figures.placeOf(b.id);
      // A bubble stays at least as long as its line waits or is spoken (#60). A line of a puzzle goes
      // when the hero walks away from its person (#110: the bubble of the ferry stayed on top).
      const hw = hero().position;
      const left = f && String(b.line?.key ?? '').startsWith('puzzle.') && Math.hypot(f.x - hw.x / 2, f.z - hw.z / 2) > PUZZLE_AWAY;
      if (!f || left || (b.age > b.life && !voiceHolds(b))) {
        b.el.remove();
        bubbles.splice(i, 1);
        continue;
      }
      const q = view.project(f.x, f.y + f.height + 0.4, f.z);
      // The bubble stays on the screen, off the hero and the controls; a person off the screen
      // talks from the edge with a tail toward the person, for a short time (#53).
      const rise = Math.min(b.age, LINE_LIFE) * 10 + (b.icon ? 40 : 0);
      const foot = view.project(f.x, f.y, f.z);
      const named = (b.avoid ?? []).map(figureBox).filter(Boolean);
      const at = raidKeep ? placeClear({ x: q.x, y: q.y }, b.width, b.height, { screen: { w: size.width, h: size.height, top: inset.top, bottom: size.height }, hero: heroAt, controls, stars: marks, corner, keep: raidKeep, last: b.at ?? null })
        : placeBubble({ x: q.x, y: q.y - rise }, b.width, b.height, { screen: { w: size.width, h: size.height, top: inset.top, bottom: size.height }, hero: heroAt, controls, stars: marks, foot, work: named.length ? [...workAt, ...named] : workAt, corner });
      b.at = raidKeep ? at : null;
      if (at.away) b.life = Math.min(b.life, AWAY_LIFE);
      const side = !at.tail ? null : at.tail.x < at.x0 ? 'left' : at.tail.x > at.x1 ? 'right' : at.tail.y > at.y1 ? 'down' : 'up';
      if (b.side !== side) {
        if (b.side) b.el.classList.remove(`tail-${b.side}`);
        if (side) b.el.classList.add(`tail-${side}`);
        b.side = side;
      }
      b.el.style.transform = `translate(${at.x0}px, ${at.y0}px)`;
      b.el.style.opacity = String(Math.min(1, (b.life - b.age) * 2));
    }
    for (let i = arrows; i < arrowPool.length; i++) arrowPool[i].hidden = true;
    if (tapFx && tapFx.age < 0.6) {
      const p = view.project(tapFx.x, tapFx.h + 0.05, tapFx.y);
      ring.hidden = false;
      const k = 0.6 + tapFx.age * 1.2;
      ring.style.transform = `translate(${p.x}px, ${p.y}px) scale(${k}, ${k * 0.5})`;
      ring.style.opacity = String(1 - tapFx.age / 0.6);
    } else {
      ring.hidden = true;
    }
    const s = stick.show && !busy ? (stick.active ? stick : { ...stickHome(), kx: 0, ky: 0 }) : null;
    stickEl.hidden = !s;
    if (s) {
      stickEl.classList.toggle('on', stick.active);
      stickEl.style.transform = `translate(${s.x - STICK_R}px, ${s.y - STICK_R}px)`;
      stickEl.firstChild.style.transform = `translate(${s.kx}px, ${s.ky}px)`;
    }
  }

  // The mat of a work that the child sits at (#228): its middle, and the points that nothing may cover (its things and the
  // bodies around it); or null. Blocks.
  function matSeen() {
    const mat = session.matView();
    if (!mat) return null;
    const mid = mat.reduce((a, p) => ({ x: a.x + p.x / 2 / mat.length, z: a.z + p.z / 2 / mat.length }), { x: 0, z: 0 });
    const points = mat.map(wu);
    for (const e of matThings()) {
      const p = figures.placeOf(e.id);
      if (!p) continue;
      const high = e.sits || e.visits || !e.look?.startsWith('tet:') ? [0.4, 1.4, 2.2] : [0.2];
      for (const h of high) points.push({ x: p.x, y: p.y + h, z: p.z });
    }
    return { mid, points };
  }
  const matThings = () => state.entities.filter((e) => e.position && !e.hidden && (e.id === 'hero' || e.sits || session.matHas(e.id)));
  // The boxes of the mat that no bubble covers (#228): the persons, and the things of the work. The steam is no thing of
  // the work (#225: with each puff over the pot, the bubble had no place, and it jumped over the bar at the top).
  function matBoxes() {
    if (!session.matView()) return null;
    return matThings().filter((e) => !e.look?.startsWith('tet:hoi:')).map((e) => (session.matHas(e.id) && !e.sits ? thingBox(e) : figureBox(e.id))).filter(Boolean);
  }
  function thingBox(e) {
    const size = e.id.endsWith(':mat') ? null : extentOf(e.look);
    if (!size) return null;
    const p = { x: e.position.x / 2, y: e.position.y / 2, z: e.position.z / 2 };
    const at = [-1, 1].flatMap((x) => [-1, 1].flatMap((z) => [0, heightOf(e.look) / 2].map((y) => view.project(p.x + (x * size[0]) / 2, p.y + y, p.z + (z * size[1]) / 2))));
    return { x0: Math.min(...at.map((q) => q.x)), x1: Math.max(...at.map((q) => q.x)), y0: Math.min(...at.map((q) => q.y)), y1: Math.max(...at.map((q) => q.y)) };
  }

  // The boxes on the screen of the work of each open task near the hero (#64): the things of the
  // task (a bed, a heap, the stem), its places (a mat, the basket), and the things of a puzzle. A
  // bubble never covers them.
  const WORK_MARK_NEAR = 40; // half blocks from the hero
  // The box of a figure on the screen, from its feet to over its head.
  function figureBox(id) {
    const g = figures.placeOf(id);
    if (!g) return null;
    const top = view.project(g.x, g.y + (g.height ?? 1) + 0.3, g.z);
    const foot = view.project(g.x, g.y, g.z);
    const half = Math.max(16, Math.abs(foot.y - top.y) * 0.35);
    return { x0: top.x - half, x1: top.x + half, y0: top.y, y1: foot.y };
  }
  // The boxes of a raid that no bubble covers (#194): the road from the wall to behind the last post,
  // the posts, and the enemies; null with no raid.
  const ROAD_PART = 2; // half blocks: the length of one box of the road
  function raidBoxes() {
    const raid = getEntity(state, 'raid')?.raid;
    if (!raid?.wall || !raid.dir) return null;
    const out = [];
    const far = Math.max(...raid.posts.map((q) => q.d)) + 3;
    for (let d = 0; d < far; d += ROAD_PART) {
      const pts = [];
      for (const a of [d, d + ROAD_PART]) for (const s of [-2.5, 2.5]) {
        const x = (raid.wall.x + raid.dir.x * a - raid.dir.z * s) / 2;
        const z = (raid.wall.z + raid.dir.z * a + raid.dir.x * s) / 2;
        pts.push(view.project(x, groundY(x, z), z));
      }
      out.push({ x0: Math.min(...pts.map((p) => p.x)), x1: Math.max(...pts.map((p) => p.x)), y0: Math.min(...pts.map((p) => p.y)), y1: Math.max(...pts.map((p) => p.y)) });
    }
    for (const e of state.entities) {
      if (!e.position || e.hidden || !/^(post:\d|raider:)/.test(e.id)) continue;
      const b = figureBox(e.id);
      const lo = view.project(e.position.x / 2, e.position.y / 2, e.position.z / 2);
      const hi = view.project(e.position.x / 2, e.position.y / 2 + (e.id.startsWith('post') ? 2 : 3.4), e.position.z / 2);
      out.push({ x0: Math.min(b?.x0 ?? Infinity, hi.x - 12), x1: Math.max(b?.x1 ?? -Infinity, hi.x + 12), y0: Math.min(b?.y0 ?? Infinity, hi.y) - 14, y1: lo.y + 4 });
    }
    return out;
  }
  function workMarks() {
    const hp = getEntity(state, 'hero')?.position;
    if (!hp) return [];
    const open = (task) => {
      const z = task && getEntity(state, `zone:${task}`);
      return Boolean(task) && !z?.zone?.done;
    };
    const groups = new Map();
    const grow = (key, x, y, z, up) => {
      const lo = view.project(x / 2, y / 2, z / 2);
      const hi = view.project(x / 2, (y + up) / 2, z / 2);
      const b = groups.get(key) ?? { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity };
      b.x0 = Math.min(b.x0, lo.x, hi.x);
      b.x1 = Math.max(b.x1, lo.x, hi.x);
      b.y0 = Math.min(b.y0, lo.y, hi.y);
      b.y1 = Math.max(b.y1, lo.y, hi.y);
      groups.set(key, b);
    };
    for (const e of state.entities) {
      if (!e.position || e.hidden) continue;
      if (Math.hypot(e.position.x - hp.x, e.position.z - hp.z) > WORK_MARK_NEAR) continue;
      const p = e.position;
      if (e.zone?.rect && e.zone.rule !== 'trial' && open(e.zone.task)) {
        const r = e.zone.rect;
        const y = e.zone.y ?? p.y;
        for (const [x, z] of [[r.x0, r.z0], [r.x1, r.z0], [r.x0, r.z1], [r.x1, r.z1]]) grow(e.id, x, y, z, 1);
      } else if (e.item && !e.item.held && open(e.item.task)) {
        // A long thing (the stem of the woodcutter) lies along +x from its place.
        const len = e.item.fixed ? e.item.size ?? 0 : 0;
        const key = e.item.zone ? `zone:${e.item.zone}` : e.id;
        grow(key, p.x - 0.6, p.y, p.z - 0.6, 1.6);
        grow(key, p.x + len + 0.6, p.y, p.z + 0.6, 1.6);
      } else if (String(e.item?.kind).startsWith('pz') && !e.item.inHands) {
        // The things of a puzzle (#104: the line of the traveler covered the chicken and the rice).
        grow(e.id, p.x - 0.6, p.y, p.z - 0.6, 1.6);
        grow(e.id, p.x + 0.6, p.y, p.z + 0.6, 1.6);
      } else if (e.id === 'basket:healer' && open('trial-healer')) {
        grow(e.id, p.x, p.y, p.z, 3.4);
        grow(e.id, p.x + 5.6, p.y, p.z + 1.8, 3.4);
      } else if (/^(post:\d|raider:)/.test(e.id)) {
        // In a raid, the posts and the enemies with their dots (#141: "the words bubble covers a
        // post"): a line stands above the road, never over them.
        grow(e.id, p.x - 0.8, p.y, p.z - 0.8, 5);
        grow(e.id, p.x + 0.8, p.y, p.z + 0.8, 5);
      }
    }
    return [...groups.values()].map((b) => ({ x0: b.x0 - 4, y0: b.y0 - 4, x1: b.x1 + 4, y1: b.y1 + 4 }));
  }

  // The pools of light at dusk and at night on the screen (#65): one for each open task near the
  // hero (src/world/light.js), and a small one at the hero. { x, y, r (pixels), clear (how much of
  // the wash goes), flat (the part of the radius with no fall-off) }.
  function workPools() {
    if ((state.sky?.night ?? 0) < 0.01) return [];
    const hp = getEntity(state, 'hero')?.position;
    const out = [];
    for (const p of taskPools(state.entities, hp)) {
      const c = view.project(p.x / 2, p.y / 2 + 0.5, p.z / 2);
      const ex = view.project((p.x + p.r) / 2, p.y / 2 + 0.5, p.z / 2);
      const ez = view.project(p.x / 2, p.y / 2 + 0.5, (p.z + p.r) / 2);
      const r = Math.max(Math.hypot(ex.x - c.x, ex.y - c.y), Math.hypot(ez.x - c.x, ez.y - c.y));
      if (Number.isFinite(c.x) && Number.isFinite(c.y) && r > 1) out.push({ x: c.x, y: c.y, r, clear: 1, flat: 0.7 });
    }
    // The mat of a work (src/works) says its light itself: [{ x, y, z, r (half blocks), clear, flat }].
    for (const l of session.workLights()) {
      const c = view.project(l.x / 2, l.y / 2 + 0.5, l.z / 2);
      const e = view.project(l.x / 2, l.y / 2 + 0.5 + l.r / 2, l.z / 2);
      if (Number.isFinite(c.x) && Number.isFinite(c.y)) out.push({ x: c.x, y: c.y, r: Math.max(30, Math.hypot(e.x - c.x, e.y - c.y)), clear: l.clear ?? 1, flat: l.flat ?? 0.7 });
    }
    // In a scene of the legend, Gióng is in the light (#195: at night the child saw only a dark shape
    // go up).
    const scene = session.legend();
    if (scene?.light) {
      // The lamp on the mat of bà (#213): the two faces and the food are in warm light.
      const { x, y, z, r } = scene.light;
      const c = view.project(x / 2, y / 2 + 1, z / 2);
      const e = view.project(x / 2, y / 2 + 1 + r / 2, z / 2);
      if (Number.isFinite(c.x) && Number.isFinite(c.y)) out.push({ x: c.x, y: c.y, r: Math.max(60, Math.hypot(e.x - c.x, e.y - c.y)), clear: scene.light.dim ? 0.4 : 0.85, flat: scene.light.dim ? 0.2 : 0.55 });
      return out;
    }
    if (scene) {
      const g = figures.placeOf(['farewell:giong', 'companion:raid', 'hero'].find((id) => getEntity(state, id)) ?? '');
      const c = g && view.project(g.x, g.y + 1, g.z);
      const e = g && view.project(g.x, g.y + 4.5, g.z);
      if (g && Number.isFinite(c.x) && Number.isFinite(c.y)) out.push({ x: c.x, y: c.y, r: Math.max(40, Math.hypot(e.x - c.x, e.y - c.y)), clear: 0.9, flat: 0.5 });
    }
    const f = figures.placeOf('hero');
    if (f) {
      const q = view.project(f.x, f.y + 1, f.z);
      if (Number.isFinite(q.x) && Number.isFinite(q.y)) out.push({ x: q.x, y: q.y, r: view.state.level ? 34 : 48, clear: 0.6, flat: 0.3 });
    }
    return out;
  }

  // The stars of the night at the mat of bà (#213): they turn slowly around a point over the picture, so that the
  // child sees the night go by.
  const NIGHT_STAR_COUNT = 520;
  const NIGHT_STARS = Array.from({ length: NIGHT_STAR_COUNT }, (_, i) => ({ a: i * 2.399963, r: 0.16 + 1.05 * Math.sqrt((i + 0.5) / NIGHT_STAR_COUNT), size: 0.8 + ((i * 7) % 5) * 0.5 }));
  // The sky over the pot (#220, #228): the last night of the moon year has no moon, so there are many stars, and one of
  // them falls through the middle of the picture.
  function drawNightSky(sky, w, hh) {
    drawStars({ on: sky.on * 0.9, turn: sky.turn }, w, hh);
    if (sky.fall === null) return;
    const [fx, fy] = [w * (0.9 - 0.72 * sky.fall), hh * (0.17 + 0.2 * sky.fall)];
    const [tx, ty] = [w * 0.3, -hh * 0.083];
    const on = Math.min(1, (1 - sky.fall) * 3);
    const tail = glow.createLinearGradient(fx, fy, fx + tx, fy + ty);
    tail.addColorStop(0, `rgba(255, 250, 230, ${on})`);
    tail.addColorStop(1, 'rgba(255, 250, 230, 0)');
    glow.strokeStyle = tail;
    glow.lineWidth = 4;
    glow.lineCap = 'round';
    glow.beginPath();
    glow.moveTo(fx, fy);
    glow.lineTo(fx + tx, fy + ty);
    glow.stroke();
    glow.fillStyle = `rgba(255, 252, 236, ${on})`;
    glow.beginPath();
    glow.arc(fx, fy, 5, 0, Math.PI * 2);
    glow.fill();
  }
  function drawStars({ on, turn }, w, hh) {
    const top = { x: w * 0.5, y: -hh * 0.06 };
    const low = hh * 0.42; // the stars go pale toward the house and the people
    for (const s of NIGHT_STARS) {
      const x = top.x + Math.cos(s.a + turn) * s.r * hh * 0.5;
      const y = top.y + Math.sin(s.a + turn) * s.r * hh * 0.5;
      if (y < 0 || y > low || x < 0 || x > w) continue;
      glow.fillStyle = `rgba(250, 240, 210, ${on * (1 - (y / low) ** 2)})`;
      glow.beginPath();
      glow.arc(x, y, s.size, 0, Math.PI * 2);
      glow.fill();
    }
  }

  // The wash of the dusk (multiply), holes of warm light at the lanterns, and the lines of the rain.
  function drawSky() {
    const night = state.sky?.night ?? 0;
    const sky = session.workSky();
    const rain = Math.max(state.sky?.rain ?? 0, sky?.drops ?? 0);
    const w = size.width;
    const hh = size.height;
    const cover = veil(session.workDream()?.k ?? 0).paper;
    veilLayer.hidden = cover <= 0;
    if (cover > 0) veilLayer.style.opacity = String(Math.round(cover * 50) / 50);
    // The dream has its own light: no dusk, and no lamp.
    const dream = Boolean(dreamNow());
    for (const c of [duskLayer, glowLayer]) {
      if (c.width !== w || c.height !== hh) {
        c.width = w;
        c.height = hh;
      }
    }
    dusk.clearRect(0, 0, w, hh);
    glow.clearRect(0, 0, w, hh);
    const sun = session.sunset();
    duskLayer.hidden = dream || (night < 0.01 && rain < 0.01 && sun < 0.01);
    glowLayer.hidden = dream || (night < 0.05 && sun < 0.01);
    paper.classList.toggle('light', dream); // the dream has light paper to its edges
    duskTint.style.opacity = dream ? '0' : String(Math.min(0.5, Math.sqrt(night) * 0.5 + rain * 0.15) * (1 - sun));
    if (duskLayer.hidden) return;
    // The multiply layer in the indigo of the palette makes the frame darker as the light goes.
    const k = Math.min(1, night * 0.9 + rain * 0.25);
    dusk.globalCompositeOperation = 'source-over';
    dusk.fillStyle = `hsl(${DUSK.hue}, ${DUSK.saturation}%, ${100 - (100 - DUSK.lightness) * k}%)`;
    dusk.fillRect(0, 0, w, hh);
    if (sun > 0) {
      const wash = dusk.createLinearGradient(0, 0, 0, hh);
      for (const [at, color] of eveningWash(duskRgb(DUSK, k), sun)) wash.addColorStop(at, color);
      dusk.fillStyle = wash;
      dusk.fillRect(0, 0, w, hh);
    }
    // The work of each open task is in the light (#65): its pool clears the wash and the blue tint,
    // so that the things of the task, its person, and the hero show in their day colors. The hero
    // has a small soft light of its own, so that the child finds the hero in the dark.
    const pools = workPools();
    dusk.globalCompositeOperation = 'destination-out';
    for (const p of pools) {
      const g = dusk.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r);
      g.addColorStop(0, `rgba(0, 0, 0, ${p.clear})`);
      g.addColorStop(p.flat, `rgba(0, 0, 0, ${p.clear})`);
      g.addColorStop(1, 'rgba(0, 0, 0, 0)');
      dusk.fillStyle = g;
      dusk.fillRect(p.x - p.r, p.y - p.r, p.r * 2, p.r * 2);
    }
    const mask = pools.map((p) => `radial-gradient(circle at ${Math.round(p.x)}px ${Math.round(p.y)}px, rgba(0, 0, 0, ${1 - p.clear}) ${Math.round(p.r * p.flat)}px, #000 ${Math.round(p.r)}px)`).join(', ');
    if (duskTint.dataset.mask !== mask) {
      duskTint.dataset.mask = mask;
      duskTint.style.maskImage = mask || 'none';
      duskTint.style.webkitMaskImage = mask || 'none';
      duskTint.style.maskComposite = pools.length > 1 ? 'intersect' : '';
      duskTint.style.webkitMaskComposite = pools.length > 1 ? 'source-in' : '';
    }
    if (sun > 0) {
      // The gold of the low sun comes from the top of the picture.
      const gold = glow.createRadialGradient(w * 0.3, -hh * 0.1, 0, w * 0.3, -hh * 0.1, hh * 0.85);
      gold.addColorStop(0, `rgba(255, 178, 72, ${0.62 * sun})`);
      gold.addColorStop(0.5, `rgba(240, 120, 70, ${0.24 * sun})`);
      gold.addColorStop(1, 'rgba(0, 0, 0, 0)');
      glow.fillStyle = gold;
      glow.fillRect(0, 0, w, hh);
    }
    if (night > 0.05) {
      // Each lit lantern: a light place in the wash, and a warm pool on the glow layer. Only where the wash is: in the clear
      // pool of a work, a lamp was a dark disk (#234).
      dusk.globalCompositeOperation = 'source-atop';
      // The lit posts and the ring of the pull of the slingshot are lights too (#55).
      // The lamp of the basket of the healer too (#64: a child finds the basket also at night).
      const lights = state.entities.filter((e) => e.look === 'lantern-lit' || e.carry === 'lantern' || e.look === 'pull-ring' || /^post-\d-on$/.test(e.look ?? '') || e.id === 'basket:healer' || e.look === 'song' || WORK_LAMPS.has(e.look) || (e.lamp && !e.hidden));
      // Sóng too: a dark body in the dark water (#202).
      // The bursts of a success are lights too, for a moment (#62).
      const nowMs = performance.now();
      cheerLights = cheerLights.filter((c) => nowMs - c.t < CHEER_LIGHT * 1000);
      // A thing of a work in its own folder says its light itself: lamp: { y (half blocks), size (of a lantern) } (#218).
      for (const c of cheerLights) lights.push({ id: null, cheer: c, look: 'cheer' });
      for (const e of lights) {
        const f = e.cheer ?? figures.placeOf(e.id);
        if (!f) continue;
        const lampAt = e.id === 'basket:healer' ? BASKET_LAMP : e.lamp ? { x: 0, y: e.lamp.y ?? 1 } : LAMP_AT[e.look];
        const q = lampAt ? view.project(f.x + lampAt.x / 2, f.y + lampAt.y / 2, f.z) : view.project(f.x + (e.lantern ? 0.8 : 0), f.y + (e.lantern ? 1 : 0.6), f.z);
        // A light with no full point on the screen is not drawn (#65: createRadialGradient threw).
        if (!Number.isFinite(q.x) || !Number.isFinite(q.y)) continue;
        const flicker = e.lantern?.flicker ? 0.7 + Math.abs(Math.sin(time * 40)) * 0.5 : 1;
        // A post or the ring of the pull: a small light.
        const size = e.lamp ? e.lamp.size ?? 1 : e.look === 'lantern-lit' || e.carry === 'lantern' || e.id === 'basket:healer' ? 1 : e.look === 'song' ? 0.9 : e.cheer ? 0.8 * (1 - (nowMs - e.cheer.t) / (CHEER_LIGHT * 1000)) : 0.45;
        const r = (view.state.level ? 70 : 100) * size * (0.95 + Math.sin(time * 6 + q.x) * 0.05) * flicker;
        const hole = dusk.createRadialGradient(q.x, q.y, 0, q.x, q.y, r);
        hole.addColorStop(0, `rgba(222, 228, 240, ${0.85 * night})`);
        hole.addColorStop(1, 'rgba(222, 228, 240, 0)');
        dusk.fillStyle = hole;
        dusk.fillRect(q.x - r, q.y - r, r * 2, r * 2);
        const warm = glow.createRadialGradient(q.x, q.y, 0, q.x, q.y, r * 0.8);
        warm.addColorStop(0, `rgba(222, 150, 60, ${0.55 * night * flicker})`);
        warm.addColorStop(0.6, `rgba(170, 100, 40, ${0.25 * night})`);
        warm.addColorStop(1, 'rgba(0, 0, 0, 0)');
        glow.fillStyle = warm;
        glow.fillRect(q.x - r, q.y - r, r * 2, r * 2);
      }
    }
    // The lamp of the dinner: a warm glow over the mat.
    const legendNow = session.legend();
    if (legendNow?.light && !legendNow.light.dim && night > 0.05) {
      const q = view.project(legendNow.light.x / 2, legendNow.light.y / 2 + 0.6, legendNow.light.z / 2);
      const r = Math.min(w, hh) * 0.45 * (0.97 + Math.sin(time * 7) * 0.03);
      if (Number.isFinite(q.x) && Number.isFinite(q.y)) {
        const warm = glow.createRadialGradient(q.x, q.y, 0, q.x, q.y, r);
        warm.addColorStop(0, `rgba(236, 160, 70, ${0.2 * night})`);
        warm.addColorStop(1, 'rgba(0, 0, 0, 0)');
        glow.fillStyle = warm;
        glow.fillRect(q.x - r, q.y - r, r * 2, r * 2);
      }
    }
    if (legendNow?.stars?.on > 0) drawStars(legendNow.stars, w, hh);
    if (sky?.on > 0) drawNightSky(sky, w, hh);
    // A shooting star on one night in five: a streak over the top of the frame, in steps.
    const starHour = night > 0.6 ? starOn(state.seed, dayIndex(state.clock.minutes - (state.clock.minutes % 1440 < 360 ? 1440 : 0)), data.day?.ambient) : null;
    if (starHour !== null) {
      const hour = (state.clock.minutes % 1440) / 60;
      const k = (((hour - starHour + 24) % 24) * 60) / STAR_MINUTES;
      if (k >= 0 && k < 1) {
        const s = Math.floor(k * 8) / 8;
        const x0 = w * 0.15;
        const y0 = hh * 0.12;
        const x = x0 + s * w * 0.5;
        const y = y0 + s * hh * 0.12;
        glow.strokeStyle = 'rgba(247, 240, 223, 0.95)';
        glow.lineWidth = 3;
        glow.beginPath();
        glow.moveTo(Math.max(x0, x - w * 0.12), Math.max(y0, y - hh * 0.03));
        glow.lineTo(x, y);
        glow.stroke();
      }
    }
    // The lightning of a story: a slow light over the picture, in and out, and no flash.
    if (sky?.flash > 0) {
      glow.globalCompositeOperation = 'source-over';
      glow.fillStyle = `rgba(247, 240, 223, ${0.3 * Math.sin(Math.PI * sky.flash)})`;
      glow.fillRect(0, 0, w, hh);
    }
    if (rain > 0.01) {
      // Rain: short slanted lines, in the ink of the print.
      dusk.globalCompositeOperation = 'source-over';
      dusk.strokeStyle = `rgba(47, 70, 104, ${0.75 * rain})`;
      dusk.lineWidth = 2;
      dusk.beginPath();
      for (const d of drops) {
        const x = ((d.x * w + time * 60 * d.s) % (w + 40)) - 20;
        const y = ((d.y * hh + time * 520 * d.s) % (hh + 40)) - 20;
        dusk.moveTo(x, y);
        dusk.lineTo(x - 5, y + 16);
      }
      dusk.stroke();
    }
  }

  function draw(dt, between) {
    if (tapFx) tapFx.age += dt;
    const w = canvas.clientWidth || window.innerWidth;
    const hh = canvas.clientHeight || window.innerHeight;
    if (w !== size.width || hh !== size.height) {
      size = { width: w, height: hh };
      view.resize(w, hh);
    }
    figures.draw(between, dt);
    // The light of the hour: the world dims to a cool dusk (softer at 0.8 so that the night stays readable).
    D.night.value = (state.sky?.night ?? 0) * 0.8;
    // The world at rest: the gusts and the wind for the sway of the leaves (src/core/world/ambient.js).
    const seconds = state.tick * STEP;
    const amb = data.day?.ambient;
    const ambient = { gusts: gustsAt(state.seed, seconds, amb), wind: state.wind, windy: windyOn(state.seed, dayIndex(state.clock.minutes), amb) };
    const hour = (state.clock.minutes % 1440) / 60;
    // The small joys of the view (src/render/ambient3d.js): Tết, and the firefly on the horn of Nghé
    // on its rare night.
    const today = dayIndex(state.clock.minutes);
    const nghe = state.entities.find((e) => e.follow);
    const ngheAt = nghe && rareOn(state.seed, today, amb).includes('firefly-horn') ? figures.placeOf(nghe.id) : null;
    motes.draw({
      t: time,
      night: state.sky?.night ?? 0,
      wind: state.wind,
      meal: mealAt(hour, amb),
      tet: session.festive() || isTet(today, amb),
      fadeOf: view.fadeOf,
      horn: ngheAt ? { x: ngheAt.x, y: ngheAt.y + ngheAt.height, z: ngheAt.z } : null,
    });
    const rope = getEntity(state, 'folk:rope');
    folkLayer.draw({ court: getEntity(state, 'folk:court')?.folkCourt ?? null, rope: rope?.folkRope ?? null, ropeY: rope?.position.y ?? 0, az: view.angle, numbers: session.matNumbers() });
    const hp = hero().position;
    const hm = hero().motion;
    const speed = Math.hypot(hm?.vx ?? 0, hm?.vz ?? 0) || 1;
    stream.update(hp.x / 2, hp.z / 2, { x: (hm?.vx ?? 0) / speed, y: (hm?.vz ?? 0) / speed });
    // The puddles on the earth roads after a rain (drawn by the ground of the view).
    const puddles = !state.dry && puddlesAt((d) => rainOf(state.seed, d, data.day ?? undefined), state.clock.minutes);
    const heroAt = figures.placeOf('hero');
    if (!heroAt) return;
    // In a raid the frame shows the posts, the enemies, and the sources (#83); else the focus of
    // the raid view (the first trap) when the frame did not apply.
    watchStill(dt, heroAt);
    const lead = workFrame(heroAt, dt);
    if (!lead) view.setScale(1);
    stepHeroWindow(heroAt, dt);
    const seen = [seenPoints(heroAt)].flat();
    seen.mat = matSeen();
    const dream = dreamNow();
    view.stage(dream ? { sun: blocks(dream.sun), feet: blocks(dream.feet) } : null);
    view.render(dt, lead ?? raidView.focus(heroAt), time, { ...state.sky, puddles }, ambient, seen, !lead);
    drawSky();
    raidView.draw(dt, w, hh);
    drawMarks(dt);
  }

  const api = {
    refresh: () => send({ type: 'refresh' }),
    // The cards of new prints that wait, for the plays on a phone (#8).
    prints: () => ({ waiting: printQueue.length, shown: Boolean(printCard), box: Boolean(box), busy }),
    talk: (id) => send({ type: 'talk', dialogue: id }),
    heroTile: () => {
      const c = heroCell();
      return { x: Math.floor(c.x), y: Math.floor(c.y) };
    },
    mapId: () => mapData.id,
    // Where the child is, for the play diary (#204): the goal, the place, the work and its numbers.
    now() {
      const p = hero().position;
      const work = session.taskHere();
      const zone = work ? getEntity(state, `zone:${work}`)?.zone : null;
      const near = persons().map((q) => ({ ref: q.ref, d: Math.hypot(q.x * 2 - p.x, q.y * 2 - p.z) })).filter((q) => q.d <= 16).sort((a, b) => a.d - b.d)[0];
      return { goal: goalKey, part: Boolean(session.workGoal()), map: mapData.id, x: p.x / 2, y: p.z / 2, near: near?.ref ?? null, task: work ?? null, plan: zone?.plan ?? null, scene: Boolean(session.legend()), screen: session.screen };
    },
    // The session of the village, for the storybook and for automatic tests of the whole game.
    session,
    // The lines that the voice said from the bubbles (#60), for automatic tests of the whole game.
    heard: () => heard.slice(),
    // Send a command to the session and show its events (the storybook).
    send,
    // The screen point of a map point on the ground (the finger of the storybook).
    pointOf: (x, y, h = null) => view.project(x, h ?? groundY(x, y) + 0.2, y),
    // The debug panel (with ?debug=1), where the storybook shows the step of a story.
    debugPanel,
    sightState,
    // The motes of the world at rest that the last frame drew (for the tests on a device).
    motes: () => motes.count,
    // Open another map, for automatic tests of the whole game.
    goMap: (id, x, y) => ctx.go('village', { map: id, at: { x, y } }),
    // The screen point of the middle of a cell, for automatic tests of the whole game.
    screenOf: (x, y) => view.project(x + 0.5, groundY(x + 0.5, y + 0.5), y + 0.5),
    // The screen point of a person or an enemy, for automatic tests of the whole game.
    screenOfPerson: (id) => {
      const q = persons().find((x) => x.ref === id);
      const f = q ? figures.placeOf(q.entity) : null;
      return f ? view.project(f.x, f.y + f.height * 0.5, f.z) : null;
    },
    // The screen point of the middle of an entity (a plank), for automatic tests.
    screenOfThing: (id) => {
      const e = getEntity(state, id);
      if (!e?.position) return null;
      const m = e.item ? middleOf(e) : e.position;
      return view.project(m.x / 2, e.position.y / 2 + 0.3, m.z / 2);
    },
    // The screen point of the n-th plank outline of the prediction, for automatic tests.
    screenOfGuess: (n) => {
      const g = query(state, 'guess').find((x) => x.guess.n === n);
      return g ? view.project(g.position.x / 2, g.position.y / 2 + 0.1, g.position.z / 2 + 1) : null;
    },
    // The screen points of the things of the open work at a mat (#219): [{ id, x, y }], for automatic tests.
    screenOfWork: () => session.workTargets().map(({ id, at }) => ({ id, ...view.project(at.x / 2, at.y / 2, at.z / 2) })),
    // The plank under a screen point, for automatic tests.
    thingAt: (x, y) => thingUnder({ x, y }, view, query(state, 'item', 'position'))?.e.id ?? null,
    // The target of a tap at a screen point (src/world/hit.js), for automatic tests.
    targetUnder: (x, y) => targetUnder({ x, y }),
    turn: (n) => view.turn(n),
    hushVoice,
    stats: (opts) => view.stats(opts),
    // The world state, for automatic tests (read only).
    state: () => state,
    // A task, a raid, or a talk goes on: the near view does not change now (#84).
    working,
    // The height of the hero on the screen (points), for the plays on a phone (#83, #84).
    heroPoints: () => {
      const p = hero().position;
      const a = view.project(p.x / 2, p.y / 2, p.z / 2);
      const b = view.project(p.x / 2, p.y / 2 + 1.5, p.z / 2);
      return Math.round(Math.hypot(a.x - b.x, a.y - b.y));
    },
    // The sounds of the world that played: { name, t (seconds), id }, for automatic tests.
    sounds: () => soundsHeard.slice(),
    // The count of the pull of the slingshot now (0 with no pull), for automatic tests.
    pull: () => session.raidPull?.() ?? 0,
  };
  ctx.activeVillage = api;

  updateHud();
  figures.sync(state);
  size = { width: canvas.clientWidth || window.innerWidth, height: canvas.clientHeight || window.innerHeight };
  view.resize(size.width, size.height);
  figures.draw(1, 0);
  const h0 = hero().position;
  // With the loading screen, the near chunks are built in the next frames (warmUp), so that the
  // screen can draw the progress; with no loading screen, they are built now.
  view.jump(h0.x / 2, h0.y / 2 + 1.5, h0.z / 2, { build: !loading });
  requestAnimationFrame(frame);
  // A new near view after the parent area (#84): the camera takes it now, out of play.
  const offView = ctx.bus.on('view', () => view.resize(size.width, size.height));
  // Show the new language in the top bar after a change in the parent area.
  const offLang = ctx.bus.on('lang', () => {
    // The open line of a talk shows (and is said) in the new language (#82).
    if (box && boxLine) box.show(boxLine);
    heroFace.setAttribute('aria-label', t('ui.notebook'));
    menuBtn.setAttribute('aria-label', t('ui.menu'));
    jumpBtn.setAttribute('aria-label', t('ui.jump'));
    jumpBtn.title = t('ui.jump');
    mapBtn.setAttribute('aria-label', t('ui.worldmap'));
    turnLeft.setAttribute('aria-label', t('ui.turn.left'));
    turnRight.setAttribute('aria-label', t('ui.turn.right'));
    updateHud();
  });
  // The events of the start (the intro, the talks after a map change).
  queueMicrotask(() => {
    if (alive && !warming) flush();
  });

  return {
    unmount() {
      alive = false;
      setSpeech(null);
      if (warming) ctx.endLoading();
      if (ctx.activeVillage === api) ctx.activeVillage = null;
      box?.close();
      session.leave();
      if (ctx.syncWorld === session.syncSave) ctx.syncWorld = null;
      canvas.removeEventListener('pointerdown', onDown);
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerup', onUp);
      canvas.removeEventListener('pointercancel', onUp);
      canvas.removeEventListener('wheel', onWheel);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('keyup', onKey);
      offLang();
      offView();
      logTaps();
      figures.dispose();
      motes.dispose();
      for (const el of [duskTint, duskLayer, glowLayer, veilLayer, paper, raidLayer, marks, hud, turns, fade, banner, meter, debugPanel, bookScreen]) el?.remove();
    },
    api,
  };
}
