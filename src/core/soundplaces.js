// The sounds of the place (#222): which ones the hero hears, how loud, and from which side. Pure: no DOM and no Web
// Audio (src/sound/places.js plays them). Units: half blocks.
import { loudness } from './hearing.js';

// A drum that the child beats while somebody speaks is softer, and the words win (#237).
const BEATS = new Set(['bronze']);
export const underVoice = (sound, speaking) => (speaking && BEATS.has(sound) ? { name: sound, volume: 0.25 } : sound);

// How far each sound goes: full up to near, nothing from far on.
export const REACH = Object.freeze({
  river: { near: 6, far: 36 }, frogs: { near: 6, far: 40 }, bamboo: { near: 5, far: 30 },
  fire: { near: 4, far: 18 }, pot: { near: 5, far: 22 }, children: { near: 10, far: 90 }, rooster: { near: 12, far: 120 },
});
export const PLACES = Object.freeze(['cicadas', 'crickets', 'frogs', 'river', 'bamboo', 'wind', 'rain', 'fire', 'pot', 'children', 'rooster']);
// The ground that sounds.
const GROUND = Object.freeze({ river: new Set(['water', 'shallow', 'surf', 'sea']), frogs: new Set(['field', 'shallow', 'ditch']), bamboo: new Set(['hedge', 'hedge-low']) });

// The points of a look around the hero, the near ones first: rings, so that a look costs 96 cells and not a whole map.
const RINGS = [2, 5, 9, 14, 20, 27, 35, 42].flatMap((r) => Array.from({ length: 12 }, (_, i) => [r * Math.cos((i + (r % 2) / 2) * (Math.PI / 6)), r * Math.sin((i + (r % 2) / 2) * (Math.PI / 6)), r]));

// The nearest ground of each kind: { river: { d, x, z }, … }. groundAt(x, z): the ground at a point.
export function nearGround(groundAt, hero) {
  const out = {};
  for (const [dx, dz, r] of [[0, 0, 0], ...RINGS]) {
    const g = groundAt(hero.x + dx, hero.z + dz);
    if (!g) continue;
    for (const [kind, set] of Object.entries(GROUND)) if (!out[kind] && set.has(g)) out[kind] = { d: r, x: hero.x + dx, z: hero.z + dz };
  }
  return out;
}

const nearest = (points, hero) => points.reduce((best, p) => {
  const d = Math.hypot(p.x - hero.x, p.z - hero.z);
  return !best || d < best.d ? { d, x: p.x, z: p.z } : best;
}, null);

// The levels: { name: { v (0 to 1), pan (-1 left to 1 right) } }.
// near: nearGround(); fires, pots, children, roosters: points; hour, night, rain (0 to 1), wind (0 to 1: a gust);
// az: the turn of the view.
export function placeLevels({ hero, near = {}, fires = [], pots = [], children = [], roosters = [], hour = 12, night = 0, rain = 0, wind = 0, az = Math.PI / 4 }) {
  const side = (p) => {
    const d = Math.hypot(p.x - hero.x, p.z - hero.z);
    if (d < 1) return 0;
    return Math.max(-0.7, Math.min(0.7, (((p.x - hero.x) * Math.cos(az) - (p.z - hero.z) * Math.sin(az)) / d) * Math.min(1, d / 14) * 0.7));
  };
  const from = (kind, p, k = 1) => (p && k > 0 ? { v: loudness(p.d, REACH[kind]) * k, pan: side(p) } : { v: 0, pan: 0 });
  const day = 1 - night;
  const dry = 1 - rain;
  return {
    cicadas: { v: day * dry, pan: 0 },
    crickets: { v: night * dry, pan: 0 },
    frogs: from('frogs', near.frogs, night > 0.5 || rain > 0.4 ? Math.max(night, rain) : 0),
    river: from('river', near.river),
    bamboo: from('bamboo', near.bamboo, 0.25 + 0.75 * wind),
    wind: { v: 0.2 + 0.8 * wind, pan: 0 },
    rain: { v: rain, pan: 0 },
    fire: from('fire', nearest(fires, hero)),
    pot: from('pot', nearest(pots, hero)),
    children: from('children', nearest(children, hero), hour >= 7 && hour < 17.5 ? dry : 0),
    rooster: from('rooster', nearest(roosters, hero), hour >= 4.5 && hour < 7 ? 1 : 0),
  };
}
