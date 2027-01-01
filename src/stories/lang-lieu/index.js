// The second story: Lang Liêu and the bánh chưng (#224, #225; docs/BANHCHUNG.md, "Part 2"). The interface is in
// src/stories/index.js. The way: the drum and the word of the king, the guest of the evening, the boat, the house, the
// choice of the rice, the dream, the first cake, the wrap, the pot, the round cake, the monkeys, the way up the hill, the
// day of the offering, and home for Tết. The save keeps each step, so that a child can stop after each one, and the boat
// takes the child home at each time.
import { isPresent } from '../../core/game.js';
import { addEntity, getEntity, removeEntity } from '../../core/world/state.js';
import { STEP } from '../../core/world/step.js';
import { PEOPLE, PLACES, THINGS, QUESTS, DIALOGUES, WAY, LANDING, LAND, TRAY, WAIT_DAYS, GONE_DAYS } from './data.js';
import { createGuest, GUEST } from './guest.js';
import { createChonGao } from './chon-gao/index.js';
import { createDream, DREAM } from './dream.js';
import { createSleep, SLEEP } from './sleep.js';
import { createFirst, FIRST } from './first.js';
import { createPound, POUND } from './pound.js';
import { createOffer, OFFER, KEEP } from './offer.js';
import { createSeed, growPlant, tallOf, SEED, PLANT, BED, GOLD } from './seed.js';
import { THIRD } from './tet.js';
import { dateOf, seasonOf } from '../../core/tet.js';
import { createCarry } from './carry.js';
import { CENTRE } from './chon-gao/data.js';
import { HOUSE, COURT, LIEU, HILL_LIEU, harder } from './host.js';

const RICE = 'chon-gao';
const WRAP = 'goi-banh';
const POT = 'noi-banh';
const RAID = 'monkeys';
const DUSK = 17.6; // the hour when the monkeys come
const NOTES = Object.freeze({ 'lang.dream': 'lang:dream', 'lang.choice': 'lang:offer' }); // the prints of the notebook
const MEETS = [-2.4, 1.2]; // half blocks from the child at the landing: bà stands there
const MEET_TIME = 30; // seconds: then she walks home
const UP = [5, 20]; // the hours when she is not in bed
const SOW_NEAR = 12; // half blocks: from each side of the field (a child who came from the boat stood on the path beside it)
const SOW_RANK = -28; // the field around the place is never the act of the button before the seed

export const langLieu = Object.freeze({
  id: 'lang-lieu',
  over: (flags) => Boolean(flags['lang.end']),
  on: (flags) => Boolean(flags['lang.drum']) && !flags['lang.end'],
  parent: { practice: ['chon-gao', 'goi-banh', 'noi-banh', 'cat-banh'] },
  people: PEOPLE,
  places: PLACES,
  quests: QUESTS,
  dialogues: DIALOGUES,
  mats: [CENTRE, COURT, BED],
  things: THINGS,
  works: { [GUEST]: createGuest, [RICE]: createChonGao, [DREAM]: createDream, [SLEEP]: createSleep, [FIRST]: createFirst, [POUND]: createPound, [OFFER]: createOffer, [SEED]: createSeed },
  create(ctx) {
    const is = (flag) => ctx.flag(flag);
    const set = (flag) => { ctx.profile.flags[flag] = true; ctx.save('story'); ctx.refresh(); ctx.hud(); };
    const grade = () => ctx.profile.grade ?? 1;
    // The land where a boat brings the child.
    const landing = (to) => { const [frame, x, y] = to === 'home' ? LANDING.home : LANDING.there; return { map: ctx.data.world.regionOf(frame), ...ctx.at(frame, x, y) }; };
    let shown = 0;
    // The things of the story that stand on the land now.
    function things() {
      const here = ctx.map()?.id;
      for (const t of THINGS) {
        if (ctx.data.world.regionOf(t.map) !== here) continue;
        const old = getEntity(ctx.world(), t.id);
        // The king has the tray since he asked for it.
        const gone = t.id === TRAY && (ctx.works.state(OFFER) || ctx.kept(KEEP)?.part);
        if (gone || !isPresent(t, ctx.profile)) { if (old) removeEntity(ctx.world(), t.id); continue; }
        if (old) continue;
        const p = ctx.at(t.map, t.x, t.y);
        addEntity(ctx.world(), { id: t.id, keep: false, look: t.look, ...(t.solid ? { solid: { r: t.solid } } : {}), position: { x: p.x * 2, y: ctx.env().groundY(p.x, p.y) + (t.up ?? 0), z: p.y * 2, facing: t.facing } });
      }
      // The one whom the king chose wears the feathers of the kings.
      const heir = is('lang.choice') || ctx.works.state(OFFER)?.crowned ? getEntity(ctx.world(), HILL_LIEU) : null;
      if (heir) heir.look = 'lang-lieu-king';
    }
    // The sun goes to another hour in some seconds, and then something happens.
    let sweep = null; // { hours: [from, to], t, time, then }
    const sun = (to, time, then) => { sweep = { from: (ctx.world().clock.minutes % 1440) / 60, to, t: 0, time, then }; };
    function moveSun(dt) {
      if (!sweep) return;
      sweep.t = Math.min(sweep.time, sweep.t + dt);
      ctx.clock((sweep.from + (sweep.to - sweep.from) * (sweep.t / sweep.time)) * 60);
      if (sweep.t < sweep.time) return;
      const { then } = sweep;
      sweep = null;
      ctx.clock(null);
      then?.();
    }
    // Bà meets the child who comes home with the boat (#233: a child who went home in the middle heard of Lang Liêu no
    // more). In the night she sleeps, and the boatman says it.
    function welcome() {
      if (!is('lang.comes') || ctx.map()?.id !== ctx.data.world.regionOf('phu-dong')) return;
      delete ctx.profile.flags['lang.comes'];
      const h = ctx.hero();
      const hour = (ctx.world().clock.minutes % 1440) / 60;
      const e = hour >= UP[0] && hour < UP[1] ? ctx.come('grandma', MEET_TIME * 4) : null;
      if (e?.position && !e.hidden) {
        const at = { x: h.position.x + MEETS[0], z: h.position.z + MEETS[1] };
        Object.assign(e.position, at, { y: ctx.env().groundY(at.x / 2, at.z / 2), facing: Math.atan2(-MEETS[0], -MEETS[1]) });
        delete e.route;
        if (e.schedule) e.schedule.scene = { ...at, until: (ctx.world().tick ?? 0) + Math.round(MEET_TIME / STEP) };
        ctx.talk(is('lang.back') ? 'grandma.lang.back' : 'grandma.lang.visit');
      } else if (!is('lang.back')) ctx.sayAs('boatman', 'dlg.lang.boatman.there');
    }
    const carry = createCarry(ctx, () => { set('lang.hill'); things(); });
    // A work of the story, and its flag at the end.
    const play = (id, flag, o = {}) => ctx.queue(() => ctx.works.open(id, { grade: grade(), ...o, done: () => { set(flag); if (NOTES[flag]) ctx.note(NOTES[flag]); } }));
    const withLieu = () => ({ ...harder(grade()), host: HOUSE });
    const ACTS = {
      rice: () => ctx.queue(() => ctx.works.open(RICE, { grade: grade() })),
      dream: () => play(DREAM, 'lang.dream'),
      first: () => play(FIRST, 'lang.first'),
      wrap: () => ctx.queue(() => ctx.works.open(WRAP, withLieu())),
      pot: () => ctx.queue(() => ctx.works.open(POT, withLieu())),
      pound: () => play(POUND, 'lang.round'),
      monkeys: () => ctx.queue(() => sun(DUSK, 1.5, () => { if (!is('lang.monkeys')) ctx.raid(RAID); })),
      sleep: () => play(SLEEP, 'lang.slept', { sun }),
      carry: () => { set('lang.carry'); carry.start(); },
      offer: () => { play(OFFER, 'lang.choice'); things(); },
      tet: () => ctx.queue(() => tetOpen()),
    };
    // The evening, the night, and the morning of Tết at home (#235): the work of Tết in the yard, with Lang Liêu as one
    // more guest. The save keeps each part. A child who had the morning with bà in the real Tết of this year has a short one.
    const PARTS = ['lang.eve', 'lang.night'];
    const today = () => dateOf(ctx.now());
    const had = () => { const { done } = ctx.kept('tet') ?? {}; return Boolean(done && done.slice(0, 4) === today().slice(0, 4) && seasonOf(ctx.data.tet, done)); };
    // The goal is the morning then, and not the evening.
    const shorten = () => { if (is('lang.seed') && !is('lang.eve') && !is('lang.end') && !ctx.works.state('tet') && had()) ['lang.short', ...PARTS].forEach(set); };
    const tetOpen = (done = null) => ctx.works.open('tet', { grade: grade(), story: {
      part: PARTS.filter(is).length, short: is('lang.short'), guest: THIRD,
      on: (part) => { set(PARTS[part - 1]); },
      red: () => set('lang.red'),
      done: () => { set('lang.end'); ctx.show('storyEnd', { story: 'lang-lieu' }); done?.(); },
    } });
    // The works of Tết at the house of Lang Liêu: what comes when one of them is done.
    const AFTER = { [WRAP]: ['lang.wrap', 'pot'], [POT]: ['lang.pot', 'pound'] };
    // A save from before #237, closed in the boat home: the boat goes again.
    let fresh = true;
    const goesHome = () => {
      if (!fresh || ctx.practice()) return;
      fresh = false;
      if (is('lang.back') && !is('lang.given') && ctx.map()?.id !== ctx.data.world.regionOf('phu-dong')) ctx.sail(WAY.tet, landing('home'), ['lang.comes']);
    };
    return {
      tick(dt) {
        goesHome();
        shown -= dt;
        if (shown <= 0 && !ctx.practice()) { shown = 1; things(); plant(); shorten(); welcome(); }
        moveSun(dt);
        if (!ctx.practice()) carry.tick(dt);
      },
      // Some days after the end of the first story, in the morning, or when the child comes back after two real days.
      drum: () => (!is('lang.drum') && ((ctx.days()?.n ?? 0) >= WAIT_DAYS || (ctx.days() && ctx.gone(GONE_DAYS))) ? { flag: 'lang.drum', key: 'lang.drum', person: 'messenger' } : null),
      // The rest of the day waits while the king decides, and while the yard of Tết is open (#235).
      ending: () => Boolean(ctx.works.state(OFFER) || ctx.works.state('tet')),
      waits: () => Boolean(sweep),
      // With the pole on the shoulder nobody rides (#234): Nghé walks beside the two.
      afoot: () => carry.on(),
      ahead: () => carry.ahead(),
      skyGoes: () => Boolean(sweep),
      // In the middle of the story she does not speak of cakes at home (#235), but in the days of the real Tết she does.
      tet: (why = 'season') => !is('lang.end') && (is('lang.back') || (why !== 'season' && is('lang.drum'))),
      supper(done) {
        // The evening of Tết with bà is the end of the story, also for a child who comes to her for the supper.
        if (is('lang.seed') && !is('lang.end')) { delete ctx.profile.days?.eve; return tetOpen(); }
        if (!is('lang.king') || is('lang.guest')) return false;
        return ctx.works.open(GUEST, { done: () => { set('lang.guest'); done(); } });
      },
      open(cmd) {
        if (cmd.open !== 'story') return false;
        if (cmd.act === 'boat') {
          const way = cmd.to === 'tet' ? 'tet' : cmd.to === 'home' ? 'home' : is('lang.way') ? 'again' : 'first';
          const home = way === 'tet' || way === 'home';
          // The view shows the boat on the country map, and then the child gets off.
          ctx.sail(WAY[way], landing(home ? 'home' : cmd.to), [...(home ? ['lang.comes'] : ['lang.way']), ...(way === 'tet' ? ['lang.back'] : [])]);
        } else if (ACTS[cmd.act]) ACTS[cmd.act]();
        else return false;
        return true;
      },
      act(add) {
        carry.act(add);
        if (ctx.map()?.id !== ctx.data.world.regionOf('phu-dong') || ctx.works.sits()) return;
        const cut = is('lang.gold') && !is('lang.cut');
        const e = (cut || (is('lang.given') && !is('lang.seed'))) && getEntity(ctx.world(), PLANT);
        if (e) add({ act: cut ? 'cut' : 'sow', icon: cut ? 'knife' : 'seedling', target: e.id, at: { ...e.position }, rank: SOW_RANK, run: () => field(cut) }, SOW_NEAR);
      },
      event(ev) {
        if (ev.type !== 'work') return;
        if (ev.id === RICE) {
          ctx.works.end(RICE);
          if (is('lang.rice')) return;
          set('lang.rice');
          ctx.note('lang:rice');
          ctx.talk('lieu.night');
        } else if (AFTER[ev.id] && is('lang.first')) {
          ctx.works.end(ev.id);
          const [flag, next] = AFTER[ev.id];
          if (is(flag)) return;
          set(flag);
          ctx.talk(`lieu.${next}`);
        }
      },
    };
    // The work in the small bed of the paddy: the child sows the seed rice, and on the fifth morning the child cuts it.
    function field(cut) {
      ctx.queue(() => ctx.works.open(SEED, { cut, done: () => {
        if (cut) {
          ctx.keep('tet', { rice: ctx.day() }); // bà has rice for the next cake (src/core/tet.js)
          set('lang.cut');
        } else {
          ctx.keep('lua', { day: ctx.day() });
          set('lang.seed');
        }
        things();
        plant();
      } }));
    }
    // The rice of today stands in the bed (#235): one step taller on each morning.
    function plant() {
      if (ctx.map()?.id !== ctx.data.world.regionOf('phu-dong')) return;
      // A save from before the rice grew begins to grow it today.
      if (is('lang.seed') && !ctx.kept('lua')) ctx.keep('lua', { day: ctx.day() });
      const day = is('lang.seed') ? ctx.kept('lua').day : null;
      growPlant(getEntity(ctx.world(), PLANT), { day, now: ctx.day(), at: Boolean(ctx.works.state(SEED)) });
      if (day !== null && !is('lang.gold') && tallOf(day, ctx.day()) >= GOLD && is('lang.end')) set('lang.gold');
    }
  },
});
export { LAND, LIEU, BED, PLANT };
