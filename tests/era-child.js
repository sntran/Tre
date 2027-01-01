// The child who plays the whole of Era 1 (#9): the stars, each line, and each work right, with taps and
// presses only. The hands are the io of src/core/story.js: a session with no browser (tests/era.js),
// or the fingers on the screen of a phone (tools/phone-play.mjs, the step era). io.read: reads each
// box and screen that is open (in the browser). events, said: what the session told since the start.
import { playStory } from '../src/core/story.js';
import { getEntity, query } from '../src/core/world/state.js';
import { storyStars } from '../src/core/stars.js';
import { goalOfNow, openJobs } from '../src/core/daywork.js';
import { conditionState } from '../src/core/game.js';
import { serialize, deserialize } from '../src/core/save.js';
import { giveTitle } from '../src/core/profile.js';
import { colorAt, colorRight } from '../src/core/world/trials.js';
import { missExam, eraExam } from '../src/core/exam.js';
import { createSkillGraph } from '../src/core/skills.js';
import { eraSlips } from './era-slips.js';
import { dayWorks } from './day-works.js';
import { sideWorks } from './side-works.js';

export const MOST = 340; // turns of the child: a play that needs more is stuck (grade 3 needs up to about 260)

export async function eraChild({ io, data, events, said, onPart = null, log = () => {}, turns = MOST, onTurn = null, mistakes = false, days = 0, onDay = null, calling = null, sides = [], sidesDone = [] }) {
  const now = () => io.session();
  const S = () => now().state;
  const E = (id) => getEntity(S(), id);
  const hero = () => E('hero');
  const holds = () => hero().hands?.holds ?? null;
  const trial = (id) => { const z = E(`zone:trial-${id}`)?.zone; return z && !z.done ? z : null; };
  const zone = (id) => E(`zone:${id}`)?.zone ?? null;
  const wait = (sec, until = null) => io.advance(sec, until);
  const free = () => !now().screen && !now().busy;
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
  const flags = () => now().profile.flags;
  let mark = null;
  let freeTurns = 0;
  let goHome = false; // the child ends the free play of Tết
  const read = async () => {
    if (io.read) return io.read();
    for (let n = 0; n < 80 && now().screen; n++) {
      if (now().screen === 'exam') flags()['giong.farewell'] && slips?.exam() ? miss() : pass();
      if (now().screen === 'practice' && flags()['exam.practice']) {
        flags()['exam.practiced'] = true;
        await mark();
      }
      const type = ['dialogue', 'say'].includes(now().screen) ? 'next' : 'closed';
      const last = events.findLast((e) => e.type === 'open' && e.screen !== 'callout');
      // A line that asks for a touch: one touch on its thing, and no arrow (#208).
      if (type === 'next' && await io.touch?.(last)) {
        await wait(0.2);
        continue;
      }
      await io.send(last?.choices?.length && type === 'next' ? { type: 'choose', n: goHome ? last.choices.length - 1 : slips?.choose(last.textKey, last.choices.length) ?? 0 } : { type });
      await wait(0.2);
    }
  };
  // The test of the messenger is a screen of its own (tests/exam*.test.js): here the child passes it,
  // with what the screen gives (src/ui/vanmieu.js).
  const pass = () => {
    const p = now().profile;
    if (!p.flags['giong.farewell']) return;
    const def = data.titles.exams.era1;
    const title = data.titles.titles.find((x) => x.id === def.title);
    giveTitle(p, title.id, title.era, 0, { stele: !title.print });
    p.flags[def.flag] = true;
  };
  // The first last test of the child who makes mistakes: each answer is wrong (#198).
  const miss = () => {
    const p = now().profile;
    const { ladder } = eraExam(createSkillGraph(data.skills), data.learning.exam.era1, p.grade, data.learning.rating);
    const items = ladder.map((it) => ({ ...it, correct: false, skipped: false }));
    p.learning.exams = [...(p.learning.exams ?? []), { kind: 'era1', at: 0, ability: 0, asked: ladder.length, correct: 0, passed: false }];
    missExam(p, { ladder, items, perSkill: Object.fromEntries(ladder.map((it) => [it.skill, { asked: 1, correct: 0 }])), practice: [ladder[0].skill] });
  };
  // The ties of grade 3 are a prediction: this child takes one too many, the usual mistake (#192).
  let tied = null; // the plan of the last tie: new numbers need new bands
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
    await io.send({ type: 'tap', target: now().targetAt(z.x / 2, z.z / 2) });
    await wait(6, () => !hero().route);
    await wait(0.5);
    // A touch on the heap lays the thing there (#241): a press after it takes the next one.
    if (holds() !== null) await io.send({ type: 'hands', id: now().action()?.id });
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
    // A desk with too much gives a rod or a bundle to the desk with the least.
    const low = Array.from({ length: k }, (_, i) => i).find((i) => worth(`desk-${i}`) < each);
    const over = Array.from({ length: k }, (_, i) => i).find((i) => worth(`desk-${i}`) > each);
    const from = (low === undefined ? ['rods', 'mat'].find((id) => loose(id, 'rod')) : ['rods', 'mat'].find((id) => zone(id).items.filter((i) => E(i)?.item.kind === 'rod').length >= k));
    // A bundle in the box is not a rest: it goes to the desks.
    if (low !== undefined && loose('box', 'rodbundle') && !loose('mat', 'rod')) await bring('box', 'rodbundle', 'mat');
    // The mat takes no bundle while rods lie on it, and the teacher says: share those rods first.
    else if (over !== undefined && low !== undefined && !loose(`desk-${over}`, 'rod') && loose('mat', 'rod')) await bring('mat', 'rod', `desk-${low}`);
    else if (over !== undefined) await bring(`desk-${over}`, loose(`desk-${over}`, 'rod') ? 'rod' : 'rodbundle', 'mat');
    else if (short !== undefined && loose('rods', 'rodbundle')) await bring('rods', 'rodbundle', `desk-${short}`);
    else if (from) await bring(from, 'rod', low === undefined ? 'box' : `desk-${low}`);
    // Fewer loose rods than desks: the child opens the next bundle, as the big button shows (#209: one trip for
    // each rod was 49 presses).
    else if (low !== undefined && loose('rods', 'rodbundle') && !loose('mat', 'rod')) await bring('rods', 'rodbundle', 'mat');
    else if (low !== undefined && (loose('mat', 'rod') || loose('rods', 'rod'))) await bring(loose('mat', 'rod') ? 'mat' : 'rods', 'rod', `desk-${low}`);
    // The teacher says which desk has fewer rods: the child takes them out of the box.
    else if (low !== undefined && loose('box', 'rod')) await bring('box', 'rod', `desk-${low}`);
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
    } else if (loose('table', 'rod') && zone('table').items.filter((i) => E(i)?.item.kind === 'rod').length > x % 10) await bring('table', 'rod', 'rods'); // a rod too many (a slip): it goes back
    else if (left > 0) {
      const kind = left >= 100 ? 'bigbundle' : left >= 10 ? 'rodbundle' : 'rod';
      // The last bundles can lie on the mat, when a press put the others on the table (the same as before, #206).
      await bring(loose('rods', kind) ? 'rods' : 'mat', kind, 'table');
    }
    else await check();
  };
  // The fast hands (#206): after one right group, the button does a whole group. The child presses it while a
  // whole group is missing, and stops when the work has enough.
  const fast = async (id, z) => {
    const a = now().action();
    if (a?.act !== 'group') return false;
    const doses = () => Math.min(...Object.entries(z.plan.recipe).map(([k, n]) => zone('basket').items.filter((i) => E(i).item.kind === `herb-${k}`).length / n));
    if (id === 'healer' && doses() >= z.plan.doses) return false;
    if (z.plan?.form === 'groups' && !zone('bandrow').items.length) return false;
    await io.send({ type: 'hands', id: a.id });
    await wait(1.4);
    return true;
  };
  const trialLevel = (id, z) => data.trials.trials.find((t) => t.id === id)?.levels[z.level ?? 0] ?? null;
  const works = {
    async scholar(z) {
      if (z.plan?.form === 'share') return shareRods(z.plan);
      if (z.plan?.form === 'decimal') return decimalRods(z.plan);
      const mat = zone('mat');
      const ten = (z.plan?.g ?? z.plan?.bundle ?? 10);
      const row = zone('bandrow'); // grade 3: one band for each bundle
      const plan = JSON.stringify(z.plan ?? null);
      if (row && tied !== plan && row.items.length <= z.plan.bundles) await press({ item: 'band' });
      else if (mat.items.length < ten) await press({ item: 'rod' });
      else if (mat.items.length > ten) await bring('mat', 'rod', 'rods');
      else {
        tied = plan;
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
        // The stakes of a trip that was too short stay in the row: the next trip brings the rest.
        if (zone('boat').items.length + z.items.length < t.plan.need && zone('stakes').items.length) {
          await press({ item: 'stake' });
          return void await wait(1);
        }
        await press({ entity: 'boat:fisher' });
        return void await wait(4);
      }
      const row = query(S(), 'item').filter((e) => e.item.zone === 'line' && !e.item.held && e.item.slot != null).map((e) => e.item.slot);
      let slot = 0;
      for (let k = z.space; k <= z.length && !slot; k += z.space) if (!row.includes(k)) slot = k;
      // The fisher said that the row is full: the child waits for the water.
      if (t.full !== undefined && !holds()) return void await wait(20, () => !free());
      // After a put that is too narrow, the fisher shows the next point with a ring: the child goes there.
      const ring = E('why:fisher:next');
      if (ring) slot = Math.round(ring.position.x - z.x);
      // The row is ready and a stake is left in the hands: it goes back to the pile, as the fisher says.
      if (!slot && holds()) return void (await press({ zone: 'stakes' }), await wait(1));
      if (!slot) return void await wait(30, () => !free());
      // No stake is left: the child looks at the fisher for a moment, and then takes a stake of the row.
      if (!holds() && !zone('stakes').items.length && await wait(4, () => zone('stakes').items.length)) return;
      if (!holds()) await press({ item: 'stake' });
      await wait(1);
      await press({ line: slot });
      await wait(1.5);
    },
    async healer(z) {
      const need = z.plan?.need ?? Object.fromEntries((z.kinds ?? ['ngai', 'tiato', 'rauma']).map((k) => [k, z.each ?? z.plan?.each]));
      const have = (k) => zone('basket').items.filter((id) => E(id)?.item.kind === `herb-${k}`).length;
      // From grade 3 dose by dose, as she says the recipe.
      const one = z.plan?.recipe ?? need;
      const k = Object.keys(need).find((x) => have(x) < one[x]) ?? Object.keys(need).find((x) => have(x) < need[x]);
      const over = Object.keys(need).find((x) => have(x) > need[x]);
      if (over && now().action()?.act === 'take') await io.send({ type: 'hands', id: now().action().id });
      else if (k) await press({ item: `herb-${k}` });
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
      const bad = z.marks.find((m) => !want.slice(0, -1).some((_, i) => want.slice(0, i + 1).reduce((a, b) => a + b, 0) === m));
      if (bad !== undefined || at) await press({ stem: bad ?? at });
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
      // Round by round: the next sack goes to the mat that has the fewest.
      const least = mats.reduce((a, m) => (m.n < a.n ? m : a));
      const low = least.n < fair ? least : null;
      const high = mats.find((m) => m.n > fair);
      if (!held && low) await press(loot ? { item: 'sack' } : { thing: zone(`share-${high.w}`).items.at(-1) });
      else if (held && low) await press({ screenOf: `share-${low.w}` });
      else if (!held && high) await press({ thing: zone(`share-${high.w}`).items.at(-1) });
      else if (held) await press({ screenOf: 'loot' });
      else await wait(6, () => !free());
      await wait(1.2);
    },
  };
  const raidTurn = async (r) => {
    if (r.bamboo && !r.bamboo.pulled) {
      await io.send({ type: 'hands', id: now().action()?.id });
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
    const g = goalOfNow(data, conditionState(now().profile));
    // While the boat of the second story waits, each job of the day is a part of its own (#224).
    const job = g?.quest?.beside ? openJobs(now().profile.days)[0] : null;
    return g ? `${g.quest?.id ?? ''}/${job ?? g.step.id}` : 'free';
  };
  // The works of the days after the story (#205; tests/day-works.js).
  const daily = dayWorks({ io, wait, press, play, zone, holds, things, trial, data, log });
  // The side works that the child goes to by itself (#214; tests/side-works.js).
  const side = sides.length ? sideWorks({ io, wait, press, daily, data, events, flags, log, list: sides, done: sidesDone }) : null;
  const slips = mistakes ? eraSlips({ io, wait, press, play, zone, holds, loose, bring, log }) : null;
  const parts = [];
  let part = null;
  let since = 0;
  let turn = 0;
  // Each new goal is a part of the play, also when two goals come in one turn (the practice and then the
  // second last test).
  mark = async () => {
    const goal = goalOf();
    if (goal === part) return;
    part = goal;
    since = turn;
    parts.push({ goal, turn, clock: Math.round(S().clock.minutes) });
    log(`== turn ${turn} ${goal} clock ${(S().clock.minutes / 60).toFixed(1)} at ${now().map?.id}`);
    now().syncSave();
    const text = serialize(now().profile, 0);
    deserialize(text); // each save of the play loads again (#209)
    await onPart?.({ goal, text, session: now() });
  };
  let dayN = 0; // the number of the day after the story
  let afar = 0; // the turns with the child away from the open work
  for (; turn < turns; turn++) {
    await read();
    if (now().busy) await wait(3, () => !now().busy || Boolean(now().screen));
    if (!free()) continue;
    const goal = goalOf();
    await mark();
    // The end: the choice of the helper, or so many days after it (days: the days that the child plays).
    const plan = now().profile.days;
    if (plan && plan.n !== dayN) onDay?.({ days: plan, session: now(), turn });
    dayN = plan?.n ?? 0;
    if (flags()['chapter1.home'] && dayN > days) return { ok: true, parts, said, session: now(), slips: slips?.list ?? [], sides: side?.done ?? [] };
    const r = E('raid')?.raid;
    const opens = Object.keys(works).filter((id) => trial(id) && id !== 'staffs' || (id === 'staffs' && trial('staffs')?.clump));
    // With two works open (the child left one of them), the child does the work where the child stands.
    const open = opens.find((id) => now().taskHere() === `trial-${id}`) ?? opens[0];
    log(`   ${turn} ${r && !r.result ? 'raid' : open ?? 'star'} hero ${(hero().position.x / 2).toFixed(1)},${(hero().position.z / 2).toFixed(1)} act ${now().action()?.act}|${now().action()?.target} ${said.slice(-2)} h${((S().clock.minutes / 60) % 24).toFixed(1)}`);
    await onTurn?.({ turn, raid: r, session: now(), events });
    if (r && !r.result) {
      if (!(await slips?.raid(r))) await raidTurn(r);
      continue;
    }
    // The child went away from the open work (a tap on another thing), with nothing in the hands: after two
    // turns with no way back to it, the child follows the star.
    afar = open && !holds() && now().taskHere() !== `trial-${open}` ? afar + 1 : 0;
    const away = afar > 2;
    if (open && !away) {
      if (!E(`script:trial-${open}`) && (await side?.red())) continue;
      if (E(`script:trial-${open}`)) await wait(3, () => !E(`script:trial-${open}`));
      // In the browser the time goes on in the wait: the task can end there.
      if (trial(open) && !(await slips?.act(open, trial(open))) && free() && trial(open) && !(await fast(open, trial(open)))) await works[open](trial(open));
      continue;
    }
    // The free play of Tết (#229): the child stays a little, then a touch on bà, and at her second question the last choice: home (#226).
    if (now().workState('tet') && !now().workSits() && ++freeTurns > 6) {
      freeTurns = 0;
      goHome = true;
      await io.send({ type: 'tap', target: { person: 'npc:grandma' } });
      await wait(1);
      await read();
      goHome = false;
      continue;
    }
    // At the mat of a story (#224: the evening of the guest) the child gives the thing that is next.
    if (now().workSits()) {
      const hand = now().workHand();
      const press = async () => { const a = now().action(); if (a) await io.send({ type: 'hands', id: a.id }); };
      if (hand?.press) await press();
      else if (hand) {
        await io.send({ type: 'tap', target: { work: hand.id } });
        await wait(0.3);
        if (hand.drop && now().workHand()?.chosen) await press();
      }
      await wait(1);
      continue;
    }
    if (goal !== 'home/calling' && (await side?.act())) continue;
    if (days && (await daily.act())) continue;
    // The row of the five helpers (#198): a tap on one of them, and the big button chooses.
    if (goal === 'home/calling' && now().calling()?.asked) {
      const list = data.callings.callings;
      const c = list.find((x) => x.id === calling) ?? list[Number(now().profile.grade ?? 0) % list.length];
      if (now().calling().id !== c.id) await io.send({ type: 'tap', target: { person: `npc:${c.person}` } });
      await wait(12, () => now().action()?.act === 'calling' && !hero().route);
      await io.send({ type: 'hands', id: now().action()?.id ?? null });
      await wait(1);
      continue;
    }
    // The star of the next step, and the button there.
    if (await slips?.star(turn)) continue;
    const list = storyStars({ data, profile: now().profile, state: S(), session: now(), mapData: now().map, groundY: () => 0, top: (id) => (E(id) ? 3 : null) })
      // This child stays in the village: the boat of the second story waits (tests/lang-lieu.test.js goes with it).
      .filter((m) => !days || m.who !== 'lang-lieu-boat');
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
      await wait(120, () => !hero().route || Boolean(now().screen));
    }
    if (free() && now().action()) await io.send({ type: 'hands', id: now().action().id });
    await wait(8, () => Boolean(now().screen) || Boolean(E('raid') && !E('raid').raid.result) || Boolean(trial('share')));
  }
  return { ok: false, parts, said, session: now(), since };
}
