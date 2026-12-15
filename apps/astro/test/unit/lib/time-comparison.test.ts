import { expect, test } from 'vitest';
import { comparisonTime, timeIn } from '~/lib/time-comparison';

const canary = timeIn('Atlantic/Canary');
const newYork = timeIn('America/New_York');

test('Now preserves the instant and the first tick in either direction finds a quarter hour', () => {
  const now = new Date('2026-07-14T23:57:04Z');
  expect(comparisonTime(now, 0)).toEqual(now);
  expect(comparisonTime(now, -1).toISOString()).toBe(
    '2026-07-14T23:45:00.000Z',
  );
  const next = comparisonTime(now, 1);
  expect(canary(next)).toEqual({ date: '15 Jul', time: '01:00' });
  expect(newYork(next)).toEqual({ date: '14 Jul', time: '20:00' });
});

test('one tick skips the missing hour in Tenerife without changing the New York offset', () => {
  const then = new Date('2026-03-29T00:45:00Z');
  expect(canary(then).time).toBe('00:45');
  const next = comparisonTime(then, 1);
  expect(canary(next).time).toBe('02:00');
  expect(newYork(next).time).toBe('21:00');
});

test('the first and second 01:30 in Tenerife map to different instants', () => {
  const first = new Date('2026-10-25T00:30:00Z');
  const second = comparisonTime(first, 4);
  expect(canary(first)).toEqual(canary(second));
  expect(newYork(first).time).toBe('20:30');
  expect(newYork(second).time).toBe('21:30');
});
