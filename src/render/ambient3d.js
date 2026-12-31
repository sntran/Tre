// The world at rest, in three.js: smoke from the kitchens at the meals, steam from the rice pot,
// a thin thread of incense at the đình, butterflies over the flowers by day, a dragonfly over the
// paddies, and a fish that jumps at the ford now and then. The small joys that need no state: peach
// blossoms on the trees and leaves at the doors at Tết, and a firefly that lands on the horn
// of Nghé on a rare night. Renderer only: no state, and no reward.
// All of them are small boxes in one instanced mesh (one draw call), and they move in steps, as a
// print (docs/ART.md, "The world breathes").
import * as THREE from 'three';
import { C } from './palette.js';
import { FADE_MIN } from '../world/fade.js';

const MAX = 640;
const JOY_TIME = 1; // seconds: the answer to a touch
const FISH_STAYS = 2.5; // seconds: a finger reaches the fish also a moment after its jump
const STEP = 0.25; // seconds: the motes move in steps of this time

// A number from 0 to 1 for an integer (the same each time).
const hash = (n) => {
  const s = Math.sin(n * 12.9898) * 43758.5453;
  return s - Math.floor(s);
};

// The smoke of a kitchen: small puffs with air between them. When they touched, they were one gray body with a head, and
// a child saw a ghost above the roof (#230).
export const KITCHEN = Object.freeze({ every: 0.8, life: 4, rise: 0.9, base: 0.22 });

// The puffs of column j at the time t: { up, off (seconds of wind), size, k (0 to 1 of its life) }, a function of the time
// only (the same at any frame rate). Each one rises, drifts with the wind, grows, and goes, in steps.
export function puffsOf({ every, life, rise, base }, t, j = 0) {
  const out = [];
  for (let i = 0; i * every < life; i++) {
    const a = Math.floor(((t + i * every + j * 0.37) % life) / STEP) * STEP;
    const k = a / life;
    out.push({ up: a * rise, off: a * 0.35, size: base * (0.6 + k * 1.2) * (k > 0.8 ? (1 - k) * 5 : 1), k });
  }
  return out;
}

// scene: the scene of the world. emit: { kitchens, pots, incense, tetPots, doors: [{ x, y, z }],
// crowns: [{ x, y, z, r }], flowers, paddies, fords, buds: the red flowers of the banana plants } in world
// units (paddies and fords: the cells of src/world/terrain.js).
export function createAmbient(scene, emit) {
  const box = new THREE.BoxGeometry(1, 1, 1);
  const mesh = new THREE.InstancedMesh(box, new THREE.MeshBasicMaterial({ color: 0xffffff }), MAX);
  mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 3), 3);
  mesh.frustumCulled = false;
  mesh.count = 0;
  scene.add(mesh);
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const pos = new THREE.Vector3();
  const scl = new THREE.Vector3();
  const color = new THREE.Color();
  let n = 0;
  // What a finger can touch here (#216: a child touched the fish that jumps and the red flower of the banana
  // plant, and nothing came): the fish of the last frame, and the answers that run now.
  let fish = null; // { x, y, z, t }: where the fish jumps, and the time of its last frame out of the water
  let clock = 0;
  let answers = []; // { kind, x, y, z, t0 }
  const put = (x, y, z, sx, sy, sz, c, turn = 0) => {
    if (n >= MAX) return;
    q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), turn);
    mesh.setMatrixAt(n, m4.compose(pos.set(x, y, z), q, scl.set(sx, sy, sz)));
    mesh.setColorAt(n, color.set(C[c]));
    n += 1;
  };

  return {
    // One frame. now: { t (seconds), night, wind: { x, z }, meal (a meal time), tet (a day of Tết),
    // horn: the top of the head of Nghé { x, y, z } on a night of the firefly, or null }.
    draw({ t, night = 0, wind = null, meal = false, tet = false, horn = null, fadeOf = () => 0 }) {
      n = 0;
      clock = t;
      const wx = wind?.x ?? 0.8;
      const wz = wind?.z ?? 0.6;
      // The kitchens and the rice pot smoke at the meals, the incense all the time.
      const column = (list, spec, colorOf) => {
        list.forEach((at, j) => {
          for (const p of puffsOf(spec, t, j)) put(at.x + wx * p.off, at.y + p.up, at.z + wz * p.off, p.size, p.size, p.size, colorOf(p.k));
        });
      };
      if (meal) {
        // The smoke of a roof that is pale before the hero goes with it (#230: it stood there alone).
        column((emit.kitchens ?? []).filter((k) => fadeOf(k.who) < FADE_MIN), KITCHEN, (k) => (k < 0.4 ? 'ashLight' : 'diep'));
        column(emit.pots ?? [], { every: 0.5, life: 1.8, rise: 0.8, base: 0.25 }, () => 'diep');
      }
      column(emit.incense ?? [], { every: 1.4, life: 4, rise: 0.5, base: 0.12 }, () => 'paperDeep');
      // Tết: the pot of bánh chưng steams all day, the trees have peach blossoms, and each door
      // has a green leaf (lá dong) on each post: no paper with writing in the time of the Hùng Kings (#223).
      if (tet) {
        column(emit.tetPots ?? [], { every: 0.5, life: 1.8, rise: 0.8, base: 0.3 }, () => 'diep');
        (emit.crowns ?? []).forEach((c, j) => {
          // The flowers of a tree that is pale before the hero go with it (#228: they hung alone in the air).
          if (fadeOf(c.who) >= FADE_MIN) return;
          for (let i = 0; i < 7; i++) {
            const a = hash(j * 7 + i) * Math.PI * 2;
            const up = 0.3 + hash(j * 13 + i) * 0.55;
            put(c.x + Math.cos(a) * c.r * 0.85, c.y + c.r * up, c.z + Math.sin(a) * c.r * 0.85, 0.34, 0.34, 0.34, i % 3 ? 'vermilionPale' : 'diep');
          }
        });
        for (const d of emit.doors ?? []) for (const side of [-1, 1]) put(d.x + side * 0.75, d.y + 0.9, d.z + 0.08, 0.22, 1.2, 0.05, 'green');
      }
      // A firefly on the horn of Nghé: it blinks in two steps.
      if (horn && night > 0.5) put(horn.x, horn.y + 0.1, horn.z, 0.14, 0.14, 0.14, Math.floor(t * 2) % 2 ? 'yellow' : 'yellowPale');
      const T = Math.floor(t / STEP) * STEP;
      if (night < 0.3) {
        // Butterflies over the flowers: each one loops over its flower, and its wings beat.
        const flowers = emit.flowers ?? [];
        for (let i = 0; i < Math.min(8, flowers.length); i++) {
          const f = flowers[Math.floor(hash(i + 1) * flowers.length)];
          const a = T * 0.8 + i * 1.7;
          const open = Math.abs(Math.sin(T * 9 + i)) > 0.5 ? 0.32 : 0.12;
          put(f.x + Math.cos(a) * 0.7, f.y + 0.5 + Math.sin(a * 1.7) * 0.15, f.z + Math.sin(a) * 0.7, open, 0.05, 0.2, i % 2 ? 'yellowPale' : 'diep', a);
        }
        // A dragonfly over the paddies: a quick dart to another paddy, then it hangs still.
        const paddies = emit.paddies ?? [];
        if (paddies.length) {
          const leg = Math.floor(t / 1.6);
          const from = paddies[Math.floor(hash(leg) * paddies.length)];
          const to = paddies[Math.floor(hash(leg + 1) * paddies.length)];
          const k = Math.min(1, (t / 1.6 - leg) / 0.2);
          const x = from.x + (to.x - from.x) * k + 0.5;
          const z = from.z + (to.z - from.z) * k + 0.5;
          put(x, from.y + 0.9, z, 0.5, 0.06, 0.08, 'indigo', Math.atan2(to.x - from.x, to.z - from.z) + Math.PI / 2);
          put(x, from.y + 0.93, z, 0.12, 0.03, 0.5, 'indigoPale', Math.atan2(to.x - from.x, to.z - from.z) + Math.PI / 2);
        }
      }
      // A fish jumps at the ford now and then: a short arc out of the water and back.
      const fords = emit.fords ?? [];
      if (fords.length) {
        const jump = Math.floor(t / 7);
        const k = (t - jump * 7) / 0.7;
        if (k < 1 && hash(jump + 99) < 0.7) {
          const f = fords[Math.floor(hash(jump) * fords.length)];
          put(f.x + 0.3 + k * 0.5, f.y + Math.sin(Math.PI * k) * 0.6, f.z + 0.5, 0.35, 0.14, 0.1, 'ashLight', 0.4);
          fish = { x: f.x + 0.5, y: f.y, z: f.z + 0.5, t };
        }
      }
      // The answers to a touch: the fish jumps again, higher; the red flower swings and two petals fall.
      answers = answers.filter((a) => t - a.t0 < JOY_TIME && t >= a.t0);
      for (const a of answers) {
        const k = (t - a.t0) / JOY_TIME;
        if (a.kind === 'fish') {
          put(a.x - 0.5 + k, a.y + Math.sin(Math.PI * k) * 1.1, a.z, 0.5, 0.2, 0.14, 'ashLight', 0.4);
          fish = { x: a.x, y: a.y, z: a.z, t };
        } else {
          put(a.x + Math.sin(k * Math.PI * 5) * 0.28 * (1 - k), a.y, a.z, 0.5, 0.7, 0.5, 'vermilionPale', k);
          for (const s of [-1, 1]) put(a.x + s * (0.3 + k * 0.5), a.y - k * 1.8, a.z + s * 0.2, 0.26, 0.06, 0.18, 'vermilion', k * 6 * s);
        }
      }
      mesh.count = n;
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    },
    // The things that a finger can touch now, for the hit test: { id, x, y, z, height }.
    joys() {
      const buds = (emit.buds ?? []).map((b, i) => ({ id: `bud:${i}`, kind: 'bud', x: b.x, y: b.y - 0.5, z: b.z, height: 1 }));
      return fish && clock - fish.t < FISH_STAYS ? [...buds, { id: 'fish', kind: 'fish', x: fish.x, y: fish.y - 0.3, z: fish.z, height: 1 }] : buds;
    },
    // A finger touched one of them: it answers. Returns the thing, or null.
    touch(id) {
      const j = this.joys().find((q) => q.id === id);
      if (!j) return null;
      answers = [...answers.filter((a) => a.id !== id), { id, kind: j.kind, x: j.x, y: j.y + (j.kind === 'bud' ? 0.5 : 0.3), z: j.z, t0: clock }];
      return j;
    },
    // The motes that the last frame drew (for the tests on a device).
    get count() { return n; },
    dispose() {
      scene.remove(mesh);
      mesh.material.dispose();
      mesh.dispose();
      box.dispose();
    },
  };
}
