import sharp from 'sharp';
import { expect, test } from 'vitest';
import { allowedPreviewUrl } from '~/lib/preview-fetch.server';
import { previewMetadata, thumbnail } from '~/lib/preview-image.server';

const page = new URL('https://example.com/post/');

test('prefers Open Graph, resolves paths and ignores markup in scripts and the body', () => {
  const html = `<head>
    <base href="/pictures/">
    <meta name="twitter:image" content="//img.example.com/card.png">
    <script>const text = '<meta property="og:image" content="/fake.jpg">'</script>
    <meta content="photo.jpg?w=500&amp;h=300" property="og:image">
    <meta property="og:image:url" content="photo.jpg?w=500&amp;h=300">
    </head><body><meta property="og:image:secure_url" content="/fake"></body>`;
  expect(previewMetadata(html, page).images).toEqual([
    'https://example.com/pictures/photo.jpg?w=500&h=300',
    'https://img.example.com/card.png',
  ]);
});

test.each([
  'file:///etc/hosts',
  'http://localhost/',
  'https://user:pass@example.com/',
  'https://example.com:8443/',
  'http://127.1/',
  'http://[::1]/',
  'http://169.254.169.254/',
])('skips %s for pages, redirects and social images', (href) => {
  expect(allowedPreviewUrl(new URL(href))).toBe(false);
  expect(
    previewMetadata(`<meta property="og:image" content="${href}">`, page)
      .images,
  ).toEqual([]);
});

test('emits a small WebP without source metadata', async () => {
  const original = await sharp({
    create: { width: 1200, height: 630, channels: 3, background: 'white' },
  })
    .png()
    .withMetadata()
    .toBuffer();
  const result = await thumbnail(original);
  const meta = await sharp(result).metadata();
  expect(meta).toMatchObject({ format: 'webp', width: 400, height: 210 });
  expect(meta.exif).toBeUndefined();
});

test('rejects broken downloads, tracking pixels and SVG', async () => {
  const pixel = await sharp({
    create: { width: 1, height: 1, channels: 3, background: 'white' },
  })
    .png()
    .toBuffer();
  for (const data of [
    pixel,
    Buffer.from('bad'),
    Buffer.from(
      '<svg xmlns="http://www.w3.org/2000/svg" width="640" height="320"/>',
    ),
  ]) {
    await expect(thumbnail(data)).rejects.toThrow();
  }
});
