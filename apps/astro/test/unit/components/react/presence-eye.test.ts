import { expect, test } from 'vitest';
import { projectEye } from '~/components/react/presence-eye';

test('a side glance brings the eyes closer while keeping the far eye round', () => {
  const near = projectEye(-1, 1, 0);
  const far = projectEye(1, 1, 0);
  const straight = projectEye(1, 0, 0);
  expect(far.x - near.x).toBeLessThan(2 * straight.x);
  expect(far.scaleY).toBeLessThan(near.scaleY);
  expect(far.scaleX / near.scaleX).toBeGreaterThan(0.78);
  expect(far.scaleX / near.scaleX).toBeLessThan(0.9);
});

test('both eyes follow the same curved eye line through a full turn', () => {
  for (let degrees = 0; degrees < 360; degrees += 5) {
    const angle = (degrees * Math.PI) / 180;
    const x = Math.cos(angle);
    const y = Math.sin(angle);
    const left = projectEye(-1, x, y);
    const right = projectEye(1, x, y);
    const mirror = projectEye(-1, -x, y);
    expect(right.x).toBeCloseTo(-mirror.x);
    expect(right.y).toBeCloseTo(mirror.y);
    expect(right.scaleX).toBeCloseTo(mirror.scaleX);
    expect(left.roll).toBe(right.roll);
    expect(right.roll).toBeCloseTo(-mirror.roll);
    // Allow 5.2px for the widest part of each eye and 2px of clear space.
    expect(
      right.x - left.x - 2.6 * (left.scaleX + right.scaleX),
    ).toBeGreaterThan(2);
  }
});

test('the far eye stays closer to the equator on diagonal glances', () => {
  const near = projectEye(-1, 0.7, -0.7);
  const far = projectEye(1, 0.7, -0.7);
  expect(near.y).toBeLessThan(far.y);
  expect(far.y).toBeLessThan(0);
  expect(near.roll).toBeGreaterThan(0);
});
