// The cart in the mud (a small event of the day), as a work in its own folder (#218). The stones, the pile, and the
// hole are a heap work of the world (ctx.heap): the hands and the big button work there as at each heap.
import { getEntity } from '../../core/world/state.js';
import { task, putLine } from './rules.js';
import { LINES, ROLL } from './data.js';
import { cartAt, wayOut, rollStep } from './view.js';

const ID = 'cart';
const KEY = `event-${ID}`;

export function createCart(ctx) {
  let rolling = null; // the cart on its way out: { t, from, to, a, man }
  const ent = (id) => getEntity(ctx.world(), id);
  const cart = () => ent(`event:${ID}:cart`);
  const man = () => ent(`event:${ID}`);
  const work = () => ent(`zone:trial-${KEY}`)?.zone ?? null;
  const hole = () => ent(`zone:${KEY}-place`)?.zone ?? null;
  const active = () => Boolean(work() && !work().done);
  const sum = () => (hole()?.items ?? []).reduce((a, id) => a + (ent(id)?.item.size ?? 0), 0);

  return {
    active,
    arrive({ at, day }) {
      ctx.add(cartAt(ID, at, day, ctx.env().groundY(at[0], at[1]), ctx.chunkOf(at[0], at[1])));
    },
    open({ def, ent: who, level, day, rng }) {
      const t = task(def, level, rng);
      ctx.heap({ id: ID, def, ent: who, task: t, day, rng });
      ctx.say(def.lines.start, { need: { key: `num.${t.need}` } }, null, def.person);
      return true;
    },
    // The child asks the man to look: the stones in the hole are the try.
    commit() {
      return active() && sum() > 0 ? { act: 'check', icon: 'check', run: () => ctx.work(KEY, 'exact') } : null;
    },
    event(ev) {
      if (ev.type !== 'put' || ev.zone !== `${KEY}-place` || !work()?.need || !man() || man().hidden) return;
      const n = sum();
      ctx.callout(man().id, putLine(LINES, n, work().need, ctx.helped(hole().task)), { n: { key: `num.${Math.min(150, n)}` } });
    },
    help: () => ctx.help(KEY),
    view() {
      const r = hole()?.rect;
      return r ? [{ x: (r.x0 + r.x1) / 2, y: ctx.env().groundY(r.x0 / 2, r.z0 / 2), z: (r.z0 + r.z1) / 2 }] : null;
    },
    // The end: the cart rolls away, and then all its things go.
    end() {
      const c = cart();
      const m = man();
      const way = c && m && ctx.hero() ? wayOut(c.position, ctx.walkable) : null;
      if (!way || way.d < 4) {
        ctx.clear(ID);
        return;
      }
      const from = { ...c.position };
      const at = (d) => ({ x: from.x + Math.sin(way.a) * d, y: from.y, z: from.z + Math.cos(way.a) * d });
      rolling = { t: 0, from, to: at(way.d), a: way.a, man: { ...m.position } };
      delete c.solid;
      delete m.solid;
      const mid = at(way.d / 2);
      ctx.emit({ type: 'workView', key: 'cart-goes', points: [from, mid, { ...ctx.hero().position }], sight: [mid], turn: false });
      ctx.emit({ type: 'cartGoes', id: c.id, sound: 'clatter' });
    },
    tick(dt) {
      if (!rolling || ctx.busy()) return;
      rolling.t += dt;
      if (!cart() || !man() || rolling.t >= ROLL.time) {
        rolling = null;
        ctx.clear(ID);
        return;
      }
      rollStep(rolling, cart(), man(), ctx.hero().position, dt, ctx.env().groundY);
    },
    // The event of a day is in the save of the world with its things, so the work keeps nothing more.
    save: () => null,
  };
}
