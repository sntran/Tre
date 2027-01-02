// The name of a look in src/world/tetthings.js, for example 'tet:noi:4:3:2'. It has a file of its own, so that the first page
// can name a look and does not load all the looks (#238).
export const tetKey = (name, ...args) => `tet:${[name, ...args].join(':')}`;
