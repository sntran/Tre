// The scenes of the legend (#195): the screen shows what the voice says. The order of the events, no
// card and no goal during a scene, and the head of Gióng inside the frame on a phone and on an iPad.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { load } from './helpers.js';
import { runHeadless } from './story-run.js';
import { getEntity } from '../src/core/world/state.js';
import { frameWork, viewSize, VIEW } from '../src/world/view.js';
import { personFine } from '../src/world/fine.js';
import { SKIP_AFTER, SCENE_IDS, forgeScene } from '../src/core/legend.js';

const SIZES = [[390, 844], [1180, 820]];
const SAFE = { top: 0.05, bottom: 0.2, side: 0.05 }; // LEGEND_SAFE of src/ui/village.js
const EL = VIEW.elevation;
const AZ = Math.PI / 4;
const HEAD = { 'farewell:giong': 6, 'companion:raid': 6 }; // half blocks from the ground of the horse

// The place of a point (half blocks) on the screen, from 0 to 1, for the frame of the view.
function onScreen(q, view, [width, height]) {
  const near = viewSize(width, height, 0).h;
  const far = viewSize(width, height, VIEW.zooms.length - 1).h;
  const pts = view.map((p) => ({ x: p.x / 2, y: p.y / 2 - (p.top ? 1.5 : 0), z: p.z / 2 }));
  const f = frameWork(pts, { az: AZ, width, height, safe: SAFE, min: near * 0.4, max: far * 1.3, lift: 1.5 });
  const d = { x: q.x / 2 - f.focus.x, y: q.y / 2 - f.focus.y - 1.5, z: q.z / 2 - f.focus.z };
  const right = d.x * Math.cos(AZ) - d.z * Math.sin(AZ);
  const up = d.y * Math.cos(EL) - (d.x * Math.sin(AZ) + d.z * Math.cos(AZ)) * Math.sin(EL);
  return { x: 0.5 + right / (f.h * (width / height)), y: 0.5 - up / f.h };
}

// Play a story, and note each step of each scene.
async function watch(name, steps = (s) => s, hour = null) {
  const raw = load(`tests/stories/${name}.json`);
  const seen = [];
  const events = [];
  const lights = [];
  let session = null;
  await runHeadless({ ...raw, steps: steps(raw.steps) }, {
    onSession: (s) => {
      session = s;
      s.listen((ev) => {
        events.push({ ...ev, legend: s.legend()?.id ?? null });
        if (ev.type !== 'legendLine' && !['legend', 'whipcrack', 'uproot', 'bamboohit'].includes(ev.type)) return;
      });
      const step = s.step.bind(s);
      if (hour !== null) s.state.clock.minutes = Math.floor(s.state.clock.minutes / 1440) * 1440 + hour * 60;
      s.step = (...a) => {
        const r = step(...a);
        const l = s.legend();
        lights.push({ line: s.screen ? events.filter((e) => e.type === 'open' && e.textKey).at(-1)?.textKey : null, night: s.state.sky?.night ?? 0 });
        if (l) seen.push({ id: l.id, t: l.t, line: l.line, view: l.view, action: s.action(), screen: s.screen, cast: Object.fromEntries(['farewell:giong', 'companion:raid', 'legend:half', 'bamboo:raid', 'legend:cloud:1'].map((id) => [id, getEntity(s.state, id)]).filter(([, e]) => e).map(([id, e]) => [id, { ...e.position, carry: e.carry ?? null, look: e.look }])) });
        return r;
      };
    },
  });
  return { session, seen, events, lights };
}
const at = (events, type, key = null) => events.findIndex((e) => e.type === type && (key === null || e.textKey === key || e.id === key));

function laws({ seen, events }) {
  assert.ok(seen.length > 100, 'the scene plays');
  for (const s of seen) {
    assert.equal(s.action, null, `${s.id} ${s.t}: a button`);
    assert.equal(s.screen, null, `${s.id} ${s.t}: a screen`);
    for (const [id, up] of Object.entries(HEAD)) {
      const g = s.cast[id];
      if (!g) continue;
      for (const size of SIZES) {
        const p = onScreen({ x: g.x, y: g.y + up, z: g.z }, s.view, size);
        assert.ok(p.x > 0 && p.x < 1 && p.y > 0 && p.y < 0.82, `${s.id} ${s.t.toFixed(1)} s at ${size}: the head of Gióng at ${p.x.toFixed(2)}, ${p.y.toFixed(2)}`);
      }
    }
  }
  // No card, no new goal, and no other line during a scene.
  const other = events.filter((e) => e.legend && ['notebook', 'goal', 'quest', 'open'].includes(e.type));
  assert.deepEqual(other.map((e) => `${e.type} ${e.textKey ?? e.titleKey ?? e.id}`), []);
}

test('the whip breaks and falls in two pieces with its line, and the bamboo comes out with its roots, then the enemies run', async () => {
  const w = await watch('raid-boss', (steps) => steps.slice(0, steps.findIndex((s) => s.until?.event === 'strike') + 2));
  laws(w);
  const { events, seen } = w;
  assert.ok(at(events, 'whipcrack') < at(events, 'open', 'dlg.staff.breaks.n2'), 'the whip breaks before the talk');
  const order = [at(events, 'whipcrack'), at(events, 'legendLine', 'dlg.bamboo.found.n1'), at(events, 'uproot'), at(events, 'legendLine', 'dlg.bamboo.found.n2'), at(events, 'bamboohit'), events.findLastIndex((e) => e.type === 'strike')];
  assert.ok(order.every((x) => x >= 0), String(order));
  assert.deepEqual([...order].sort((a, b) => a - b), order);
  const line = (key) => seen.filter((s) => s.line === key);
  // "The whip breaks in two": half in the hand, half on the ground.
  assert.ok(line('dlg.staff.breaks.n1').every((s) => s.cast['companion:raid'].carry === 'whip-half' && s.cast['legend:half']));
  // "Gióng pulls the bamboo out": then it is in his hands, and only a hole is in the ground.
  assert.ok(line('dlg.bamboo.found.n2').every((s) => s.cast['companion:raid'].carry === 'bamboo' && s.cast['bamboo:raid'].look === 'bamboo-hole'));
  // The win line names the enemies, not a village gate (this raid is at the crossroads).
  assert.ok(at(events, 'open', 'raid.won.boss') > at(events, 'bamboohit'));
  assert.equal(at(events, 'open', 'raid.won'), -1);
  assert.equal(w.session.state.entities.filter((e) => /^raider:/.test(e.id)).length, 0, 'no enemy stays on the road');
  const bamboo = seen.filter((s) => s.id === 'bamboo');
  assert.ok(bamboo.at(-1).t >= 6 && bamboo.at(-1).t <= 9);
});

test('the farewell: he rides up the slope with its line, the clouds close with their line, and the flag, the card, and the goal come after', async () => {
  const w = await watch('farewell', (x) => { const i = x.findLastIndex((y) => y.read); return [...x.slice(0, i), { wait: 2 }, ...x.slice(i)]; }, 10);
  laws(w);
  const { events, seen } = w;
  const g = (s) => s.cast['farewell:giong'];
  const up = seen.filter((s) => s.line === 'dlg.giong.farewell.up');
  assert.ok(g(up.at(-1)).y - g(up[0]).y > 7, 'he goes up while the voice says so');
  const cloud = seen.filter((s) => s.line === 'dlg.giong.farewell.cloud');
  assert.ok(cloud[0].cast['legend:cloud:1'], 'the clouds are there with their line');
  assert.ok(!cloud.at(-1).cast['legend:cloud:1'] && !g(cloud.at(-1)), 'the clouds are gone at the end');
  const end = events.findIndex((e) => e.type === 'legend' && e.on === false);
  const card = events.findIndex((e) => e.type === 'notebook');
  assert.ok(card === -1 || card > end, 'the card comes after the scene');
  // The child wakes at home, and the drum of the village hall comes there (#196).
  const home = at(events, 'open', 'dlg.giong.farewell.home');
  assert.ok(home > end && events.findIndex((e) => e.type === 'wakeHome') > home);
  // "Trời tối dần": the light goes to dusk with the line, also while the box is open (#203).
  const dusk = w.lights.filter((s) => s.line === 'dlg.giong.farewell.home').map((s) => s.night);
  assert.ok(dusk[0] < 0.2 && dusk.at(-1) > 0.6, `the light: ${dusk[0]} to ${dusk.at(-1)}`);
  assert.ok(dusk.every((n, i) => i === 0 || n >= dusk[i - 1]), 'it only gets darker');
  assert.ok(at(events, 'open', 'dlg.giong.farewell.drum') > home);
  for (const id of SCENE_IDS) assert.equal(getEntity(w.session.state, id) ?? null, null, id);
});

test('a tap ends a scene after a moment, and not at its start', async () => {
  const raw = load('tests/stories/farewell.json');
  let s = null;
  await runHeadless({ ...raw, steps: raw.steps.slice(0, 4) }, { onSession: (x) => { s = x; } });
  for (let i = 0; i < 90 && !s.legend(); i++) s.step();
  assert.equal(s.legend()?.id, 'farewell');
  s.command({ type: 'skip' });
  assert.ok(s.legend(), 'the first tap does nothing');
  while (s.legend().t < SKIP_AFTER) s.step();
  s.command({ type: 'skip' });
  assert.equal(s.legend(), null);
  assert.equal(s.profile.flags['giong.farewell'], true);
});

test('the grown Gióng wears the iron armor that the voice names: plates on the chest and on both shoulders, in the color of iron', () => {
  const armor = personFine(load('data/figures.json').figures['giong-hero']).parts.filter((p) => /^(armor|pad[LR])$/.test(p.name));
  assert.deepEqual(armor.map((p) => p.name).sort(), ['armor', 'padL', 'padR']);
  assert.ok(armor.every((p) => p.color === 'ash'));
});

test('the show of the smith (#200): the bar stays straight and gray at the first blows, turns red in the fire, bends at the next blows, and is gray after the water, each with its words', () => {
  const s = forgeScene({ anvil: { x: 0, z: 0 }, hearth: { x: -9, z: -5 }, trough: { x: 0, z: 4 }, smith: { x: -5, z: -5, facing: 0 }, hero: { x: 5, z: 5 }, watch: { x: 5, z: -4 }, camera: AZ, smithId: 'npc:smith', ground: () => 2 });
  const looks = (from, to) => { const out = []; for (let t = from; t < to; t += 0.1) { const l = s.at(t).cast['forge:bar'].look; if (l !== out.at(-1)) out.push(l); } return out; };
  const [hard, fire, soft, water] = s.lines.map((l) => l.t);
  const hits = s.marks.filter((m) => m.type === 'forgehit').map((m) => m.t);
  assert.equal(hits.filter((t) => t > hard && t < fire).length, 2, 'he hits the cold bar');
  assert.deepEqual(looks(hard, fire), ['forge-bar-0-0']);
  assert.equal(looks(fire, soft).at(-1), 'forge-bar-cherry-0', 'red in the fire');
  assert.deepEqual(looks(soft, water), ['forge-bar-cherry-0', 'forge-bar-cherry-30', 'forge-bar-cherry-60'], 'it bends');
  assert.equal(looks(water, s.time).at(-1), 'forge-bar-0-60', 'gray after the water');
  const steam = s.marks.find((m) => m.sound === 'sizzle').t;
  assert.ok(s.at(steam + 0.2).cast['forge:steam'], 'the steam');
  assert.ok(s.at(steam + 0.2).cast['forge:steam'].position.z > 3, 'over the water, not over the hearth');
  assert.equal(s.steps, undefined, 'a tap ends the scene');
});
