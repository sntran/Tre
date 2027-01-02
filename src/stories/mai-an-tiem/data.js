// The story of Mai An Tiêm (issues 243 to 249; docs/MAIANTIEM.md): the people, where they stand, the steps, and the talks.
// The texts are in i18n/. No DOM.
import { tetKey } from '../../world/tetthings.js';
import { ISLAND, BOAT_AT, SHORE, HOME, FIRE, SHELL_AT, GARDEN_AT, GOT, GOT_AT, SHIPS, NEIGHBOURS, SEED_BED, TET_AT } from './places.js';
import { BA_BED, bedLook } from './home.js';
import { SURFACE } from './sea.js';

// The tube of bamboo does not come for the players before the last issue of this story is done (#249). Until then only a scene
// of tests/stories/ sets the first flag.
export const OPEN = false;
export const WAIT_DAYS = 2; // days of the village after the end of the second story
export const TUBE_HOURS = Object.freeze([6, 11]); // the hours in which the fisher finds the tube

const line = (speaker, textKey, more = {}) => ({ speaker, textKey, ...more });
const talk = (id, ...lines) => ({ id, mark: 'legend', start: 'n1', nodes: Object.fromEntries(lines.map((l, i) => [`n${i + 1}`, { ...l, ...(i + 1 < lines.length && !l.choices ? { next: `n${i + 2}` } : {}) }])) });
const act = (name, ...more) => [...more, { open: 'mai', act: name }];
const go = (to) => [{ textKey: `dlg.mai.boat.${to}`, icon: 'boat', effects: [{ open: 'mai', act: 'boat', to }] }];
const later = (key = 'dlg.mai.later') => ({ textKey: key, icon: 'back' });

export const PEOPLE = Object.freeze({
  fisher: { talk: [{ when: { flags: ['mai.call'], notFlags: ['mai.tube'] }, dialogue: 'fisher.mai' }] },
  // The boatman takes the child there and back, each time.
  boatman: { when: { flags: ['mai.tube'] }, talk: [{ when: { flags: ['mai.tube'], notFlags: ['mai.way'] }, dialogue: 'boatman.mai' }, { when: { flags: ['mai.way'], notFlags: ['mai.back'] }, dialogue: 'boatman.mai.again' }, { when: { flags: ['mai.back'] }, dialogue: 'boatman.both' }] },
  grandma: { talk: [{ when: { flags: ['mai.back'], notFlags: ['mai.end'] }, dialogue: 'grandma.mai.seeds' }, { when: { flags: ['mai.grown'], notFlags: ['mai.ripe'] }, dialogue: 'grandma.mai.ripe' }] },
  'boatman-mai': { greet: 'none', voice: 'elderMan', nameKey: 'npc.boatman-mai.name', when: { flags: ['mai.way'] }, talk: [{ dialogue: 'boatman.mai.home' }] },
  'an-tiem': { greet: 'none', voice: 'man', nameKey: 'npc.an-tiem.name', when: { flags: ['mai.way'] }, talk: [{ when: { notFlags: ['mai.meal'] }, dialogue: 'tiem.meet' }, { when: { flags: ['mai.dawn'], notFlags: ['mai.seeds'] }, dialogue: 'tiem.seeds' }, { when: { flags: ['mai.seeds'], notFlags: ['mai.field'] }, dialogue: 'tiem.field' }, { when: { flags: ['mai.field'], notFlags: ['mai.vine'] }, dialogue: 'tiem.vine' }, { when: { flags: ['mai.bees'], notFlags: ['mai.knock'] }, dialogue: 'tiem.knock' }, { when: { flags: ['mai.knock'], notFlags: ['mai.sign'] }, dialogue: 'tiem.sign' }, { when: { flags: ['mai.sign'], notFlags: ['mai.storm'] }, dialogue: 'tiem.storm' }, { dialogue: 'tiem.day' }] },
  'mai-co': { greet: 'none', voice: 'woman', nameKey: 'npc.mai-co.name', when: { flags: ['mai.way'] }, talk: [{ when: { notFlags: ['mai.meal'] }, dialogue: 'tiem.meet' }, { when: { notFlags: ['mai.rice'] }, dialogue: 'co.rice' }, { when: { flags: ['mai.king'], notFlags: ['mai.gift'] }, dialogue: 'co.gift' }, { dialogue: 'co.day' }] },
  'chu-lai': { greet: 'none', voice: 'man', nameKey: 'npc.chu-lai.name', when: { flags: ['mai.sail'] }, talk: [{ when: { notFlags: ['mai.ship2'] }, dialogue: 'lai.trade1' }, { when: { flags: ['mai.ship2'], notFlags: ['mai.ship3'] }, dialogue: 'lai.trade2' }, { when: { flags: ['mai.ship3'], notFlags: ['mai.trade'] }, dialogue: 'lai.trade3' }, { dialogue: 'lai.day' }] },
  'ong-lai': { greet: 'none', voice: 'elderMan', nameKey: 'npc.ong-lai.name', when: { flags: ['mai.sail'] }, talk: [{ dialogue: 'ong-lai.day' }] },
  so: { greet: 'none', voice: 'boy', nameKey: 'npc.so.name', when: { flags: ['mai.way'] }, talk: [{ when: { notFlags: ['mai.meal'] }, dialogue: 'tiem.meet' }, { when: { flags: ['mai.rice'], notFlags: ['mai.shell'] }, dialogue: 'so.shell' }, { when: { flags: ['mai.shell'], notFlags: ['mai.stream'] }, dialogue: 'so.stream' }, { when: { flags: ['mai.stream'], notFlags: ['mai.salt'] }, dialogue: 'so.salt' }, { when: { flags: ['mai.night'], notFlags: ['mai.birds'] }, dialogue: 'so.birds' }, { when: { flags: ['mai.vine'], notFlags: ['mai.bees'] }, dialogue: 'so.bees' }, { when: { flags: ['mai.storm'], notFlags: ['mai.morning'] }, dialogue: 'so.morning' }, { when: { flags: ['mai.morning'], notFlags: ['mai.sail'] }, dialogue: 'so.sail' }, { when: { flags: ['mai.trade'], notFlags: ['mai.king'] }, dialogue: 'so.king' }, { dialogue: 'so.day' }] },
});

export const PLACES = Object.freeze([
  ...Object.entries(HOME).map(([id, [x, y]]) => ({ map: ISLAND, id, x, y, face: Math.PI / 4 })),
  { map: ISLAND, id: 'boatman-mai', x: SHORE[0] + 1.5, y: SHORE[1] + 1.5, face: -Math.PI * 0.75 },
]);

// The things of the story on the land: as in src/stories/lang-lieu/data.js. high: the height in half blocks (on the sea).
export const FIRE_ID = 'mai:fire';
export const SHELL_ID = 'mai:shell';
export const FIELD_ID = 'mai:field';
export const THINGS = Object.freeze([
  { map: ISLAND, id: 'mai:boat', look: 'ferry', x: BOAT_AT[0], y: BOAT_AT[1], facing: -Math.PI / 4, high: SURFACE, when: { flags: ['mai.sea'] } },
  { map: ISLAND, id: FIRE_ID, look: tetKey('bep-cat', 0), x: FIRE.at[0], y: FIRE.at[1], facing: 0, when: { flags: ['mai.way'] } },
  { map: ISLAND, id: SHELL_ID, look: tetKey('vo-lon', 2), x: SHELL_AT.at[0] - 0.2, y: SHELL_AT.at[1] - 0.2, facing: 0, when: { flags: ['mai.shell'], notFlags: ['mai.night'] } },
  // The small plants of the test wait here for the field.
  ...[-1.8, 1.8].map((d, i) => ({ map: ISLAND, id: `mai:bed${i}`, look: tetKey('luong-mam'), x: GARDEN_AT.at[0] + d, y: GARDEN_AT.at[1] - d, facing: 0, when: { flags: ['mai.seeds'], notFlags: ['mai.field'] } })),
  // The boats that come, one more after each trade, and what the family got: it stays.
  ...SHIPS.map(([x, y], i) => ({ map: ISLAND, id: `mai:ship${i}`, look: tetKey('thuyen', 1), x, y, facing: [1, 0.3, 0.7][i], high: SURFACE, when: { flags: [['mai.sail', 'mai.ship2', 'mai.ship3'][i]] } })),
  ...[['nha', 'nha-san'], ['noi', 'noi-dat'], ['vai', 'day-phoi'], ['thuyen', 'thuyen-so']].map(([got, look]) => ({ map: ISLAND, id: `mai:got-${got}`, look: tetKey(look), x: GOT_AT[got][0], y: GOT_AT[got][1], facing: Math.PI / 4, when: { flags: [GOT(got)] } })),
  { map: ISLAND, id: 'mai:got-ruong', look: tetKey('ruong-dua', 4), x: GOT_AT.ruong[0], y: GOT_AT.ruong[1], facing: 0, when: { flags: [GOT('ruong')] } },
  ...[['chicken', 0, 0], ['chicken-brown', 1.4, 0.6], ['chicken', 0.4, 1.6]].map(([look, x, y], i) => ({ map: ISLAND, id: `mai:got-ga${i}`, look, x: GOT_AT.ga[0] + x, y: GOT_AT.ga[1] + y, facing: i * 2, when: { flags: [GOT('ga')] } })),
  // People come to live beside them, and the seeds grow at the house of bà.
  ...NEIGHBOURS.map(([x, y], i) => ({ map: ISLAND, id: `mai:near${i}`, look: tetKey('nha-san'), x, y, facing: Math.PI / 4, when: { flags: ['mai.king'] } })),
  { map: SEED_BED.frame, id: BA_BED, look: bedLook(0, 0), x: SEED_BED.at[0], y: SEED_BED.at[1], facing: Math.PI / 4, when: { flags: ['mai.end'] } },
  { map: SEED_BED.frame, id: 'mai:tet', look: tetKey('dua-tet'), x: TET_AT[0], y: TET_AT[1], facing: Math.PI / 4, tet: true, when: { flags: ['mai.end'] } },
  { map: ISLAND, id: FIELD_ID, look: tetKey('ruong-dua', 1), x: GARDEN_AT.at[0], y: GARDEN_AT.at[1], facing: 0, when: { flags: ['mai.field'] } },
]);

export const QUESTS = Object.freeze([
  { id: 'mai-tube', titleKey: 'quest.mai.title', when: { flags: ['mai.call'], away: false }, steps: [{ id: 'tube', goalKey: 'quest.mai.tube', done: { flags: ['mai.tube'] }, target: 'fisher', wait: 'mai.wait.tube' }] },
  { id: 'mai-boat', titleKey: 'quest.mai.title', beside: true, when: { flags: ['mai.tube'], notFlags: ['mai.back'], away: false }, steps: [{ id: 'boat', goalKey: 'quest.mai.boat', done: { flags: ['mai.back'] }, target: 'boatman', wait: 'mai.wait.boat' }] },
  { id: 'mai-island', titleKey: 'quest.mai.title', when: { flags: ['mai.way'], away: ISLAND }, steps: [
    { id: 'sea', goalKey: 'quest.mai.sea', done: { flags: ['mai.sea'] }, target: 'an-tiem' },
    { id: 'meal', goalKey: 'quest.mai.meal', done: { flags: ['mai.meal'] }, target: 'an-tiem' },
    { id: 'rice', goalKey: 'quest.mai.rice', done: { flags: ['mai.rice'] }, target: 'mai-co' },
    { id: 'shell', goalKey: 'quest.mai.shell', done: { flags: ['mai.shell'] }, target: 'so' },
    { id: 'stream', goalKey: 'quest.mai.stream', done: { flags: ['mai.stream'] }, target: 'so' },
    { id: 'salt', goalKey: 'quest.mai.salt', done: { flags: ['mai.salt'] }, target: 'so' },
    { id: 'birds', goalKey: 'quest.mai.birds', done: { flags: ['mai.birds'] }, target: 'so' },
    { id: 'seeds', goalKey: 'quest.mai.seeds', done: { flags: ['mai.seeds'] }, target: 'an-tiem' },
    { id: 'field', goalKey: 'quest.mai.field', done: { flags: ['mai.field'] }, target: 'an-tiem' },
    { id: 'vine', goalKey: 'quest.mai.vine', done: { flags: ['mai.vine'] }, target: 'an-tiem' },
    { id: 'bees', goalKey: 'quest.mai.bees', done: { flags: ['mai.bees'] }, target: 'so' },
    { id: 'knock', goalKey: 'quest.mai.knock', done: { flags: ['mai.knock'] }, target: 'an-tiem' },
    { id: 'sign', goalKey: 'quest.mai.sign', done: { flags: ['mai.sign'] }, target: 'an-tiem' },
    { id: 'storm', goalKey: 'quest.mai.storm', done: { flags: ['mai.storm'] }, target: 'an-tiem' },
    { id: 'morning', goalKey: 'quest.mai.morning', done: { flags: ['mai.morning'] }, target: 'so' },
    { id: 'sail', goalKey: 'quest.mai.sail', done: { flags: ['mai.sail'] }, target: 'so' },
    { id: 'trade1', goalKey: 'quest.mai.trade', done: { flags: ['mai.ship2'] }, target: 'chu-lai' },
    { id: 'trade2', goalKey: 'quest.mai.trade2', done: { flags: ['mai.ship3'] }, target: 'chu-lai' },
    { id: 'trade3', goalKey: 'quest.mai.trade3', done: { flags: ['mai.trade'] }, target: 'chu-lai' },
    { id: 'king', goalKey: 'quest.mai.king', done: { flags: ['mai.king'] }, target: 'so' },
    { id: 'gift', goalKey: 'quest.mai.gift', done: { flags: ['mai.gift'] }, target: 'mai-co' },
    { id: 'home', goalKey: 'quest.mai.home', done: { flags: ['mai.back'] }, target: 'boatman-mai' },
  ] },
  { id: 'mai-seeds', titleKey: 'quest.mai.title', when: { flags: ['mai.back'], away: false }, steps: [{ id: 'sow', goalKey: 'quest.mai.sow', done: { flags: ['mai.end'] }, target: 'grandma', wait: 'mai.wait.sow' }] },
]);

export const DIALOGUES = Object.freeze([
  talk('fisher.mai', line('fisher', 'dlg.mai.fisher', { mood: 'surprised', effects: act('tube') })),
  talk('boatman.mai', line('boatman', 'dlg.mai.boatman.n1'), line('boatman', 'dlg.mai.boatman.n2', { choices: [...go('there'), later()] })),
  talk('boatman.mai.again', line('boatman', 'dlg.mai.boatman.again', { choices: [...go('there'), later()] })),
  talk('boatman.mai.home', line('boatman-mai', 'dlg.mai.boatman.home', { choices: [later('dlg.mai.stay'), ...go('home')] })),
  talk('tiem.meet', line('so', 'dlg.mai.meet.n1', { mood: 'surprised' }), line('an-tiem', 'dlg.mai.meet.n2', { mood: 'happy', effects: act('meal') })),
  talk('tiem.day', line('an-tiem', 'dlg.mai.day.tiem', { mood: 'happy' })),
  talk('co.rice', line('mai-co', 'dlg.mai.rice', { effects: act('rice') })),
  talk('so.shell', line('so', 'dlg.mai.shell', { effects: act('shell') })),
  talk('so.stream', line('so', 'dlg.mai.stream', { mood: 'happy', effects: act('stream') })),
  talk('so.salt', line('so', 'dlg.mai.salt', { mood: 'surprised', effects: act('salt') })),
  talk('so.birds', line('so', 'dlg.mai.birds', { mood: 'surprised', effects: act('birds') })),
  talk('tiem.seeds', line('an-tiem', 'dlg.mai.seeds', { mood: 'happy', effects: act('seeds') })),
  talk('tiem.field', line('an-tiem', 'dlg.mai.field', { mood: 'happy', effects: act('field') })),
  talk('tiem.vine', line('an-tiem', 'dlg.mai.vine', { mood: 'happy', effects: act('vine') })),
  talk('so.bees', line('so', 'dlg.mai.bees', { mood: 'surprised', effects: act('bees') })),
  talk('tiem.knock', line('an-tiem', 'dlg.mai.knock', { mood: 'happy', effects: act('knock') })),
  talk('tiem.sign', line('an-tiem', 'dlg.mai.sign', { mood: 'happy', effects: act('sign') })),
  talk('tiem.storm', line('an-tiem', 'dlg.mai.storm', { effects: act('storm') })),
  talk('so.morning', line('so', 'dlg.mai.morning', { mood: 'sad', effects: act('morning') })),
  talk('so.sail', line('so', 'dlg.mai.sail', { mood: 'surprised', effects: act('sail') })),
  ...[1, 2, 3].map((i) => talk(`lai.trade${i}`, line('chu-lai', `dlg.mai.trade${i}`, { mood: 'happy', effects: act(`trade${i}`) }))),
  talk('so.king', line('so', 'dlg.mai.king', { mood: 'surprised', effects: act('king') })),
  talk('co.gift', line('mai-co', 'dlg.mai.gift.n1', { mood: 'happy' }), line('mai-co', 'dlg.mai.gift.n2', { mood: 'happy', effects: [{ set: 'mai.gift' }] })),
  talk('grandma.mai.seeds', line('grandma', 'dlg.mai.home.n1', { mood: 'happy' }), line('grandma', 'dlg.mai.home.n2', { mood: 'happy', effects: act('sow') })),
  talk('grandma.mai.ripe', line('grandma', 'dlg.mai.ripe.n1', { mood: 'happy' }), line('grandma', 'dlg.mai.ripe.n2', { mood: 'happy', effects: [{ set: 'mai.ripe' }] })),
  talk('boatman.both', line('boatman', 'dlg.mai.boatman.both', { choices: [{ textKey: 'dlg.mai.boat.island', icon: 'boat', effects: go('there')[0].effects }, { textKey: 'dlg.mai.boat.lieu', icon: 'boat', effects: [{ open: 'story', act: 'boat', to: 'van-lang' }] }, later()] })),
  talk('lai.day', line('chu-lai', 'dlg.mai.day.lai', { mood: 'happy' })),
  talk('ong-lai.day', line('ong-lai', 'dlg.mai.day.ong-lai', { mood: 'happy' })),
  talk('co.day', line('mai-co', 'dlg.mai.day.co', { mood: 'happy' })),
  talk('so.day', line('so', 'dlg.mai.day.so', { mood: 'happy' })),
]);

// The way of the boat (src/ui/voyage.js). The first one stops at the mouth of the river, and the child steers over the sea.
export const WAY = Object.freeze({
  first: { from: 'phu-dong', to: ISLAND, mouth: true, events: [{ at: 0.05, key: 'mai.way.start', who: 'boatman' }, { at: 0.5, key: 'mai.way.river', who: 'boatman' }, { at: 0.92, key: 'mai.way.mouth', who: 'boatman' }] },
  again: { from: 'phu-dong', to: ISLAND, events: [{ at: 0.3, key: 'mai.way.again', who: 'boatman' }] },
  home: { from: ISLAND, to: 'phu-dong', events: [{ at: 0.3, key: 'mai.way.home', who: 'boatman' }] },
});
export const LANDING = Object.freeze({ there: [ISLAND, ...SHORE], home: ['phu-dong', 73, 65] });
