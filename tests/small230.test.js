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
const { createAmbient } = await import('../src/render/ambient3d.js');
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

test('a mat at the edge of the screen stays in the picture as long as a part of it is there', () => {
  const mat = figureOf(tetLook(tetKey('chieu-lon', 16.6, 23.5)));
  const parts = mat?.parts ?? [];
  assert.ok(parts.length > 0);
  const r = reachOf(parts) * (mat.scale ?? 1);
  // The left edge of the view is at x = 0, and the middle of the mat is six blocks outside of it.
  assert.ok(inView([{ nx: 1, ny: 0, nz: 0, d: 0 }], { x: -6, y: 0, z: 0 }, Math.max(1, r)), `${r}`);
});
