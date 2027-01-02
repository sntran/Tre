// The page of the end of a story (#235): who and what is in its large picture, and where. Pure data, no WebGL and no DOM:
// src/ui/storyend.js draws it. The places are as on a mat (src/works/table.js): u to the right, v down the picture, up over the
// ground, in half blocks.
import { tetKey } from './tetthings.js';
import { signOf } from '../core/sign.js';

// The first cake of this child, with the look that the child gave it.
const cakeOf = (profile) => { const own = profile.tet?.['goi-banh']?.cakes?.[0]; return tetKey('goi', own?.n ?? 4, 4, own?.crook ?? 0); };
const UP = Object.freeze({ armR: [0, 2.3] }); // an arm that waves
const BOTH = Object.freeze({ armL: [0, -2.3], armR: [0, 2.3] });
const OUT = Object.freeze({ armL: [-1.2, 0], armR: [-1.2, 0] }); // both hands hold something

// { half: [u, v of the top, v of the bottom], ground: the v of the far edge of the ground, sky, hill, items(profile) }. An item:
// { look (a look of data/figures.json), thing (a key of a thing), hero, u, v, up, size, turn, arms, mood }.
export const END_PAGES = Object.freeze({
  giong: Object.freeze({
    flag: 'chapter1.end', top: 'story.end.giong.top', title: 'story.end.giong', line: 'story.end.giong.line', who: 'giong-sky',
    hill: true, frame: Object.freeze({ top: 19.6, low: -7.2 }),
    items: () => [
      { look: 'iron-steed', u: 0.6, v: -12, up: 4.6, turn: 1, size: 0.95 },
      { look: 'giong-sky', u: 0.1, v: -11.9, up: 6.5, turn: 1, size: 0.95, arms: UP },
      { look: 'teacher', u: -8, v: -3, arms: UP }, { look: 'healer', u: -4.2, v: -4.4 }, { look: 'smith', u: 8, v: -3, arms: UP }, { look: 'woodcutter', u: 4.2, v: -4.4, arms: BOTH },
      { look: 'grandma', u: 0, v: -4.8, arms: UP }, { look: 'messenger', u: -6.6, v: 7, arms: UP }, { look: 'fisher', u: 6.8, v: 7, arms: UP },
      { hero: true, u: -2, v: 8, arms: BOTH }, { look: 'nghe', u: 2.2, v: 10, turn: -0.7 },
    ],
  }),
  'lang-lieu': Object.freeze({
    flag: 'lang.end', top: 'story.end.year', title: 'story.end.lang-lieu', line: 'story.end.lang-lieu.line', who: 'lang-lieu-king',
    items: (profile) => [
      { thing: tetKey('tre', 4, 2.6), u: -9.3, v: -17 }, { thing: tetKey('tre', 5, 2.6), u: 9.4, v: -17 }, { thing: tetKey('day', 4), u: 0, v: -18, up: 3.2 },
      { thing: tetKey('chieu-lon', 18, 20), u: 0, v: 3, up: -0.1 },
      { look: 'teacher', u: -8.2, v: -11 }, { look: 'woodcutter', u: -4.1, v: -11.6 }, { look: 'grandma', u: 0, v: -10, arms: UP }, { look: 'smith', u: 4.1, v: -11.6 }, { look: 'fisher', u: 8.2, v: -11 },
      { look: 'healer', u: -7, v: -2 }, { look: 'duck-girl', u: 7, v: -2 },
      { look: 'loco-child', u: -8.8, v: 7.4, arms: UP }, { look: 'loco-child-2', u: 8.8, v: 7.4, arms: UP },
      { hero: true, u: -3.1, v: 2.4, arms: BOTH }, { look: 'lang-lieu-king', u: 3.1, v: 2, arms: OUT },
      { thing: 'tet:li-xi', u: 0.9, v: 3.6, up: 2.6, size: 1 },
      { thing: cakeOf(profile), u: 0, v: 11, size: 1.9, turn: 0.35 },
      { look: 'nghe-tet', u: -7.4, v: 14.6, turn: 0.8 }, { thing: 'tet:hoa', u: 7.6, v: 14, size: 1.5 },
    ],
  }),
  'mai-an-tiem': Object.freeze({
    flag: 'mai.end', top: 'story.end.mai.top', title: 'story.end.mai-an-tiem', line: 'story.end.mai-an-tiem.line', truth: 'story.end.mai-an-tiem.true', who: 'an-tiem',
    sea: true,
    items: (profile) => [
      { thing: 'tet:nha-san', u: -6.4, v: -16, size: 0.9 }, { thing: tetKey('thuyen-dau', signOf(profile)), u: 6.6, v: -17, size: 1.15 },
      { look: 'lang-lieu-king', u: 7.8, v: -7, arms: UP }, { look: 'chu-lai', u: 3.9, v: -8.4 }, { look: 'mai-co', u: 0, v: -8, arms: UP }, { look: 'an-tiem', u: -4, v: -7.6, arms: UP }, { look: 'ong-lai', u: -8, v: -6.4 },
      { look: 'so', u: 3.3, v: 2.6, arms: BOTH }, { hero: true, u: -3.1, v: 2.4, arms: BOTH },
      { thing: 'tet:dua-do', u: 0, v: 7.4, size: 1.1 }, { look: 'nghe', u: -7.2, v: 11, turn: 0.8 }, { look: 'chicken', u: 6.4, v: 9.4, turn: -0.6 }, { look: 'chicken-brown', u: 8.2, v: 11, turn: -0.9 },
    ],
  }),
});
// A small page that is no end of a story: the red paper of Lang Liêu, with the cake of this child (#237). red: a red ground.
export const LETTERS = Object.freeze({
  'li-xi': Object.freeze({
    flag: 'lang.red', top: 'story.red.top', title: 'story.red', line: 'story.red.line', who: 'lang-lieu-king', red: true, frame: Object.freeze({ half: 6.4, top: 9.4, low: -3.4 }),
    items: (profile) => [
      { look: 'lang-lieu-king', u: 0, v: -3, arms: OUT, size: 1.1 }, { thing: cakeOf(profile), u: 0, v: 4.2, size: 1.3, turn: 0.35 },
      { thing: 'tet:hoa', u: -4.4, v: 2.4, size: 1.2 }, { thing: 'tet:hoa', u: 4.4, v: 2.4, size: 1.2 },
    ],
  }),
});
export const pageOf = (id) => END_PAGES[id] ?? LETTERS[id];
// (a page can have its own top and low)
export const FRAME = Object.freeze({ half: 10.8, top: 14.6, low: -8.2 }); // half blocks of the picture: to each side, over the middle, and under it
// The pages of the stories that are over for this child, in their order, and then the letters that the child opened.
export const pagesOf = (profile) => [...Object.entries(END_PAGES), ...Object.entries(LETTERS)].filter(([, p]) => profile?.flags?.[p.flag]).map(([id]) => id);
