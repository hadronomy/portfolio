import { expect, test } from 'vitest';
import { distance, initial, shortest, withTerminals } from '~/lib/route-tour';

test('the shortest tour visits each stop once between the depot and station', () => {
  const best = shortest();
  expect(withTerminals(best)).toEqual([0, ...best, 8]);
  expect(best.toSorted()).toEqual(initial);
  expect(distance(initial)).toBeCloseTo(32.06675, 5);
  expect(distance(best)).toBeCloseTo(30.03512, 5);
});
