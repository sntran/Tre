// The grains of the sacks (#224): how many good and broken grains, and what the child does with them at each grade.
// Pure functions, no DOM, no world.
export const TEN = 10; // grains that come out of a sack, and the cells of a row
export const gradeOf = (g) => Math.max(0, Math.min(5, Number(g) || 0));

// The sacks of a round, for a grade. A sack: { good: the good grains (or what the row stands for), cells: the grains in
// its row }. Return { grade, scale (how many grains one grain of the row stands for), sacks, best, worst (indices),
// parts: what the child does: { kind: 'sort' | 'count' | 'lay' | 'more' | 'choose', sack } }.
export function roundOf(grade, rng) {
  const g = gradeOf(grade);
  const int = (a, b) => a + Math.floor(rng.next() * (b - a + 1));
  // The longest row has two to four cells more than the shortest one, and no two rows are the same.
  const cellsOf = (n, low, high, half = 0) => {
    const least = int(low, high - 4) + (half && rng.next() < 0.5 ? half : 0);
    const more = int(2, 4);
    const list = [least, least + more];
    if (n === 3) list.push(least + int(1, more - 1) + (half && more > 1 ? half : 0));
    return rng.shuffle(list);
  };
  const finish = (scale, cells, parts) => ({
    grade: g, scale, parts,
    sacks: cells.map((c) => ({ cells: c, good: c * scale })),
    best: cells.indexOf(Math.max(...cells)), worst: cells.indexOf(Math.min(...cells)),
  });
  if (g === 0) {
    // The two sacks are far from each other: a short row and a long one.
    const cells = rng.shuffle([int(3, 4), int(7, 8)]);
    return finish(1, cells, [{ kind: 'sort', sack: 0, rows: 2 }, { kind: 'count', sack: 0 }, { kind: 'choose' }]);
  }
  if (g === 1) return finish(1, cellsOf(2, 4, 9), [{ kind: 'sort', sack: 0, rows: 1 }, { kind: 'more' }, { kind: 'choose' }]);
  if (g === 2) return finish(1, cellsOf(3, 4, 9), [{ kind: 'sort', sack: 0, rows: 1 }, { kind: 'lay', sack: 2 }, { kind: 'more' }, { kind: 'choose' }]);
  const [scale, half] = [[5, 0], [10, 0.5], [20, 0.5]][g - 3];
  return finish(scale, cellsOf(3, 3, g === 5 ? 7 : 8, half), [{ kind: 'lay', sack: 1 }, { kind: 'lay', sack: 2 }, { kind: 'more' }, { kind: 'choose' }]);
}

// The ten grains of a sack on the mat, in a mixed order: true for a good one. The first two are never both good, so that a
// press with no look at the grain does not sort them.
export function grainsOf(cells, rng) {
  const list = rng.shuffle(Array.from({ length: TEN }, (_, i) => i < cells));
  const k = list.indexOf(false);
  if (list[0] && list[1] && k > 1) [list[1], list[k]] = [list[k], list[1]];
  return list;
}

// How a row (or a bowl) fits what it must have: 'good', 'short', or 'over'.
export const fitOf = (have, need) => (have === need ? 'good' : have < need ? 'short' : 'over');
export const moreOf = (round) => round.sacks[round.best].cells - round.sacks[round.worst].cells;
// The pieces of a row: whole grains, and a half one at the end.
export const piecesOf = (cells) => [...Array(Math.floor(cells)).fill(1), ...(cells % 1 ? [0.5] : [])];
// The skill of a part: the rows of K and grade 1, and the picture graph after them.
export const skillOf = (round, kind) => (round.grade < 2 || kind === 'sort' ? { id: 'math.sort.rows', level: Math.min(3, round.grade + 1) } : { id: 'math.graph.picture', level: Math.min(3, round.grade - 1) });
