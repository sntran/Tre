// The tube of bamboo (#243, docs/MAIANTIEM.md, step 1): it lies on the sand of the river, and the child rolls it until its
// scratches are in front: a mountain in the waves, the sun, two large people and a small one, and the lines of the days.
// Nobody reads them to the child. Then the child counts: a pebble for each person (K), or the days in rows.
import { getEntity } from '../../core/world/state.js';
import { createTable } from '../../works/table.js';
import { matWork } from '../../works/mat.js';
import { tetKey } from '../../world/tetthings.js';
import { PICTURES, PEOPLE_AT, DAY_CELL, TUBE, daysAt } from '../../world/islandthings.js';

export const TUBE_WORK = 'ong-tre';
const FISHER = 'npc:fisher';
const BA = 'npc:grandma';
const NGHE = 'friend:nghe';
// Where the tube lies: the sand of the river in the village.
export const SAND = Object.freeze({ frame: 'phu-dong', at: Object.freeze([62, 63.2]) });

const H = Math.SQRT1_2;
// The tube lies along the river. So the places here are half blocks along the river (x) and to the water (z).
const on = (x, z, up = 0) => [(x - z) * H, (x + z) * H, up];
const BANK = 2; // half blocks: the grass is so much higher than the sand, and the people sit at its edge
const TUBE_Z = -1;
const AT = Object.freeze({ child: on(1.2, -3.5, BANK), host: on(-2.4, -3.5, BANK), ba: on(4.6, -3.5, BANK), nghe: on(-5.6, -3.7, BANK), look: on(0, 2), heap: on(5.4, 1.4), pebble: on(3.9, 1.9), shell: on(5.6, 4.2) });
const ROWS = Object.freeze([0.95, 2.2, 3.45, 4.7]); // the rows of the days, from the tube to the water
const START = -5.4; // the left end of a row
const VIEW = Object.freeze([on(-6.4, -4.5, 7), on(6.4, -4.5, 7), on(-6, 5), on(6.4, 5)]);
const L = 'mai.tube';
const LINES = Object.freeze({
  roll: `${L}.roll`, more: `${L}.more`, see: `${L}.see`, seeHelp: `${L}.see.help`, seen: [`${L}.seen.0`, `${L}.seen.1`], people: `${L}.ask.people`, peopleHow: `${L}.people.how`, three: `${L}.three`,
  guess: [`${L}.ask.guess.0`, `${L}.ask.guess.1`], guessHow: `${L}.guess.how`, lay: `${L}.lay`, rows: `${L}.rows`, rest: `${L}.rest`, right: `${L}.right`, other: `${L}.other`,
  week: `${L}.week`, weekHow: `${L}.week.how`, notFull: `${L}.week.short`, weeks: `${L}.weeks`, home: `${L}.home`,
});

// What the child does at a grade (pure): days: the scratches; cells: the days of one row; weeks: the child marks each full row.
export function tubeRound(grade) {
  const g = Math.max(0, Math.min(5, Number(grade) || 0));
  const days = g === 1 ? 20 : 23;
  const cells = g >= 3 ? 7 : 10;
  return { grade: g, days, cells, people: PEOPLE_AT.length, rows: Math.ceil(days / cells), full: Math.floor(days / cells), rest: days % cells, weeks: g >= 3 };
}

export function createTube(ctx) {
  let run = null;
  const table = createTable(ctx, { id: TUBE_WORK, person: FISHER, child: AT.child, host: AT.host, look: AT.look, centre: SAND, view: VIEW, lamps: [on(-6.6, 2.4)], room: { u: [-9, 9], v: [-7, 9] },
    light: [[0, 0, 12, 0.95, 0.6]] });
  const { put, fly, drop, say, begin, wait, later, after } = table;
  const num = (n) => ({ key: `num.${n}` });
  const heldAt = (id) => { const t = table.thing(id); return [t.u, t.v]; };
  const cheer = (id, hops = 1) => { const e = getEntity(ctx.world(), id); if (e) e.cheer = { t: 0, hops, wave: true, hop: 0.35 }; };
  const look = () => tetKey('ong-tre', run.side, run.round.days);
  const cell = (row, i) => on(START + i * DAY_CELL, ROWS[row]);

  function start() {
    table.open();
    table.seat(NGHE, ...AT.nghe.slice(0, 2), { sit: false, to: AT.look, up: BANK });
    table.seat(table.guest(BA, 'grandma'), ...AT.ba.slice(0, 2), { to: AT.look, up: BANK });
    for (const [i, x] of [-7.4, -3.6, 0.2, 4, 7.8].entries()) put(`stake${i}`, tetKey('coc'), ...on(x, 9.4, -2));
    put('tube', look(), ...on(0, TUBE_Z));
    roll();
  }
  // A pull (or a press) rolls the tube by a quarter: the scratches come over its top, and then to the front.
  function roll() {
    begin({
      key: 'roll', act: 'roll', icon: 'hand-give', one: true, any: true, keep: true, ask: LINES.roll, askAt: 'tube', told: LINES.roll, show: () => 'tube',
      spots: () => [{ id: 'tube', u: on(0, TUBE_Z)[0], v: on(0, TUBE_Z)[1], up: 1, r: 4 }],
      press() {
        if (table.thing('tube').fly) return;
        run.side += 1;
        table.step().idle = 0;
        table.sound('roll');
        fly('tube', ...on(0, TUBE_Z).slice(0, 2), { t: 0.45, arc: 0.5 });
        later(0.2, () => table.change('tube', look()));
        if (run.side < 2) { after(0.5, () => say(LINES.more)); return; }
        wait();
        later(0.6, () => { table.sound('splash'); after(0.6, see); });
      },
    });
  }
  // The child looks at each picture. A touch makes the sound of the picture, and nobody says what it is.
  const SOUNDS = { island: 'splash', sun: 'correct', people: 'tap', days: 'notch' };
  function see() {
    const seen = new Set();
    const ids = Object.keys(PICTURES);
    begin({
      key: 'see', act: 'find', icon: 'look', one: true, ask: LINES.see, told: LINES.seeHelp, show: () => ids.find((k) => !seen.has(k)) ?? null,
      spots: () => [...ids.filter((k) => !seen.has(k)), ...seen].map((k) => { const [u, v, up] = on(PICTURES[k].s, TUBE_Z + TUBE.tall / 2, 1.1); return { id: k, u, v, up, r: PICTURES[k].w + 0.3, mark: PICTURES[k].w, fixed: true }; }),
      pick(id) { this.press(id); return true; },
      press(id) {
        seen.add(id);
        table.step().idle = 0;
        table.sound(SOUNDS[id]);
        const w = PICTURES[id].w;
        const ring = `eye-${id}`;
        put(ring, tetKey('vanh', Math.round(w * 8), 3), ...on(PICTURES[id].s, TUBE_Z, TUBE.tall + 0.05));
        later(0.9, () => drop(ring));
        if (seen.size < ids.length) { if (seen.size === 2) say(LINES.seen[0]); return; }
        wait();
        after(0.9, () => { say(LINES.seen[1]); after(1.6, run.round.grade ? guess : people); });
      },
    });
  }

  // ---------------------------------------------------------------- K: a pebble for each person
  function people() {
    let n = 0;
    put('heap', tetKey('dong-soi'), ...AT.heap);
    const next = () => put('pebble', tetKey('soi'), ...AT.pebble); // the one that hangs at the finger
    next();
    begin({
      how: () => ({ at: PEOPLE_AT.slice(0, 1).map((s) => on(s, 1)), line: [LINES.peopleHow] }),
      key: 'people', act: 'put', icon: 'hand-give', one: true, keep: true, ask: LINES.people, told: LINES.peopleHow, show: () => 'pebble',
      spots: () => [{ id: 'pebble', u: AT.pebble[0], v: AT.pebble[1], r: 2.4 }],
      goal: () => ({ id: 'people', u: on(-1, 0.6)[0], v: on(-1, 0.6)[1], r: 3.4 }),
      press() {
        const i = n;
        n += 1;
        table.step().idle = 0;
        table.sound('peck');
        put(`p${i}`, tetKey('soi'), ...heldAt('pebble'), { up: 0.4 });
        if (n < PEOPLE_AT.length) next(); else drop('pebble');
        fly(`p${i}`, ...on(PEOPLE_AT[i], 0.75 + (i % 2) * 0.1).slice(0, 2), { t: 0.45, arc: 1.4 });
        say('count.name', { name: num(n) });
        if (n < PEOPLE_AT.length) return;
        const first = table.skill('math.count.120', true, 1);
        wait();
        after(1.4, () => { say(LINES.three); if (first) table.sound('correct'); after(2.2, home); });
      },
    });
  }

  // ---------------------------------------------------------------- The days in rows
  const all = () => run.round.rows + (run.round.weeks || run.round.rest ? 0 : 1); // grade 1 has two full rows, and one more cloth
  function guess() {
    const r = run.round;
    for (let i = 0; i < all(); i++) put(`cloth${i}`, tetKey('hang-ngay', r.cells), ...on(START + ((r.cells - 1) / 2) * DAY_CELL, ROWS[i]));
    put('guess', tetKey('vo-so'), ...AT.shell);
    const ends = () => Array.from({ length: all() }, (_, i) => { const [u, v] = on(START + r.cells * DAY_CELL + 0.3, ROWS[i]); return { id: `row${i}`, u, v, r: 1, thing: 'none' }; });
    begin({
      key: 'guess', act: 'put', icon: 'hand-give', ask: [LINES.guess[r.weeks ? 1 : 0]], askAt: 'guess', question: [LINES.guess[r.weeks ? 1 : 0]], told: LINES.guessHow,
      choices: () => ends().map((s) => ({ ...s, thing: 'none' })),
      spots: () => [{ id: 'guess', u: AT.shell[0], v: AT.shell[1], r: 1.6 }, ...ends()],
      takers: (id) => (id === 'guess' ? ends() : []),
      pull(id, a, b, over) {
        if (id !== 'guess') return false;
        const near = ends().sort((p, q) => Math.hypot(p.u - b[0], p.v - b[1]) - Math.hypot(q.u - b[0], q.v - b[1]))[0];
        if (!over && Math.hypot(near.u - b[0], near.v - b[1]) > 3) return false;
        this.choose(Number((over ?? near.id).slice(3)));
        return true;
      },
      pick(id) { if (id === 'guess') return false; this.choose(Number(id.slice(3))); return true; },
      choose(i) {
        run.guess = i;
        wait();
        table.sound('peck');
        const [u, v] = on(START + r.cells * DAY_CELL + 0.3, ROWS[i]);
        fly('guess', u, v, { t: 0.45, arc: 1.4 });
        after(0.9, lay);
      },
      // The button never guesses for the child.
      press() { table.ask(); },
      next: () => ({ id: 'guess', from: AT.shell.slice(0, 2), drop: on(START + r.cells * DAY_CELL + 0.3, ROWS[Math.min(r.rows, all()) - 1]).slice(0, 2) }),
    });
  }
  // Each pull takes one group of scratches off the tube as sticks, and they lie in the cells, one day after the other.
  function lay() {
    const r = run.round;
    const groups = Math.ceil(r.days / 5);
    const nth = () => Math.floor(run.laid / 5);
    const from = (i) => on(daysAt(i) + 0.36, TUBE_Z + TUBE.tall / 2, 1.1);
    begin({
      key: 'lay', act: 'put', icon: 'hand-give', one: true, keep: true, ask: LINES.lay, told: LINES.lay, show: () => 'group',
      spots: () => (nth() < groups ? [{ id: 'group', u: from(nth())[0], v: from(nth())[1], up: 1.1, r: 1.5, mark: 0.7, fixed: true }] : []),
      goal: () => ({ id: 'rows', u: on(0, 2.4)[0], v: on(0, 2.4)[1], r: 5 }),
      press() {
        const g = nth();
        const n = Math.min(5, r.days - run.laid);
        table.step().idle = 0;
        for (let i = 0; i < n; i++) {
          const d = run.laid + i;
          later(i * 0.12, () => {
            put(`day${d}`, tetKey('ngay'), ...from(g), {});
            const [u, v] = cell(Math.floor(d / r.cells), d % r.cells);
            fly(`day${d}`, u, v, { t: 0.45, up: 0.08, arc: 1.2 });
            table.sound('tap');
          });
        }
        run.laid += n;
        if (run.laid < r.days) return;
        const first = table.skill(r.weeks ? 'math.div.10' : 'math.count.120', true, r.weeks ? r.grade - 2 : r.grade + 1);
        wait();
        after(1.6, () => {
          say(LINES.rows, { n: num(r.full), k: num(r.cells), m: num(r.rest) });
          if (r.rest) after(0.4, () => say(LINES.rest, { m: num(r.rest) }));
          after(2, () => { say(run.guess === r.rows - 1 ? LINES.right : LINES.other); if (first) cheer(FISHER); after(2, r.weeks ? weeks : home); });
        });
      },
    });
  }
  // Grade 3 and above: a shell for each full week. A row that is not full is no week.
  function weeks() {
    const r = run.round;
    const marked = new Set();
    drop('guess');
    put('shells', tetKey('vo-so'), ...AT.shell);
    const ends = () => Array.from({ length: r.rows }, (_, i) => { const [u, v] = on(START + r.cells * DAY_CELL + 0.3, ROWS[i]); return { id: `row${i}`, u, v, r: 1.1, thing: 'none' }; }).filter((_, i) => !marked.has(i));
    begin({
      how: () => ({ at: [0, 3, 6].map((i) => cell(0, i)), line: [LINES.weekHow] }),
      key: 'week', act: 'put', icon: 'hand-give', ask: LINES.week, askAt: 'shells', told: LINES.weekHow, show: () => ends()[0]?.id ?? null,
      choices: () => ends(),
      spots: () => [{ id: 'shells', u: AT.shell[0], v: AT.shell[1], r: 1.6 }, ...ends()],
      takers: (id) => (id === 'shells' ? ends() : []),
      pull(id, a, b, over) {
        if (id !== 'shells') return false;
        const near = ends().sort((p, q) => Math.hypot(p.u - b[0], p.v - b[1]) - Math.hypot(q.u - b[0], q.v - b[1]))[0];
        if (!over && Math.hypot(near.u - b[0], near.v - b[1]) > 3) return false;
        this.mark(Number((over ?? near.id).slice(3)));
        return true;
      },
      pick(id) { if (id === 'shells') return false; this.mark(Number(id.slice(3))); return true; },
      press(id) { if (id === 'shells') table.ask(); else this.mark(Number(id.slice(3))); },
      mark(i) {
        table.step().idle = 0;
        if (i >= r.full) { table.sound('thud'); table.tell(LINES.notFull, `day${r.days - 1}`); table.miss(); return; }
        marked.add(i);
        table.sound('peck');
        put(`week${i}`, tetKey('vo-so'), ...AT.shell, { up: 0.3 });
        fly(`week${i}`, ...on(START + r.cells * DAY_CELL + 0.3, ROWS[i]).slice(0, 2), { t: 0.45, arc: 1.4 });
        say('count.name', { name: num(marked.size) });
        if (marked.size < r.full) return;
        wait();
        after(1.4, () => { say(LINES.weeks, { n: num(r.full), m: num(r.rest) }); after(2.4, home); });
      },
      next: () => { const i = [...Array(r.full).keys()].find((k) => !marked.has(k)); const [u, v] = on(START + r.cells * DAY_CELL + 0.3, ROWS[i]); return { id: 'shells', from: AT.shell.slice(0, 2), drop: [u, v] }; },
    });
  }
  // Bà knows what it is.
  function home() {
    wait();
    say(LINES.home, {}, table.holds(BA) ? BA : `${TUBE_WORK}:${BA}`);
    for (const id of ['hero']) cheer(id);
    after(3, () => { const { done } = run; end(); done?.(); });
  }
  function end() {
    table.close();
    run = null;
  }

  return matWork(table, {
    // o: { grade, done }
    open({ grade = 1, done = null } = {}) {
      if (table.on()) return table.again();
      run = { done, round: tubeRound(grade), side: 0, laid: 0, guess: null };
      start();
      return true;
    },
    end(why) { if (why === 'away') table.stand(); else if (run) end(); },
    state: () => (run ? { key: table.step()?.key ?? null, side: run.side, laid: run.laid, guess: run.guess, round: run.round } : null),
  });
}
