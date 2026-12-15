import { build, cacheDir } from 'astro:config/server';
import { createHash, randomUUID } from 'node:crypto';
import { mkdir, readFile, rename, rm, stat, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import pLimit from 'p-limit';
import {
  type AssetKind,
  discoverAsset,
  discoverPage,
} from '~/lib/preview-image.server';

const limit = pLimit(4);
// Both assets share the document request, even when separate links ask for them.
function memoize<T>(load: (key: string) => Promise<T>) {
  const pending = new Map<string, Promise<T>>();
  return (key: string) => {
    let result = pending.get(key);
    if (!result) {
      result = load(key);
      pending.set(key, result);
      if (import.meta.env.DEV)
        setTimeout(() => pending.delete(key), 60_000).unref();
    }
    return result;
  };
}

const pageFor = memoize((href) => discoverPage(new URL(href)));
const day = 86_400_000;
const cache = new URL('link-previews/', cacheDir);
const digest = (data: string | Uint8Array) =>
  createHash('sha256').update(data).digest('hex');

async function cachedImage(url: URL, kind: AssetKind) {
  const key = kind === 'icon' ? `${digest(url.href)}.mark` : digest(url.href);
  const file = new URL(`${key}.webp`, cache);
  const info = await stat(file).catch(() => undefined);
  if (info && Date.now() - info.mtimeMs < day) return file;
  try {
    const bytes = await discoverAsset(await pageFor(url.href), kind);
    if (!bytes) return;
    await mkdir(cache, { recursive: true });
    const temporary = new URL(randomUUID(), cache);
    try {
      await writeFile(temporary, new Uint8Array(bytes));
      await rename(temporary, file);
    } finally {
      await rm(temporary, { force: true });
    }
    return file;
  } catch (error) {
    console.warn(
      `[link-preview] ${url.host} ${kind}: ${error instanceof Error ? error.message : 'unavailable'}`,
    );
    return info && file;
  }
}

async function publish(url: URL, kind: AssetKind) {
  const file = await cachedImage(url, kind);
  if (!file) return;
  if (import.meta.env.DEV) return `/@fs/${fileURLToPath(file)}`;
  const bytes = new Uint8Array(await readFile(file));
  const path = `previews/links/${digest(bytes)}.webp`;
  await mkdir(new URL('previews/links/', build.client), { recursive: true });
  await writeFile(new URL(path, build.client), bytes);
  return `/${path}`;
}

const imageFor = memoize((href) =>
  limit(() => publish(new URL(href), 'image')),
);
const iconFor = memoize((href) => limit(() => publish(new URL(href), 'icon')));

export async function linkAssets(
  href: string,
  { image, icon }: { image: boolean; icon: boolean },
) {
  const url = new URL(href);
  url.hash = '';
  const [preview, favicon] = await Promise.all([
    image ? imageFor(url.href) : undefined,
    icon ? iconFor(url.href) : undefined,
  ]);
  return { preview, favicon };
}
