// The whole of Era 1 in the real game on a phone, in one go (#9): from the title screen and the hero
// creation to the title "Người tài" and the way home, with fingers on the screen only. The child is
// the child of tests/era-child.js; the hands are tools/era/hands.js. It takes one to three hours in a
// browser with no graphics card.
//   node tools/era/play.mjs [--grade 1] [--size 390x844] [--out folder] [--base URL]
//     [--turns 400] [--wrong 0] [--mistakes] [--from save.json | --story name] [--every 1]
// --wrong: so many wrong answers at the first last test (#198). --mistakes: the mistakes of
// tests/era-slips.js at each work too (#203). --from: a save of an earlier play (out/saves), to look at one part again.
// When the time limit of the day comes before the end, the child presses the button of the rest, and
// comes back the next day from the title screen, with the save of the game (--days: at most so many).
// --after 2: the child plays also so many days after the story (#205), and --calling smith
// is the helper that the child chooses. --sides bridge,loco,ferry,cart: the child also goes to these works by
// itself, and touches each red circle (tests/side-works.js, #214). --seed 7: the seed of the world.
// --diary: the play diary is on (#204), and out/diary-<n>.txt gets it at the end. --stops 20,30: the child
// does nothing for so many seconds, one time at each tenth turn; the log says when.
// --girl: the child touches "Bạn gái" and keeps the look that comes with it (#216). A frame also comes at each
// card of a new print.
// --sound: the log of the sounds goes to out/sound.json, with a voice that takes its time for each line (a browser in a
// test has no voice); tools/sound-log.mjs --check makes the recording and checks it (#222).
// --offline: one visit, and then no network at all: the tool serves the files itself and stops its server before the first touch (#240).
// A request to another site is a problem, with and without this option.
// --story: a start of tests/stories, for one task. --every: a frame each so
// many turns. The tool writes the frames, the saves, and play.json, and it fails when the title does
// not come, when the game has an error, or when the diary shows a child who finds no way.
import { mkdirSync, readFileSync, writeFileSync, appendFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { readDiary } from '../../src/core/playdiary.js';
import { lawsOf } from '../robot/diary.mjs';
import { LAWS } from '../robot/robot.mjs';
import { openSite, waitForCopy } from '../site.mjs';

const args = process.argv.slice(2);
const opt = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const grade = Number(opt('--grade', 1));
const [width, height] = opt('--size', '390x844').split('x').map(Number);
const out = opt('--out', 'era-play');
const offline = args.includes('--offline');
const site = offline ? await openSite() : null;
const base = site?.base ?? opt('--base', 'http://127.0.0.1:8123/');
const from = opt('--from', null);
const story = opt('--story', null);
const seed = Number(opt('--seed', 0));
const sides = opt('--sides', '').split(',').filter(Boolean);
const every = Number(opt('--every', 1));
const days = Number(opt('--days', 4));
const diary = args.includes('--diary');
const sound = args.includes('--sound');
const stops = opt('--stops', '').split(',').filter(Boolean).map(Number);
const require = createRequire(import.meta.url);
let playwright;
try {
  playwright = require('playwright');
} catch {
  playwright = require(`${process.env.NODE_PATH ?? '/usr/local/lib/node_modules'}/playwright`);
}
mkdirSync(`${out}/saves`, { recursive: true });
writeFileSync(`${out}/log.txt`, '');
const log = (x) => appendFileSync(`${out}/log.txt`, `${x}\n`);
const browser = await playwright.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const ctx = await browser.newContext({ viewport: { width, height }, hasTouch: true, isMobile: true, locale: 'vi-VN' });
const page = await ctx.newPage();
const problems = [];
ctx.on('request', (r) => {
  const u = new URL(r.url());
  if (u.protocol.startsWith('http') && u.origin !== new URL(base).origin) problems.push(`a request to another site: ${u.href}`);
});
page.on('pageerror', (e) => problems.push(`page error: ${e.message}`));
page.on('console', (m) => {
  if (!['error', 'warning'].includes(m.type()) || /GL Driver Message|extension not supported/.test(m.text())) return;
  problems.push(`console ${m.type()}: ${m.text().slice(0, 300)}`);
  log(problems.at(-1));
});
// The lines that the voice of the browser says.
await page.addInitScript(() => {
  window.__spoken = [];
  const say = window.speechSynthesis?.speak?.bind(window.speechSynthesis);
  if (say) window.speechSynthesis.speak = (u) => { window.__spoken.push(u.text); say(u); };
});
// A voice for a browser with no voice: it says a line for as long as a person does (0.085 seconds for a letter).
if (sound) await page.addInitScript(() => {
  const line = [];
  let timer = null;
  const next = () => {
    const u = line[0];
    if (!u) return;
    u.onstart?.({});
    timer = setTimeout(() => { line.shift(); u.onend?.({}); u.dispatchEvent?.(new Event('end')); next(); }, 200 + u.text.trim().length * 85);
  };
  const voice = { speak: (u) => { window.__spoken.push(u.text); line.push(u); if (line.length === 1) next(); }, cancel: () => { clearTimeout(timer); line.length = 0; }, getVoices: () => [{ lang: 'vi-VN', name: 'vi', localService: true }, { lang: 'en-US', name: 'en', localService: true }], pause() {}, resume() {}, addEventListener() {}, get speaking() { return line.length > 0; }, get pending() { return line.length > 1; } };
  Object.defineProperty(window, 'speechSynthesis', { value: voice, configurable: true });
});
// The days that went by since the start of the play: the clock of the browser is so many days later.
await page.addInitScript(() => {
  const late = Number(sessionStorage.getItem('play-days') ?? 0) * 24 * 60 * 60 * 1000;
  if (!late) return;
  const Now = window.Date;
  window.Date = class extends Now {
    constructor(...a) {
      if (a.length) super(...a);
      else super(Now.now() + late);
    }
    static now() {
      return Now.now() + late;
    }
  };
});
const cdp = await ctx.newCDPSession(page);
const touch = (type, x, y, timestamp = Date.now() / 1000) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }], timestamp });
const finger = async (x, y) => {
  const t = Date.now() / 1000;
  await touch('touchStart', x, y, t);
  await page.waitForTimeout(80);
  await touch('touchEnd', 0, 0, t + 0.08);
};
let frames = 0;
const shot = async (name) => {
  frames += 1;
  await page.screenshot({ path: `${out}/${String(frames).padStart(4, '0')}-${name.replace(/[^\w.-]+/g, '-')}.jpg`, type: 'jpeg', quality: 70 }).catch(() => {});
};
let parts = 0;
await page.exposeFunction('__finger', finger);
await page.exposeFunction('__touch', (type, x, y) => touch(type, x, y).then(() => null));
let lastTurn = '';
await page.exposeFunction('__log', async (x) => {
  log(x);
  const turn = /^\d+ +(\d+) (\S+) hero/.exec(x);
  if (turn && Number(turn[1]) % every === 0) {
    lastTurn = `t${turn[1].padStart(3, '0')}-${turn[2]}`;
    await shot(lastTurn);
  }
});
await page.exposeFunction('__shot', (turn, name) => shot(`t${String(turn).padStart(3, '0')}-${name}`));
await page.exposeFunction('__part', (goal, text) => writeFileSync(`${out}/saves/${String(parts++).padStart(2, '0')}-${goal.replace('/', '-')}.json`, text));

await page.goto(`${base}index.html?${[story ? `story=${story}` : null, diary ? 'diary' : null].filter(Boolean).join('&')}`);
await page.waitForFunction(() => window.tre, null, { timeout: 60000 });
await page.waitForTimeout(3000);
if (site) {
  await waitForCopy(page);
  // The hands of the tool are not a part of the game: they come now. A file of the game that only they bring is a problem.
  const extra = await page.evaluate(async () => {
    const files = async () => { const all = []; for (const n of await caches.keys()) for (const r of await (await caches.open(n)).keys()) all.push(new URL(r.url).pathname); return all; };
    const before = new Set(await files());
    await import('/tools/era/hands.js');
    await new Promise((go) => setTimeout(go, 1500));
    return (await files()).filter((f) => !before.has(f) && !/^\/(tools|tests)\//.test(f));
  });
  if (extra.length) problems.push(`the copy of the game has no ${extra.join(', ')}`);
  await site.close();
  log(`no network from here: ${site.seen.length} requests and ${(site.seen.reduce((n, x) => n + x.bytes, 0) / 1e6).toFixed(2)} MB in the visit`);
  await page.reload();
  await page.waitForFunction(() => window.tre, null, { timeout: 60000 });
  await page.waitForTimeout(3000);
}
const inWorld = () => page.evaluate(() => Boolean(window.tre.activeVillage));
const tap = async (loc) => {
  const b = await loc.boundingBox().catch(() => null);
  if (!b) return false;
  await finger(b.x + b.width / 2, b.y + b.height / 2);
  await page.waitForTimeout(700);
  return true;
};
if (from) {
  await page.evaluate(async (p) => (await import('/src/ui/storage.js')).saveProfile(p), JSON.parse(readFileSync(from, 'utf8')).profile);
  await page.reload();
  await page.waitForFunction(() => window.tre, null, { timeout: 60000 });
  await page.waitForTimeout(3000);
}
await shot('title');
if (from) await tap(page.locator('.profiles button:visible').first());
const told = []; // what the voice says after a touch of a choice (#197)
const heardAfter = async (loc, what) => {
  await page.evaluate(() => { window.__spoken.length = 0; });
  if (await tap(loc)) told.push([what, (await page.evaluate(() => window.__spoken.slice())).join(' | ')]);
};
for (let k = 0; k < 20 && !(await inWorld()); k++) {
  // The question to the parents about the voice (#239): a browser in a test has none, so the play goes on without it.
  if (await page.locator('.voice-check:visible').count()) {
    await shot('voice');
    await tap(page.locator('.voice-check .voice-answers button:visible').last());
    continue;
  }
  if (await page.locator('.name-input:visible').count()) {
    await heardAfter(page.locator('.option-grid button:visible').nth(1), 'girl');
    if (!args.includes('--girl')) await heardAfter(page.locator('.option-grid button:visible').nth(0), 'boy');
    await heardAfter(page.locator('.name-choices button:visible').first(), 'name');
    await shot('create-name');
  } else if (await page.locator('.grade-actions:visible').count()) {
    await heardAfter(page.locator(`.option-grid button[aria-label$=" ${grade}"]:visible`).first(), 'grade');
    await shot('create-grade');
    // The world of the play is known before the play: its seed comes from the clock at the last touch.
    if (seed) await page.evaluate((n) => {
      const now = Date.now;
      Date.now = () => (window.tre.profile ? (Date.now = now)() : Math.floor(now() / 2 ** 32) * 2 ** 32 + n);
    }, seed);
  } else if (await page.locator('.create:visible').count()) await shot('create-look');
  await tap(page.locator('.btn.big.red:visible').last());
}
log(`the voice at the choices: ${JSON.stringify(told)}`);
await page.waitForFunction(() => window.tre.activeVillage, null, { timeout: 120000 });
await page.waitForTimeout(2000);
await page.exposeFunction('__card', () => shot('card'));
await page.evaluate(() => {
  let last = null;
  new MutationObserver(() => {
    const c = document.querySelector('.print-card:not(.going)');
    if (c && c !== last) setTimeout(() => window.__card(), 600);
    last = c ?? last;
  }).observe(document.body, { childList: true, subtree: true });
});
// The log of the sounds: written each 30 seconds, so that a play that stops has one too.
let soundOut = 0;
const listen = async () => {
  if (!sound) return;
  const n = (soundOut += 1);
  await page.evaluate(async () => { const a = await import('/src/ui/audio.js'); window.__sound = a.recordSound(); window.__soundCost = a.soundCost; });
  const write = async () => {
    const x = await page.evaluate(() => ({ log: window.__sound?.log ?? [], cost: window.__soundCost?.() ?? null })).catch(() => null);
    if (!x) return;
    writeFileSync(`${out}/sound${n > 1 ? `-${n}` : ''}.json`, JSON.stringify(x.log));
    writeFileSync(`${out}/sound-cost.json`, JSON.stringify(x.cost));
  };
  const timer = setInterval(() => (n === soundOut ? write() : clearInterval(timer)), 30000);
  timer.unref();
  return write;
};
let saveSound = await listen();
let result = null;
const sidesDone = []; // the side works that are done, also on an earlier day of the play
try {
  for (let day = 1, before = { turns: 0, parts: [], notes: [] }; day <= days; day++) {
    result = await page.evaluate(async (o) => (await import('/tools/era/hands.js')).start(o), { turns: Number(opt('--turns', 400)) - before.turns, wrong: Number(opt('--wrong', 0)), mistakes: args.includes('--mistakes'), stops: day === 1 ? stops : [], after: Number(opt('--after', 0)), calling: opt('--calling', null), sides, sidesDone });
    sidesDone.splice(0, sidesDone.length, ...(result.sides ?? []));
    if (result.errors) problems.push(`${result.errors} errors in the frames: ${result.lastError}`);
    result.parts = [...before.parts, ...result.parts.map((p) => ({ ...p, turn: p.turn + before.turns, day }))];
    result.notes = [...before.notes, ...result.notes];
    result.turns += before.turns;
    result.day = day;
    if (!result.rested) break;
    before = result;
    await saveSound?.();
    log(`== the rest after ${result.turns} turns: day ${day + 1}`);
    await tap(page.locator('.btn.big.red:visible, .btn.red:visible').last());
    await page.waitForTimeout(1500);
    await page.evaluate((d) => sessionStorage.setItem('play-days', String(d)), day);
    await page.reload();
    await page.waitForFunction(() => window.tre, null, { timeout: 60000 });
    await page.waitForTimeout(3000);
    await shot(`day-${day + 1}-title`);
    await tap(page.locator('.profiles button:visible').first());
    await page.waitForFunction(() => window.tre.activeVillage, null, { timeout: 120000 });
    await page.waitForTimeout(2000);
    await shot(`day-${day + 1}`);
    saveSound = await listen();
  }
} catch (e) {
  problems.push(`the play stopped: ${e.message.slice(0, 600)}`);
  await shot('stopped');
}
await saveSound?.();
if (!result?.ok) problems.push('the child did not come to the end');
if (diary) {
  const list = await page.evaluate(() => window.tre.playDiary.list()).catch(() => []);
  list.forEach((d, i) => writeFileSync(`${out}/diary-${list.length - i}.txt`, d.text));
  if (!list.length) problems.push('there is no play diary');
  for (const d of list) for (const f of lawsOf(readDiary(d.text)).filter((x) => x.law === 'noWay')) problems.push(`${LAWS.noWay} at ${Math.round(f.t)} s: ${f.detail}`);
}
writeFileSync(`${out}/play.json`, JSON.stringify({ grade, told, result, problems }, null, 2));
log(`${result?.ok ? 'OK' : 'NOT OK'} ${JSON.stringify(result?.parts ?? [])}`);
for (const p of problems) console.log(p);
console.log(`grade ${grade}: ${result?.ok ? 'the title came' : 'no title'}, ${result?.turns ?? 0} turns, ${result?.day ?? 1} days, ${frames} frames, ${result?.notes.length ?? 0} notes, ${problems.length} problems`);
await browser.close();
process.exit(problems.length ? 1 : 0);
