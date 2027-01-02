// The third story: Mai An Tiêm and the red fruit (issues 243 to 249; docs/MAIANTIEM.md). The interface is in
// src/stories/index.js. The save keeps each step, so that a child can stop after each one, and the boat takes the child home
// at each time.
import { isPresent } from '../../core/game.js';
import { addEntity, getEntity, removeEntity } from '../../core/world/state.js';
import { STEP } from '../../core/world/step.js';
import { PEOPLE, PLACES, THINGS, QUESTS, DIALOGUES, WAY, LANDING, OPEN, WAIT_DAYS, TUBE_HOURS, FIRE_ID, SHELL_ID, FIELD_ID } from './data.js';
import { ISLAND, FIRE, RICE_AT, STREAM_AT, SHELL_AT, BIRDS_AT, GARDEN_AT, BEACH_AT, CAVE_AT, SEED_BED } from './places.js';
import { createTube, TUBE_WORK, SAND } from './tube.js';
import { createSea } from './sea.js';
import { createMeal, MEAL } from './meal.js';
import { createRice, RICE } from './rice.js';
import { createStream, createShell, STREAM, SHELL } from './water.js';
import { createBirds, BIRDS } from './birds.js';
import { createSeeds, SEEDS } from './seeds.js';
import { createField, FIELD_WORK } from './field.js';
import { createVine, VINE } from './vine.js';
import { createBees, BEES } from './bees.js';
import { createKnock, KNOCK } from './knock.js';
import { createSign, SIGN_WORK } from './sign.js';
import { createStorm, STORM } from './storm.js';
import { createMorning, MORNING } from './after.js';
import { createSail, SAIL } from './sail.js';
import { createTrade, TRADE } from './trade.js';
import { createKing, KINGS } from './king.js';
import { createHome, SEEDS_BA, BA_BED, RIPE, bedLook } from './home.js';
import { CO, SO } from './people.js';
import { tetKey } from '../../world/tetthings.js';
import { dateOf, seasonOf } from '../../core/tet.js';

// What the works of the island ask of a child, for the page of the parents.
const SKILLS = Object.freeze(['math.count.120', 'math.share.equal', 'math.div.10', 'math.rows.columns', 'math.mul.10', 'math.add.10', 'math.area', 'math.frac.unit', 'sci.life.needs', 'sci.life.habitat']);
const SO_NEAR = 7; // half blocks: Sò walks after the child when the child is farther away
const SO_STEP = 3; // half blocks from the child
const EVENING = 17.4 * 60; // minutes
const RUN_TIME = 20; // seconds: Sò runs to the child on the sand

const WORKS = Object.freeze({ [TUBE_WORK]: createTube, [MEAL]: createMeal, [RICE]: createRice, [STREAM]: createStream, [SHELL]: createShell, [BIRDS]: createBirds, [SEEDS]: createSeeds, [FIELD_WORK]: createField, [VINE]: createVine, [BEES]: createBees, [KNOCK]: createKnock, [SIGN_WORK]: createSign, [STORM]: createStorm, [MORNING]: createMorning, [SAIL]: createSail, [TRADE]: createTrade, [KINGS]: createKing, [SEEDS_BA]: createHome });

export const maiAnTiem = Object.freeze({
  id: 'mai-an-tiem',
  over: (flags) => Boolean(flags['mai.end']),
  parent: { practice: [], skills: SKILLS, more: ['parent.story.mai-an-tiem.home', 'parent.story.mai-an-tiem.note'] },
  on: (flags) => Boolean(flags['mai.call']) && !flags['mai.end'],
  people: PEOPLE,
  places: PLACES,
  quests: QUESTS,
  dialogues: DIALOGUES,
  mats: [SAND, FIRE, RICE_AT, STREAM_AT, SHELL_AT, BIRDS_AT, GARDEN_AT, BEACH_AT, CAVE_AT, SEED_BED],
  things: THINGS,
  works: WORKS,
  create(ctx) {
    const is = (flag) => ctx.flag(flag);
    const set = (flag) => { ctx.profile.flags[flag] = true; ctx.save('story'); ctx.refresh(); ctx.hud(); };
    const grade = () => ctx.profile.grade ?? 1;
    const here = () => ctx.map()?.id === ISLAND;
    const inTet = () => Boolean(seasonOf(ctx.data.tet, dateOf(ctx.now()))); // the real date, as for bà (src/core/tet.js)
    const landing = (to) => { const [frame, x, y] = LANDING[to]; return { map: ctx.data.world.regionOf(frame), ...ctx.at(frame, x, y) }; };
    function things() {
      for (const t of THINGS) {
        if (ctx.data.world.regionOf(t.map) !== ctx.map()?.id) continue;
        const old = getEntity(ctx.world(), t.id);
        // The supper has its own fire on its mat, and the work of the field lays its own beds.
        if (!isPresent(t, ctx.profile) || (t.tet && !inTet()) || (t.id === BA_BED && ctx.works.state(SEEDS_BA)) || (/^mai:ship/.test(t.id) && ctx.works.state(KINGS)) || (t.id === FIRE_ID && ctx.works.state(MEAL)) || (t.id === 'mai:boat' && (ctx.works.state(SAIL) || ctx.works.state(STORM))) || (t.id === SHELL_ID && ctx.works.state(SHELL)) || (/^mai:(bed\d|field)$/.test(t.id) && [FIELD_WORK, VINE, BEES, KNOCK, SIGN_WORK, STORM, MORNING].some((w) => ctx.works.state(w)))) { if (old) removeEntity(ctx.world(), t.id); continue; }
        if (old) continue;
        const p = ctx.at(t.map, t.x, t.y);
        addEntity(ctx.world(), { id: t.id, keep: false, look: t.look, position: { x: p.x * 2, y: t.high ?? ctx.env().groundY(p.x, p.y) + (t.up ?? 0), z: p.y * 2, facing: t.facing } });
      }
    }

    // ---------------------------------------------------------------- The child comes over the sea, and Sò runs to the sand
    const sea = createSea(ctx, () => { set('mai.sea'); things(); runs = RUN_TIME; });
    let runs = 0; // seconds: Sò is on the way to the child
    const walkTo = (e, x, z, sec) => { if (e?.schedule) e.schedule.scene = { x, z, until: (ctx.world().tick ?? 0) + Math.round(sec / STEP) }; };
    function meets(dt) {
      if (!runs) return;
      const [so, h] = [getEntity(ctx.world(), SO), ctx.hero()];
      if (!so?.position) return;
      if (runs === RUN_TIME) { ctx.callout(SO, 'mai.meet.run'); so.cheer = { t: 0, hops: 3, wave: true, hop: 0.5 }; }
      runs = Math.max(0, runs - dt);
      const d = Math.hypot(so.position.x - h.position.x, so.position.z - h.position.z);
      walkTo(so, h.position.x - 1.6, h.position.z - 1.6, 3);
      if (d < 4 || !runs) { runs = 0; if (!is('mai.meal')) ctx.talk('tiem.meet'); }
    }
    // Sò goes with the child as Nghé does, and at the water he stays beside his mother.
    let look = 0;
    function follows(dt) {
      look -= dt;
      if (look > 0 || runs || !is('mai.meal') || ctx.works.sits()) return;
      look = 0.7;
      const [so, h, co] = [getEntity(ctx.world(), SO), ctx.hero(), getEntity(ctx.world(), CO)];
      if (!so?.position || so.hidden) return;
      const wet = ['surf', 'sea'].includes(ctx.ground(h.position.x / 2, h.position.z / 2));
      const to = wet ? co : h;
      if (!to?.position) return;
      const [dx, dz] = [so.position.x - to.position.x, so.position.z - to.position.z];
      const d = Math.hypot(dx, dz) || 1;
      if (d > SO_NEAR) walkTo(so, to.position.x + (dx / d) * SO_STEP, to.position.z + (dz / d) * SO_STEP, 6);
    }

    // All sleep at the fire, and the next day comes.
    const sleeps = (flag, tells = null) => ctx.queue(() => ctx.works.open(MEAL, { night: true, tells, done: () => set(flag) }));
    const ACTS = {
      tube: () => ctx.queue(() => ctx.works.open(TUBE_WORK, { grade: grade(), done: () => set('mai.tube') })),
      meal: () => ctx.queue(() => ctx.works.open(MEAL, { done: () => set('mai.meal') })),
      rice: () => ctx.queue(() => ctx.works.open(RICE, { grade: grade(), done: () => set('mai.rice') })),
      shell: () => ctx.queue(() => ctx.works.open(SHELL, { done: () => set('mai.shell') })),
      // The day goes by at the stream, and the sun takes the water of the shell.
      stream: () => ctx.queue(() => ctx.works.open(STREAM, { done: () => { set('mai.stream'); ctx.clock(EVENING); ctx.clock(null); } })),
      salt: () => ctx.queue(() => ctx.works.open(SHELL, { evening: true, done: () => { set('mai.salt'); sleeps('mai.night'); } })),
      // All wait until the evening: An Tiêm is well, so the fruit is good.
      birds: () => ctx.queue(() => ctx.works.open(BIRDS, { done: () => { set('mai.birds'); sleeps('mai.dawn', 'mai.birds.well'); } })),
      seeds: () => ctx.queue(() => ctx.works.open(SEEDS, { grade: grade(), done: () => set('mai.seeds') })),
      field: () => ctx.queue(() => ctx.works.open(FIELD_WORK, { grade: grade(), done: () => set('mai.field') })),
      vine: () => ctx.queue(() => ctx.works.open(VINE, { grade: grade(), done: () => set('mai.vine') })),
      bees: () => ctx.queue(() => ctx.works.open(BEES, { done: () => set('mai.bees') })),
      knock: () => ctx.queue(() => ctx.works.open(KNOCK, { grade: grade(), done: () => set('mai.knock') })),
      sign: () => ctx.queue(() => ctx.works.open(SIGN_WORK, { done: () => set('mai.sign') })),
      storm: () => ctx.queue(() => ctx.works.open(STORM, { done: () => set('mai.storm') })),
      morning: () => ctx.queue(() => ctx.works.open(MORNING, { grade: grade(), done: () => set('mai.morning') })),
      // A day goes by after each of the first two ships.
      trade1: () => ctx.queue(() => ctx.works.open(TRADE, { grade: grade(), visit: 0, done: () => sleeps('mai.ship2') })),
      trade2: () => ctx.queue(() => ctx.works.open(TRADE, { grade: grade(), visit: 1, done: () => sleeps('mai.ship3') })),
      trade3: () => ctx.queue(() => ctx.works.open(TRADE, { grade: grade(), visit: 2, done: () => set('mai.trade') })),
      king: () => ctx.queue(() => ctx.works.open(KINGS, { grade: grade(), done: () => set('mai.king') })),
      // The seeds lie in the earth, and the story is over.
      sow: () => ctx.queue(() => ctx.works.open(SEEDS_BA, { done: () => { ctx.keep('dua', { day: ctx.day() }); set('mai.end'); things(); ctx.show('storyEnd', { story: 'mai-an-tiem' }); } })),
      sail: () => ctx.queue(() => ctx.works.open(SAIL, { done: () => set('mai.sail') })),
    };
    const atWork = () => Object.keys(WORKS).some((id) => ctx.works.state(id));
    let shown = 0;
    let flicker = 0;
    // The water of the shell goes away while the child is at the stream.
    function dries() {
      const e = getEntity(ctx.world(), SHELL_ID);
      if (e) e.look = tetKey('vo-lon', is('mai.stream') ? 6 : 2);
    }
    // What the days made of the field.
    function fieldGrows() {
      const e = getEntity(ctx.world(), FIELD_ID);
      if (e) e.look = tetKey('ruong-dua', is('mai.bees') ? 4 : is('mai.vine') ? 3 : 1);
    }
    // The plant of bà is larger on each morning.
    function grows() {
      const e = is('mai.end') && getEntity(ctx.world(), BA_BED);
      if (!e) return;
      const day = ctx.kept('dua')?.day ?? ctx.day();
      e.look = bedLook(day, ctx.day());
      if (!is('mai.grown') && ctx.day() - day >= RIPE) set('mai.grown');
    }
    function burns(dt) {
      const e = getEntity(ctx.world(), FIRE_ID);
      if (!e) return;
      flicker += dt;
      e.look = tetKey('bep-cat', Math.floor(flicker * 3) % 2);
    }
    // The days to the tube count from the first day after the second story, also for a save from before this story.
    function waits() {
      if (is('lang.end') && !is('mai.call') && !ctx.kept('tube')) ctx.keep('tube', { day: ctx.day() });
    }
    const morning = () => { const h = (ctx.world().clock.minutes % 1440) / 60; return h >= TUBE_HOURS[0] && h < TUBE_HOURS[1]; };
    return {
      // In the morning of a day some time after the page of the end, and never in the days of Tết.
      drum: () => (OPEN && !is('mai.call') && morning() && !inTet() && ctx.kept('tube') && ctx.day() - ctx.kept('tube').day >= WAIT_DAYS ? { flag: 'mai.call', key: 'mai.call', person: 'fisher' } : null),
      ending: () => sea.on() || atWork(),
      waits: () => sea.on(),
      afoot: () => sea.on(),
      skyGoes: () => sea.on() || atWork(),
      goes: (p) => sea.goes(p),
      view: () => sea.view(),
      sunset: () => (here() ? sea.sunset() : 0),
      // The fire on the sand: one sees it from the sea.
      lights: () => { const e = here() && getEntity(ctx.world(), FIRE_ID); const m = ctx.world().clock.minutes % 1440; return e && (m < 360 || m >= 1050) ? [{ x: e.position.x, z: e.position.z, r: 15, clear: 0.95, flat: 0.55 }] : []; },
      tick(dt) {
        if (ctx.practice()) return;
        if (here() && is('mai.way') && !is('mai.sea') && !sea.on()) sea.start();
        sea.tick(dt);
        if (here()) { meets(dt); follows(dt); burns(dt); dries(); fieldGrows(); }
        shown -= dt;
        if (shown <= 0) { shown = 1; things(); grows(); waits(); }
      },
      open(cmd) {
        if (cmd.open !== 'mai') return false;
        if (cmd.act === 'boat') {
          const way = cmd.to === 'home' ? 'home' : is('mai.sea') ? 'again' : 'first';
          ctx.sail(WAY[way], landing(way === 'home' ? 'home' : 'there'), way === 'first' ? ['mai.way'] : way === 'home' && is('mai.gift') ? ['mai.back'] : []);
        } else if (ACTS[cmd.act]) ACTS[cmd.act]();
        else return false;
        return true;
      },
    };
  },
});
