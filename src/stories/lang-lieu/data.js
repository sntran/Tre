// The story of Lang Liêu (#224; docs/BANHCHUNG.md, "Part 2"): the people, where they stand, the steps, and the talks. The
// texts are in i18n/. No DOM.
export const LAND = 'van-lang'; // the region of the story (data/world/regions.json)
export const WAIT_DAYS = 3; // the drum comes in the morning of this plan of the days (src/core/daywork.js)

const line = (speaker, textKey, more = {}) => ({ speaker, textKey, ...more });
const talk = (id, ...lines) => ({ id, mark: 'legend', start: 'n1', nodes: Object.fromEntries(lines.map((l, i) => [`n${i + 1}`, { ...l, ...(i + 1 < lines.length && !l.choices ? { next: `n${i + 2}` } : {}) }])) });
const boat = (to) => [{ open: 'story', act: 'boat', to }];

export const PEOPLE = Object.freeze({
  // The messenger of the king comes back with the word of the king.
  messenger: { when: { flags: ['lang.drum'], notFlags: ['lang.way'], away: false }, talk: [{ when: { flags: ['lang.king'] }, dialogue: 'messenger.lang.again' }, { when: { flags: ['lang.drum'] }, dialogue: 'messenger.lang' }] },
  // The prince: at the boat in the morning, and at his house in his own land.
  'lang-lieu': {
    greet: 'none', voice: 'man', nameKey: 'npc.lang-lieu.name', when: { flags: ['lang.way'] },
    talk: [{ when: { notFlags: ['lang.house'] }, dialogue: 'lieu.house' }, { when: { notFlags: ['lang.rice'] }, dialogue: 'lieu.rice' }, { dialogue: 'lieu.thanks' }],
  },
  'lang-lieu-boat': { greet: 'none', voice: 'man', nameKey: 'npc.lang-lieu.name', when: { flags: ['lang.guest'], notFlags: ['lang.way'] }, talk: [{ dialogue: 'lieu.boat' }] },
  // The boatman takes the child there and back, each time.
  boatman: { greet: 'none', voice: 'elderMan', nameKey: 'npc.boatman.name', when: { flags: ['lang.guest'] }, talk: [{ when: { notFlags: ['lang.way'] }, dialogue: 'boatman.wait' }, { dialogue: 'boatman.there' }] },
  'boatman-lieu': { greet: 'none', voice: 'elderMan', nameKey: 'npc.boatman.name', when: { flags: ['lang.way'] }, talk: [{ dialogue: 'boatman.home' }] },
  // The guard at the gate of the king.
  'king-guard': { greet: 'none', voice: 'man', nameKey: 'npc.king-guard.name', talk: [{ dialogue: 'guard.wait' }] },
});
// Where they stand: cells of the frame of a place.
export const PLACES = Object.freeze([
  { map: 'phu-dong', id: 'lang-lieu-boat', x: 21.6, y: 64.6 }, { map: 'phu-dong', id: 'boatman', x: 24.4, y: 65.2 },
  { map: 'du-lau', id: 'lang-lieu', x: 14.5, y: 23.5 }, { map: 'du-lau', id: 'boatman-lieu', x: 37.4, y: 44.6 },
  { map: 'nghia-linh', id: 'king-guard', x: 31.5, y: 36 },
]);

// The boat lies on the water where the people of the boat stand: { map, id, look, x, y, facing, when }.
export const THINGS = Object.freeze([
  { map: 'phu-dong', id: 'lang:boat', look: 'ferry', x: 25, y: 67.4, facing: Math.PI / 2, when: { flags: ['lang.guest'] } },
  { map: 'du-lau', id: 'lang:boat', look: 'ferry', x: 28.6, y: 47.4, facing: Math.PI / 2 },
]);

export const QUESTS = Object.freeze([
  { id: 'lang-call', titleKey: 'quest.lang.title', when: { flags: ['lang.drum'], away: false }, steps: [{ id: 'king', goalKey: 'quest.lang.king', done: { flags: ['lang.king'] }, target: 'messenger' }] },
  { id: 'lang-boat', titleKey: 'quest.lang.title', beside: true, when: { flags: ['lang.guest'], away: false }, steps: [{ id: 'boat', goalKey: 'quest.lang.boat', done: { flags: ['lang.way'] }, target: 'lang-lieu-boat' }] },
  { id: 'lang-rice', titleKey: 'quest.lang.title', when: { flags: ['lang.way'], away: LAND }, steps: [
    { id: 'house', goalKey: 'quest.lang.house', done: { flags: ['lang.house'] }, target: 'lang-lieu' },
    { id: 'rice', goalKey: 'quest.lang.rice', done: { flags: ['lang.rice'] }, target: 'lang-lieu' },
    { id: 'home', goalKey: 'quest.lang.home', done: { flags: ['lang.home'] }, target: 'boatman-lieu' },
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
  talk('boatman.home', line('boatman', 'dlg.lang.boatman.home', { choices: [{ textKey: 'dlg.lang.boatman.home.go', icon: 'boat', effects: boat('home') }, { textKey: 'dlg.lang.boatman.home.stay', icon: 'map' }] })),
  talk('lieu.house', line('lang-lieu', 'dlg.lang.house.n1', { mood: 'happy' }), line('lang-lieu', 'dlg.lang.house.n2'), line('lang-lieu', 'dlg.lang.house.n3', { effects: [{ set: 'lang.house' }, { open: 'story', act: 'rice' }] })),
  talk('lieu.rice', line('lang-lieu', 'dlg.lang.house.n3', { effects: [{ open: 'story', act: 'rice' }] })),
  talk('lieu.thanks', line('lang-lieu', 'dlg.lang.rice.thanks', { mood: 'happy' })),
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
});
// Where the child gets off the boat: { map, x, y } (cells of the frame).
export const LANDING = Object.freeze({ there: ['du-lau', 34, 43], home: ['phu-dong', 23.6, 64.8] });
