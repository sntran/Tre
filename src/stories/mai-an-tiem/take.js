// So many things on a tray, and then the tray goes to its place (#247, #248): the child pulls single things and bundles to the
// tray, can put some of them back, and says itself when it is enough. The work then shows if it was. No DOM.
// o: { key, units: [one, more] (the sizes of what lies ready: one size or two), heaps: { one, ten } (the places), board (the place of the tray),
//   look(n, unit) (the look of n things; unit: the size of the larger bundle), most, need() (how many it takes now), onto()
//   (the places where the tray goes: [{ id, u, v, r }]), ask, told, icon, run: { took } (what lies on the tray), go() (the tray
//   went to its place), more(n) (one came to the tray, and now n lie there) }
export function takeSome(table, o) {
  const { run, heaps: HEAPS, board: BOARD } = o;
  const { put, fly, drop } = table;
  const [, big] = o.units;
  const kinds = ['one', 'ten'].slice(0, o.units.length);
  const size = (k) => o.units[kinds.indexOf(k)];
  for (const k of kinds) put(k, o.look(size(k)), ...HEAPS[k]);
  const tray = () => put('board', o.look(run.took, big), ...BOARD);
  tray();
  const heaps = () => kinds.map((k) => ({ id: k, u: HEAPS[k][0], v: HEAPS[k][1], up: 0.3, r: 1.5 }));
  const board = () => ({ id: 'board', u: BOARD[0], v: BOARD[1], up: 0.3, r: 2.4 });
  const add = (k) => {
    const step = table.step();
    step.idle = 0;
    step.blind = 0;
    if (run.took + size(k) > o.most) { table.sound('tap'); return; }
    table.sound('pickup');
    put('goes', o.look(size(k)), ...HEAPS[k], { up: 0.3 });
    run.took += size(k);
    fly('goes', ...BOARD, { t: 0.3, up: 0.3, arc: 1.2, then: () => { drop('goes'); tray(); } });
    o.more?.(run.took);
  };
  const less = (k) => { run.took -= Math.min(run.took, size(k)); table.sound('pickup'); tray(); };
  // What a hand that knows takes next: the bundles first.
  const wants = () => { const d = o.need() - run.took; return d <= 0 ? 'board' : big && d >= big ? 'ten' : 'one'; };
  const spots = () => [...heaps(), ...(run.took ? [board()] : [])];
  table.begin({
    key: o.key, act: 'give', icon: (x) => (x === 'board' ? o.icon : 'hand-pick'), ask: o.ask, question: o.ask, askAt: 'board', told: o.told, show: wants, keep: true, spots, choices: spots,
    takers: (x) => (x === 'board' ? [...o.onto(), ...heaps().map((h) => ({ ...h, touch: false }))] : [board()]),
    pull(x, a, b, over) {
      if (x !== 'board') { if (over !== 'board' && !(b[0] < 1.6 && b[1] > 5.4)) return false; add(x); return true; }
      if (kinds.includes(over) || (b[1] > 6.4 && b[0] > 2)) { less(over ?? (b[0] > 4.4 && big ? 'ten' : 'one')); return true; }
      if (!o.onto().some((p) => p.id === over) && b[1] > 6) return false;
      o.go();
      return true;
    },
    // A touch on a heap brings one at once, and a touch on the tray chooses the tray: the next touch says where it goes.
    pick(x) { if (x === 'board') return false; add(x); return 'keep'; },
    press(x) { if (x === 'board') o.go(); else add(x); },
    next() {
      const w = wants();
      const to = o.onto()[0];
      return w === 'board' ? { id: 'board', from: BOARD, drop: [to.u, to.v] } : { id: w, from: HEAPS[w], drop: BOARD };
    },
  });
}
