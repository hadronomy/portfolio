// Coordinates from instance1-mod, in the same order as the film.
export const stops = [
  [10, 10],
  [11, 6],
  [12, 3],
  [15, 0],
  [16, 8],
  [16, 9],
  [17, 8],
  [19, 8],
  [20, 0],
];

export const initial = [1, 2, 3, 4, 5, 6, 7];
export const withTerminals = (order: number[]) => [0, ...order, 8];

export function distance(order: number[]) {
  const tour = withTerminals(order);
  return tour.slice(1).reduce((sum, id, i) => {
    const [x, y] = stops[id],
      [a, b] = stops[tour[i]];
    return sum + Math.hypot(x - a, y - b);
  }, 0);
}

// Seven stops give just 5,040 permutations. Compare them at build time to
// isolate distance from the fleet and timing constraints of the real solver.
export function shortest() {
  let best = initial;
  let length = distance(best);
  function visit(path: number[], left: number[]) {
    if (!left.length) {
      const size = distance(path);
      if (size < length) {
        best = path;
        length = size;
      }
      return;
    }
    for (const id of left)
      visit(
        [...path, id],
        left.filter((n) => n !== id),
      );
  }
  visit([], initial);
  return best;
}
