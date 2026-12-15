import sharp from 'sharp';
import ico from 'sharp-ico';
import { expect, test } from 'vitest';
import { favicon } from '~/lib/favicon.server';
import { previewMetadata } from '~/lib/preview-image.server';

const page = new URL('https://example.com/articles/');

test('looks for a sharp icon in the head and resolves the document base', () => {
  const html = `<head>
    <link rel="shortcut icon" href="../old.ico">
    <base href="/brand/">
    <link rel="apple-touch-icon" href="touch.png">
    <link rel="ICON" sizes="64x64" href="square.png">
    <link rel="icon" type="image/svg+xml" href="mark.svg?v=2&amp;x=3">
    <link rel="icon" href="http://127.0.0.1/secret" sizes="any">
    </head><body><link rel="icon" sizes="any" href="ignored.svg">`;
  expect(previewMetadata(html, page).icons).toEqual([
    'https://example.com/brand/mark.svg?v=2&x=3',
    'https://example.com/brand/square.png',
  ]);
});

test('accepts a legacy shortcut icon and removes duplicates', () => {
  expect(
    previewMetadata(
      `<link rel="shortcut icon" href="/favicon.ico"><link rel="icon" href="/favicon.ico">`,
      page,
    ).icons,
  ).toEqual(['https://example.com/favicon.ico']);
});

test('trims a solid margin and keeps the aspect ratio of the artwork', async () => {
  const bytes =
    Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="144" height="144">
    <rect width="144" height="144" fill="#501577"/>
    <rect x="36" y="54" width="72" height="36" fill="white"/>
    </svg>`);
  const result = await favicon(bytes);
  expect(await sharp(result).metadata()).toMatchObject({
    width: 48,
    height: 48,
    format: 'webp',
  });
  const data = await sharp(result).ensureAlpha().raw().toBuffer();
  const alpha = (x: number, y: number) => data[(y * 48 + x) * 4 + 3];
  expect(alpha(24, 2)).toBe(0);
  expect(alpha(2, 24)).toBeGreaterThan(240);
  expect(alpha(24, 24)).toBe(255);
});

test('uses the largest ICO frame without padding small bitmaps', async () => {
  const png = (width: number, background: string) =>
    sharp({ create: { width, height: width, channels: 4, background } })
      .png()
      .toBuffer();
  const file = ico.encode(
    await Promise.all([png(16, 'black'), png(32, '#333333')]),
  );
  const output = await favicon(file);
  const data = await sharp(output).ensureAlpha().raw().toBuffer();
  expect([...data.subarray(0, 4)]).toEqual([51, 51, 51, 255]);
});

test('keeps pale artwork legible against either theme', async () => {
  const logo = Buffer.from(
    '<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48"><circle cx="24" cy="24" r="20" fill="white"/></svg>',
  );
  const pixels = await sharp(await favicon(logo))
    .ensureAlpha()
    .raw()
    .toBuffer();
  const center = 4 * (24 * 48 + 24);
  expect([...pixels.subarray(center, center + 4)]).toEqual([0, 0, 0, 255]);
  expect(pixels[3]).toBe(0);
});

test('rejects broken icons and tiny tracking pixels', async () => {
  const pixel = await sharp({
    create: { width: 1, height: 1, channels: 4, background: 'transparent' },
  })
    .png()
    .toBuffer();
  for (const bytes of [pixel, Buffer.from('bad')])
    await expect(favicon(bytes)).rejects.toThrow();
});
