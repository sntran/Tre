// The sail (#247, docs/MAIANTIEM.md, step 13): Sò sees it first. A man comes on the sand and holds up a wet green fruit, and on
// it is the sign of the child. The thing that the storm took has brought the people. No math: the child only has to see it.
import { createTable } from '../../works/table.js';
import { matWork } from '../../works/mat.js';
import { getEntity } from '../../core/world/state.js';
import { tetKey } from '../../world/tetthings.js';
import { signOf } from '../../core/sign.js';
import { BEACH_AT } from './places.js';
import { TIEM, CO, SO, TRADER, SAILOR } from './people.js';

export const SAIL = 'buom';
const L = 'mai.sail';
const STRAIGHT = Math.PI / 4;
const COMES = 4.5; // seconds: the boat comes over the water
const FRUIT = [0.2, -2.6];
const KIDS = { so: [-1.7, 10.8], hero: [1.5, 11], nghe: [4.6, 10.2] };
const HOME = { tiem: [-2.4, -9.2], co: [1.8, -9.8] };
const MAN = [-4.5, -2.8];
const MATE = [4.7, -3];
const BERTH = [-4, 18];
const FAR = [[-7.4, -13.5, 4], [7.4, -13.5, 4], [-7.4, 18], [7.4, 18]];
const CLOSE = [[-5.9, -9, 7.6], [5.9, -9, 7.6], [-5.9, 11.5], [5.9, 11.5]];

export function createSail(ctx) {
  let run = null;
  const table = createTable(ctx, { id: SAIL, person: SO, child: KIDS.hero, host: KIDS.so, look: FRUIT, centre: BEACH_AT, view: () => (run?.close ? CLOSE : FAR), lamps: [], room: { u: [-11, 11], v: [-13, 14] } });
  const { put, fly, drop, say, begin, wait, later, after } = table;
  const cheer = (id, hops = 1) => { const e = getEntity(ctx.world(), id); if (e) e.cheer = { t: 0, hops, wave: true, hop: 0.4 }; };
  const sign = () => signOf(ctx.profile);

  const all = (to) => { for (const [x, p] of [[SO, KIDS.so], ['hero', KIDS.hero], ['friend:nghe', KIDS.nghe], [TIEM, HOME.tiem], [CO, HOME.co]]) table.seat(x, ...p, { sit: false, to }); };
  function start() {
    table.open();
    all(BERTH);
    put('boat', tetKey('thuyen', 1), -12, 27);
    ctx.callout(SO, `${L}.look`, {});
    cheer(SO, 4);
    wait();
    later(0.8, () => fly('boat', ...BERTH, { t: COMES, arc: 0 }));
    after(0.8 + COMES, lands);
  }
  function lands() {
    table.sound('thud');
    run.man = table.guest(TRADER, 'chu-lai');
    run.mate = table.guest(SAILOR, 'ong-lai');
    const to = { sit: false, to: FRUIT };
    table.walk(run.mate, [BERTH[0] + 2, 13], MATE, 3, to);
    table.walk(run.man, [BERTH[0], 13], MAN, 2.6, { sit: false, to: KIDS.hero }, holds);
  }
  // He holds the fruit up, wet from the sea.
  function holds() {
    table.hands(run.man);
    put('fruit', tetKey('dua-dau', sign(), 1), MAN[0] + 0.5, MAN[1] + 1.5, { up: 1.7, turn: STRAIGHT });
    all(FRUIT);
    say(`${L}.sea`, {}, run.man);
    after(3, () => {
      table.hands(run.man, false);
      run.close = true;
      drop('fruit');
      put('big', tetKey('dua-ve', sign()), MAN[0] + 0.5, MAN[1] + 1.5, { up: 1.7, turn: STRAIGHT });
      fly('big', ...FRUIT, { t: 0.9, up: 0.02, arc: 1, then: () => table.sound('thud') });
      after(1.1, whose);
    });
  }
  // The child sees its own sign: a touch on it is the answer.
  function whose() {
    const ask = [`${L}.ask.who`, {}, run.man];
    begin({
      key: 'whose', act: 'find', icon: 'hand-pick', one: true, ask, question: ask, told: [`${L}.touch`, {}, SO], show: () => 'big',
      spots: () => [{ id: 'big', u: FRUIT[0], v: FRUIT[1], up: 1.4, r: 3.4, fixed: true }],
      pick() { this.press(); return true; },
      press: mine,
    });
  }
  function mine() {
    wait('mine');
    table.sound('win');
    ctx.callout(SO, ctx.profile.mai?.star ? `${L}.ours` : `${L}.yours`, {});
    cheer('hero', 3);
    cheer(SO, 3);
    ctx.cheer?.('hero', table.at(...FRUIT, 3), true);
    after(2, () => {
      say(`${L}.sweet`, {}, run.man);
      cheer(run.man, 2);
      cheer(run.mate, 2);
      after(3, () => {
        ctx.say(`${L}.brought`);
        after(3.4, () => { const { done } = run; end(); done?.(); });
      });
    });
  }
  function end() { table.close(); run = null; }

  return matWork(table, {
    // o: { done }
    open({ done = null } = {}) {
      if (table.on()) return table.again();
      run = { done, close: false, man: null, mate: null };
      start();
      return true;
    },
    end(why) { if (why === 'away') table.stand(); else if (run) end(); },
    state: () => (run ? { key: table.step()?.key ?? null, close: run.close } : null),
  });
}
