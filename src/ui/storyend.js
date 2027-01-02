// The page of the end of a story (#235): a large picture with the people of the story and the things of this child. It comes
// one time at the end, it stays in the notebook, and a parent can keep it as an image. The picture is drawn again each time
// from the profile (src/world/endpages.js), so the save holds no image.
import { registerModal } from './registry.js';
import { h, img, button } from './dom.js';
import { t } from './i18n.js';
import { speak, stop, whenQuiet } from './speak.js';
import { keepButton } from './keep.js';
import { sceneImage, heroLookOf } from './portraits.js';
import { retryDraw } from './retry.js';
import { C } from '../render/palette.js';
import { FRAME, pageOf, pagesOf } from '../world/endpages.js';
import { tetLook } from '../world/tetthings.js';

const WIDE = 1080; // pixels of the picture
const frameOf = (page) => ({ ...FRAME, ...page.frame });
const sideOf = (page) => WIDE / (frameOf(page).half * 2); // pixels of a half block
const highOf = (page) => { const f = frameOf(page); return Math.round((f.top - f.low) * sideOf(page)); };
const NEAR = 0.447; // so much of a step to the child is a step down the picture

// The sky, the sun, the hill, and the ground behind the people.
function backdrop(g, page) {
  const HIGH = highOf(page);
  const y = (v) => (frameOf(page).top + v * NEAR) * sideOf(page);
  const shape = (points, color) => {
    g.beginPath();
    for (const [x, q] of points) g.lineTo(x * WIDE, q);
    g.closePath();
    g.fillStyle = color;
    g.fill();
    g.lineWidth = 5;
    g.strokeStyle = C.ink;
    g.stroke();
  };
  g.fillStyle = page.red ? C.vermilion : C.diep;
  g.fillRect(0, 0, WIDE, HIGH);
  if (page.red) {
    // The paper of a letter: a gold edge, a pale sun, and nothing behind the person.
    g.lineWidth = 10;
    g.strokeStyle = C.gold;
    g.strokeRect(26, 26, WIDE - 52, HIGH - 52);
  }
  g.fillStyle = C.yellowPale;
  g.beginPath();
  g.arc(WIDE * 0.5, HIGH * 0.34, WIDE * 0.34, 0, Math.PI * 2);
  g.fill();
  if (page.red) return;
  const edge = y(page.hill ? -8 : page.sea ? -13 : -12);
  if (page.sea) {
    // The sea lies behind the sand.
    shape([[-0.1, edge - 150], [1.1, edge - 150], [1.1, edge + 20], [-0.1, edge + 20]], C.indigoPale);
    shape([[-0.1, edge], [1.1, edge], [1.1, HIGH + 20], [-0.1, HIGH + 20]], C.yellowPale);
    return;
  }
  if (page.hill) {
    shape([[-0.1, edge + 40], [0.1, edge - 190], [0.24, edge - 250], [0.42, edge - 60], [0.5, edge + 40]], C.greenDeep);
    shape([[0.44, edge + 40], [0.64, edge - 150], [0.8, edge - 200], [1.1, edge + 40]], C.green);
  } else shape([[-0.1, edge + 30], [-0.1, edge - 70], [0.12, edge - 110], [0.34, edge - 60], [0.6, edge - 100], [0.86, edge - 70], [1.1, edge - 120], [1.1, edge + 30]], C.greenDeep);
  shape([[-0.1, edge], [1.1, edge], [1.1, HIGH + 20], [-0.1, HIGH + 20]], C.greenPale);
}

// The picture of a page for a profile: a canvas, or null while the renderer is busy.
export async function endPicture(ctx, id, profile = ctx.profile) {
  const page = pageOf(id);
  const { figures } = ctx.data.figures;
  const list = page.items(profile).map((i) => ({ ...i, look: i.thing ? tetLook(i.thing) : i.hero ? { ...heroLookOf(ctx, profile.hero), mood: 'happy' } : { ...figures[i.look], mood: 'happy' } }));
  const people = await sceneImage(ctx, list, { ...frameOf(page), width: WIDE, height: highOf(page) });
  if (!people) return null;
  const c = document.createElement('canvas');
  c.width = WIDE;
  c.height = highOf(page);
  const g = c.getContext('2d');
  backdrop(g, page);
  g.drawImage(people, 0, 0);
  return c;
}
// The picture on the page: empty until it is ready.
export function endCanvas(ctx, id, profile = ctx.profile) {
  const c = h('canvas', { class: 'end-picture', role: 'img', 'aria-label': t(pageOf(id).title) });
  c.width = WIDE;
  c.height = highOf(pageOf(id));
  retryDraw(() => endPicture(ctx, id, profile).then((pic) => {
    if (!pic) return false;
    c.getContext('2d').drawImage(pic, 0, 0);
    c.dataset.ready = 'yes';
    return true;
  }), { alive: (n) => c.isConnected || n < 20 });
  return c;
}

const words = (id, profile) => [t(pageOf(id).top), t(pageOf(id).title), profile?.hero?.name ?? ''];
// The page as an image file for the parent: the picture with its words under it. It stays on this device.
export async function keepImage(ctx, id, profile = ctx.profile) {
  const pic = await endPicture(ctx, id, profile);
  if (!pic) return false;
  const c = document.createElement('canvas');
  const foot = 230;
  const HIGH = pic.height;
  c.width = WIDE + 80;
  c.height = HIGH + foot + 40;
  const g = c.getContext('2d');
  g.fillStyle = C.paper;
  g.fillRect(0, 0, c.width, c.height);
  g.drawImage(pic, 40, 40);
  g.lineWidth = 8;
  g.strokeStyle = C.ink;
  g.strokeRect(40, 40, WIDE, HIGH);
  g.textAlign = 'center';
  const [top, title, name] = words(id, profile);
  const write = (text, px, y, color, font) => {
    g.fillStyle = color;
    let size = px;
    do { g.font = `700 ${size}px ${font}`; size -= 2; } while (g.measureText(text).width > WIDE && size > 20);
    g.fillText(text, c.width / 2, y);
  };
  const css = getComputedStyle(document.documentElement);
  const display = css.getPropertyValue('--display') || 'serif';
  write(top, 72, HIGH + 120, C.vermilion, display);
  write(title, 44, HIGH + 182, C.ink, display);
  write(name, 38, HIGH + 232, C.ink, display);
  const a = h('a', { download: `tre-${id}.png`, href: c.toDataURL('image/png') });
  document.body.append(a);
  a.click();
  a.remove();
  return true;
}

// The page over the village. The voice reads it to its last word, and the button comes then, or after a touch (#237).
const LINE_MOST = 30000; // ms: a voice that never ends does not hold the page
export function openEnd(ctx, id, { bamboo = false } = {}) {
  const page = pageOf(id);
  return new Promise((resolve) => {
    let open = true;
    const layer = h('div', { class: 'modal-layer end-layer' });
    const close = () => {
      if (!open) return;
      open = false;
      stop();
      layer.remove();
      resolve();
    };
    const lines = [page.top, page.title, page.line, ...(page.truth ? [page.truth] : []), ...(bamboo ? ['story.end.bamboo'] : [])];
    const rows = [h('h2', { class: 'end-top', text: t(page.top) }), h('h3', { class: 'end-title', text: t(page.title) }), h('p', { class: 'end-line', text: t(page.line) }),
      ...(page.truth ? [h('p', { class: 'end-line end-true' }, [h('span', { class: 'mark mark-history', text: t('mark.history') }), h('span', { text: ` ${t(page.truth)}` })])] : []),
      ...(bamboo ? [h('p', { class: 'end-bamboo' }, [img('title/bamboo-section', '', ''), h('span', { text: t('story.end.bamboo') })])] : [])];
    const ok = button(t('ui.ok'), close, { cls: 'btn big red end-ok' });
    const sheet = h('div', { class: 'panel end-page', role: 'dialog', 'aria-label': t(page.title) }, [rows[0], endCanvas(ctx, id), ...rows.slice(1)]);
    // The first time that a story ends, a parent can keep the whole adventure as a file (#240).
    const keep = bamboo ? h('div', { class: 'end-keep' }, [h('small', { text: t('ui.parents') }), keepButton(ctx, () => ctx.profile, { cls: 'btn small paper', key: 'keep.end' })]) : null;
    const ready = () => { if (!ok.parentNode) sheet.append(ok, ...(keep ? [keep] : [])); };
    layer.addEventListener('pointerdown', ready);
    layer.append(sheet);
    ctx.ui.append(layer);
    (async () => {
      for (const key of lines) {
        if (!open) return;
        speak(key, {}, { force: true });
        await whenQuiet(LINE_MOST);
      }
      ready();
    })();
  });
}
registerModal('storyEnd', (ctx, { story, bamboo = true } = {}) => openEnd(ctx, story, { bamboo }));

// The pages of the notebook: one large print for each story that is over. save: a parent can keep each one as an image.
export function endSection(ctx, profile, { save = false } = {}) {
  const ids = pagesOf(profile);
  if (!ids.length) return null;
  return h('section', { class: 'note-page ends' }, [h('h3', { text: t('note.end') }), h('div', { class: 'end-grid' }, ids.map((id) => h('div', { class: 'end-card' }, [
    save ? endCanvas(ctx, id, profile) : h('button', { type: 'button', class: 'end-open', dataset: { story: id }, onclick: () => openEnd(ctx, id) }, [endCanvas(ctx, id, profile)]),
    h('span', { class: 'note-name', text: t(pageOf(id).title) }),
    save ? button(t('story.end.save'), () => keepImage(ctx, id, profile), { cls: 'btn paper small' }) : null,
  ])))]);
}
