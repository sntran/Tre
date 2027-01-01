// A small server for the files of this folder, as GitHub Pages serves them (gzip for text, an ETag), for the tools that look at the
// network (#240): it counts each request and its bytes, and close() is a real "no network" for the page and for the service worker.
import { createServer } from 'node:http';
import { createHash } from 'node:crypto';
import { gzipSync } from 'node:zlib';
import { readFile } from 'node:fs/promises';
import { extname, normalize } from 'node:path';

const ROOT = new URL('..', import.meta.url).pathname;
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.jpg': 'image/jpeg', '.png': 'image/png', '.woff2': 'font/woff2', '.txt': 'text/plain' };
const PACKED = new Set(['.html', '.js', '.css', '.json', '.svg', '.webmanifest', '.txt']);

export async function openSite() {
  const seen = []; // { path, bytes, status, at }
  const kept = new Map();
  const files = async (path) => {
    if (!kept.has(path)) {
      const body = await readFile(ROOT + path);
      const packed = PACKED.has(extname(path));
      kept.set(path, { body: packed ? gzipSync(body) : body, packed, tag: `"${createHash('sha1').update(body).digest('hex')}"` });
    }
    return kept.get(path);
  };
  const server = createServer(async (req, res) => {
    const url = new URL(req.url, 'http://site/');
    let path = normalize(decodeURIComponent(url.pathname)).replace(/^[/.]+/, '');
    if (!path || path.endsWith('/')) path += 'index.html';
    let answer = { status: 404, body: Buffer.alloc(0), head: {} };
    try {
      const f = await files(path);
      const head = { etag: f.tag, 'cache-control': 'max-age=600', 'content-type': TYPES[extname(path)] ?? 'application/octet-stream', ...(f.packed ? { 'content-encoding': 'gzip' } : {}) };
      answer = req.headers['if-none-match'] === f.tag ? { status: 304, body: Buffer.alloc(0), head } : { status: 200, body: f.body, head };
    } catch { /* no such file */ }
    seen.push({ path, bytes: answer.body.length, status: answer.status, at: Date.now() });
    res.writeHead(answer.status, answer.head);
    res.end(answer.body);
  });
  await new Promise((resolve) => { server.listen(0, '127.0.0.1', resolve); });
  return {
    base: `http://localhost:${server.address().port}/`,
    seen,
    close: () => new Promise((resolve) => { server.close(resolve); server.closeAllConnections(); }),
  };
}

// Wait until the service worker has the whole copy: each file of its list, and the height tiles of each land.
export async function waitForCopy(page, timeout = 120000) {
  const whole = () => page.evaluate(async () => {
    const name = (await caches.keys()).find((k) => k.startsWith('tre-'));
    const cache = name ? await caches.open(name) : null;
    const land = await cache?.match('data/world/land-giong.json');
    if (!land) return false;
    const have = new Set((await cache.keys()).map((r) => new URL(r.url).pathname));
    return (await land.json()).tiles.every((t) => have.has(`/data/geo/heights/${t}.bin`));
  });
  for (const end = Date.now() + timeout; !(await whole());) {
    if (Date.now() > end) throw new Error('the copy for the play with no network did not come');
    await page.waitForTimeout(500);
  }
}
