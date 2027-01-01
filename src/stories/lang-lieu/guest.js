// The guest of the evening (#224): a young man with a carrying pole comes to the mat of bà. It is Lang Liêu, a prince who
// carries his own things. The child gives him water, shares the rice, and he tells what he looks for. He has a taro root
// for Nghé. Then he asks the child for help. The hand of the child decides, as at each mat (src/works/table.js).
import { getEntity } from '../../core/world/state.js';
import { createTable } from '../../works/table.js';
import { CENTRE } from '../../works/place.js';

export const GUEST = 'lang-khach';
const BA = 'npc:grandma';
const NGHE = 'friend:nghe';
const LIEU = 'npc:lang-lieu';
// Places on the mat: the child and Nghé on the left, bà and the guest on the right, and all look to the front.
const AT = Object.freeze({ child: [-4.6, 3], host: [0, -4.4], guest: [4.6, 3], gate: [13, -8], nghe: [-6.6, 8.6], pole: [7.6, -1.6], cup: [-1.9, 6.4], pot: [0, 1.4], look: [0, 10] });
const BOWLS = Object.freeze({ guest: [3.1, 5.4], host: [0, -1.9], child: [-3.1, 5.4] });
const FROM = (i) => [-1.8 + i * 1.8, 7.6]; // the three bowls before the child gives them
const VIEW = Object.freeze([[-8, 0], [8.4, 0], [0, -4.4, 6], [0, 9.6]]);
const LAMPS = Object.freeze([[7.4, 7]]);
const HOUR = 18.4; // the light of the first dark
const LINES = Object.freeze({
  who: 'lang.guest.who', name: 'lang.guest.name', water: 'lang.guest.water', thanks: 'lang.guest.thanks', rice: 'lang.guest.rice', riceGood: 'lang.guest.rice.good',
  tells: ['lang.guest.king', 'lang.guest.brothers', 'lang.guest.only'], wise: 'lang.guest.wise', taro: 'lang.guest.taro', ask: 'lang.guest.ask', yes: 'lang.guest.yes', sleep: 'lang.guest.sleep',
});

export function createGuest(ctx) {
  let run = null;
  const table = createTable(ctx, { id: GUEST, person: BA, child: AT.child, host: AT.host, look: AT.look, centre: CENTRE, view: VIEW, lamps: LAMPS, mat: { at: [0, 2], size: [16, 14] },
    light: [[0, 1, 11, 0.95, 0.6], [0, 7, 8, 0.85, 0.5]] });
  const { put, fly, say, begin, later, after } = table;
  const ent = (id) => getEntity(ctx.world(), id);
  const wait = (key = 'wait') => begin({ key, act: 'look', icon: 'look', spots: () => [], press: () => {} });
  const cheer = (id, hops = 1) => { const e = ent(id); if (e) e.cheer = { t: 0, hops, wave: true, hop: 0.4 }; };

  // He stops at the edge of the light, and bà asks him in.
  function arrive() {
    ctx.clock(HOUR * 60);
    table.open();
    put('pot', 'pot', ...AT.pot);
    table.seat(NGHE, ...AT.nghe, { sit: false, to: AT.look });
    run.who = table.guest(LIEU, 'lang-lieu');
    const e = ent(run.who);
    if (e) e.carry = 'tet:ganh:0';
    wait('comes');
    table.walk(run.who, AT.gate, AT.guest, 2.6, { sit: false, to: AT.look }, () => {
      say(LINES.who);
      after(2.4, () => {
        const p = ent(run.who);
        if (p) delete p.carry;
        put('pole', 'tet:ganh:1', ...AT.pole);
        table.seat(run.who, ...AT.guest, { to: AT.look });
        say(LINES.name, {}, run.who);
        after(3, water);
      });
    });
  }
  // The cup of water for the guest.
  function water() {
    put('cup', 'tet:ong', ...AT.cup);
    const near = [AT.guest[0] - 1.6, AT.guest[1] + 1.6];
    begin({
      key: 'water', act: 'give', icon: 'hand-give', ask: LINES.water, askAt: 'cup', told: LINES.water, show: () => 'cup',
      spots: () => [{ id: 'cup', u: AT.cup[0], v: AT.cup[1], r: 2.2 }],
      goal: () => ({ id: 'to', who: run.who, u: AT.guest[0], v: AT.guest[1], up: 2, r: 3 }),
      press() {
        wait();
        table.sound('pickup');
        fly('cup', ...near, { t: 0.6, up: 0.1, arc: 1.6, then: () => { cheer(run.who); say(LINES.thanks, {}, run.who); } });
        after(3, rice);
      },
    });
  }
  // One bowl of rice for each one. The child says for whom: a finger pulls a bowl to a person, and a press gives the
  // next bowl to the guest first.
  function rice() {
    const free = () => Object.keys(BOWLS).filter((k) => !(k in run.fed));
    for (let i = 0; i < 3; i++) put(`bowl${i}`, 'tet:tet-bowl:rice', ...FROM(i));
    const bowls = () => [0, 1, 2].filter((i) => !run.given.has(i));
    const give = (i, to) => {
      run.given.add(i);
      run.fed[to] = i;
      table.step().idle = 0;
      table.sound('pickup');
      fly(`bowl${i}`, ...BOWLS[to], { t: 0.5, up: 0.1, arc: 1.4 });
      if (free().length) return;
      wait();
      later(0.8, eat);
    };
    begin({
      key: 'rice', act: 'give', icon: 'hand-give', ask: LINES.rice, askAt: 'bowl0', told: LINES.rice, show: () => `bowl${bowls()[0]}`,
      spots: () => bowls().map((i) => ({ id: `bowl${i}`, u: FROM(i)[0], v: FROM(i)[1], r: 1.4 })),
      goal: () => ({ id: 'to', u: BOWLS[free()[0]][0], v: BOWLS[free()[0]][1], r: 1.6 }),
      // The bowl goes to the person under the finger, or to the nearest place of a bowl.
      takers: () => free().map((k) => ({ id: k, who: { guest: run.who, host: BA, child: 'hero' }[k], u: BOWLS[k][0], v: BOWLS[k][1] })),
      pull(id, a, b, over) {
        const i = Number(id.slice(4));
        if (over) { give(i, over); return true; }
        const to = free().map((k) => ({ k, d: Math.hypot(BOWLS[k][0] - b[0], BOWLS[k][1] - b[1]) })).sort((p, q) => p.d - q.d)[0];
        if (!to || to.d > 4.5) return false;
        give(i, to.k);
        return true;
      },
      press: (id) => give(Number(id.slice(4)), free()[0]),
    });
  }
  function eat() {
    say(LINES.riceGood);
    for (const [k, id] of [['guest', run.who], ['host', BA], ['child', 'hero']]) table.eat(id, [], `bowl${run.fed[k]}`);
    after(3, () => tell(0));
  }
  // His story, one line at a time, and the wise word of bà.
  function tell(i) {
    if (i < LINES.tells.length) {
      say(LINES.tells[i], {}, run.who);
      after(3.4, () => tell(i + 1));
      return;
    }
    say(LINES.wise);
    after(3.4, taro);
  }
  // He sees that Nghé is hungry, and gives his own taro away.
  function taro() {
    put('khoai', 'tet:khoai', AT.pole[0] + 1.2, AT.pole[1], { up: 0.8 });
    say(LINES.taro, {}, run.who);
    const [u, v] = [AT.nghe[0] + 1.9, AT.nghe[1] + 1.3];
    fly('khoai', u, v, { t: 1.1, up: 0.05, arc: 2.6, then: () => {
      const n = ent(NGHE);
      if (n) n.act = 'eat';
      table.sound('peck');
      later(1, () => { table.change('khoai', 'tet:khoai-half'); table.sound('peck'); });
      later(2, () => { table.drop('khoai'); if (n) delete n.act; cheer(NGHE, 2); });
    } });
    after(4, ask);
  }
  // He is shy and asks. A touch on him, or the button, is the yes of the child.
  function ask() {
    begin({
      key: 'ask', act: 'greet', icon: 'heart', show: () => 'lieu', ask: [LINES.ask, {}, run.who], told: [LINES.ask, {}, run.who],
      spots: () => [{ id: 'lieu', who: run.who, u: AT.guest[0], v: AT.guest[1], up: 2, r: 3 }],
      pick(id) { this.press(id); return true; },
      press() {
        wait();
        cheer(run.who, 2);
        cheer('hero', 2);
        table.sound('win');
        ctx.cheer(run.who, table.at(...AT.guest, 3), true);
        say(LINES.yes, {}, run.who);
        after(3.6, () => { say(LINES.sleep); after(2.6, () => { const { done } = run; end(); done?.(); }); });
      },
    });
  }
  function end() {
    const e = run && ent(run.who);
    if (e) delete e.carry;
    table.close();
    ctx.clock(null);
    run = null;
  }

  return {
    person: () => BA,
    active: () => table.on(),
    sits: () => table.sits(),
    // o: { done } what comes after the evening
    open({ done = null } = {}) {
      if (table.on()) return table.again();
      run = { done, who: LIEU, given: new Set(), fed: {} };
      arrive();
      return true;
    },
    act: (add, reach) => table.act(add, reach),
    targets: () => table.targets(),
    marks: () => table.marks(),
    lights: () => table.lights(),
    touch: (id, o) => table.touch(id, o),
    drag: (from, to) => table.drag(from, to),
    takers: (id) => table.takers(id),
    place: (p) => table.place(p),
    hand: () => table.hand(),
    help: () => table.wave(),
    tick: (dt) => table.tick(dt),
    view: () => table.view(),
    covers: (p) => table.covers(p),
    holds: (id) => table.holds(id),
    seatLeft: () => table.seatLeft(),
    end(why) {
      if (why === 'away') table.stand();
      else if (run) end();
    },
    state: () => (run ? { lies: table.step()?.key === 'rice' ? [0, 1, 2].map((i) => { const k = Object.keys(run.fed).find((x) => run.fed[x] === i); const [u, v] = k ? BOWLS[k] : FROM(i); return { id: `bowl${i}`, u, v }; }) : [], key: table.step()?.key ?? null, given: run.given.size, sits: table.sits(), chosen: table.chosen(), helped: Boolean(table.step()?.helped) } : null),
  };
}
