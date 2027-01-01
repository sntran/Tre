// Each picture under art/ is asked for by the code, the styles, the data, or the README (#238, #9): the pictures of the
// old battle and crafting screens stayed for months with nothing that drew them.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const walk = (dir) => readdirSync(new URL(dir, root), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(`${dir}${e.name}/`) : [`${dir}${e.name}`]));
const text = (files) => files.map((f) => readFileSync(new URL(f, root), 'utf8')).join('\n');
// sw.js names each file for the copy with no network, so it is not a use.
const code = text([...walk('src/'), ...walk('styles/'), 'index.html', 'diary.html', 'manifest.webmanifest', 'README.md'].filter((f) => /\.(js|css|html|webmanifest|md)$/.test(f)));
const data = text(walk('data/').filter((f) => f.endsWith('.json') && !f.startsWith('data/geo/')));

// Does the code or the data ask for the picture art/<key>? The view adds "ui/" to the name of an
// icon (the picture of the big button, of a choice, of a bubble).
function asked(file) {
  const key = file.replace(/^art\//, '').replace(/\.(svg|png|json|jpg)$/, '');
  const all = `${code}\n${data}`;
  if (new RegExp(`['"\`(/]${key}(\\.(svg|png|json|jpg))?['"\`)?]`).test(all)) return true;
  if (!key.startsWith('ui/')) return false;
  const icon = key.slice(3);
  return new RegExp(`["']?(icon|icons|choiceIcons|buttonIcon)["']?\\s*[:=][^\\n]*['"]${icon}['"]`).test(all);
}

test('each file under art/ is asked for by the code, the styles, or the data', () => {
  const left = walk('art/').filter((f) => !f.endsWith('README.md') && !asked(f));
  assert.deepEqual(left, []);
});

test('the pictures of the old screens and the code that drew them are gone', () => {
  for (const f of ['art/fx/fire.svg', 'art/item/ore.svg', 'art/item/horse-part-head.svg', 'art/pattern/clouds.svg', 'art/ui/heart-empty.svg', 'src/render/assets.js']) assert.ok(!existsSync(new URL(f, root)), f);
});
