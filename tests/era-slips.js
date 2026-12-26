// The mistakes of a child in the whole of Era 1 (#198 to #203): a child who knows each answer finds no
// place where a mistake stops the play. This child counts one too many and one too few, gives too
// early, cuts at the wrong mark, throws at the wrong post, presses the big button again and again, taps
// each thing that the voice names, takes the last choice of a talk, and does not pass the first last
// test. Each mistake comes a fixed number of times, so that each play of the test is the same.
// tests/era-child.js calls it before each right act: act() returns true when a mistake used the turn.
import { query, getEntity } from '../src/core/world/state.js';
import { asked } from '../tools/robot/taps.mjs';
import { along } from '../src/core/world/raids.js';

export function eraSlips({ io, wait, press, play, zone, holds, loose, bring, log }) {
  const now = () => io.session();
  const S = () => now().state;
  const done = new Map(); // the turns of each work, and each mistake that is over
  const once = (key, most = 1) => {
    const n = done.get(key) ?? 0;
    done.set(key, n + 1);
    return n < most;
  };
  const list = [];
  const slip = (what) => { list.push(what); log(`      slip: ${what}`); };
  // The big button again and again, faster than the game speaks.
  const mash = async (n = 5) => {
    for (let i = 0; i < n && !now().screen; i++) {
      await io.send({ type: 'hands', id: now().action()?.id ?? null });
      await wait(0.35);
    }
    await wait(1.5);
  };
  // A finger on each thing that the child can be asked to touch, one at a time, and one press.
  const touch = async (n) => {
    const all = asked(now());
    if (!all.length) return;
    const e = all[n % all.length];
    const target = e.follow ? { pet: e.id } : e.raidTap ? { raid: e.raidTap } : e.person ? { person: e.id } : { thing: e.id };
    slip(`tap ${e.id}`);
    await io.send({ type: 'tap', target });
    await wait(4, () => !getEntity(S(), 'hero').route || Boolean(now().screen));
  };
  const items = (id) => zone(id)?.items ?? [];
  // The mistakes of each work: they return true when they used the turn.
  const works = {
    async scholar(z) {
      const ten = z.plan?.g ?? z.plan?.bundle ?? 10;
      if (z.plan?.form === 'share' || z.plan?.form === 'decimal') {
        // A look of the teacher before the end, two times.
        if (items('mat').length + items('desk-0').length + items('table').length >= 2 && once('scholar:early', 2)) return slip('the teacher too early'), await press({ entity: 'npc:teacher' }), true;
        if (z.plan.form === 'share' && items('desk-0').length && once('scholar:wrong desk')) return slip('one more on the first desk'), await bring('rods', loose('rods', 'rod') ? 'rod' : 'rodbundle', 'desk-0'), true;
        if (z.plan.form === 'decimal' && items('table').length && loose('rods', 'rod') && once('scholar:wrong rod')) return slip('one rod too many'), await bring('rods', 'rod', 'table'), true;
        return false;
      }
      if (items('mat').length === ten - 2 && once('scholar:early')) return slip('two rods too few'), await press({ entity: 'npc:teacher' }), true;
      if (items('mat').length === ten && once('scholar:over', 2)) return slip('one rod too many'), await press({ item: 'rod' }), true;
      return false;
    },
    async smith(z) {
      if (z.test || z.demo) return false;
      if (once('smith:cold', 2)) return slip('the dip too early'), await press({ thing: 'iron:smith' }), true;
      return false;
    },
    async fisher(z) {
      if (zone('boat')) {
        if (z.trip) return false;
        const n = items('boat').length;
        if (n === z.plan.need - 1 && once('fisher:short')) return slip('the boat one stake short'), await press({ entity: 'boat:fisher' }), true;
        if (n === z.plan.need && once('fisher:over')) return slip('one stake too many'), await press({ item: 'stake' }), true;
        return false;
      }
      const line = zone('line');
      if (line?.tide && line.tide.phase !== 'low') return false;
      if (once('fisher:slot', 1)) {
        if (!holds()) await press({ item: 'stake' });
        await wait(1);
        const row = query(S(), 'item').filter((e) => e.item.zone === 'line' && !e.item.held && e.item.slot != null).map((e) => e.item.slot);
        const last = Math.max(0, ...row.filter((k) => k < line.length));
        const at = Math.min(line.length - 1, last + line.space + 1);
        return slip(`a gap that is too wide, at ${at}`), await press({ line: at }), true;
      }
      return false;
    },
    async healer(z) {
      const need = z.plan?.need ?? Object.fromEntries((z.kinds ?? ['ngai', 'tiato', 'rauma']).map((k) => [k, z.each ?? z.plan?.each]));
      const kinds = Object.keys(need);
      const have = (k) => items('basket').filter((id) => getEntity(S(), id)?.item.kind === `herb-${k}`).length;
      if (have(kinds[0]) === need[kinds[0]] && once('healer:over', 2)) return slip('one leaf too many'), await press({ item: `herb-${kinds[0]}` }), true;
      if (have(kinds[0]) === need[kinds[0]] && once('healer:early', 2)) return slip('the basket too early'), await press({ entity: 'npc:healer' }), await wait(6), true;
      return false;
    },
    async woodcutter(z) {
      if (query(S(), 'item').some((e) => e.item.kind === 'sticks') || holds()) return false;
      if (!z.marks.length && once('woodcutter:mark')) {
        const parts = z.plan?.parts ?? z.parts ?? 2;
        const first = z.plan?.want?.[0] ?? z.stem.length / parts;
        slip('a wrong mark, and the cut');
        await press({ stem: first > 1 ? first - 1 : first + 1 });
        await wait(1);
        await press({ entity: 'npc:woodcutter' });
        await wait(8);
        return true;
      }
      return false;
    },
    async horse(z) {
      if (getEntity(S(), 'iron:horse')) return false;
      const need = z.ore ?? 6;
      if (items('hearth').length === need - 2 && once('horse:early')) return slip('the bellows too early'), await press({ thing: 'bellows:horse' }), true;
      if (items('hearth').length === need && once('horse:over', 2)) return slip('one piece too many'), await press({ item: 'ore' }), true;
      return false;
    },
    async rice() {
      if (!holds() && once('rice:any', 3)) {
        const e = query(S(), 'item').filter((x) => x.item.kind === 'bowls' && !x.item.held && !x.hidden && ['heap', 'pile'].includes(getEntity(S(), `zone:${x.item.zone}`)?.zone.rule)).sort((a, b) => b.item.size - a.item.size)[0];
        if (!e) return false;
        slip('the biggest tray, with no count');
        await press({ thing: e.id });
        await wait(1);
        if (holds()) await press({ screenOf: 'pot' });
        await wait(3);
        return true;
      }
      return false;
    },
    async staffs(z) {
      if (!once('staffs:size', 2)) return false;
      const size = getEntity(S(), 'sample:staffs').item.size;
      const culm = query(S(), 'item').filter((e) => e.item.kind === 'culm' && !e.hidden).map((e) => Number(e.id.split(':').at(-1))).find((i) => z.pieces[i] === null);
      if (culm === undefined) return false;
      const at = size + (done.get('staffs:size') === 1 ? 1 : -1);
      slip(`a staff of ${at}, not ${size}`);
      await press({ culm, at });
      await wait(6);
      return true;
    },
    async share(z) {
      const first = `share-${z.who[0]}`;
      const loot = items('loot').length;
      if (items(first).length >= 1 && loot && once('share:first', 3)) {
        slip('one more sack for the first mat');
        if (!holds()) await press({ item: 'sack' });
        await wait(1);
        await press({ screenOf: first });
        await wait(1.5);
        return true;
      }
      return false;
    },
  };
  return {
    list,
    mash,
    // The turn of an open work.
    async act(id, z) {
      const n = done.get(`turn:${id}`) ?? 0;
      done.set(`turn:${id}`, n + 1);
      if (n === 1 || n === 6) return slip(`the button again and again, ${id}`), await mash(), true;
      if ([2, 4, 7].includes(n)) await touch(n);
      if (now().screen || now().busy) return true;
      return Boolean(await works[id]?.(z));
    },
    // The way between the works: at some stars the child presses again and again and pets Nghé.
    async star(n) {
      if (n % 7 === 3) return slip('the button again and again on the way'), await mash(3), true;
      if (n % 11 === 5) await touch(n);
      return false;
    },
    // The throw: one post too far, then one too near, and a trap at the first post.
    async raid(r) {
      const e = r.enemies.find((x) => (x.state === 'wait' || x.state === 'walk') && !x.aside);
      if (!e || r.reload > 0 || r.stones.length) return false;
      const key = `raid:${r.id ?? now().map?.id}`;
      if (!once(key, 2)) return false;
      const d = along(r, e);
      const k = r.posts.reduce((best, q, j) => (Math.abs(q.d - d) < Math.abs(r.posts[best].d - d) ? j : best), 0);
      const n = done.get(key) === 1 ? k + 2 : Math.max(1, k);
      slip(`${n} presses for post ${k + 1}`);
      for (let i = 0; i < n; i++) {
        await io.send({ type: 'hands' });
        await wait(0.3);
      }
      await wait(6);
      return true;
    },
    // The choice of a talk: the first time the last one, then the first one.
    choose: (key, n) => (once(`choice:${key}`) ? (slip(`the last choice of ${key}`), n - 1) : 0),
    exam: () => (once('exam') ? (slip('each answer of the last test'), true) : false),
  };
}
