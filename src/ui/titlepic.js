// The picture of the first page on the screen (#238): the sun, the land, and the bamboo at once as SVG, and the friends in front
// of them when the renderer is ready. Nghé moves an ear, and the chicken picks. A touch on a friend gives one short greeting.
// What is where: src/world/titlescene.js.
import { h } from './dom.js';
import { t } from './i18n.js';
import { speak } from './speak.js';
import { retryDraw } from './retry.js';
import { SCENE, backSvg, bambooSvg, BAMBOO_V, friendsOf, boxOf } from '../world/titlescene.js';

const MOVE = 420; // ms: an ear that is back, a head that picks
const SAYS = 3200; // ms: a greeting stays when no voice reads it
const FINE = 1.5; // pixels of a small picture for each pixel of the screen, at least

// flags: of the last save (or none); hero: the hero of the last save (or none); tet: the days of Tết; onPot: a touch on the pot.
// Return { el, stop() }.
export function titlePicture(ctx, { flags = {}, hero = null, sections = 0, tet = false, onPot = null }) {
  const el = h('div', { class: 'title-scene' });
  const layer = (svg, z) => { const d = h('div', { class: 'title-layer', style: { zIndex: String(z) } }); d.innerHTML = svg; return d; };
  const depth = (v) => 20 + Math.round(v);
  el.append(layer(backSvg(), 1), layer(bambooSvg(sections), depth(BAMBOO_V)));
  const timers = new Set();
  const later = (ms, fn) => { const id = setTimeout(() => { timers.delete(id); fn(); }, ms); timers.add(id); };
  let bubble = null;
  const greet = (f, box) => {
    bubble?.remove();
    const now = h('p', { class: 'title-hi', role: 'status', text: t(f.say, { name: hero?.name ?? '' }), style: { left: `${Math.min(72, Math.max(28, (box.left + box.width / 2) * 100))}%`, bottom: `${(1 - box.top) * 100}%` } });
    bubble = now;
    el.append(now);
    let over = false;
    let quiet = false;
    const gone = () => { if (over && quiet) now.remove(); };
    later(SAYS, () => { over = true; gone(); });
    speak(f.say, { name: hero?.name ?? '' }, { force: true, voice: f.voice ?? (hero?.gender === 'girl' ? 'girl' : 'boy'), onEnd: () => { quiet = true; gone(); } });
  };
  const friends = friendsOf(flags, { tet }).map((f) => {
    const box = boxOf(f);
    const pic = h('canvas', { 'aria-hidden': 'true' });
    const own = h('button', { type: 'button', class: `title-friend friend-${f.id}`, 'aria-label': t(f.id === 'pot' ? 'title.tet' : `title.who.${f.id}`), style: { ...Object.fromEntries(Object.entries(box).map(([k, v]) => [k, `${(v * 100).toFixed(3)}%`])), zIndex: String(depth(f.v)) },
      onclick: () => (f.id === 'pot' ? onPot?.() : greet(f, box)) }, [pic]);
    el.append(own);
    return { ...f, pic, pictures: [] };
  });
  const show = (f, i) => {
    const p = f.pictures[i];
    if (!p) return;
    f.pic.width = p.width;
    f.pic.height = p.height;
    f.pic.getContext('2d').drawImage(p, 0, 0);
  };
  const still = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const move = (f) => later((f.every[0] + Math.random() * (f.every[1] - f.every[0])) * 1000, () => {
    if (document.visibilityState !== 'hidden') show(f, 1);
    later(MOVE, () => { show(f, 0); move(f); });
  });
  // One small picture after the other, so that the page still hears a touch. The data of the figures can come later than the page.
  let on = true;
  async function draw() {
    const [{ sceneImage, heroLookOf }, { thingLook }] = await Promise.all([import('./portraits.js'), import('../world/figures.js')]);
    await ctx.figuresReady;
    const wide = (el.clientWidth || 360) / (SCENE.half * 2); // pixels of a half block
    for (const f of friends) {
      const look = f.thing ? thingLook(f.thing) : f.hero ? heroLookOf(ctx, hero ?? { gender: 'boy' }) : ctx.data.figures.figures[f.look];
      const [half, top, low] = f.box;
      const k = wide * Math.max(FINE, Math.min(2, globalThis.devicePixelRatio || 1));
      for (const arms of [f.still ?? null, ...(f.move && !still ? [f.move] : [])]) {
        if (!on) return;
        const drawn = await retryDraw(() => sceneImage(ctx, [{ look: f.thing ? look : { ...look, mood: 'happy' }, u: 0, v: 0, turn: f.turn, size: f.size, arms }], { half, top, low, width: Math.round(half * 2 * k), height: Math.round((top - low) * k) }).then((p) => { if (p) f.pictures.push(p); return Boolean(p); }), { alive: (n) => on && n < 20 });
        if (drawn && f.pictures.length === 1) show(f, 0);
        await new Promise((r) => requestAnimationFrame(r));
      }
      if (f.pictures[1]) move(f);
    }
    el.dataset.ready = 'yes';
  }
  draw().catch((e) => console.warn('title picture', e));
  return { el, stop() { on = false; for (const id of timers) clearTimeout(id); } };
}
