// The round cake (#225): two people pound the hot rice in a stone mortar, one after the other, as a song goes. Each
// pound of the child gets a pound of Lang Liêu, and the dough gets smooth. A joy with no count and no score.
import { getEntity } from '../../core/world/state.js';
import { createTable } from '../../works/table.js';
import { matWork } from '../../works/mat.js';
import { tetKey } from '../../world/tetthings.js';
import { CENTRE } from './chon-gao/data.js';
import { LIEU } from './host.js';

export const POUND = 'gia-banh';
const AT = Object.freeze({ child: [-4, 1.6], host: [4, 1.6], look: [0, 3], bowl: [0, 2.6], mine: [-0.9, 2.2], his: [0.9, 2.2] });
const VIEW = Object.freeze([[-7.4, 0], [7.4, 0], [0, 1.6, 6.4], [0, 11]]);
const LEAVES = Object.freeze([[-4, 8.4], [0, 8.8], [4, 8.4]]);
const UP = 3; // how high a pestle waits
const DOWN = 1.7;
const BEAT = 0.55; // seconds from the pound of the child to the pound of Lang Liêu
const POUNDS = 8;
const DOUGH = 4;
const L = 'lang.pound';
const LINES = Object.freeze({ start: `${L}.start`, song: { 1: `${L}.song.0`, 3: `${L}.song.1`, 6: `${L}.song.2` }, smooth: `${L}.smooth`, shape: `${L}.shape`, end: `${L}.end` });

export function createPound(ctx) {
  let run = null;
  const table = createTable(ctx, { id: POUND, person: LIEU, child: AT.child, host: AT.host, look: AT.look, centre: CENTRE, view: VIEW, lamps: [[7, 9.4]], mat: { at: [0, 6], size: [15, 12] },
    light: [[0, 3, 11, 0.95, 0.6]] });
  const { put, fly, say, begin, later, after } = table;
  const wait = (key = 'wait') => begin({ key, act: 'look', icon: 'look', spots: () => [], press: () => {} });
  const cheer = (id, hops = 1, hop = 0.4) => { const e = getEntity(ctx.world(), id); if (e) e.cheer = { t: 0, hops, wave: hops > 1, hop }; };

  // One pound: the pestle goes down and up, and the rice in the mortar moves.
  function down(who) {
    const [id, at, person] = who === 'child' ? ['mine', AT.mine, 'hero'] : ['his', AT.his, LIEU];
    cheer(person, 1, 0.25);
    fly(id, ...at, { t: 0.12, up: DOWN, arc: 0, then: () => { table.sound('thud'); fly(id, ...at, { t: 0.25, up: UP, arc: 0 }); } });
  }
  function start() {
    table.open();
    for (const [id, p] of [['hero', AT.child], [LIEU, AT.host]]) table.seat(id, ...p, { sit: false, to: AT.look });
    put('bowl', tetKey('coi', 0), ...AT.bowl);
    put('mine', tetKey('chay'), ...AT.mine, { up: UP });
    put('his', tetKey('chay'), ...AT.his, { up: UP });
    begin({
      key: 'pound', act: 'pound', icon: 'hand-give', keep: true, ask: LINES.start, told: LINES.start, show: () => 'bowl',
      spots: () => [{ id: 'bowl', u: AT.bowl[0], v: AT.bowl[1], up: 1, r: 3.4, fixed: true, look: tetKey('chay') }],
      any: true,
      pick() { this.press(); return true; },
      press() {
        if (run.busy > 0 || run.n >= POUNDS) return;
        table.step().idle = 0;
        run.busy = BEAT * 1.4;
        run.n += 1;
        const { n } = run;
        down('child');
        if (LINES.song[n]) say(LINES.song[n]);
        later(BEAT, () => { down('host'); table.change('bowl', tetKey('coi', Math.floor((n * DOUGH) / POUNDS))); });
        if (n === POUNDS) { wait(); after(BEAT + 0.6, shape); }
      },
    });
  }
  // The dough becomes three round cakes on leaves.
  function shape() {
    say(LINES.smooth);
    table.sound('win');
    after(2.2, () => {
      table.drop('mine', 'his');
      LEAVES.forEach((p, i) => { put(`cake${i}`, tetKey('bot'), ...AT.bowl, { up: 2 }); fly(`cake${i}`, ...p, { t: 0.6, up: 0.05, arc: 1.6 }); });
      table.change('bowl', tetKey('coi', 0, 1));
      const left = () => LEAVES.map((_, i) => i).filter((i) => !run.made.has(i));
      begin({
        key: 'shape', act: 'shape', icon: 'hand-give', ask: LINES.shape, told: LINES.shape, show: () => `cake${left()[0]}`, any: true,
        spots: () => left().map((i) => ({ id: `cake${i}`, u: LEAVES[i][0], v: LEAVES[i][1], r: 2, look: tetKey('bot') })),
        pick(id) { this.press(id); return true; },
        press(id) {
          const i = Number(id.slice(4));
          run.made.add(i);
          table.step().idle = 0;
          table.sound('pickup');
          put(id, tetKey('banh-day'), ...LEAVES[i]);
          fly(id, ...LEAVES[i], { t: 0.3, arc: 0.7 });
          if (left().length) return;
          wait();
          later(0.8, () => {
            say(LINES.end);
            table.sound('win');
            for (const who of [LIEU, 'hero']) cheer(who, 2);
            ctx.cheer(LIEU, table.at(...LEAVES[1], 2), true);
            after(3, () => { const { done } = run; end(); done?.(); });
          });
        },
      });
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
      run = { done, n: 0, busy: 0, made: new Set() };
      start();
      return true;
    },
    tick(dt) { table.tick(dt); if (run) run.busy -= dt; },
    sounds: () => (run ? { tune: 'tet' } : null),
    end(why) { if (why === 'away') table.stand(); else if (run) end(); },
    state: () => (run ? { lies: table.step()?.key === 'shape' ? LEAVES.map(([u, v], i) => ({ id: `cake${i}`, u, v, look: tetKey(run.made.has(i) ? 'banh-day' : 'bot') })) : [], key: table.step()?.key ?? null, sits: table.sits(), chosen: table.chosen(), n: run.n, made: run.made.size, helped: Boolean(table.step()?.helped) } : null),
  });
}
