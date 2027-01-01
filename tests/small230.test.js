// Small things that the plays of the evening of Tết found (#230).
import test from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';
import { createTerrain, CHUNK } from '../src/world/terrain.js';
import { createPlaneTileMap } from '../src/core/tilemap.js';
import { reachOf, inView } from '../src/world/lod.js';
import { FADE_MIN } from '../src/world/fade.js';
import { CENTRE } from '../src/works/place.js';
import { tetKey, tetLook } from '../src/world/tetthings.js';
import { loadGameData } from './helpers.js';

register('./three-hooks.js', import.meta.url);
const { createAmbient, puffsOf, KITCHEN } = await import('../src/render/ambient3d.js');
const { figureOf } = await import('../src/world/figures.js');
const data = await loadGameData();

test('a hedge that stops the hero is a hedge that the child sees: a plant stands near each cell of it', () => {
  const map = data.world.map('giong', 7);
  const tileMap = createPlaneTileMap(map, data.tiles.types);
  const terrain = createTerrain(map, data.tiles.types, tileMap, data.blocks);
  const [cx, cy] = data.world.at(CENTRE.frame, ...CENTRE.at).map(Math.floor);
  for (let z = cy - 24; z <= cy + 24; z += 8) for (let x = cx - 24; x <= cx + 24; x += 8) terrain.chunk(Math.floor(x / CHUNK), Math.floor(z / CHUNK));
  const plants = terrain.objects.filter((o) => o.grow);
  let n = 0;
  for (let y = cy - 20; y <= cy + 20; y++) for (let x = cx - 24; x <= cx + 24; x++) {
    if (!/^hedge/.test(tileMap.type(x, y))) continue;
    n += 1;
    assert.ok(plants.some((o) => Math.abs(o.x - x) <= 1 && Math.abs(o.y - y) <= 1), `the cell ${x - cx}, ${y - cy} from the mat`);
  }
  assert.ok(n > 40, `${n} cells`);
});

test('the smoke of a roof goes with its roof: no gray shape stands alone in the yard', () => {
  const kitchens = [{ x: 0, y: 3, z: 0, who: 4 }, { x: 9, y: 3, z: 0, who: 5 }];
  const motes = createAmbient({ add: () => {} }, { kitchens });
  const puffs = (fadeOf) => { motes.draw({ t: 5, meal: true, night: 0.4, fadeOf }); return motes.count; };
  const both = puffs(() => 0);
  assert.ok(both > 4);
  assert.equal(puffs((who) => (who === 4 ? FADE_MIN : 0)), both / 2, 'one roof is hidden');
  assert.equal(puffs(() => 1), 0);
});

test('the smoke of a kitchen is thin: there is air between its puffs, so it is never a body with a head', () => {
  for (let t = 0; t < 12; t += 0.25) {
    const puffs = puffsOf(KITCHEN, t).filter((p) => p.size > 0).sort((p, q) => p.up - q.up);
    assert.ok(puffs.length >= 4 && puffs.every((p) => p.size < 0.5), 'some small puffs');
    for (let i = 1; i < puffs.length; i++) assert.ok(puffs[i].up - puffs[i - 1].up > (puffs[i].size + puffs[i - 1].size) / 2 + 0.05, `puffs touch at ${t}`);
  }
});

test('a mat at the edge of the screen stays in the picture as long as a part of it is there', () => {
  const mat = figureOf(tetLook(tetKey('chieu-lon', 16.6, 23.5)));
  const parts = mat?.parts ?? [];
  assert.ok(parts.length > 0);
  const r = reachOf(parts) * (mat.scale ?? 1);
  // The left edge of the view is at x = 0, and the middle of the mat is six blocks outside of it.
  assert.ok(inView([{ nx: 1, ny: 0, nz: 0, d: 0 }], { x: -6, y: 0, z: 0 }, Math.max(1, r)), `${r}`);
});

test('a line of a place ends when the child is not there: the yard of bà hears no rule of the ferry', async () => {
  const { runHeadless } = await import('./story-run.js');
  const { getEntity } = await import('../src/core/world/state.js');
  let s = null;
  await runHeadless({ name: 'x', profile: { name: 'An', lang: 'vi', seed: 7, grade: 2, flags: { 'intro.seen': true, 'prologue.started': true } }, practice: 'tet', steps: [] }, { onSession: (x) => { s = x; } });
  const h = getEntity(s.state, 'hero').position;
  const put = (id, d) => { const e = getEntity(s.state, 'npc:grandma'); s.state.entities.push({ ...e, id, position: { ...h, x: h.x + d } }); };
  put('pz:traveler', 200);
  assert.equal(s.hears('pz:traveler', 'puzzle.ferry.start.1'), false, 'far away');
  assert.equal(s.hears('npc:grandma', 'tet.goi.start'), true);
  getEntity(s.state, 'pz:traveler').position.x = h.x + 20;
  assert.equal(s.hears('pz:traveler', 'puzzle.ferry.start.1'), true, 'over the river');
});

test('three lines in the other language in one visit bring one question for the whole game, and never a second one', async () => {
  const { createLangAsk } = await import('../src/core/langask.js');
  const profile = { settings: {}, flags: {} };
  const ask = createLangAsk(() => profile);
  assert.deepEqual([ask.line(), ask.line()], [false, false]);
  ask.start(); // a new visit counts from the start
  assert.deepEqual([ask.line(), ask.line(), ask.line(), ask.line(), ask.line(), ask.line()], [false, false, true, false, false, false]);
  ask.start();
  assert.deepEqual([ask.line(), ask.line(), ask.line()], [false, false, false], 'one time for the whole game');
  const off = createLangAsk(() => ({ settings: { langSwitch: false }, flags: {} }));
  assert.ok(![1, 2, 3, 4].some(() => off.line()), 'the parent turned the choice off');
  // At a mat, with bà in the evening, and in a ceremony the question waits for a calm moment (#236).
  let calm = false;
  const late = createLangAsk(() => ({ settings: {}, flags: {} }), () => calm);
  assert.ok(![1, 2, 3, 4, 5].some(() => late.line()));
  calm = true;
  assert.equal(late.line(), true);
});

test('Nghé hops with the child on her back: the picture goes up more than half a block, and down again', async () => {
  const { createFigureLayer } = await import('../src/render/figure3d.js');
  const { Matrix4: camera } = await import('three');
  const layer = createFigureLayer({ add() {}, remove() {} }, () => ({ kind: 'nghe' }), { camera });
  const at = (hop) => {
    layer.sync({ tick: 1, entities: [{ id: 'friend:nghe', look: 'nghe', position: { x: 4, y: 0, z: 4, facing: 0 }, ...(hop === null ? {} : { hop: { t: hop } }) }] });
    layer.draw(1, 1 / 30);
    return layer.placeOf('friend:nghe').y;
  };
  const rest = at(null);
  assert.ok(at(0.25) - rest > 0.5, 'at the top');
  assert.ok(Math.abs(at(0.5) - rest) < 0.05, 'on the ground again');
});

test('the voice says what happened to its end before it asks again ("Còn hở một hàng kìa")', async () => {
  const { runHeadless } = await import('./story-run.js');
  const { createRng } = await import('../src/core/rng.js');
  const { createVoice } = await import('../tools/robot/voice.mjs');
  const HAPPENED = /^tet\.(goi|noi|cat)\..*(miss|short|over|early|late|past|empty|bigger|left|fewer|more|same)\b/;
  let total = 0;
  for (const [work, grade] of [['goi-banh', 1], ['goi-banh', 2], ['goi-banh', 3], ['goi-banh', 4], ['goi-banh', 5], ['cat-banh', 2], ['noi-banh', 1]]) {
    let s = null;
    await runHeadless({ name: 'x', profile: { name: 'An', lang: 'vi', seed: 7, grade, flags: { 'intro.seen': true, 'prologue.started': true } }, practice: work, steps: [] }, { onSession: (x) => { s = x; } });
    const v = createVoice(s);
    let quiet = 0;
    let act = 0;
    let last = null;
    const alone = []; // the lines that end with no act of the child
    const rng = createRng(11);
    for (let t = 0; t < 120 * 30; t++) {
      s.step();
      for (const e of s.events()) v.hear(e);
      const line = v.said.at(-1);
      if (line?.cut && line !== last && v.now() - act > 0.3) alone.push(line.key);
      last = line;
      v.step();
      if (v.said.at(-1)?.end > v.now()) { quiet = 0; continue; }
      if ((quiet += 1) % 20) continue;
      // A child who chooses one thing after the other, right or not, and waits for the voice.
      const hand = s.workHand();
      if (!hand) continue;
      act = v.now();
      const list = s.workTargets();
      if (hand.press || !list.length) s.command({ type: 'hands' });
      else if (rng.next() < 0.6) s.command({ type: 'tap', target: { work: list[Math.floor(rng.next() * list.length)].id } });
      else s.command(hand.chosen ? { type: 'hands' } : { type: 'tap', target: { work: hand.id } });
    }
    const heard = v.said.filter((l) => HAPPENED.test(l.key));
    total += heard.length;
    assert.deepEqual(alone, [], `${work}, grade ${grade}`);
    assert.deepEqual(heard.filter((l) => l.cut).map((l) => l.key), [], `${work}, grade ${grade}`);
  }
  assert.ok(total >= 4, `${total} lines of what happened`);
});

test('the hours of the night in English: every three hours, every hour and a half, in one hour', async () => {
  const { hours } = await import('../src/works/noi-banh/rules.js');
  const { createI18n } = await import('../src/core/i18n.js');
  const { load } = await import('./helpers.js');
  const [viDict, enDict] = [load('i18n/vi.json'), load('i18n/en.json')];
  const en = createI18n(enDict, 'en', viDict);
  const vi = createI18n(viDict, 'vi', enDict);
  const each = (i, h) => i.t('tet.noi.ask.each', { n: hours(h) }).split('.')[0];
  assert.deepEqual([3, 1.5, 2.5].map((h) => each(en, h)), ['We add water every three hours', 'We add water every hour and a half', 'We add water every two and a half hours']);
  assert.deepEqual([3, 1.5].map((h) => each(vi, h)), ['Cứ ba giờ thêm nước một lần', 'Cứ một giờ rưỡi thêm nước một lần']);
  assert.match(en.t('tet.noi.ask.water', { n: hours(1) }), /^In one hour we/);
  assert.match(vi.t('tet.noi.ask.water', { n: hours(3) }), /^Ba giờ nữa/);
  assert.equal(enDict['title.tet'], "Tết at Bà's house");
});

test('both children start with a shirt, and the bare chest is one of the clothes to choose', async () => {
  const { heroLook } = await import('../src/world/figures.js');
  const o = data.figures.hero;
  for (const gender of ['boy', 'girl']) assert.equal(heroLook({ gender, ...(o.genders[gender].first ?? {}) }, o).topKind, 'shirt', gender);
  const kinds = o.clothes.map((_, i) => heroLook({ gender: 'boy', clothes: i + 1 }, o).topKind);
  assert.deepEqual(kinds, ['shirt', 'shirt', 'shirt', 'shirt', 'bare']);
});
