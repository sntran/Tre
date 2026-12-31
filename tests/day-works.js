// The works of the days after the story (#205) for the child of tests/era-child.js: the ducks, the cart,
// the hopscotch, the riddle of the ferry, and the activities of Xóm Ruộng. Each act is a tap or a press,
// and the numbers come from the work itself. act(): one act of the open work; false: no such work is open.
import { getEntity, query } from '../src/core/world/state.js';
import { duckAt } from '../src/core/hamlet.js';

export function dayWorks({ io, wait, press, play, zone, holds, things, trial, data, log }) {
  const now = () => io.session();
  const S = () => now().state;
  const E = (id) => getEntity(S(), id);
  const free = () => !now().screen && !now().busy;
  const hands = () => io.send({ type: 'hands', id: now().action()?.id ?? null });
  const inHeap = (e) => ['heap', 'pile'].includes(E(`zone:${e.item.zone}`)?.zone.rule);
  // The fewest things of these sizes that make n exactly.
  const pick = (sizes, n, count = null) => {
    let best = null;
    const go = (i, left, got) => {
      if (left === 0 && (count === null || got.length === count) && (!best || got.length < best.length)) best = got;
      if (left <= 0 || i >= sizes.length || (best && got.length >= best.length)) return;
      go(i + 1, left - sizes[i], [...got, sizes[i]]);
      go(i + 1, left, got);
    };
    go(0, n, []);
    return best;
  };

  // The thing of a pile to take now, so that the things make n.
  const ofPile = (kind, n, count = null) => {
    const list = things(kind, inHeap).sort((a, b) => b.item.size - a.item.size);
    const sizes = list.map((e) => e.item.size);
    const size = (pick(sizes, n, count) ?? pick(sizes, n))?.[0] ?? sizes[0];
    return list.find((e) => e.item.size === size)?.id;
  };

  // The ducks and the cart: bring the things to the place, then ask the person.
  async function event(id) {
    const z = trial(`event-${id}`) ?? E(`zone:event-${id}`)?.zone;
    if (!z || z.done) return false;
    const place = zone(`event-${id}-place`);
    const kind = id === 'duck' ? 'duck' : 'stones';
    const need = z.work.need;
    const have = place.items.reduce((a, i) => a + (E(i)?.item.size ?? 0), 0);
    if (holds()) await press({ screenOf: `event-${id}-place` });
    else if (have < need) {
      const free1 = things(kind, (e) => e.item.zone !== `event-${id}-place` && !e.item.stray);
      const size = id === 'duck' ? 1 : pick(free1.map((e) => e.item.size).sort((a, b) => b - a), need - have)?.[0];
      const t = free1.find((e) => e.item.size === size);
      await press(t ? { thing: t.id } : { entity: `event:${id}` });
    } else await press({ entity: `event:${id}` });
    await wait(1.5);
    return true;
  }

  async function loco() {
    const g = now().folk?.();
    if (g?.kind !== 'loco') return false;
    if (g.phase === 'throw') {
      // The time of the hold sends the shard to the called square. call is the place of the square in the
      // court, from 0, and not its number.
      const hold = data.folkgames.loCo.rate * (g.call + 0.5);
      if (now().action()?.act === 'start') await io.send({ type: 'hands' });
      if (now().action()?.act !== 'throw') return void (await wait(1)), true;
      await io.send({ type: 'hold', on: true });
      await wait(hold);
      await io.send({ type: 'hold', on: false });
      await wait(4, () => now().folk()?.phase === 'hop');
      return true;
    }
    if (g.phase === 'hop' && g.hops) {
      // The big button hops, and in front of the shard a longer press hops over it (#212).
      const act = now().action()?.act;
      if (act === 'leap') {
        await io.send({ type: 'hold', on: true });
        await wait(0.8);
        await io.send({ type: 'hold', on: false });
      } else if (act === 'hop') await io.send({ type: 'hands' });
      await wait(1.2);
      return true;
    }
    await wait(1);
    return true;
  }

  // The riddle of the ferry: the next crossing of the shortest way.
  async function ferry() {
    const f = now().puzzles?.state().ferry;
    if (!f || f.solved || !f.offered) return false;
    const boat = E('ferry:pz').ferry;
    if (boat.state !== 'wait' || f.scene) return void (await wait(2)), true;
    const F = data.puzzles.ferry;
    const names = Object.keys(f.where);
    const bad = (w, side) => F.pairs.some(([a, b]) => names.includes(a) && names.includes(b) && w[a] === w[b] && w[a] !== side);
    const key = (w, side) => names.map((n) => w[n]).join('') + side;
    const start = { w: Object.fromEntries(names.map((n) => [n, f.where[n] === 'boat' ? boat.side : f.where[n]])), side: boat.side, way: [] };
    const seen = new Set([key(start.w, start.side)]);
    const todo = [start];
    let next = null;
    while (todo.length && !next) {
      const q = todo.shift();
      if (names.every((n) => q.w[n] === 'b')) { next = q.way[0] ?? 'none'; break; }
      const to = q.side === 'a' ? 'b' : 'a';
      for (const c of [null, ...names.filter((n) => q.w[n] === q.side)]) {
        const w = c ? { ...q.w, [c]: to } : { ...q.w };
        if (bad(w, to) || seen.has(key(w, to))) continue;
        seen.add(key(w, to));
        todo.push({ w, side: to, way: [...q.way, c ?? 'none'] });
      }
    }
    const load = f.load ?? names.find((n) => f.where[n] === 'boat') ?? null;
    log(`      ferry ${JSON.stringify({ where: f.where, side: boat.side, load, next })}`);
    if (next !== 'none' && load !== next) await press({ thing: `pz:${next}` });
    else await press({ thing: 'ferry:pz' });
    await wait(2);
    await wait(20, () => E('ferry:pz')?.ferry.state === 'wait' || Boolean(now().screen));
    return true;
  }

  async function planting() {
    const z = trial('plant');
    if (!z) return false;
    // The plot of the offers whose number the child knows best: the first one.
    const p0 = query(S(), 'plantPlot').map((e) => e.plantPlot)[0];
    if (!p0 || z.done || z.round?.anim) return void (await wait(2)), true;
    const p = p0.plot;
    const near = zone(`plant-edge-${p0.pid}`);
    const have = near.items.reduce((a, x) => a + (E(x)?.item.size ?? 0), 0);
    if (p.form === 'choose') {
      // The plot with as many places as the bundles have seedlings.
      const part = query(S(), 'plotPart').find((e) => e.plotPart.plot === p0.pid && e.plotPart.which === 'plot');
      if (!part) return void (await wait(2)), true;
      await press({ entity: part.id });
      return void (await wait(8, () => Boolean(now().screen))), true;
    }
    if (p.form === 'divide') {
      // The row stakes: one for each row of the seedlings.
      const rows = zone(`plant-rows-${p0.pid}`).items.length;
      const want = p.given / p.parts[0].cols;
      if (holds()) await press({ screenOf: rows < want ? `plant-rows-${p0.pid}` : `plant-stakes-${p0.pid}` });
      else if (rows < want) await press({ thing: zone(`plant-stakes-${p0.pid}`).items[0] });
      else if (rows > want) await press({ thing: zone(`plant-rows-${p0.pid}`).items.at(-1) });
      else await press({ entity: 'npc:planter' });
      return void (await wait(2)), true;
    }
    if (holds()) await press({ screenOf: `plant-edge-${p0.pid}` });
    else if (have < p.need - p0.done) {
      await press({ thing: ofPile('seedling', p.need - p0.done - have) });
    } else {
      await press({ entity: 'npc:planter' });
      await wait(10, () => Boolean(now().screen));
    }
    await wait(1.5);
    return true;
  }

  async function ducks() {
    const r = trial('ducks')?.round;
    if (!r) return false;
    if (r.done || r.eat || r.pouring) return void (await wait(2)), true;
    // The first duck of a kind gets its share scoop by scoop, and eats; then one press is one share (#206).
    const { k, left: got } = duckAt(r);
    const known = r.shares.some((s, i) => s === r.shares[k] && r.eaten[i] === s);
    const next = r.shares.findIndex((s, i) => i > k && s !== r.shares[k]);
    const left = known && !got ? (next < 0 ? r.shares.length : next) - k : r.shares[k] - got;
    if (now().action()?.act !== 'pour') await play({ tap: { entity: 'hamlet:jar' } }), await wait(2);
    // On a long way back to the jar (from the messenger of the king, #224) the child waits, and counts at the jar.
    await wait(40, () => !E('hero').route);
    // The child looks at the new picture on the button before the count (a press in its first second is too early, #60).
    await wait(1);
    for (let i = 0; i < left; i++) {
      await hands();
      await wait(0.25);
    }
    await wait(4);
    return true;
  }

  async function traps() {
    const r = trial('traps')?.round;
    if (!r) return false;
    if (r.done || r.fill) return void (await wait(2)), true;
    const inStream = zone('traps-stream').items.map((i) => E(i)).filter((e) => !e.item.set);
    const left = r.need - r.caught - inStream.reduce((a, e) => a + e.item.size, 0);
    if (holds()) await press({ screenOf: 'traps-stream' });
    else if (left > 0) {
      await press({ thing: ofPile('lo', left, r.count === null ? null : r.count - zone('traps-stream').items.length) });
      // One press takes a trap and carries it to a stake (#209): the child waits until it lies there. The first
      // trap waits in the hands.
      const n = zone('traps-stream').items.length;
      await wait(1);
// A trap that stays in the hands for a second, with no walk, waits for the next press.
      let still = 0;
      await wait(12, () => zone('traps-stream').items.length > n || (still = holds() && !E('hero').route ? still + 1 : 0) > 20);
    } else await press({ entity: 'npc:fisher-uncle' });
    await wait(1.5);
    return true;
  }

  async function drum() {
    const r = trial('drum')?.round;
    if (!r) return false;
    if (r.done) return void (await wait(2)), true;
    if (!r.dance) {
      await press({ entity: 'hamlet:drum:0' });
      await wait(6, () => Boolean(r.dance));
      return true;
    }
    // A press at each beat of the count: the next beat that the child did not hit.
    const d = r.dance;
    const at = () => d.start + d.time / d.period;
    const next = r.targets.find((t) => !d.hit.includes(t) && t > at() - 0.1);
    if (!next) return void (await wait(4)), true;
    await wait(40, () => at() >= next || Boolean(now().screen));
    log(`      drum at ${at().toFixed(2)} next ${next} of ${r.targets} hit ${d.hit} act ${now().action()?.act}`);
    const g = r.groups.findIndex((n) => next % n === 0);
    if (free() && r.dance) await (r.groups.length > 1 ? press({ entity: `hamlet:drum:${g}` }) : hands());
    await wait(0.2);
    return true;
  }

  // While the person of a station shows the small example, the child watches.
  async function watch() {
    if (!S().entities.some((e) => e.id.startsWith('script:example-'))) return false;
    await wait(2);
    return true;
  }

  const acts = [watch, () => event('duck'), () => event('cart'), loco, ferry, ducks, traps, drum, planting];
  return {
    // Is this side work open now?
    open: (id) => (id === 'loco' ? now().folk?.()?.kind === 'loco' : id === 'ferry' ? Boolean(now().puzzles?.state().ferry?.offered) : Boolean(trial(`event-${id}`) ?? trial(id))),
    async act() {
      if (!free()) return false;
      for (const a of acts) if (await a()) return true;
      return false;
    },
  };
}
