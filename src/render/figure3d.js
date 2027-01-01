// The figures of the world in three.js. The renderer reads the world state and never changes it.
// Each entity with `position` and `look` gets a figure of parts (src/world/figures.js). All the
// parts of all the figures are one InstancedMesh (one box for each part, with its matrix and its
// color), their ink outlines are one more, and their shadows one more: three draw calls for all
// the people and animals. The motion is smooth between two steps of the world. A figure near the
// hero draws its fine version (a grid of quarter blocks, src/world/fine.js), a far one its coarse
// version, and a figure out of the view draws nothing (src/world/lod.js). Hair, cloth, and tails
// move with the walk of the figure and the wind of the world (src/world/sway.js).
import * as THREE from 'three';
import { colorIndex, toneRgb, FACE_TONES } from '../world/voxel.js';
import { figureOf, drawable } from '../world/figures.js';
import { createAnimator, animate } from '../world/animate.js';
import { trackCarries, flightAt } from '../world/carry.js';
import { asleepScale } from '../world/fine.js';
import { detailFor, inView, lodFor, reachOf } from '../world/lod.js';
import { createSway, swayStep } from '../world/sway.js';
import { C } from './palette.js';
import { edgeOf } from '../world/light.js';

// One unit of a fine figure is a quarter block; the coarse figures and the things keep a grid of
// half blocks (the field `grid` of a figure, in blocks).
export const FIGURE_UNIT = 0.25;
export const STAGE = 1; // the layer of the camera for the dream (src/render/voxel.js)
const HULL = 0.046; // the ink outline around each part, in blocks (the same for both levels)
const MAX_PARTS = 4096;
const MAX_SLICES = 1024;
const MAX_FIGURES = 512;
const MAX_PUFFS = 64;
const MAX_HERO_PARTS = 256;
// The hero behind a house, a tree, a person, or an animal shows through as a pale yellow outline
// (#87: the people turned pale in front of the hero, and the hero did not show at all). The color
// is the light edge of the hero at night (#65): an ink line did not show on dark clothes. The copy
// of the hero for the outline comes this many blocks toward the camera, so that a part of the hero
// never draws an outline over the hero.
const XRAY_NEAR = 0.5;
const XRAY_HULL = 2.4; // the outline is this many times the ink of a part
const WADE = 0.4; // blocks: how deep the feet go in the surf (the sea is 0.5 over the sand)
const RIDER = 0.75; // world units: the seat of a rider over the ground, on the back of Nghé (#171: the hero sat low, and an outline showed behind Gióng)
const STRETCH = 0.12; // the part of its height that a growing figure adds for each step (one head)
// The night (0 to 1): the ink is softer at night. The color of the dusk is one multiply layer over
// the frame (see the village scene), not a tint in the shaders.
export const night = { value: 0 };

// A box of size 1 with the tone of each face (+x, -x, +y, -y, +z, -z) as an attribute.
function unitBox() {
  const g = new THREE.BoxGeometry(1, 1, 1);
  const tones = [FACE_TONES.px, FACE_TONES.nx, FACE_TONES.py, FACE_TONES.ny, FACE_TONES.pz, FACE_TONES.nz];
  const t = [];
  for (let f = 0; f < 6; f++) for (let i = 0; i < 4; i++) t.push(tones[f]);
  g.setAttribute('faceTone', new THREE.Float32BufferAttribute(t, 1));
  return g;
}

// A slice of size 1 with three corners (0, 0), (1, 0), and (0, 1), one high (#228: the cut of a cake is a straight line,
// also from corner to corner). The matrix of an instance gives it any three corners. edge: 0 for the top and the
// bottom, 1 to 3 for its sides; the tone of a side comes from where it looks (the attribute tones of the instance).
function unitSlice() {
  const g = new THREE.BufferGeometry();
  const [a, b, c] = [[0, 0], [1, 0], [0, 1]];
  const pos = [];
  const tones = [];
  const edges = [];
  const add = (points, tone, edge) => { for (const p of points) { pos.push(...p); tones.push(tone); edges.push(edge); } };
  const at = ([x, z], y) => [x, y, z];
  add([at(a, 0.5), at(c, 0.5), at(b, 0.5)], FACE_TONES.py, 0);
  add([at(a, -0.5), at(b, -0.5), at(c, -0.5)], FACE_TONES.ny, 0);
  for (const [i, [p, q]] of [[a, b], [b, c], [c, a]].entries()) add([at(p, -0.5), at(p, 0.5), at(q, 0.5), at(p, -0.5), at(q, 0.5), at(q, -0.5)], 1, i + 1);
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('faceTone', new THREE.Float32BufferAttribute(tones, 1));
  g.setAttribute('edge', new THREE.Float32BufferAttribute(edges, 1));
  return g;
}
// The corners of a slice in the order that the unit slice needs, and the tone of each side: a mix of the tones of the
// two flat sides that it is between.
function sliceOf(tri) {
  const [a, b, c] = tri;
  const turned = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) < 0 ? [a, c, b] : [a, b, c];
  const tones = [0, 1, 2].map((i) => {
    const [p, q] = [turned[i], turned[(i + 1) % 3]];
    const [nx, nz] = [q[1] - p[1], p[0] - q[0]];
    const l = nx * nx + nz * nz || 1;
    return ((nx > 0 ? FACE_TONES.px : FACE_TONES.nx) * nx * nx + (nz > 0 ? FACE_TONES.pz : FACE_TONES.nz) * nz * nz) / l;
  });
  return { corners: turned, tones };
}
const sliceMatrix = (out, { corners: [a, b, c] }, h) => out.set(b[0] - a[0], 0, c[0] - a[0], a[0], 0, h, 0, 0, b[1] - a[1], 0, c[1] - a[1], a[1], 0, 0, 0, 1);
// A figure that leans (skew: how far its top goes to the side, for each unit of its height).
const leanMatrix = (out, [x, z]) => out.set(1, x, 0, 0, 0, 1, 0, 0, 0, z, 1, 0, 0, 0, 0, 1);

// The tone of a face is the color mixed with ink, as in src/world/voxel.js (toneRgb).
function partsMaterial(slices = false) {
  const ink = new THREE.Color(C.ink);
  return new THREE.ShaderMaterial({
    uniforms: { uInk: { value: new THREE.Vector3(ink.r, ink.g, ink.b) } },
    vertexShader: `
      attribute float faceTone; attribute float plain;
      ${slices ? 'attribute float edge; attribute vec3 tones;' : ''}
      uniform vec3 uInk;
      varying vec3 vColor;
      varying float vSee;
      void main() {
        float mark = mod(plain, 2.0);
        vSee = plain > 1.5 ? 1.0 : 0.0;
        float side = ${slices ? 'edge < 0.5 ? faceTone : edge < 1.5 ? tones.x : edge < 2.5 ? tones.y : tones.z' : 'faceTone'};
        float tone = mark > 0.5 ? 1.0 : side;
        vColor = instanceColor * tone + uInk * (1.0 - tone);
        gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      varying vec3 vColor;
      varying float vSee;
      ${SEE_STIPPLE}
      void main() {
        if (seeHole(vSee)) discard;
        gl_FragColor = vec4(vColor, 1.0);
      }`,
  });
}

// A figure in front of the work (#147) is see-through: every other pixel of it does not draw (a
// stipple on the screen, as the fade of a house, #53), so that the thing behind it shows. The
// attribute plain is 1 for a mark (no face tone) plus 2 for a see-through figure.
const SEE_STIPPLE = `
  bool seeHole(float see) {
    return see > 0.5 && mod(floor(gl_FragCoord.x) + floor(gl_FragCoord.y), 2.0) < 1.0;
  }`;
// The ink outline of the parts, with the same stipple: the line of a see-through figure is dotted.
function hullsMaterial() {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide,
    vertexShader: `
      attribute float plain;
      varying vec3 vColor;
      varying float vSee;
      void main() {
        vColor = instanceColor;
        vSee = plain > 1.5 ? 1.0 : 0.0;
        gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      varying vec3 vColor;
      varying float vSee;
      ${SEE_STIPPLE}
      void main() {
        if (seeHole(vSee)) discard;
        gl_FragColor = vec4(vColor, 1.0);
      }`,
  });
}

// One figure as meshes in its rest pose, for a portrait (src/render/portrait.js): the parts with the
// same flat tones as in the world, and their ink outline. look: a look of
// data/figures.json; facing: the turn of the figure (radians); arms: { armL, armR }: how far an arm turns, [to the
// front, to the right of the picture] (radians). Return { group, head (the point of
// the head in the world, or null), height, dispose }.
export function figureMeshes(look, { detail = 'fine', facing = 0, arms = null } = {}) {
  const figure = figureOf(look, detail);
  const grid = figure.grid ?? 0.5;
  const unit = figure.scale * grid;
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  body.scale.setScalar(unit);
  const nodes = { body };
  const list = [];
  for (const p of figure.parts) {
    const node = new THREE.Group();
    node.position.set(p.at[0], p.at[1], p.at[2]);
    if (p.turn) node.rotation.y = p.turn;
    if (arms?.[p.name]) [node.rotation.x, node.rotation.z] = arms[p.name];
    (nodes[p.parent] ?? body).add(node);
    nodes[p.name] = node;
    if (p.color) list.push({ node, p, rgb: toneRgb(colorIndex(p.color), 1) });
  }
  root.rotation.y = facing;
  root.updateMatrixWorld(true);
  const box = unitBox();
  const n = list.length;
  const slices = createSlices(Math.max(1, list.filter((x) => x.p.tri).length));
  const plain = new THREE.InstancedBufferAttribute(new Float32Array(Math.max(1, n)), 1);
  box.setAttribute('plain', plain);
  const parts = new THREE.InstancedMesh(box, partsMaterial(), Math.max(1, n));
  parts.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(Math.max(1, n) * 3), 3);
  const hulls = new THREE.InstancedMesh(box, new THREE.MeshBasicMaterial({ color: new THREE.Color(C.ink), side: THREE.BackSide }), Math.max(1, n));
  const hull = HULL / unit;
  const m4 = new THREE.Matrix4();
  const local = new THREE.Matrix4();
  const tmp = new THREE.Matrix4();
  const color = new THREE.Color();
  let i = 0;
  for (const { node, p, rgb } of list) {
    const [w, h, d] = p.size;
    if (figure.skew) node.matrixWorld.copy(body.matrixWorld).multiply(leanMatrix(tmp, figure.skew)).multiply(node.matrix);
    if (p.tri) {
      slices.add(node.matrixWorld, sliceOf(p.tri), h, color.setRGB(rgb[0], rgb[1], rgb[2]), p.mark ? 1 : 0);
      continue;
    }
    m4.multiplyMatrices(node.matrixWorld, local.makeTranslation(0, p.pivotTop ? -h / 2 : p.pivotBottom ? h / 2 : 0, 0));
    parts.setMatrixAt(i, tmp.multiplyMatrices(m4, local.makeScale(w, h, d)));
    // A mark and a part with noInk (a nose) have no ink outline.
    hulls.setMatrixAt(i, p.mark || p.noInk ? tmp.makeScale(0, 0, 0) : tmp.multiplyMatrices(m4, local.makeScale(w + hull, h + hull, d + hull)));
    parts.setColorAt(i, color.setRGB(rgb[0], rgb[1], rgb[2]));
    plain.array[i] = p.mark ? 1 : 0;
    i += 1;
  }
  parts.count = i;
  hulls.count = i;
  slices.done();
  const group = new THREE.Group();
  for (const m of [parts, hulls, slices.mesh]) {
    m.frustumCulled = false;
    if (m.count) group.add(m);
  }
  const head = nodes.head ? new THREE.Vector3().setFromMatrixPosition(nodes.head.matrixWorld) : null;
  return {
    group,
    head,
    height: figure.height * unit,
    crown: (figure.crown ?? figure.height) * unit,
    dispose() {
      for (const m of [parts, hulls]) m.material.dispose();
      box.dispose();
      slices.dispose();
    },
  };
}

// The slices with three corners of all figures: one more instanced mesh, that draws nothing when no figure has one.
function createSlices(max) {
  const g = unitSlice();
  const plain = new THREE.InstancedBufferAttribute(new Float32Array(max), 1);
  const tones = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3);
  g.setAttribute('plain', plain);
  g.setAttribute('tones', tones);
  const mesh = new THREE.InstancedMesh(g, partsMaterial(true), max);
  mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3);
  mesh.frustumCulled = false;
  mesh.count = 0;
  const m = new THREE.Matrix4();
  const v = new THREE.Vector3();
  // The true box of the slices, for the frame of a portrait: the box of three.js takes the whole square of each one.
  const bounds = new THREE.Box3();
  let n = 0;
  return {
    mesh,
    add(at, slice, h, color, kind) {
      if (n >= max) return;
      if (!n) bounds.makeEmpty();
      for (const [x, z] of slice.corners) for (const y of [-h / 2, h / 2]) bounds.expandByPoint(v.set(x, y, z).applyMatrix4(at));
      mesh.setMatrixAt(n, sliceMatrix(m, slice, h).premultiply(at));
      mesh.setColorAt(n, color);
      plain.array[n] = kind;
      tones.array.set(slice.tones, n * 3);
      n += 1;
    },
    done() {
      if (n || mesh.count) for (const a of [mesh.instanceMatrix, mesh.instanceColor, plain, tones]) a.needsUpdate = true;
      mesh.count = n;
      mesh.boundingBox = bounds;
      mesh.visible = n > 0;
      n = 0;
    },
    dispose() {
      mesh.material.dispose();
      mesh.dispose();
      g.dispose();
    },
  };
}

// The layer of all figures. lookOf(key): the look of a key (see data/figures.json).
// The pose that the act of an entity asks for (a raid: an enemy on a trap sits, a stunned general
// kneels, the general lifts his staff; Nghé lowers her horns in a charge; the fisher holds up a
// fish).
const WANTS = { up: 'up', point: 'point', catch: 'lift', sit: 'rest', eat: 'eat', sleep: 'rest', rest: 'rest', stunned: 'rest', happy: 'happy', shake: 'shake', stretch: 'stretch', sword: 'lift', horns: 'horns', charge: 'horns', pole: 'pole', laugh: 'happy', wave: 'wave' };
const PULSE = 0.4; // seconds: a figure pulses once when the action button acts on it
const LIE_UP = 0.35; // blocks: a person who lies on the side is this high over the ground
const GLOW_BEAT = 1.4; // seconds: one slow breath of the glow of the thing to touch next
const MAX_GLOWS = 64;
const HOP = 0.5; // seconds of the hop of a dancer (the hop of src/core/world/systems/hamlet.js)
const HOP_UP = 0.7; // blocks: the height of the hop

// camera: the camera of the view (for the culling); without it, every figure draws. detail: one
// level for all figures ('fine' or 'coarse', for the page of the figures); without it, the level
// follows the distance from the hero, and the line of that distance follows zoom() (the zoom level
// of the camera).
// The stages of the mist for a figure, as for the land (src/render/voxel.js): the colors get pale
// (all paper at 0.45), then only the ink outline stays, then nothing (mist: 0 to 1).
const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const PAPER_RGB = [1, 3, 5].map((i) => parseInt(C.paper.slice(i, i + 2), 16) / 255);

export function createFigureLayer(scene, lookOf, { camera = null, detail = null, zoom = () => 0, mistAt = () => 0 } = {}) {
  const box = unitBox();
  const plain = new THREE.InstancedBufferAttribute(new Float32Array(MAX_PARTS), 1);
  box.setAttribute('plain', plain);
  const parts = new THREE.InstancedMesh(box, partsMaterial(), MAX_PARTS);
  parts.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(MAX_PARTS * 3), 3);
  const slices = createSlices(MAX_SLICES);
  scene.add(slices.mesh);
  // The ink outlines have a color for each part: ink, or the light edge of the hero at night (#65).
  const hulls = new THREE.InstancedMesh(box, hullsMaterial(), MAX_PARTS);
  hulls.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(MAX_PARTS * 3), 3);
  const INK = new THREE.Color(C.ink);
  const EDGE = { yellowPale: new THREE.Color(C.yellowPale) };
  let lamp = false;
  let night = 0; // the night of the world (world.sky.night)
  const disc = new THREE.CircleGeometry(1, 20).rotateX(-Math.PI / 2);
  // A flat, dark disc under each figure, so that the child finds the hero in a busy frame.
  const shadows = new THREE.InstancedMesh(disc, new THREE.MeshBasicMaterial({
    color: new THREE.Color(C.ink), transparent: true, opacity: 0.32, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  }), MAX_FIGURES);
  for (const m of [parts, hulls, shadows]) {
    m.frustumCulled = false;
    m.count = 0;
    scene.add(m);
  }
  shadows.renderOrder = 1;
  // The outline of a covered hero: first the pixels where the hero shows (stencil bit 4), then a
  // mask of the parts of the hero that something covers (stencil bit 2; bit 1 is the mask of the
  // faded houses, src/render/voxel.js), and then the pale line around the mask, only where
  // something covers the hero and the hero does not show. A part of the hero behind another part
  // of the hero (an arm behind the body) draws no line over the hero. All three draw after all.
  const xray = { depthWrite: false, depthFunc: THREE.GreaterDepth, transparent: true, stencilWrite: true, stencilRef: 2, stencilFuncMask: 2, stencilWriteMask: 2 };
  const xSelf = new THREE.InstancedMesh(box, new THREE.MeshBasicMaterial({
    colorWrite: false, depthWrite: false, transparent: true, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4,
    stencilWrite: true, stencilRef: 4, stencilFuncMask: 4, stencilWriteMask: 4, stencilFunc: THREE.AlwaysStencilFunc, stencilZPass: THREE.ReplaceStencilOp,
  }), MAX_HERO_PARTS);
  const xMask = new THREE.InstancedMesh(box, new THREE.MeshBasicMaterial({ ...xray, colorWrite: false, stencilFunc: THREE.AlwaysStencilFunc, stencilZPass: THREE.ReplaceStencilOp }), MAX_HERO_PARTS);
  const xLine = new THREE.InstancedMesh(box, new THREE.MeshBasicMaterial({ ...xray, color: new THREE.Color(C.yellowPale), stencilRef: 0, stencilFuncMask: 6, stencilFunc: THREE.EqualStencilFunc, stencilZPass: THREE.KeepStencilOp }), MAX_HERO_PARTS);
  for (const [m, k] of [[xSelf, 29], [xMask, 30], [xLine, 31]]) {
    m.frustumCulled = false;
    m.count = 0;
    m.renderOrder = k;
    scene.add(m);
  }
  const near = new THREE.Vector3();
  const nearM = new THREE.Matrix4();
  // The cue: the thing to touch next breathes a little bigger, with a thin warm ring on the ground
  // at its edge (the things in glowing, the places in glowSpots). The ring never covers the thing
  // or the hero (#44): it is only a rim, and a thing at the feet of the hero has none.
  // The ring has a depth test: the thing and the hero stand over it. A house in front of a thing
  // fades when the hero is behind it (src/world/fade.js).
  const ring = new THREE.RingGeometry(0.86, 1, 28).rotateX(-Math.PI / 2);
  const glowMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(C.vermilion), transparent: true, opacity: 0.5, depthWrite: false });
  const glows = new THREE.InstancedMesh(ring, glowMat, MAX_GLOWS);
  glows.frustumCulled = false;
  glows.count = 0;
  glows.renderOrder = 10;
  scene.add(glows);
  let glowing = new Set();
  let allShadows = true; // false: only the hero and the things to touch (src/core/pace.js)
  let ringed = new Set(); // the glowing things with a ring of their own (not the things of a heap)
  let glowSpots = [];
  let bobbing = new Set(); // the things that bob while a line of a talk names them (#62)
  let glowT = 0;
  // The target of the action button: a thicker ink outline and a soft, still light under it (or on
  // its place); a ghost: a pale figure where a thing will go on a line (docs/TASKS.md).
  const lightMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(C.diep), transparent: true, opacity: 0.55, depthWrite: false });
  const light = new THREE.InstancedMesh(disc, lightMat, 1);
  light.frustumCulled = false;
  light.count = 0;
  light.renderOrder = 9;
  scene.add(light);
  let targetId = null;
  let targetSpot = null;
  let ghost = null; // { look, x, y, z, facing } in half blocks
  let seeing = new Set(); // the figures in front of the work: pale and see-through (#147)
  // The figures that show through what covers them as an outline, as the hero does: a post behind
  // a soldier of a raid (#186: a see-through soldier was a ghost to a child of five).
  let through = new Set();
  // Dust puffs: small pale boxes behind a running hero.
  const dust = new THREE.InstancedMesh(box, new THREE.MeshBasicMaterial({ color: new THREE.Color(C.paperDeep), transparent: true, opacity: 0.7, depthWrite: false }), MAX_PUFFS);
  dust.frustumCulled = false;
  dust.count = 0;
  scene.add(dust);
  const puffs = [];
  // Leaves of a success (#62): small flat leaves in green, yellow, and red that fly up and fall
  // slowly. They have their own light (a basic material), so that they show also at night.
  const leafMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.15, 0.6), new THREE.MeshBasicMaterial({ color: 0xffffff }), MAX_PUFFS);
  leafMesh.frustumCulled = false;
  leafMesh.count = 0;
  scene.add(leafMesh);
  const LEAF_COLORS = [C.green, C.yellow, C.vermilion, C.greenPale].map((c) => new THREE.Color(c));
  const SPARK_COLORS = [C.yellow, C.vermilion].map((c) => new THREE.Color(c));
  const leaves = [];
  // Drops of a splash: small white boxes that fly up and fall back into the water.
  const spray = new THREE.InstancedMesh(box, new THREE.MeshBasicMaterial({ color: new THREE.Color(C.diep) }), MAX_PUFFS);
  spray.frustumCulled = false;
  spray.count = 0;
  scene.add(spray);
  const drops = [];

  // The dream has the figures, and not the world (#234).
  for (const m of [parts, slices.mesh, hulls, glows]) m.layers.enable(STAGE);

  const figures = new Map(); // entity id -> figure
  const m4 = new THREE.Matrix4();
  const local = new THREE.Matrix4();
  const tmp = new THREE.Matrix4();
  const rot = new THREE.Matrix4();
  const scl = new THREE.Vector3();
  const color = new THREE.Color();

  // A figure at one level of detail: a tree of plain three.js groups (no meshes) that gives the
  // matrix of each part.
  function build(look, detail) {
    const figure = figureOf(look, detail);
    const grid = figure.grid ?? 0.5;
    const root = new THREE.Group();
    const body = new THREE.Group();
    root.add(body);
    body.scale.setScalar(figure.scale * grid);
    const nodes = { body };
    const list = [];
    for (const p of figure.parts) {
      const node = new THREE.Group();
      node.position.set(p.at[0], p.at[1], p.at[2]);
      if (p.turn) node.rotation.y = p.turn;
      (nodes[p.parent] ?? body).add(node);
      nodes[p.name] = node;
      if (!p.color) continue;
      list.push({ name: p.name, node, size: p.size, pivotTop: p.pivotTop, pivotBottom: p.pivotBottom, mark: p.mark, noInk: p.noInk, rgb: toneRgb(colorIndex(p.color), 1), slice: p.tri ? sliceOf(p.tri) : null });
    }
    // The parts that hang: the node, its kind, and its side (an ear on the left turns the other way).
    const hangs = figure.parts.filter((p) => p.hang && nodes[p.name]).map((p) => ({ name: p.name, node: nodes[p.name], kind: p.hang, up: p.pivotBottom, side: p.at[0] < 0 ? -1 : 1 }));
    const unit = figure.scale * grid;
    return { figure, root, body, nodes, parts: list, hangs, unit, hull: HULL / unit, height: figure.height * unit, reach: reachOf(figure.parts) * unit };
  }
  const tmpDir = new THREE.Vector3();
  const frustum = new THREE.Frustum();
  const view = new THREE.Matrix4();
  let planes = null;

  let wind = null; // the wind of the world: { x, z, strength }
  const lerpAngle = (a, b, t) => {
    const d = ((((b - a + Math.PI) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)) - Math.PI;
    return a + d * t;
  };

  // The things in the hands, and the things in flight between the ground and the hands
  // (src/world/carry.js): a person shows the thing in the hands at the end of a pick-up flight, and
  // a put thing shows at its place at the end of a put-down flight. The person bends a little.
  const holding = new Map();
  const places = new Map();
  let flights = [];
  let synced = false;
  const until = (list, key, id) => list.filter((fl) => fl[key] === id).reduce((m, fl) => Math.max(m, fl.start + fl.steps), -1);

  return {
    // The look of a figure changed under the same key (the band of the hero, #198): build it again.
    forget(id) { figures.delete(id); },
    // After each step of the world: note the new place of each entity, and add or remove figures.
    // lamp: a scene in the light of a lamp goes on (#213). cast(id): is this figure in the picture (the dream, #234)?
    sync(world, { lamp: inLight = false, cast = null } = {}) {
      lamp = inLight;
      const seen = new Set();
      wind = world.wind ?? null;
      night = cast ? 0 : world.sky?.night ?? 0;
      const tick = world.tick ?? 0;
      flights = [...flights.filter((fl) => tick < fl.start + fl.steps), ...trackCarries(holding, world.entities, tick, synced, undefined, places)];
      synced = true;
      const flying = flights.map((fl) => ({ id: `flight:${fl.start}:${fl.by}:${fl.hide ?? ''}`, look: fl.look, position: flightAt(fl, tick) })).filter((x) => x.position);
      const ghostEnt = ghost ? { id: 'ghost', ghost: true, bright: Boolean(ghost.bright), see: Boolean(ghost.see), look: ghost.look, position: { x: ghost.x, y: ghost.y, z: ghost.z, facing: ghost.facing ?? 0 } } : null;
      for (const e of [...world.entities, ...flying, ...(ghostEnt ? [ghostEnt] : [])]) {
        if (!drawable(e) || (cast && !cast(e.id))) continue;
        if (until(flights, 'hide', e.id) > tick) continue;
        seen.add(e.id);
        const p = e.position;
        let f = figures.get(e.id);
        const now = { x: p.x, y: p.y, z: p.z, facing: p.facing ?? 0 };
        // A new look (a pot that breaks, a lantern in the hand): a new figure at the same place.
        const carry = until(flights.filter((fl) => fl.pick), 'by', e.id) > tick ? null : e.carry;
        const key = carry ? `${e.look}+${carry}` : e.look;
        if (f && f.look !== key) {
          figures.delete(e.id);
          f = null;
        }
        if (!f) {
          f = { id: e.id, look: key, lookData: lookOf(e.look, carry), levels: {}, detail: null };
          const coarse = figureOf(f.lookData, 'coarse');
          f.anim = createAnimator(coarse.kind);
          // How the figure holds a thing in the hands (src/world/carry.js), for the pose of the arms.
          f.hold = coarse.hold ?? null;
          // The lift and the sink of a pose are in the units of the coarse figure.
          f.poseUnit = coarse.scale * (coarse.grid ?? 0.5);
          f.curr = now;
          f.shownY = p.y;
          figures.set(e.id, f);
        }
        f.prev = f.curr;
        f.curr = now;
        // A jump (a ferry, a door): no smooth motion between the two places.
        if (Math.hypot(f.curr.x - f.prev.x, f.curr.z - f.prev.z) > 6) {
          f.prev = { ...f.curr };
          f.shownY = f.curr.y;
        }
        f.speed = e.riding ? 0 : (e.motion?.speed ?? 0) / 2;
        // The velocity in blocks a second, for the parts that hang.
        f.vel = { x: (e.motion?.vx ?? 0) / 2, z: (e.motion?.vz ?? 0) / 2 };
        f.control = Boolean(e.control);
        f.lie = Boolean(e.lie);
        f.asleep = Boolean(e.asleep);
        f.stretch = Number(e.stretch ?? 0);
        f.ghost = Boolean(e.ghost);
        f.bright = Boolean(e.bright);
        f.see = Boolean(e.see);
        f.running = (e.motion?.speed ?? 0) > 11;
        // A rider sits on the back of Nghé (riding: true), or at a seat of its own (riding: the height
        // in world units, as Gióng on his iron horse); a swimmer at the ford is a little lower in the water;
        // in the surf the feet sink into the sand, so that the water comes to the knee.
        f.sits = Boolean(e.sits); // the feet are in the mat then: the line of a covered hero would draw them on it
        f.offset = (e.sits ? e.sits.seat : e.riding ? (typeof e.riding === 'number' ? e.riding : RIDER) : 0) - (e.motion?.wade ? WADE : e.motion?.shallow && !e.control ? 0.3 : 0);
        // A dancer of the drum dance hops on its beat, and Nghé hops with the child on her back: up and down in a short
        // arc. The picture follows it at once (#230: the hop of Nghé was so soft that a child only heard her).
        f.hopUp = e.hop ? Math.sin(Math.PI * Math.min(1, e.hop.t / HOP)) * HOP_UP : 0;
        // The person of a task cheers at a success (#62): one jump, or two jumps and a wave at the end.
        const cheering = e.cheer ? (e.cheer.t < e.cheer.hops * e.cheer.hop ? 'jump' : 'wave') : null;
        if (cheering === 'jump') f.offset += Math.sin(Math.PI * ((e.cheer.t / e.cheer.hop) % 1)) * HOP_UP;
        // The pose that the state asks for: riding, rest, joy, a wave, and the bend of grass.
        // A mentor that points (the gesture of a move) comes before the act of the plan.
        // A jump: a crouch, then the pose in the air. At the landing, a puff of dust at the feet.
        if (f.jumping && !e.jump && !e.fall && !e.motion?.shallow) {
          for (let i = 0; i < 4; i++) puffs.push({ x: p.x / 2 + Math.cos(i * 1.6) * 0.35, y: p.y / 2, z: p.z / 2 + Math.sin(i * 1.6) * 0.35, age: 0 });
        }
        f.jumping = Boolean(e.jump);
        const jump = e.jump ? (e.jump.crouch > 0 ? 'crouch' : 'jump') : null;
        const reach = until(flights, 'by', e.id) > tick ? 'reach' : null;
        f.want = e.riding || e.sits ? 'ride' : e.nod ? 'nod' : jump ?? cheering ?? (e.hop ? 'jump' : null) ?? reach ?? WANTS[e.pose ?? e.gesture?.act ?? e.act] ?? (e.react?.waving > 0 ? 'wave' : null);
        f.arm = e.arm ?? null;
        f.bend = e.react?.bend ?? null;
        // A tap on a sleeping animal: its ear flicks (in two held positions, as a print).
        f.flick = e.flick ?? 0;
        // A plank that tips or wobbles turns about its near end.
        f.tilt = e.tilt ?? 0;
      }
      for (const id of [...figures.keys()]) if (!seen.has(id)) figures.delete(id);
    },
    // Each frame: t (0 to 1) is the time between the last two steps.
    draw(t, dt) {
      let n = 0;
      let s = 0;
      let g = 0;
      let lit = false;
      glowT += dt;
      const breath = 0.5 - 0.5 * Math.cos((2 * Math.PI * glowT) / GLOW_BEAT);
      glowMat.opacity = 0.45 + 0.35 * breath;
      // The planes of the view, for the culling (plain numbers for src/world/lod.js).
      if (camera) {
        camera.updateMatrixWorld();
        frustum.setFromProjectionMatrix(view.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
        planes = frustum.planes.map((p) => ({ nx: p.normal.x, ny: p.normal.y, nz: p.normal.z, d: p.constant }));
      }
      const heroFig = [...figures.values()].find((f) => f.control) ?? null;
      const hero = heroFig?.curr ?? null;
      const lod = lodFor(zoom());
      // The way to the camera, for the outline of a covered hero. xn counts the parts of the outline.
      let xn = 0;
      if (camera) {
        camera.getWorldDirection(tmpDir);
        near.copy(tmpDir).multiplyScalar(-XRAY_NEAR);
      }
      for (const f of figures.values()) {
        const a = f.prev;
        const b = f.curr;
        const x = a.x + (b.x - a.x) * t;
        const z = a.z + (b.z - a.z) * t;
        // A step up or down is smooth. In a jump the height follows the arc between the steps.
        if (f.jumping) f.shownY = a.y + (b.y - a.y) * t + f.offset * 2;
        else f.shownY += (b.y + f.offset * 2 - f.shownY) * Math.min(1, dt * 14);
        // Dust behind a running hero.
        if (f.control && f.running) {
          f.dust = (f.dust ?? 0) - dt;
          if (f.dust <= 0) {
            f.dust = 0.07;
            puffs.push({ x: x / 2 - Math.sin(b.facing) * 0.4, y: b.y / 2, z: z / 2 - Math.cos(b.facing) * 0.4, age: 0 });
          }
        }
        f.at = { x: x / 2, y: f.shownY / 2 + (f.hopUp ?? 0), z: z / 2 };
        // A figure deep in the mist is paper: it draws nothing. The hero always draws.
        const mist = f.control ? 0 : mistAt(f.at.x, f.at.z);
        if (mist >= 0.78) continue;
        // A ghost is pale, as a thing far in the mist; a bright ghost (the chalk, #80) is as bright as
        // the thing. People and animals keep their colors: a covered hero shows as an outline (#87).
        // A see-through ghost (the first chalk, #109) is pale also when it is bright.
        const see = seeing.has(f.id);
        const pale = (f.ghost && (!f.bright || f.see)) || see ? 0.6 : smooth(0, 0.45, mist);
        const tint = (rgb) => color.setRGB(rgb[0] + (PAPER_RGB[0] - rgb[0]) * pale, rgb[1] + (PAPER_RGB[1] - rgb[1]) * pale, rgb[2] + (PAPER_RGB[2] - rgb[2]) * pale);
        // The animation goes on for every figure, so that a figure that comes into the view is in
        // step.
        const pose = animate(f.anim, { speed: f.speed, dt, want: f.want, hold: f.hold, arm: f.arm });
        // The level of detail: fine near the hero, coarse far away (src/world/lod.js).
        const dist = hero ? Math.hypot(b.x - hero.x, b.z - hero.z) / 2 : 0;
        f.detail = detail ?? detailFor(f.detail, dist, lod);
        const L = (f.levels[f.detail] ??= build(f.lookData, f.detail));
        f.height = L.height;
        // A figure out of the view draws nothing (and casts no shadow).
        if (planes && !inView(planes, { x: f.at.x, y: f.at.y + L.height / 2, z: f.at.z }, Math.max(1, L.height, L.reach))) continue;
        L.root.position.set(f.at.x, f.at.y, f.at.z);
        if (bobbing.has(f.id)) L.root.position.y += 0.1 + 0.2 * breath;
        L.root.rotation.y = lerpAngle(a.facing, b.facing, t);
        // A person who lies on a mat lies on the side, the face to the camera side of the facing
        // (#113: Gióng lies as the legend tells, "đặt đâu thì nằm đấy").
        L.root.rotation.z = f.lie ? Math.PI / 2 : 0;
        if (f.lie) L.root.position.y += LIE_UP;
        // The thing that the action button acted on pulses once (a little bigger, then back).
        if (f.pulse > 0) f.pulse = Math.max(0, f.pulse - dt);
        // A thing that hops at its word of a count (#191).
        if (f.jump > 0) {
          f.jump = Math.max(0, f.jump - dt);
          L.root.position.y += Math.sin(Math.PI * (1 - f.jump / HOP)) * HOP_UP;
        }
        const glow = glowing.has(f.id);
        L.root.scale.setScalar((f.pulse > 0 ? 1 + 0.18 * Math.sin(Math.PI * (1 - f.pulse / PULSE)) : 1) * (glow ? 1 + 0.08 * breath : 1));
        // A figure that grows (Gióng at each ten bowls, #147) stretches up slowly to its new height,
        // so that the child sees the change: STRETCH of the height for each step.
        f.shownStretch = (f.shownStretch ?? f.stretch) + (f.stretch - (f.shownStretch ?? f.stretch)) * Math.min(1, dt * 1.5);
        if (f.shownStretch) L.root.scale.y *= 1 + STRETCH * f.shownStretch;
        const r = Math.max(1, Math.min(1.8, L.height * 0.7)) * (0.9 + 0.2 * breath);
        const heroIn = heroFig?.at && Math.hypot(heroFig.at.x - f.at.x, heroFig.at.z - f.at.z) < r + 0.4;
        if (glow && ringed.has(f.id) && g < MAX_GLOWS && !heroIn) glows.setMatrixAt(g++, tmp.makeScale(r, 1, r).setPosition(f.at.x, b.y / 2 + 0.06, f.at.z));
        for (const [name, r] of Object.entries(pose.rot)) L.nodes[name]?.rotation.set(r[0], r[1], r[2]);
        if (L.hangs.length) {
          // The parts that hang follow the air that the figure feels, with a lag, on top of the pose.
          const facing = L.root.rotation.y;
          const sway = swayStep((f.sway ??= createSway()), { vel: f.vel, facing, wind, phase: f.anim.phase, stride: Math.min(1, f.speed / 4.5), dt });
          for (const h of L.hangs) {
            const [rx, , rz] = sway[h.kind];
            const r = pose.rot[h.name] ?? [0, 0, 0];
            // A part that stands up turns the other way, so that its free end goes with the air too.
            // An ear goes back about the up axis.
            if (h.kind === 'ear') h.node.rotation.set(r[0] + (Math.floor(f.flick * 8) % 2 ? -0.9 : 0), r[1] + h.side * rx, r[2]);
            else if (h.up) h.node.rotation.set(r[0] - rx, r[1], r[2] - rz);
            else h.node.rotation.set(r[0] + rx, r[1], r[2] + rz);
          }
        }
        L.body.position.y = (pose.lift - pose.sink) * f.poseUnit;
        L.body.rotation.x = pose.lean + f.tilt;
        L.body.rotation.z = 0;
        if (f.bend) {
          // Tall grass bends away from the hero (the direction is in the world; the figure turns).
          const a = f.bend.dir - L.root.rotation.y;
          L.body.rotation.x = Math.cos(a) * f.bend.amount * 0.9;
          L.body.rotation.z = -Math.sin(a) * f.bend.amount * 0.9;
        }
        L.root.updateMatrixWorld(true);
        // The target of the button has a thicker outline; a ghost has none.
        const marked = f.id === targetId;
        // The hero has a thin light edge at dusk and at night (#65: a black shape in the dark).
        const edge = edgeOf(f.id, night, lamp);
        const hull = marked ? L.hull * 2.6 : edge ? L.hull * edge.k : L.hull;
        const hullColor = edge ? EDGE[edge.tone] : INK;
        if (marked) {
          const r = Math.max(0.9, Math.min(1.8, L.height * 0.7));
          light.setMatrixAt(0, tmp.makeScale(r, 1, r).setPosition(f.at.x, b.y / 2 + 0.05, f.at.z));
          lit = true;
        }
        for (const p of L.parts) {
          if (n >= MAX_PARTS) break;
          const lid = f.asleep && p.mark ? asleepScale(p.name) : null;
          const w = p.size[0] * (lid?.w ?? 1);
          const h = p.size[1] * (lid?.h ?? 1);
          const d = p.size[2];
          if (L.figure.skew) p.node.matrixWorld.copy(L.body.matrixWorld).multiply(leanMatrix(tmp, L.figure.skew)).multiply(p.node.matrix);
          if (p.slice) {
            slices.add(p.node.matrixWorld, p.slice, h, tint(p.rgb), (p.mark ? 1 : 0) + (see ? 2 : 0));
            continue;
          }
          m4.multiplyMatrices(p.node.matrixWorld, local.makeTranslation(0, p.pivotTop ? -h / 2 : p.pivotBottom ? h / 2 : 0, 0));
          parts.setMatrixAt(n, tmp.multiplyMatrices(m4, local.makeScale(w, h, d)));
          hulls.setMatrixAt(n, p.mark || p.noInk || f.ghost ? tmp.makeScale(0, 0, 0) : tmp.multiplyMatrices(m4, local.makeScale(w + hull, h + hull, d + hull)));
          parts.setColorAt(n, tint(p.rgb));
          hulls.setColorAt(n, hullColor);
          plain.array[n] = (p.mark ? 1 : 0) + (see ? 2 : 0);
          n += 1;
          if ((f.control || through.has(f.id)) && !f.sits && xn < MAX_HERO_PARTS && camera) {
            xSelf.setMatrixAt(xn, tmp.multiplyMatrices(m4, local.makeScale(w, h, d)));
            nearM.makeTranslation(near.x, near.y, near.z).multiply(m4);
            xMask.setMatrixAt(xn, tmp.multiplyMatrices(nearM, local.makeScale(w, h, d)));
            const k = p.mark || p.noInk ? 0 : 1;
            xLine.setMatrixAt(xn, tmp.multiplyMatrices(nearM, local.makeScale((w + L.hull * XRAY_HULL) * k, (h + L.hull * XRAY_HULL) * k, (d + L.hull * XRAY_HULL) * k)));
            xn += 1;
          }
        }
        if (L.figure.shadow && s < MAX_FIGURES && mist < 0.45 && (allShadows || f.control || glow)) {
          const r = Math.max(0.8, L.figure.shadow * L.unit * 1.6);
          shadows.setMatrixAt(s++, tmp.makeScale(r, 1, r).setPosition(f.at.x, b.y / 2 + 0.04, f.at.z));
        }
      }
      // The dust puffs rise, grow, and go.
      let q = 0;
      for (let i = puffs.length - 1; i >= 0; i--) {
        const d = puffs[i];
        d.age += dt;
        if (d.age > 0.5 || q >= MAX_PUFFS) {
          puffs.splice(i, 1);
          continue;
        }
        const k = 0.25 + d.age * 0.9;
        dust.setMatrixAt(q++, tmp.makeScale(k, k, k).setPosition(d.x, d.y + 0.15 + d.age * 0.6, d.z));
      }
      dust.count = q;
      dust.instanceMatrix.needsUpdate = true;
      let r = 0;
      for (let i = drops.length - 1; i >= 0; i--) {
        const d = drops[i];
        d.age += dt;
        d.vy -= 9.8 * dt;
        d.x += d.vx * dt;
        d.y += d.vy * dt;
        d.z += d.vz * dt;
        if (d.age > 0.9 || d.y < d.floor || r >= MAX_PUFFS) {
          drops.splice(i, 1);
          continue;
        }
        const k = d.size * (1 - d.age * 0.6);
        spray.setMatrixAt(r++, tmp.makeScale(k, k, k).setPosition(d.x, d.y, d.z));
      }
      spray.count = r;
      spray.instanceMatrix.needsUpdate = true;
      let l = 0;
      for (let i = leaves.length - 1; i >= 0; i--) {
        const d = leaves[i];
        d.age += dt;
        d.vy -= 3 * dt;
        d.x += (d.vx + Math.sin(d.age * 7 + d.spin) * 0.6) * dt;
        d.y += Math.max(d.vy, -0.8) * dt;
        d.z += d.vz * dt;
        if (d.age > 1.6 || l >= MAX_PUFFS) {
          leaves.splice(i, 1);
          continue;
        }
        const k = 0.22 * Math.min(1, (1.6 - d.age) * 3);
        tmp.makeRotationY(d.spin + d.age * 4).multiply(rot.makeRotationX(Math.sin(d.age * 9 + d.spin) * 0.8)).scale(scl.set(k, k, k)).setPosition(d.x, d.y, d.z);
        leafMesh.setMatrixAt(l, tmp);
        leafMesh.setColorAt(l++, d.color);
      }
      leafMesh.count = l;
      leafMesh.instanceMatrix.needsUpdate = true;
      if (leafMesh.instanceColor) leafMesh.instanceColor.needsUpdate = true;
      for (const p of glowSpots) {
        if (g >= MAX_GLOWS) break;
        const r = p.r / 2 + 0.4;
        if (heroFig?.at && Math.hypot(heroFig.at.x - p.x / 2, heroFig.at.z - p.z / 2) < r + 0.4) continue;
        glows.setMatrixAt(g++, tmp.makeScale(r, 1, r).setPosition(p.x / 2, (p.y ?? 0) / 2 + 0.06, p.z / 2));
      }
      glows.count = g;
      glows.instanceMatrix.needsUpdate = true;
      // A target with no figure (a place): the light lies on the place.
      if (!lit && targetSpot) {
        const r = targetSpot.r / 2 + 0.4;
        light.setMatrixAt(0, tmp.makeScale(r, 1, r).setPosition(targetSpot.x / 2, (targetSpot.y ?? 0) / 2 + 0.05, targetSpot.z / 2));
        lit = true;
      }
      light.count = lit ? 1 : 0;
      light.instanceMatrix.needsUpdate = true;
      parts.count = n;
      slices.done();
      hulls.count = n;
      shadows.count = s;
      xSelf.count = xn;
      xMask.count = xn;
      xLine.count = xn;
      for (const m of [parts, hulls, shadows, xSelf, xMask, xLine]) m.instanceMatrix.needsUpdate = true;
      parts.instanceColor.needsUpdate = true;
      hulls.instanceColor.needsUpdate = true;
      plain.needsUpdate = true;
    },
    // A burst at a point (world units): 'splash' (drops of water), 'dust' (a puff of dust, for
    // example when the bridge takes solid form), 'leaves' (a success, #62), or 'spark' (a hammer on iron, #200). n: how many.
    burst(x, y, z, kind = 'splash', n = 14) {
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + Math.random() * 0.4;
        if (kind === 'leaves' || kind === 'spark') {
          const v = 0.6 + Math.random() * 0.9;
          leaves.push({ x, y, z, vx: Math.cos(a) * v, vy: 2.6 + Math.random() * 1.4, vz: Math.sin(a) * v, age: 0, spin: Math.random() * 6, color: kind === 'spark' ? SPARK_COLORS[i % 2] : LEAF_COLORS[i % LEAF_COLORS.length] });
        } else if (kind === 'splash') {
          const v = 0.8 + Math.random() * 1.2;
          drops.push({ x, y, z, vx: Math.cos(a) * v, vy: 2.5 + Math.random() * 2, vz: Math.sin(a) * v, age: 0, floor: y - 0.2, size: 0.12 + Math.random() * 0.1 });
        } else {
          puffs.push({ x: x + Math.cos(a) * 0.6, y, z: z + Math.sin(a) * 0.6, age: Math.random() * 0.2 });
        }
      }
    },
    // The place of an entity as it is drawn now (world units), and its height.
    // The figure of an entity hops once (its word of a count aloud, #191).
    hop(id) {
      const f = figures.get(id);
      if (f) f.jump = HOP;
    },
    // The figure of an entity pulses once (the action button acted on it).
    pulse(id) {
      const f = figures.get(id);
      if (f) f.pulse = PULSE;
    },
    // The simple picture of an old tablet (src/core/pace.js): only the hero and the things to touch have a shadow.
    simple(o) { allShadows = o.shadows; },
    // The cue: these things glow (entity ids), and these places glow on the ground (spots in half
    // blocks: { x, y, z, r }). Empty lists stop the glow. bobs: the glowing things that bob up and
    // down (a float that a line names).
    glow(ids = [], spots = [], rings = ids, bobs = []) {
      glowing = new Set(ids);
      bobbing = new Set(bobs);
      ringed = new Set(rings);
      glowSpots = spots;
    },
    // The target of the action button (an entity id, or null), the place of a target with no
    // figure (spot in half blocks: { x, y, z, r }), and the ghost of a thing on a line.
    // The figures in front of the work (entity ids): they draw pale and see-through (#147).
    see(ids = [], throughIds = []) {
      seeing = new Set(ids);
      through = new Set(throughIds);
    },
    mark(id = null, spot = null, ghostOf = null) {
      targetId = id;
      targetSpot = spot;
      ghost = ghostOf;
    },
    placeOf(id) {
      const f = figures.get(id);
      return f?.at ? { ...f.at, height: f.height } : null;
    },
    dispose() {
      for (const m of [parts, hulls, shadows, glows, light, dust, spray, leafMesh, xSelf, xMask, xLine]) {
        scene.remove(m);
        m.material.dispose();
        m.dispose();
      }
      scene.remove(slices.mesh);
      slices.dispose();
      box.dispose();
      disc.dispose();
      figures.clear();
    },
  };
}
