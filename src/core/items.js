// The items of a time (#26; data/items.json): Era 1 trades by barter, and an item that came later
// (the coin of the Đinh, 968) is not in the world of an earlier time. Pure: no DOM.

// Is an item in the world in a year? (from: the first year; null: always.)
export const itemIn = (items, id, year) => {
  const it = items.items?.[id];
  return Boolean(it) && (it.from === null || it.from === undefined || year === null || year === undefined || it.from <= year);
};

// The items of the world in a year.
export const itemsOf = (items, year) => Object.keys(items.items ?? {}).filter((id) => itemIn(items, id, year));

// The goods of the basket of the household: [{ id, n }] in the order of the basket, with the
// goods that the household has.
export const basketOf = (items, inventory) => (items.basket ?? []).map((id) => ({ id, n: inventory?.[id] ?? 0 }));

// What a counter of the HUD shows: { shows, n, others }. A thing on its way (flying: { id: n }) is
// not in the count yet, so the number goes up when it lands. While a gift lands in the basket
// (landing: its id), the basket shows that thing and its number (#197: two eggs came, and the big
// number of the rice stayed). others: the other goods of the basket that the household has.
export function counterShows(items, item, inventory, { flying = {}, landing = null } = {}) {
  const basket = item === items.basket?.[0];
  const n = (id) => (inventory?.[id] ?? 0) - (flying[id] ?? 0);
  const shows = basket && landing ? landing : item;
  return { shows, n: n(shows), others: basket ? items.basket.filter((id) => id !== item && n(id) > 0) : [] };
}

// What a counter of the HUD says after a tap (#62): its name and its count, as words ("Gạo, mười
// ba"), or that it has none yet ("Sắt, chưa có."). A count with no number word (more than the words of the game) says the name only. The
// basket says its title ("Giỏ của nhà"). max: the biggest number word (num.<n>).
export function counterLine(items, id, n, { basket = false, max = 150 } = {}) {
  if (basket) return { key: 'basket.title', params: {} };
  const name = { key: items.items?.[id]?.nameKey ?? `item.${id}.name` };
  if (!Number.isInteger(n) || n < 0 || n > max) return { key: 'count.name', params: { name } };
  if (n === 0) return { key: 'count.none', params: { name } };
  return { key: 'count.say', params: { name, n: { key: `num.${n}` } } };
}
