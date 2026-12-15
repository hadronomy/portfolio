import sharp from 'sharp';
import { expect, test, vi } from 'vitest';
import {
  prepareFilm,
  prepareProject,
  prepareScans,
  previewPaths,
} from '~/lib/work-images.server';
import { workProjects } from '~/lib/work-projects';

vi.mock('astro:config/server', () => ({
  publicDir: new URL('../../../public/', import.meta.url),
}));

test('each preview has a tiny WebP and a static file for each advertised width', async () => {
  const paths = previewPaths();
  const variants = new Map(
    paths.map(({ params, props }) => [
      `/work/previews/${params.image}.webp`,
      props,
    ]),
  );
  expect(variants.size).toBe(paths.length);
  const [projects, scans] = await Promise.all([
    Promise.all(workProjects.map(prepareProject)),
    prepareScans(),
  ]);
  const images = [
    ...projects.flatMap(({ poster, print }) => [poster, print]),
    ...scans.map(({ image }) => image),
  ];
  for (const { src, srcSet, preview, width, height } of images) {
    const data = Buffer.from(preview.split(',')[1], 'base64');
    expect(await sharp(data).metadata()).toMatchObject({
      format: 'webp',
      width: 32,
    });
    const candidates = srcSet.split(', ');
    expect(candidates.pop()).toBe(`${src} ${width}w`);
    expect(height).toBeGreaterThan(0);
    expect(candidates.length).toBeGreaterThan(0);
    for (const candidate of candidates) {
      const [path, descriptor] = candidate.split(' ');
      const size = Number.parseInt(descriptor, 10);
      expect(size).toBeLessThan(width);
      expect(variants.get(path)).toEqual({
        src,
        width: size,
      });
      variants.delete(path);
    }
  }
  expect(variants.size).toBe(0);
});

test('a project cannot publish the wrong dimensions for its poster', async () => {
  const project = workProjects[0];
  const cover = { ...project.cover, height: project.cover.height + 1 };
  await expect(prepareFilm({ ...project, cover })).rejects.toThrow(cover.src);
});
