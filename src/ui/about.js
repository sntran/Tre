// The page for the parents that needs no lock (#238): what Tre is, for whom, how long, what a child learns in each story, and what
// is true. Its last button opens the locked part (src/ui/parent.js).
import { h, button } from './dom.js';
import { t } from './i18n.js';
import { homeSteps } from './homecard.js';
import { atHome } from './install.js';
import { openFile } from './keep.js';

export const WRITE_TO = 'https://github.com/sntran/Tre/issues';
// One line for each story that a player can open now.
export const ABOUT_STORIES = Object.freeze(['giong', 'lang-lieu', 'mai-an-tiem']);

const part = (key, ...rest) => h('section', { class: 'about-part' }, [h('h3', { text: t(`about.${key}.title`) }), h('p', { text: t(`about.${key}`) }), ...rest]);
const picture = (name) => h('img', { class: 'about-picture', src: `art/${name}.jpg`, alt: t(`about.picture.${name.split('/')[1]}`), loading: 'lazy', width: 300, height: 400 });

// card: a card for the parents waits in the locked part. Resolve when the page closes.
export function openAbout(ctx, { card = false } = {}) {
  return new Promise((resolve) => {
    const layer = h('div', { class: 'modal-layer' });
    const close = () => { layer.remove(); resolve(); };
    const seal = (kind) => h('p', { class: 'about-seal' }, [h('span', { class: `mark mark-${kind}`, text: t(`mark.${kind}`) }), h('span', { text: t(`about.true.${kind}`) })]);
    layer.append(h('div', { class: 'panel about', role: 'dialog', 'aria-label': t('ui.parents') }, [
      h('div', { class: 'panel-head' }, [h('h2', { text: t('ui.parents') }), button(null, close, { cls: 'icon-btn', icon: 'ui/close', aria: t('ui.close') })]),
      h('p', { class: 'about-what', text: t('about.what') }),
      h('div', { class: 'about-pictures' }, [picture('story/dream'), picture('story/crown')]),
      part('who'),
      part('time'),
      h('section', { class: 'about-part' }, [h('h3', { text: t('about.learn.title') }), h('ul', {}, ABOUT_STORIES.map((id) => h('li', {}, [h('strong', { text: `${t(`about.story.${id}`)}: ` }), t(`about.learn.${id}`)])))]),
      h('section', { class: 'about-part' }, [h('h3', { text: t('about.true.title') }), seal('legend'), seal('history')]),
      part('free'),
      part('home', ...(atHome() ? [] : homeSteps())),
      part('keep', openFile(ctx, async (p) => { layer.remove(); resolve(); await ctx.playProfile(p.id); }, { cls: 'btn small' })),
      part('made', h('p', {}, [h('a', { href: WRITE_TO, target: '_blank', rel: 'noopener noreferrer', text: t('about.write') })])),
      button(t('about.open'), async () => { await ctx.openParent(); close(); }, { cls: card ? 'btn red has-card' : 'btn red', icon: 'ui/lock' }),
    ]));
    layer.addEventListener('click', (e) => { if (e.target === layer) close(); });
    ctx.ui.append(layer);
  });
}
