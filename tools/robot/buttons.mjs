// The law of the button (#208): each thing on a screen that looks like a button does something when a child
// presses it, or it is not on the screen. The robot opens each screen of the game on a phone in the browser
// and presses each visible button of it one time.
//   node tools/robot/buttons.mjs [--grade 0] [--base URL] [--three file] [--from save.json] [--out folder]
//     [--only screen,screen]
// A press does something when the screen changes, a sound or a voice comes, or the world tells an event.
// The tool prints each press that does nothing, and then it fails.
import { mkdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const args = process.argv.slice(2);
const opt = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const grade = Number(opt('--grade', 0));
const base = opt('--base', 'http://127.0.0.1:8123/');
const three = opt('--three', null);
const from = opt('--from', null);
const out = opt('--out', null);
const only = opt('--only', null)?.split(',') ?? null;
const require = createRequire(import.meta.url);
let playwright;
try {
  playwright = require('playwright');
} catch {
  playwright = require(`${process.env.NODE_PATH ?? '/usr/local/lib/node_modules'}/playwright`);
}
if (out) mkdirSync(out, { recursive: true });

// The screens: how to open each one from the village. The village and the title have their own buttons.
const modal = (name, cmd = {}) => `(await import('/src/ui/registry.js')).modals['${name}'](window.tre, ${JSON.stringify(cmd)})`;
// A press on the first answers of a test, until the right answer stands there.
const WRONG = `for (let i = 0; i < 12 && !document.querySelector('.numpad, .choice-grid'); i++) { document.querySelector('.modal-layer .btn.red, .modal-layer .btn.big')?.click(); await new Promise((r) => setTimeout(r, 600)); } const pick = () => { const p = window.tre.activeProblem; const c = [...document.querySelectorAll('.choice-grid button')]; if (c.length) return c[(p.answer + 1) % c.length].click(); const n = String(Number(p.answer) === 1 ? 2 : 1); [...document.querySelectorAll('.numpad button')].find((b) => b.textContent.trim() === n).click(); document.querySelector('.numpad .ok').click(); }; for (let i = 0; i < 4 && !document.querySelector('.answer-next'); i++) { pick(); await new Promise((r) => setTimeout(r, 700)); }`;
const SCREENS = {
  village: null,
  ride: `const v = window.tre.activeVillage.session; const E = (id) => v.state.entities.find((e) => e.id === id); const h = E('hero'); const n = E('friend:nghe'); if (n && !h.riding) { Object.assign(n.position, { x: h.position.x + 2, z: h.position.z }); v.command({ type: 'pet', id: 'friend:nghe' }); await new Promise((r) => setTimeout(r, 2500)); v.command({ type: 'hands', id: v.action()?.id ?? null }); await new Promise((r) => setTimeout(r, 2500)); }`,
  menu: `${modal('menu')};`,
  notebook: `${modal('notebook')};`,
  worldmap: `${modal('worldmap')};`,
  talk: `window.tre.activeVillage.session.command({ type: 'talk', dialogue: 'elder.intro' });`,
  practice: `${modal('practice', {})};`,
  quiz: `${modal('practice', { kind: 'exam' })};`,
  answer: `${modal('practice', { kind: 'exam' })}; await new Promise((r) => setTimeout(r, 800)); ${WRONG}`,
  exam: `delete window.tre.profile.flags['exam.era1.passed']; ${modal('exam', { kind: 'era1' })};`,
  wrong: `delete window.tre.profile.flags['exam.era1.passed']; ${modal('exam', { kind: 'era1' })}; await new Promise((r) => setTimeout(r, 800)); ${WRONG}`,
  chapter: `${modal('chapter')};`,
  calling: `${modal('calling', { change: true })};`,
  parent: `${modal('parent')};`,
  title: `window.tre.go('title');`,
  create: `await window.tre.go('title'); await window.tre.go('create');`,
};

const browser = await playwright.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, locale: 'vi-VN' });
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(`page error: ${e.message}`));
if (three) await page.route('https://cdn.jsdelivr.net/**', (r) => r.fulfill({ body: readFileSync(three), contentType: 'application/javascript', headers: { 'access-control-allow-origin': '*' } }));
await page.addInitScript(() => {
  window.__did = 0;
  const say = window.speechSynthesis?.speak?.bind(window.speechSynthesis);
  if (say) window.speechSynthesis.speak = (u) => { window.__did += 1; say(u); };
});
const start = async () => {
  await page.goto(`${base}index.html`);
  await page.waitForFunction(() => window.tre, null, { timeout: 60000 });
  await page.waitForTimeout(1500);
};
await start();
const save = from ? JSON.parse(readFileSync(from, 'utf8')) : null;
if (!save) throw new Error('--from: a save with a hero');
save.profile.grade = grade;
const enter = async () => {
  await page.evaluate(async (p) => (await import('/src/ui/storage.js')).saveProfile(p), save.profile);
  await start();
  await page.locator('.profiles button:visible').first().tap();
  await page.waitForFunction(() => window.tre.activeVillage, null, { timeout: 90000 });
  await page.waitForFunction(() => !document.querySelector('.loading-map'), null, { timeout: 90000 });
  await page.waitForTimeout(3500);
  await page.evaluate(() => {
    window.tre.bus.on?.('sound', () => { window.__did += 1; });
    const s = window.tre.activeVillage.session;
    s.listen((e) => { if (['hopped', 'jump', 'mount', 'dismount', 'press', 'open', 'close', 'workView', 'petted', 'names'].includes(e.type)) window.__did += 1; });
  });
};
// Close what is open.
const clear = () => page.evaluate(async () => {
  document.querySelectorAll('.modal-layer').forEach((x) => x.remove());
  const s = window.tre.activeVillage?.session;
  for (let i = 0; i < 30 && s?.screen; i++) {
    s.command({ type: ['dialogue', 'say'].includes(s.screen) ? 'next' : 'closed' });
    if (s.screen) s.command({ type: 'choose', n: 0 });
    await new Promise((r) => setTimeout(r, 60));
  }
});
// The visible buttons, and the things that look like one: a small box with a border and a ground.
const list = () => page.evaluate(() => {
  const layer = [...document.querySelectorAll('.modal-layer')].at(-1) ?? document.querySelector('.dialogue-layer') ?? document.body;
  const seen = [];
  for (const el of layer.querySelectorAll('*')) {
    const b = el.getBoundingClientRect();
    if (b.width < 18 || b.height < 18 || b.bottom < 0 || b.top > innerHeight || b.right < 0 || b.left > innerWidth) continue;
    const st = getComputedStyle(el);
    if (st.visibility === 'hidden' || st.display === 'none' || Number(st.opacity) < 0.2 || el.closest('[hidden]')) continue;
    const isButton = el.matches('button, [role=button], a[href], select, input[type=checkbox]') || (st.cursor === 'pointer' && !el.parentElement?.closest('button'));
    const looks = !el.closest('button') && !el.querySelector('button, input, select') && parseFloat(st.borderTopWidth) >= 2 && st.borderTopLeftRadius !== '0px' && st.backgroundColor !== 'rgba(0, 0, 0, 0)' && b.width < 220 && b.height < 130 && !el.matches('input, textarea, table *');
    if (!isButton && !looks) continue;
    if (el.disabled) continue;
    const x = Math.min(innerWidth - 2, Math.max(2, b.left + b.width / 2));
    const y = Math.min(innerHeight - 2, Math.max(2, b.top + b.height / 2));
    const top = document.elementFromPoint(x, y);
    if (!top || !(el === top || el.contains(top) || top.contains(el))) continue;
    seen.push({ x, y, what: `${el.tagName.toLowerCase()}.${String(el.className?.baseVal ?? el.className).replace(/ /g, '.')} "${(el.getAttribute('aria-label') ?? el.textContent ?? '').trim().slice(0, 40)}"`, isButton });
  }
  return seen;
});
const sign = () => page.evaluate(() => {
  const layers = [...document.querySelectorAll('.modal-layer, .dialogue-layer, .toast, .title, .create')];
  const v = window.tre.activeVillage;
  const h = v?.session.state.entities.find((e) => e.id === 'hero');
  return JSON.stringify([window.tre.scene, layers.map((x) => x.innerHTML), v?.session.viewAz?.(), v?.session.screen ?? null, Boolean(h?.jump || h?.hop || h?.route), document.documentElement.lang, [...document.querySelectorAll('.turns button, .hud > *, .village-map')].map((x) => `${x.className}${x.hidden}`)]);
});

const dead = [];
let presses = 0;
for (const [name, open] of Object.entries(SCREENS)) {
  if (only && !only.includes(name)) continue;
  let fresh = true;
  for (let i = 0; i < 60; i++) {
    if (fresh || (await page.evaluate(() => window.tre.scene)) !== 'village' || !(await page.evaluate(() => Boolean(window.tre.activeVillage)))) await enter();
    fresh = false;
    await clear();
    if (open) await page.evaluate(`(async () => { ${open.replace(/\(await import\(('[^']+')\)\)\.modals\[/g, '(await import($1)).modals[')} })()`).catch((e) => errors.push(`${name}: ${e.message.slice(0, 200)}`));
    await page.waitForTimeout(900);
    // A screen that still opens has no buttons yet: wait until the list does not change.
    let all = await list();
    for (let k = 0, same = 0; k < 20 && same < 2; k++) {
      await page.waitForTimeout(300);
      const next = await list();
      same = next.length === all.length && next.length > 0 ? same + 1 : 0;
      all = next;
    }
    if (i === 0) {
      console.log(`${name}: ${all.length} buttons`);
      if (out) await page.screenshot({ path: `${out}/${grade}-${name}.jpg`, type: 'jpeg', quality: 70 });
    }
    if (i >= all.length) break;
    const b = all[i];
    const before = await sign();
    await page.evaluate(() => { window.__did = 0; });
    await page.touchscreen.tap(b.x, b.y);
    presses += 1;
    let did = false;
    for (let k = 0; k < 8 && !did; k++) {
      await page.waitForTimeout(150);
      did = (await page.evaluate(() => window.__did).catch(() => 1)) > 0 || (await sign().catch(() => '')) !== before;
    }
    if (!did) dead.push(`${name}: ${b.what}${b.isButton ? '' : ' (it looks like a button)'}`);
  }
}
await browser.close();
console.log(`grade ${grade}: ${presses} presses, ${dead.length} do nothing`);
for (const x of [...dead, ...errors]) console.log(`  ${x}`);
process.exit(dead.length || errors.length ? 1 : 0);
