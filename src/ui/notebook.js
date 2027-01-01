// The notebook (Sổ tay, #8): the pages of prints (src/core/notebook.js). The child opens it from the
// menu, or with a tap on the card of a new print; the parent area shows the same notebook.
import { registerModal } from './registry.js';
import { h, img, button } from './dom.js';
import { t, tn } from './i18n.js';
import { speak } from './speak.js';
import { portraitCanvas } from './portraits.js';
import { printFraming } from '../world/figures.js';
import { endSection } from './storyend.js';
import { storyOn } from '../stories/index.js';
import { notebookOf, notebookCount, printArt, sentSkills } from '../core/notebook.js';

// The print of an entry: the figure of its look, the picture of a place, or of a subject.
export function printOf(ctx, entry, size = 64) {
  const look = entry.look ? ctx.data.figures.figures[entry.look] : null;
  // A person with the thing of the print in the hands (the last cake of Tết, #223).
  const who = entry.holder ? ctx.data.figures.figures[entry.holder] : null;
  if (look && who) return portraitCanvas(ctx, { ...who, item: undefined, carried: look }, { framing: 'full', size });
  if (look) return portraitCanvas(ctx, look, { framing: printFraming(look), size });
  return img(printArt(entry), 'note-art');
}

// The pages of the notebook of a profile, as one element. A print that the child did not meet is a
// gap with its place on the page (the child sees what is still to find); a tap on a print says its
// name, and a tap on a gap says that the child did not meet it (#208: a card that says nothing looks dead). curriculum: the parent area shows the name of the curriculum of a skill under the name that
// the child knows (#77). The pages of the stories that are over come first, and a parent can keep each one as an image (#235).
export function notebookGrid(ctx, profile, { speakOnTap = true, curriculum = false } = {}) {
  const list = notebookOf(ctx.data.notebook, ctx.data.skills.skills, profile, sentSkills(ctx.data.trials ?? {}));
  const pages = [];
  // The pages in the order of the list (a page with a print first).
  for (const kind of [...new Set(list.map((e) => e.kind))]) {
    const cards = list.filter((e) => e.kind === kind).map((e) => {
      const card = h(speakOnTap ? 'button' : 'div', { class: `note-card${e.met ? '' : ' gap'}${e.sealed ? ' sealed' : ''}`, ...(speakOnTap ? { type: 'button' } : {}), dataset: { id: e.id } }, [
        h('span', { class: 'note-print' }, e.met ? [printOf(ctx, e)] : []),
        h('span', { class: 'note-name', text: e.met ? tn(e.titleKey) : t('note.unknown') }),
        curriculum && e.skillKey && e.skillKey !== e.titleKey ? h('span', { class: 'note-skill', text: t(e.skillKey) }) : null,
        e.sealed ? img('ui/seal', 'note-seal') : null,
      ]);
      if (speakOnTap) card.addEventListener('click', () => speak(e.met ? e.titleKey : 'note.unknown', {}, { force: true }));
      return card;
    });
    // The count of each page with its name (#67), so that the child sees where the prints are.
    const n = notebookCount(list.filter((e) => e.kind === kind));
    if (cards.length) pages.push(h('section', { class: 'note-page' }, [h('h3', {}, [t(`note.${kind}`), h('span', { class: 'note-page-count', text: t('note.pageCount', n) })]), h('div', { class: 'note-grid' }, cards)]));
  }
  const c = notebookCount(list);
  return h('div', { class: 'notebook' }, [h('p', { class: 'note-count', text: t('parent.notebook.count', c) }), endSection(ctx, profile, { save: !speakOnTap }), riddlePage(profile, { speakOnTap, curriculum }), ...pages]);
}

// The page of the riddles of Bà (#103): the riddle that waits, with a button that says it again,
// and the riddles that the child found. The parent area shows how each was found (alone, after a
// clue, or with the answer); it is no score.
function riddlePage(profile, { speakOnTap, curriculum }) {
  const r = profile.riddles ?? {};
  const say = (key) => (speakOnTap ? button(t('note.riddle.say'), () => speak('riddle.again', { riddle: { key } }, { force: true }), { cls: 'btn paper small' }) : null);
  const open = r.open ? h('div', { class: 'note-riddle open' }, [h('p', { class: 'note-riddle-head', text: t('note.riddle.open') }), h('p', { class: 'note-riddle-text', text: t(`riddle.${r.open.id}`) }), say(`riddle.${r.open.id}`)])
    : storyOn(profile.flags) ? null : h('p', { class: 'note-riddle-none', text: t('note.riddle.none') }); // no promise in a story (#236)
  const found = (r.found ?? []).map((f) => h(speakOnTap ? 'button' : 'div', { class: 'note-card riddle', ...(speakOnTap ? { type: 'button', onclick: () => speak(`riddle.${f.id}.name`, {}, { force: true }) } : {}) }, [
    h('span', { class: 'note-name', text: t(`riddle.${f.id}.name`) }),
    curriculum ? h('span', { class: 'note-skill', text: t(`note.riddle.${f.how}`) }) : null,
  ]));
  if (!open && !found.length) return null;
  return h('section', { class: 'note-page riddles' }, [h('h3', {}, [t('note.riddles')]), open, found.length ? h('div', { class: 'note-grid' }, found) : null]);
}

registerModal('notebook', (ctx) => new Promise((resolve) => {
  const layer = h('div', { class: 'modal-layer' });
  const close = () => { layer.remove(); resolve(); };
  ctx.log?.('action', { kind: 'notebook' });
  layer.append(h('div', { class: 'panel notebook-panel' }, [
    h('div', { class: 'panel-head' }, [h('h2', { text: t('note.title') }), button(null, close, { cls: 'icon-btn', icon: 'ui/close', aria: t('ui.close') })]),
    notebookGrid(ctx, ctx.profile),
  ]));
  layer.addEventListener('click', (e) => { if (e.target === layer) close(); });
  ctx.ui.append(layer);
  speak('note.title', {}, { force: true });
}));
