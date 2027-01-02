// One thing for each person (#243, #244): the finger says for whom, and a press gives the next thing to the next person. Each
// one holds out both hands until there is something in them.

// o: { key, ask, things (the ids), from(i) => [u, v], to: { name: [u, v, up] }, who: { name: entity }, given(name), done(fed) }
export function giveEach(table, { key, ask, things, from, to, who, given = () => {}, done }) {
  const fed = {};
  const gone = new Set();
  const free = () => Object.keys(to).filter((k) => !(k in fed));
  const left = () => things.filter((id) => !gone.has(id));
  for (const k of free()) table.hands(who[k]);
  const give = (id, k) => {
    gone.add(id);
    fed[k] = id;
    table.step().idle = 0;
    table.sound('pickup');
    const [u, v, up = 0.02] = to[k];
    table.fly(id, u, v, { t: 0.5, up, arc: 1.5, then: () => { table.hands(who[k], false); given(k); } });
    if (!free().length) { table.wait(); table.later(1, () => done(fed)); }
  };
  const spot = (id) => { const [u, v] = from(things.indexOf(id)); return { id, u, v, r: 1.4 }; };
  table.begin({
    key, act: 'give', icon: 'hand-give', one: true, ask, askAt: things[0], told: ask, show: () => left()[0],
    spots: () => left().map(spot),
    goal: () => ({ id: 'to', u: to[free()[0]][0], v: to[free()[0]][1], r: 1.6 }),
    takers: () => free().map((k) => ({ id: k, who: who[k], u: to[k][0], v: to[k][1] })),
    pull(id, a, b, over) {
      const k = over ?? free().map((x) => ({ x, d: Math.hypot(to[x][0] - b[0], to[x][1] - b[1]) })).filter((p) => p.d < 4.5).sort((p, q) => p.d - q.d)[0]?.x;
      if (!k) return false;
      give(id, k);
      return true;
    },
    press: (id) => give(id, free()[0]),
  });
  return fed;
}
