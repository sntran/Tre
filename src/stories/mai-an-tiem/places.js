// Where the things of the story are (#243): cells of the frame of the island (tools/maps/antiem.py). No DOM.
export const ISLAND = 'nga-son';
export const BOAT_AT = Object.freeze([78.5, 76]); // the boat on the water before the beach
export const SHORE = Object.freeze([71.5, 71.5]); // the child steps on the sand here
export const SEA_START = Object.freeze([150, 38]); // the mouth of the river lies behind the boat
export const FIRE = Object.freeze({ frame: ISLAND, at: Object.freeze([52, 60]) }); // the fire of the family
export const HOME = Object.freeze({ 'an-tiem': [49.5, 57.5], 'mai-co': [54, 57], so: [56, 61], 'chu-lai': [67, 69], 'ong-lai': [69, 67] });
export const STREAM_AT = Object.freeze({ frame: ISLAND, at: Object.freeze([62.5, 36.8]) }); // the stream, before the fall
export const SHELL_AT = Object.freeze({ frame: ISLAND, at: Object.freeze([75, 65]) }); // the shell at the water
export const BIRDS_AT = Object.freeze({ frame: ISLAND, at: Object.freeze([62, 67]) }); // the birds on the sand
export const GARDEN_AT = Object.freeze({ frame: ISLAND, at: Object.freeze([69, 52]) }); // the two beds of the seeds
export const BEACH_AT = Object.freeze({ frame: ISLAND, at: Object.freeze([71, 69]) }); // the sand where the boats come
export const CAVE_AT = Object.freeze({ frame: ISLAND, at: Object.freeze([47, 57]) }); // the place before the cave
// What the trade brings to the island (#248): where each thing stands.
export const GOT_AT = Object.freeze({ nha: [57.5, 50.5], ga: [59.5, 64], noi: [49, 62.5], vai: [44.5, 60], ruong: [77, 56], thuyen: [64.5, 73] });
export const SEED_BED = Object.freeze({ frame: 'phu-dong', at: Object.freeze([12.4, 28.7]) }); // the bed beside the house of bà
export const TET_AT = Object.freeze([9.2, 30.6]); // the two fruits in the days of Tết
export const GOT = (what) => `mai.got.${what}`; // the flag: the family has it
export const NEIGHBOURS = Object.freeze([[40, 56.5], [51, 71]]); // the houses of the people who come to live beside them
export const SHIPS = Object.freeze([[78.4, 80.7], [82.3, 76.8], [73.8, 80.3]]); // the boats on the water
export const RICE_AT = Object.freeze({ frame: ISLAND, at: Object.freeze([62, 67]) }); // the mat of the days
