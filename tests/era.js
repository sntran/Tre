// A child plays the whole of Era 1 in one profile (#9): from grandma in the morning of the first day
// to the title of the messenger and the way home to the teacher. The child follows the stars, reads
// each line, and does each work right, with taps and presses only (the steps of src/core/story.js);
// the answer of a work comes from its own plan, so that each grade and each seed works. onPart: the
// save of the profile at each new step of the quests. from: the text of a save to go on from.
import { runHeadless, data } from './story-run.js';
import { playStory, STEP } from '../src/core/story.js';
import { getEntity, query } from '../src/core/world/state.js';
import { storyStars } from '../src/core/stars.js';
import { currentGoal } from '../src/core/quests.js';
import { conditionState } from '../src/core/game.js';
import { serialize, deserialize } from '../src/core/save.js';
import { giveTitle } from '../src/core/profile.js';

import { colorAt, colorRight } from '../src/core/world/trials.js';

const MOST = 340; // turns of the child: a play that needs more is stuck (grade 3 needs up to about 260)

// The hands of a story (src/core/story.js) on a session that runs already: a test goes on from it with
// steps that it makes from the state (the plan of a task). An error of a step is an error of the test.
export function ioOf(session) {
  return {
    session,
    data,
    onStep: () => {},
    async advance(seconds, until) {
      for (let k = 0; k < Math.ceil(seconds / STEP); k++) {
        session().step();
        session().events();
        if (until?.()) return true;
      }
      return !until;
    },
    async send(cmd) {
      session().command(cmd);
      session().events();
    },
  };
}

export async function playEra({ grade = 1, seed = 7, name = 'An', onPart = null, log = () => {}, turns = MOST, from = null, onTurn = null } = {}) {
  let session = null;
  const said = [];
  const events = [];
  await runHeadless({ name: 'era', profile: { name, grade, lang: 'vi', seed }, steps: [] }, { profile: from ? deserialize(from) : null, onSession: (x) => {
    session = x;
    x.listen((e) => {
      events.push(e);
      if (e.type === 'open' && e.textKey) said.push(e.textKey);
    });
  } });
  const io = ioOf(() => session);
  const S = () => session.state;
  const E = (id) => getEntity(S(), id);
  const hero = () => E('hero');
  const holds = () => hero().hands?.holds ?? null;
  const trial = (id) => { const z = E(`zone:trial-${id}`)?.zone; return z && !z.done ? z : null; };
  const zone = (id) => E(`zone:${id}`)?.zone ?? null;
  const wait = (sec, until = null) => io.advance(sec, until);
  const free = () => !session.screen && !session.busy;
  // A step of the story language; a step that finds nothing is a turn with no act, as for a child.
  const play = async (...steps) => {
    const bad = await playStory({ name: 'part', steps }, io);
    for (const b of bad) log(`      ${b.message}`);
    // A step that finds nothing is a turn with no act; an error of the game stops the play (#192).
    const broke = bad.find((b) => b.message.startsWith('the step threw an error'));
    if (broke) throw new Error(`${goalOf()}: ${broke.message}`);
    return !bad.length;
  };
  const press = (spec) => play({ press: spec });
  const things = (kind, f = () => true) => query(S(), 'item').filter((e) => e.item.kind === kind && !e.item.held && !e.hidden && f(e));
  const inHeap = (e) => ['heap', 'pile'].includes(E(`zone:${e.item.zone}`)?.zone.rule);
  // Take a thing and put it at a place (a press of the one move does both).
  const carry = async (thing, to) => {
    await press({ thing });
    await wait(1.5);
    if (holds()) await press(to);
    await wait(1.5);
  };
  const flags = () => session.profile.flags;
  const read = async () => {
    for (let n = 0; n < 80 && session.screen; n++) {
      if (session.screen === 'exam') pass();
      const type = ['dialogue', 'say'].includes(session.screen) ? 'next' : 'closed';
      const last = events.findLast((e) => e.type === 'open' && e.screen !== 'callout');
      await io.send(last?.choices?.length && type === 'next' ? { type: 'choose', n: 0 } : { type });
      await wait(0.2);
    }
  };
  // The test of the messenger is a screen of its own (tests/exam*.test.js): here the child passes it,
  // with what the screen gives (src/ui/vanmieu.js).
  const pass = () => {
    const p = session.profile;
    if (!p.flags['giong.farewell']) return;
    const def = data.titles.exams.era1;
    const title = data.titles.titles.find((x) => x.id === def.title);
    giveTitle(p, title.id, title.era, 0, { stele: !title.print });
    p.flags[def.flag] = true;
    p.calling ??= data.callings.callings[0].id;
    p.flags['chapter1.end'] = true;
  };
  // The ties of grade 3 are a prediction: this child takes one too many, the usual mistake (#192).
  let tied = false;
  const loose = (id, kind) => (zone(id)?.items ?? []).find((i) => E(i)?.item.kind === kind);
  const worth = (id) => zone(id).items.reduce((a, i) => a + (E(i)?.item.value ?? { rod: 1, rodbundle: 10, bigbundle: 100 }[E(i)?.item.kind] ?? 0), 0);
  // A thing from a heap or from the mat to a place, as a child does it: a thing on a place is next to
  // the hands first (a tap on it from afar is a check, #64).
  const bring = async (from, kind, to) => {
    const id = loose(from, kind);
    if (!id) return;
    if (zone(from).rule !== 'heap') {
      const p = E(id).position;
      await io.send({ type: 'tap', target: { ground: { x: p.x / 2, y: p.z / 2 - 2.2, h: 0, thing: false, object: null, goal: true } } });
      await wait(4, () => !hero().route);
    }
    await press({ thing: id });
    await wait(1.5);
    if (holds() !== id) return;
    const z = E(`zone:${to}`).zone;
    await io.send({ type: 'tap', target: session.targetAt(z.x / 2, z.z / 2) });
    await wait(6, () => !hero().route);
    await io.send({ type: 'hands', id: session.action()?.id });
    await wait(5, () => holds() === null);
    await wait(1);
  };
  const check = async () => {
    await press({ entity: 'npc:teacher' });
    await wait(20, () => !free() || !trial('scholar'));
  };
  // Grade 4: the bundles and the rods for each desk, a handful at a time, and the rest in the box.
  const shareRods = async ({ k, each }) => {
    const rods = zone('rods').items;
    const short = Array.from({ length: k }, (_, i) => i).find((i) => each - worth(`desk-${i}`) >= 10);
    const from = [['rods', 'mat'].find((id) => zone(id).items.filter((i) => E(i)?.item.kind === 'rod').length >= (worth('desk-0') < each ? k : 1))][0];
    if (short !== undefined && loose('rods', 'rodbundle')) await bring('rods', 'rodbundle', `desk-${short}`);
    else if (from) await bring(from, 'rod', worth('desk-0') < each ? 'desk-0' : 'box');
    else if (rods.length) await bring('rods', 'rodbundle', 'mat');
    else await check();
  };
  // Grade 5: ten bundles are a big bundle, and the table has the number of the teacher.
  const decimalRods = async ({ x }) => {
    const left = x - worth('table');
    if (left >= 100 && !loose('rods', 'bigbundle')) {
      if (zone('mat').items.length < 10) await bring('rods', 'rodbundle', 'mat');
      else {
        await press({ entity: 'npc:teacher' });
        await wait(4);
      }
    } else if (left > 0) await bring('rods', left >= 100 ? 'bigbundle' : left >= 10 ? 'rodbundle' : 'rod', 'table');
    else await check();
  };
  const trialLevel = (id, z) => data.trials.trials.find((t) => t.id === id)?.levels[z.level ?? 0] ?? null;
  const works = {
    async scholar(z) {
      if (z.plan?.form === 'share') return shareRods(z.plan);
      if (z.plan?.form === 'decimal') return decimalRods(z.plan);
      const mat = zone('mat');
      const ten = (z.plan?.g ?? z.plan?.bundle ?? 10);
      const row = zone('bandrow'); // grade 3: one band for each bundle
      if (row && !tied && row.items.length <= z.plan.bundles) await press({ item: 'band' });
      else if (mat.items.length < ten) await press({ item: 'rod' });
      else {
        tied = true;
        await press({ entity: 'npc:teacher' });
        await wait(6);
      }
      await wait(0.6);
    },
    async smith() {
      const iron = () => E('iron:smith')?.glow ?? 0;
      const z = trial('smith');
      if (z.test) {
        // Grade 5, the fair test: one bar in the water, one on the rack, and a guess before the bend.
        if (z.test.guessWait) await press({ thing: z.test.tries.find((q) => q.how === 'water').id });
        else if (z.test.check == null && !z.test.show && z.test.tries.length < 2) await (z.test.tries.length ? press({ thing: 'rack:smith' }) : press({ thing: 'trough:smith' }));
        else await wait(6, () => !free());
        return void await wait(1);
      }
      // Grade 4: after some pieces the water is warm: a pail of cold water from the jar goes in.
      if (z.form === 'water' && !z.demo && (zone('trough').warm ?? 0) >= (trialLevel('smith', z).warmAfter ?? 9)) {
        const pail = zone('jar').items[0];
        if (!holds() && pail) await press({ thing: pail });
        await wait(1);
        await press({ zone: 'trough' });
        return void await wait(2);
      }
      const color = () => colorAt(z.heat ?? 0, trialLevel('smith', z)?.colors ?? {});
      if (trialLevel('smith', z)?.colors && !z.demo) await wait(25, () => colorRight(color()) || !free());
      else {
        await wait(20, () => iron() >= 0.8 || !free());
        await wait(0.6);
      }
      if (free()) await press({ thing: 'iron:smith' });
      await wait(3);
    },
    async fisher(t) {
      const z = zone('line');
      if (z.tide && z.tide.phase !== 'low') return void await wait(8, () => !free());
      if (zone('boat')) {
        // From grade 3 the whole load of stakes goes in the boat.
        if (t.trip) return void await wait(20, () => !free() || !trial('fisher')?.trip);
        if (zone('boat').items.length < t.plan.need) {
          await press({ item: 'stake' });
          return void await wait(1);
        }
        await press({ entity: 'boat:fisher' });
        return void await wait(4);
      }
      const row = query(S(), 'item').filter((e) => e.item.zone === 'line' && !e.item.held && e.item.slot != null).map((e) => e.item.slot);
      let slot = 0;
      for (let k = z.space; k <= z.length && !slot; k += z.space) if (!row.includes(k)) slot = k;
      if (!slot) return void await wait(30, () => !free());
      if (!holds()) await press({ item: 'stake' });
      await wait(1);
      await press({ line: slot });
      await wait(1.5);
    },
    async healer(z) {
      const need = z.plan?.need ?? Object.fromEntries((z.kinds ?? ['ngai', 'tiato', 'rauma']).map((k) => [k, z.each ?? z.plan?.each]));
      const have = (k) => zone('basket').items.filter((id) => E(id)?.item.kind === `herb-${k}`).length;
      const k = Object.keys(need).find((x) => have(x) < need[x]);
      if (k) await press({ item: `herb-${k}` });
      else await press({ entity: 'npc:healer' });
      await wait(k ? 1 : 8);
    },
    async woodcutter(z) {
      const sticks = things('sticks')[0];
      if (holds()) return void (await press({ screenOf: 'woodpile' }), await wait(4));
      if (sticks) return void (await press({ item: 'sticks' }), await wait(1));
      const parts = z.plan?.parts ?? z.parts ?? 2;
      const want = z.plan?.want ?? Array(parts).fill(z.stem.length / parts);
      const at = want.slice(0, -1).map((_, i) => want.slice(0, i + 1).reduce((a, b) => a + b, 0)).find((x) => !z.marks.includes(x));
      if (at) await press({ stem: at });
      else await press({ entity: 'npc:woodcutter' });
      await wait(at ? 1 : 8);
    },
    async horse(z) {
      const need = z.ore ?? 6;
      const iron = E('iron:horse');
      if (iron) {
        const a = z.anvil;
        await play({ tap: { thing: 'iron:horse' } });
        await wait(40, () => (iron.glow ?? 0) >= 0.85 || !free() || Boolean(!a));
        await press({ thing: 'iron:horse' });
        return void await wait(4);
      }
      if (zone('hearth').items.length < need) await press({ item: 'ore' });
      else await press({ thing: 'bellows:horse' });
      await wait(1.5);
    },
    async rice() {
      if (holds()) return void (await press({ screenOf: 'pot' }), await wait(3));
      const left = 10 - (trial('rice').ones % 10);
      const bowls = things('bowls', inHeap).sort((a, b) => b.item.size - a.item.size);
      const e = bowls.find((x) => left - x.item.size === 0) ?? bowls.find((x) => bowls.some((y) => y !== x && y.item.size === left - x.item.size)) ?? bowls[0];
      await press({ thing: e.id });
      await wait(1);
    },
    async staffs(z) {
      const size = E('sample:staffs').item.size;
      const culms = query(S(), 'item').filter((e) => e.item.kind === 'culm' && !e.hidden).map((e) => Number(e.id.split(':').at(-1)));
      const at = culms.find((i) => z.pieces[i] === null) ?? culms[0];
      await press({ culm: at, at: size });
      await wait(6);
    },
    async share(z) {
      const who = z.who;
      const held = holds();
      const mats = who.map((w) => ({ w, n: zone(`share-${w}`).items.length }));
      const loot = zone('loot').items.length;
      const fair = Math.floor((mats.reduce((a, m) => a + m.n, 0) + loot + (held ? 1 : 0)) / who.length);
      const low = mats.find((m) => m.n < fair);
      if (!held && low) await press({ item: 'sack' });
      else if (held && low) await press({ screenOf: `share-${low.w}` });
      else await wait(6, () => !free());
      await wait(1.2);
    },
  };
  const raidTurn = async (r) => {
    if (r.bamboo && !r.bamboo.pulled) {
      await io.send({ type: 'hands', id: session.action()?.id });
      return void await wait(4, () => !free());
    }
    if (r.trapPost !== null && !r.trapDone && r.tools.includes('traps')) {
      const n = r.posts.findIndex((q) => q.d === r.trapPost) + 1;
      if (E(holds() ?? '')?.item?.kind !== 'trap') {
        await press({ item: 'trap' });
        await wait(1);
      }
      await play({ tap: { thing: `post:${n}` } });
      await wait(6, () => !hero().route);
      if (E(holds() ?? '')?.item?.kind === 'trap') await io.send({ type: 'hands' });
      return void await wait(2);
    }
    await wait(12, () => !free() || r.result || (r.enemies.some((e) => (e.state === 'wait' || e.state === 'walk') && !e.aside) && !(r.reload > 0) && !r.stones.length));
    if (!free() || r.result) return;
    await play({ count: { at: 'first', pace: 0.3, wait: true } });
    await wait(5);
  };
  const goalOf = () => {
    const g = currentGoal(data.quests.quests, conditionState(session.profile));
    return g ? `${g.quest?.id ?? ''}/${g.step.id}` : 'free';
  };
  const parts = [];
  let part = null;
  let since = 0;
  for (let turn = 0; turn < turns; turn++) {
    await read();
    if (session.busy) await wait(3, () => !session.busy || Boolean(session.screen));
    if (!free()) continue;
    const goal = goalOf();
    if (goal !== part) {
      part = goal;
      since = turn;
      parts.push({ goal, turn, clock: Math.round(S().clock.minutes) });
      log(`== turn ${turn} ${goal} clock ${(S().clock.minutes / 60).toFixed(1)} at ${session.map?.id}`);
      session.syncSave();
      await onPart?.({ goal, text: serialize(session.profile, 0), session });
    }
    if (flags()['chapter1.home']) return { ok: true, parts, said, session };
    const r = E('raid')?.raid;
    const open = Object.keys(works).find((id) => trial(id) && id !== 'staffs' || (id === 'staffs' && trial('staffs')?.clump));
    log(`   ${turn} ${r && !r.result ? 'raid' : open ?? 'star'} hero ${(hero().position.x / 2).toFixed(1)},${(hero().position.z / 2).toFixed(1)} act ${session.action()?.act}|${session.action()?.target} ${said.slice(-2)} h${((S().clock.minutes / 60) % 24).toFixed(1)}`);
    onTurn?.({ turn, raid: r, session, events });
    if (r && !r.result) {
      await raidTurn(r);
      continue;
    }
    if (open) {
      if (E(`script:trial-${open}`)) await wait(3, () => !E(`script:trial-${open}`));
      await works[open](trial(open));
      continue;
    }
    // The star of the next step, and the button there.
    const list = storyStars({ data, profile: session.profile, state: S(), session, mapData: session.map, groundY: () => 0, top: (id) => (E(id) ? 3 : null) });
    if (!list.length) {
      await wait(3);
      continue;
    }
    const h = hero().position;
    const far = (m) => Math.hypot(m.x * 2 - h.x, m.y * 2 - h.z);
    const star = list.reduce((a, b) => (far(b) < far(a) ? b : a));
    log(`      star ${JSON.stringify({ ...star, h: 0 })} far ${far(star).toFixed(1)}`);
    if (far(star) > 3) {
      await io.send({ type: 'tap', target: { ground: { x: star.x, y: star.y, h: star.h ?? 3, thing: false, object: null, goal: true } } });
      await wait(1);
      await wait(120, () => !hero().route || Boolean(session.screen));
    }
    if (free() && session.action()) await io.send({ type: 'hands', id: session.action().id });
    await wait(8, () => Boolean(session.screen) || Boolean(E('raid') && !E('raid').raid.result) || Boolean(trial('share')));
  }
  return { ok: false, parts, said, session, since };
}
