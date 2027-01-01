// The first cake (#225): nobody knows yet how it goes. The square cake of Lang Liêu opens in the water, and the two look
// at each thing until they know why: a gap between the leaves, and a string that is too short. A find, with no score.
import { getEntity } from '../../core/world/state.js';
import { createTable } from '../../works/table.js';
import { matWork } from '../../works/mat.js';
import { tetKey } from '../../world/tetthings.js';
import { CENTRE } from './chon-gao/data.js';
import { LIEU } from './host.js';

export const FIRST = 'banh-dau';
const AT = Object.freeze({ child: [-5.4, 1.4], host: [5.4, 1.4], pot: [0, -3], look: [0, 9], cake: [0, 8.4], top: [0, -3.4] });
const VIEW = Object.freeze([[-8.2, 0], [8.2, 0], [0, -4.6, 6], [0, 11]]);
const FINDS = Object.freeze({ rice: [-4.6, 7.4], leaf: [0, 8.6], string: [4.8, 7.4] });
const LOOKS = Object.freeze({ rice: [tetKey('gao-bung'), tetKey('gao-bung')], leaf: [tetKey('la-ho', 0), tetKey('la-ho', 1)], string: [tetKey('lat-ngan', 0), tetKey('lat-ngan', 1)] });
const WHY = Object.freeze(['leaf', 'string']); // the two things that they learn
const CAKE = tetKey('goi', 4, 2, 1);
const L = 'lang.first';
const LINES = Object.freeze({ drop: `${L}.drop`, boil: `${L}.boil`, burst: `${L}.burst`, take: `${L}.take`, ask: `${L}.why.ask`, help: `${L}.why.help`, more: `${L}.more`, found: `${L}.found`, end: `${L}.end` });

export function createFirst(ctx) {
  let run = null;
  const table = createTable(ctx, { id: FIRST, person: LIEU, child: AT.child, host: AT.host, look: AT.look, centre: CENTRE, view: VIEW, lamps: [[7.4, 9.6]], mat: { at: [0, 7], size: [16.4, 10] },
    light: [[0, 2, 12, 0.95, 0.6]] });
  const { put, fly, say, begin, later, after } = table;
  const wait = (key = 'wait') => begin({ key, act: 'look', icon: 'look', spots: () => [], press: () => {} });
  const cheer = (id, hops = 1) => { const e = getEntity(ctx.world(), id); if (e) e.cheer = { t: 0, hops, wave: true, hop: 0.4 }; };

  function start() {
    table.open();
    put('pot', tetKey('noi', 0, 4, 1), ...AT.pot);
    put('cake', CAKE, ...AT.cake, { turn: Math.PI / 4 });
    begin({
      key: 'drop', act: 'put', icon: 'hand-give', ask: LINES.drop, askAt: 'cake', told: LINES.drop, show: () => 'cake',
      spots: () => [{ id: 'cake', u: AT.cake[0], v: AT.cake[1], r: 2.2 }],
      goal: () => ({ id: 'pot', u: AT.pot[0], v: AT.pot[1], up: 2, r: 3.4 }),
      press() {
        wait();
        table.sound('pickup');
        fly('cake', AT.pot[0], AT.pot[1], { t: 0.8, up: 2.4, arc: 2.4, then: () => { table.drop('cake'); table.sound('splash'); table.change('pot', tetKey('noi', 1, 4, 2)); boil(); } });
      },
    });
  }
  // The water boils, and the cake opens.
  function boil() {
    say(LINES.boil);
    after(3, () => {
      put('out', LOOKS.rice[0], AT.pot[0], AT.pot[1], { up: 3 });
      fly('out', AT.pot[0], AT.pot[1], { t: 0.7, up: 3, arc: 1.6 });
      table.sound('thud');
      say(LINES.burst);
      after(2.4, () => {
        say(LINES.take);
        table.change('pot', tetKey('noi', 0, 3, 1));
        table.drop('out');
        for (const [k, at] of Object.entries(FINDS)) { put(k, LOOKS[k][0], ...AT.pot, { up: 3 }); fly(k, ...at, { t: 0.9, up: 0.1, arc: 2 }); }
        after(1.6, why);
      });
    });
  }
  // The child looks at each thing. A touch is the look: no wrong answer, but only two of the three are the reason.
  function why() {
    const left = () => Object.keys(FINDS).filter((k) => !run.seen.has(k));
    begin({
      key: 'why', act: 'find', icon: 'look', any: true, ask: LINES.ask, told: LINES.help, show: () => WHY.find((k) => !run.seen.has(k)) ?? null,
      spots: () => [...left(), ...run.seen].map((k) => ({ id: k, u: FINDS[k][0], v: FINDS[k][1], r: 2.4 })),
      pick(id) { this.press(id); return true; },
      press(id) {
        const step = table.step();
        if (run.busy > 0) return;
        run.busy = 0.8;
        step.idle = 0;
        run.seen.add(id);
        table.change(id, LOOKS[id][1]);
        fly(id, ...FINDS[id], { t: 0.4, up: 0.1, arc: 1.2 });
        table.sound(id === 'rice' ? 'tap' : 'correct');
        table.reply();
        say(`${L}.${id}`);
        if (WHY.every((k) => run.seen.has(k))) {
          wait();
          after(3, () => {
            say(LINES.found);
            table.sound('win');
            for (const who of [LIEU, 'hero']) cheer(who);
            ctx.cheer(LIEU, table.at(...AT.cake, 2), true);
            after(3, () => { say(LINES.end); after(2.8, () => { const { done } = run; end(); done?.(); }); });
          });
        } else if (run.seen.size > 1) after(2.6, () => { if (table.step() === step) say(LINES.more); });
      },
    });
  }
  function end() {
    table.close();
    run = null;
  }

  return matWork(table, {
    // o: { done }
    open({ done = null } = {}) {
      if (table.on()) return table.again();
      run = { done, seen: new Set(), busy: 0 };
      start();
      return true;
    },
    tick(dt) { table.tick(dt); if (run) run.busy -= dt; },
    sounds: () => (run && table.has('pot') ? { pot: table.at(...AT.pot), fire: table.at(...AT.pot) } : null),
    end(why) { if (why === 'away') table.stand(); else if (run) end(); },
    state: () => (run ? { lies: table.step()?.key === 'why' ? Object.entries(FINDS).map(([id, [u, v]]) => ({ id, u, v, look: LOOKS[id][run.seen.has(id) ? 1 : 0] })) : [], key: table.step()?.key ?? null, sits: table.sits(), chosen: table.chosen(), seen: run.seen.size, helped: Boolean(table.step()?.helped) } : null),
  });
}
