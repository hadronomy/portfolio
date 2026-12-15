import { execFileSync, spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { icons as tabler } from '@iconify-json/tabler';
import { resolveShader } from '@vgpu/wgsl/runtime';
import sharp from 'sharp';
import { effect, init, target } from 'vgpu/node';

const root = fileURLToPath(new URL('../../', import.meta.url));
const width = 1440;
const height = 810;
const fps = 30;
const raw = { width, height, channels: 4 };
const frames = 8 * fps;
const posters = { canary: 0, inari: 0, ram: 0, routes: 146 };

const stills = { canary: 0, inari: 41, ram: 59, routes: 134 };

function ease(value) {
  const x = Math.max(0, Math.min(value, 1));
  return x * x * (3 - 2 * x);
}

function overlay(body) {
  return Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">${body}</svg>`,
  );
}

async function artwork(id, frame, capture) {
  if (id === 'inari') {
    // The torii is Inari's mark, in its original 48-unit view box.
    return [
      {
        input:
          overlay(`<g transform="translate(720 405) scale(3.2) translate(-24 -23)">
      <path fill="#0F1110" d="M4 9H11L16 3L20 9H28L32 3L37 9H44V15H4V9ZM8 18H40V23H8V18ZM11 23H18L16 43H8L11 23ZM30 23H37L40 43H32L30 23Z"/>
    </g>`),
      },
    ];
  }
  if (id === 'canary') {
    const title = overlay(
      `<text x="714" y="456" text-anchor="middle" fill="white" font-family="Helvetica Neue" font-weight="700" font-size="192" letter-spacing="-10">canary</text>`,
    );
    const reveal = ease((frame - 79) / 19) - ease((frame - 181) / 18);
    if (!reveal) return [{ input: title }];
    const shot = await readFile(resolve(capture, `${frame - 79}.png`));
    const w = Math.round(width * reveal);
    const left = frame < 181 ? width - w : 0;
    const input = await sharp(shot)
      .extract({ left, top: 0, width: w, height })
      .png()
      .toBuffer();
    return [{ input: title }, { input, left, top: 0 }];
  }
  if (id === 'ram') {
    const opacity = ease((frame - 83) / 10) - ease((frame - 162) / 9);
    if (!opacity) return [];
    const command = 'ram run sums --input "13 21 0"';
    const typed = command.slice(0, Math.floor((frame - 83) / 1.49));
    const output = ease((frame - 132) / 5);
    return [
      {
        input:
          overlay(`<g opacity="${opacity}" font-family="Menlo" font-size="52">
      <g transform="translate(191 342) scale(2.6)" color="#ff9d38">${tabler.icons['chevron-right'].body}</g>
      <text x="268" y="392" fill="#f3ede7">${typed}</text>
      <rect x="${268 + typed.length * 31.3}" y="346" width="26" height="57" fill="#ffb355" opacity="${1 - output}"/>
      <text x="268" y="477" fill="#ffb355" opacity="${output}">Output: [34]</text>
    </g>`),
      },
    ];
  }
  return [];
}

async function render(gpu, id, capture) {
  const { wgsl } = await resolveShader({
    entry: resolve(root, 'src/shaders', `${id}.wgsl`),
  });
  const surface = target(gpu, { size: [width, height], format: 'rgba8unorm' });
  const pass = effect(gpu, wgsl, {
    label: id,
    set: { params: { time: 0, aspect: width / height, pixel: 1 / height } },
  });
  const path = resolve(root, 'public/work', id);
  const encoder = spawn(
    'ffmpeg',
    [
      '-v',
      'error',
      '-y',
      '-f',
      'rawvideo',
      '-pix_fmt',
      'rgba',
      '-s',
      `${width}x${height}`,
      '-r',
      String(fps),
      '-i',
      'pipe:0',
      '-an',
      '-vcodec',
      'libx264',
      '-preset',
      'slow',
      '-vf',
      'scale=1152:648:flags=lanczos',
      '-crf',
      '23',
      '-pix_fmt',
      'yuv420p',
      '-movflags',
      '+faststart',
      `${path}.mp4`,
    ],
    { stdio: ['pipe', 'ignore', 'inherit'] },
  );
  const done = once(encoder, 'close');
  // Open the loop on its poster so playback starts without a cut.
  for (let i = 0; i < frames; i++) {
    const frame = (i + posters[id]) % frames;
    pass.set({ params: { time: frame / fps } });
    pass.draw(surface);
    const pixels = await surface.color.read({ mipLevel: 0, region: 'all' });
    if (frame === stills[id]) {
      const shot = sharp(Buffer.from(pixels), { raw });
      if (id === 'ram')
        shot.extract({ left: 600, top: 48, width: 240, height: 180 });
      await shot
        .resize(320, 240)
        .webp({ quality: 86 })
        .toFile(`${path}-still.webp`);
    }
    const layers = await artwork(id, frame, capture);
    const image = sharp(Buffer.from(pixels), { raw }).composite(layers);
    if (frame === posters[id])
      await image.clone().webp({ quality: 82 }).toFile(`${path}.webp`);
    if (!encoder.stdin.write(await image.raw().toBuffer()))
      await once(encoder.stdin, 'drain');
  }
  encoder.stdin.end();
  const [code] = await done;
  if (code !== 0) throw new Error(`Film encode failed for ${id}`);
  console.log(path);
}

const ids =
  process.argv.length > 2 ? process.argv.slice(2) : Object.keys(posters);
const gpu = await init();
const capture = await mkdtemp(resolve(tmpdir(), 'work-films-'));
try {
  if (ids.includes('canary')) {
    execFileSync('ffmpeg', [
      '-v',
      'error',
      '-i',
      resolve(root, 'scripts/shaders/canary-home.mp4'),
      '-start_number',
      '0',
      resolve(capture, '%d.png'),
    ]);
  }
  for (const id of ids) await render(gpu, id, capture);
} finally {
  gpu.dispose();
  await rm(capture, { recursive: true, force: true });
}
