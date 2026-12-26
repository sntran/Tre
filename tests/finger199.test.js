// A tap chooses what the finger touches (#199): the boat of the fisher takes a tap on each part of its
// body, Nghé takes her taps in front of a person, and a tap on the star of rest starts the sleep. The
// law for each named thing runs with the robot child and with the child of the whole era.
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { runHeadless } from './story-run.js';
import { STEP } from './restless.js';
import { getEntity } from '../src/core/world/state.js';
import { tapTarget, sessionCamera, sessionScreen, viewCamera } from '../src/world/hit.js';
import { partsOf, middleOfBody } from '../src/world/body.js';
import { TURNS } from '../src/world/sight.js';
import { SCREENS } from '../tools/robot/taps.mjs';
import { storyStars } from '../src/core/stars.js';
import { data } from './story-run.js';

const DONE = { 'intro.seen': true, 'prologue.started': true };
async function start({ grade = 4, flags = {}, clock = 540, at = ['phu-dong', 27, 64.5], steps = [{ wait: 1 }] }) {
  let session = null;
  const said = [];
  const failures = await runHeadless({ name: 'finger-199', profile: { name: 'An', grade, lang: 'vi', seed: 7, flags: { ...DONE, ...flags } }, clock, at, steps }, { onSession: (s) => {
    session = s;
    s.listen((e) => { if (e.type === 'open' && e.textKey) said.push(e.textKey); });
  } });
  assert.deepEqual(failures.map((f) => `step ${f.step}: ${f.message}`), []);
  const run = (seconds, until = () => false) => {
    for (let i = 0; i < seconds / STEP && !until(); i++) {
      if (session.screen) session.command({ type: ['dialogue', 'say'].includes(session.screen) ? 'next' : 'closed' });
      session.step();
      session.events();
    }
    return until();
  };
  const press = () => {
    session.command({ type: 'hands', id: session.action()?.id ?? null });
    session.events();
  };
  const tap = (target) => {
    session.command({ type: 'tap', target });
    session.events();
  };
  return { session, said, run, press, tap, get: (id) => getEntity(session.state, id) };
}
const half = (p) => ({ x: p.x / 2, y: (p.y ?? 0) / 2, z: p.z / 2 });
const TALK = [{ press: { entity: 'npc:fisher' } }, { until: { event: 'open', with: { screen: 'dialogue' }, timeout: 20 } }, { read: true }];

test('the boat of the fisher takes a tap on each part of its body, with stakes in it or not', async () => {
  const g = await start({ steps: TALK });
  const { session, run, get } = g;
  assert.ok(run(30, () => Boolean(get('boat:fisher')) && !session.busy), 'the boat is there');
  const part = (id, a, b, c) => {
    const e = get(id);
    const list = partsOf(e.look, session.lookOf(e.look));
    const f = e.position.facing ?? 0;
    // A point in the box of the hull: a, b, c from 0 to 1.
    const h = list[0];
    const box = { x0: h.x0 + (h.x1 - h.x0) * a, y0: h.y0 + (h.y1 - h.y0) * b, z0: h.z0 + (h.z1 - h.z0) * c };
    return middleOfBody(half(e.position), f, [{ ...box, x1: box.x0, y1: box.y0, z1: box.z0 }]);
  };
  const check = (what) => {
    for (const size of SCREENS) {
      for (const [turn, az] of TURNS.entries()) {
        const cam = sessionCamera(session, { az, ...size });
        for (const c of [0.08, 0.3, 0.5, 0.7, 0.92]) {
          const m = part('boat:fisher', 0.5, 0.95, c);
          const t = tapTarget(cam.project(m.x, m.y, m.z), sessionScreen(session, cam));
          const load = get(t?.thing ?? '')?.item?.zone === 'boat';
          assert.ok(t?.thing === 'boat:fisher' || load || t?.person || t?.pet, `${what}, ${size.width}, turn ${turn}, at ${c}: ${JSON.stringify(t)}`);
        }
      }
    }
  };
  check('empty');
  // An empty boat: the fisher says what comes first, and the next press loads a stake.
  g.tap({ thing: 'boat:fisher' });
  assert.ok(g.said.includes('fisher.boat.empty'), g.said.slice(-4).join(' '));
  run(6, () => !get('hero').route);
  const need = getEntity(session.state, 'zone:trial-fisher').zone.plan.need;
  for (let i = 0; i < 40 && get('zone:boat').zone.items.length < need; i++) {
    g.press();
    run(0.8);
    if (get('zone:boat').zone.items.length === 1) check('one stake');
  }
  assert.equal(get('zone:boat').zone.items.length, need);
  check('the whole load');
  // Four fingers on the boat, and the press: the boat goes, and no stake too many comes.
  for (let i = 0; i < 4; i++) {
    const cam = sessionCamera(session);
    const m = part('boat:fisher', 0.5, 0.95, 0.5);
    g.tap(tapTarget(cam.project(m.x, m.y, m.z), sessionScreen(session, cam)));
    run(0.5);
  }
  run(6, () => !get('hero').route);
  assert.equal(session.action()?.act, 'send');
  assert.equal(get('zone:boat').zone.items.length, need);
  g.press();
  assert.ok(run(3, () => Boolean(get('zone:trial-fisher').zone.trip)), 'the boat goes');
  assert.ok(run(120, () => !get('zone:trial-fisher') || get('zone:trial-fisher').zone.done), 'the work of the fisher is done');
});

test('ten taps of ten on Nghé beside each of the five helpers choose Nghé', async () => {
  const at = { teacher: [50, 27], smith: [47, 41], fisher: [27, 64.5], healer: [27, 45], woodcutter: [20, 13] };
  for (const [ref, [x, y]] of Object.entries(at)) {
    const g = await start({ grade: 0, at: ['phu-dong', x, y], steps: [{ wait: 0.5 }] });
    const { session, get } = g;
    const nghe = session.state.entities.find((e) => e.follow?.target === 'hero');
    const who = get(`npc:${ref}`);
    assert.ok(nghe && who, ref);
    let n = 0;
    for (let i = 0; i < 10; i++) {
      const az = TURNS[i % 4];
      const size = SCREENS[i % 2];
      // Nghé stands beside the person, or in front of the person for the camera.
      const side = i % 3 === 0 ? 0 : i % 3 === 1 ? 1.2 : -1.2;
      Object.assign(nghe.position, { x: who.position.x + Math.sin(az) * 1.6 + Math.cos(az) * side, z: who.position.z + Math.cos(az) * 1.6 - Math.sin(az) * side, y: who.position.y, facing: i * 0.7 });
      const m = middleOfBody(half(nghe.position), nghe.position.facing, partsOf(nghe.look, session.lookOf(nghe.look)));
      const cam = viewCamera({ focus: half(who.position), az, ...size });
      const t = tapTarget(cam.project(m.x, m.y, m.z), sessionScreen(session, cam));
      if (t?.pet === nghe.id) n += 1;
      else assert.fail(`${ref}, tap ${i}: ${JSON.stringify(t)}`);
    }
    assert.equal(n, 10, ref);
  }
});

test('a tap on the star of rest starts the sleep when the hero stands at it; from afar the hero walks there first', async () => {
  const flags = { 'prologue.done': true, 'trial.scholar.done': true, 'trial.smith.done': true, 'trial.fisher.done': true, 'trial.healer.done': true, 'trial.woodcutter.done': true, 'giong.met': true, 'giong.spoke': true, 'horse.forged': true, 'giong.fed': true };
  for (const at of [['phu-dong', 31, 27], ['phu-dong', 45, 60]]) {
    const g = await start({ grade: 0, flags, clock: 1200, at });
    const { session, run, get } = g;
    const stars = () => storyStars({ data, profile: session.profile, state: session.state, session, mapData: session.map, groundY: () => 0, top: (id) => (get(id) ? 3 : null) });
    let slept = false;
    session.listen((e) => { if (e.type === 'sleep') slept = true; });
    for (let i = 0; i < 3 && !slept; i++) {
      const s = stars();
      const rest = s.find((m) => m.rest);
      assert.ok(rest, `the star of rest at ${at.join(' ')}: ${JSON.stringify(s)}`);
      g.tap({ ground: { x: rest.x, y: rest.y, h: rest.h, thing: false, object: null, goal: true } });
      run(0.5);
      run(40, () => slept || !get('hero').route);
    }
    assert.ok(slept, 'at most three taps on the star, and it is the morning');
  }
});

// The tests use the camera of src/world/hit.js, and the game uses the camera of the drawn view: a tap in
// the browser failed when the view did not know the ray of a screen point.
test('the drawn view has each part of the camera that the tap needs', () => {
  const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
  const uses = new Set([...read('src/world/hit.js').matchAll(/\bcam\.(\w+)\(/g)].map((m) => m[1]));
  assert.ok(uses.has('ray') && uses.has('project'));
  const view = read('src/render/voxel.js') + read('src/ui/village.js');
  for (const name of uses) assert.match(view, new RegExp(`^\\s+(get )?${name}(\\(.*\\) \\{|: |,)`, 'm'), `the view has no ${name}`);
});
