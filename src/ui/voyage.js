// The boat on the country map (#224): the real rivers, a small boat with the hero, Nghé, and the boatman, and the things
// that happen on the way. A tap ends a line; nothing here asks the child for a number, and nobody is an enemy.
import { registerModal } from './registry.js';
import { h, button } from './dom.js';
import { t } from './i18n.js';
import { C } from '../render/palette.js';
import { createProjection } from '../world/geo.js';
import { boxOf } from '../core/loading.js';
import { createVoyage, pointOn } from '../core/voyage.js';
import { voiceOf } from '../core/voices.js';
import { loadingHeld } from './loading.js';
import { drawBase, svgEl as el, SVG_NS } from './worldmap.js';
import { portraitImage, portraitCanvas, heroLookOf, speakerLookOf } from './portraits.js';
import { speak, speaking, stop } from './speak.js';

const WATER = 84; // pixels: the river of the way, wide enough for two boats
const PAST = 0.32; // of the way: so long the other ship is in the picture before and after its event
const stroke = { stroke: C.ink, 'stroke-width': 1.6, 'stroke-linejoin': 'round' };
const round = (href, x, y, r, id) => el('g', {}, [
  el('clipPath', { id }, [el('circle', { cx: x, cy: y, r })]), el('circle', { cx: x, cy: y, r, fill: C.diep, ...stroke }),
  href ? el('image', { href, x: x - r, y: y - r, width: r * 2, height: r * 2, 'clip-path': `url(#${id})` }) : null,
]);

// The small boat, in screen pixels, with its middle on the water line at 0, 0.
// leaves: the boat of Tết is full of green leaves (#225).
function boat(faces, leaves = false) {
  return el('g', { class: 'voyage-bob' }, [
    round(faces.boatman, 31, -20, 11, 'voy-man'), 'guest' in faces ? round(faces.guest, 10, -24, 13, 'voy-guest') : null, round(faces.nghe, -32, -17, 10, 'voy-nghe'), round(faces.hero, -13, -22, 14, 'voy-hero'),
    ...(leaves ? [[-46, 10], [-24, -8], [0, 6], [20, -10], [40, 8]].map(([x, turn], i) => el('path', { d: 'M-13,0 Q0,-9 13,0 Q0,7 -13,0Z M-13,0 H13', transform: `translate(${x} -11) rotate(${turn})`, fill: i % 2 ? C.green : C.greenPale, ...stroke })) : []),
    el('path', { d: 'M-52,-11 Q-38,-3 0,-3 Q38,-3 54,-13 Q42,13 0,13 Q-40,13 -52,-11Z', fill: C.wood, ...stroke }),
    el('path', { d: 'M-42,2 Q0,9 43,1', fill: 'none', stroke: C.yellow, 'stroke-width': 1.6 }),
    el('path', { d: 'M42,-34 L50,16', fill: 'none', stroke: C.ochre, 'stroke-width': 3, 'stroke-linecap': 'round' }),
  ]);
}
// The big boat of a brother: two white tusks, a heap of shells, and people who wave.
function brother() {
  const person = (x, y, color, late) => el('g', { transform: `translate(${x} ${y})` }, [
    el('rect', { x: -5, y: -12, width: 10, height: 13, rx: 2, fill: color, ...stroke }),
    el('path', { class: `voyage-wave${late ? ' late' : ''}`, d: 'M4,-10 L12,-22', stroke: C.skin2, 'stroke-width': 4, 'stroke-linecap': 'round' }),
    el('circle', { cx: 0, cy: -18, r: 6, fill: C.skin2, ...stroke }), el('path', { d: 'M-6,-19 Q0,-28 6,-19Z', fill: C.ink }),
  ]);
  return el('g', { class: 'voyage-bob slow' }, [
    el('path', { d: 'M-8,-24 Q-26,-52 -4,-66', fill: 'none', stroke: C.ink, 'stroke-width': 9, 'stroke-linecap': 'round' }), el('path', { d: 'M-8,-24 Q-26,-52 -4,-66', fill: 'none', stroke: C.diep, 'stroke-width': 6, 'stroke-linecap': 'round' }),
    el('path', { d: 'M6,-24 Q-10,-48 12,-60', fill: 'none', stroke: C.ink, 'stroke-width': 9, 'stroke-linecap': 'round' }), el('path', { d: 'M6,-24 Q-10,-48 12,-60', fill: 'none', stroke: C.diep, 'stroke-width': 6, 'stroke-linecap': 'round' }),
    person(-46, -14, C.vermilion), person(50, -14, C.green, true), person(-28, -14, C.indigo, true),
    ...[[22, -20], [33, -20], [27, -30]].map(([x, y]) => el('g', {}, [el('path', { d: `M${x - 8},${y + 5} A8,9 0 0 1 ${x + 8},${y + 5} Z`, fill: C.vermilionPale, ...stroke }), el('path', { d: `M${x - 4},${y + 4} L${x - 2},${y - 3} M${x + 4},${y + 4} L${x + 2},${y - 3} M${x},${y + 4} V${y - 4}`, stroke: C.ink, 'stroke-width': 1 })])),
    el('path', { d: 'M-84,-26 Q-70,-12 -56,-14 H62 Q76,-14 86,-30 Q82,18 40,18 H-40 Q-76,18 -84,-26Z', fill: C.vermilion, ...stroke }),
    el('path', { d: 'M-70,0 H74', stroke: C.yellow, 'stroke-width': 3 }), ...[-50, -25, 0, 25, 50].map((x) => el('path', { d: `M${x},4 L${x - 8},24`, stroke: C.ochre, 'stroke-width': 3, 'stroke-linecap': 'round' })),
  ]);
}

registerModal('voyage', (ctx, { way } = {}) => new Promise((resolve) => {
  const { data } = ctx;
  const { geo, world } = data;
  const places = Object.fromEntries(geo.places.map((p) => [p.id, p]));
  const proj = createProjection(geo.bbox);
  const route = data.routes.routes.find((r) => r.mode === 'river' && [r.from, r.to].sort().join() === [way.from, way.to].sort().join());
  // way.mouth: the boat stops at the mouth of the river, and the game goes on upon the sea (#243).
  const points = [places[route.from].at, ...(way.mouth ? route.via.slice(0, route.sea) : [...route.via, places[route.to].at])].map(proj.toMap);
  if (route.from !== way.from) points.reverse();
  const svg = el('svg', { class: 'loading-svg', xmlns: SVG_NS, preserveAspectRatio: 'xMidYMid slice', role: 'img', 'aria-label': t('ui.worldmap') });
  const top = el('svg', { class: 'loading-svg loading-top', xmlns: SVG_NS, preserveAspectRatio: 'xMidYMid slice', 'aria-hidden': 'true' });
  const face = h('span', { class: 'voyage-face' });
  const text = h('span');
  const line = h('div', { class: 'voyage-line', 'aria-live': 'polite' }, [face, text]);
  const go = button(null, () => tap(), { cls: 'btn big red', icon: 'ui/boat', aria: t('ui.next') });
  const layer = h('div', { class: 'loading-map voyage' }, [h('div', { class: 'loading-sheet' }, [svg, top]), line, go]);
  ctx.ui.append(layer);
  drawBase(svg, ctx, proj, world.eraLand?.byChapter?.['3'] ?? geo.bbox.lat0, { soft: true });
  // The rivers of the way are wide on this map, so that a child sees where the boat goes.
  const d = points.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(2)},${p.y.toFixed(2)}`).join('');
  const dOf = (list) => list.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(2)},${p.y.toFixed(2)}`).join('');
  const wide = (path, width, stroke, more = {}) => el('path', { d: path, fill: 'none', stroke, 'stroke-width': width, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'vector-effect': 'non-scaling-stroke', ...more });
  const others = ['hong', 'duong', 'lo', 'da'].flatMap((id) => geo.rivers.find((r) => r.id === id)?.lines ?? []).map((l) => dOf(l.map(proj.toMap)));
  // First all the banks, and then all the water, so that the rivers flow into each other.
  svg.append(...others.map((o) => wide(o, 33, C.ink)), wide(d, WATER + 3, C.ink), ...others.map((o) => wide(o, 30, C.indigoPale)), wide(d, WATER, C.indigoPale), wide(d, 2, C.diep, { 'stroke-dasharray': '3 9' }));
  const names = [way.from, way.to].map((id) => { const g = el('g', {}, [el('rect', { x: -7, y: -7, width: 14, height: 14, fill: C.vermilion, ...stroke })]); const n = el('text', { x: -18, y: -14, 'font-size': 17, class: 'place-name big' }); n.textContent = t(data.maps.get(id)?.nameKey ?? `place.${id}`); g.append(n); return { g, at: proj.toMap(places[id].at) }; });
  const small = el('g');
  const ship = el('g', { opacity: 0 }, [brother()]);
  top.append(...names.map((n) => n.g), ship, small);
  // A story person who goes with the child sits in the boat too.
  const people = { ...(way.guest ? { guest: speakerLookOf(ctx, way.guest) } : {}), hero: heroLookOf(ctx), nghe: speakerLookOf(ctx, 'nghe'), boatman: speakerLookOf(ctx, 'boatman') };
  small.append(boat(way.guest ? { guest: null } : {}, way.leaves));
  let alive = true;
  Promise.all(Object.entries(people).map(async ([id, look]) => [id, (await portraitImage(ctx, look, { size: 64 }))?.toDataURL()])).then((l) => { if (alive) small.replaceChildren(boat(Object.fromEntries(l), way.leaves)); }).catch(() => {});

  const voyage = createVoyage(way);
  const meets = way.events.find((e) => e.ship);
  let shown = null;
  let voice = false;
  function show(event) {
    if (event === shown) return;
    shown = event;
    if (!event) return;
    text.textContent = t(event.key);
    face.replaceChildren(...(event.who === 'narrator' ? [] : [portraitCanvas(ctx, speakerLookOf(ctx, event.who), { size: 64 })]));
    voice = true;
    speak(event.key, null, { voice: event.who === 'narrator' ? 'narrator' : voiceOf(event.who, { npcs: data.npcs.npcs, friends: data.friends.friends, voices: data.game.voices }, ctx.profile), onEnd: () => { if (shown === event) voice = false; } });
  }
  function tap() {
    stop();
    voice = false;
    voyage.tap();
  }
  layer.addEventListener('pointerdown', (e) => { if (!go.contains(e.target)) tap(); });
  function place() {
    const { k } = voyage.state();
    const aspect = (svg.clientHeight || 1) / (svg.clientWidth || 1);
    const at = pointOn(points, k);
    // The view goes with the boat, and it keeps the whole way in sight as far as it can.
    const all = boxOf(points, aspect, 1.25);
    const w = Math.min(all.w, proj.toMap([geo.bbox.lon0 + 0.75, 0]).x);
    const v = { w, h: w * aspect };
    v.x = at.x - v.w / 2;
    v.y = at.y - v.h * 0.52;
    for (const s of [svg, top]) s.setAttribute('viewBox', `${v.x} ${v.y} ${v.w} ${v.h}`);
    const px = v.w / (svg.clientWidth || 1);
    const put = (g, p, flip = 1) => g.setAttribute('transform', `translate(${p.x} ${p.y}) scale(${px * flip} ${px})`);
    put(small, { x: at.x, y: at.y + 24 * px });
    for (const n of names) put(n.g, n.at);
    if (meets) {
      // The big boat comes down the river and passes on the other side of the water.
      const far = (k - meets.at) / PAST;
      const q = pointOn(points, meets.at + 0.1 - far * 0.16);
      ship.setAttribute('opacity', Math.abs(far) < 1 ? 1 : 0);
      put(ship, { x: q.x - 10 * px, y: q.y - 34 * px });
    }
  }
  let last = performance.now();
  function tick() {
    if (!alive) return;
    const now = performance.now();
    const s = voyage.step(Math.min(0.1, (now - last) / 1000), voice && speaking());
    last = now;
    show(s.event);
    place();
    if (s.done) {
      alive = false;
      stop();
      // The map with the boat is the loading screen of the other land (#237: the child stood beside the king again for some
      // seconds, and then a second map came with no voice). The boat lies at the landing until the land is drawn.
      go.remove();
      face.replaceChildren();
      text.textContent = t('loading.going', { place: names[1].g.querySelector('text').textContent });
      (ctx.ui.parentElement ?? document.body).append(layer);
      ctx.loading = loadingHeld(layer, text);
      resolve();
      return;
    }
    requestAnimationFrame(tick);
  }
  place();
  requestAnimationFrame(tick);
}));
