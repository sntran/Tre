// The hands of the child of tests/era-child.js in a real browser (#9): each tap, press, and hold is a
// finger on the screen (window.__finger and window.__touch of tools/era/play.mjs), and each box and
// screen is read and closed with taps. No command goes to the session from here.
import { eraChild } from '../../tests/era-child.js';
import { STEP } from '../../src/core/story.js';
import { STEP as TICK } from '../../src/core/world/step.js';
import { getEntity } from '../../src/core/world/state.js';

const sleep = (ms) => new Promise((go) => setTimeout(go, ms));
const village = () => window.tre.activeVillage;
const REST = 'the time of today is over, and the game went to the rest';
const loading = () => {
  // The time limit of the parents ended the play: say it, and do not wait for ever for the village (#203).
  if (window.tre.scene === 'rest') throw new Error(REST);
  return !village() || Boolean(document.querySelector('.loading-svg'));
};
const seen = (el) => Boolean(el && el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden');
const find = (sel, root = document) => [...root.querySelectorAll(sel)].filter(seen);
const middle = (el) => {
  const r = el.getBoundingClientRect();
  return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
};
const notes = []; // what a child would find strange: { turn, text }
let turnNow = 0;
const note = (text) => { notes.push({ turn: turnNow, text }); window.__log(`      note: ${text}`); };

const LOST = 5; // seconds
const EDGE = 0.15; // of the screen: a hero nearer to a border than this stands at the edge
const WAY = 600; // pixels: a touch on the way to a place that is far off the screen looks at this part of the way
const LOST_ROOM = 60; // pixels: a hero at the border, on the way back into the view, is not lost
const finger = (p) => window.__finger(p.x, p.y);
async function tapEl(el, what) {
  if (!seen(el)) return false;
  const p = middle(el);
  if (p.y > window.innerHeight || p.y < 0) {
    note(`${what} is off the screen`);
    el.scrollIntoView({ block: 'center' });
    await sleep(300);
  }
  await finger(middle(el));
  return true;
}

// Go on from the right answer: at the arrow, and the next time with taps on the big number (#208).
let sheets = 0;
async function goOn(modal, arrow) {
  sheets += 1;
  if (sheets % 2) return tapEl(arrow, 'the arrow of the answer');
  for (let n = 0; n < 20; n++) {
    const big = find('.answer-big', modal)[0];
    if (!big) return true;
    await tapEl(big, 'the big answer');
    await sleep(1000);
  }
  note('a tap on the sheet of the answer does not go on');
  return tapEl(arrow, 'the arrow of the answer');
}

// The part of the screen where a finger touches the world.
const canvas = () => document.querySelector('canvas');
function open(p) {
  if (!p || p.x < 8 || p.y < 8 || p.x > window.innerWidth - 8 || p.y > window.innerHeight - 8) return false;
  const el = document.elementFromPoint(p.x, p.y);
  return Boolean(el) && !el.closest('button, .btn, .stick, .minimap, .dialogue-layer, .modal-layer') && (el.tagName === 'CANVAS' || !el.closest('.hud-bar'));
}

// The thing of a raid that a finger takes (the clump of bamboo).
const raidThing = (raid) => (raid ? village().state().entities.find((e) => JSON.stringify(e.raidTap) === JSON.stringify(raid) && !e.hidden)?.id ?? null : null);

function pointOf(target, point) {
  const v = village();
  const id = target.person ?? target.thing ?? target.pet ?? raidThing(target.raid);
  const e = id ? getEntity(v.state(), id) : null;
  if (e?.position && (e.person || e.follow)) return v.pointOf(e.position.x / 2, e.position.z / 2, e.position.y / 2 + 0.8);
  // A place along a stem that lies on the ground (the cut of the woodcutter).
  if (e?.position && target.along !== undefined && point && point.x !== e.position.x / 2) return v.pointOf(point.x, point.y, e.position.y / 2 + 0.3);
  if (e?.position) return v.screenOfThing(id);
  const g = target.ground ?? point;
  return g ? v.pointOf(g.x, g.y) : null;
}
const cellOf = (id) => {
  const p = getEntity(village().state(), id)?.position;
  return p ? { x: p.x / 2, y: p.z / 2 } : null;
};
// Does a finger at p choose this target?
function hits(p, target) {
  const t = village().targetUnder(p.x, p.y);
  if (!t) return false;
  if (t.raid?.what === 'post' && String(target.thing).startsWith('post:')) return true;
  if (target.person || target.thing || target.pet) return [t.person, t.thing, t.pet, t.animal].includes(target.person ?? target.thing ?? target.pet);
  // A stake of a plot of the planter is thin: the finger takes the plot under it (#209).
  const at = target.plotStake ? cellOf(target.plotStake.id) : target.ground;
  return Boolean(t.ground && at) && Math.hypot(t.ground.x - at.x, t.ground.y - at.y) < 1.2;
}
const AROUND = [[0, 0], [0, -8], [8, 0], [-8, 0], [0, 8], [0, -18], [14, -10], [-14, -10], [18, 0], [-18, 0], [0, 16], [0, -28], [0, -40], [24, 12], [-24, 12]];

// The star (or its arrow at the edge) of a goal: the one nearest to its direction.
function starAt(ground, goal = false) {
  const v = village();
  const h = getEntity(v.state(), 'hero').position;
  const from = v.pointOf(h.x / 2, h.z / 2);
  const to = v.pointOf(ground.x, ground.y);
  const list = find('.world-marks .world-star:not([hidden]), .world-marks .edge-arrow:not([hidden])').map((el) => ({ el, p: middle(el) }));
  if (!list.length) return null;
  // The big arrow or star is the way of the story. A small star of a side work beside it is not the goal.
  const big = list.find((q) => q.el.classList.contains('main'));
  if (goal && big) return big.p;
  const angle = (p) => Math.atan2(p.y - from.y, p.x - from.x);
  const turn = (p) => Math.abs(Math.atan2(Math.sin(angle(p) - angle(to)), Math.cos(angle(p) - angle(to))));
  const near = list.filter((q) => Math.hypot(q.p.x - to.x, q.p.y - to.y) < 90);
  return (near.length ? near : list).reduce((a, b) => (turn(b.p) < turn(a.p) ? b : a)).p;
}

async function tapTarget(target, point) {
  if (target.ground?.goal) {
    const star = starAt(target.ground, true);
    if (star) return void await finger(star);
  }
  // A thing on the mat of a work: the finger goes to its middle.
  if (target.work) {
    const spot = village().screenOfWork().find((q) => q.id === target.work);
    return void (spot ? await finger({ x: spot.x, y: spot.y }) : note(`no thing ${target.work} on the mat`));
  }
  let covered = 0;
  for (let k = 0; k < 24; k++) {
    if (loading()) return;
    const p = pointOf(target, point);
    // An animal walks away: the child touches it only while it is on the screen.
    if (String(target.thing).startsWith('life:') && !(p && AROUND.some(([dx, dy]) => open({ x: p.x + dx, y: p.y + dy })))) return;
    if (!p) return void note(`no place on the screen for ${JSON.stringify(target).slice(0, 90)}`);
    const spots = AROUND.map(([dx, dy]) => ({ x: p.x + dx, y: p.y + dy })).filter(open);
    if (spots.length) {
      const good = spots.find((q) => hits(q, target));
      if (!good && (target.person || target.thing)) note(`a finger does not find ${target.person ?? target.thing}: ${JSON.stringify(village().targetUnder(spots[0].x, spots[0].y))?.slice(0, 100)}`);
      return void await finger(good ?? spots[0]);
    }
    // Off the screen: a child taps the star, when it goes there (two times; the hero can stop short). To a side
    // work (tests/side-works.js) the child taps the ground on the way.
    const off = p.x < 0 || p.y < 0 || p.x > window.innerWidth || p.y > window.innerHeight;
    const star = off && k < 6 && !target.ground?.side ? starAt({ x: (point ?? target.ground)?.x ?? 0, y: (point ?? target.ground)?.y ?? 0 }) : null;
    if (k === 0) window.__log(`      off the screen: ${JSON.stringify(target).slice(0, 80)} at ${p.x.toFixed(0)}, ${p.y.toFixed(0)}, star ${Boolean(star)}`);
    if (star) {
      await finger(star);
      await sleep(400);
      for (let i = 0; i < 100 && getEntity(village().state(), 'hero').route; i++) await sleep(200);
      continue;
    }
    // No star, or under a button: a tap on the way to it, inside the play area.
    const h = getEntity(village().state(), 'hero').position;
    const a = village().pointOf(h.x / 2, h.z / 2);
    let t = 1;
    // Only the first part of a long way: with steps of 2 % of 5000 pixels, no step was on the screen, and the child
    // turned the view again and again (#214).
    const near = Math.min(1, WAY / Math.max(1, Math.hypot(p.x - a.x, p.y - a.y)));
    // The next tries go a little to each side: a thing on the way (a basket) can take the finger.
    const side = [0, 60, -60, 110, -110][k % 5];
    const at = (q) => ({ x: a.x + (p.x - a.x) * near * q, y: a.y + (p.y - a.y) * near * q + side });
    while (t > 0.02 && !(open(at(t)) && at(t).y > 170 && at(t).y < window.innerHeight - 190)) t -= 0.02;
    if (t <= 0.04) {
      note(`${target.person ?? target.thing ?? 'the ground'} is under a button`);
      await tapEl(find('.turn-pair > .turn-btn')[0], 'the turn of the view');
      await sleep(900);
      // Four turns of the view, and a button still covers it: the child does another thing.
      covered += 1;
      if (covered > 4) return;
    } else {
      await finger(at(t));
      await sleep(1600);
    }
  }
  note(`the hero did not come to ${JSON.stringify(target).slice(0, 90)}`);
}

// The answer of a question, as a child who knows it, or as a child who makes a mistake (the next number,
// the next choice).
async function answer(right = true) {
  const p = window.tre.activeProblem;
  if (p.kind === 'choice') {
    const list = find('.choice-grid button');
    return tapEl(list[right ? p.answer : (p.answer + 1) % list.length], 'the choice');
  }
  for (const k of String(right ? p.answer : Math.round(Number(p.answer) || 0) + 1)) {
    await tapEl(find('.numpad button').find((b) => (k === '.' ? /^[.,]$/ : new RegExp(`^${k}$`)).test(b.textContent.trim())), `the key ${k}`);
    await sleep(150);
  }
  return tapEl(find('.numpad .btn.ok')[0], 'the check');
}

// Read each box, card, and screen that is open, with taps.
async function read(shot, slips) {
  let asked = null;
  for (let n = 0; n < 200; n++) {
    if (loading()) {
      await sleep(300);
      continue;
    }
    const talk = find('.dialogue-layer')[0];
    const modal = find('.modal-layer').at(-1);
    if (modal && !talk) {
      const exam = modal.querySelector('.quiz.exam');
      if (exam) {
        const next = find('.answer-next', exam)[0];
        if (next) await goOn(modal, next);
        else if (window.tre.activeProblem !== asked) {
          asked = window.tre.activeProblem;
          await shot(`exam-${asked.skill}`);
          const wrong = slips.exam > 0;
          if (wrong) slips.exam -= 1;
          await answer(!wrong);
        }
        await sleep(900);
        continue;
      }
      // After the last wrong answer of a practice: the right answer, and the arrow.
      const on = find('.answer-next', modal)[0];
      if (on) {
        await shot('answer');
        await goOn(modal, on);
        await sleep(900);
        continue;
      }
      // The practice with the teacher: after a wrong answer a hint comes, and the question stays.
      if (modal.querySelector('.quiz') && find('.choice-grid button:not([disabled]), .numpad button:not([disabled])', modal).length) {
        const wrong = slips.practice > 0;
        if (wrong) slips.practice -= 1;
        await shot(`practice-${window.tre.activeProblem.skill}-${wrong ? 'wrong' : 'right'}`);
        await answer(!wrong);
        await sleep(1500);
        await shot('practice-after');
        continue;
      }
      const names = find('.name-choices button', modal);
      await shot(names.length ? 'name-of-the-calf' : modal.querySelector('.chapter-end') ? 'chapter-end' : 'screen');
      if (names.length) await tapEl(names[1], 'a name');
      await sleep(500);
      const ok = find('.btn.big.red', modal).at(-1) ?? find('.btn.red', modal).at(-1) ?? find('button', modal)[0];
      if (!ok) note('a screen with no button');
      else await tapEl(ok, `the button ${ok.textContent.trim()}`);
      await sleep(900);
      continue;
    }
    if (talk) {
      const choices = find('.choices button', talk);
      if (choices.length) {
        // The child who makes mistakes takes the last choice the first time.
        const key = choices.map((b) => b.textContent).join('|');
        const last = (slips.choices && !slips.choices.has(key)) || (choices.length > 2 && slips.stays?.has(key));
        slips.choices?.add(key);
        // A child who chose to stay goes home when the same three choices come again (#226).
        (slips.stays ??= new Set()).add(key);
        await tapEl(last ? choices.at(-1) : choices[0], 'a choice');
      }
      else {
        const box = middle(talk.querySelector('.dialogue') ?? talk);
        const r = (talk.querySelector('.dialogue') ?? talk).getBoundingClientRect();
        await finger({ x: box.x, y: Math.min(r.bottom - 10, window.innerHeight - 6) });
      }
      await sleep(650);
      continue;
    }
    if (!village().session.screen) return;
    await sleep(250);
  }
  note(`a box does not close: ${village()?.session.screen}`);
}

// wrong: how many answers of the first last test are wrong; the practice then has one wrong answer too.
// mistakes: the mistakes of tests/era-slips.js at each work too.
export async function start({ turns = 400, wrong = 0, mistakes = false, stops = [], after = 0, calling = null, sides = [], sidesDone = [] } = {}) {
  const slips = { exam: wrong, practice: wrong ? 1 : 0, choices: mistakes ? new Set() : null };
  const events = [];
  const said = [];
  let bound = null;
  const bind = () => {
    const s = village()?.session;
    if (!s || s === bound) return;
    bound = s;
    const hear = (e) => {
      events.push(e);
      if (e.type === 'open' && e.textKey) said.push(e.textKey);
      if (e.type === 'press' && e.nope) note(`the button shook (${s.action()?.act ?? 'no act'}, ${e.why})`);
    };
    for (const e of s.opening()) hear(e);
    s.listen(hear);
  };
  // The law of the view (#203: at the raid with the traps, the camera went away from the world, and the
  // screen was empty for 20 seconds): while the child plays, the hero is on the screen. A hero who is off
  // the screen for LOST seconds is a problem, and the play fails.
  let lost = 0;
  let edge = 0;
  let edgeTick = 0;
  const watching = setInterval(() => {
    const v = village();
    const s = v?.session;
    const h = s && !s.screen && !s.legend() ? getEntity(v.state(), 'hero')?.position : null;
    const p = h ? v.pointOf(h.x / 2, h.z / 2) : null;
    const off = p && !(p.x > -LOST_ROOM && p.x < window.innerWidth + LOST_ROOM && p.y > -LOST_ROOM && p.y < window.innerHeight + LOST_ROOM);
    lost = off ? lost + 0.5 : 0;
    if (lost === LOST) console.error(`the hero is off the screen at turn ${turnNow}: ${Math.round(p.x)}, ${Math.round(p.y)}`);
    // With no open work and no raid, the hero stands in the middle part of the screen (#214: the frame of a
    // talk stayed, the hero walked at the edge, and the child did not see the way).
    const raid = p ? getEntity(v.state(), 'raid')?.raid : null;
    const free = p && !s.work() && !(raid && !raid.result) && !v.state().entities.some((e) => e.demo);
    const inside = p && p.x > window.innerWidth * EDGE && p.x < window.innerWidth * (1 - EDGE) && p.y > window.innerHeight * EDGE && p.y < window.innerHeight * (1 - EDGE);
    // In the time of the game: on a slow machine 5 seconds of the clock are 2 seconds of the game, and the frame
    // of a talk ends after 2 seconds of the game.
    const tick = v ? v.state().tick : 0;
    const was = edge;
    edge = free && !inside ? edge + Math.max(0, tick - edgeTick) * TICK : 0;
    edgeTick = tick;
    if (was < LOST && edge >= LOST) console.error(`the hero stays at the edge of the screen at turn ${turnNow}: ${Math.round(p.x)}, ${Math.round(p.y)}`);
  }, 500);
  const shot = (name) => window.__shot(turnNow, name);
  const io = {
    session: () => {
      bind();
      return bound;
    },
    data: window.tre.data,
    onStep: () => {},
    read: () => read(shot, slips),
    async advance(seconds, until = null) {
      const t0 = performance.now();
      let ticks = 0;
      let last = village()?.state().tick ?? 0;
      let still = t0;
      const come = () => {
        try {
          return Boolean(until?.());
        } catch {
          return false;
        }
      };
      while (performance.now() - t0 < seconds * 20000 + 30000) {
        await sleep(40);
        if (loading()) {
          still = performance.now();
          continue;
        }
        bind();
        if (come()) return true;
        const k = village().state().tick;
        if (k !== last) still = performance.now();
        ticks += Math.max(0, Math.min(60, k - last));
        last = k;
        if (ticks * STEP >= seconds) return !until;
        // The world stands still while a box is open.
        if (performance.now() - still > 2500) return !until;
      }
      return !until;
    },
    async send(cmd, point = null) {
      if (cmd.type === 'tap') await tapTarget(cmd.target, point);
      else if (cmd.type === 'hands') {
        for (let i = 0; i < 15 && find('.act-btn')[0]?.classList.contains('dim'); i++) await sleep(200);
        await tapEl(find('.act-btn')[0], 'the big button');
      } else if (cmd.type === 'hold') {
        // The child holds the button when it has its picture: it is grey while a person shows the work.
        for (let i = 0; cmd.on && i < 150 && find('.act-btn')[0]?.classList.contains('dim'); i++) await sleep(200);
        const p = middle(find('.act-btn')[0]);
        await window.__touch(cmd.on ? 'touchStart' : 'touchEnd', p.x, p.y);
      } else if (cmd.type === 'next' || cmd.type === 'choose') await read(shot, slips);
      else throw new Error(`the child has no finger for ${cmd.type}`);
      await sleep(30);
    },
  };
  const t0 = performance.now();
  const parts = [];
  const out = await eraChild({
    io, data: window.tre.data, events, said, turns, mistakes, days: after, calling, sides, sidesDone,
    log: (x) => window.__log(`${((performance.now() - t0) / 1000).toFixed(0)} ${x}`),
    onPart: ({ goal, text }) => {
      parts.push({ goal, turn: turnNow });
      return window.__part(goal, text);
    },
    onDay: ({ days }) => {
      window.__log(`#### day ${days.n} after the story: ${days.jobs.join(', ')}`);
      return shot(`after-${days.n}`);
    },
    onTurn: async ({ turn }) => {
      turnNow = turn;
      // A planned stop (#204): the child does nothing.
      if (turn % 10 === 0 && stops.length) {
        const s = stops.shift();
        window.__log(`      stop: ${s} seconds at ${window.tre.diary?.seconds.toFixed(0) ?? '-'} s of the diary`);
        await sleep(s * 1000);
      }
    },
  }).catch((e) => {
    // The rest can come in the middle of a step of a work, and then the message names the work too.
    if (!e.message.endsWith(REST)) throw e;
    // The rest after the end of the story is the end of the day; before it, the child comes back the
    // next day (tools/era/play.mjs).
    // With days to play after the story (after), the child comes back too, until these days are over (#209).
    const { flags, days: played } = window.tre.profile;
    const ok = Boolean(flags['chapter1.end']) && (!after || (played?.n ?? 0) > after);
    note(ok ? 'the story ended, and then the time of today was over' : 'the time of today was over: the story goes on the next day');
    return { ok, rested: !ok, parts, sides: sidesDone };
  });
  clearInterval(watching);
  await shot(out.rested ? 'the-rest' : 'the-end');
  return { ok: out.ok, rested: out.rested ?? false, turns: turnNow, parts: out.parts, notes, slips: out.slips ?? [], sides: out.sides ?? [], errors: window.tre.errors ?? 0, lastError: window.tre.lastError ?? '', spoken: window.__spoken?.length ?? 0 };
}
