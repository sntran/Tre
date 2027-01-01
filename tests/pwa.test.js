import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';

const root = new URL('../', import.meta.url).pathname;

// The files that the workflow ships (see .github/workflows/pages.yml).
function shipped() {
  const out = ['./', 'index.html', 'diary.html', 'manifest.webmanifest', 'LICENSE', 'content/LICENSE'];
  const walk = (dir) => {
    for (const name of readdirSync(join(root, dir))) {
      const rel = `${dir}/${name}`;
      if (statSync(join(root, rel)).isDirectory()) walk(rel);
      else if (!name.endsWith('.md')) out.push(rel);
    }
  };
  for (const dir of ['src', 'data', 'i18n', 'art', 'audio', 'styles', 'fonts', 'vendor']) walk(dir);
  return out.sort();
}

function swFiles() {
  const text = readFileSync(join(root, 'sw.js'), 'utf8');
  const list = text.slice(text.indexOf('const FILES = ['), text.indexOf('];', text.indexOf('const FILES = [')));
  return [...list.matchAll(/'([^']+)'/g)].map((m) => m[1]).sort();
}

// The height tiles of the start of the era (startTiles in the lands): the install keeps only these.
function startTiles() {
  const out = new Set();
  for (const f of readdirSync(join(root, 'data/world')).filter((n) => n.startsWith('land-'))) {
    const land = JSON.parse(readFileSync(join(root, 'data/world', f), 'utf8'));
    for (const t of land.startTiles ?? land.tiles ?? []) out.add(`data/geo/heights/${t}.bin`);
  }
  return out;
}

test('the service worker keeps a copy of each file that the site ships, but the height tiles of later', () => {
  const start = startTiles();
  assert.ok(start.size > 0);
  assert.deepEqual(swFiles(), shipped().filter((f) => !f.startsWith('data/geo/heights/') || start.has(f)));
});

// Run sw.js with a fake worker scope: a cache in a Map, and a fetch that the test controls.
async function serviceWorker(fetchOf, cached = {}) {
  const store = new Map(Object.entries(cached));
  const handlers = {};
  const cache = {
    match: async (r) => store.get(typeof r === 'string' ? r : new URL(r.url).pathname.slice(1)) ?? undefined,
    put: async (r, res) => { store.set(new URL(r.url).pathname.slice(1), res); },
    addAll: async () => {},
  };
  const scope = {
    location: { origin: 'https://tre.test' },
    addEventListener: (type, fn) => { handlers[type] = fn; },
    skipWaiting: () => {},
    clients: { claim: () => {} },
  };
  const text = readFileSync(join(root, 'sw.js'), 'utf8').replace('const WAIT = 4000;', 'const WAIT = 50;');
  new Function('self', 'caches', 'fetch', 'Response', text)(scope, { open: async () => cache, keys: async () => [] }, fetchOf, Response);
  return async (path) => {
    let answer;
    handlers.fetch({ request: { method: 'GET', url: `https://tre.test/${path}`, mode: 'cors' }, respondWith: (p) => { answer = p; } });
    return answer;
  };
}

test('a fetch slower than the time to wait still gives the file when the cache has no copy', async () => {
  const slow = () => new Promise((resolve) => setTimeout(() => resolve(new Response('icon')), 150));
  const get = await serviceWorker(slow);
  const res = await get('art/icon.svg');
  assert.equal(res.status, 200);
  assert.equal(await res.text(), 'icon');
  // With a copy, the copy comes after the time to wait.
  const withCopy = await serviceWorker(slow, { 'art/icon.svg': new Response('copy') });
  assert.equal(await (await withCopy('art/icon.svg')).text(), 'copy');
  // No network and no copy: an empty answer.
  const offline = await serviceWorker(() => Promise.reject(new Error('offline')));
  assert.equal((await offline('art/icon.svg')).status, 504);
});

test('the manifest and the page use relative paths only', () => {
  const manifest = JSON.parse(readFileSync(join(root, 'manifest.webmanifest'), 'utf8'));
  assert.equal(manifest.start_url, './');
  assert.equal(manifest.scope, './');
  for (const icon of manifest.icons) {
    assert.ok(!icon.src.startsWith('/'), icon.src);
    statSync(join(root, icon.src));
  }
  const html = readFileSync(join(root, 'index.html'), 'utf8');
  for (const m of html.matchAll(/(?:src|href)="([^"]+)"/g)) {
    assert.ok(!m[1].startsWith('/') && !/^https?:/.test(m[1]), m[1]);
  }
});

test('the code sends no requests to other sites', () => {
  const files = shipped().filter((f) => f.endsWith('.js') || f.endsWith('.css') || f.endsWith('.html') || f.endsWith('.json'));
  for (const f of files) {
    if (f === './') continue;
    const text = readFileSync(join(root, f), 'utf8');
    assert.ok(!/(fetch|import)\(\s*['"`]https?:/.test(text), `${f} fetches another site`);
    assert.ok(!/url\(\s*['"]?https?:/.test(text), `${f} loads a file from another site`);
    assert.ok(!/document\.cookie/.test(text), `${f} uses cookies`);
  }
});

test('three.js is in our own files at a fixed version with its license, and the page loads nothing from another site (#240)', () => {
  const html = readFileSync(join(root, 'index.html'), 'utf8');
  const url = './vendor/three/three.module.min.js';
  const map = html.match(/<script type="importmap">([^<]*)<\/script>/);
  assert.ok(map, 'the page has an import map');
  assert.deepEqual(JSON.parse(map[1]), { imports: { three: url } });
  assert.ok(html.indexOf('type="importmap"') < html.indexOf('type="module"'), 'the import map comes before the first module');
  // The file is the one of the package three@0.169.0 on npm, with no change.
  const sum = createHash('sha256').update(readFileSync(join(root, url))).digest('hex');
  assert.equal(sum, 'f7cee3c7533449a1505cc12cb5128b89e3d4fd3d7ea62b05f9f5464a217472ee');
  assert.match(readFileSync(join(root, 'vendor/README.md'), 'utf8'), /0\.169\.0.*\[MIT\]\(three\/LICENSE\)/);
  assert.match(readFileSync(join(root, 'vendor/three/LICENSE'), 'utf8'), /The MIT License[\s\S]*three\.js authors/);
  // The address of the game itself is only in the tags for the card of a link (#238): a browser loads nothing from them.
  const loads = html.replace(/<meta (?:property="og:(?:url|image)") content="https:\/\/sntran\.github\.io\/Tre\/(?:art\/card\.jpg)?">/g, '');
  assert.equal(loads.match(/https?:/), null);
  for (const f of ['index.html', 'diary.html']) {
    const policy = readFileSync(join(root, f), 'utf8').match(/Content-Security-Policy" content="([^"]*)"/)?.[1];
    assert.ok(policy?.startsWith("default-src 'self'"), `${f} has a policy`);
    for (const word of policy.replace(/[;]/g, ' ').split(/\s+/)) assert.match(word, /^('self'|'unsafe-inline'|'none'|'sha256-[^']+'|data:|blob:|[a-z]+-[a-z]+(-[a-z]+)?|)$/, `${f}: ${word}`);
  }
  // The policy of the page permits the import map by its hash only.
  const hash = createHash('sha256').update(map[1]).digest('base64');
  assert.ok(html.includes(`'sha256-${hash}'`), 'the policy has the hash of the import map');
  // Only the drawing code imports three.js.
  for (const f of shipped().filter((x) => x.endsWith('.js'))) {
    const text = readFileSync(join(root, f), 'utf8');
    if (/from 'three'/.test(text)) assert.ok(f.startsWith('src/render/'), `${f} imports three.js`);
  }
});

test('after the first visit the worker keeps each height tile of each land, one after the other, and a part that came stays (#240)', async () => {
  const handlers = {};
  const store = new Map();
  const asked = [];
  let network = true;
  for (const f of readdirSync(join(root, 'data/world')).filter((x) => /^land-.*\.json$/.test(x)).map((x) => x.replace('.json', ''))) store.set(`data/world/${f}.json`, readFileSync(join(root, `data/world/${f}.json`), 'utf8'));
  const first = 'data/geo/heights/N20E105.bin';
  store.set(first, 'kept');
  const cache = {
    match: async (k) => (store.has(k) ? { json: async () => JSON.parse(store.get(k)) } : undefined),
    add: async (k) => { asked.push(k); if (!network) throw new Error('offline'); store.set(k, 'kept'); },
  };
  const scope = { location: { origin: 'https://tre.test' }, addEventListener: (type, fn) => { handlers[type] = fn; }, skipWaiting() {}, clients: { claim() {} } };
  new Function('self', 'caches', 'fetch', 'Response', readFileSync(join(root, 'sw.js'), 'utf8'))(scope, { open: async () => cache, keys: async () => [] }, null, Response);
  const tell = async (data) => { let work = null; handlers.message({ data, waitUntil: (p) => { work = p; } }); await work; return work; };
  assert.equal(await tell('something else'), null);
  network = false;
  await tell('keep-rest'); // it fails quietly, and the next visit goes on
  assert.equal(asked.length, 1);
  network = true;
  await tell('keep-rest');
  const all = readdirSync(join(root, 'data/geo/heights')).filter((f) => f.endsWith('.bin')).map((f) => `data/geo/heights/${f}`);
  assert.deepEqual(all.filter((f) => !store.has(f)), [], 'each height tile is in the copy');
  assert.ok(!asked.includes(first), 'a tile of the copy is not loaded again');
  assert.match(readFileSync(join(root, 'src/start.js'), 'utf8'), /serviceWorker\.ready\)\s*\.then\(\(r\) => r\.active\?\.postMessage\('keep-rest'\)\)/);
});

// No request goes to another site (#240): the policy of the page stops one, and no code of the game has an address to ask. The names of
// pages that a person can touch (a link) and the names of the formats (w3.org) are not requests. tools/era/play.mjs looks at each
// request of a whole play in a real browser.
test('no code of the game asks another site for anything', () => {
  const LINKS = ['https://github.com/sntran/Tre/issues', 'https://github.com/sntran/Tre/blob/main/', 'http://www.w3.org/2000/svg', 'http://www.w3.org/1999/xhtml'];
  const wrong = [];
  // index.html has its own test above.
  for (const f of shipped().filter((x) => /\.(js|css|svg|html)$/.test(x) && !x.startsWith('vendor/') && x !== 'index.html')) {
    const text = readFileSync(join(root, f), 'utf8').replace(/^\s*(\/\/|\*|\/\*).*$/gm, '');
    for (const [, url] of text.matchAll(/((?:https?:)?\/\/(?:[a-z0-9-]+\.)+[a-z]{2,}[^\s'"`)>]*)/gi)) {
      if (!LINKS.some((l) => url.toLowerCase().startsWith(l.toLowerCase()))) wrong.push(`${f}: ${url}`);
    }
  }
  assert.deepEqual(wrong, []);
});
