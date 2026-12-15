import { randomUUID } from 'node:crypto';
import { existsSync } from 'node:fs';
import { mkdir, rename, rm } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const avatar = 'https://avatars.githubusercontent.com/u/17086478?v=4';
const maxSize = 192;
const bundled = new URL('../src/assets/cv-portrait.png', import.meta.url);

async function refresh(file) {
  const response = await fetch(avatar, {
    redirect: 'error',
    signal: AbortSignal.timeout(5000),
  });
  if (!response.ok) throw new Error(`GitHub returned HTTP ${response.status}`);

  // Decode before replacing the last good source. Astro generates each
  // display size from this lossless copy, including on an offline build.
  const source = sharp(await response.arrayBuffer(), {
    limitInputPixels: 4096 ** 2,
  });
  const { width, height } = await source.metadata();
  if (width !== height || width < maxSize)
    throw new Error(`Expected a square portrait of at least ${maxSize}px`);

  await mkdir(new URL('.', file), { recursive: true });
  const temporary = new URL(`${randomUUID()}.png`, file);
  try {
    await source
      .autoOrient()
      .resize(maxSize)
      .png()
      .toFile(fileURLToPath(temporary));
    await rename(temporary, file);
  } finally {
    await rm(temporary, { force: true });
  }
}

export default function portrait() {
  return {
    name: 'portfolio:portrait',
    hooks: {
      'astro:config:setup': async ({
        command,
        config,
        updateConfig,
        logger,
      }) => {
        const file = new URL('portrait.png', config.cacheDir);
        if (command === 'build') {
          try {
            await refresh(file);
          } catch (error) {
            logger.warn(`Using the local portrait. ${error.message}`);
          }
        }
        const src = fileURLToPath(existsSync(file) ? file : bundled);
        updateConfig({
          vite: { resolve: { alias: { 'virtual:portrait.png': src } } },
        });
      },
    },
  };
}
