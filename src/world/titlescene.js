// The picture of the first page (#238): the friends of this child on a small piece of green land, before the sun of the
// bronze drum. Pure data and text, no WebGL and no DOM: src/ui/titlepic.js puts it on the page. The land, the sun, and the
// bamboo are drawn as SVG at once; the friends come when the renderer is ready. The places are as on a mat (src/world/endpages.js):
// u to the right, v down the picture, up over the ground, in half blocks.
import { C, SHADES } from '../render/palette.js';
import { VIEW } from './view.js';
import { tetKey } from './tetkey.js';

const SIN = Math.sin(VIEW.elevation);
const COS = Math.cos(VIEW.elevation);
// The frame: half blocks to each side of the middle, over it, and under it.
export const SCENE = Object.freeze({ half: 16, top: 23.6, low: -7.8 });
export const SCENE_RATIO = (SCENE.half * 2) / (SCENE.top - SCENE.low);
// A place of the land in the picture: [x to the right, y down], in half blocks from the top left corner of the frame.
export const flat = (u, v, up = 0) => [SCENE.half + u, SCENE.top + v * SIN - up * COS];

const at = (points) => points.map((p) => p.map((n) => n.toFixed(2)).join(',')).join(' ');
const INK = 0.13; // the ink line, in half blocks
const poly = (points, fill, line = INK) => `<polygon points="${at(points)}" fill="${fill}"${line ? ` stroke="${C.ink}" stroke-width="${line}" stroke-linejoin="round"` : ''}/>`;

// The sun of the drum: the star of the drum has 14 rays. The rays turn by themselves (the class rays in styles/main.css).
const SUN = Object.freeze({ x: 0, y: 13, r: 7.8, tip: 10.4, rays: 14 });
function sun() {
  const [cx, cy] = [SCENE.half + SUN.x, SCENE.top - SUN.y];
  const ring = Array.from({ length: SUN.rays * 2 }, (_, i) => { const a = (Math.PI * i) / SUN.rays - Math.PI / 2 + Math.PI / SUN.rays; const r = i % 2 ? SUN.tip : SUN.r + 0.2; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; });
  const disc = (r, fill, line) => `<circle cx="${cx}" cy="${cy.toFixed(2)}" r="${r}" fill="${fill}" stroke="${line}" stroke-width="${line === C.ink ? INK : 0.2}"/>`;
  return `<g class="rays" style="transform-origin:${cx}px ${cy.toFixed(2)}px">${poly(ring, C.yellow)}</g>${disc(SUN.r, C.yellowPale, C.ink)}${disc(SUN.r * 0.84, C.straw, C.yellow)}`;
}

// The land: tiles of one block that lie as the blocks of the village, so its edge has steps.
const LAND = 7; // tiles from the middle
const inLand = (i, j) => { const [u, v] = [(i - j) * Math.SQRT2, (i + j) * Math.SQRT2]; return Math.abs(u / 15.6) ** 3 + Math.abs(v / 10.4) ** 3 <= 1; };
const DEEP = 1.2; // half blocks of earth under the grass
function land() {
  const out = [];
  const [lit, dark] = SHADES.greenPale;
  for (let i = -LAND; i <= LAND; i++) for (let j = -LAND; j <= LAND; j++) {
    if (!inLand(i, j)) continue;
    const [u, v] = [(i - j) * Math.SQRT2, (i + j) * Math.SQRT2];
    const d = Math.SQRT2;
    const [back, right, front, left] = [flat(u, v - d), flat(u + d, v), flat(u, v + d), flat(u - d, v)];
    const under = ([x, y]) => [x, y + DEEP * COS];
    if (!inLand(i, j + 1)) out.push(poly([left, front, under(front), under(left)], dark, 0));
    if (!inLand(i + 1, j)) out.push(poly([right, front, under(front), under(right)], lit, 0));
    out.push(poly([back, right, front, left], C.greenPale, 0));
    if ((i + j) % 2) out.push(`<polygon points="${at([back, right, front, left])}" fill="${C.green}" opacity="0.14"/>`);
  }
  return out.join('');
}

// A post of four sides that stands with one edge to the eye. w: from its middle to a corner.
function post(u, v, up, w, high, [top, lit, dark], line = INK) {
  const c = (du, dv, h) => flat(u + du, v + dv, up + h);
  return poly([c(-w, 0, 0), c(0, w, 0), c(0, w, high), c(-w, 0, high)], dark, line) + poly([c(w, 0, 0), c(0, w, 0), c(0, w, high), c(w, 0, high)], lit, line)
    + poly([c(0, -w, high), c(w, 0, high), c(0, w, high), c(-w, 0, high)], top, line);
}
const STEM = [C.greenPale, C.green, SHADES.green[0]];
const NODE = [C.green, SHADES.green[0], C.greenDeep];
const HUSK = [C.ochre, SHADES.ochre[0], SHADES.ochre[1]];
const leaf = (u, up, side, long) => { const [x, y] = flat(u, 0, up); return poly([[x, y], [x + side * long * 0.45, y - 0.55], [x + side * long, y + 0.35], [x + side * long * 0.5, y + 0.3]], C.green); };
// The young shoot: a cone of husks with a green point.
function shoot(u, v, k = 1) {
  return post(u, v, 0, 1.25 * k, 1.1 * k, HUSK) + post(u, v, 1.1 * k, 0.95 * k, 1.1 * k, [C.yellow, C.ochre, SHADES.ochre[0]]) + post(u, v, 2.2 * k, 0.62 * k, 1 * k, HUSK) + post(u, v, 3.2 * k, 0.34 * k, 0.9 * k, STEM);
}
// The bamboo: one section for each story that is over, and the young shoot beside it. With no story over: only the shoot.
const MOST = 6; // sections at their full height; with more of them, each one is lower, so that the top stays in the sun
export function bamboo(sections, v = -1.5) {
  if (sections <= 0) return shoot(0, v, 1.5);
  const high = (Math.min(1, MOST / sections / 2.4) * 4.6);
  let out = shoot(-2.5, v + 0.4, 0.62);
  for (let i = 0; i < sections; i++) {
    const up = i * high;
    out += post(0, v, up, 1.35, high, STEM) + post(0, v, up + high - 0.35, 1.75, 0.55, NODE) + leaf(i % 2 ? -1.2 : 1.2, up + high - 0.1, i % 2 ? -1 : 1, 3.2);
  }
  const top = sections * high + 0.15;
  return out + leaf(0.4, top, 1, 2.6) + leaf(-0.4, top, -1, 2.2) + post(0, v, top, 0.45, 1.3, STEM) + shoot(2.7, v + 0.9, 0.5);
}

const view = `viewBox="0 0 ${SCENE.half * 2} ${(SCENE.top - SCENE.low).toFixed(1)}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"`;
// The parts of the picture that need no renderer, from the back to the front.
export const backSvg = () => `<svg ${view}>${sun()}${land()}</svg>`;
export const bambooSvg = (sections) => `<svg ${view}>${bamboo(sections)}</svg>`;
export const BAMBOO_V = -1.5;

// The friends. { id, look (of data/figures.json) or hero or thing, u, v, turn, size, box: [half, top, low] (half blocks of its own
// small picture), say (the text key of its greeting), voice, when (a flag), tet (only in the days of Tết), still (the arms of
// its picture), move (the arms of the other picture), every: [the shortest, the longest] seconds between two moves }.
const PERSON = Object.freeze([2.6, 6.2, -0.9]);
const PICK = Object.freeze({ head: [1.5, 0] });
export const TITLE_FRIENDS = Object.freeze([
  { id: 'giong', look: 'giong-hero', u: -9, v: -1.6, turn: 0.35, size: 1, box: [3.4, 9.6, -1.2], say: 'title.hi.giong', voice: 'man', when: 'chapter1.end' },
  { id: 'grandma', look: 'grandma', u: -5.4, v: 3, turn: 0.25, box: PERSON, say: 'title.hi.grandma', voice: 'elderWoman' },
  { id: 'hero', hero: true, u: -2, v: 9, turn: 0, box: PERSON, say: 'title.hi.hero' },
  { id: 'nghe', look: 'nghe', u: 4.6, v: 9.9, turn: -0.7, box: [3, 3.6, -1.8], say: 'title.hi.nghe', voice: 'creature', move: { earL: [-0.9, 0], earR: [-0.9, 0] }, every: [3, 7] },
  { id: 'chicken', look: 'chicken', u: -7.2, v: 9.6, turn: 0.9, box: [1.4, 2.2, -0.9], say: 'title.hi.chicken', voice: 'creature', move: PICK, every: [1, 3] },
  { id: 'duckling', look: 'duckling', u: -5.2, v: 10, turn: 0.5, box: [1.2, 1.9, -0.8], say: 'title.hi.duckling', voice: 'creature' },
  { id: 'lang-lieu', look: 'lang-lieu-king', u: 8.6, v: -0.4, turn: -0.35, box: [2.8, 7.2, -1], say: 'title.hi.lang-lieu', voice: 'man', when: 'lang.end' },
  { id: 'an-tiem', look: 'an-tiem', u: 12.8, v: -4.8, turn: -0.3, box: PERSON, say: 'title.hi.an-tiem', voice: 'man', when: 'mai.end' },
  { id: 'so', look: 'so', u: 1.6, v: 10.2, turn: 0.1, box: PERSON, say: 'title.hi.so', voice: 'boy', when: 'mai.end' },
  { id: 'song', look: 'song', u: 9.6, v: 5.4, turn: -0.6, box: [3, 3.8, -1.6], say: 'title.hi.song', voice: 'creature', when: 'river.calmed' },
  { id: 'pot', thing: tetKey('noi', 4, 3, 2), u: 4.6, v: -5.6, turn: 0, size: 0.62, box: [3, 4.6, -1.6], tet: true },
  { id: 'peach', thing: 'tet:dao', u: -4, v: -6, turn: 0, size: 1, box: [2.4, 5.6, -1], tet: true, say: 'title.hi.peach' },
]);
// The friends of this child now. flags: of the last save, or none; tet: these are the days of Tết.
export const friendsOf = (flags, { tet = false } = {}) => TITLE_FRIENDS.filter((f) => (!f.when || flags?.[f.when]) && (!f.tet || tet));
// The box of a friend in the picture, in parts of its width and its height: { left, top, width, height }.
export function boxOf(f) {
  const [half, top, low] = f.box;
  const [x, y] = flat(f.u, f.v);
  const [w, h] = [SCENE.half * 2, SCENE.top - SCENE.low];
  return { left: (x - half) / w, top: (y - top) / h, width: (half * 2) / w, height: (top - low) / h };
}
