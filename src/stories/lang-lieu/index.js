// The second story: Lang Liêu and the bánh chưng (#224, docs/BANHCHUNG.md, "Part 2"). The interface is in
// src/stories/index.js. The way: the drum and the word of the king, the guest of the evening, the boat, the house, and
// the choice of the rice. The boat takes the child home at each time, and the days of the village go on there.
import { isPresent } from '../../core/game.js';
import { addEntity, getEntity } from '../../core/world/state.js';
import { PEOPLE, PLACES, THINGS, QUESTS, DIALOGUES, WAY, LANDING, LAND, WAIT_DAYS } from './data.js';
import { createGuest, GUEST } from './guest.js';
import { createChonGao } from './chon-gao/index.js';
import { CENTRE } from './chon-gao/data.js';

const RICE = 'chon-gao';
const FLOAT = 1.2; // half blocks over the bed of the river, as each ferry

export const langLieu = Object.freeze({
  id: 'lang-lieu',
  over: (flags) => Boolean(flags['lang.end']),
  people: PEOPLE,
  places: PLACES,
  quests: QUESTS,
  dialogues: DIALOGUES,
  mats: [CENTRE],
  things: THINGS,
  works: { [GUEST]: createGuest, [RICE]: createChonGao },
  create(ctx) {
    const is = (flag) => ctx.flag(flag);
    const set = (flag) => { ctx.profile.flags[flag] = true; ctx.save('story'); };
    // The land where a boat brings the child.
    const landing = (to) => { const [frame, x, y] = to === 'home' ? LANDING.home : LANDING.there; return { map: ctx.data.world.regionOf(frame), ...ctx.at(frame, x, y) }; };
    let shown = 0;
    // The boat at the landing.
    function things() {
      const here = ctx.map()?.id;
      for (const t of THINGS) {
        if (ctx.data.world.regionOf(t.map) !== here || getEntity(ctx.world(), t.id) || !isPresent(t, ctx.profile)) continue;
        const p = ctx.at(t.map, t.x, t.y);
        addEntity(ctx.world(), { id: t.id, keep: false, look: t.look, position: { x: p.x * 2, y: ctx.env().groundY(p.x, p.y) + FLOAT, z: p.y * 2, facing: t.facing } });
      }
    }
    return {
      tick(dt) { shown -= dt; if (shown <= 0 && !ctx.practice()) { shown = 1; things(); } },
      // Some days after the end of the first story, in the morning.
      drum: () => ((ctx.days()?.n ?? 0) >= WAIT_DAYS && !is('lang.drum') ? { flag: 'lang.drum', key: 'lang.drum', person: 'messenger' } : null),
      supper(done) {
        if (!is('lang.king') || is('lang.guest')) return false;
        return ctx.works.open(GUEST, { done: () => { set('lang.guest'); done(); } });
      },
      open(cmd) {
        if (cmd.open !== 'story') return false;
        if (cmd.act === 'rice') ctx.queue(() => ctx.works.open(RICE, { grade: ctx.profile.grade ?? 1 }));
        else if (cmd.act === 'boat') {
          const way = cmd.to === 'home' ? 'home' : is('lang.way') ? 'again' : 'first';
          if (cmd.to === 'home') { if (is('lang.rice')) set('lang.home'); } else set('lang.way');
          // The view shows the boat on the country map, and then the child gets off.
          ctx.show('voyage', { way: WAY[way] });
          ctx.queue(() => ctx.goLand(landing(cmd.to)));
        } else return false;
        return true;
      },
      event(ev) {
        if (ev.type !== 'work' || ev.id !== RICE) return;
        ctx.works.end(RICE);
        if (is('lang.rice')) return;
        set('lang.rice');
        ctx.note('lang:rice');
        ctx.hud();
        ctx.talk('lieu.thanks');
      },
    };
  },
});
export { LAND };
