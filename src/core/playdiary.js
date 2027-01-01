// The play diary (#204): what a child does in one play, as lines of plain text, so that a parent and I
// can see where a real child stops. Pure logic: no DOM; the caller gives the clock (seconds from the
// start), and nothing leaves the device from here.
//
// A diary is a text. The first line is "tre-diary 1". Each other line is one event:
//   <seconds> <kind> <field>=<value> <field>=<value> …
// A value is a number, or a name of the code: a key of a text, an act, the id of a person or of a thing
// of the data. FIELDS lists each kind with its fields and their types. A value with another form does not
// go in, so a name, a typed text, or a sentence has no place here. checkDiary reads a diary and tells
// each line that breaks this rule.

export const HEAD = 'tre-diary 1';
export const STOP = 15; // seconds with no touch: a stop
export const DEAD = 3; // so many touches one after the other that change nothing: a run
const SETTLE = 2.5; // seconds: a touch that changed nothing until then changed nothing
const WALK_SETTLE = 12; // seconds: a press that waits for a walk
const FRAMES = 10; // seconds of one line of the frames
export const SLOW = 15; // frames each second: under it, the picture is slow
const STILL = 5; // seconds with no frame: the world is not on the screen
export const MAX_BYTES = 1024 * 1024; // all the diaries of the device
export const MAX_DAYS = 7;
const DAY = 24 * 60 * 60 * 1000;

const NUM = /^-?\d+(\.\d+)?$/;
const ID = /^[A-Za-z][A-Za-z0-9_-]*([.:|/][A-Za-z0-9_-]+)*$/;
const SIZE = /^\d+x\d+$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const VERSION = /^[0-9a-f]{7,40}$|^dev$/;
const PLAN = /^[a-zA-Z]\w*:[\w.+-]+(,[a-zA-Z]\w*:[\w.+-]+)*$/;
const WHERE = /^[\w.-]+:\d+$/;
const one = (...list) => new RegExp(`^(${list.join('|')})$`);
const FLAG = /^[01]$/;
const KEY = 'key'; // a key of the texts of the game (checked against the texts when they are given)

export const FIELDS = {
  start: { grade: NUM, lang: one('vi', 'en'), screen: SIZE, touch: FLAG, version: VERSION, date: DATE },
  press: { act: ID, on: ID, did: ID }, // the big button: its act, its thing, and what happened
  tap: { on: one('person', 'pet', 'thing', 'animal', 'place', 'ground', 'star', 'raid', 'child', 'talk', 'miss'), who: ID, did: ID },
  hold: { act: ID, on: ID, s: NUM, did: ID },
  stick: { way: one('n', 'ne', 'e', 'se', 's', 'sw', 'w', 'nw'), s: NUM, did: ID },
  button: { what: ID, did: ID }, // another button of the screen
  line: { key: KEY, who: ID, cut: one('line', 'touch') },
  goal: { key: KEY, part: FLAG }, // part: the goal of a part of a work, not of a step of the story
  place: { map: ID, x: NUM, y: NUM, near: ID },
  screen: { what: ID }, // the scene or the sheet over the world
  task: { id: ID, plan: PLAN },
  result: { of: ID, task: ID, skill: ID, raid: ID, ok: FLAG, first: FLAG, won: FLAG, off: NUM, hint: NUM, from: NUM, to: NUM },
  stop: { s: NUM, goal: KEY, task: ID, near: ID, said: KEY },
  dead: { n: NUM, what: ID },
  error: { type: ID, at: WHERE },
  fps: { mean: NUM, low: NUM },
  away: {},
  back: { s: NUM },
  full: {}, // the diary has no more room
  end: {},
};
// What a touch did when it changed nothing.
const NOTHING = new Set(['none', 'nope']);
const TOUCHES = new Set(['press', 'tap', 'hold', 'stick', 'button']);
export const isTouch = (r) => TOUCHES.has(r.kind);
export const changedNothing = (r) => isTouch(r) && NOTHING.has(r.did);

const round = (x) => Math.round(x * 10) / 10;
const fits = (type, value) => (type === KEY ? ID : type).test(value);

// The fields of a kind that have a good form; the others stay out.
function clean(kind, fields) {
  const out = {};
  for (const [k, type] of Object.entries(FIELDS[kind])) {
    let v = fields[k];
    if (v === null || v === undefined || v === '') continue;
    if (v === true || v === false) v = v ? 1 : 0;
    if (typeof v === 'number') v = Number.isFinite(v) ? round(v) : null;
    if (v === null) continue;
    v = String(v);
    if (fits(type, v)) out[k] = type === NUM ? Number(v) : v;
  }
  return out;
}
const lineOf = (r) => [round(r.t), r.kind, ...Object.keys(FIELDS[r.kind]).filter((k) => r[k] !== undefined).map((k) => `${k}=${r[k]}`)].join(' ');

// The numbers of a task as one value: "form:share,n:59,k:5" (numbers, short words, and short lists of them).
export function planText(plan) {
  if (!plan || typeof plan !== 'object') return null;
  const word = (v) => (typeof v === 'number' && Number.isFinite(v) ? String(round(v)) : typeof v === 'string' && /^[\w-]{1,20}$/.test(v) ? v : null);
  const parts = [];
  for (const [k, v] of Object.entries(plan)) {
    const s = Array.isArray(v) ? (v.length && v.length <= 12 && v.every((x) => word(x) !== null) ? v.map(word).join('+') : null) : word(v);
    if (s !== null && /^[a-zA-Z]\w*$/.test(k)) parts.push(`${k}:${s}`);
  }
  return parts.slice(0, 16).join(',') || null;
}

// The place of an error in the code ("session.js:120"), never its text: a text can hold anything.
export function errorFields(err) {
  const type = String(err?.name ?? 'Error');
  const at = /([\w.-]+\.m?js)(?:\?[^:)\s]*)?:(\d+)/.exec(String(err?.stack ?? ''));
  return { type: ID.test(type) ? type : 'Error', at: at ? `${at[1]}:${at[2]}` : null };
}

const WAYS = ['e', 'ne', 'n', 'nw', 'w', 'sw', 's', 'se'];
// The way of the stick on the screen (dx to the right, dy down).
export const wayOf = (dx, dy) => WAYS[(Math.round(Math.atan2(-dy, dx) / (Math.PI / 4)) + 8) % 8];

// The diary of one play. meta: the fields of the start. clock: the seconds since the start. isKey: is this
// a key of the texts of the game? (Another word in the place of a key goes in as "text".) most: the bytes
// of one diary.
export function createPlayDiary(meta = {}, { clock = () => 0, isKey = () => true, most = MAX_BYTES } = {}) {
  const records = [];
  let bytes = HEAD.length + 1;
  let full = false;
  let now = 0;
  let quietFrom = 0; // since when the child touched nothing
  let run = []; // the touches one after the other that changed nothing
  let deadRun = null; // the line of this run
  let open = []; // the touches that can still change something: { r, until, id, route (the way of the hero at the touch), said }
  let voice = []; // the lines that the voice says, or that wait for it: { r, until }
  let lastKey = null; // the last line
  let state = {};
  let frames = null; // { from, second, n, list }

  const keyOf = (key) => (key && isKey(key) ? key : 'text');
  const add = (kind, fields = {}, t = now) => {
    if (full) return null;
    const r = { t, kind, ...clean(kind, fields) };
    bytes += lineOf(r).length + 8;
    if (bytes > most) {
      full = true;
      records.push({ t: now, kind: 'full' });
      return null;
    }
    records.push(r);
    return r;
  };
  const endRun = () => {
    run = [];
    deadRun = null;
  };
  // The third touch of a run gives a line, and the next ones raise its number.
  const grow = (r) => {
    run.push(r);
    if (run.length === DEAD) deadRun = add('dead', { n: DEAD, what: whatOf(r) });
    else if (deadRun) Object.assign(deadRun, { n: run.length, what: whatOf(r) });
  };
  // The touches settle in their order: a run is a run of touches as the child made them.
  const settle = (all = false) => {
    while (open.length && (all || open[0].r.did || now >= open[0].until)) {
      const { r, said } = open.shift();
      r.did ??= said ? 'say' : 'none';
      if (NOTHING.has(r.did)) grow(r);
      else endRun();
    }
  };
  const stopped = () => {
    if (now - quietFrom > STOP) add('stop', { s: now - quietFrom, goal: state.goal, task: state.task, near: state.near, said: lastKey });
  };
  // The time of now, before each entry.
  function sync() {
    const t = clock();
    if (Number.isFinite(t)) now = Math.max(now, t);
    settle();
  }
  add('start', meta, 0);

  const diary = {
    get records() { return records; },
    get full() { return full; },
    get seconds() { return now; },
    // The time goes on.
    step: sync,
    // A touch of the child. id: the id of a press, for its answer. route: the way that the hero walks
    // now, for a touch of the world (see walks). Return its record.
    touch(kind, fields = {}, id = null, route = undefined) {
      sync();
      stopped();
      quietFrom = now;
      const r = add(kind, fields);
      if (r && !r.did) open.push({ r, id, until: now + SETTLE, route });
      else if (r) settle();
      return r;
    },
    // The finger is still on the screen (a hold, the stick), or a story shows: this is no stop.
    active() {
      sync();
      quietFrom = now;
    },
    // A touch (the last one when r is not given) changed something: what (an act, "walk", "talk").
    did(what, r = null) {
      const o = r ? open.find((x) => x.r === r) : open.at(-1);
      if (o && !o.r.did) o.r.did = clean('press', { did: what }).did ?? 'yes';
      sync();
    },
    // The way that the hero walks now: a new way is the answer to the last touch of the world. The hero
    // starts one step of the world after the tap (#209).
    walks(route) {
      const o = open.at(-1);
      if (o && !o.r.did && route && o.route !== undefined && o.route !== route) diary.did('walk', o.r);
    },
    // The finger leaves the screen after s seconds (a hold, the stick).
    lasted(r, s) {
      if (r && Number.isFinite(s)) r.s = round(s);
      diary.active();
    },
    // The answer of the game to a press of the big button, or to a tap on a thing that the hands then
    // take or use (the event "press" of the session). It can come some steps after the touch.
    answer({ id = null, act = null, done = false, wait = false, nope = false, arrive = null, again = false } = {}) {
      const o = open.find((x) => x.id !== null && x.id === id && !x.r.did) ?? open.findLast((x) => (x.r.kind === 'press' || x.route !== undefined) && !x.r.did);
      if (!o) return;
      if (done) o.r.did = clean('press', { did: act }).did ?? 'yes';
      else if (nope) o.r.did = 'nope';
      else if (arrive || again) o.r.did = 'wait';
      else if (wait) o.until = now + WALK_SETTLE;
      settle();
    },
    // The voice says a line, or puts it behind the lines that it says now. seconds: how long it takes
    // (a device with no voice sends no end). Return the function for its end.
    say(key, seconds = 3) {
      sync();
      const r = add('line', { key: keyOf(key) });
      if (keyOf(key) !== 'text') lastKey = key;
      voice = voice.filter((v) => v.until > now);
      // A line at once after a tap is an answer to it, when nothing else is.
      const o = open.at(-1);
      if (o?.r.kind === 'tap' && now - o.r.t < 0.5) o.said = true;
      const v = { r, until: Math.max(now, voice.at(-1)?.until ?? 0) + seconds };
      voice.push(v);
      return () => { voice = voice.filter((x) => x !== v); };
    },
    // The voice stops before the end of its lines: another line, or a touch of the child, cut them.
    cut() {
      sync();
      const last = records.findLast(isTouch);
      const by = last && now - last.t < 0.5 ? 'touch' : 'line';
      for (const v of voice) if (v.r && v.until > now) v.r.cut = by;
      voice = [];
    },
    // Where the child is: { goal, part, map, x, y, near, task, plan, screen }. A change is a line.
    state(next) {
      sync();
      const s = { ...state, ...next };
      if (s.goal && s.goal !== state.goal) add('goal', { key: keyOf(s.goal), part: s.part ? 1 : null });
      if ((s.task ?? null) !== (state.task ?? null) && s.task) add('task', { id: s.task, plan: planText(s.plan) });
      if ((s.screen ?? null) !== (state.screen ?? null)) add('screen', { what: s.screen ?? 'world' });
      const p = state.place;
      if (s.map && Number.isFinite(s.x) && (!p || p.map !== s.map || Math.hypot(p.x - s.x, p.y - s.y) > 20 || (s.near && s.near !== p.near))) {
        add('place', { map: s.map, x: Math.round(s.x), y: Math.round(s.y), near: s.near });
        s.place = { map: s.map, x: s.x, y: s.y, near: s.near };
      }
      state = s;
    },
    result(of, fields = {}) {
      sync();
      add('result', { of, ...fields });
    },
    error(err) {
      sync();
      add('error', errorFields(err));
    },
    // One frame of the picture: a line for each ten seconds (the mean, and the lowest second).
    // The pictures of another screen (no frame for STILL seconds) do not count.
    frame() {
      sync();
      if (frames && now - frames.last > STILL) frames = null;
      if (!frames) frames = { from: now, second: now, last: now, n: 0, list: [] };
      frames.last = now;
      frames.n += 1;
      if (now - frames.second < 1) return;
      frames.list.push(frames.n / (now - frames.second));
      Object.assign(frames, { second: now, n: 0 });
      if (now - frames.from < FRAMES) return;
      add('fps', { mean: frames.list.reduce((a, b) => a + b, 0) / frames.list.length, low: Math.min(...frames.list) });
      frames = null;
    },
    away() {
      sync();
      settle(true);
      add('away');
      frames = null;
    },
    back(s) {
      sync();
      add('back', { s });
      quietFrom = now;
      frames = null;
    },
    end() {
      sync();
      settle(true);
      endRun();
      stopped();
      quietFrom = now;
      add('end');
    },
    text: () => `${[HEAD, ...records.map(lineOf)].join('\n')}\n`,
  };
  return diary;
}

// The events of the session that do not show a change to a child.
const QUIET = new Set(['sound', 'hud', 'tapfx', 'goalShow', 'view', 'workView', 'names', 'press', 'pulse', 'starPulse', 'busy', 'halt', 'cue', 'glowSeq', 'glowThings', 'mentor']);
// What a touch changed: the events that the session gave at once for it. r: its record.
export function hearTouch(diary, r, events) {
  const press = events.findLast((e) => e.type === 'press');
  if (press) diary.answer(press);
  if (r.did) return;
  const e = events.find((x) => !QUIET.has(x.type));
  if (e) diary.did(e.type === 'open' ? 'talk' : e.type, r);
}

// A touch as one name: "tap:npc:dog", "press:put", "button:jump".
export const whatOf = (r) => [r.kind, r.who ?? r.act ?? r.what ?? r.on ?? r.way].filter(Boolean).join(':');

// Read a diary. Return its records; a line with a wrong form is { bad: line }.
export function readDiary(text) {
  const [head, ...lines] = String(text).replace(/\r/g, '').split('\n');
  const out = head === HEAD ? [] : [{ bad: head }];
  for (const line of lines) {
    if (!line.trim()) continue;
    const [t, kind, ...pairs] = line.split(' ');
    const types = Object.hasOwn(FIELDS, kind ?? '') ? FIELDS[kind] : null;
    const r = { t: Number(t), kind };
    const good = types && NUM.test(t) && pairs.every((p) => {
      const i = p.indexOf('=');
      const [k, v] = [p.slice(0, i), p.slice(i + 1)];
      if (i < 1 || !Object.hasOwn(types, k) || !fits(types[k], v)) return false;
      r[k] = types[k] === NUM ? Number(v) : v;
      return true;
    });
    out.push(good ? r : { bad: line });
  }
  return out;
}

// What a diary must never hold. texts: the keys of the texts of the game (each key of a line must be one
// of them); names: the names and the typed texts of the child (none of them is a word of the diary).
// Return the problems.
export function checkDiary(text, { texts = null, names = [] } = {}) {
  const problems = [];
  for (const r of readDiary(text)) {
    if (r.bad !== undefined) {
      problems.push(`not a line of a diary: ${r.bad}`);
      continue;
    }
    for (const [k, type] of Object.entries(FIELDS[r.kind])) {
      if (type === KEY && r[k] !== undefined && r[k] !== 'text' && texts && !texts.has(r[k])) problems.push(`not a key of a text: ${r[k]}`);
    }
  }
  const words = ` ${String(text).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ')} `;
  for (const name of names) {
    const n = String(name).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
    if (n && words.includes(` ${n} `)) problems.push(`a name or a typed text: ${name}`);
  }
  return problems;
}

// The page of the parent, from a diary: { ms, date, finished (the keys of the goals that the child
// finished), stops (the three longest: { s, t, goal, task, near, said }), again (what the child touched
// again and again: { what, kind, who, act, n, nothing }), fps ({ mean, low } or null), errors, touches }.
export function sumDiary(text) {
  const list = readDiary(text).filter((r) => r.bad === undefined);
  const start = list.find((r) => r.kind === 'start') ?? {};
  const goals = [...new Set(list.filter((r) => r.kind === 'goal' && !r.part).map((r) => r.key))];
  const awayFor = list.filter((r) => r.kind === 'back').reduce((a, r) => a + (r.s ?? 0), 0);
  const again = new Map();
  let same = [];
  const endSame = () => {
    if (same.length >= DEAD) {
      const r = same[0];
      const what = whatOf(r);
      const a = again.get(what) ?? { what, kind: r.kind, who: r.who ?? null, on: r.on ?? null, act: r.act ?? null, n: 0, nothing: 0 };
      a.n = Math.max(a.n, same.length);
      a.nothing = Math.max(a.nothing, same.filter(changedNothing).length);
      again.set(what, a);
    }
    same = [];
  };
  for (const r of list.filter((x) => isTouch(x) && x.kind !== 'stick')) {
    if (same.length && whatOf(same[0]) !== whatOf(r)) endSame();
    same.push(r);
  }
  endSame();
  const raids = list.filter((r) => r.kind === 'result' && r.raid && r.won === '1').length;
  const fps = list.filter((r) => r.kind === 'fps' && r.mean !== undefined);
  return {
    date: start.date ?? null,
    seconds: Math.max(0, (list.at(-1)?.t ?? 0) - awayFor),
    finished: goals.slice(0, -1).filter((k) => k !== 'quest.free'),
    now: goals.at(-1) ?? null,
    raids,
    stops: list.filter((r) => r.kind === 'stop').sort((a, b) => b.s - a.s).slice(0, 3),
    again: [...again.values()].sort((a, b) => b.nothing - a.nothing || b.n - a.n).slice(0, 3),
    fps: fps.length ? { mean: fps.reduce((a, r) => a + r.mean, 0) / fps.length, low: Math.min(...fps.map((r) => r.low)) } : null,
    errors: list.filter((r) => r.kind === 'error').length,
    touches: list.filter(isTouch).length,
  };
}

// A diary for me, in one look (#242, docs/reference/diary.html): { start, seconds (without the time away), touches, nothing
// (how many of them changed nothing), ended (did the play end by itself?), last (where the child was at the end: { t, goal, task,
// near, map, x, y, said }), ten (the last ten touches), dead (each row of three or more touches that changed nothing, with its
// place), works (each work and raid: { id, t, tries, right, first (right at the first try?) }), stops (each one, the longest
// first), steps (the goals with the seconds of each), errors, slow (the seconds with a slow picture) }.
export function lookDiary(text) {
  const list = readDiary(text).filter((r) => r.bad === undefined);
  const now = { goal: null, task: null, near: null, map: null, x: null, y: null, said: null };
  const works = new Map();
  const steps = [];
  const dead = [];
  const stops = [];
  for (const r of list) {
    if (r.kind === 'goal') {
      now.goal = r.key;
      if (!r.part) steps.push({ key: r.key, t: r.t });
    } else if (r.kind === 'place') Object.assign(now, { map: r.map ?? null, x: r.x ?? null, y: r.y ?? null, near: r.near ?? null });
    else if (r.kind === 'task') now.task = r.id ?? null;
    else if (r.kind === 'line' && r.key !== 'text') now.said = r.key;
    else if (r.kind === 'dead') dead.push({ ...now, t: r.t, n: r.n, what: r.what });
    else if (r.kind === 'stop') stops.push({ ...now, t: r.t, s: r.s });
    else if (r.kind === 'result') {
      const id = r.raid ?? r.task ?? r.of;
      const w = works.get(id) ?? works.set(id, { id, of: r.of, t: r.t, tries: 0, right: 0, first: null }).get(id);
      const ok = (r.won ?? r.ok) === '1';
      // The last line of a raid says only who won; its shots are the tries.
      if (r.of === 'raid') w.won = ok;
      else {
        w.tries += 1;
        w.right += ok ? 1 : 0;
        w.first ??= ok;
      }
    }
  }
  const end = list.at(-1)?.t ?? 0;
  const away = list.filter((r) => r.kind === 'back').reduce((a, r) => a + (r.s ?? 0), 0);
  const touches = list.filter(isTouch);
  return {
    start: list.find((r) => r.kind === 'start') ?? null,
    seconds: Math.max(0, end - away),
    touches: touches.length,
    nothing: touches.filter(changedNothing).length,
    ended: list.at(-1)?.kind === 'end',
    last: { ...now, t: end },
    ten: touches.slice(-10),
    dead,
    works: [...works.values()],
    stops: stops.sort((a, b) => b.s - a.s),
    steps: steps.map((g, i) => ({ ...g, s: (steps[i + 1]?.t ?? end) - g.t })),
    errors: list.filter((r) => r.kind === 'error'),
    slow: list.filter((r) => r.kind === 'fps' && r.mean < SLOW).length * FRAMES,
  };
}

// The diaries that the device keeps: of the last seven days, at most 1 MB, the newest first.
// list: [{ id, at (ms), bytes }]. Return { keep, drop }.
export function keepDiaries(list, nowMs) {
  const keep = [];
  const drop = [];
  let bytes = 0;
  for (const d of [...list].sort((a, b) => b.at - a.at)) {
    bytes += d.bytes ?? 0;
    if (nowMs - d.at > MAX_DAYS * DAY || (bytes > MAX_BYTES && keep.length)) drop.push(d);
    else keep.push(d);
  }
  return { keep, drop };
}
