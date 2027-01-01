// The era of a map (data/world/regions.json): the cards of the first page and the parent area show its name. Pure: no DOM, and
// no land, so that the first page is there before the world (#238).
const regionOf = (world, id) => world.regions.find((r) => r.id === id || r.maps.includes(id)) ?? world.regions.find((r) => r.id === world.start.region);
// The text key of the name. An unknown map has the era of the start.
export const eraOf = (world, mapId) => regionOf(world, mapId).eraKey;
