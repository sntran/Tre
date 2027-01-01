// The file to keep, for the parents (#240): one touch saves the adventure as a file, and one touch opens it on another device. Also the
// request to the browser to keep the storage.
import { h, button } from './dom.js';
import { t } from './i18n.js';
import { fileName, fileText, readKept, placeOf } from '../core/keep.js';
import { SaveError } from '../core/save.js';
import { listProfiles, saveProfile, deleteProfile } from './storage.js';
import { deviceOf } from '../core/mouth.js';

// Give the file to the parent. An iPad and an iPhone open their sheet to share, where "Lưu vào Tệp" is; a page on their home screen
// has no downloads. Resolve with true when the file is out.
export async function keepFile(ctx, profile) {
  const now = Date.now();
  const name = fileName(profile.hero.name, now);
  const text = fileText(profile, now);
  const file = new File([text], name, { type: 'application/json' });
  if (deviceOf(navigator) === 'ipad' && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
    } catch {
      return false; // the parent closed the sheet
    }
  } else {
    const url = URL.createObjectURL(file);
    const a = h('a', { href: url, download: name });
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  ctx.toast?.('keep.done', { file: name });
  return true;
}
export const keepButton = (ctx, profileOf, { cls = 'btn red', key = 'keep.save' } = {}) => button(t(key), async () => keepFile(ctx, await profileOf()), { cls });

// Open a file or a code. box: the place for the words and the choices. done(profile): the save is on this device now.
export async function takeIn(ctx, text, box, done) {
  const say = (key, params) => h('p', { role: 'status', text: t(key, params) });
  let profile;
  try {
    profile = readKept(text, { grades: ctx.data.game.grades });
  } catch (e) {
    return box.replaceChildren(say(e instanceof SaveError ? `parent.code.error.${e.reason}` : 'parent.code.error.data'));
  }
  const list = (await listProfiles()).filter((x) => !x.damaged);
  const max = ctx.data.game.maxProfiles;
  const put = async (id) => {
    if (id) profile.id = id;
    await saveProfile(profile);
    await done(profile);
  };
  const place = placeOf(profile, list, max);
  if (place === 'new') return put();
  // The same child is here, or the device is full: the parent says where it goes.
  const asNew = button(t('parent.code.as.new'), () => put(`p${Date.now().toString(36)}`), { cls: 'btn red' });
  const full = list.length >= max;
  asNew.disabled = full;
  return box.replaceChildren(
    say('parent.code.choose', { name: profile.hero.name }),
    h('div', { class: 'menu-list' }, [
      ...list.map((old) => button(t('parent.code.as.replace', { name: old.name }), async () => {
        if (!window.confirm(t('parent.code.replace.confirm', { old: old.name, name: profile.hero.name }))) return;
        await deleteProfile(old.id);
        await put(old.id);
      }, { cls: 'btn paper' })),
      asNew,
      full ? h('p', { class: 'muted', text: t('title.full', { max }) }) : null,
    ]),
  );
}
// The button that opens a file, with the place for its words.
export function openFile(ctx, done, { cls = 'btn paper' } = {}) {
  const box = h('div', { class: 'keep-box' });
  const pick = h('input', { type: 'file', accept: '.json,.txt,application/json,text/plain', hidden: true });
  pick.addEventListener('change', async () => {
    const f = pick.files?.[0];
    pick.value = '';
    if (f) await takeIn(ctx, await f.text(), box, done);
  });
  return h('div', { class: 'keep-open' }, [button(t('keep.open'), () => pick.click(), { cls }), pick, box]);
}

// After the first finished work of this visit, ask the browser to keep the storage of the game (not at the first touch: a browser can
// ask the parent, and the answer depends on how much the page is used).
let asked = false;
export async function askToStay() {
  if (asked || !navigator.storage?.persist) return;
  asked = true;
  try {
    if (!(await navigator.storage.persisted())) await navigator.storage.persist();
  } catch { /* the browser decides */ }
}
