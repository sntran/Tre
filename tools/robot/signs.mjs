// The child who follows the signs (#210): it touches the thing in the red circle first, each time, and then
// it presses the big button. It never counts and it never thinks. The robots before it pressed what the big
// button offers, and no robot touched what the red circle marks: so no test found that the circle marked the
// plank that did not fit, while the button offered another one.
//
// The laws:
//   failed    no circle marks a thing that failed at this place (the thing itself, or one of the same length);
//   agree     when a circle and an act of the big button show at the same time, the button is for the circle;
//   finish    a child who only follows the circles and the button ends the work.
//   node tools/robot/signs.mjs [--works bridge,ferry] [--grades 0,1,2] [--seeds 7] [--minutes 20] [--log]
import { runHeadless, data } from '../../tests/story-run.js';
import { STEP } from '../../src/core/story.js';
import { getEntity, query } from '../../src/core/world/state.js';
import { storyStars } from '../../src/core/stars.js';
import { createRng } from '../../src/core/rng.js';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const vi = JSON.parse(readFileSync(new URL('../../i18n/vi.json', import.meta.url), 'utf8'));
const seen = { 'intro.seen': true, 'prologue.started': true };
// A practice is done after its first whole work.
const visit = (practice) => ({ practice, done: (s, heard) => (s.profile.practice?.[practice]?.sets ?? 0) > 0 || heard.some((e) => e.type === 'trial' && e.done) });
const small = (id, at) => ({ at, clock: 540, steps: [{ do: { type: 'event', id } }, { wait: 0.5 }, { press: { entity: `event:${id}` } }], done: (s, heard) => heard.some((e) => e.type === 'eventDone' && e.id === id) || Boolean(getEntity(s.state, `zone:trial-event-${id}`)?.zone.done) });

// Each work and each side work: where the child stands when it starts, and when it is done.
// The things of the works at a mat.
export const MAT = /^(goi-banh|noi-banh|cat-banh|tet|chon-gao|lang-khach|giac-mo|ngu-lai|banh-dau|gia-banh|dang-banh|gieo-thoc):/;

export const WORKS = {
  'goi-banh': visit('goi-banh'),
  'noi-banh': visit('noi-banh'),
  'cat-banh': visit('cat-banh'),
  'chon-gao': visit('chon-gao'),
  // The whole evening of Tết (#223). answer: bà asks after each part, and this child goes on.
  tet: { practice: 'tet', answer: 0, done: (s) => Boolean(s.profile.tet?.tet?.done) },
  bridge: { at: ['phu-dong', 46, 61], clock: 540, flags: { 'trial.fisher.done': true }, done: (s, heard) => heard.some((e) => e.type === 'solid') },
  ferry: { at: ['phu-dong', 3, 62], clock: 13660, steps: [{ do: { type: 'puzzle', id: 'ferry' } }], done: (s) => Boolean(s.puzzles?.state().ferry?.solved) },
  pots: { at: ['phu-dong', 42, 28], clock: 13660, flags: { 'trial.healer.done': true }, steps: [{ do: { type: 'puzzle', id: 'pots' } }], done: (s) => Boolean(s.puzzles?.state().pots?.solved) },
  cart: small('cart', ['phu-dong', 14.5, 80.5]),
  duck: small('duck', ['phu-dong', 22.5, 28.5]),
  flood: small('flood', ['phu-dong', 57.5, 85.5]),
  loco: visit('nhay-lo-co'),
  rope: visit('nhay-day'),
  ducks: visit('cho-vit-an'),
  traps: visit('dat-lo'),
  planting: visit('cay-lua'),
  drum: visit('mua-trong'),
  scholar: visit('bo-que'),
  smith: visit('ren-sat'),
  fisher: visit('cam-coc'),
  healer: visit('hai-thuoc'),
  woodcutter: visit('chat-tre'),
  horse: { at: ['phu-dong', 53, 45], clock: 540, items: { iron: 6 }, flags: { 'trial.smith.done': true, 'giong.messenger': true, 'giong.spoke': true }, steps: [{ press: { entity: 'npc:smith' } }], done: (s, heard) => heard.some((e) => e.type === 'trial' && e.done && e.id === 'zone:trial-horse') },
  staffs: { at: ['phu-dong', 48, 8], clock: 540, flags: { 'trial.woodcutter.done': true, 'giong.grown': true, 'soldier1.won': true, 'soldier2.won': true }, steps: [{ press: { entity: 'npc:woodcutter' } }], done: (s, heard) => heard.some((e) => e.type === 'trial' && e.done && e.id === 'zone:trial-staffs') },
};

// The works of the second story (#225) start from their scene in tests/stories, and end with a flag.
export const SCENES = { 'lang-dream': 'lang.dream', 'lang-first': 'lang.first', 'lang-pound': 'lang.round', 'lang-offer': 'lang.choice', 'lang-seed': 'lang.seed', 'lang-tet': 'lang.end' };
// The steps after those of the scene, to the start of the work.
const START = { 'lang-seed': [{ press: { entity: 'lang:lua' } }, { wait: 1 }] };
const sceneOf = (name) => {
  const story = JSON.parse(readFileSync(new URL(`../../tests/stories/${name}.json`, import.meta.url), 'utf8'));
  story.steps = [...story.steps, ...(START[name] ?? [])];
  return { scene: story, steps: story.steps, done: (s) => Boolean(s.profile.flags[SCENES[name]]) };
};
export const workOf = (name) => WORKS[name] ?? sceneOf(name);

// The place of a thing in a work, as a word: a plank after the same planks of the same gap is at the same place.
const placeOf = (state, zone, id) => {
  const z = getEntity(state, `zone:${zone}`)?.zone;
  if (!z) return null;
  const before = z.rule === 'span' ? z.items.filter((x) => x !== id).reduce((a, x) => a + (getEntity(state, x)?.item.size ?? 0), 0) : 0;
  return `${zone}:${z.round ?? 0}:${before}`;
};

// touch: false is the masher (#215, tools/robot/masher.mjs): it touches nothing but one of two plots, where the touch
// is the work and the button has no picture.
export async function playSigns(work, grade, { seed = 7, minutes = 20, log = null, steps = null, probe = null, clock = null, touch = true } = {}) {
  const def = workOf(work);
  const story = {
    name: `signs-${work}`,
    profile: def.scene ? { ...def.scene.profile, grade, seed } : { name: 'An', grade, lang: 'vi', seed, flags: { ...seen, ...def.flags }, ...(def.items ? { items: def.items } : {}) },
    ...(def.practice ? { practice: def.practice } : def.scene ? { map: def.scene.map, clock: clock ?? def.scene.clock, at: def.scene.at } : { clock: clock ?? def.clock, at: def.at }),
    steps: steps ?? def.steps ?? [],
  };
  let s = null;
  const heard = [];
  let circle = [];
  const findings = new Map();
  const say = (t) => log?.(`${(s?.state.tick * STEP || 0).toFixed(1).padStart(6)} ${t}`);
  const find = (law, detail) => {
    const key = `${law}: ${detail}`;
    if (!findings.has(key)) say(`** ${key}`);
    findings.set(key, (findings.get(key) ?? 0) + 1);
  };
  // The things that failed: 'place' > the lengths that did not go there.
  const failed = new Map();
  let lifted = null;
  const lengthOf = (id) => getEntity(s.state, id)?.item?.size ?? null;
  const fail = (zone, id) => {
    const at = placeOf(s.state, zone, id);
    if (at === null) return;
    if (!failed.has(at)) failed.set(at, new Set());
    failed.get(at).add(lengthOf(id));
  };
  const checkCircle = () => {
    for (const id of circle) {
      const e = getEntity(s.state, id);
      if (!e?.item) continue;
      // The thing on the gap that the voice asks to lift is no choice of a new thing.
      const task = getEntity(s.state, `zone:${e.item.task}`)?.zone;
      if (!task || e.item.zone === task.id) continue;
      if (failed.get(placeOf(s.state, task.id, null))?.has(e.item.size)) find('failed', `the circle marks ${id.replace(/:\d+$/, '')} of ${e.item.size} again`);
    }
  };
  const listen = (e) => {
    heard.push(e);
    if (e.type === 'cue') {
      circle = [...e.ids];
      say(`   circle ${circle.join(' ') || '-'}`);
      checkCircle();
    }
    if (e.type === 'open') say(`   "${(vi[e.textKey] ?? e.textKey ?? e.screen ?? '').slice(0, 90)}" ${e.params?.n?.key ?? ''}`);
    // A plank that is too long, a plank that floats back, and a plank that leaves a rest that nothing fits.
    if (e.type === 'long' || e.type === 'stuck') fail(e.id.replace(/^zone:/, ''), e.item);
    if (e.type === 'pick' && lifted) lifted = null;
  };
  const failures = await runHeadless(story, { onSession: (x) => { s = x; x.listen(listen); } });
  const stats = { work, grade, seed, done: false, touches: 0, presses: 0, rounds: {}, seconds: 0, failures: failures.map((f) => f.message) };
  const random = createRng(`signs:${work}:${grade}:${seed}`);
  const t0 = s.state.tick;
  const hero = () => getEntity(s.state, 'hero');
  const step = () => {
    s.step();
    s.events();
  };
  const over = () => def.done(s, heard);
  const run = (sec, until = null) => {
    for (let i = 0; i < sec / STEP && !over(); i++) {
      step();
      if (until?.()) return;
    }
  };
  // The law of the touch goes on also when the work is over in the middle of it: with no step, no touch can answer.
  const runOn = (sec, until = null) => {
    for (let i = 0; i < sec / STEP; i++) {
      step();
      if (until?.()) return;
    }
  };
  const targetOf = (id) => {
    const e = getEntity(s.state, id);
    if (!e || e.hidden) return null;
    // A thing on the mat of a work (#219).
    const spots = s.workTargets();
    const mat = MAT.test(id) || e.mark ? spots.find((q) => id.endsWith(`:${q.id}`)) ?? spots.map((q) => ({ id: q.id, d: Math.hypot(q.at.x - e.position.x, q.at.z - e.position.z) })).sort((a, b) => a.d - b.d)[0] : null;
    if (mat) return { work: mat.id, at: { x: e.position.x, z: e.position.z } };
    if (e.item) return e.item.held ? null : { thing: id };
    if (e.person) return { person: id };
    if (e.guess) return { guess: { zone: e.guess.zone, n: e.guess.n } };
    if (e.follow) return { pet: id };
    if (e.plotPart) return { plotStake: { id, plot: e.plotPart.plot, which: e.plotPart.which } };
    if (e.hamletTap) return { hamlet: { ...e.hamletTap, id } };
    const r = e.zone?.rect;
    const at = r ? { x: (r.x0 + r.x1) / 2, z: (r.z0 + r.z1) / 2 } : e.zone && e.zone.rule !== 'span' ? { x: e.zone.x ?? e.position.x, z: e.zone.z ?? e.position.z } : e.position;
    return at ? { ground: { x: at.x / 2, y: at.z / 2, h: (e.position?.y ?? 0) / 2, thing: false, object: null } } : null;
  };
  let quiet = 0;
  let touched = '';
  let touchedAt = 0;
  while (!over() && (s.state.tick - t0) * STEP < minutes * 60) {
    if (s.screen) {
      const last = heard.findLast((e) => e.type === 'open');
      const n = last?.choices?.length ?? 0;
      if (s.screen === 'dialogue' && n) s.command({ type: 'choose', n: def.answer ?? Math.floor(random.next() * n) });
      else s.command({ type: s.screen === 'dialogue' || s.screen === 'say' ? 'next' : s.screen === 'storyEnd' ? 'closed' : 'close' });
      run(0.5);
      continue;
    }
    if (s.busy) {
      run(0.5);
      continue;
    }
    // 1. The thing in the red circle.
    // A touch that gave no act: the child looks for some seconds before the same touch again.
    const fresh = circle.filter((x) => targetOf(x) && !(x === touched && (s.state.tick - touchedAt) * STEP < 5));
    // The choice of one of two plots is a touch: after some seconds with no picture on the button, the masher
    // touches one of the two circles.
    const pick = !touch && quiet >= 5 && fresh.every((x) => x.startsWith('pstake:')) ? fresh[seed % Math.max(1, fresh.length)] : undefined;
    const id = touch ? fresh[0] : pick;
    // The law of the touch (tools/robot/touch.mjs) touches the things of the work from strange places first.
    if (probe?.({ s, circle: () => circle, heard, targetOf, run: runOn, isFor, say })) continue;
    if (id) {
      touched = id;
      touchedAt = s.state.tick;
      stats.touches += 1;
      say(`touch ${id}${lengthOf(id) ? ` (${lengthOf(id)})` : ''}`);
      const target = targetOf(id);
      const pet = target.pet ? { type: 'pet', id } : { type: 'tap', target };
      const marked = [...circle];
      s.command(pet);
      s.events();
      run(0.4);
      run(12, () => !hero().route && !s.busy);
      run(0.7);
      if (s.screen || s.busy || over() || stickUp()) continue; // the touch did the act
      const a = s.action();
      if (a) {
        touched = '';
        // A touch can do the act itself (a drum): the circle is on the next thing then.
        // At a mat the touch on the circle does the act (#232): the circle of before is over, and the button is for what comes next.
        if (circle.length || !target.work || s.workSits?.() !== true) checkAgree(a, circle.length ? circle : marked);
        press(a);
      }
      quiet = 0;
      continue;
    }
    // The stick is up in the hand and waits for the jump (the drum): the child waits too.
    if (stickUp()) {
      run(0.3);
      continue;
    }
    // 2. The big button. The ride and the look are no work: with nothing else, the child follows the star.
    const a = s.action();
    if (a && !['ride', 'ride-off', 'look'].includes(a.act)) {
      touched = '';
      press(a);
      quiet = 0;
      continue;
    }
    // 3. Nothing shows: the child waits, and then it goes to the star, or to the person who stands nearest.
    run(1);
    quiet += 1;
    if (quiet >= 12) {
      quiet = 0;
      if (a?.act === 'ride-off') {
        press(a); // on Nghé beside the work: the child gets off
        continue;
      }
      const h = hero().position;
      const list = storyStars({ data, profile: s.profile, state: s.state, session: s, mapData: s.map, groundY: () => 0, top: (id) => (getEntity(s.state, id) ? 3 : null) });
      const star = list.find((m) => m.main) ?? list[0];
      if (star && Math.hypot(star.x * 2 - h.x, star.y * 2 - h.z) > 8) {
        say(`star ${star.who ?? star.thing}`);
        stats.stars = (stats.stars ?? 0) + 1;
        s.command({ type: 'tap', target: { ground: { x: star.x, y: star.y, h: star.h ?? 3, thing: false, object: null, goal: true } } });
        run(40, () => !hero().route && !s.busy);
        continue;
      }
      const kids = query(s.state, 'folkChild', 'position').filter((e) => /^npc:/.test(e.id)).map((e) => ({ entity: e.id, x: e.position.x / 2, y: e.position.z / 2 }));
      const p = [...s.persons(), ...kids].map((q) => ({ ...q, d: Math.hypot(q.x * 2 - h.x, q.y * 2 - h.z) })).sort((x, y) => x.d - y.d)[0];
      if (p && p.d < 60) {
        say(`person ${p.entity}`);
        stats.persons = (stats.persons ?? 0) + 1;
        s.command({ type: 'tap', target: { person: p.entity } });
        run(6);
      }
    }
  }
  function stickUp() {
    return query(s.state, 'zone').some((z) => z.zone.trial === 'drum' && z.zone.round?.stick !== undefined);
  }
  function press(a) {
    stats.presses += 1;
    // The presses of each round of an activity of Xóm Ruộng (#214: no round has more than 25).
    const z = query(s.state, 'zone').find((q) => q.zone.rule === 'trial' && !q.zone.done && Number.isInteger(q.zone.round?.index))?.zone;
    if (z) stats.rounds[`${z.trial} ${z.round.index + 1}`] = (stats.rounds[`${z.trial} ${z.round.index + 1}`] ?? 0) + 1;
    say(`press ${a.act} ${a.target ?? ''}${lengthOf(a.target) ? ` (${lengthOf(a.target)})` : ''}`);
    if (a.hold) {
      s.command({ type: 'hold', on: true, id: a.id });
      run(0.3 + random.next() * 2.6);
      s.command({ type: 'hold', on: false });
    } else s.command({ type: 'hands', id: a.id });
    s.events();
    run(0.5);
    run(12, () => !hero().route && !s.busy);
    run(1.2);
  }
  // The act of the button is for a thing in the circle: the thing itself, one of its length, or its place.
  function checkAgree(a, marked) {
    if (!isFor(a, marked)) find('agree', `the circle marks ${marked[0]}, and the button is for ${a.act} ${a.target}`);
  }
  function isFor(a, marked) {
    // At a mat, a press with no choice only asks the question again (#232): it works at nothing, so it is against no circle.
    if (a.act === 'ask') return true;
    if (!a.target || marked.some((m) => (a.keys ?? [a.target]).includes(m))) return true;
    const e = getEntity(s.state, a.target);
    // The place of a thing: its zone, or the zone that it stands on (the basket, the hearth).
    const zone = (x) => {
      const o = getEntity(s.state, x);
      const on = (z) => z.zone.rect && o.position && o.position.x >= z.zone.rect.x0 && o.position.x <= z.zone.rect.x1 && o.position.z >= z.zone.rect.z0 && o.position.z <= z.zone.rect.z1;
      return o?.item?.zone ?? o?.zone?.id ?? (o ? query(s.state, 'zone').find(on)?.zone.id : null);
    };
    return marked.some((m) => {
      const o = getEntity(s.state, m);
      if (!o) return true;
      if (o.item && e?.item) return o.item.kind === e.item.kind && o.item.size === e.item.size && o.item.zone === e.item.zone;
      return zone(m) && zone(m) === zone(a.target);
    });
  }
  stats.done = over();
  stats.seconds = Math.round((s.state.tick - t0) * STEP);
  if (!stats.done) find('finish', `the work is open after ${stats.touches} touches and ${stats.presses} presses`);
  return { ...stats, findings: [...findings.entries()].map(([k, n]) => `${k}${n > 1 ? ` (${n} times)` : ''}`), lines: heard.filter((e) => e.type === 'open').map((e) => e.textKey), session: s, heard };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const opt = (name, value) => (args.includes(`--${name}`) ? args[args.indexOf(`--${name}`) + 1] : value);
  const works = opt('works', Object.keys(WORKS).join()).split(',');
  const grades = opt('grades', '0,1,2,3,4,5').split(',').map(Number);
  const seeds = opt('seeds', '7').split(',').map(Number);
  for (const work of works) for (const grade of grades) for (const seed of seeds) {
    const r = await playSigns(work, grade, { seed, minutes: Number(opt('minutes', 20)), log: args.includes('--log') ? console.log : null }).catch((e) => ({ done: false, touches: 0, presses: 0, seconds: 0, findings: [`crash: ${e.stack?.slice(0, 300)}`], failures: [] }));
    console.log(`${work.padEnd(11)} grade ${grade || 'K'}  seed ${seed}  ${r.done ? 'done' : 'OPEN'}  touches ${String(r.touches).padStart(3)}  presses ${String(r.presses).padStart(3)}  ${String(r.seconds).padStart(4)} s${Object.keys(r.rounds ?? {}).length ? `  rounds ${Object.values(r.rounds).join(' ')}` : ''}${r.findings.length || r.failures.length ? `\n    ${[...r.findings, ...r.failures].join('\n    ')}` : ''}`);
  }
}
