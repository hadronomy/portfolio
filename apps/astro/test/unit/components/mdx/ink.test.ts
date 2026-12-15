import { expect, test } from 'vitest';
import { inkStyle, pens } from '~/components/mdx/ink';

function luminance(hex: string, opacity = 1, background = 0) {
  const [r, g, b] = [1, 3, 5].map((start) => {
    const pigment = Number.parseInt(hex.slice(start, start + 2), 16);
    const channel =
      Math.round(pigment * opacity + background * (1 - opacity)) / 255;
    return channel <= 0.04045
      ? channel / 12.92
      : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(light: number, dark: number) {
  return (light + 0.05) / (dark + 0.05);
}

test.each(
  Object.entries(pens),
)('%s keeps notes and highlighted words readable in both themes', (_, {
  ink,
  text,
  paper,
}) => {
  expect(contrast(1, luminance(text))).toBeGreaterThanOrEqual(4.5);
  expect(contrast(luminance(ink), luminance('#0d0d0d'))).toBeGreaterThanOrEqual(
    4.5,
  );
  expect(
    contrast(luminance(paper), luminance('#17171b')),
  ).toBeGreaterThanOrEqual(4.5);

  // The low stroke covers more ink than the wash. Pencil covers more than inset code.
  expect(contrast(1, luminance(ink, 0.44, 13))).toBeGreaterThanOrEqual(4.5);
  expect(
    contrast(luminance(ink, 0.44, 255), luminance('#121212')),
  ).toBeGreaterThanOrEqual(4.5);
  expect(
    contrast(luminance(text, 0.18, 255), luminance(text)),
  ).toBeGreaterThanOrEqual(4.5);
  expect(
    contrast(luminance(ink), luminance(ink, 0.18, 13)),
  ).toBeGreaterThanOrEqual(4.5);
});

test('MDX authors get a build error for unknown colors and strokes', () => {
  // @ts-expect-error MDX attributes bypass the component's TypeScript contract.
  expect(() => inkStyle('lemonade')).toThrow('Unknown ink "lemonade"');
  // @ts-expect-error Check that inherited names cannot be used as strokes.
  expect(() => inkStyle('rose', 'constructor')).toThrow(
    'Unknown stroke "constructor"',
  );
});
