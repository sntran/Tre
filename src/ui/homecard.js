// Tre on the home screen (#240). Safari deletes what a page keeps when a person uses Safari for seven days and does not touch the page; a
// page on the home screen counts its own days. So one card tells the parents after the first day of play. It comes one time; the steps
// are always on the page for the parents. On an iPad and an iPhone the page on the home screen has its own storage, which is empty at the
// start: so the file goes first there, and the first page on the home screen opens it (src/ui/title.js). docs/SAVES.md has the sources.
import { h, button, img } from './dom.js';
import { t } from './i18n.js';
import { setMeta } from './storage.js';
import { deviceOf } from '../core/mouth.js';
import { keepButton } from './keep.js';
import { canInstall, install } from './install.js';

const PICS = { apple: ['ui/help-down', 'ui/home-share', 'ui/home-add', 'ui/basket'], android: ['ui/home-dots', 'ui/home-add'], computer: ['ui/home-dots', 'ui/home-add'] };
export const ownStore = () => deviceOf(navigator) === 'ipad';
// The steps for this device: the button of the browser, or pictures. Safari on a Mac: only the file.
export function homeSteps() {
  if (canInstall()) return [button(t('home.install'), install, { cls: 'btn red' })];
  const device = deviceOf(navigator);
  if (device === 'mac' && !/Chrome|Edg/.test(navigator.userAgent)) return [];
  const kind = device === 'ipad' ? 'apple' : device === 'android' ? 'android' : 'computer';
  return [h('ol', { class: 'voice-steps' }, PICS[kind].map((pic, i) => h('li', {}, [img(pic, 'voice-step'), h('span', { text: t(`home.step.${kind}.${i + 1}`) })])))];
}

// When it comes: src/ui/title.js.
export async function openHomeCard(ctx, profile) {
  await setMeta('home-card', Date.now()).catch(() => {});
  return new Promise((resolve) => {
    const layer = h('div', { class: 'modal-layer' });
    const close = () => { layer.remove(); resolve(); };
    layer.append(h('div', { class: 'panel home-card', role: 'dialog', 'aria-label': t('ui.parents') }, [
      h('div', { class: 'panel-head' }, [h('h2', { text: t('ui.parents') }), button(null, close, { cls: 'icon-btn', icon: 'ui/close', aria: t('ui.close') })]),
      h('p', { class: 'voice-none', text: t('home.card', { name: profile.hero.name }) }),
      ...homeSteps(),
      ownStore() ? null : h('p', { class: 'muted', text: t('home.card.file') }),
      h('div', { class: 'voice-answers' }, [keepButton(ctx, () => profile, { cls: ownStore() ? 'btn red' : 'btn paper' }), button(t('ui.ok'), close, { cls: ownStore() ? 'btn paper' : 'btn red' })]),
    ]));
    ctx.ui.append(layer);
  });
}
