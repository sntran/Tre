// The law of the line (#202): a line that names a thing ("Nhìn kìa", "Đây là") says it only while the
// thing is there, on the screen, and not covered: on the phone and on the iPad. The robot child
// (tools/robot/robot.mjs) and the child of the whole era (tests/era-whole.js) check it. Two lists:
// - the names of a line in data/dialogue/*.json and data/trials.json: the things that it points at;
// - THINGS below: the other lines that name a thing, and how to find it in the world.
// tests/named202.test.js keeps the lists whole: a new line with such a word is in one of them, or in NONE.
import { sessionCamera, sessionScreen, viewCamera, LIFT, FRAME_CLOSE } from '../../src/world/hit.js';
import { partsOf, rayMeets } from '../../src/world/body.js';
import { VIEW, SAFE, TALK_SAFE, viewSize, frameWork } from '../../src/world/view.js';
import { pickTopOf, columnTop } from '../../src/world/terrain.js';
import { TURNS, landBefore } from '../../src/world/sight.js';
import { getEntity } from '../../src/core/world/state.js';
import { SCREENS } from './taps.mjs';
import { readFileSync } from 'node:fs';

const vi = JSON.parse(readFileSync(new URL('../../i18n/vi.json', import.meta.url), 'utf8'));

// The words that point at a thing.
export const POINTS_AT = /^(xem|nhìn) |nhìn kìa|xem này|đây là|vẫn ở lại|cá ở lại|bay vào| kìa/i;

const ids = (...list) => () => list;
const like = (re, f = () => true) => (s) => s.state.entities.filter((e) => re.test(e.id) && e.position && !e.hidden && f(e)).map((e) => e.id);
const one = (list) => (s) => { const all = list(s); return all.length ? [all.length > 1 ? all : all[0]] : ['(none)']; };
// A person who shows a work: the child sees the person, and the thing of the show when it is there.
const show = (s, e) => {
  const demo = s.state.entities.filter((x) => x.demo && x.position && !x.hidden).map((x) => x.id);
  return [...(e.id && getEntity(s.state, e.id) ? [e.id] : []), ...(demo.length ? [demo] : [])];
};
const SHOWS = /^(example\.|raid\.demo\.look|loco\.throw\.demo$|loco\.demo$|smith\.quench\.watch$|mentor\.(first|demo|mark)$|mentor\.show\.smith|mentor\.(woodcutter|bridge|scholar|fisher|healer|plant|traps)\.(first|demo))/;
// The other lines that name a thing: the key, and a function (session, event) that gives the ids of the
// things. An id that is a list: one of them is enough.
export const THINGS = {
  'map.ore.found': one(like(/^find:ore/)),
  'map.ore.look': one(like(/^find:ore/)),
  'way.ride.egret': ids('along:egret'),
  'dlg.smith.trial.done.n1': ids('npc:smith'),
  'raid.bamboo.again': one(like(/bamboo/)),
  'raid.tool.water': one((s) => s.state.entities.filter((e) => e.position && !e.hidden && /water|jar/.test(`${e.id} ${e.look}`)).map((e) => e.id)),
  'hamlet.event.kingfisher': ids('hamlet-event:kingfisher'),
  'plant.event.ducks': ids('plant-event:ducks'),
  'plant.event.heron': ids('plant-event:heron'),
  // The child compares the plots: each stake of each plot is on the screen (#209). From far away, the
  // star shows the way to them (farPlot in src/core/session.js).
  'plant.choose.ask': (s) => (s.farPlot() ? [] : s.state.entities.filter((e) => e.plotPart).map((e) => e.id)),
  'plant.divide.ask': (s) => (s.farPlot() ? [] : ['zone:plant-stakes-p0', ...s.state.entities.filter((e) => e.plotPart).map((e) => e.id)]),
  'mentor.nghe.bridge.guess': one(like(/^guess:/)),
  'map.gold': one(like(/^find:gold/)),
  'healer.take.ask': ids('basket:healer'),
  'healer.take.ask.one': ids('basket:healer'),
  'healer.take.out': ids('basket:healer'),
  'healer.take.out.one': ids('basket:healer'),
  'healer.bed.ngai': ids('zone:bed-ngai'),
  'healer.bed.tiato': ids('zone:bed-tiato'),
  'healer.bed.rauma': ids('zone:bed-rauma'),
  'dlg.fisher.practice.end.n1': ids('fish:fisher'),
  'dlg.drummer.set.done.n1': ids('npc:drummer'),
  'ducks.few': one(like(/^hamlet:duck:/)),
  'fisher.boat.empty': one(like(/^stake/)),
  'scholar.mat.full': ids('zone:mat'),
  'scholar.open': ids('zone:mat'),
  // The four works of Tết at the mat (#219 to #223).
  'tet.goi.square.miss': one(like(/^goi-banh:spill$/)),
  'tet.goi.parts.miss': one(like(/^goi-banh:spill$/)),
  'tet.goi.rows.short': ids('goi-banh:cake'),
  'tet.goi.cover.short': ids('goi-banh:cake'),
  'tet.goi.blocks.short': ids('goi-banh:cake'),
  'tet.goi.string.short': ids('goi-banh:cake'),
  'tet.noi.good.water': ids('noi-banh:pot'),
  'tet.noi.small.nghe': one(like(/nghe/)),
  'tet.last.nghe': one(like(/nghe/)),
  'tet.cat.ask.guests': one(like(/./, (e) => Boolean(e.person) && e.id !== 'npc:grandma')),
  'tet.cat.left': one(like(/^cat-banh:piece/)),
  'tet.cat.lay.short': one(like(/^cat-banh:lay/)),
  'tet.day.morning': one(like(/./, (e) => Boolean(e.person) && e.id !== 'npc:grandma')),
  // The story of Lang Liêu (#224, #225).
  'lang.guest.taro': one(like(/^friend:nghe/)),
  'lang.goi.square.miss': one(like(/^goi-banh:spill$/)),
  'lang.noi.small.nghe': one(like(/nghe/)),
  'lang.first.boil': ids('banh-dau:pot'),
  // The story of Mai An Tiêm (#243).
  'mai.sea.flying': one(like(/^mai:fish/)),
  'mai.tube.more': ids('ong-tre:tube'),
  'quest.mai.salt': ids('mai:shell'),
  'mai.field.crab': ids('lam-ruong:crab'),
  'mai.bees.first': one(like(/^dan-ong:flower/)),
  'mai.after.leaf': one(like(/^sang-sau:at/)),
  'mai.sail.yours': ids('buom:big'),
  'mai.sail.ours': ids('buom:big'),
  'mai.trade.price': ids('doi-dua:left0'),
  'mai.trade.price.hen': ids('doi-dua:left0'),
  'mai.king.beard': ids('hai-nguoi-ke:npc:vua-lieu'),
  'dlg.lang.court.lieu': ids('npc:hung-king'),
  'share.start': ids('zone:loot'),
  'share.start.again': ids('zone:loot'),
  'share.mats': ids('mat:share-hero', 'mat:share-nghe', 'mat:share-giong'),
  'steed.smith': ids('steed:giong'),
  'steed.name': one(like(/^(steed|mount):/)),
};
THINGS['raid.tool.water.s1'] = THINGS['raid.tool.water'];
// The lines of a work that name a mat, a sack, a pile, or a heap (#207: "Chiếu này của cháu …", and no mat was
// on the screen): the mats of the share, and the things of the open work.
export const NAMES_PLACE = /chiếu|đống|bao gạo|bao lẻ|bao nào/i;
const mats = one(like(/^mat:share-/));
const workThings = one((s) => s.state.entities.filter((e) => e.item?.task && e.item.task === s.workHere() && e.position && !e.hidden).map((e) => e.id));
const OF_SHARE = /^share\.(choose|each|put|count|more|rest\.rule|mats)(\.|$)/;
const OF_WORK = /^(mentor\.|hands\.)/;
export const thingsOf = (key) => THINGS[key] ?? (SHOWS.test(key) ? show : OF_SHARE.test(key) ? mats : null);
// The other lines of a work need no thing in the law of the word "Đây là", but the things of the work are in view.
export const placeOf = (key) => thingsOf(key) ?? (OF_WORK.test(key) ? workThings : null);
// The lines with such a word that name no thing of the world, and the reason.
export const NONE = {
  'dlg.teacher.practice.n1': '"Ở đây" is the place of the talk',
  'practice.do.math.time.hour': 'a line of the paper: "to read the hour"',
  'exam.do.math.time.hour': 'a line of the paper: "to read the hour"',
  'story.end.bamboo': 'a line of the page of the end: the picture of the bamboo stands beside it',
  'tet.cat.even': 'what the child saw at the mat: the pieces lie in the picture (tests/true231.test.js)',
  'lang.rice.choose.how.many': 'the count of the rows: "ở đây" is the plate with the picture, and the rows lie in it (tests/rows237.test.js)',
  'mai.call': 'a call from the river: the star of the goal shows the way there',
  'mai.way.home': 'the boat is on the map of the voyage (src/stories/mai-an-tiem/data.js)',
  'mai.sea.sun': 'the light of the whole picture',
  'share.mat.hero': 'the name of a mat in another line',
  'share.of.hero': 'the name of a mat in another line',
  'share.mat.nghe': 'the name of a mat in another line',
  'share.of.nghe': 'the name of a mat in another line',
  'share.mat.giong': 'the name of a mat in another line',
  'share.of.giong': 'the name of a mat in another line',
  'share.result': 'the result: the mats are empty again',
  'share.rest.hamlet': 'the sack is in the hands of the hero',
  'share.rest.ask': 'the sack is in the hands of the hero',
  'share.rest': 'the sack is in the hands of the hero',
  'fisher.pile': 'the stake is in the hands of the hero',
  'vanmieu.hello': 'a screen with its own picture',
  'dlg.elder.trials.done.n5': 'a sound: "Nghe kìa!"',
  'lang.carry.2': 'a sound: "Nghe trống kìa!"',
  'lang.way.brother': 'the boat is on the map of the voyage (src/stories/lang-lieu/data.js)',
  'quest.lang.monkeys': 'the goal bar: the child goes to look for the noise',
  'tet.noi.star': 'the stars are the whole sky (tests/look228.test.js)',
  'dlg.smith.forge.iron': 'a scene with its own frame (forgeScene, tests/enough200.test.js)',
};
// The questions and their reasons show their picture on the paper.
export const PAPER = /^(q|why|hint)\./;

// What the screen shows: the frame of the last line with names, as src/ui/village.js does.
export function createEye(session, { found, saw = () => {} }) {
  let talk = null; // the points of the things that the open line names (blocks)
  let glow = []; // the ids that glow, and for how many steps after the end of their work
  let glowFor = 0;
  let line = null; // { key, ids, box (is the talk box open), t, why }
  const half = (p) => ({ x: p.x / 2, y: (p.y ?? 0) / 2, z: p.z / 2 });
  const hero = () => getEntity(session.state, 'hero');
  function camera(size, az) {
    const at = half(hero().position);
    if (!talk || hero().riding || talk.every((p) => Math.hypot(p.x - at.x, p.z - at.z) > 30)) return sessionCamera(session, { az, ...size });
    const nearH = viewSize(size.width, size.height, 0).h;
    const f = frameWork([at, ...talk], { az, ...size, safe: TALK_SAFE, min: nearH * FRAME_CLOSE, max: viewSize(size.width, size.height, VIEW.zooms.length - 1).h, lift: LIFT });
    return viewCamera({ focus: { ...f.focus, y: at.y + LIFT }, az, ...size, scale: f.h / nearH });
  }
  // Why a child cannot see the thing on this screen, or null when the child sees it.
  function hides(id, size, az) {
    const e = getEntity(session.state, id);
    if (!e?.position) return 'is not there';
    if (e.hidden) return 'is hidden';
    const cam = camera(size, az);
    const at = half(e.position);
    const safe = line.box ? TALK_SAFE : SAFE;
    const [top, bottom] = [safe.top * size.height * 0.8, size.height * (1 - safe.bottom * 0.95)];
    const parts = e.look ? partsOf(e.look, session.lookOf(e.look)) : [];
    const high = Math.max(0.3, ...parts.map((b) => b.y1));
    const r = e.zone?.rect;
    const spots = r ? [[r.x0, r.z0], [r.x1, r.z0], [r.x0, r.z1], [r.x1, r.z1], [(r.x0 + r.x1) / 2, (r.z0 + r.z1) / 2]].map(([x, z]) => ({ x: x / 2, y: (e.zone.y ?? e.position.y) / 2, z: z / 2 })) : [0.15, 0.5, 0.85].map((k) => ({ ...at, y: at.y + high * k }));
    const seen = spots.filter((q) => { const p = cam.project(q.x, q.y, q.z); return p.x > 0 && p.x < size.width && p.y > top && p.y < bottom; });
    if (seen.length < Math.ceil(spots.length * 0.6)) return 'is out of the view';
    // A place of the river: its water, not its bed.
    const over = (q) => {
      const [x, z] = [Math.floor(q.x), Math.floor(q.z)];
      const map = session.tileMap;
      return { ...q, y: Math.max(q.y, map.inside(x, z) ? pickTopOf(map.type(x, z), columnTop(map.heightAt(x, z))) : 0) + 0.3 };
    };
    if (seen.every((q) => landBefore(session.tileMap, over(q), az))) return 'is behind the land';
    if (r || !parts.length) return null;
    // Another body in front of all its parts that the screen shows.
    const h = hero();
    const bodies = [...sessionScreen(session, cam).bodies, ...(h.riding ? [] : [{ id: 'hero', key: h.look, look: session.lookOf(h.look), ...half(h.position), facing: h.position.facing }])];
    const front = seen.map((q) => {
      const p = cam.project(q.x, q.y, q.z);
      const ray = cam.ray(p.x, p.y);
      const own = rayMeets(ray, at, e.position.facing ?? 0, parts) ?? Infinity;
      return bodies.find((b) => b.id !== e.id && (rayMeets(ray, b, b.facing ?? 0, partsOf(b.key, b.look)) ?? Infinity) < own)?.id ?? null;
    });
    return front.every(Boolean) ? `is behind ${front[0]}` : null;
  }
  function look() {
    if (!line) return;
    // A line of a talk does not turn the view; at the other lines the view turns, or the child turns it.
    const turns = line.box ? TURNS.slice(0, 1) : TURNS;
    line.why = null;
    for (const size of SCREENS) {
      for (const want of line.ids) {
        const all = Array.isArray(want) ? want : [want];
        const whys = all.map((id) => turns.map((az) => hides(id, size, az)).reduce((a, b) => a && b));
        if (whys.every(Boolean)) line.why = `${line.key}: ${all[0]} ${whys[0]} at ${size.width}`;
      }
    }
    if (line.ids.length && !line.why) {
      saw(line.key);
      line = null;
    }
  }
  function end() {
    look();
    if (line?.why) found(line.why);
    line = null;
  }
  // A thing still glows after its work ended (#203: the red circle around the rods of the teacher).
  const over = (id) => {
    const e = getEntity(session.state, id);
    const task = e?.zone?.task ?? e?.item?.task;
    return Boolean(task && getEntity(session.state, `zone:${task}`)?.zone.done);
  };
  return {
    hear(e) {
      if (e.type === 'cue' || e.type === 'names') {
        glow = e.type === 'cue' ? e.ids : e.things ?? [];
        glowFor = 0;
      }
      if (e.type === 'names') {
        talk = e.points.length ? e.points.map(half) : null;
        const named = e.things ?? [];
        if (line?.box && named.length) line.ids = [...new Set([...line.ids, ...named])];
      } else if (e.type === 'open' && e.textKey) {
        end();
        const ask = NAMES_PLACE.test(vi[e.textKey] ?? '') ? placeOf(e.textKey) : thingsOf(e.textKey);
        line = { key: e.textKey, ids: ask ? ask(session, e) : [], box: e.screen !== 'callout', t: 0, why: null };
      } else if (e.type === 'close') end();
    },
    step() {
      const old = session.screen ? null : glow.find(over);
      glowFor = old ? glowFor + 1 : 0;
      if (glowFor === 30) found(`${old} glows after the work ended`);
      if (!line) return;
      line.t += 1;
      if (line.t % 5 === 0 && line.ids.length) look();
      if (line && line.t > 60) end();
    },
  };
}
