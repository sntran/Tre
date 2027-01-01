// The sky of the dream (#234, src/world/dreamsky.js) as flat prints on two planes that look at the camera: the sun and
// the clouds behind all figures, and the cloud under the feet of the one who speaks in front of him or her.
import * as THREE from 'three';
import { COLORS, SUN, SPIN, INK_LINE, starOf, PUFFS, CURLS, CURL_LINE, CLOUDS, SEAT, driftOf } from '../world/dreamsky.js';

const BACK = 60; // blocks behind the one who speaks
const FRONT = 1.2; // blocks before
const LAYER = 0.02; // blocks between two sheets of one print

// One flat geometry from sheets: [{ g, color, z }].
function print(sheets) {
  const at = [];
  const colors = [];
  for (const { g, color, z = 0, x = 0, y = 0 } of sheets) {
    const flat = g.index ? g.toNonIndexed() : g;
    const p = flat.attributes.position;
    const c = new THREE.Color(color);
    for (let i = 0; i < p.count; i++) { at.push(p.getX(i) + x, p.getY(i) + y, z); colors.push(c.r, c.g, c.b); }
    flat.dispose();
    if (flat !== g) g.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  out.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  return out;
}
const disc = (r) => new THREE.CircleGeometry(r, 48);
const star = (more) => { const s = new THREE.Shape(starOf(more).map(([x, y]) => new THREE.Vector2(x, y))); return new THREE.ShapeGeometry(s); };

export function createDreamSky(layer) {
  const group = new THREE.Group();
  const material = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
  const rays = new THREE.Mesh(print([{ g: star(INK_LINE), color: COLORS.ink }, { g: star(0), color: COLORS.ray, z: LAYER }]), material);
  const face = new THREE.Mesh(print([
    { g: disc(SUN.ring + INK_LINE), color: COLORS.ink, z: LAYER * 2 }, { g: disc(SUN.ring), color: COLORS.ring, z: LAYER * 3 },
    { g: disc(SUN.line), color: COLORS.ray, z: LAYER * 4 }, { g: disc(SUN.core), color: COLORS.core, z: LAYER * 5 },
  ]), material);
  const cloud = print([
    ...PUFFS.map(([x, y, r]) => ({ g: disc(r + INK_LINE), x, y, color: COLORS.ink })),
    ...PUFFS.map(([x, y, r]) => ({ g: disc(r), x, y, color: COLORS.cloud, z: LAYER })),
    ...CURLS.map(([x, y, r, a, b]) => ({ g: new THREE.RingGeometry(r - CURL_LINE / 2, r + CURL_LINE / 2, 40, 1, a, b - a), x, y, color: COLORS.curl, z: LAYER * 2 })),
  ]);
  const clouds = CLOUDS.map(([, , size]) => { const m = new THREE.Mesh(cloud, material); m.scale.setScalar(size); return m; });
  const seat = new THREE.Mesh(cloud, material);
  seat.scale.setScalar(SEAT.size);
  const back = new THREE.Group();
  back.add(rays, face, ...clouds);
  group.add(back, seat);
  group.traverse((o) => { o.layers.set(layer); o.frustumCulled = false; });
  const way = new THREE.Vector3();
  return {
    group,
    // sun, feet: points of the world (blocks): the middle of the sun, and the feet of the one who speaks, or null. camera: looks
    // at the picture. t: seconds.
    place({ sun, feet }, camera, t) {
      camera.getWorldDirection(way);
      back.position.set(sun.x, sun.y, sun.z).addScaledVector(way, BACK);
      back.quaternion.copy(camera.quaternion);
      rays.rotation.z = -t * SPIN;
      clouds.forEach((m, i) => m.position.set(driftOf(CLOUDS[i][0], t), CLOUDS[i][1], LAYER * (8 + i * 3)));
      seat.visible = Boolean(feet);
      if (!feet) return;
      seat.position.set(feet.x, feet.y, feet.z).addScaledVector(way, -FRONT);
      seat.quaternion.copy(camera.quaternion);
      seat.translateY(-SEAT.down);
    },
    dispose() {
      for (const m of [rays, face, seat]) m.geometry.dispose();
      material.dispose();
    },
  };
}
