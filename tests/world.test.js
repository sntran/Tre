import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createTileMap, createPlaneTileMap, findPath, pathNextTo, footprint } from '../src/core/tilemap.js';
import { createTriggers } from '../src/core/triggers.js';
import { createDialogue, checkDialogue } from '../src/core/dialogue.js';
import { check } from '../src/core/conditions.js';
import { questState, currentGoal } from '../src/core/quests.js';
import { applyEffects, pickTalk, isPresent } from '../src/core/game.js';
import { createProfile } from '../src/core/profile.js';
import { load, mapOf, worldOf } from './helpers.js';
import { spriteAt, edgeMarker } from '../src/core/hit.js';
import { freeSpot } from '../src/core/session.js';

const tiles = load('data/tiles.json').types;

function small(rows) {
  return createTileMap({ width: rows[0].length, height: rows.length, layers: { ground: rows }, legend: { '.': 'grass', '#': 'hedge', '~': 'water' } }, tiles);
}

test('A* finds the shortest path around walls', () => {
  const map = small([
    '.....',
    '.###.',
    '...#.',
    '.#...',
  ]);
  const path = findPath(map, { x: 0, y: 0 }, { x: 2, y: 2 });
  assert.equal(path.length, 4);
  assert.deepEqual(path[path.length - 1], { x: 2, y: 2 });
  // Each step moves one tile up, down, left, or right, and never onto a wall.
  let prev = { x: 0, y: 0 };
  for (const p of path) {
    assert.equal(Math.abs(p.x - prev.x) + Math.abs(p.y - prev.y), 1);
    assert.ok(map.walkable(p.x, p.y));
    prev = p;
  }
});

test('A* returns null when no path exists, and [] at the goal', () => {
  const map = small(['..#..', '..#..', '..#..']);
  assert.equal(findPath(map, { x: 0, y: 0 }, { x: 4, y: 0 }), null);
  assert.equal(findPath(map, { x: 0, y: 0 }, { x: 2, y: 0 }), null, 'the goal is a wall');
  assert.deepEqual(findPath(map, { x: 1, y: 1 }, { x: 1, y: 1 }), []);
});

test('people block tiles, and the hero walks next to a person', () => {
  const map = small(['.....', '.....']);
  map.occupy(2, 0, 'teacher');
  assert.equal(map.walkable(2, 0), false);
  assert.equal(map.whoAt(2, 0), 'teacher');
  const path = pathNextTo(map, { x: 0, y: 0 }, { x: 2, y: 0 });
  assert.deepEqual(path, [{ x: 1, y: 0 }]);
  map.free(2, 0);
  assert.equal(map.walkable(2, 0), true);
});

test('objects block their footprint', () => {
  assert.equal(footprint({ w: 2, h: 2 }).length, 4);
  assert.deepEqual(footprint({ w: 2, h: 1, solid: false }), []);
  const map = createTileMap({ width: 4, height: 4, legend: { '.': 'grass', '~': 'water' }, layers: {
    ground: ['....', '....', '....', '...~'],
    objects: [{ x: 1, y: 1, w: 2, h: 2 }],
    collision: [{ x: 0, y: 3, block: true }, { x: 3, y: 3, block: false }],
  } }, tiles);
  assert.equal(map.walkable(1, 1), false);
  assert.equal(map.walkable(2, 2), false);
  assert.equal(map.walkable(3, 2), true);
  // The collision layer blocks a grass tile and opens a water tile.
  assert.equal(map.isBlocked(0, 3), true);
  assert.equal(map.isBlocked(3, 3), false);
  assert.equal(map.groundAt(3, 3), 'water');
  assert.equal(map.isBlocked(-1, 0), true, 'the edge of the map blocks');
  map.setSolid(0, 3, false);
  assert.equal(map.isBlocked(0, 3), false);
});

test('trigger zones fire on enter or tap, with conditions and "once"', () => {
  const zones = createTriggers([
    { id: 'door', x: 1, y: 1, w: 2, h: 1, on: 'enter', action: { open: 'house' } },
    { id: 'gift', x: 5, y: 5, on: 'tap', once: true, when: { flags: ['quest'] }, action: { give: { coin: 1 } } },
    { id: 'gift-early', x: 5, y: 5, on: 'tap', action: { textKey: 'x' } },
  ]);
  assert.equal(zones.fire('enter', 2, 1, { flags: {} }).id, 'door');
  assert.equal(zones.fire('enter', 3, 1, { flags: {} }), null);
  assert.equal(zones.fire('tap', 2, 1, { flags: {} }), null, 'a tap does not fire an enter zone');
  assert.equal(zones.fire('tap', 5, 5, { flags: {} }).id, 'gift-early');
  assert.equal(zones.fire('tap', 5, 5, { flags: { quest: true } }).id, 'gift');
  assert.equal(zones.fire('tap', 5, 5, { flags: { quest: true, 'zone.gift': true } }).id, 'gift-early');
});

test('conditions: flags, not flags, any, grade, and items', () => {
  const s = { flags: { a: true }, grade: 3, inventory: { iron: 4 } };
  assert.equal(check(null, s), true);
  assert.equal(check({ flags: ['a'] }, s), true);
  assert.equal(check({ notFlags: ['a'] }, s), false);
  assert.equal(check({ anyFlags: ['x', 'a'] }, s), true);
  assert.equal(check({ grade: { min: 3 } }, s), true);
  assert.equal(check({ grade: { max: 2 } }, s), false);
  assert.equal(check({ items: { iron: 6 } }, s), false);
  assert.equal(check({ any: [{ items: { iron: 6 } }, { flags: ['a'] }] }, s), true);
});

test('the dialogue runner follows nodes, choices, "if" nodes, and effects', () => {
  const def = {
    id: 't', start: 'a',
    nodes: {
      a: { speaker: 'elder', textKey: 'k.a', next: 'b', effects: [{ set: 'met' }] },
      b: { if: { flags: ['brave'] }, then: 'c', else: 'd' },
      c: { textKey: 'k.c' },
      d: { textKey: 'k.d', choices: [{ textKey: 'k.yes', next: 'c', effects: [{ give: { coin: 1 } }] }, { textKey: 'k.no' }] },
    },
  };
  assert.deepEqual(checkDialogue(def), []);
  const d = createDialogue(def, { flags: {} });
  assert.equal(d.view().textKey, 'k.a');
  assert.deepEqual(d.takeEffects(), [{ set: 'met' }]);
  assert.equal(d.next().textKey, 'k.d');
  assert.equal(d.view().choices.length, 2);
  assert.equal(d.next(0).textKey, 'k.c');
  assert.deepEqual(d.takeEffects(), [{ give: { coin: 1 } }]);
  assert.equal(d.next(), null);
  assert.equal(d.done, true);
  assert.ok(checkDialogue({ id: 'bad', start: 'x', nodes: { x: { textKey: 'a', next: 'zz' } } }).length > 0);
});

test('effects change the profile and give commands', () => {
  const p = createProfile({ id: 'p', name: 'An' });
  const { commands, changes } = applyEffects(p, [
    { set: 'giong.spoke' }, { give: { iron: 2 } }, { friend: 'song' }, { open: 'worldmap' }, { take: { iron: 5 } },
  ]);
  assert.equal(p.flags['giong.spoke'], true);
  assert.equal(p.inventory.iron, 2, 'a take with too few items does nothing');
  assert.deepEqual(p.friends, ['nghe', 'song']);
  assert.deepEqual(commands, [{ open: 'worldmap' }]);
  assert.equal(changes.items.iron, 2);
});

test('quests: the state comes from the flags', () => {
  const quest = {
    id: 'q', when: { flags: ['start'] },
    steps: [
      { id: 's1', done: { flags: ['a', 'b'] }, progress: ['a', 'b'] },
      { id: 's2', done: { any: [{ items: { iron: 6 } }, { flags: ['forged'] }] }, count: { item: 'iron', need: 6 } },
    ],
  };
  assert.equal(questState(quest, { flags: {} }).open, false);
  let s = questState(quest, { flags: { start: true, a: true } });
  assert.equal(s.step.id, 's1');
  assert.deepEqual(s.progress, { have: 1, need: 2 });
  s = questState(quest, { flags: { start: true, a: true, b: true }, inventory: { iron: 4 } });
  assert.equal(s.step.id, 's2');
  assert.deepEqual(s.progress, { have: 4, need: 6 });
  assert.equal(questState(quest, { flags: { start: true, a: true, b: true, forged: true } }).done, true);
  assert.equal(currentGoal([quest], { flags: { start: true } }).step.id, 's1');
});

test('talk rules pick the first dialogue whose condition is true', () => {
  const p = createProfile({ id: 'p', name: 'An' });
  const npc = { talk: [{ when: { flags: ['x'] }, dialogue: 'one' }, { dialogue: 'two' }] };
  assert.equal(pickTalk(npc, p), 'two');
  p.flags.x = true;
  assert.equal(pickTalk(npc, p), 'one');
  assert.equal(isPresent({ when: { notFlags: ['x'] } }, p), false);
});

// The places of the Era 1 region (the map files: the frames of the places on the plane)

const regions = load('data/world/regions.json');
const mapIds = regions.regions.flatMap((r) => r.maps);
const maps = new Map(mapIds.map((id) => [id, load(`data/maps/${id}.json`)]));

test('each place is valid, and each person and thing of it can be reached on the plane', () => {
  const tile = (p) => ({ x: Math.floor(p.x), y: Math.floor(p.y) });
  // Each place in its own land: the first story is in one land, and Lang Liêu lives in another one (#224).
  const lands = new Map([...new Set(mapIds.map((id) => worldOf().regionOf(id)))].map((r) => [r, { m: mapOf(r), map: createPlaneTileMap(mapOf(r), tiles) }]));
  assert.ok(lands.has('giong') && lands.has('van-lang'), String([...lands.keys()]));
  for (const [id, def] of maps) {
    const { m, map } = lands.get(worldOf().regionOf(id));
    const L = m.layers;
    const [ox, oy] = worldOf().at(id, 0, 0);
    const start = tile({ x: def.spawn.x + ox, y: def.spawn.y + oy });
    // A ferry moves the hero over a river: the places on the other side are reached from its landing.
    const starts = [start, ...L.triggers.filter((z) => z.place === id && z.action?.move).map((z) => tile(z.action.move))];
    const reach = (target) => starts.some((st) => pathNextTo(map, st, target));
    assert.ok(map.walkable(start.x, start.y), `${id}: spawn`);
    for (const key of ['objects', 'collision', 'zones', 'paths', 'triggers']) assert.ok(def.layers[key], `${id}: layer ${key}`);
    for (const o of def.layers.objects) assert.ok(o.x >= 0 && o.y >= 0 && o.x + o.w <= def.width && o.y + o.h <= def.height, `${id}: ${o.id} is in the frame`);
    const targets = [
      ...m.npcs.filter((n) => n.place === id).map((n) => ({ ...n, what: `npc ${n.id}` })),
      ...m.encounters.filter((e) => e.place === id).map((e) => ({ ...e, what: `encounter ${e.id}` })),
    ];
    for (const t of targets) {
      assert.ok(!map.isBlocked(Math.floor(t.x), Math.floor(t.y)), `${id}: ${t.what} stands on a free tile`);
      assert.ok(reach(tile(t)), `${id}: ${t.what} can be reached`);
    }
    for (const t of L.triggers.filter((z) => z.place === id && z.on === 'tap' && z.w === undefined)) assert.ok(reach(t), `${id}: ${t.id} can be reached`);
  }
  for (const { m, map } of lands.values()) for (const [pid, line] of Object.entries(m.layers.paths)) {
    for (const [x, y] of line) assert.ok(!map.isBlocked(Math.floor(x), Math.floor(y)), `path ${pid} at ${x},${y}`);
  }
});

test('Era 1 has the real layout: the Đuống south of Phù Đổng, and the way to Văn Miếu goes south-west over the ford', () => {
  const m = mapOf('giong');
  const map = createPlaneTileMap(m, tiles);
  const at = (place, x, y) => worldOf().at(place, x, y);
  // The river is on the south side of the village (+y is south).
  const home = m.layers.objects.find((o) => o.id === 'home');
  const pd = load('data/maps/phu-dong.json');
  const [, oy] = at('phu-dong', 0, 0);
  const riverRows = pd.stamps.flatMap((s) => s.ground.map((row, y) => (row.includes('~') ? s.y + y + oy : -1))).filter((y) => y >= 0);
  assert.ok(Math.min(...riverRows) > home.y + home.h, 'the Đuống is south of the houses');
  // The bridge is broken: the way over the Đuống goes through the ford.
  const gap = m.layers.zones.find((z) => z.id === 'bridge-gap');
  assert.ok(map.isBlocked(gap.x, gap.y));
  const ferry = m.layers.triggers.find((z) => z.id === 'ferry-east');
  const [sx, sy] = at('phu-dong', 10, 26);
  const path = findPath(map, { x: Math.floor(sx), y: Math.floor(sy) }, { x: ferry.x + ferry.w, y: ferry.y + Math.floor(ferry.h / 2) }, { maxNodes: 400000 });
  assert.ok(path, 'the road south-west to the ferry');
  assert.ok(path.some((p) => map.groundAt(p.x, p.y) === 'shallow'), 'the road goes through the ford');
  // Sóc Sơn is north, Núi Trâu east, and Thăng Long south-west, at their real places.
  const o = (id) => at(id, 0, 0);
  assert.ok(o('soc-son')[1] < o('phu-dong')[1] - 400, 'Sóc Sơn is north');
  assert.ok(o('trau-son')[0] > o('phu-dong')[0] + 150, 'Núi Trâu is east');
  assert.ok(o('road-thanglong')[0] < o('phu-dong')[0] && o('road-thanglong')[1] > o('phu-dong')[1], 'the road over the Red River is south-west');
  // Each place has its real center and the direction of north; north is -y.
  for (const [id, mm] of maps) {
    assert.equal(mm.geo.at.length, 2, id);
    assert.deepEqual(mm.geo.north, [0, -1], id);
  }
  // No Văn Miếu in Era 1 (#134): no gate, no trigger, and no sign to it on the road.
  const road = maps.get('road-thanglong');
  assert.ok(!road.layers.triggers.some((z) => /vanmieu/.test(z.id) || /vanmieu/.test(z.action?.textKey ?? '') || z.action?.open === 'vanmieu'), 'no trigger of Văn Miếu');
  assert.ok(!road.layers.objects.some((o) => o.prop === 'vanmieu-gate' || o.prop === 'stele'), 'no gate and no stele of Văn Miếu');
});

test('the hero steps up or down one step; a higher step is a cliff', () => {
  const map = createTileMap({ width: 4, height: 1, legend: { '.': 'grass' }, layers: { ground: ['....'], height: ['2314'] } }, tiles);
  assert.equal(map.heightAt(1, 0), 3);
  assert.equal(map.canStep(0, 0, 1, 0), true);
  assert.equal(map.canStep(1, 0, 2, 0), false, 'two steps down');
  assert.equal(findPath(map, { x: 0, y: 0 }, { x: 1, y: 0 }).length, 1);
  assert.equal(findPath(map, { x: 0, y: 0 }, { x: 3, y: 0 }), null, 'a cliff on the way');
});

test('the ground of the places has depth: river steps, sunken paddies, the dinh mound', () => {
  const m = mapOf('giong');
  const map = createPlaneTileMap(m, tiles);
  for (const [id, def] of maps) for (const st of def.stamps) for (const row of st.height) assert.match(row, new RegExp(`^[0-9a-z]{${st.w}}$`), id);
  const pd = (x, y) => worldOf().at('phu-dong', x, y);
  const ground = (p) => [map.groundAt(...p), map.heightAt(...p)];
  // The river bank drops two steps to the water: ground 2, sand 1, water 0.
  assert.deepEqual([60, 62, 68].map((y) => ground(pd(30, y))), [['grass', 2], ['sand', 1], ['water', 0]]);
  // The road and the bridge stay high over the bank, as a causeway.
  assert.equal(map.heightAt(...pd(44, 62)), 2);
  assert.equal(map.heightAt(...pd(44, 66)), 2);
  // The paddies are one step lower than the roads around them.
  for (const s of m.land.stamps) {
    for (let y = s.y; y < s.y + s.h; y++) {
      for (let x = s.x; x < s.x + s.w; x++) {
        if (map.groundAt(x, y) !== 'field') continue;
        for (const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) {
          if (map.groundAt(nx, ny) === 'path') assert.ok(map.heightAt(nx, ny) > map.heightAt(x, y), `${s.place}: paddy ${x},${y}`);
        }
      }
    }
  }
  // The dinh stands on a mound.
  const dinh = m.layers.objects.find((o) => o.id === 'dinh');
  assert.ok(map.heightAt(dinh.x, dinh.y) > map.heightAt(dinh.x, dinh.y + dinh.h + 2));
});

test('the animals of each place live in their medium: ducks and fish on water or a paddy, a lily pad and its frog on the water, the others on land', () => {
  const life = load('data/world/life.json');
  const m = mapOf('giong');
  const map = createPlaneTileMap(m, tiles);
  let count = 0;
  for (const g of m.layers.life) {
    assert.ok(life.kinds[g.kind], `${g.place}: the kind ${g.kind}`);
    count += g.n;
    const ground = map.groundAt(Math.floor(g.x), Math.floor(g.y));
    const water = ['water', 'shallow', 'field'].includes(ground);
    const def = life.kinds[g.kind];
    assert.equal(water, def.steer?.medium === 'water' || def.float !== undefined, `${g.place}: ${g.kind} at ${g.x},${g.y} is on ${ground}`);
  }
  assert.ok(count >= 20, 'a village full of animals');
});

test('a tap on the head, body, or feet of a person selects the person', () => {
  // A person with feet at (100, 200): the picture is 52 wide and 78 tall.
  const sprites = [{ id: 'elder', x: 100, y: 200, w: 52, h: 78 }, { id: 'smith', x: 140, y: 230, w: 52, h: 78 }];
  assert.equal(spriteAt(sprites, 100, 130)?.id, 'elder', 'head');
  assert.equal(spriteAt(sprites, 80, 170)?.id, 'elder', 'body');
  assert.equal(spriteAt(sprites, 100, 199)?.id, 'elder', 'feet');
  assert.equal(spriteAt(sprites, 200, 130), null, 'next to the person');
  // Where two pictures overlap, the person in front (lower on the screen) wins.
  assert.equal(spriteAt(sprites, 120, 190)?.id, 'smith');
  // Some extra space helps small fingers.
  assert.equal(spriteAt(sprites, 128, 130), null);
  assert.equal(spriteAt(sprites, 128, 130, 4)?.id, 'elder');
});

test('a quest target out of view gets an arrow at the edge of the screen', () => {
  const view = { x: 0, y: 0, w: 400, h: 300 };
  assert.equal(edgeMarker(view, { x: 200, y: 150 }), null, 'in view: no arrow');
  const right = edgeMarker(view, { x: 1000, y: 150 });
  assert.equal(right.x, 400);
  assert.equal(right.y, 150);
  assert.equal(right.angle, 0, 'the arrow points right');
  const up = edgeMarker(view, { x: 200, y: -500 }, { top: 60 });
  assert.ok(Math.abs(up.y - 60) < 1e-9, `the arrow stays below the top bar: ${up.y}`);
  assert.ok(Math.abs(up.angle + Math.PI / 2) < 1e-9, 'the arrow points up');
  const corner = edgeMarker(view, { x: 900, y: 900 });
  assert.ok(corner.x <= 400 && corner.y <= 300 && (corner.x === 400 || corner.y === 300));
  // A target under the top bar is out of view too.
  assert.ok(edgeMarker(view, { x: 200, y: 20 }, { top: 60 }));
});

