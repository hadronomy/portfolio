import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import {
  type Attention,
  createAttention,
} from '~/components/react/presence-attention';

function observe() {
  const poses: Attention[] = [];
  const attention = createAttention((pose) => poses.push(pose));
  return { ...attention, poses };
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['performance', 'setTimeout', 'clearTimeout'] });
});
afterEach(() => {
  vi.useRealTimers();
});

test('one close pause gets a glance before the face settles and sleeps', () => {
  const { follow, poses } = observe();
  follow(10, -5);
  vi.advanceTimersByTime(600);
  follow(11, -6);
  vi.advanceTimersByTime(20_000);
  expect(poses).toEqual(['curious', 'shy', 'watch', 'drowsy', 'sleep']);
  expect(vi.getTimerCount()).toBe(0);
});

test('a fresh approach gets a fresh pause even after the first glance finishes', () => {
  const { follow, poses } = observe();
  follow(90, 0);
  vi.advanceTimersByTime(3000);
  expect(poses).toEqual(['curious', 'watch']);
  follow(0, 0);
  vi.advanceTimersByTime(1600);
  expect(poses.at(-1)).toBe('shy');
  follow(50, -20);
  expect(poses.at(-1)).toBe('watch');
});

test('the periphery stays quiet and a gesture cancels pending reactions', () => {
  const { follow, poses, stop } = observe();
  follow(121, -15);
  vi.advanceTimersByTime(12_000);
  expect(poses).toEqual(['drowsy']);
  follow(4, 0);
  vi.advanceTimersByTime(700);
  stop();
  vi.advanceTimersByTime(25_000);
  expect(poses).toEqual(['drowsy', 'watch', 'curious']);
  expect(vi.getTimerCount()).toBe(0);
});

test('continuous motion keeps just one timer and measures the pause from the last move', () => {
  const { follow, poses } = observe();
  for (let i = 0; i < 180; i++) {
    follow(i % 2 ? 10 : 24, 0);
    vi.advanceTimersByTime(16);
  }
  expect(poses).toEqual([]);
  expect(vi.getTimerCount()).toBe(1);
  vi.advanceTimersByTime(600);
  expect(poses).toEqual([]);
  vi.advanceTimersByTime(20);
  expect(poses).toEqual(['curious']);
});
