// The seeds for bà (#249, docs/MAIANTIEM.md, step 16). The child puts three seeds into the earth beside her house, and bà gives
// them water. Each morning the plant is larger, and on the sixth day there is a ripe fruit.
import { createTable } from '../../works/table.js';
import { matWork } from '../../works/mat.js';
import { tetKey } from '../../world/tetthings.js';
import { SEED_BED } from './places.js';

export const SEEDS_BA = 'gieo-dua';
export const BA_BED = 'mai:ba-bed'; // the plant on the land
export const RIPE = 5; // days from the seeds to the ripe fruit
// The look of the bed after so many days: see 'luong-ba' in src/world/toldthings.js.
const LOOK = Object.freeze([0, 1, 3, 4, 5, 6]);
export const bedLook = (day, now) => tetKey('luong-ba', LOOK[Math.max(0, Math.min(RIPE, now - day))]);
const BA = 'npc:grandma';
const L = 'mai.home';
const STRAIGHT = Math.PI / 4;
const HOLES = Object.freeze([-1.4, 0, 1.4]);
const PACK = [-4.2, 2.6];
const TOP = 0.4; // the earth of the bed

export function createHome(ctx) {
  let run = null;
  const table = createTable(ctx, { id: SEEDS_BA, person: BA, child: [5, 4.6], host: [2.6, -3.6], look: [0, 0], centre: SEED_BED, view: [[-5.6, -8, 4], [6.6, -8, 4], [-5.6, 6.4], [6.6, 6.4]], light: [[0, 0, 11, 0.95, 0.6]] });
  const { put, fly, drop, say, begin, wait, later, after } = table;
  const open = () => HOLES.map((_, i) => i).filter((i) => !run.sown.has(i));
  function sow(i) {
    run.sown.add(i);
    table.step().idle = 0;
    table.sound('seed');
    put(`seed${i}`, 'tet:hat-dua', ...PACK, { up: 0.5 });
    fly(`seed${i}`, HOLES[i], 0, { t: 0.5, up: TOP, arc: 1.4 });
    if (!open().length) { wait(); after(1.2, waters); }
  }
  function waters() {
    say(`${L}.water`, {}, BA);
    for (let i = 0; i < 6; i++) later(0.4 + i * 0.25, () => { const x = `wet${i}`; put(x, 'tet:giot-nuoc', -2 + i * 0.8, 0, { up: 3 }); fly(x, -2 + i * 0.8, 0, { t: 0.5, up: TOP, arc: 0, then: () => drop(x) }); });
    later(0.6, () => table.sound('pour'));
    after(3, () => {
      drop(...HOLES.map((_, i) => `seed${i}`));
      ctx.cheer(BA, table.at(0, 0, 2), true);
      say(`${L}.sleep`, {}, BA);
      after(3, () => { const { done } = run; end(); done?.(); });
    });
  }
  function end() { table.close(); run = null; }
  return matWork(table, {
    // o: { done }
    open({ done = null } = {}) {
      if (table.on()) return table.again();
      run = { done, sown: new Set() };
      table.open();
      table.seat('hero', 5, 4.6, { sit: false, to: [0, 0] });
      table.seat(BA, 2.6, -3.6, { sit: false, to: [0, 0] });
      put('bed', tetKey('luong-ba', 0), 0, 0, { turn: STRAIGHT });
      put('pack', tetKey('goi-hat'), ...PACK, { turn: STRAIGHT });
      const holes = () => open().map((i) => ({ id: `hole${i}`, u: HOLES[i], v: 0, up: TOP, r: 1, thing: 'bed' }));
      begin({
        key: 'sow', act: 'sow', icon: 'seedling', one: true, ask: [`${L}.sow`, {}, BA], askAt: 'pack', told: [`${L}.sow`, {}, BA], show: () => 'pack',
        spots: () => [{ id: 'pack', u: PACK[0], v: PACK[1], up: 0.3, r: 1.8 }, ...holes()], goal: () => holes()[0], takers: () => holes(),
        pull(id, a, b, over) {
          if (id !== 'pack') return false;
          const i = over ? Number(over.slice(4)) : open().map((k) => ({ k, d: Math.hypot(HOLES[k] - b[0], b[1]) })).filter((p) => p.d < 2.6).sort((p, q) => p.d - q.d)[0]?.k;
          if (i === undefined) return false;
          sow(i);
          return true;
        },
        pick(id) { if (id === 'pack') return false; sow(Number(id.slice(4))); return true; },
        press() { sow(open()[0]); },
      });
      return true;
    },
    end(why) { if (why === 'away') table.stand(); else if (run) end(); },
    state: () => (run ? { key: table.step()?.key ?? null, sown: [...run.sown] } : null),
  });
}
