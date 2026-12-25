// A play on a phone, as a child plays (#46 and the issues of the play test): the real game in a
// headless browser at 390 × 844 with touch, and only taps on the screen and the buttons of the
// screen. No story command, no keyboard, and no teleport. The tool saves the frames of the play,
// and it fails when the page has an error or a warning, when the frame loop stops, when a tap on
// free ground that the hero can walk to does not move the hero, when a tap on a place of a task
// does not choose it, when a portrait in a frame stays empty, or when a press of the big button
// does an act that is not the picture that was on the button just before the press, or does
// nothing on a picture with an act (#68).
// Run it from the root of the repository with a local server on port 8123
// (python3 -m http.server 8123), and Playwright (npm install playwright, or a global one):
//   node tools/phone-play.mjs <plan.json> [--out <folder>] [--base <URL>] [--three <three.module.min.js>]
// A plan is JSON: { "start": "?practice=bo-que", "lang": "vi", "size": [390, 844], "dsf": 1, "steps": [...],
// "allow": [...] }. allow: parts of the text of known problems that do not fail the play (for a
// problem that a later issue fixes).
// The steps:
//   { "create": "Nam" }          pass the hero creation (a new game or the short creation of a link);
//                                with "grade": 4, a tap on the tile of that grade
//   { "tap": [x, y] }            a tap at a point of the screen
//   { "tap": { "person": "teacher" } }, { "tap": { "thing": "rod:1" } }, { "tap": { "cell": [x, y] } },
//   { "tap": { "place": "mat" } } a tap on a person, a thing, a cell of the map, or the middle of a
//                                place of a task, where the screen shows it
//   { "tap": { "stem": 4 } }     a tap on the stem of the woodcutter, 4 half blocks from its start
//   { "tap": { "row": 8 } }      a tap on the row of the fisher, 8 half blocks from its start
//   { "tap": { "thingExpr": "expr" } } a tap on the thing whose id the expression gives
//   { "tap": { "person": "teacher", "dx": 60 } } a tap 60 points to the right of a target
//   { "tap": {...}, "then": {...}, "gap": 0.4 } a second tap soon after the first
//   { "tap": { "star": true } }  a tap on the goal star (or the arrow at the edge of the screen)
//   { "tap": { "star": "healer" } } a tap on the star (or the arrow) with the face of that person
//   { "walk": { "person": "woodcutter" }, "taps": 12 } taps toward a target until the hero is near it
//   { "press": true }            a quick tap on the big button (the press and the release at once);
//                                the picture before it and the act of the press go in play.json
//   { "hold": 1.5 }              the big button down for this many seconds
//   { "hold": 0.5, "at": ".jump-btn" } another button down for this many seconds
//   { "hold": { "until": "expr", "timeout": 30, "print": "expr" }, "shot": "name" } the big button
//                                down until the expression is true (a child who looks at the band),
//                                with a value and a frame before the finger goes up
//   { "button": ".jump-btn" }    a tap on another button of the screen (a CSS selector)
//   { "click": "Tiếp" }          a tap on a visible button with this text
//   { "select": "Language", "value": "vi" } a tap on a list of choices (its label), then a choice
//   { "answer": "right" }        the answer of the question on the screen (an exam or a practice
//                                with the teacher): a tap on the choice, or the keys of the pad and
//                                the check; "wrong" taps another answer
//   { "goto": "?practice=hai-thuoc" } a new link in the same tab (the page goes with no end)
//   { "gate": true }             a parent passes the parent gate (the lock held, the answer typed);
//                                "wrong" gives a wrong answer first (with "shot": a frame of it)
//   { "profile": "week.json" }   a test profile into the store of the browser, and the page again
//   { "stick": [dx, dy, 1.5] }   the stick: a finger down at the stick, moved by dx, dy, for seconds
//   { "drag": [[x0, y0], [x1, y1], 0.6] } a finger that moves over the screen (the slingshot)
//   { "pinch": 0.4 }             two fingers that come together (under 1: the far view) or go
//                                apart (over 1: the near view)
//   { "read": 10 }               taps on the box of a talk, up to this many lines
//   { "wait": 2 }                seconds of play with no finger
//   { "restless": 20, "seed": 1 } seconds of random taps, presses, and jumps near the hero
//   { "shot": "name" }           a frame of the screen (JPEG) in the out folder
//   { "until": "expr", "timeout": 120 } play on with no finger until the expression is true
//   { "check": "expr" }          a JavaScript expression on window.tre that must be true
//   { ..., "if": "expr" }        any step: it runs only when the expression is true
//   { "print": "expr" }          the value of a JavaScript expression on window.tre, in the output
//   { "light": "name", "at": { "place": "mat" }, "size": 140 } the mean lightness (0 to 1) of a
//                                square of the screen around a target (#65), kept under its name
//   { "lightRatio": ["night", "day"], "min": 0.8 } the lightness of the first over the second must be
//                                at least min (#65: the work at night is as clear as in the day)
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { createRequire } from 'node:module';

const args = process.argv.slice(2);
const opt = (name, fallback) => {
  const i = args.indexOf(name);
  return i >= 0 ? args.splice(i, 2)[1] : fallback;
};
const out = opt('--out', 'phone-play');
const base = opt('--base', 'http://127.0.0.1:8123/');
const three = opt('--three', null);
const plan = JSON.parse(readFileSync(args[0], 'utf8'));
const require = createRequire(import.meta.url);
let playwright;
try {
  playwright = require('playwright');
} catch {
  playwright = require(`${process.env.NODE_PATH ?? '/usr/local/lib/node_modules'}/playwright`);
}
mkdirSync(out, { recursive: true });

const [width, height] = plan.size ?? [390, 844];
const browser = await playwright.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: plan.dsf ?? 1, hasTouch: true, isMobile: true, locale: plan.lang === 'en' ? 'en-US' : 'vi-VN' });
const page = await ctx.newPage();
if (three) await page.route('https://cdn.jsdelivr.net/**', (r) => r.fulfill({ body: readFileSync(three), contentType: 'application/javascript', headers: { 'access-control-allow-origin': '*' } }));
const problems = [];
const log = [];
page.on('pageerror', (e) => problems.push(`page error: ${e.message}`));
// A warning or an error of the game fails the play (#59: each portrait threw an error, and the
// game only wrote a warning). The report names the place in the code.
page.on('console', (m) => {
  if (m.type() !== 'error' && m.type() !== 'warning') return;
  // A note of the GL driver of the headless browser (a stall on a read of pixels, an extension
  // that the software GPU does not have) is not of the game.
  if (/GL Driver Message|extension not supported/.test(m.text())) return;
  const at = m.location()?.url ? ` (${m.location().url.replace(base, '')}:${m.location().lineNumber + 1})` : '';
  problems.push(`console ${m.type()}: ${m.text().slice(0, 300)}${at}`);
});
await page.goto(`${base}index.html${plan.start ?? ''}`);
await page.waitForFunction(() => window.tre, null, { timeout: 60000 });
if (plan.lang) await page.evaluate((code) => window.tre.chooseLanguage?.(code), plan.lang);

// A finger on the screen: down, a move, and up (pointer events of the kind touch).
const cdp = await ctx.newCDPSession(page);
// Each event of a finger has its own time (timestamp, seconds since the epoch), so that a tap is a
// tap of TAP seconds for the page also when the page is slow (#114: in a slow headless page the
// finger up came 0.25 to 0.8 s after the finger down, and each tap of the jump button was a long
// hop).
const TAP = 0.08;
const touch = (type, x, y, timestamp = Date.now() / 1000) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }], timestamp });
const sleep = (s) => page.waitForTimeout(s * 1000);
async function finger(points, seconds = 0) {
  const [x0, y0] = points[0];
  const t0 = Date.now() / 1000;
  await touch('touchStart', x0, y0, t0);
  const n = Math.max(1, Math.round(seconds * 30));
  for (let k = 1; k <= n && points.length > 1; k++) {
    const t = k / n;
    const [x1, y1] = points[points.length - 1];
    await touch('touchMove', x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, t0 + seconds * t);
    await sleep(seconds / n);
  }
  const held = Math.max(seconds, TAP);
  if (points.length === 1) await sleep(held);
  await touch('touchEnd', 0, 0, t0 + held);
}
const tapAt = (x, y) => finger([[x, y]]);
// Two fingers on the middle of the screen that go apart (k over 1) or come together (k under 1):
// a pinch (#83: a pinch out shows the far view).
async function pinch(k, seconds = 0.6) {
  const cx = width / 2;
  const cy = height / 2;
  const at = (d) => [{ x: cx - d, y: cy, id: 1 }, { x: cx + d, y: cy, id: 2 }];
  const d0 = k < 1 ? 120 : 40;
  const d1 = d0 * k;
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: at(d0) });
  const n = Math.max(1, Math.round(seconds * 30));
  for (let i = 1; i <= n; i++) {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: at(d0 + (d1 - d0) * (i / n)) });
    await sleep(seconds / n);
  }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
}
// The picture of the big button and the act of each press (#68): before a press, the act on the
// button (its kind, its target, and its id); the session tells the act of the press with the same
// id. The play fails when a press does an act that is not the picture that was on the button.
const presses = [];
const pressEvents = [];
// Each page (a new link, a profile) and each session of a page has its own number: the ids of the
// acts start again in a new session.
let nextGen = 1;
async function listenPresses() {
  const made = await page.evaluate((gen) => {
    const s = window.tre?.activeVillage?.session;
    if (!s || window.__pressOf === s) return false;
    window.__pressOf = s;
    // A thing like another one: the same kind and size, of the same task (the stakes of one heap).
    window.__likeOf = (target) => {
      const it = window.tre?.activeVillage?.state().entities.find((x) => x.id === target)?.item;
      return it ? `${it.kind}:${it.size ?? ''}:${it.task ?? ''}` : target;
    };
    window.__pressGen = gen;
    window.__presses ??= [];
    window.__pressCount ??= 0;
    s.listen((e) => {
      if (e.type !== 'press') return;
      window.__pressCount += 1;
      window.__presses.push({ gen, id: e.id, act: e.act ? `${e.act}|${e.target}` : '', like: e.act ? `${e.act}|${window.__likeOf(e.target)}` : '', done: e.done, wait: Boolean(e.wait), again: Boolean(e.again) });
    });
    return true;
  }, nextGen).catch(() => false);
  if (made) nextGen += 1;
}
async function pictureOfButton(step) {
  await listenPresses();
  return page.evaluate((step) => {
    const b = document.querySelector('.act-btn');
    const shown = b?.dataset.act ?? '';
    const [act, target] = shown.split('|');
    return { step, gen: window.__pressGen ?? 0, id: b?.dataset.actId ? Number(b.dataset.actId) : null, shown, like: shown && window.__likeOf ? `${act}|${window.__likeOf(target)}` : shown };
  }, step).catch(() => ({ step, gen: 0, id: null, shown: '' }));
}
// The press events since the last read belong to the step that ran then.
async function readPresses(step) {
  const evs = await page.evaluate(() => (window.__presses ?? []).splice(0)).catch(() => []);
  pressEvents.push(...evs.map((e) => ({ ...e, step })));
}
function checkPresses() {
  // The events of a press: from its step up to the next press (a press during a walk does its act
  // some steps later).
  presses.forEach((p, k) => {
    const end = presses[k + 1]?.step ?? Infinity;
    p.events = pressEvents.filter((e) => e.gen === p.gen && e.id === p.id && e.step >= p.step && e.step < end);
    for (const e of p.events) {
      // The same act on a like thing is the act of the picture (#68: the walk to a tapped stake can
      // end at another stake of the heap).
      if (e.done && e.act !== p.shown && e.like !== p.like) problems.push(`step ${p.step}: the button showed "${p.shown}", and the press did "${e.act}"`);
    }
    // A press on an act that the button showed is never refused at once (a press that waits for the
    // end of a walk can do nothing there, when the walk ends stuck).
    if (p.shown && p.events.some((e) => !e.done && !e.wait && !e.again) && !p.events.some((e) => e.done || e.wait || e.again)) problems.push(`step ${p.step}: the button showed "${p.shown}", and the press did nothing`);
  });
}
const center = async (selector) => {
  const box = await page.locator(selector).first().boundingBox();
  return box ? [box.x + box.width / 2, box.y + box.height / 2] : null;
};
// The screen point of a target of a tap: a person, a thing, a cell, or the goal star.
async function pointOf(spec) {
  if (Array.isArray(spec)) return spec;
  return page.evaluate((s) => {
    const v = window.tre.activeVillage;
    if (!v) return null;
    let p = null;
    if (s.person) p = v.screenOfPerson(s.person);
    else if (s.thing) p = v.screenOfThing(s.thing);
    // A thing that an expression names (the nearest lost duck): the id of the thing.
    else if (s.thingExpr) {
      const id = new Function('tre', `return (${s.thingExpr});`)(window.tre);
      p = id ? v.screenOfThing(id) : null;
    } else if (s.cell) p = v.screenOf(s.cell[0], s.cell[1]);
    else if (s.row !== undefined) {
      // A point of the row of the fisher, this many half blocks from its start, at the height of
      // the row (where the stakes stand), as a child taps it (#63).
      const z = v.state().entities.find((e) => e.id === 'zone:line');
      p = z ? v.pointOf((z.zone.x + s.row) / 2, z.zone.z / 2, z.zone.y / 2) : null;
    } else if (s.stem !== undefined) {
      // A point of the stem of the woodcutter, this many half blocks from its start.
      const st = v.state().entities.find((e) => e.id === 'stem:woodcutter');
      p = st ? v.pointOf((st.position.x + s.stem) / 2, st.position.z / 2) : null;
    }
    else if (s.place) {
      // The middle of the rect of a place of a task (the mat, the basket), on the ground.
      const z = v.state().entities.find((e) => e.id === `zone:${s.place}`);
      const r = z?.zone.rect;
      p = r ? v.pointOf((r.x0 + r.x1) / 4, (r.z0 + r.z1) / 4) : null;
    }
    else if (s.star) {
      // { star: true }: the goal star; { star: 'healer' }: the star with the face of that person.
      const all = [...document.querySelectorAll('.world-marks .world-star:not([hidden]), .world-marks .edge-arrow:not([hidden])')];
      const el = s.star === true ? all.find((x) => x.classList.contains('main')) ?? all[0] : all.find((x) => x.querySelector('.star-face')?.dataset.who === s.star);
      const r = el?.getBoundingClientRect();
      p = r ? { x: r.x + r.width / 2, y: r.y + r.height / 2 } : null;
    }
    return p ? [p.x, p.y] : null;
  }, spec);
}
// Free ground under a screen point: a cell that the hero can walk to, more than two cells away,
// with no talk open. Return the cell of the hero then, or null.
const freeGround = (p) => page.evaluate(([x, y]) => {
  const v = window.tre.activeVillage;
  const s = v?.session;
  if (!v || !s || s.screen || document.querySelector('.dialogue-layer, .modal-layer')) return null;
  const t = v.targetUnder(x, y);
  const g = t?.ground;
  const c = v.heroTile();
  if (!g || g.thing || g.object || !c || s.placeAt?.(g.x, g.y)) return null;
  if (!s.tileMap.walkable(Math.floor(g.x), Math.floor(g.y)) || Math.hypot(g.x - c.x, g.y - c.y) < 2) return null;
  return { x: c.x, y: c.y };
}, p);
// Does the session choose this target in the next second?
async function chose(id) {
  for (let k = 0; k < 4; k++) {
    if (await page.evaluate((x) => window.tre.activeVillage?.session.chosen() === x, id)) return true;
    await sleep(0.25);
  }
  return false;
}
// Did the hero move from a cell in the next 3 seconds (a browser with no GPU is slow)?
async function movedSince(from) {
  for (let k = 0; k < 12; k++) {
    await sleep(0.25);
    const c = await page.evaluate(() => window.tre.activeVillage?.heroTile() ?? null);
    if (c && Math.hypot(c.x - from.x, c.y - from.y) > 0.5) return true;
  }
  return false;
}
// The tick of the world: a frame loop that stopped has the same tick after a second.
const tick = () => page.evaluate(() => window.tre.activeVillage?.session.state.tick ?? null);
let rng = 1;
const random = () => {
  rng = (rng * 1103515245 + 12345) % 2147483648;
  return rng / 2147483648;
};

let shots = 0;
// A frame of the screen. Before it, each portrait on the screen gets a few seconds to draw; a
// portrait that stays empty (a canvas of 1 × 1, #59) is a problem of the step.
const emptyPortraits = () => page.evaluate(() => [...document.querySelectorAll('canvas.portrait-img')]
  .filter((c) => c.width <= 1 && c.getBoundingClientRect().width > 0 && c.checkVisibility?.() !== false).length);
// The mean lightness (0 to 1, the mean of the red, green, and blue) of a PNG of the screen: an
// 8-bit RGB or RGBA image, with the filters of each row undone.
function meanLight(png) {
  let pos = 8;
  let w = 0;
  let h = 0;
  let bpp = 4;
  const data = [];
  while (pos < png.length) {
    const len = png.readUInt32BE(pos);
    const type = png.toString('ascii', pos + 4, pos + 8);
    const body = png.subarray(pos + 8, pos + 8 + len);
    if (type === 'IHDR') {
      w = body.readUInt32BE(0);
      h = body.readUInt32BE(4);
      bpp = body[9] === 2 ? 3 : 4;
    } else if (type === 'IDAT') data.push(body);
    pos += 12 + len;
  }
  const raw = inflateSync(Buffer.concat(data));
  const stride = w * bpp;
  const prev = new Uint8Array(stride);
  const row = new Uint8Array(stride);
  let sum = 0;
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)];
    for (let x = 0; x < stride; x++) {
      const v = raw[y * (stride + 1) + 1 + x];
      const a = x >= bpp ? row[x - bpp] : 0;
      const b = prev[x];
      const c = x >= bpp ? prev[x - bpp] : 0;
      const pa = Math.abs(b - c);
      const pb = Math.abs(a - c);
      const pc = Math.abs(a + b - 2 * c);
      const pred = f === 1 ? a : f === 2 ? b : f === 3 ? (a + b) >> 1 : f === 4 ? (pa <= pb && pa <= pc ? a : pb <= pc ? b : c) : 0;
      row[x] = (v + pred) & 255;
    }
    for (let x = 0; x < w; x++) sum += (row[x * bpp] + row[x * bpp + 1] + row[x * bpp + 2]) / 3;
    prev.set(row);
  }
  return sum / (w * h * 255);
}
const lights = {};
async function shot(i, name) {
  for (let k = 0; k < 12 && (await emptyPortraits()) > 0; k++) await sleep(0.5);
  const empty = await emptyPortraits();
  if (empty) problems.push(`step ${i}: ${empty} portraits on the screen are empty`);
  shots += 1;
  await page.screenshot({ path: `${out}/${String(shots).padStart(2, '0')}-${name}.jpg`, type: 'jpeg', quality: 80 });
}
try {
for (const [i, s] of (plan.steps ?? []).entries()) {
  const before = problems.length;
  // The events of the presses before the page goes (a new link, a profile). The press events of a
  // tap that is not on the button count too (window.__pressCount, #68: a tap on the arrow of a talk
  // box after the box closed pressed the big button).
  await readPresses(i - 1);
  await listenPresses();
  // A step with "if" runs only when the expression is true (a child who sees a torch taps the gate).
  if (s.if && !(await page.evaluate((expr) => Boolean(new Function('tre', `return (${expr});`)(window.tre)), s.if).catch(() => false))) continue;
  if (s.create !== undefined) {
    for (let k = 0; k < 12 && !(await page.evaluate(() => Boolean(window.tre.activeVillage))); k++) {
      const input = await page.$('.name-input');
      if (input && !(await input.inputValue())) await input.fill(s.create);
      // { "create": "Su", "grade": 4 }: a tap on the tile of that grade at the step of the grade.
      if (s.grade !== undefined) {
        const tile = page.locator(`.option-grid button[aria-label$=" ${s.grade}"]:visible`).first();
        const tb = await tile.boundingBox().catch(() => null);
        if (tb && (await tile.getAttribute('aria-pressed')) !== 'true') {
          await tapAt(tb.x + tb.width / 2, tb.y + tb.height / 2);
          await sleep(0.5);
        }
      }
      // The main button of the screen: the last red button (a chosen tile is red too). When it is
      // under the bottom of the screen, the child must scroll to find it: a problem.
      const main = page.locator('.btn.big.red:visible').last();
      let box = await main.boundingBox().catch(() => null);
      // The main button never covers a choice: a tap on a tile under it presses the button (#57).
      const covered = box && (await page.evaluate((b) => [...document.querySelectorAll('.option-grid > *')].filter((el) => {
        const r = el.getBoundingClientRect();
        return r.width && r.left < b.x + b.width && r.right > b.x && r.top < b.y + b.height && r.bottom > b.y;
      }).length, box));
      if (covered) problems.push(`create: the button ${(await main.textContent()).trim()} covers ${covered} choices`);
      if (box && box.y + box.height > height) {
        problems.push(`create: the button ${(await main.textContent()).trim()} is under the bottom of the screen`);
        await main.scrollIntoViewIfNeeded();
        box = await main.boundingBox().catch(() => null);
      }
      if (box) await tapAt(box.x + box.width / 2, box.y + box.height / 2);
      await sleep(0.8);
    }
    await page.waitForFunction(() => window.tre.activeVillage, null, { timeout: 120000 });
    await sleep(3);
  } else if (s.tap !== undefined) {
    // dx, dy: points from the target (a finger beside a person, #84).
    const at = await pointOf(s.tap);
    const p = at && !Array.isArray(s.tap) ? [at[0] + (s.tap.dx ?? 0), at[1] + (s.tap.dy ?? 0)] : at;
    if (!p) problems.push(`step ${i}: nothing on the screen for ${JSON.stringify(s.tap)}`);
    else {
      // A tap on free ground that the hero can walk to moves the hero (#53: a long press ended as a
      // tap, and the stop of the press ended the walk of the tap).
      const free = await freeGround(p);
      await tapAt(p[0], p[1]);
      if (free && !(await movedSince(free))) problems.push(`step ${i}: a tap on free ground at ${p.map(Math.round)} did not move the hero`);
      // A tap on a place of a task chooses that place (#48: a slow tap in the area of the stick did
      // nothing).
      if (s.tap.place && !(await chose(`zone:${s.tap.place}`))) problems.push(`step ${i}: a tap on the place ${s.tap.place} at ${p.map(Math.round)} did not choose it`);
      // "then": a second tap soon after the first, in the same step (#84: a tap beside a person and
      // then a tap on the person, within 1.5 seconds).
      if (s.then) {
        await sleep(s.gap ?? 0.4);
        const q = await pointOf(s.then);
        if (q) await tapAt(q[0] + (s.then.dx ?? 0), q[1] + (s.then.dy ?? 0));
        else problems.push(`step ${i}: nothing on the screen for ${JSON.stringify(s.then)}`);
      }
    }
    await sleep(s.after ?? 0.3);
  } else if (s.walk !== undefined) {
    // Taps toward the target, as a child taps where to go: on the target when the screen shows
    // it, else at the edge of the screen in its direction; until the hero is near it.
    let near = false;
    for (let k = 0; k < (s.taps ?? 12) && !near; k++) {
      const p = await pointOf(s.walk);
      const hero = await page.evaluate(() => {
        const v = window.tre.activeVillage;
        const c = v?.heroTile();
        const q = c ? v.screenOf(c.x, c.y) : null;
        return q ? [q.x, q.y] : null;
      });
      if (!p || !hero) break;
      near = Math.hypot(p[0] - hero[0], p[1] - hero[1]) < (s.near ?? 70);
      if (near) break;
      // A point on the line from the hero to the target, inside the play area of the screen.
      const [x0, y0, x1, y1] = [30, 170, width - 30, height - 200];
      let [x, y] = p;
      const t = Math.min(1, ...[x < x0 ? (x0 - hero[0]) / (x - hero[0]) : 1, x > x1 ? (x1 - hero[0]) / (x - hero[0]) : 1, y < y0 ? (y0 - hero[1]) / (y - hero[1]) : 1, y > y1 ? (y1 - hero[1]) / (y - hero[1]) : 1].filter((v) => v >= 0));
      x = hero[0] + (x - hero[0]) * t;
      y = hero[1] + (y - hero[1]) * t;
      await tapAt(x, y);
      await sleep(s.every ?? 2.5);
    }
    if (!near) problems.push(`step ${i}: the hero did not come to ${JSON.stringify(s.walk)}`);
  } else if (s.press) {
    const shown = await pictureOfButton(i);
    const p = await center('.act-btn');
    await tapAt(...p);
    await sleep(s.after ?? 0.3);
    await readPresses(i);
    presses.push(shown);
  } else if (s.hold !== undefined) {
    // "at": another button to hold (the jump button: a long hop over the shard, #114).
    if (!s.at) presses.push(await pictureOfButton(i));
    const p = await center(s.at ?? '.act-btn');
    if (typeof s.hold === 'number' && !s.shot) await finger([p], s.hold);
    else {
      await touch('touchStart', ...p);
      const t0 = Date.now();
      if (typeof s.hold === 'number') await sleep(s.hold);
      else {
        const timeout = (s.hold.timeout ?? 30) * 1000;
        let ok = false;
        while (!ok && Date.now() - t0 < timeout) {
          ok = await page.evaluate((expr) => Boolean(new Function('tre', `return (${expr});`)(window.tre)), s.hold.until).catch(() => false);
          if (!ok) await sleep(0.1);
        }
        if (!ok) problems.push(`step ${i}: the hold did not come to ${s.hold.until}`);
      }
      if (s.hold.print) console.log(`step ${i}: ${s.hold.print} = ${await page.evaluate((expr) => JSON.stringify(new Function('tre', `return (${expr});`)(window.tre)), s.hold.print).catch((e) => `error ${e.message}`)}`);
      if (s.shot) {
        await shot(i, s.shot);
      }
      await touch('touchEnd');
    }
    await sleep(0.2);
  } else if (s.button) {
    const p = await center(s.button);
    if (!p) problems.push(`step ${i}: no button ${s.button}`);
    else await tapAt(...p);
    await sleep(s.after ?? 0.3);
  } else if (s.click) {
    const btn = page.locator('button:visible, .btn:visible').filter({ hasText: s.click }).first();
    const box = await btn.boundingBox().catch(() => null);
    if (!box) problems.push(`step ${i}: no button with the text ${s.click}`);
    else if (box.y + box.height > height) problems.push(`step ${i}: the button ${s.click} is under the bottom of the screen`);
    else await tapAt(box.x + box.width / 2, box.y + box.height / 2);
    await sleep(s.after ?? 0.5);
  } else if (s.select) {
    // A native list of choices: the tap opens it, and the phone shows the choices in its own sheet.
    const sel = page.locator(`select[aria-label="${s.select}"]:visible`).first();
    const box = await sel.boundingBox().catch(() => null);
    if (!box) problems.push(`step ${i}: no list of choices ${s.select}`);
    else {
      await tapAt(box.x + box.width / 2, box.y + box.height / 2);
      await sel.selectOption(String(s.value));
    }
    await sleep(s.after ?? 1);
  } else if (s.answer !== undefined) {
    // A child who knows the answer of a question of the teacher or of an exam (or who does not):
    // a tap on the choice, or taps on the keys of the pad and then on the check.
    const right = s.answer !== 'wrong';
    const q = await page.evaluate((ok) => {
      const p = window.tre.activeProblem;
      if (!p) return null;
      if (p.kind === 'choice') return { skill: p.skill, choice: ok ? p.answer : (p.answer + 1) % p.choices.length };
      return { skill: p.skill, keys: String(ok ? p.answer : p.answer + 1).split('') };
    }, right);
    if (!q) problems.push(`step ${i}: no question on the screen`);
    else {
      console.log(`step ${i}: ${q.skill}, ${right ? 'right' : 'wrong'}`);
      const at = async (loc) => {
        const box = await loc.boundingBox().catch(() => null);
        if (!box) problems.push(`step ${i}: no key or choice for the answer`);
        else if (box.y + box.height > height) problems.push(`step ${i}: a key of the answer is under the bottom of the screen`);
        else await tapAt(box.x + box.width / 2, box.y + box.height / 2);
        await sleep(0.15);
      };
      if (q.choice !== undefined) await at(page.locator('.choice-grid button').nth(q.choice));
      else {
        for (const k of q.keys) await at(page.locator('.numpad button').filter({ hasText: new RegExp(`^${k === '.' ? '[.,]' : k}$`) }).first());
        await at(page.locator('.numpad .btn.ok'));
      }
    }
    await sleep(s.after ?? 1);
  } else if (s.goto !== undefined) {
    // A new link in the same tab (a practice link from the parent): the page goes away with no end
    // of its session, as on a phone, and the store of the browser stays.
    await page.goto(`${base}index.html${s.goto}`);
    await page.waitForFunction(() => window.tre, null, { timeout: 60000 });
    if (plan.lang) await page.evaluate((code) => window.tre.chooseLanguage?.(code), plan.lang);
    await sleep(s.after ?? 1);
  } else if (s.gate) {
    // A parent passes the parent gate: a finger on the lock until the question shows, then the
    // answer on the keyboard and a tap on the check. wrong: a wrong answer first.
    const lock = await center('.panel .btn.paper[aria-label]');
    if (!lock) problems.push(`step ${i}: no lock of the parent gate`);
    else {
      await touch('touchStart', ...lock);
      const t0 = Date.now();
      while (!(await page.locator('.gate-question').count()) && Date.now() - t0 < 10000) await sleep(0.1);
      await touch('touchEnd');
      const answer = async (right) => {
        const q = await page.locator('.gate-question').textContent();
        const [a, b] = q.match(/\d+/g).map(Number);
        await page.locator('.panel input').fill(String(right ? a * b : a * b + 1));
        const ok = await center('.panel .row.field .btn');
        await tapAt(...ok);
        await sleep(0.8);
      };
      if (s.gate === 'wrong') {
        await answer(false);
        if (s.shot) {
          await shot(i, s.shot);
        }
      }
      await answer(true);
      if (await page.locator('.gate-question').count()) problems.push(`step ${i}: the parent gate did not open`);
    }
  } else if (s.profile) {
    // A test profile (tools/week-profile.mjs) into the store of the browser, and the page again.
    const profile = JSON.parse(readFileSync(s.profile, 'utf8'));
    await page.evaluate(async (p) => (await import('./src/ui/storage.js')).saveProfile(p), profile);
    await page.reload();
    await page.waitForFunction(() => window.tre, null, { timeout: 60000 });
    if (plan.lang) await page.evaluate((code) => window.tre.chooseLanguage?.(code), plan.lang);
    await sleep(1);
  } else if (s.stick) {
    const [dx, dy, seconds = 1] = s.stick;
    const x = 80;
    const y = height - 80;
    await finger([[x, y], [x + dx, y + dy]], seconds);
  } else if (s.pinch !== undefined) {
    await pinch(s.pinch, s.seconds ?? 0.6);
    await sleep(s.after ?? 1);
  } else if (s.drag) {
    const [a, b, seconds = 0.6] = s.drag;
    await finger([a, b], seconds);
  } else if (s.read !== undefined) {
    for (let k = 0; k < s.read; k++) {
      const box = await page.locator('.dialogue-layer .dialogue, .dialogue-layer, .say-layer').first().boundingBox().catch(() => null);
      if (!box) break;
      await tapAt(box.x + box.width / 2, box.y + box.height - 10);
      await sleep(0.5);
    }
  } else if (s.wait !== undefined) {
    await sleep(s.wait);
  } else if (s.restless !== undefined) {
    rng = s.seed ?? 1;
    const end = Date.now() + s.restless * 1000;
    while (Date.now() < end) {
      const r = random();
      if (r < 0.45) await tapAt(30 + random() * (width - 60), 120 + random() * (height - 320));
      else if (r < 0.75) {
        const p = await center('.act-btn');
        if (random() < 0.5) await tapAt(...p);
        else await finger([p], random() * 1.5);
      } else if (r < 0.85) await tapAt(...(await center('.jump-btn')));
      else await finger([[80, height - 80], [80 + (random() - 0.5) * 100, height - 80 + (random() - 0.5) * 100]], random());
      await sleep(0.1 + random() * 0.4);
    }
  } else if (s.shot) {
    await shot(i, s.shot);
  } else if (s.check) {
    const ok = await page.evaluate((expr) => Boolean(new Function('tre', `return (${expr});`)(window.tre)), s.check).catch((e) => `error ${e.message}`);
    if (ok !== true) problems.push(`step ${i}: the check ${s.check} is not true`);
  } else if (s.until) {
    // Play on with no finger until the expression is true (the browser can be slower than a phone).
    // The page forbids eval in its own scripts (Content Security Policy), so the polls of
    // waitForFunction fail after the first one; page.evaluate is not under that rule.
    const t0 = Date.now();
    const limit = (s.timeout ?? 120) * 1000;
    let ok = false;
    let error = null;
    while (Date.now() - t0 < limit) {
      ok = await page.evaluate((expr) => Boolean(new Function('tre', `return (${expr});`)(window.tre)), s.until).catch((e) => { error = e.message.split('\n')[0]; return false; });
      if (ok) break;
      await sleep(0.5);
    }
    if (!ok) problems.push(`step ${i}: ${s.until} did not come true in ${Math.round((Date.now() - t0) / 1000)} seconds${error ? ` (${error})` : ''}`);
  } else if (s.light) {
    const p = await pointOf(s.at);
    const size = s.size ?? 140;
    if (!p) problems.push(`step ${i}: nothing on the screen for the light of ${JSON.stringify(s.at)}`);
    else {
      const x = Math.max(0, Math.min(width - size, p[0] - size / 2));
      const y = Math.max(0, Math.min(height - size, p[1] - size / 2));
      lights[s.light] = meanLight(await page.screenshot({ type: 'png', clip: { x, y, width: size, height: size } }));
      console.log(`step ${i}: the light of ${s.light} = ${lights[s.light].toFixed(3)}`);
    }
  } else if (s.lightRatio) {
    const [a, b] = s.lightRatio;
    const k = lights[a] / lights[b];
    console.log(`step ${i}: the light of ${a} over ${b} = ${Number.isFinite(k) ? k.toFixed(3) : k}`);
    if (!(k >= (s.min ?? 0.8))) problems.push(`step ${i}: the light of ${a} is ${Number.isFinite(k) ? Math.round(k * 100) : '?'}% of ${b}, less than ${Math.round((s.min ?? 0.8) * 100)}%`);
  } else if (s.print) {
    const v = await page.evaluate((expr) => JSON.stringify(new Function('tre', `return (${expr});`)(window.tre)), s.print).catch((e) => `error ${e.message}`);
    console.log(`step ${i}: ${s.print} = ${v}`);
  } else problems.push(`step ${i}: an unknown step ${JSON.stringify(s)}`);
  // The frame loop goes on: the tick of the world grows in a second and a half (when no line holds it,
  // and no map loads).
  const t0 = await tick();
  await sleep(1.5);
  const t1 = await tick();
  const held = await page.evaluate(() => Boolean(document.querySelector('.dialogue-layer, .modal-layer, .loading-svg')) || (window.tre.activeVillage?.session.screen ?? null) !== null);
  if (t0 !== null && t1 !== null && t0 === t1 && !held) problems.push(`step ${i}: the world stopped at tick ${t0}`);
  log.push({ step: i, ...s, problems: problems.slice(before) });
}
} catch (err) {
  // A step that cannot go on (a screen that did not come): the frame of the screen shows why.
  problems.push(`the play stopped: ${err.message.split('\n')[0]}`);
  await page.screenshot({ path: `${out}/stopped.jpg`, type: 'jpeg', quality: 80 }).catch(() => {});
}
await readPresses((plan.steps ?? []).length);
checkPresses();
// Each error of the frame loop (window.tre.errors) fails the play, also past the first five that the
// console shows (#192). A plan never allows it.
const broke = await page.evaluate(() => [window.tre?.errors ?? 0, window.tre?.lastError ?? '']).catch(() => [0, '']);
// The problems that a plan allows for now (a known problem of a later issue): a part of the text.
const allowed = (p) => (plan.allow ?? []).some((a) => p.includes(a));
const known = problems.filter(allowed);
problems.splice(0, problems.length, ...problems.filter((p) => !allowed(p)));
if (broke[0]) problems.push(`${broke[0]} errors in the frames: ${broke[1].slice(0, 400)}`);
for (const p of known) console.log(`known: ${p}`);
writeFileSync(`${out}/play.json`, JSON.stringify({ plan: args[0], problems, log, lights, presses }, null, 2));
for (const p of problems) console.log(p);
console.log(`${plan.steps?.length ?? 0} steps, ${shots} frames in ${out}, ${problems.length} problems`);
await browser.close();
process.exit(problems.length ? 1 : 0);
