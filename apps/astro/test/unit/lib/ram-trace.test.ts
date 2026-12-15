import { expect, test } from 'vitest';
import { program, trace } from '~/lib/ram-trace';

test.each([
  [13, 21, 34],
  [98, 23, 121],
  [0, 5, 0],
  [7, 0, 7],
])('sums %i and %i up to the first zero', (a, b, total) => {
  const states = trace(a, b);
  expect(states.at(-1)).toMatchObject({
    sum: total,
    r0: 0,
    output: `[${total}]`,
  });
  expect(states.slice(-4).map((s) => program[s.line][1])).toEqual([
    'read',
    'jzero',
    'write',
    'halt',
  ]);
  expect(states.filter((s) => program[s.line][1] === 'read')).toHaveLength(
    a === 0 ? 1 : b === 0 ? 2 : 3,
  );
});

test('the accumulator changes before the running sum', () => {
  const states = trace(13, 21);
  expect(states).toHaveLength(15);
  expect(states[8]).toMatchObject({ r0: 34, sum: 13, output: '—' });
  expect(states[9]).toMatchObject({ r0: 34, sum: 34, output: '—' });
  expect(states.at(-2)?.output).toBe('[34]');
});
