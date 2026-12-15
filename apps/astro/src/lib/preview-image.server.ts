import { Parser } from 'htmlparser2';
import sharp from 'sharp';
import { favicon } from '~/lib/favicon.server';
import { allowedPreviewUrl, fetchPreview } from '~/lib/preview-fetch.server';

const htmlLimit = 256 * 1024;
const imageLimit = 5 * 1024 * 1024;

function iconRank({ rel, href, sizes, type }: Record<string, string>) {
  const tokens = rel.toLowerCase().split(/\s+/);
  if (tokens.includes('icon')) {
    if (type === 'image/svg+xml' || sizes === 'any') return 0;
    if (Number.parseInt(sizes, 10) >= 32) return 1;
    return /\.ico(?:[?#]|$)/i.test(href) ? 4 : 2;
  }
  if (
    tokens.some(
      (value) =>
        value === 'apple-touch-icon' ||
        value === 'apple-touch-icon-precomposed',
    )
  )
    return 3;
}

export function previewMetadata(html: string, page: URL) {
  const icons: { href: string; rank: number }[] = [];
  const meta = new Map<string, string>();
  let base = page;
  const parser = new Parser({
    onopentag(name, attrs) {
      if (name === 'body') parser.pause();
      if (name === 'base' && attrs.href && URL.canParse(attrs.href, page))
        base = new URL(attrs.href, page);
      if (name === 'link' && attrs.href && attrs.rel) {
        const rank = iconRank(attrs);
        if (rank !== undefined) icons.push({ href: attrs.href, rank });
      }
      if (name !== 'meta' || !attrs.content?.trim()) return;
      const key = (attrs.property ?? attrs.name)?.toLowerCase();
      if (key && !meta.has(key)) meta.set(key, attrs.content.trim());
    },
    onclosetag(name) {
      if (name === 'head') parser.pause();
    },
  });
  parser.end(html);
  function candidates(values: (string | undefined)[]) {
    const links = new Set<string>();
    for (const value of values) {
      if (!value || !URL.canParse(value, base)) continue;
      const url = new URL(value, base);
      if (allowedPreviewUrl(url)) links.add(url.href);
    }
    return [...links];
  }
  return {
    images: candidates(
      [
        'og:image:secure_url',
        'og:image',
        'og:image:url',
        'twitter:image',
        'twitter:image:src',
      ].map((key) => meta.get(key)),
    ).slice(0, 2),
    icons: candidates(
      icons.sort((a, b) => a.rank - b.rank).map((icon) => icon.href),
    ).slice(0, 2),
  };
}

export async function thumbnail(bytes: Buffer) {
  // Decode a single raster frame. A remote SVG must never become site markup.
  const image = sharp(bytes, { limitInputPixels: 24_000_000 });
  const { format, width, height } = await image.metadata();
  if (
    !['jpeg', 'png', 'webp', 'gif', 'heif'].includes(format) ||
    width < 100 ||
    height < 52
  )
    throw new Error('Unsupported preview image');
  return image
    .autoOrient()
    .resize({
      width: 400,
      height: 400,
      fit: 'inside',
      withoutEnlargement: true,
    })
    .webp({ quality: 84 })
    .toBuffer();
}

async function download(url: URL, signal: AbortSignal, icon = false) {
  const { response, url: final } = await fetchPreview(url, signal);
  const type = response.headers['content-type']
    ?.split(';')[0]
    .trim()
    .toLowerCase();
  const html = type === 'text/html' || type === 'application/xhtml+xml';
  if (
    !html &&
    !type?.startsWith('image/') &&
    !(icon && type === 'application/octet-stream')
  ) {
    response.destroy();
    throw new Error('Unsupported preview type');
  }
  const chunks: Uint8Array[] = [];
  let size = 0;
  for await (const chunk of response) {
    size += chunk.length;
    if (size > (icon ? 1024 * 1024 : imageLimit))
      throw new Error('Preview too large');
    chunks.push(chunk);
    if (html && (size >= htmlLimit || chunk.includes('</head>'))) break;
  }
  return { html, url: final, bytes: Buffer.concat(chunks) };
}

export async function discoverPage(url: URL) {
  const page = await download(url, AbortSignal.timeout(5000));
  const rootIcon = new URL('/favicon.ico', page.url).href;
  if (!page.html) return { direct: page.bytes, icons: [rootIcon], images: [] };
  const { images, icons } = previewMetadata(
    page.bytes.toString('utf8'),
    page.url,
  );
  return { images, icons: [...new Set([...icons, rootIcon])] };
}

export type AssetKind = 'image' | 'icon';
export async function discoverAsset(
  page: Awaited<ReturnType<typeof discoverPage>>,
  kind: AssetKind,
) {
  if (kind === 'image' && page.direct) return thumbnail(page.direct);
  const signal = AbortSignal.timeout(5000);
  const links = kind === 'icon' ? page.icons : page.images;
  for (const link of links) {
    try {
      const image = await download(new URL(link), signal, kind === 'icon');
      if (!image.html)
        return await (kind === 'icon'
          ? favicon(image.bytes)
          : thumbnail(image.bytes));
    } catch (error) {
      if (signal.aborted || link === links.at(-1)) throw error;
    }
  }
}
