// The hand at the mat (#227): a child who knows the answer, in four ways. 'press': a touch on the right thing and then
// the big button. 'touch': a second touch in place of the button. 'place': a touch on the thing and a touch on its
// place. 'pull': a finger pulls the thing to its place. The work says what the right hand does now (s.workHand()).
//   az: the angle of the view (radians); look(s, event): a watcher that sees each line and each second of the play.
//   off: the finger that pulls goes up so far beside the middle of its target (pixels); size: the screen.
//   wrong: a child who does it wrong so many times in each part before the right way (0).
// Return the skill events, the touches, the lines, the lines that point at a place with no red circle, and what was wrong
// in the picture (tools/robot/picture.mjs, #231).
//   node tools/robot/hand.mjs [--works goi-banh,noi-banh] [--grades 0,1] [--ways press,pull] [--wrong 2] [--log]
import { fileURLToPath } from 'node:url';
import { readFileSync } from 'node:fs';
import { runHeadless } from '../../tests/story-run.js';
import { getEntity } from '../../src/core/world/state.js';
import { STEP } from '../../src/core/story.js';
import { SCENES, workOf } from './signs.mjs';
import { fingerPull } from './taps.mjs';
import { pictureEye } from './picture.mjs';
import { flat, LOW } from '../../src/works/table.js';
import { onMat, TOP } from '../../src/works/cat-banh/view.js';
import { ONE, THREE } from '../../src/works/cat-banh/data.js';

const vi = JSON.parse(readFileSync(new URL('../../i18n/vi.json', import.meta.url), 'utf8'));
export const CAKES = ['goi-banh', 'noi-banh', 'cat-banh', 'tet', 'chon-gao', 'lang-khach', 'giac-mo', 'ngu-lai', 'banh-dau', 'gia-banh', 'dang-banh', 'gieo-thoc'];
export const WAYS = ['press', 'touch', 'place', 'pull'];
// A line that points at a thing or a place: "chỗ này", "khay này".
export const POINTS = /(cái|bánh|khay|miếng|chỗ|lá|lúc|người|sợi|chiếu|bát|cái nút|hạt|hàng|bao|bao gạo) này/i;

export async function playHand(work, grade, { way = 'press', wrong = 0, seed = 7, minutes = 15, log = null, az = null, look = null, off = [0, 0], size } = {}) {
  const eye = pictureEye(CAKES);
  let s = null;
  const heard = [];
  // A work of the second story starts from its scene (#225).
  const def = SCENES[work] ? workOf(work) : null;
  await runHeadless(def ? { ...def.scene, name: `hand-${work}`, profile: { ...def.scene.profile, grade, seed } } : { name: `hand-${work}`, profile: { name: 'An', grade, lang: 'vi', seed, flags: { 'intro.seen': true, 'prologue.started': true } }, practice: work, steps: [] }, { onSession: (x) => { s = x; } });
  const out = { work, grade, way, done: false, stood: 0, touches: 0, parts: {}, blind: [], skills: [], lines: [], heard };
  let circle = [];
  let box = s.screen ? { screen: s.screen } : null; // a scene can start with a talk
  let asked = []; // the lines that point, and when
  if (az !== null) s.command({ type: 'view', az });
  const now = () => s.state.tick * STEP;
  const t0 = now();
  const seen = () => circle.some((id) => { const e = getEntity(s.state, id); return e?.position && !e.hidden && (e.mark || e.look); });
  function step() {
    s.step();
    if (s.state.tick % 20 === 0) look?.(s, null);
    eye.look(s);
    for (const e of s.events()) {
      heard.push(e);
      if (e.type === 'open') look?.(s, e);
      if (e.type === 'cue') circle = [...e.ids];
      if (e.type === 'skill') out.skills.push(e);
      if (e.type === 'open') {
        out.lines.push(e.textKey);
        if (e.screen === 'callout' && !vi[e.textKey]) throw new Error(`a bubble with no text: ${e.textKey}`);
        log?.(`${(now() - t0).toFixed(1).padStart(6)}   "${vi[e.textKey] ?? e.textKey ?? e.screen}"`);
        if (POINTS.test(vi[e.textKey] ?? '')) asked.push({ key: e.textKey, t: now() });
        if (e.screen !== 'callout') box = e;
      }
      if (e.type === 'close') box = null;
      if (e.type === 'practice' || e.type === 'goBack') out.done = true;
    }
    if (def?.done(s)) out.done = true;
    // The red circle is there in the same moment, or half a second later.
    if (seen()) asked = [];
    for (const a of asked.filter((x) => now() - x.t > 0.5)) out.blind.push(a.key);
    asked = asked.filter((x) => now() - x.t <= 0.5);
  }
  const run = (sec) => { for (let t = 0; t < sec && !out.done; t += STEP) step(); };
  const stateNow = () => { const w = [...CAKES].find((id) => s.workState(id)?.sits); return w ? { w, ...s.workState(w) } : null; };
  const nearest = (p) => s.workTargets().map((q) => ({ id: q.id, d: Math.hypot(q.at.x - p.x, q.at.z - p.z) })).sort((a, b) => a.d - b.d)[0]?.id;
  const count = (what) => {
    const st = stateNow();
    const key = `${st?.w}:${st?.cake ?? st?.round ?? 0}:${st?.part ?? st?.key}`;
    out.parts[key] = (out.parts[key] ?? 0) + 1;
    out.touches += 1;
    log?.(`${(now() - t0).toFixed(1).padStart(6)} ${what}`);
  };
  // A line that points ("Chỗ này này"): the child looks there first.
  const hear = () => { if (asked.length) run(0.3); };
  const press = () => { hear(); count('press'); s.command({ type: 'hands' }); run(0.4); };
  const tap = (target) => { hear(); count(`touch ${target.work}${target.drop ? ' (pull)' : ''}`); s.command({ type: 'tap', target }); run(0.35); };
  const pull = (h) => {
    // The way of the finger on the screen: a work gets the point under the finger, at the height of its thing (#237).
    const taken = fingerPull(s, h, { off, size });
    if (taken) for (let k = 0; k <= 8; k++) { s.workPull(taken.work, { x: taken.at.x + ((taken.drop.x - taken.at.x) * k) / 8, z: taken.at.z + ((taken.drop.z - taken.at.z) * k) / 8 }); run(0.03); }
    if (taken) tap(taken);
    else run(0.35); // the finger takes nothing there
  };
  // The wrong hand: another thing of the same kind, a notch beside, a string beside the middle.
  const slips = {};
  function slip(st, h) {
    const key = `${st.w}:${st.cake ?? st.round ?? 0}:${st.part ?? st.key}`;
    if (st.helped || (slips[key] ?? 0) >= wrong) return false;
    const ids = s.workTargets().map((q) => q.id);
    const other = (re) => ids.find((id) => re.test(id) && id !== h.id);
    const go = (id) => { slips[key] = (slips[key] ?? 0) + 1; const q = s.workTargets().find((x) => x.id === id); tap({ work: id, at: { x: q.at.x, z: q.at.z } }); if (stateNow()?.part === (st.part ?? null)) press(); if (slips[key] === wrong) run(2); return true; }; // after the last slip it hears the help
    if (['frame', 'rows', 'cover', 'blocks', 'string'].includes(st.part)) return go(st.task.choices.find((c) => c.id !== st.task.right).id);
    if (st.part === 'layers') return go(['rice', 'bean', 'meat'].find((k) => k !== h.id));
    if (st.part === 'parts') { // the leaves of the start do not go together
      const left = st.task.choices.map((c) => c.id).find((id) => ids.includes(id));
      if (ids[0] === 'cake' || !left) return go('cake');
      tap({ work: left });
      press();
      return true;
    }
    if (st.part === 'mark') {
      const need = `n${st.need[0]}`;
      const late = [...ids].reverse().find((id) => /^n\d/.test(id) && id !== need);
      return late ? go(late) : false;
    }
    // The choice of the rice (#224): a grain on the wrong row, "enough" too early, and a poor sack.
    if (st.w === 'chon-gao') {
      const more = () => { slips[key] = (slips[key] ?? 0) + 1; };
      const row = st.rows.length === 4 ? st.rows[1] : 0;
      if (st.key === 'sort') {
        const looks = ids.filter((id) => /^h\d/.test(id)).map((id) => ({ id, good: getEntity(s.state, `chon-gao:${id}`)?.look === 'tet:hat:1' }));
        const q = looks.find((x) => !x.good) ?? null;
        if (!q || row === null) return false;
        more();
        tap({ work: q.id });
        tap({ work: 'row-good' });
        return true;
      }
      if (st.key === 'lay') { if (h.id === 'host') return false; more(); tap({ work: 'host' }); return true; }
      if (st.key === 'more') { if (h.id === 'host') return false; more(); if (!st.taken) { tap({ work: 'long' }); press(); } tap({ work: 'host' }); return true; }
      if (st.key === 'choose') { const bad = ids.find((id) => /^sack/.test(id) && id !== `sack${st.best}`); if (!bad) return false; more(); tap({ work: bad }); press(); run(3); return true; }
      return false;
    }
    if (st.part === 'strings') {
      const a = s.workTargets().find((q) => q.id === 'cake0');
      if (st.strings.some((l) => l.length)) { slips[key] = (slips[key] ?? 0) + 1; press(); return true; }
      // A string at a fourth of the cake.
      const e = getEntity(s.state, 'cat-banh:board0').position;
      const [u, v] = onMat([0, -LOW * TOP], st.task.cakes > 1 ? THREE.unit : ONE.unit, [st.task.step === 4 ? 8 : 6, -10]);
      const p = flat(u, v);
      tap({ work: a.id, at: { x: e.x + p.x, z: e.z + p.z } });
      press();
      return true;
    }
    if (['give', 'lay'].includes(st.part)) {
      const piece = other(/^piece/) ?? ids.find((id) => /^piece/.test(id));
      if (st.count === 0 && st.need > 1) { tap({ work: piece }); press(); return true; }
      if (st.count === 0) { for (let i = 0; i < 2; i++) { tap({ work: s.workTargets().find((q) => /^piece/.test(q.id)).id }); press(); } }
      go(st.goal);
      run(2); // the person speaks, and the hands wait
      return true;
    }
    return false;
  }
  while (!out.done && now() - t0 < minutes * 60) {
    if (box) {
      const e = box;
      run(0.3);
      // "Nữa ạ" or "thôi": the second choice ends a practice.
      if (e.choices?.length) s.command({ type: 'choose', n: /practice\.end/.test(e.textKey) ? 1 : 0 });
      else s.command({ type: e.screen === 'say' || e.screen === 'dialogue' ? 'next' : 'closed' });
      run(0.3);
      continue;
    }
    const st = stateNow();
    if (!st) { if (s.workState(work) && !s.workState(work).sits) out.stood += 1; run(0.2); continue; }
    const h = s.workHand();
    if (!h || st.part === 'wait' || st.key === 'wait') { run(0.2); continue; }
    if (wrong && slip(st, h)) continue;
    if (h.press || h.chosen) { press(); continue; }
    if (way === 'pull' && h.pull) { pull({ ...h.pull, at: h.pull.from }); run(0.3); continue; }
    if (way === 'pull' && h.drop) { pull(h); run(0.3); continue; }
    tap({ work: h.id, at: h.at });
    const after = s.workHand();
    if (after?.id !== h.id || !after.chosen) continue;
    if (way === 'press') press();
    else if (way === 'place' && h.drop) tap({ work: nearest(h.drop), at: h.drop });
    else tap({ work: h.id, at: h.at });
  }
  out.seconds = Math.round(now() - t0);
  Object.assign(out, { picture: eye.wrong, looks: eye.looks });
  return out;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const opt = (name, value) => (args.includes(`--${name}`) ? args[args.indexOf(`--${name}`) + 1] : value);
  for (const work of opt('works', CAKES.join()).split(',')) for (const grade of opt('grades', '0,1,2,3,4,5').split(',').map(Number)) for (const way of opt('ways', WAYS.join()).split(',')) {
    const r = await playHand(work, grade, { way, wrong: Number(opt('wrong', 0)), log: args.includes('--log') ? console.log : null });
    for (const x of r.picture) console.log(`   ${x}`);
    console.log(`${work.padEnd(9)} ${grade || 'K'} ${way.padEnd(6)} ${r.done ? 'done' : 'OPEN'} stood ${r.stood} first ${r.skills.filter((e) => e.solved && e.first).length}/${r.skills.length} touches ${r.touches} ${r.seconds} s blind ${[...new Set(r.blind)].join(' ') || '-'} ${JSON.stringify(r.parts)}`);
  }
}
