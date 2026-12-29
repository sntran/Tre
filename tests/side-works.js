// The side works that the child of tests/era-child.js goes to by itself, between the steps of the story and
// on the days after it (#214): the broken bridge, lò cò, the ferry, and the man with the cart. The child
// walks there with taps, touches the thing in the red circle first, and then presses the big button, as the
// robot of the signs does (tools/robot/signs.mjs).
import { getEntity, query } from '../src/core/world/state.js';

const TURNS = 90; // turns at one side work; then the child goes on with the day
const NEAR = 14; // half blocks: the child is at the work

// done: the works that are done; a play that goes on the next day gives the list of the day before (#214).
export function sideWorks({ io, wait, press, daily, data, events, flags, log, list, done = [] }) {
  const now = () => io.session();
  const E = (id) => getEntity(now().state, id);
  const hero = () => E('hero');
  const free = () => !now().screen && !now().busy;
  const jobs = data.daywork.jobs;
  const gap = () => E('zone:bridge-gap');
  // at(): the place to walk to, in half blocks, or null when the work is not there now. meet: the person to talk with.
  const defs = {
    bridge: { ready: () => Boolean(flags()['trial.fisher.done'] && !now().taskHere()?.startsWith('trial-')), at: () => bridgeSide(), over: () => Boolean(gap()?.zone.set) },
    loco: { ready: () => after(), at: () => spot(jobs.loco), meet: jobs.loco.entity, over: () => played.loco },
    ferry: { ready: () => after(), at: () => spot(jobs.ferry), meet: jobs.ferry.entity, over: () => Boolean(now().puzzles?.state().ferry?.solved) },
    cart: { ready: () => Boolean(E('event:cart')), at: () => E('event:cart')?.position ?? null, meet: 'event:cart', over: () => events.some((e) => e.type === 'trial' && e.trial === 'event-cart' && e.done) },
  };
  const played = {};
  const circles = []; // each thing in a red circle that the child touched
  const tries = {};
  const after = () => (now().profile.days?.n ?? 0) > 0;
  const spot = (j) => E(j.entity)?.position ?? null;
  // The pile of planks; from far away, the bank where the child looks for it (its land sleeps).
  const bridgeSide = () => {
    const pile = query(now().state, 'zone').find((z) => z.zone.rule === 'pile' && z.zone.task === 'bridge');
    if (pile) return pile.position;
    const [x, y] = data.world.at('phu-dong', 46, 61);
    return { x: x * 2, z: y * 2 };
  };
  const circle = () => events.findLast((e) => e.type === 'cue')?.ids ?? [];
  // How a finger touches the thing in the circle.
  const touchOf = (id) => {
    const e = E(id);
    if (!e || e.hidden || e.item?.held) return null;
    if (e.item) return { thing: id };
    if (e.zone) return { screenOf: e.zone.id };
    return e.person || e.guess ? { entity: id } : null;
  };
  let touched = null;
  // The thing in the red circle: a touch on it, and the big button. False: no circle, or the child touched it now.
  async function red() {
    const id = circle().find((x) => x !== touched && touchOf(x));
    if (!id) return false;
    touched = id;
    circles.push(id);
    log(`      circle ${id}`);
    await press(touchOf(id));
    await wait(1.5);
    return true;
  }
  // One act by the signs. False: no circle and no button.
  async function signs() {
    if (await red()) return true;
    touched = null;
    const a = now().action();
    if (!a || a.hold || ['ride', 'ride-off', 'look', 'throw', 'leap'].includes(a.act)) return false; // a hold is an act of tests/day-works.js
    await io.send({ type: 'hands', id: a.id });
    await wait(1.5);
    return true;
  }
  let going = null;
  return {
    done, tries, circles, red,
    async act() {
      if (!free()) return false;
      if (events.some((e) => e.type === 'folk' && !e.on && e.game === 'loco' && e.rounds > 0)) played.loco = true;
      for (const id of list) if (!done.includes(id) && defs[id].over()) {
        done.push(id);
        log(`   side ${id} done after ${tries[id] ?? 0} turns`);
        if (going === id) going = null;
      }
      going = list.find((x) => !done.includes(x) && (tries[x] ?? 0) < TURNS && (going === null || going === x) && defs[x].ready() && defs[x].at()) ?? null;
      if (!going) return false;
      const def = defs[going];
      tries[going] = (tries[going] ?? 0) + 1;
      const p = def.at();
      const d = Math.hypot(p.x - hero().position.x, p.z - hero().position.z);
      log(`   side ${going} ${tries[going]} far ${d.toFixed(0)} act ${now().action()?.act}|${now().action()?.target}`);
      const open = daily.open(going) || (going === 'bridge' && gap()?.zone.items.length > 0);
      if (!open && d > NEAR) {
        await io.send({ type: 'tap', target: { ground: { x: p.x / 2, y: p.z / 2, h: (p.y ?? 6) / 2, thing: false, object: null, side: true } } });
        await wait(1);
        await wait(60, () => !hero().route || Boolean(now().screen));
        return true;
      }
      if (!open && def.meet) return void (await press({ entity: def.meet })), await wait(2), true;
      if (!(await signs()) && !(await daily.act())) await wait(2);
      return true;
    },
  };
}
