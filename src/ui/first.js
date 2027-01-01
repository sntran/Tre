// The first page, before the rest of the game (#238): the paper, the picture, and the buttons come with a few small files, also
// on an old tablet, and then the game loads behind them (src/start.js). A touch on a button that needs the whole game waits for
// it: the page shows that it heard the touch, and startApp does the wish when it is ready.
import { h } from './dom.js';
import { lang, setLanguage } from './i18n.js';
import { getMeta, setMeta } from './storage.js';
import { mountTitle } from './title.js';

const json = (path) => fetch(path).then((r) => r.json());
const FEW = { regions: 'data/world/regions.json', game: 'data/config/game.json', tet: 'data/world/tet.json', practice: 'data/world/practice.json' };
// What the first page does only with the whole game.
const LATER = ['playProfile', 'openParent'];

// The language of this device: the last choice, or the one of the browser.
export async function firstLanguage() {
  return (await getMeta('lang').catch(() => null)) ?? (navigator.language?.toLowerCase().startsWith('vi') ? 'vi' : 'en');
}

// Return { ctx, screen(), wish() }, or null: a story of the storybook and a practice link go through the whole game.
export async function startFirst(root) {
  if (/[?&](story|practice)=/.test(location.search)) return null;
  const ui = root.querySelector('#ui');
  const figures = json('data/figures.json');
  const [code, ...files] = await Promise.all([firstLanguage(), ...Object.values(FEW).map(json)]);
  await setLanguage(code, { alone: true });
  const data = Object.fromEntries(Object.keys(FEW).map((k, i) => [k, files[i]]));
  let screen = null;
  let wish = null;
  const want = (name, args) => {
    wish = { name, args };
    ui.append(h('div', { class: 'first-wait', role: 'status' }, [h('span', { class: 'progress-bar' }, [h('span')])]));
  };
  const ctx = {
    ui, data, voxel: root.querySelector('#voxel'), profile: null, practiceLink: null, practiceNote: null, langChosen: null,
    figuresReady: figures.then((f) => { ctx.data.figures ??= f; }),
    async chooseLanguage(now) {
      ctx.langChosen = now;
      await setLanguage(now, { alone: true });
      setMeta('lang', now).catch(() => {});
    },
    async go(name) {
      if (name !== 'title') return want('go', [name]);
      screen?.unmount();
      ui.replaceChildren();
      screen = await mountTitle(ctx);
      return screen;
    },
  };
  for (const name of LATER) ctx[name] = (...args) => { want(name, args); return new Promise(() => {}); };
  await ctx.go('title');
  return { ctx, lang, screen: () => screen, wish: () => wish };
}
