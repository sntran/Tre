// The law of the asked touch (#208): when a line in the box asks the child to touch a thing, one touch on
// that thing closes the line. The child of the whole era (tests/era.js) touches it at once, as the four
// children did ("He said touch, I touch, touch, touch, and nothing! Why?").
// tests/touch208.test.js keeps the lists whole: each line that asks for a touch has its things in its data.
import { readFileSync } from 'node:fs';
import { tapTarget, sessionScreen, viewCamera, LIFT } from '../../src/world/hit.js';
import { getEntity, query } from '../../src/core/world/state.js';
import { STEP } from '../../src/core/story.js';
import { fileURLToPath } from 'node:url';
import { playSigns, WORKS, MAT } from './signs.mjs';
import { runHeadless } from '../../tests/story-run.js';

const vi = JSON.parse(readFileSync(new URL('../../i18n/vi.json', import.meta.url), 'utf8'));
// The words that ask for a touch, in the two languages.
export const ASKS = { vi: /chạm vào|\bchọn\b/i, en: /\b(tap|touch)\b/i };
// Lines with "chọn" that praise or tell, and ask for nothing (the king chooses a son, #224).
export const PRAISE = ['dlg.healer.trial.done.n1', 'dlg.healer.trial.done.doses', 'dlg.healer.trial.done.fraction', 'dlg.lang.king.n2', 'dlg.lang.king.n4', 'dlg.lang.house.n3', 'note.lang.rice', 'lang.king.good.0',
  // The third story: Sò guesses himself, and An Tiêm praises (#244 to #246).
  'mai.rice.guess.so', 'mai.seeds.guess.so', 'mai.vine.triple.right'];
// A line about a later touch ("Xong thì cháu chạm vào bà", "Khi lính giơ đuốc, cháu chạm vào cổng").
export const LATER = /^(Xong|Đủ|Khi) |\. (Xong|Đủ|Khi) /;

// The lines that are not in the data of a talk. world: a line in a bubble, while the world goes on, so
// that a touch acts at once. box: a line in the box; the session gives its things (say in
// src/core/session.js). page: a line on a page or a sheet of its own, where the things to touch are.
export const TOUCH = {
  'calling.row': 'box',
  'mentor.nghe.ride': 'world',
  'lang.rice.sort.help': 'world',
  'lang.rice.count.ask': 'world',
  'lang.rice.enough': 'world',
  'lang.rice.choose.ask': 'world',
  'lang.rice.choose.touch': 'world',
  'lang.rice.choose.again': 'world',
  'raid.tool.gate': 'box',
  'raid.tool.gate.s1': 'box',
  'raid.tool.helpers': 'box',
  'raid.tool.nghe': 'box',
  'raid.tool.nghe.s1': 'box',
  'horse.step.bellows': 'world',
  'horse.step.bellows.word': 'world',
  'raid.bamboo.again': 'world',
  'raid.gate.burn': 'world',
  'event.duck.all': 'world',
  'smith.guess.ask': 'world',
  'mentor.woodcutter.erase': 'world',
  'woodcutter.tap': 'world',
  'scholar.desk.tap': 'world',
  'mentor.fisher.tight': 'world',
  'mentor.healer.give': 'world',
  'mentor.healer.next': 'world',
  'mentor.nghe.bridge.guess': 'world',
  'riddle.how.animal': 'world',
  'riddle.how.tree': 'world',
  'riddle.how.thing': 'world',
  'puzzle.ferry.how': 'world',
  'hint.shape.sides': 'page',
  'dlg.healer.trial.n5': 'box', // its things are in the talk (names)
  'mentor.bridge.rest': 'world',
  'mentor.nghe.bridge.rest': 'world',
  'mentor.bridge.enough': 'world',
  'mentor.nghe.bridge.enough': 'world',
  'puzzle.ferry.light': 'world',
  'tet.cat.give.grandma': 'world',
  'tet.cat.touch': 'world',
  'lang.cat.touch': 'world',
  'lang.cat.give.king': 'world',
  'lang.first.why.help': 'world',
  // The works of the third story: a person says it in a bubble, and the thing takes the touch at once (#243 to #248).
  'mai.tube.see': 'world',
  'mai.tube.see.help': 'world',
  'mai.water.gone': 'world',
  'mai.field.guess.how': 'world',
  'mai.vine.flag.how': 'world',
  'mai.vine.ask.next': 'world',
  'mai.vine.ask.bead': 'world',
  'mai.sail.touch': 'world',
  'mai.trade.ask.want': 'world',
  'practice.read': 'page',
  'practice.mixed': 'page',
  'prob.cards': 'page',
  'hint.cards.add': 'page',
  'calling.title': 'page',
  'calling.note': 'page',
  'calling.choose': 'page',
  'ui.help.star': 'page',
  'ui.help.tap': 'page',
};

// Does this line of the box ask for a touch?
export const asksTouch = (key) => ASKS.vi.test(vi[key] ?? '') && !PRAISE.includes(key);

// A tap of a finger on a thing that the box names: the command, or null when no thing takes the finger.
// ids: the things of the last event "names"; marks: the line is about the stars and the ground.
export function touchOf(session, ids, { marks = false, az = Math.PI / 4 } = {}) {
  const hero = getEntity(session.state, 'hero');
  const list = marks ? [hero] : ids.map((id) => getEntity(session.state, id)).filter((e) => e?.position);
  for (const e of list) {
    const r = e.zone?.rect;
    const at = r ? { x: (r.x0 + r.x1) / 4, y: (e.zone.y ?? e.position.y ?? 0) / 2, z: (r.z0 + r.z1) / 4 } : { x: e.position.x / 2, y: (e.position.y ?? 0) / 2, z: e.position.z / 2 };
    const cam = viewCamera({ focus: { ...at, y: at.y + LIFT }, az, width: 390, height: 844 });
    const w = sessionScreen(session, cam);
    // The finger comes down a little over the foot of the thing, and then around it.
    for (const [dx, dy, dz] of [[0, 0.5, 0], [0, 0.1, 0], [0, 1.2, 0], [0.5, 0.1, 0], [-0.5, 0.1, 0], [0, 0.1, 0.5], [0, 0.1, -0.5], [1.5, 0, 1.5]]) {
      const target = tapTarget(cam.project(at.x + dx, at.y + dy, at.z + dz), w);
      if (target && session.touches(target)) return target.pet ? { type: 'pet', id: target.pet } : { type: 'tap', target };
    }
  }
  return null;
}

// The law of the walk (#211): a touch on a thing that has a red circle, or that a line names, starts a walk from
// each place where the hero can stand, and at its end the big button acts on that thing. The places: beside the
// work, in the boat of the ferry, one cell of each kind of ground (the stones of the ford, the shallow water, the
// stairs, a paddy, a yard), and between two people; on foot and on Nghé.
const AROUND = 34; // cells around the work
const WALK_MOST = 60; // seconds
export function strangePlaces(s) {
  const h = getEntity(s.state, 'hero').position;
  const map = s.tileMap;
  const c = { x: Math.floor(h.x / 2), y: Math.floor(h.z / 2) };
  const out = new Map();
  const add = (name, x, z) => { if (!out.has(name)) out.set(name, { x, z }); };
  const boat = getEntity(s.state, 'ferry:pz') ?? query(s.state, 'ferry', 'position').sort((a, b) => Math.hypot(a.position.x - h.x, a.position.z - h.z) - Math.hypot(b.position.x - h.x, b.position.z - h.z))[0];
  if (boat && Math.hypot(boat.position.x - h.x, boat.position.z - h.z) < 160) add('the boat', boat.position.x, boat.position.z);
  for (let r = 2; r <= AROUND; r++) for (let y = c.y - r; y <= c.y + r; y++) for (let x = c.x - r; x <= c.x + r; x++) {
    if (Math.max(Math.abs(x - c.x), Math.abs(y - c.y)) !== r || !map.inside(x, y) || !map.walkable(x, y)) continue;
    add(`the ${map.groundAt(x, y)}`, x * 2 + 1, y * 2 + 1);
    const step = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => map.walkable(x + dx, y + dy) && (map.heightAt?.(x + dx, y + dy) ?? 0) !== (map.heightAt?.(x, y) ?? 0));
    if (step) add('the stairs', x * 2 + 1, y * 2 + 1);
  }
  const people = query(s.state, 'person', 'position').filter((e) => !e.hidden).map((e) => e.position);
  let pair = null;
  for (const a of people) for (const b of people) {
    const d = Math.hypot(a.x - b.x, a.z - b.z);
    if (a !== b && d > 1 && d < 14 && (!pair || d < pair.d) && Math.hypot(a.x - h.x, a.z - h.z) < 2 * AROUND) pair = { d, x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 };
  }
  if (pair) add('between two people', pair.x, pair.z);
  return out;
}

const kindOfThing = (s, id) => { const e = getEntity(s.state, id); return e?.item ? `${e.item.kind}@${e.item.zone}` : id; };

// Play a work with the child who follows the signs, and before the first touch of each kind of thing touch it
// from each strange place. Returns the places, the count of the touches, and what the law found.
export async function playTouches(work, grade, { seed = 7, minutes = 20, log = null, most = 3, only = null } = {}) {
  const done = new Set();
  const places = new Set();
  const found = [];
  let touches = 0;
  let whole = 0; // the things with a touch from every place (the work can go on after the first touch)
  const probe = ({ s, circle, heard, targetOf, run, isFor, say }) => {
    // What the child can want to touch now: the thing in the circle, the things that the last line named, and the thing
    // on the picture of the big button.
    const names = heard.findLast((e) => e.type === 'names')?.ids ?? [];
    const act = s.action();
    const mine = act?.target && !['ride', 'ride-off', 'look', 'sleep'].includes(act.act) && act.target !== 'hero' ? act.target : null;
    const wants = () => [...new Set([...circle(), ...names, mine])].filter(Boolean);
    // At the mat of a work (#227) a touch chooses a thing, and a second touch on it does its act. The spot of a thing: the
    // place that a finger can touch now, or null (the pot after its fire is lit has none).
    const spotAt = (x) => {
      const e = getEntity(s.state, x);
      if (!MAT.test(x) || !e?.position) return null;
      return s.workTargets().find((q) => x.endsWith(`:${q.id}`)) ?? s.workTargets().find((q) => Math.hypot(q.at.x - e.position.x, q.at.z - e.position.z) < q.r) ?? null;
    };
    const canTouch = (x) => Boolean(targetOf(x)) && (!MAT.test(x) || Boolean(spotAt(x)));
    const stateOf = (x) => s.workState(x.split(':')[0]);
    const id = wants().find((x) => canTouch(x) && !done.has(kindOfThing(s, x)));
    if (!id || whole >= most || s.screen || s.busy) return false;
    done.add(kindOfThing(s, id));
    const h = getEntity(s.state, 'hero');
    const nghe = getEntity(s.state, 'friend:nghe');
    const back = { ...h.position };
    const hour = s.state.clock.minutes;
    // A box with a line of a person: the child reads on. A box with two answers (the evening at Lang Liêu, #237): the last
    // one, "later", because the law goes on with the next place.
    const talkOff = () => {
      for (let i = 0; i < 12 && ['say', 'dialogue'].includes(s.screen); i++) {
        const open = heard.findLast((e) => e.type === 'open');
        const n = open?.choices?.length ?? 0;
        // At the end of a practice the last answer leaves the village, and the clock stands still: there the child stays.
        s.command(n ? { type: 'choose', n: /\.practice\.end\./.test(open.textKey) ? 0 : n - 1 } : { type: 'next' });
        run(0.5);
      }
    };
    const spots = strangePlaces(s);
    // A child of a folk game: in the game a touch is a jump, so the hero goes away first, and the game ends.
    if (getEntity(s.state, id)?.folkChild) {
      const away = [...spots.values()].sort((a, b) => Math.hypot(b.x - h.position.x, b.z - h.position.z) - Math.hypot(a.x - h.position.x, a.z - h.position.z))[0];
      for (let i = 0; i < 6; i++) { run(0.5); talkOff(); }
      Object.assign(h.position, away);
      run(20, () => heard.slice(-20).some((e) => /\.leave$/.test(e.textKey ?? '')));
    }
    for (const [name, at] of spots) {
      if (only && !only.includes(name)) continue;
      for (const ride of nghe && !nghe.hidden && !h.hands?.holds && !h.riding ? [false, true] : [false]) {
        if (!wants().includes(id) || !canTouch(id)) return true; // the work went on
        const where = `${name}${ride ? ', on Nghé' : ''}`;
        delete h.route;
        Object.assign(h.position, at);
        if (ride) {
          Object.assign(nghe.position, at);
          h.riding = nghe.id;
        }
        run(0.3);
        talkOff();
        const from = { ...h.position };
        const lines = heard.length;
        places.add(where);
        touches += 1;
        say(`law ${where}: touch ${id}`);
        const target = targetOf(id);
        if (!target || !canTouch(id)) return true;
        // The second touch on the chosen thing: its act comes, so something happens in the world or in the voice.
        const second = Boolean(spotAt(id)) && stateOf(id)?.chosen === spotAt(id).id;
        const before = spotAt(id) ? JSON.stringify(stateOf(id)) : '';
        s.command(target.pet ? { type: 'pet', id } : { type: 'tap', target });
        run(1.2);
        // The end of the walk: the hero stands still for a moment (he goes around a table in two ways), and then the
        // button has three seconds, because a person can end a move there.
        let still = 0;
        run(WALK_MOST, () => { still = !h.route && !s.busy && !h.jump && (h.motion?.speed ?? 0) < 0.2 ? still + STEP : 0; return still > 0.8 || s.screen === 'dialogue'; });
        run(3, () => s.action());
        run(0.2);
        talkOff();
        const a = s.action();
        const went = Math.hypot(h.position.x - from.x, h.position.z - from.z) > 0.5;
        const far = (x) => { const p = getEntity(s.state, x).position; return Math.hypot(p.x - h.position.x, p.z - h.position.z); };
        const here = wants().includes(id) && canTouch(id) && !s.screen && !s.busy;
        // The touch on a place with empty hands (a gap, a mat, the ring of the next stake) fetches a thing of the same
        // work for it, and the touch on a thing of a game starts the game.
        const place = (targetOf(id)?.ground && !h.hands?.holds && a?.act === 'pick') || (/^pz:(well|jar)$/.test(id) && a?.act === 'take' && String(a.target).startsWith('pz:pot:'));
        const game = id.startsWith('folk:') && a?.act === 'play';
        // The dip of the iron is the act on the trough.
        const dip = id === 'zone:trough' && a?.act === 'quench';
        // The teacher of grade 3 says "take a band first" (#209): with no band in the row and nothing in the hands, the
        // touch on the mat ends at the basket of the bands.
        const band = id === 'zone:mat' && !h.hands?.holds && a?.target === 'zone:bandrow' && !getEntity(s.state, 'zone:bandrow').zone.items.length;
        const answered = before && (heard.length > lines || JSON.stringify(stateOf(id)) !== before);
        // A touch that is an act by itself (a grain that lies in its row, the bowl, #224) chooses nothing: it must answer. A
        // touch on a grain of a row chooses the sack of the row.
        // The person of the mat says the question again, and the next time the help (#232).
        const host = Boolean(target.person) && Boolean(h.sits) && heard.length > lines;
        const did = host || answered && (second || !stateOf(id)?.chosen || stateOf(id).chosen === spotAt(id)?.id);
        if (here && !place && !game && !dip && !band && !did && !(a && isFor(a, [id]))) found.push(`${work} ${grade || 'K'}: from ${where}, the touch on ${id} ends with ${a ? `${a.act} ${a.target}` : 'no act'}${went ? '' : ', and no walk'}, ${far(id).toFixed(0)} half blocks away`);
        if (h.riding) delete h.riding;
        if (heard.length === lines && !went && here && !a) say('   nothing at all');
      }
    }
    whole += 1;
    Object.assign(h.position, back);
    // The hour of before: the law is long, and an event of the day goes at night.
    s.state.clock.minutes = hour;
    run(0.3);
    return true;
  };
  const r = await playSigns(work, grade, { seed, minutes, log, probe });
  return { work, grade, touches, places: [...places], things: [...done], done: r.done, findings: [...found, ...(r.done ? [] : [`${work} ${grade || 'K'}: the work is open at the end`])] };
}

// A touch on the face of each person of the village ends at the talk, on foot and on Nghé (#211).
export async function playFaces(grade, { seed = 7, log = null, from = [[8, 6], [-14, 5]] } = {}) {
  let s = null;
  await runHeadless({ name: 'faces', profile: { name: 'An', grade, lang: 'vi', seed, flags: { 'intro.seen': true, 'prologue.started': true } }, clock: 540, at: ['phu-dong', 41, 30], steps: [{ wait: 1 }] }, { onSession: (x) => { s = x; } });
  const run = (sec, until = null) => { for (let i = 0; i < sec / STEP; i++) { if (s.screen) s.command({ type: ['dialogue', 'say'].includes(s.screen) ? 'next' : s.screen === 'storyEnd' ? 'closed' : 'close' }); s.step(); s.events(); if (until?.()) return; } };
  const h = getEntity(s.state, 'hero');
  const nghe = getEntity(s.state, 'friend:nghe');
  const found = [];
  let touches = 0;
  for (const p of s.persons().filter((q) => ['npc', 'puzzle', 'event'].includes(q.kind))) for (const ride of [false, true]) for (const [dx, dz] of from) {
    const e = getEntity(s.state, p.entity);
    if (!e || e.hidden) continue;
    const near = [];
    for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) {
      const q = { x: Math.floor(e.position.x / 2) + dx + x, y: Math.floor(e.position.z / 2) + dz + y };
      if (s.tileMap.inside(q.x, q.y) && s.tileMap.walkable(q.x, q.y)) near.push({ ...q, d: Math.hypot(x, y) });
    }
    if (!near.length) continue;
    const c = near.sort((a, b) => a.d - b.d)[0];
    delete h.route;
    delete h.riding;
    Object.assign(h.position, { x: c.x * 2 + 1, z: c.y * 2 + 1 });
    Object.assign(nghe.position, h.position);
    if (ride) h.riding = nghe.id;
    run(0.4);
    touches += 1;
    s.command({ type: 'tap', target: { person: p.entity } });
    run(0.6);
    if (h.route && s.action()?.act?.startsWith('ride')) found.push(`${grade || 'K'}: ${p.entity}${ride ? ', on Nghé' : ''}: the button is ${s.action().act} during the walk`);
    // The child follows a person who walks on (meetPerson): the walk is over when no new leg starts (#236: the healer was on
    // the way to the well).
    let still = 0;
    run(40, () => { still = h.route ? 0 : still + 1; return still * STEP >= 1; });
    const a = s.action();
    if (!a || a.target !== p.entity) found.push(`${grade || 'K'}: ${p.entity}${ride ? ', on Nghé' : ''}: the walk ends with ${a ? `${a.act} ${a.target}` : 'no act'}, ${Math.hypot(e.position.x - h.position.x, e.position.z - h.position.z).toFixed(1)} half blocks away`);
  }
  return { grade, touches, findings: found };
}

// node tools/robot/touch.mjs [--works bridge,ferry] [--grades 0,1,2] [--faces] [--log]
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const opt = (name, value) => (args.includes(`--${name}`) ? args[args.indexOf(`--${name}`) + 1] : value);
  const grades = opt('grades', '0,1,2,3,4,5').split(',').map(Number);
  const log = args.includes('--log') ? console.log : null;
  const print = (name, r) => console.log(`${name.padEnd(11)} grade ${r.grade || 'K'}  touches ${String(r.touches).padStart(3)}  found ${r.findings.length}${r.places ? `  [${r.places.join(' | ')}] ${r.things.length} things` : ''}${r.findings.length ? `\n    ${r.findings.join('\n    ')}` : ''}`);
  for (const grade of grades) {
    if (args.includes('--faces')) print('faces', await playFaces(grade, { log }));
    else for (const work of opt('works', Object.keys(WORKS).join()).split(',')) print(work, await playTouches(work, grade, { log }));
  }
}
