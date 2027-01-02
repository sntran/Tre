// The site that goes live (issue 240): this test runs the copy step of the workflow in a folder of its own. Each file that the
// game asks for must be there. On 2 January 2027 three.js was in our own files, but the deploy did not copy its folder: each
// other test was green, and no child could open the village.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const read = (f) => readFileSync(join(root, f), 'utf8');

// The lines of the step, as the shell of GitHub gets them.
function copyStep() {
  const lines = read('.github/workflows/pages.yml').split('\n');
  const from = lines.findIndex((l) => l.includes('name: Copy only the game files'));
  const run = lines.findIndex((l, i) => i > from && /^\s+run: \|$/.test(l));
  assert.ok(from > 0 && run > from, 'the step is there');
  const pad = lines[run + 1].match(/^\s+/)[0];
  const end = lines.findIndex((l, i) => i > run && l && !l.startsWith(pad));
  return lines.slice(run + 1, end).map((l) => l.slice(pad.length)).join('\n');
}

test('the site that goes live has each file that the game asks for, and three.js too', () => {
  const dir = mkdtempSync(join(tmpdir(), 'tre-site-'));
  try {
    // Only what a fresh copy of the repository has.
    const files = execFileSync('git', ['ls-files', '-c', '-o', '--exclude-standard'], { cwd: root, encoding: 'utf8', maxBuffer: 1e8 }).split('\n').filter((f) => f && existsSync(join(root, f)));
    for (const f of files) if (!/^(docs\/media|\.git)\//.test(f)) cpSync(join(root, f), join(dir, f));
    execFileSync('bash', ['-e', '-c', copyStep()], { cwd: dir, env: { ...process.env, GITHUB_SHA: '0123456789abcdef0123456789abcdef01234567' } });
    const site = (f) => existsSync(join(dir, '_site', f)) && statSync(join(dir, '_site', f)).size > 0;
    const sw = read('sw.js');
    const kept = [...sw.matchAll(/'((?:[\w-]+\/)*[\w.-]+\.\w+)'/g)].map((m) => m[1]).filter((f) => existsSync(join(root, f)));
    assert.ok(kept.length > 300, `${kept.length} files in the list for the play with no network`);
    assert.deepEqual(kept.filter((f) => !site(f)), []);
    // The names that a browser reads in the map of the modules of the first page.
    const map = JSON.parse(read('index.html').match(/<script type="importmap">([\s\S]*?)<\/script>/)[1]).imports;
    for (const url of Object.values(map)) assert.ok(site(url.replace('./', '')), url);
    assert.ok(site('vendor/three/LICENSE'), 'the license goes with three.js');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
