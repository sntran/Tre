// The first page, the link card, and the page for the parents (#238).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { dirname, join, normalize } from 'node:path';
import { friendsOf, TITLE_FRIENDS, boxOf, backSvg, bambooSvg, SCENE, flat } from '../src/world/titlescene.js';
import { bambooSections } from '../src/core/bamboo.js';
import { eraOf } from '../src/core/eras.js';
import { thingLook } from '../src/world/figures.js';
import { ABOUT_STORIES, WRITE_TO } from '../src/ui/about.js';
import { STORIES } from '../src/stories/index.js';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const json = (p) => JSON.parse(read(p));
const [vi, en] = ['vi', 'en'].map((l) => json(`i18n/${l}.json`));
const ids = (flags, o) => friendsOf(flags, o).map((f) => f.id).sort();

test('a new child sees the child, Nghé, bà, and two birds, and each story that is over adds its friend', () => {
  assert.deepEqual(ids({}), ['chicken', 'duckling', 'grandma', 'hero', 'nghe']);
  assert.deepEqual(ids(undefined), ids({}));
  const giong = { 'chapter1.end': true };
  assert.deepEqual(ids(giong), [...ids({}), 'giong'].sort());
  const both = { ...giong, 'lang.end': true, 'river.calmed': true };
  assert.deepEqual(ids(both), [...ids(giong), 'lang-lieu', 'song'].sort());
  assert.deepEqual(ids({}, { tet: true }), [...ids({}), 'peach', 'pot'].sort(), 'the days of Tết bring the pot and the peach tree');
});

test('the bamboo has one section for each story that is over, and a new child has the young shoot', () => {
  const n = (flags) => bambooSections({ flags });
  assert.deepEqual([n({}), n({ 'chapter1.end': true }), n({ 'chapter1.end': true, 'lang.end': true })], [0, 1, 2]);
  assert.equal(n({ 'chapter1.end': true, 'vvst.era1': true }), 1, 'the exam of the time of Gióng is not one more story');
  assert.equal(n({ 'chapter1.end': true, 'vvst.era2': true }), 2);
  const tall = [1, 2, 6, 10].map((k) => Math.min(...[...bambooSvg(k).matchAll(/points="([^"]+)"/g)].flatMap((m) => m[1].split(' ').map((p) => Number(p.split(',')[1])))));
  for (const y of tall) assert.ok(y > 0 && y < SCENE.top, `the top of the bamboo is in the picture: ${y}`);
  assert.ok(tall[1] < tall[0]);
});

test('each friend stands on the land, in the picture, has a look and a greeting, and no friend covers the face of another one', () => {
  const { figures } = json('data/figures.json');
  for (const f of TITLE_FRIENDS) {
    assert.ok(f.hero || figures[f.look] || thingLook(f.thing), f.id);
    if (f.id !== 'pot') for (const d of [vi, en]) assert.ok(d[f.say] && d[`title.who.${f.id}`], `${f.id} speaks`);
    const b = boxOf(f);
    assert.ok(b.left >= 0 && b.top >= 0 && b.left + b.width <= 1 && b.top + b.height <= 1, `${f.id} ${JSON.stringify(b)}`);
    assert.ok(Math.abs(f.u / 15.6) ** 3 + Math.abs(f.v / 10.4) ** 3 < 1, `${f.id} is on the land`);
  }
  const faces = TITLE_FRIENDS.filter((f) => !f.thing).map((f) => ({ id: f.id, v: f.v, at: flat(f.u, f.v, f.box[1] * 0.7) }));
  for (const a of faces) for (const b of faces) if (a.v < b.v) assert.ok(Math.hypot(a.at[0] - b.at[0], a.at[1] - b.at[1]) > 2, `${b.id} before ${a.id}`);
  assert.equal((backSvg().match(/class="rays"/g) ?? []).length, 1);
});

// All files that a module brings with it before it runs.
function brings(file, seen = new Set()) {
  if (seen.has(file)) return seen;
  seen.add(file);
  for (const m of read(file).matchAll(/^(?:import|export)[^'"]*from '([^']+)'|^import '([^']+)'/gm)) {
    const to = m[1] ?? m[2];
    if (to.startsWith('.')) brings(normalize(join(dirname(file), to)), seen); else seen.add(to);
  }
  return seen;
}
test('the page and its buttons come with a few small files: no three.js, no figures, no land, and no story before them', () => {
  const files = [...brings('src/main.js')];
  assert.ok(!files.some((f) => f === 'three' || /src\/(render\/(?!palette)|stories|works|core\/gen)|figures\.js|session\.js|ui\/(app|village|portraits)\.js/.test(f)), files.join(' '));
  const size = files.reduce((a, f) => a + statSync(new URL(`../${f}`, import.meta.url)).size, 0);
  assert.ok(files.length <= 40 && size < 420 * 1024, `${files.length} files, ${Math.round(size / 1024)} KB`);
  assert.match(read('src/main.js'), /await import\('\.\/start\.js'\)/, 'the game comes after the page');
  assert.ok(brings('src/start.js').has('src/ui/app.js'));
});

test('the cards name the same time as the world does', () => {
  const file = json('data/world/regions.json');
  for (const r of file.regions) for (const id of [r.id, ...r.maps]) assert.equal(eraOf(file, id), r.eraKey);
  assert.equal(eraOf(file, 'no-such-map'), file.regions.find((r) => r.id === file.start.region).eraKey);
});

test('a link to the game has a card in two languages with a picture of 1200 × 630', () => {
  const html = read('index.html');
  const tag = (k) => html.match(new RegExp(`<meta (?:name|property)="${k}" content="([^"]+)"`))?.[1] ?? '';
  for (const k of ['description', 'og:title', 'og:description', 'og:image', 'og:image:alt', 'og:url', 'og:locale', 'og:locale:alternate']) assert.ok(tag(k), k);
  assert.equal(tag('twitter:card'), 'summary_large_image');
  assert.deepEqual([tag('og:image:width'), tag('og:image:height')], ['1200', '630']);
  for (const k of ['description', 'og:description']) assert.ok(/[ạảãàáăâđêôơư]/.test(tag(k)) && /children/.test(tag(k)), `${k} in two languages`);
  const file = tag('og:image').replace('https://sntran.github.io/Tre/', '');
  const b = readFileSync(new URL(`../${file}`, import.meta.url));
  assert.ok(b.length < 300 * 1024, 'a message shows it at once');
  let at = 2;
  while (b[at + 1] < 0xc0 || b[at + 1] > 0xc2) at += 2 + b.readUInt16BE(at + 2);
  assert.deepEqual([b.readUInt16BE(at + 7), b.readUInt16BE(at + 5)], [1200, 630]);
});

test('the README shows the game first: the card, one sentence, the link, and the pictures, and then the technical part', () => {
  const md = read('README.md');
  const at = (x) => { const i = md.indexOf(x); assert.ok(i >= 0, x); return i; };
  const order = [at('art/card.jpg'), at('**[Play'), at('art/story/village.jpg'), at('art/story/giong.jpg'), at('art/story/dream.jpg'), at('art/story/crown.jpg'), at('art/story/tet.jpg'), at('## Test')];
  assert.deepEqual(order, [...order].sort((a, b) => a - b));
  at('For children from kindergarten to grade 5.');
  for (const m of md.matchAll(/src="(art\/[^"]+)"/g)) assert.ok(existsSync(new URL(`../${m[1]}`, import.meta.url)), m[1]);
});

test('a page that opens over the first page lies over the friends too', () => {
  assert.match(read('styles/main.css'), /\.title-scene \{[^}]*isolation: isolate/);
});

test('the page for the parents: no lock before it, one line for each story, the two seals, and nothing that is not true', () => {
  for (const id of ABOUT_STORIES) for (const d of [vi, en]) assert.ok(d[`about.learn.${id}`] && d[`about.story.${id}`], id);
  assert.ok(ABOUT_STORIES.every((id) => STORIES.some((s) => s.id === id)));
  for (const k of ['about.true.legend', 'about.true.history', 'mark.legend', 'mark.history']) assert.ok(vi[k] && en[k], k);
  assert.match(WRITE_TO, /^https:\/\/github\.com\/sntran\/Tre\//);
  const title = read('src/ui/title.js');
  assert.match(title, /openAbout\(ctx/);
  // Each sentence is short, for a parent who reads on a phone.
  for (const [k, s] of Object.entries(vi)) if (k.startsWith('about.')) for (const x of s.split(/[.!?:] /)) assert.ok(x.split(' ').length <= 22, `${k}: ${x}`);
});
