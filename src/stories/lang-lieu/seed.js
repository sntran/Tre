// The seed rice of Lang Liêu in the paddy of bà (#235, docs/BANHCHUNG.md, "Part 2", step 8). The child walks with the
// finger along the three furrows, and the grains fall from the hand. Each morning that the child plays, the rice is one
// step taller, and on the fifth morning it is gold: the child cuts it, and bà has new rice for the next cake.
import { createTable } from '../../works/table.js';
import { matWork } from '../../works/mat.js';
import { tetKey } from '../../world/tetthings.js';
import { BED_TOP } from '../../world/kingthings.js';

export const SEED = 'gieo-thoc';
export const PLANT = 'lang:lua'; // the rice on the land
export const GOLD = 5; // mornings to the gold rice
// The small bed in the paddy of bà, with no seedling in it: the middle (a cell of the frame) and half of its side (cells).
export const BED = Object.freeze({ frame: 'phu-dong', at: Object.freeze([12.5, 42.5]), bed: 1.5, when: Object.freeze({ flags: Object.freeze(['lang.back']) }) });
const BA = 'npc:grandma';
const ROWS = Object.freeze([-1.9, 0, 1.9]); // the furrows
const ALONG = Object.freeze([-2, 0, 2]); // the places of a furrow
const DIKE = 4; // half blocks from the middle to the dike: the child and bà stand there
const uv = (x, z) => [(x - z) * Math.SQRT1_2, (x + z) * Math.SQRT1_2];
const AT = Object.freeze({ child: uv(0.6, -DIKE), host: uv(-DIKE, 0.6), look: [0, 9] });
const VIEW = Object.freeze([[-6.4, 0], [6.4, 0], [0, -3.4, 5.4], [0, 7]]);
const DROP = 0.4; // seconds of the fall of the grains
const NEAR = 1.25; // half blocks between the finger and a place of a furrow
const MUD = BED_TOP - 0.1; // the things lie on the bed (the mat of the table is 0.1 over the ground)
const NEXT = 0.3; // seconds between two places with the big button

// How tall is the rice on this day? 0 (the grains lie in the furrows) to GOLD. day: the day when the child sowed it.
export const tallOf = (day, now) => Math.max(0, Math.min(GOLD, now - day));

export function createSeed(ctx) {
  let run = null; // { cut, left: the places with no grain (or with rice that stands), done }
  let high = 0; // the dike over the wet bed
  const table = createTable(ctx, { id: SEED, person: BA, child: AT.child, host: AT.host, look: AT.look, centre: BED, view: VIEW,
    light: [[0, 0, 11, 0.95, 0.6]] });
  const { put, drop, fly, say, begin, wait, later, after } = table;
  const places = ROWS.flatMap((z, r) => ALONG.map((x, c) => { const [u, v] = uv(x, z); return { id: `p${r}${c}`, u, v }; }));
  const stand = () => { for (const [who, at] of [['hero', AT.child], [BA, AT.host]]) table.seat(who, ...at, { sit: false, to: AT.look, up: high }); };

  // One place gets its grains from the hand, or its rice falls before the sickle.
  function one(id) {
    if (!run.left.has(id)) return false;
    run.left.delete(id);
    const p = places.find((x) => x.id === id);
    if (run.cut) {
      table.sound('snap');
      fly(id, p.u + 0.4, p.v + 0.2, { t: 0.25, up: MUD + 0.2, arc: 0.3, then: () => put(id, tetKey('bo-lua', 1), p.u, p.v, { up: MUD }) });
    } else {
      table.sound('seed');
      put(id, 'tet:hat-giong', p.u, p.v, { up: MUD + 2.4 });
      fly(id, p.u, p.v, { t: DROP, up: MUD, arc: 0 });
    }
    if (!run.left.size) { wait(); later(0.9, over); }
    return true;
  }
  const near = ([u, v]) => places.find((p) => run.left.has(p.id) && Math.hypot(p.u - u, (p.v - v) * 1.2) < NEAR)?.id ?? null;
  function work() {
    let rest = 0;
    begin({
      key: run.cut ? 'cut' : 'sow', act: run.cut ? 'cut' : 'sow', icon: run.cut ? 'knife' : 'seedling', one: true, any: true,
      ask: [`lang.seed.${run.cut ? 'cut' : 'sow'}`], show: () => [...run.left][0] ?? null,
      spots: () => places.filter((p) => run.left.has(p.id)).map((p) => ({ ...p, up: MUD, r: 1.5, fixed: true })),
      // The finger goes along the furrow: each place under it gets its grains at once.
      drag(id, p) { const k = p ? near(p) : null; if (k) one(k); return true; },
      pull: () => true,
      press(id) {
        const t = ctx.world().tick ?? 0;
        if (t < rest) return;
        rest = t + NEXT * 30;
        one(id);
      },
    });
  }
  function over() {
    table.sound('win');
    ctx.cheer(BA, table.at(0, 0, 2), true);
    if (run.cut) {
      // The rice goes into one sheaf, and bà takes it.
      for (const p of places) fly(p.id, 0.4, 0.4, { t: 0.5, up: MUD, arc: 1.5 });
      later(0.6, () => { drop(...places.map((p) => p.id)); put('sheaf', tetKey('bo-lua', 4), 0.4, 0.4, { up: MUD }); fly('sheaf', AT.host[0] + 1.6, AT.host[1] + 1.2, { t: 0.9, up: high + 1, arc: 2 }); });
    }
    say(run.cut ? 'lang.seed.new' : 'lang.seed.done');
    after(run.cut ? 2.4 : 1.2, () => { const { done } = run; end(); done?.(); });
  }
  function end() {
    table.close();
    run = null;
  }
  return matWork(table, {
    // o: { cut (the rice is gold), done }
    open({ cut = false, done = null } = {}) {
      if (table.on()) { table.again(); stand(); return true; }
      run = { cut, done, left: new Set(places.map((p) => p.id)) };
      table.open();
      const c = ctx.at(BED.frame, ...BED.at);
      high = ctx.env().groundY(c.x, c.y - DIKE / 2) - ctx.env().groundY(c.x, c.y);
      put('bed', tetKey('luong'), 0, 0, { up: -0.1 });
      if (cut) for (const p of places) put(p.id, tetKey('khom', GOLD), p.u, p.v, { up: MUD });
      stand();
      work();
      return true;
    },
    end(why) { if (why === 'away') table.stand(); else if (run) end(); },
    state: () => (run ? { key: table.step()?.key ?? null, cut: run.cut, left: [...run.left], sits: table.sits(), chosen: table.chosen(), helped: Boolean(table.step()?.helped), lies: places.filter((p) => table.has(p.id)) } : null),
  });
}

// The rice of today on the land. day: the day of the sowing, or null; now: today; at: a child works in the bed, and the
// things of the work lie there.
export function growPlant(plant, { day, now, at }) {
  if (!plant) return;
  plant.look = day === null ? tetKey('luong') : tetKey('lua', tallOf(day, now));
  if (at) plant.hidden = true;
  else delete plant.hidden;
}
