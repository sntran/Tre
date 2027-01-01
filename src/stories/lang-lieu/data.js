// The story of Lang Liêu (#224, #225; docs/BANHCHUNG.md, "Part 2"): the people, where they stand, the steps, and the
// talks. The texts are in i18n/. No DOM.
import { FEAST_PLACES, DISHES, BESIDE, yardAt } from './host.js';
import { PLANT, BED } from './seed.js';

export const LAND = 'van-lang'; // the region of the story (data/world/regions.json)
export const WAIT_DAYS = 3; // the drum comes in the morning of this plan of the days (src/core/daywork.js)
export const GONE_DAYS = 2; // real days: for a child who comes back after so many, it comes at once (#236)

const line = (speaker, textKey, more = {}) => ({ speaker, textKey, ...more });
const talk = (id, ...lines) => ({ id, mark: 'legend', start: 'n1', nodes: Object.fromEntries(lines.map((l, i) => [`n${i + 1}`, { ...l, ...(i + 1 < lines.length && !l.choices ? { next: `n${i + 2}` } : {}) }])) });
const boat = (to) => [{ open: 'story', act: 'boat', to }];
const act = (name, ...more) => [...more, { open: 'story', act: name }];
// A person of the feast: there from the morning of the offering to the end of the story.
const FEAST = { flags: ['lang.carry'], notFlags: ['lang.end'] };
const guestOf = (voice, dialogue, nameKey = 'npc.court.name', when = FEAST) => ({ greet: 'none', voice, nameKey, when, talk: [{ dialogue }] });

export const PEOPLE = Object.freeze({
  // The messenger of the king comes back with the word of the king.
  messenger: { when: { flags: ['lang.drum'], notFlags: ['lang.way'], away: false }, talk: [{ when: { flags: ['lang.king'] }, dialogue: 'messenger.lang.again' }, { when: { flags: ['lang.drum'] }, dialogue: 'messenger.lang' }] },
  // The prince: at the boat in the morning, and at his house in his own land.
  'lang-lieu': {
    greet: 'none', voice: 'man', nameKey: 'npc.lang-lieu.name', when: { flags: ['lang.way'], notFlags: ['lang.carry'] },
    talk: [['lang.house', 'house'], ['lang.rice', 'rice'], ['lang.dream', 'night'], ['lang.first', 'first'], ['lang.wrap', 'wrap'], ['lang.pot', 'pot'], ['lang.round', 'pound'], ['lang.monkeys', 'monkeys'], ['lang.slept', 'sleep'], ['lang.carry', 'go']]
      .map(([flag, id]) => ({ when: { notFlags: [flag] }, dialogue: `lieu.${id}` })),
  },
  // At the hall of the king.
  'lang-lieu-hill': {
    greet: 'none', voice: 'man', nameKey: 'npc.lang-lieu.name', when: { flags: ['lang.hill'] },
    talk: [{ when: { notFlags: ['lang.choice'] }, dialogue: 'lieu.offer' }, { when: { notFlags: ['lang.back'] }, dialogue: 'lieu.home' }, { dialogue: 'lieu.after' }],
  },
  'hung-king': { greet: 'none', voice: 'elderMan', nameKey: 'npc.hung-king.name', when: { flags: ['lang.carry'] }, talk: [{ when: { flags: ['lang.hill'], notFlags: ['lang.choice'] }, dialogue: 'king.come' }, { when: { flags: ['lang.choice'] }, dialogue: 'king.after' }, { dialogue: 'king.wait' }] },
  'brother-sea': guestOf('man', 'court.brother-sea', 'npc.brother-sea.name'),
  'brother-hill': guestOf('man', 'court.brother-hill', 'npc.brother-hill.name'),
  'brother-east': guestOf('man', 'court.brother-east', 'npc.brother-east.name'),
  'court-lady': guestOf('woman', 'court.people.0'),
  'court-old': guestOf('elderMan', 'court.people.1'),
  'court-man': guestOf('man', 'court.people.2'),
  'court-girl': guestOf('girl', 'court.people.3'),
  'court-boy': guestOf('boy', 'court.kid'),
  'lang-lieu-boat': { greet: 'none', voice: 'man', nameKey: 'npc.lang-lieu.name', when: { flags: ['lang.guest'], notFlags: ['lang.way'] }, talk: [{ dialogue: 'lieu.boat' }] },
  // The boatman takes the child there and back, each time.
  boatman: { greet: 'none', voice: 'elderMan', nameKey: 'npc.boatman.name', when: { flags: ['lang.guest'] }, talk: [{ when: { notFlags: ['lang.way'] }, dialogue: 'boatman.wait' }, { dialogue: 'boatman.there' }] },
  'boatman-lieu': { greet: 'none', voice: 'elderMan', nameKey: 'npc.boatman.name', when: { flags: ['lang.way'] }, talk: [{ dialogue: 'boatman.home' }] },
  // Bà gets the seed rice, and the evening of Tết with her is the end of the story.
  grandma: { talk: [
    { when: { flags: ['lang.back'], notFlags: ['lang.given'] }, dialogue: 'grandma.lang.back' },
    { when: { flags: ['lang.given'], notFlags: ['lang.seed'] }, dialogue: 'grandma.lang.sow' },
    { when: { flags: ['lang.short'], notFlags: ['lang.end'] }, dialogue: 'grandma.lang.short' },
    { when: { flags: ['lang.night'], notFlags: ['lang.end'] }, dialogue: 'grandma.lang.morning' },
    { when: { flags: ['lang.eve'], notFlags: ['lang.end'] }, dialogue: 'grandma.lang.night' },
    { when: { flags: ['lang.seed'], notFlags: ['lang.end'] }, dialogue: 'grandma.lang.tet' },
  ] },
  // The guard at the gate of the king.
  'king-guard': { greet: 'none', voice: 'man', nameKey: 'npc.king-guard.name', talk: [{ when: { flags: ['lang.carry'], notFlags: ['lang.choice'] }, dialogue: 'guard.go' }, { dialogue: 'guard.wait' }] },
});
const FEAST_AT = Object.freeze({ 'lang-lieu-hill': BESIDE.host, ...FEAST_PLACES });
// Where they stand: cells of the frame of a place.
export const PLACES = Object.freeze([
  // The boat to the land of the story has a landing of its own (#233): it stood in the fence of the fisherman before.
  { map: 'phu-dong', id: 'lang-lieu-boat', x: 70.6, y: 65 }, { map: 'phu-dong', id: 'boatman', x: 75.6, y: 64.8 },
  { map: 'du-lau', id: 'lang-lieu', x: 14.5, y: 23.5 }, { map: 'du-lau', id: 'boatman-lieu', x: 37.4, y: 44.6 },
  { map: 'nghia-linh', id: 'king-guard', x: 24.5, y: 37 },
  ...Object.entries(FEAST_AT).map(([id, at]) => ({ map: 'nghia-linh', id, ...yardAt(...at), face: Math.PI / 4 })),
]);

// The things of the story on the land: { map, id, look, x, y, up (half blocks over the ground), facing, when }. The boat lies
// on the water where the people of the boat stand, and the dishes of the brothers stand before them.
const FLOAT = 1.2; // half blocks over the bed of the river, as each ferry
export const TRAY = 'lang:tray';
export const THINGS = Object.freeze([
  { map: 'phu-dong', id: 'lang:boat', look: 'ferry', x: 74, y: 67.4, facing: Math.PI / 2, up: FLOAT, when: { flags: ['lang.guest'] } },
  { map: 'phu-dong', id: 'lang:bench', look: 'bamboo-bench', x: 73.4, y: 63.8, facing: 0, when: { flags: ['lang.guest'] } },
  { map: 'du-lau', id: 'lang:boat', look: 'ferry', x: 28.6, y: 47.4, facing: Math.PI / 2, up: FLOAT },
  ...DISHES.map(([u, v, dish], i) => ({ map: 'nghia-linh', id: `lang:dish${i}`, look: `tet:tiec:${dish}`, ...yardAt(u, v), facing: Math.PI / 4, solid: 2.2, when: FEAST })),
  ...[-7.4, 7.4].map((u, i) => ({ map: 'nghia-linh', id: `lang:flag${i}`, look: 'tet:co-hoi', ...yardAt(u, -19.5), facing: Math.PI / 4, when: FEAST })),
  { map: 'nghia-linh', id: 'lang:drum', look: 'tet:trong-dong', ...yardAt(0, -20), facing: Math.PI / 4, when: FEAST },
  // What the two carried up the hill (#237: "Where are OUR cakes?"): the pole with its basket, and the small tray for the king.
  { map: 'nghia-linh', id: 'lang:load', look: 'tet:don', ...yardAt(...BESIDE.pole), facing: Math.PI / 4, up: BESIDE.up, when: { flags: ['lang.hill'], notFlags: ['lang.choice'] } },
  { map: 'nghia-linh', id: TRAY, look: 'tet:mam:0', ...yardAt(...BESIDE.tray), facing: Math.PI / 4, when: { flags: ['lang.hill'], notFlags: ['lang.choice'] } },
  // The bed of the seed rice, until the child cuts it (src/stories/lang-lieu/seed.js).
  { map: BED.frame, id: PLANT, look: 'tet:luong', x: BED.at[0], y: BED.at[1], facing: 0, up: 0.02, when: { flags: ['lang.back'], notFlags: ['lang.cut'] } },
]);

export const QUESTS = Object.freeze([
  // wait: the line of bà in the morning of a day when this step waits (#233): she names it, and nobody else.
  { id: 'lang-call', titleKey: 'quest.lang.title', when: { flags: ['lang.drum'], away: false }, steps: [{ id: 'king', goalKey: 'quest.lang.king', done: { flags: ['lang.king'] }, target: 'messenger', wait: 'lang.wait.king' }] },
  { id: 'lang-boat', titleKey: 'quest.lang.title', beside: true, when: { flags: ['lang.guest'], away: false }, steps: [{ id: 'boat', goalKey: 'quest.lang.boat', done: { flags: ['lang.way'] }, target: 'lang-lieu-boat', wait: 'lang.wait.boat' }] },
  // A child who went home in the middle finds the boat again.
  { id: 'lang-again', titleKey: 'quest.lang.title', beside: true, when: { flags: ['lang.way'], notFlags: ['lang.back'], away: false }, steps: [{ id: 'again', goalKey: 'quest.lang.boat', done: { flags: ['lang.back'] }, target: 'boatman', wait: 'lang.wait.boat' }] },
  { id: 'lang-rice', titleKey: 'quest.lang.title', when: { flags: ['lang.way'], away: LAND }, steps: [
    { id: 'house', goalKey: 'quest.lang.house', done: { flags: ['lang.house'] }, target: 'lang-lieu' },
    { id: 'rice', goalKey: 'quest.lang.rice', done: { flags: ['lang.rice'] }, target: 'lang-lieu' },
    // A save from before the second night had a bed (#237) goes on without it.
    ...[['night', 'dream'], ['first', 'first'], ['wrap', 'wrap'], ['pot', 'pot'], ['pound', 'round'], ['monkeys', 'monkeys'], ['sleep', 'slept', 'carry'], ['go', 'carry']]
      .map(([id, flag, later]) => ({ id, goalKey: `quest.lang.${id === 'sleep' ? 'night' : id}`, done: later ? { any: [{ flags: [`lang.${flag}`] }, { flags: [`lang.${later}`] }] } : { flags: [`lang.${flag}`] }, target: 'lang-lieu' })),
    { id: 'court', goalKey: 'quest.lang.court', done: { flags: ['lang.choice'] }, target: 'hung-king' },
    { id: 'back', goalKey: 'quest.lang.back', done: { flags: ['lang.back'] }, target: 'lang-lieu-hill' },
  ] },
  { id: 'lang-tet', titleKey: 'quest.lang.title', when: { flags: ['lang.back'], away: false }, steps: [
    { id: 'seed', goalKey: 'quest.lang.seed', done: { flags: ['lang.given'] }, target: 'grandma', wait: 'lang.wait.seed' },
    { id: 'sow', goalKey: 'quest.lang.sow', done: { flags: ['lang.seed'] }, targets: [{ entity: PLANT }], wait: 'lang.wait.sow' },
    // The three parts of Tết (#235): the evening, the night, and the morning.
    { id: 'tet', goalKey: 'quest.lang.tet', done: { any: [{ flags: ['lang.eve'] }, { flags: ['lang.end'] }] }, target: 'grandma', wait: 'lang.wait.tet' },
    { id: 'tet-night', goalKey: 'quest.lang.watch', done: { any: [{ flags: ['lang.night'] }, { flags: ['lang.end'] }] }, target: 'grandma', wait: 'lang.wait.watch' },
    { id: 'tet-morning', goalKey: 'quest.lang.morning', done: { flags: ['lang.end'] }, target: 'grandma', wait: 'lang.wait.morning' },
  ] },
  // The seed rice is gold on the fifth morning.
  { id: 'lang-rice-gold', titleKey: 'quest.lang.gold.title', beside: true, when: { flags: ['lang.gold'], notFlags: ['lang.cut'], away: false }, steps: [
    { id: 'cut', goalKey: 'quest.lang.cut', done: { flags: ['lang.cut'] }, targets: [{ entity: PLANT }], wait: 'lang.wait.cut' },
  ] },
]);

export const DIALOGUES = Object.freeze([
  { ...talk('messenger.lang',
    line('messenger', 'dlg.lang.king.n1', { mood: 'happy' }), line('messenger', 'dlg.lang.king.n2'), line('messenger', 'dlg.lang.king.n3'), line('messenger', 'dlg.lang.king.n4', { effects: [{ set: 'lang.king' }] })) },
  talk('messenger.lang.again', line('messenger', 'dlg.lang.king.again')),
  talk('lieu.boat', line('lang-lieu-boat', 'dlg.lang.boat.n1', { mood: 'happy' }), line('boatman', 'dlg.lang.boat.n2', { choices: [
    { textKey: 'dlg.lang.boat.go', icon: 'boat', effects: boat(LAND) }, { textKey: 'dlg.lang.boat.later', icon: 'back' }] })),
  talk('boatman.wait', line('boatman', 'dlg.lang.boatman.wait')),
  talk('boatman.there', line('boatman', 'dlg.lang.boatman.there', { choices: [{ textKey: 'dlg.lang.boat.go', icon: 'boat', effects: boat(LAND) }, { textKey: 'dlg.lang.boat.later', icon: 'back' }] })),
  talk('boatman.home', line('boatman', 'dlg.lang.boatman.home', { choices: [{ textKey: 'dlg.lang.boatman.home.stay', icon: 'back' }, { textKey: 'dlg.lang.boatman.home.go', icon: 'boat', effects: boat('home') }] })),
  talk('lieu.house', line('lang-lieu', 'dlg.lang.house.n1', { mood: 'happy' }), line('lang-lieu', 'dlg.lang.house.father'), line('lang-lieu', 'dlg.lang.house.n2'), line('lang-lieu', 'dlg.lang.house.n3', { effects: [{ set: 'lang.house' }, { open: 'story', act: 'rice' }] })),
  talk('lieu.rice', line('lang-lieu', 'dlg.lang.house.n3', { effects: [{ open: 'story', act: 'rice' }] })),
  // The night, the first cake, the works again, the round cake, and the monkeys (#225).
  talk('lieu.night', line('lang-lieu', 'dlg.lang.night.n1', { mood: 'happy', choices: [{ textKey: 'dlg.lang.night.go', icon: 'mat', effects: act('dream') }, { textKey: 'dlg.lang.night.later', icon: 'back' }] })),
  talk('lieu.first', line('lang-lieu', 'dlg.lang.first.n1', { mood: 'happy', effects: act('first') })),
  talk('lieu.wrap', line('lang-lieu', 'dlg.lang.wrap.n1', { mood: 'happy', effects: act('wrap') })),
  talk('lieu.pot', line('lang-lieu', 'dlg.lang.pot.n1', { effects: act('pot') })),
  talk('lieu.pound', line('lang-lieu', 'dlg.lang.pound.n1', { mood: 'happy', effects: act('pound') })),
  talk('lieu.monkeys', line('lang-lieu', 'dlg.lang.monkey.n1', { mood: 'surprised' }), line('lang-lieu', 'dlg.lang.monkey.n2', { effects: act('monkeys') })),
  talk('lieu.monkeys.won', line('lang-lieu', 'dlg.lang.monkey.won.n1', { mood: 'happy' }), line('lang-lieu', 'dlg.lang.monkey.won.n2', { effects: act('sleep') })),
  talk('lieu.sleep', line('lang-lieu', 'dlg.lang.monkey.won.n2', { effects: act('sleep') })),
  // The day of the offering.
  talk('lieu.go', line('lang-lieu', 'dlg.lang.go.n1', { mood: 'happy' }), line('lang-lieu', 'dlg.lang.go.n2', { effects: act('carry', { set: 'lang.carry' }) })),
  talk('guard.go', line('king-guard', 'dlg.lang.guard.go', { mood: 'happy' })),
  ...['brother-sea', 'brother-hill', 'brother-east'].map((id) => talk(`court.${id}`, line(id, `dlg.lang.court.${id}`, { mood: 'happy' }))),
  ...['lady', 'old', 'man', 'girl'].map((id, i) => talk(`court.people.${i}`, line(`court-${id}`, `dlg.lang.court.people.${i}`))),
  talk('court.kid', line('court-boy', 'dlg.lang.court.kid', { mood: 'happy' })),
  talk('king.wait', line('hung-king', 'dlg.lang.court.king', { mood: 'happy' })),
  talk('king.come', line('hung-king', 'dlg.lang.court.king', { mood: 'happy', effects: act('offer') })),
  talk('king.after', line('hung-king', 'dlg.lang.king.after', { mood: 'happy' })),
  talk('lieu.offer', line('lang-lieu-hill', 'dlg.lang.court.lieu', { effects: act('offer') })),
  talk('lieu.home', line('lang-lieu-hill', 'dlg.lang.hill.home', { mood: 'happy', choices: [{ textKey: 'dlg.lang.hill.go', icon: 'boat', effects: boat('tet') }, { textKey: 'dlg.lang.hill.later', icon: 'map' }] })),
  talk('lieu.after', line('lang-lieu-hill', 'dlg.lang.hill.after', { mood: 'happy' })),
  // Home for Tết.
  talk('grandma.lang.back', line('grandma', 'dlg.lang.back.n1', { mood: 'happy' }), line('grandma', 'dlg.lang.back.n2', { effects: [{ set: 'lang.given' }] })),
  talk('grandma.lang.visit', line('grandma', 'dlg.lang.visit', { mood: 'happy' })),
  talk('grandma.lang.sow', line('grandma', 'dlg.lang.back.n2')),
  talk('grandma.lang.tet', line('grandma', 'dlg.lang.tet.n1', { mood: 'happy', effects: act('tet') })),
  talk('grandma.lang.night', line('grandma', 'dlg.grandma.tet.call.1', { mood: 'happy', effects: act('tet') })),
  talk('grandma.lang.morning', line('grandma', 'dlg.lang.tet.morning', { mood: 'happy', effects: act('tet') })),
  talk('grandma.lang.short', line('grandma', 'dlg.lang.tet.short', { mood: 'happy', effects: act('tet') })),
  // The end of the practice link.
  talk('lang-lieu.practice.end', line('lang-lieu', 'dlg.lang-lieu.practice.end.n1', { choices: [{ textKey: 'dlg.lang-lieu.practice.stay', icon: 'star', effects: [{ open: 'practice-stay' }] }, { textKey: 'dlg.lang-lieu.practice.back', icon: 'back', effects: [{ open: 'practice-back' }] }] })),
  talk('guard.wait', line('king-guard', 'dlg.lang.guard')),
]);

// The way of the boat (src/ui/voyage.js): from a place to a place of data/geo, along the river of data/world/routes.json. at:
// the part of the way (0 to 1) where something happens.
export const WAY = Object.freeze({
  first: { from: 'phu-dong', to: 'du-lau', guest: 'lang-lieu', events: [
    { at: 0.06, key: 'lang.way.start', who: 'boatman' }, { at: 0.36, key: 'lang.way.brother', who: 'lang-lieu', ship: 'brother' }, { at: 0.56, key: 'lang.way.wave', who: 'narrator' }, { at: 0.9, key: 'lang.way.rivers', who: 'boatman' },
  ] },
  again: { from: 'phu-dong', to: 'du-lau', events: [{ at: 0.3, key: 'lang.way.again', who: 'boatman' }] },
  home: { from: 'du-lau', to: 'phu-dong', events: [{ at: 0.3, key: 'lang.way.home', who: 'boatman' }] },
  tet: { from: 'du-lau', to: 'phu-dong', leaves: true, events: [{ at: 0.3, key: 'lang.way.back', who: 'boatman' }] },
});
// Where the child gets off the boat: { map, x, y } (cells of the frame): some steps from the boatman, who covered the child.
export const LANDING = Object.freeze({ there: ['du-lau', 34, 43], home: ['phu-dong', 73, 65] });
