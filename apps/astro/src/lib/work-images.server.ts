import { publicDir } from 'astro:config/server';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { type Edition, editions, type Scans } from '~/lib/boe';
import type { Film, GalleryProject, WorkImage, WorkProject } from '~/lib/work';
import { workProjects } from '~/lib/work-projects';

const posterWidths = [384, 720, 1088] as const;
const images = new Map<string, readonly number[]>();
for (const { cover } of workProjects) {
  images.set(cover.src, posterWidths);
  images.set(cover.still, [160]);
}
for (const { page } of editions) {
  images.set(`/work/boe/${page}.webp`, [320, 640, 1024]);
}

export function source(src: string) {
  return sharp(fileURLToPath(new URL(src.slice(1), publicDir)));
}

function variant(src: string, width: number) {
  return `${src.slice('/work/'.length, -'.webp'.length).replaceAll('/', '-')}-${width}`;
}

function previewUrl(src: string, width: number) {
  return `/work/previews/${variant(src, width)}.webp`;
}

export function posterPreview(cover: WorkProject['cover']) {
  return previewUrl(cover.src, posterWidths[0]);
}

export function previewPaths() {
  return Array.from(images, ([src, widths]) =>
    widths.map((width) => ({
      params: { image: variant(src, width) },
      props: { src, width },
    })),
  ).flat();
}

export async function prepareImage(src: string): Promise<WorkImage> {
  const widths = images.get(src);
  if (!widths) throw new Error(`Unknown work image: ${src}`);
  const image = source(src);
  const [{ width, height }, tiny] = await Promise.all([
    image.metadata(),
    image
      .clone()
      .resize(32)
      .webp({ quality: 50, smartSubsample: true })
      .toBuffer(),
  ]);
  const candidates = widths.map((w) => `${previewUrl(src, w)} ${w}w`);
  candidates.push(`${src} ${width}w`);
  return {
    src,
    width,
    height,
    srcSet: candidates.join(', '),
    preview: `data:image/webp;base64,${tiny.toString('base64')}`,
  };
}

export async function prepareFilm({
  id,
  title,
  cover,
}: WorkProject): Promise<Film> {
  const poster = await prepareImage(cover.src);
  if (poster.width !== cover.width || poster.height !== cover.height) {
    throw new Error(
      `Poster dimensions disagree with project metadata: ${cover.src}`,
    );
  }
  return { id, title, poster, src: cover.film, alt: cover.alt };
}

export async function prepareProject(
  project: WorkProject,
): Promise<GalleryProject> {
  const [film, print] = await Promise.all([
    prepareFilm(project),
    prepareImage(project.cover.still),
  ]);
  const { caption, href } = project;
  return { ...film, caption, href, print };
}

async function prepareScan<T extends Edition>(edition: T) {
  return {
    ...edition,
    image: await prepareImage(`/work/boe/${edition.page}.webp`),
  };
}

export async function prepareScans(): Promise<Scans> {
  const [original, amendment] = editions;
  return Promise.all([prepareScan(original), prepareScan(amendment)]);
}
