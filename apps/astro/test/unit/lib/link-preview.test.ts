import { mkdtempSync } from 'node:fs';
import { readdir, readFile, rm, utimes } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';

let folder: string;
vi.mock('astro:config/server', () => ({
  cacheDir: pathToFileURL(join(folder, 'cache/')),
  build: { client: pathToFileURL(join(folder, 'client/')) },
}));
vi.mock('~/lib/preview-image.server', () => ({
  discoverPage: vi.fn(async () => ({ images: [], icons: [] })),
  discoverAsset: vi.fn(),
}));

beforeEach(() => {
  folder = mkdtempSync(join(tmpdir(), 'link-preview-'));
  vi.stubEnv('DEV', false);
  vi.resetModules();
});
afterEach(async () => {
  vi.unstubAllEnvs();
  vi.resetAllMocks();
  await rm(folder, { recursive: true, force: true });
});

const both = { image: true, icon: true };
test('one page request yields local artwork and a favicon for every fragment', async () => {
  const { discoverPage, discoverAsset } = await import(
    '~/lib/preview-image.server'
  );
  const { linkAssets } = await import('~/lib/link-preview.server');
  vi.mocked(discoverAsset).mockImplementation(async (_, kind) =>
    Buffer.from(kind),
  );
  const [first, second] = await Promise.all(
    ['#a', '#b'].map((hash) => linkAssets(`https://example.com/${hash}`, both)),
  );
  expect(second).toEqual(first);
  expect(discoverPage).toHaveBeenCalledTimes(1);
  expect(discoverAsset).toHaveBeenCalledTimes(2);
  for (const [src, kind] of [
    [first.preview, 'image'],
    [first.favicon, 'icon'],
  ]) {
    expect(src).toMatch(/^\/previews\/links\/[\da-f]{64}\.webp$/);
    expect(await readFile(join(folder, 'client', String(src)), 'utf8')).toBe(
      kind,
    );
  }

  vi.resetModules();
  const nextBuild = await import('~/lib/link-preview.server');
  expect(await nextBuild.linkAssets('https://example.com/', both)).toEqual(
    first,
  );
  expect(discoverPage).toHaveBeenCalledTimes(1);

  const cache = join(folder, 'cache/link-previews');
  for (const file of await readdir(cache))
    await utimes(join(cache, file), 0, 0);
  vi.resetModules();
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  vi.mocked(discoverPage).mockRejectedValue(new Error('Timeout'));
  const offline = await import('~/lib/link-preview.server');
  expect(await offline.linkAssets('https://example.com/', both)).toEqual(first);
  expect(await offline.linkAssets('https://another.example/', both)).toEqual({
    favicon: undefined,
    preview: undefined,
  });
  expect(discoverPage).toHaveBeenCalledTimes(3);
});

test('overrides skip discovery and a broken icon leaves the preview intact', async () => {
  const { discoverPage, discoverAsset } = await import(
    '~/lib/preview-image.server'
  );
  const { linkAssets } = await import('~/lib/link-preview.server');
  await linkAssets('https://example.com/', { image: false, icon: false });
  expect(discoverPage).not.toHaveBeenCalled();
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  vi.mocked(discoverAsset).mockImplementation(async (_, kind) => {
    if (kind === 'icon') throw new Error('Bad favicon');
    return Buffer.from('image');
  });
  const result = await linkAssets('https://example.com/', both);
  expect(result.favicon).toBeUndefined();
  expect(result.preview).toMatch(/\.webp$/);
});
